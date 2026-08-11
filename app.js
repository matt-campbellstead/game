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
const { broadcastRoom, broadcastAll } = require('./utils/messaging');
const { EventEmitter } = require('stream');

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
      console.log(
        `🧟‍♂️ Zombie connection: wss clients: connection terminated`,
        ws,
      );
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
    console.log('100 instances of GameRoom have been reached!');
    gameRoomsLimit.emit('connectionLimit');
  }
  // ---- server-side rate limiting
  const ip = req.socket.remoteAddress; //req.headers['x-forwarded-for'].split(',')[0].trim();
  const count = connectionCounts.get(ip) || 0;

  if (process.env.NODE_ENV === 'production') {
    if (count >= 1) {
      ws.close(1008, 'Connection limit exceeded');
      return;
    }
  }

  connectionCounts.set(ip, count + 1);
  // ----

  console.log(
    // `client connected from ${req.headers['x-forwarded-for'].split(',')[0].trim()}`,
    `client connected from ${req.socket.remoteAddress}`,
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

    if (matchMaker.clientCounter > 5) {
      matchMaker.makeNewRoom();
      currentGameRoom = matchMaker.gameRooms.get(matchMaker.roomId);
      clientId = `player${matchMaker.clientCounter}-${crypto.randomUUID()}`;
      currentGameRoom.setPlayer(clientId, ws);
      [...matchMaker.gameRooms].forEach((map) => map[1].printToConsole());
    }
  }

  if (matchMaker.backfill) {
    currentGameRoom = matchMaker.gameRooms.get(matchMaker.backfillRoomId);
    console.log('current game room on backfill mode is: ', currentGameRoom.id);

    matchMaker.backfillFunction(currentGameRoom, ws);

    if (currentGameRoom.players.size === 5) {
      console.log('Backfill mode is now OFF');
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
    // TODO: if (message.type === 'gameWon'){} ... change currentMessageRoom.status to 2
    if (message.type === 'gameWon') {
      currentMessageRoom.status = 2;
      setTimeout(
        () =>
          broadcastRoom(currentMessageRoom.players, {
            type: 'announcement',
            msg: 'Rematch voting begins now!',
          }),
        2500,
      ); //TODO: send message to display rematch voting UI
    }

    if (message.type === 'name') {
      let currentPlayer;
      for (const [key, value] of [...currentMessageRoom.players.entries()]) {
        if (value === ws) currentPlayer = key;
      }
      currentMessageRoom.registerPlayers(message, currentPlayer);

      if (Object.keys(currentMessageRoom.game.players).length === 5) {
        initFunction(currentMessageRoom.game, currentMessageRoom.players);
        //TODO: change currentMessageRoom.status to 1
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
    // Does the game need to stop if a player leaves prematurely???
    console.log(`Code: ${code}`);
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

      console.log(
        `client disconnected: ${currentMessageRoom.game.players[playerOut[0].split('-')[0]]}`,
      );

      currentMessageRoom.players.delete(playerOut[0]);

      //TODO: if currentMessageRoom.status === 0 ... current game hasn't yet started; put clients into new game room
      // if currentMessageRoom.status === 1 ... make sure player leaving doesn't disrupt the current game
      if (currentMessageRoom.status === 0) {
        if (!matchMaker.backfill) {
          matchMaker.toggleBackfill();
          console.log('Backfill mode is now ON');
        }
        matchMaker.backfillRoomId = currentMessageRoom.id;
      }
      if (
        currentMessageRoom.status === 1 &&
        currentMessageRoom.players.size > 1
      ) {
        const playerNumber = Number(
          currentMessageRoom.game.players[playerOut[0].split('-')[0]].slice(-1),
        );
        console.log('player number is: ', playerNumber);
        if (currentMessageRoom.game.state === playerNumber) {
          currentMessageRoom.game.turnPass();
          broadcastRoom(currentMessageRoom.players, {
            type: 'announcement',
            msg: 'Player has left, but play continues!',
          });
        }
      }
      if (
        currentMessageRoom.status === 1 &&
        currentMessageRoom.players.size <= 1
      ) {
      }
      if (currentMessageRoom.status === 2) {
        [...currentMessageRoom.players.values()].forEach((ws) =>
          ws.close(1000, 'The game is over'),
        );
      }
    } else
      console.log(`client disconnected: ${clientId} (inside else statement)`);

    // TO DO: logic to check if GameRoom.players is an empty map, if yes, delete it from game room Map
  });
});

app.get('/health', (req, res) => res.json({ status: 'ok' }));

gameRoomsLimit.on('connectionLimit', () => {
  isAcceptingConnections = false;
  console.log(
    'Connections limit reached. No new connections will be accepted!',
  );
});

process.on('SIGTERM', () => {
  wss.clients.forEach((client) => client.close(1001, 'Server shutting down'));
  server.close();
  process.exit(0);
});

server.listen(port, () => console.log(`Server listening at port: ${port}`));
