const express = require('express');
const { WebSocketServer } = require('ws');
const { createServer } = require('http');
//process.loadEnvFile('./config.env');
const crypto = require('crypto');
const logger = require('./utils/logger');
const setHeaders = require('./utils/setHeaders');

const GameRoom = require('./orchestration/mainClass');
const MatchMaker = require('./matchMakerClass');
const { initFunction } = require('./orchestration/initialise');
const {
  privateMessage,
  broadcastRoom,
  broadcastAll,
} = require('./utils/messaging');
const { getInput } = require('./utils/getInput');
const { EventEmitter } = require('stream');
//TODO: verify placement of this error handling block
process.on('uncaughtException', (err) => {
  console.log('Uncaught exception! Shutting down...');
  console.error(err.name, err.message, err.stack);
  if (wss.clients)
    wss.clients.forEach((ws) => ws.close(1011, 'Something went wrong!'));
  process.exit(1);
});

const app = express();

app.use(setHeaders());

app.use(express.static('public'));

const server = createServer(app);
const wss = new WebSocketServer({ server });
const port = process.env.PORT || 3000;
const matchMaker = new MatchMaker();

const connectionCounts = new Map();
const gameRoomsLimit = new EventEmitter();
let isAcceptingConnections = true;

const interval = setInterval(() => {
  wss.clients.forEach((ws) => {
    if (!ws.isAlive) {
      console.log(`Zombie connection: wss clients: connection terminated`, ws);
      return ws.terminate();
    }
    ws.isAlive = false;
    ws.ping();
  });
}, 25000);

wss.on('connection', (ws, req) => {
  ws.isAlive = true;

  if (!isAcceptingConnections) {
    ws.close(1008, 'The server is full. Please come back later');
    return;
  }
  // ---- connection limit event trigger
  if (GameRoom.count === 100) {
    console.log('---- 100 instances of GameRoom have been reached! ----');
    gameRoomsLimit.emit('connectionLimit');
  }
  // ---- server-side rate limiting
  const ip =
    process.env.NODE_ENV === 'production'
      ? req.headers['x-forwarded-for'].split(',')[0].trim()
      : req.socket.remoteAddress;

  const count = connectionCounts.get(ip) || 0;

  if (process.env.NODE_ENV === 'production') {
    if (count >= 5) {
      ws.close(1008, 'Connection limit exceeded');
      return;
    }
  }

  connectionCounts.set(ip, count + 1);
  // ----

  console.log(
    process.env.NODE_ENV === 'production'
      ? `client connected from ${req.headers['x-forwarded-for'].split(',')[0].trim()}`
      : `client connected from ${req.socket.remoteAddress}`,
  );

  ws.on('pong', () => {
    ws.isAlive = true;
  });

  let currentGameRoom;
  let clientId;

  if (!matchMaker.backfill) {
    matchMaker.clientCounter++;
    clientId = `player${matchMaker.clientCounter}-${crypto.randomUUID()}`;
    currentGameRoom = matchMaker.gameRooms.get(matchMaker.roomId);

    if (matchMaker.clientCounter <= 5) {
      currentGameRoom.setPlayer(clientId, ws);
    }

    if (matchMaker.clientCounter === 5)
      [...matchMaker.gameRooms].forEach((map) => map[1].printToConsole());

    if (matchMaker.clientCounter > 5) {
      matchMaker.makeNewRoom();
      currentGameRoom = matchMaker.gameRooms.get(matchMaker.roomId);
      clientId = `player${matchMaker.clientCounter}-${crypto.randomUUID()}`;
      currentGameRoom.setPlayer(clientId, ws);
    }
  }

  if (matchMaker.backfill) {
    currentGameRoom = matchMaker.gameRooms.get(matchMaker.backfillRooms[0]);
    console.log('current game room on backfill mode is: ', currentGameRoom.id);

    matchMaker.backfillFunction(currentGameRoom, ws);

    if (currentGameRoom.players.size === 5) matchMaker.backfillRooms.shift();

    if (matchMaker.backfillRooms.length < 1) {
      console.log('---- Backfill mode: OFF ----');
      matchMaker.toggleBackfill();
    }
  }

  ws.on('message', async (msg) => {
    const message = JSON.parse(msg);

    let currentMessageOrigin = null;

    [...matchMaker.gameRooms].forEach((room) => {
      for (const playerWs of [...room[1].players.values()]) {
        if (playerWs === ws) currentMessageOrigin = room[0];
      }
    });

    let currentMessageRoom = matchMaker.gameRooms.get(currentMessageOrigin);

    if (message.type === 'gameWon') {
      setTimeout(() => {
        if (currentMessageRoom.players.size === 5) {
          broadcastRoom(currentMessageRoom.players, {
            type: 'announcement',
            msg: 'Rematch voting begins now!',
          });
          broadcastRoom(currentMessageRoom.players, {
            type: 'rematchVote',
          });
        } else {
          // can't start a rematch with fewer than 5 players
          currentMessageRoom.players.forEach((ws) =>
            ws.close(1000, 'Game finished'),
          );
          currentMessageRoom.status = 2;
        }
      }, 2500);

      const voteResult = await matchMaker.rematchVote(currentMessageRoom, msg);
      if (voteResult && currentMessageRoom.players.size === 5) {
        broadcastRoom(currentMessageRoom.players, {
          type: 'announcement',
          msg: '---- REMATCH STARTING! ----',
        });
        matchMaker.rematchInit(currentMessageRoom);
      }

      if (!voteResult) {
        currentMessageRoom.players.forEach((ws) =>
          ws.close(1000, 'Game finished'),
        );
        currentMessageRoom.status = 2;
      }
    }

    if (message.type === 'voteCount') {
      currentMessageRoom.voteCount++;
      broadcastRoom(currentMessageRoom.players, {
        type: 'currentVoteCount',
        data: currentMessageRoom.voteCount,
      });
    }

    if (message.type === 'name') {
      let currentPlayer;
      for (const [key, value] of [...currentMessageRoom.players.entries()]) {
        if (value === ws) currentPlayer = key;
      }
      currentMessageRoom.registerPlayers(message, currentPlayer);

      if (Object.keys(currentMessageRoom.game.players).length === 5) {
        initFunction(currentMessageRoom.game, currentMessageRoom.players);
        broadcastRoom(currentMessageRoom.players, {
          type: 'announcement',
          msg: '---- GAME STARTING! ----',
        });
        currentMessageRoom.status = 1;
      }
    }

    try {
      currentMessageRoom.runGame(ws, wss, msg);
    } catch (err) {
      console.error(`Error running the game! ${err}`);
    }

    if (message.type === 'error')
      console.error(`${message.string} ${message.err}`);
  });

  ws.on('close', (code, reason) => {
    let currentMessageOrigin = null;

    [...matchMaker.gameRooms].forEach((room) => {
      for (const playerWs of [...room[1].players.values()]) {
        if (playerWs === ws) currentMessageOrigin = room[0];
      }
    });

    let currentMessageRoom = matchMaker.gameRooms.get(currentMessageOrigin);

    const playerOut = [...matchMaker.gameRooms]
      .flatMap((room) => [...room[1].players])
      .find((el) => el[1] === ws);

    if (playerOut) {
      if (currentMessageRoom.game.players[playerOut[0].split('-')[0]]) {
        currentMessageRoom.game.players[playerOut[0].split('-')[0]].alive =
          false;
      }

      broadcastRoom(currentMessageRoom.players, {
        type: 'announcement',
        msg: `${currentMessageRoom.game.players[playerOut[0].split('-')[0]] ? currentMessageRoom.game.players[playerOut[0].split('-')[0]].name : playerOut[0].split('-')[0]} has left the game`,
      });

      console.log(`client disconnected: ${playerOut[0]}`);

      currentMessageRoom.players.delete(playerOut[0]);

      // if currentMessageRoom.status === 1 ... make sure player leaving doesn't disrupt the current game
      if (currentMessageRoom.status === 0) {
        if (!matchMaker.backfill) {
          matchMaker.toggleBackfill();
          console.log('---- Backfill mode: ON ----');
        }

        if (
          !matchMaker.backfillRooms.some((el) => el === currentMessageRoom.id)
        ) {
          if (
            Number(currentMessageRoom.id.slice(-1)) ===
            matchMaker.gameRooms.size
          ) {
            matchMaker.makeNewRoom();
            matchMaker.clientCounter = 0;
          }
          matchMaker.backfillRooms.push(currentMessageRoom.id);
        }
      }

      //if currentMessageRoom.status === 0 && currentMessageRoom.players.size < 1 ... no longer eligible for backfill
      if (
        currentMessageRoom.status === 0 &&
        currentMessageRoom.players.size < 1
      ) {
        const roomIndex = matchMaker.backfillRooms.indexOf(
          currentMessageRoom.id,
        );
        matchMaker.backfillRooms.splice(roomIndex, 1);

        if (matchMaker.backfillRooms.length < 1) {
          console.log('---- Backfill mode: OFF ----');
          matchMaker.toggleBackfill();
        }
      }

      if (
        currentMessageRoom.status === 1 &&
        currentMessageRoom.players.size > 1
      ) {
        if (
          currentMessageRoom.game.state ===
          currentMessageRoom.game.players[playerOut[0].split('-')[0]].playerId
        ) {
          //TODO: other players could still be actioning some play on this quitting player
          currentMessageRoom.game.turnPass();
          let playerWs;
          for (const [key, value] of [
            ...currentMessageRoom.players.entries(),
          ]) {
            if (key.includes(`player${currentMessageRoom.game.state}`))
              playerWs = value;
          }

          privateMessage(playerWs, {
            type: 'startTurn',
          });

          setTimeout(
            () =>
              broadcastRoom(currentMessageRoom.players, {
                type: 'announcement',
                msg: `${currentMessageRoom.game.players[playerOut[0].split('-')[0]].name} rage-quitted, but play continues!`,
              }),
            1000,
          );
        }
      }
      //TODO: if (currentMessageRoom.status === 2) (player has just left, meaning a rematch is not possible)
      if (
        currentMessageRoom.status === 1 &&
        currentMessageRoom.players.size <= 1
      ) {
        currentMessageRoom.status = 2;
        setTimeout(
          () => {
            broadcastRoom(currentMessageRoom.players, {
              type: 'announcement',
              msg: 'All other players have left! Game closing...',
            });
            const lastPlayerWs = [...currentMessageRoom.players.values()][0];
            if (lastPlayerWs) lastPlayerWs.close(1000, 'The game is over');
          },

          5100,
        );
      }
    } else
      console.log(
        `client disconnected: ${playerOut[0]} (inside else statement)`,
      );

    // TODO: logic to check if GameRoom.players is an empty map, if yes, delete it from game room Map
  });
});

app.get('/health', (req, res) => res.json({ status: 'ok' }));

gameRoomsLimit.on('connectionLimit', () => {
  isAcceptingConnections = false;
  console.log(
    '---- Connections limit reached. No new connections will be accepted! ----',
  );
});

process.on('SIGTERM', () => {
  wss.clients.forEach((client) => client.close(1001, 'Server shutting down'));
  server.close();
  process.exit(0);
});

server.listen(port, () => console.log(`Server listening at port: ${port}`));
