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
  wss.clients.forEach((ws, i) => {
    if (!ws.isAlive) {
      console.log(
        `Zombie connection: wss clients at index ${i}: connection terminated`,
      );
      return ws.terminate();
    }
    ws.isAlive = false;
    ws.ping();
  });
}, 30000);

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
  const ip = req.socket.remoteAddress;
  const count = connectionCounts.get(ip) || 0;

  if (process.env.NODE_ENV === 'production') {
    if (count >= 1) {
      ws.close(1008, 'Connection limit exceeded');
      return;
    }
  }

  connectionCounts.set(ip, count + 1);
  // ----

  console.log(`client connected from ${req.socket.remoteAddress}`);

  matchMaker.clientCounter++;
  let clientId = `player${matchMaker.clientCounter}-${crypto.randomUUID()}`;
  let currentGameRoom = matchMaker.gameRooms.get(matchMaker.roomId);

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

  ws.on('pong', () => {
    ws.isAlive = true;
  });

  ws.on('message', async (msg) => {
    const message = JSON.parse(msg);

    let currentMessageOrigin = null;

    [...matchMaker.gameRooms].forEach((room) => {
      for (const playerWs of [...room[1].players.values()]) {
        if (playerWs === ws) currentMessageOrigin = room[0];
      }
    });

    let currentMessageRoom = matchMaker.gameRooms.get(currentMessageOrigin);

    if (message.type === 'name') {
      // Using the above logic, use the corresponding gameroom methods
      // i.e. gameRooms.get('gameRoom1').registerPlayers(message);
      let currentPlayer;
      for (const [key, value] of [...currentMessageRoom.players.entries()]) {
        if (value === ws) currentPlayer = key;
      }
      currentMessageRoom.registerPlayers(message, currentPlayer);

      if (Object.keys(currentMessageRoom.game.players).length === 5)
        initFunction(currentMessageRoom.game, currentMessageRoom.players);
    }

    try {
      currentMessageRoom.runGame(ws, wss, msg);
    } catch (err) {
      console.error(`Error running the game! ${err}`);
    }

    if (message.type === 'error')
      console.error(`${message.string} ${message.err}`);
  });

  ws.on('close', () => {
    // Does the game need to stop if a player leaves prematurely???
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

      console.log(`client disconnected: ${clientId}`);

      currentMessageRoom.players.delete(playerOut[0]);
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
