const express = require('express');
const { WebSocketServer } = require('ws');
const { createServer } = require('http');
const setHeaders = require('./utils/setHeaders');
const setPingPong = require('./utils/wsPingPong');
const { wsCheckIp } = require('./utils/wsCheckIp');
const GameRoom = require('./orchestration/mainClass');
const MatchMaker = require('./matchMakerClass');
const { initFunction } = require('./orchestration/initialise');
const { broadcastRoom } = require('./utils/messaging');
const { EventEmitter } = require('stream');

const app = express();

process.on('uncaughtException', (err) => {
  console.log('Uncaught exception! Shutting down...');
  console.error(err.name, err.message, err.stack);
  if (wss.clients)
    wss.clients.forEach((ws) => ws.close(1011, 'Something went wrong!'));
  process.exit(1);
});

app.use(setHeaders());

app.use(express.static('public'));

const server = createServer(app);
const wss = new WebSocketServer({ server });
const port = process.env.PORT || 3000;
const matchMaker = new MatchMaker();

const connectionCounts = new Map();
const gameRoomsLimit = new EventEmitter();
let isAcceptingConnections = true;

setPingPong(wss);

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

  wsCheckIp(connectionCounts, ws, req);

  console.log(
    process.env.NODE_ENV === 'production'
      ? `client connected from ${req.headers['x-forwarded-for'].split(',')[0].trim()}`
      : `client connected from ${req.socket.remoteAddress}`,
  );

  ws.on('pong', () => {
    ws.isAlive = true;
  });

  matchMaker.handleNewConnection(ws);

  ws.on('message', async (msg) => {
    const message = JSON.parse(msg);

    let currentMessageOrigin = null;

    [...matchMaker.gameRooms].forEach((room) => {
      for (const playerWs of [...room[1].players.values()]) {
        if (playerWs === ws) currentMessageOrigin = room[0];
      }
    });

    let currentMessageRoom = matchMaker.gameRooms.get(currentMessageOrigin);

    if (message.type === 'gameWon')
      matchMaker.handleGameWon(currentMessageRoom, msg);

    if (message.type === 'voteCount') {
      currentMessageRoom.voteCount++;
      broadcastRoom(currentMessageRoom.players, {
        type: 'currentVoteCount',
        data: currentMessageRoom.voteCount,
      });
    }

    if (message.type === 'name')
      matchMaker.handleNameInputAndInit(currentMessageRoom, message, ws);

    if (message.type === 'error')
      console.error(`${message.string} ${message.err}`);

    try {
      currentMessageRoom.runGame(ws, wss, msg);
    } catch (err) {
      console.error(`Error running the game! ${err}`);
    }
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

      matchMaker.handleRoomAfterPlayerExit(currentMessageRoom, playerOut);
    }

    if (!playerOut)
      console.error(
        `client disconnected. player WS could not be found in gameRooms`,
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
