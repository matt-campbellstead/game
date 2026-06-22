'use strict';
const express = require('express');
const helmet = require('helmet');
const { WebSocketServer } = require('ws');
const { createServer } = require('http');
process.loadEnvFile('./config.env');
const {
  Card,
  Player,
  GamePlay,
  RainbowRalphing,
  BeardCat,
  CatterMelon,
  TacoCat,
  HairyPotato,
  Defuse,
  Attack,
  Favour,
  Nope,
  Shuffle,
  Skip,
  Future,
  ExplodingKitten,
} = require('./gameplay');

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

// app.use(helmet());
// helmet.contentSecurityPolicy({
//   directives: {
//     defaultSrc: ["'self'"],
//     connectSrc: ["'self'", 'http://127.0.0.1:3000', 'ws://localhost:3000'],
//   },
// });

const server = createServer(app);
const wss = new WebSocketServer({ server });

const game = new GamePlay();
let clients = new Map();
const initFunction = function () {
  if (process.env.NODE_ENV === 'production') {
    game.registerCard(BeardCat, 'Beard Cat', 4);
    game.registerCard(CatterMelon, 'Cattermelon', 4);
    game.registerCard(TacoCat, 'Taco Cat', 4);
    game.registerCard(HairyPotato, 'Hairy Potato Cat', 4);
    game.registerCard(RainbowRalphing, 'Rainbow Ralphing Cat', 4);
    game.registerCard(ExplodingKitten, 'Exploding Kitten', 4);
    game.registerCard(Defuse, 'Defuse', 6);
    game.registerCard(Attack, 'Attack', 4);
    game.registerCard(Favour, 'Favour', 4);
    game.registerCard(Nope, 'Nope', 5);
    game.registerCard(Shuffle, 'Shuffle', 4);
    game.registerCard(Skip, 'Skip', 4);
    game.registerCard(Future, 'See The Future', 5);
    game.initDefuse(25);
    game.initBombs(21);
    game.generateStack();
    game.dealCards();
    game.shuffle(game.stack);
  }
  if (process.env.NODE_ENV === 'development') {
    game.registerCard(BeardCat, 'Beard Cat', 4);
    game.registerCard(ExplodingKitten, 'Exploding Kitten', 4);
    game.registerCard(Defuse, 'Defuse', 6);
    game.initDefuse(9);
    game.initBombs(5);
    game.generateStack();

    game.dealCards();
  }
};

const initObject = {
  type: 'init',
  message: 'Game is initiated!',
};

const updateObject = {
  type: 'updateHand',
  msg: 'Here is the updated set of cards for this hand.',
  // send the player their hands etc.
};

const clearUpdateObject = () => {
  updateObject.player = null;
  updateObject.msg = null;
};

let counter = 0;

wss.on('connection', (ws, req) => {
  const getInput = (msgData, targetWs = ws) => {
    return new Promise((resolve, reject) => {
      const handleMessage = (msg) => {
        try {
          const message = JSON.parse(msg);
          if (message.type === msgData) {
            targetWs.off('message', handleMessage);
            if (message.data === false)
              throw new Error('player input is false!');
            resolve(message.data);
          }
        } catch (err) {
          reject(err);
        }
      };
      targetWs.on('message', handleMessage);
    });
  };

  const broadcast = (data) => {
    for (const client of wss.clients) {
      if (client.readyState === WebSocket.OPEN)
        client.send(JSON.stringify(data));
    }
  };

  console.log('client connected from', req.socket.remoteAddress);

  counter++;
  const clientId = `player${counter}`;
  clients.set(clientId, ws);

  ws.on('message', async (msg) => {
    const message = JSON.parse(msg);
    let dynamicKey = `player${game.state}`;
    let currentWs = clients.get(dynamicKey);

    const privateMessage = (client, data) => {
      if (client.readyState === WebSocket.OPEN)
        client.send(JSON.stringify(data));
    };

    const callToNope = (nopePlayerWs, clientKey) => {
      return getInput('nopeInput', nopePlayerWs)
        .then((data) => {
          if (data === true) return { clientKey, nopePlayerWs, data };
        })
        .catch((err) => {
          throw err;
        });
    };

    if (counter > 5 && clientId.slice(-1) > 5) {
      // !clients.has(ws)
      let nonEligiblePlayer = clients.get(clientId);
      privateMessage(nonEligiblePlayer, { type: 'gameFull' });
    }

    if (message.type === 'name' && Player.count < 5) {
      game.registerPlayer(message.playerName);

      if (Player.count === 5) {
        initFunction();
        // Initiate the game here on server side
        for (const [key, val] of clients) {
          initObject.player = game.players[key];

          if (val?.readyState === WebSocket.OPEN)
            val.send(JSON.stringify(initObject));
        }

        broadcast({ type: 'playersList', data: game.players });

        const turnPassMsg = game.turnPass();

        privateMessage(clients.get(`player${game.state}`), {
          type: 'startTurn',
        });

        if (turnPassMsg.type === 'winner') {
          broadcast(turnPassMsg.msg);
          return;
        } else {
          broadcast({
            type: 'gameviewUpdate',
            data: game.stack.filter(
              (el) => !(el.setStatus === true) && !(el.discard === true),
            ),
          });
          broadcast({
            type: 'turnPass',
            msg: turnPassMsg,
          });
        }
      }
    } else if (message.type === 'playCard') {
      const card = message.msg;
      // -- CHECK FOR A NOPE; IF YES, PLAY IS INTERRUPTED --
      let nopePlayerWs;
      let nope;
      let nopePromiseArray = [];

      const nopePlayers = Object.keys(game.players).filter(
        (obj) =>
          game.players[obj].hand.some((card) => card.name === 'Nope') &&
          game.players[obj].alive === true,
      );
      // Except the current player (they will not nope themselves)
      nopePlayers.forEach((player) => {
        let playerIndex;

        if (player === dynamicKey) {
          playerIndex = nopePlayers.indexOf(player);
          nopePlayers.splice(playerIndex, 1);
        }
      });
      // Send UI prompt to the current player to trigger countdown UI
      if (nopePlayers.length > 0)
        privateMessage(currentWs, { type: 'nopeCountdown' });

      nopePlayers.forEach((player) => {
        nopePlayerWs = clients.get(player);
        privateMessage(nopePlayerWs, {
          type: 'nope',
          msg: `${game.players[dynamicKey].name} is trying to play a ${card}...`,
        });

        nopePromiseArray.push(callToNope(nopePlayerWs, player));
      });

      try {
        const nopeData = await Promise.any(nopePromiseArray);

        if (nopeData.data === true) {
          // If there are any unsettled promises, resolve them manually?
          broadcast({
            type: 'announcement',
            msg: `${game.players[dynamicKey].name}'s play was noped!`,
          });

          // Send update to nopePlayers which will force their UIs to 'hidden'
          nopePlayers.forEach((player) => {
            nopePlayerWs = clients.get(player);
            privateMessage(nopePlayerWs, { type: 'nopeClear' });
          });

          // Send update to active nopePlayer (the one that responded 'yes' to the nope prompt)
          privateMessage(nopeData.nopePlayerWs, {
            type: 'nopePlayer',
            msg: 'you noped that guy, Nopestradamus!',
          });

          // Remove Nope card from the hand of active nopePlayer
          let cardIndex = game.players[nopeData.clientKey].hand.findIndex(
            (el) => el.name === 'Nope',
          );
          game.players[nopeData.clientKey].hand.splice(cardIndex, 1);

          // Send update object to active nopePlayer
          updateObject.player = game.players[nopeData.clientKey];
          privateMessage(nopeData.nopePlayerWs, updateObject);
          clearUpdateObject();

          // Remove card from the hand that nope victim was trying to play -
          //  - 'card' variable is declared at the top of function
          cardIndex = game.players[dynamicKey].hand.findIndex(
            (el) => el.name === card,
          );
          game.players[dynamicKey].hand[cardIndex].setStatus = true; // Card is now discarded
          game.players[dynamicKey].hand.splice(cardIndex, 1);

          // Send update object to nope victim
          updateObject.player = game.players[dynamicKey];
          privateMessage(currentWs, updateObject);
          clearUpdateObject();

          return;
        }
      } catch (err) {
        console.log(err.message);
      }

      // Send update to nopePlayers which will force their UIs to 'hidden'
      nopePlayers.forEach((player) => {
        nopePlayerWs = clients.get(player);
        privateMessage(nopePlayerWs, { type: 'nopeClear' });
      });

      // -- NO NOPE: PLAY CONTINUES --
      const playObj = game.turnPlay(card);

      updateObject.player = game.players[dynamicKey];

      // Send update object to current player
      privateMessage(currentWs, updateObject);
      clearUpdateObject();

      if (playObj.type === 'skip') {
        // Current player is using Skip as a defense against an Attack
        if (playObj.mode === 'defense') {
          updateObject.player = game.players[dynamicKey];
          updateObject.msg =
            'You have played the skip card - your turn has automatically ended.';

          privateMessage(currentWs, updateObject);
          clearUpdateObject();
        } else if (playObj.mode === 'normal') {
          // CUrrent player is using Skip to simply skip their turn
          updateObject.player = game.players[dynamicKey];
          updateObject.msg =
            'You have played the skip card - your turn has automatically ended.';

          privateMessage(currentWs, updateObject);
          clearUpdateObject();

          privateMessage(currentWs, { type: 'endTurn', mode: 'attack/skip' });
          game.turnPass();

          privateMessage(clients.get(`player${game.state}`), {
            type: 'startTurn',
          });
        }
      }

      if (playObj.type === 'future') {
        privateMessage(currentWs, {
          type: 'future',
          data: playObj.data,
        });
      }

      if (playObj.type === 'twoCards') {
        privateMessage(currentWs, playObj);
        let victim;
        let victimDynamicKey;
        getInput('stealInput1')
          .then((data) => {
            if (!data) throw new Error('no data in getInput function!');

            victimDynamicKey = `player${data}`;
            victim = game.players[victimDynamicKey];

            return getInput('stealInput2');
          })
          .then((data) => {
            if (!data) throw new Error('no data in getInput function!');

            const card = victim.hand[data];
            game.players[dynamicKey].hand.push(card);

            victim.hand.splice(data, 1);

            game.players[dynamicKey].twoCards = false;

            // Update hand for current player
            updateObject.player = game.players[dynamicKey];
            privateMessage(currentWs, updateObject);
            clearUpdateObject();
            // Also send to the victim so they see their card disappear!
            updateObject.player = victim;
            const victimWs = clients.get(victimDynamicKey);
            privateMessage(victimWs, updateObject);
            clearUpdateObject();

            // Tell all clients
            broadcast({
              type: 'announcement',
              msg: `${game.players[dynamicKey].name} stole a card from ${victim.name}!!`,
            });
          })
          .catch((err) => console.log('error getting input:', err));
      }

      if (playObj.type === 'attack') {
        updateObject.player = game.players[dynamicKey];
        privateMessage(currentWs, updateObject);
        clearUpdateObject();
        privateMessage(currentWs, { type: 'endTurn', mode: 'attack/skip' });
        privateMessage(clients.get(`player${game.state}`), {
          type: 'startTurn',
        }); // ???
      }

      if (playObj.type === 'favour') {
        privateMessage(currentWs, playObj);
        let victim;
        let victimDynamicKey;
        let victimWs;

        getInput('favourInput')
          .then((data) => {
            if (!data) throw new Error('data is missing!');
            victimDynamicKey = `player${data}`;
            victim = game.players[victimDynamicKey];

            victimWs = clients.get(victimDynamicKey);
            privateMessage(victimWs, {
              type: 'favourVictim',
            });

            return getInput('favourVictimInput', victimWs);
          })
          .then((data) => {
            if (!data) throw new Error('data is missing!');

            const card = victim.hand[data];
            // Give card to current player
            game.players[dynamicKey].hand.push(card);
            // Splice() from original player's hand:
            victim.hand.splice(data, 1);

            // Update hand for current player
            updateObject.player = game.players[dynamicKey];
            privateMessage(currentWs, updateObject);
            clearUpdateObject();
            // Also send to the victim so they see their card disappear!
            updateObject.player = victim;
            privateMessage(victimWs, updateObject);
            clearUpdateObject();
            // Tell all clients
            broadcast({
              type: 'announcement',
              msg: `${game.players[dynamicKey].name} rubbed peanut butter on their belly and made some new friends. (Got a card from ${victim.name})`,
            });
          })
          .catch((err) => console.log(err));
      }

      broadcast({
        type: 'playCard',
        msg: playObj.msg,
      });
    } else if (message.type === 'pickUp') {
      game.pickUp().then((data) => {
        if (data.type === 'playerOut') {
          privateMessage(currentWs, data);

          broadcast({ type: 'announcement', msg: data.msg });

          setTimeout(() => {
            const turnPassMsg = game.turnPass();
            if (turnPassMsg.type === 'winner') {
              broadcast({
                type: 'announcement',
                msg: turnPassMsg.msg,
              });

              const winningClientWs = clients.get(turnPassMsg.data[0]);
              privateMessage(winningClientWs, turnPassMsg);
            } else {
              privateMessage(clients.get(`player${game.state}`), {
                type: 'startTurn',
              });
              broadcast({
                type: 'gameviewUpdate',
                data: game.stack.filter(
                  (el) => !(el.setStatus === true) && !(el.discard === true),
                ),
              });
              broadcast({ type: 'announcement', msg: turnPassMsg });
            }
          }, 6000);

          return;
        } else if (data.type === 'defuseBomb') {
          const bombCard = data.card;

          // Tell current player
          privateMessage(currentWs, {
            type: 'defuseBomb',
            msg: 'You have picked up an Exploding Kitten!',
          });

          // Tel all clients - 'type' has to be different so as not to activate the UI for all players
          broadcast({
            type: 'announcement',
            msg: data.msg,
          });

          // await input from client for the data to call game.reInsertBomb()
          getInput('bombInput')
            .then((data) => {
              if (!data)
                throw new Error(
                  'no exploding kitten data received from getInput()!',
                );

              game.reInsertBomb(bombCard, data);

              updateObject.player = game.players[dynamicKey];
              updateObject.msg = data.msg;
              // Tell current player
              privateMessage(currentWs, updateObject);
              clearUpdateObject();

              // End current turn and get message from function
              let announcementMsg = game.endTurn(game.players[dynamicKey]);
              privateMessage(clients.get(`player${game.state}`), {
                type: 'startTurn',
              });

              // Tell all clients
              broadcast({
                type: 'announcement',
                msg: announcementMsg,
              });
            })
            .catch((err) => console.log('Bomb input failed:', err));

          return;
        } else if (data.type === 'safeCard') {
          const announcementMsg = game.endTurn(game.players[dynamicKey]);

          privateMessage(clients.get(`player${game.state}`), {
            type: 'startTurn',
          });

          // Tell all clients
          broadcast({
            type: 'announcement',
            msg: announcementMsg,
          });

          broadcast({
            type: 'gameviewUpdate',
            data: game.stack.filter(
              (el) => !(el.setStatus === true) && !(el.discard === true),
            ),
          });

          // Tell individual client - current player

          updateObject.player = game.players[dynamicKey];
          updateObject.msg = data.msg;
          privateMessage(currentWs, updateObject);
          clearUpdateObject();

          return;
        }
      });
    } else if (message.type === 'displayData') {
      const drawPile = game.stack.filter(
        (el) => !(el.setStatus === true) && !(el.discard === true),
      );

      privateMessage(currentWs, {
        type: 'devData',
        players: game.players,
        stack: game.stack,
        drawPile,
      });
    } else if (message.type === 'playTwoCardsIsOn') {
      // Initialise current player's config setting
      game.players[dynamicKey].twoCards = true;
    }
  });

  ws.on('close', () => {
    const playerOut = Object.keys(game.players).find((el) => el === clientId);
    if (playerOut) {
      game.players[playerOut].alive = false;
      broadcast({
        type: 'announcement',
        msg: `${game.players[playerOut].name} has left the game`,
      });
      console.log('client disconnected:', clientId);
      clients.delete(clientId);
      //clients = clients.filter((client) => client !== ws);
    } else console.log('client disconnected', clientId);
  });
});

app.get('/health', (req, res) => res.json({ status: 'ok' }));

server.listen(3000, () => console.log('Server listening on: 3000'));
