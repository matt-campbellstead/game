const express = require('express');
const { WebSocketServer } = require('ws');
const { createServer } = require('http');
process.loadEnvFile('./config.env');
const crypto = require('crypto');

const { GamePlay } = require('./gameplay');
const GameRoom = require('./orchestration/mainClass');
const { initFunction } = require('./orchestration/initialise');

const app = express();

app.use((req, res, next) => {
  // Content Security Policy
  res.setHeader(
    'Content-Security-Policy',
    "default-src 'self'; " +
      "connect-src 'self' ws://localhost:3000; " +
      "script-src 'self' 'unsafe-inline'; " +
      "style-src 'self' 'unsafe-inline'; " +
      "img-src 'self' data: https:; " +
      "font-src 'self'; " +
      "frame-ancestors 'none';",
  );

  // Other security headers
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('X-XSS-Protection', '1; mode=block');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader(
    'Permissions-Policy',
    'geolocation=(), microphone=(), camera=()',
  );

  next();
});

app.use(express.static('public'));

const server = createServer(app);
const wss = new WebSocketServer({ server });

const broadcast = (data) => {
  for (const client of wss.clients) {
    if (client.readyState === WebSocket.OPEN) client.send(JSON.stringify(data));
  }
};

let clientCounter = 0;

const gameRooms = new Map();
let roomCounter = 1;
let roomId = `gameRoom${roomCounter}`;

gameRooms.set(roomId, new GameRoom(new GamePlay()));

wss.on('connection', (ws, req) => {
  console.log('client connected from', req.socket.remoteAddress);

  clientCounter++;
  let clientId = `player${clientCounter}-${crypto.randomUUID()}`;
  let currentGameRoom = gameRooms.get(roomId);

  if (clientCounter <= 5) {
    currentGameRoom.setPlayer(clientId, ws);
  }

  if (clientCounter > 5) {
    clientCounter = 1;
    roomCounter++;
    roomId = `gameRoom${roomCounter}`;
    gameRooms.set(roomId, new GameRoom(new GamePlay()));
    currentGameRoom = gameRooms.get(roomId);
    clientId = `player${clientCounter}-${crypto.randomUUID()}`;
    currentGameRoom.setPlayer(clientId, ws);

    console.log(gameRooms);
  }

  ws.on('message', async (msg) => {
    const message = JSON.parse(msg);

    // put logic here for determining from which gameroom the client
    // is sending the message.
    // a variable like 'currentGameRoom' will then be used below.
    // every time a message comes in, this function will execute code
    // for that particular game.
    let currentMessageOrigin = null;

    [...gameRooms].forEach((room) => {
      for (const playerWs of [...room[1].players.values()]) {
        if (playerWs === ws) currentMessageOrigin = room[0];
      }
    });

    let currentMessageRoom = gameRooms.get(currentMessageOrigin);

    if (message.type === 'name') {
      // Using the above logic, use the corresponding gameroom methods
      // i.e. gameRooms.get('gameRoom1').registerPlayers(message);
      currentMessageRoom.registerPlayers(message);

      if (Object.keys(currentMessageRoom.game.players).length === 5)
        initFunction(currentMessageRoom.game, currentMessageRoom.players);
    }

    try {
      currentMessageRoom.runGame(ws, wss, msg);
    } catch (err) {
      console.error('Error running the game!', err);
    }
  });

  ws.on('close', () => {
    // Does the game need to stop if a player leaves prematurely???
    let currentMessageOrigin = null;

    [...gameRooms].forEach((room) => {
      for (const playerWs of [...room[1].players.values()]) {
        if (playerWs === ws) currentMessageOrigin = room[0];
      }
    });

    let currentMessageRoom = gameRooms.get(currentMessageOrigin);
    const playerOut = [...gameRooms]
      .flatMap((room) => [...room[1].players])
      .find((el) => el[1] === ws);

    if (playerOut) {
      if (currentMessageRoom.game.players[playerOut[0].split('-')[0]]) {
        currentMessageRoom.game.players[playerOut[0].split('-')[0]].alive =
          false;
      }

      currentMessageRoom.broadcastRoom({
        type: 'announcement',
        msg: `${currentMessageRoom.game.players[playerOut[0].split('-')[0]] ? currentMessageRoom.game.players[playerOut[0].split('-')[0]].name : playerOut[0].split('-')[0]} has left the game`,
      });

      console.log('client disconnected:', clientId);

      currentMessageRoom.players.delete(playerOut[0]);
    } else console.log('client disconnected', clientId);
  });
});

app.get('/health', (req, res) => res.json({ status: 'ok' }));

server.listen(3000, () => console.log('Server listening on: 3000'));
