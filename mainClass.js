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

class GameRoom {
  static count = 0;
  players;
  #updateObject = {
    type: 'updateHand',
    msg: 'Here is the updated set of cards for this hand.',
    player: null,
    // send the player their hands etc.
  };

  constructor(game) {
    this.id = `gameRoom${++GameRoom.count}`;
    this.game = game;
    this.players = new Map();
  }

  setPlayer(playerKey, playerValue) {
    this.players.set(playerKey, playerValue);
  }

  clearUpdateObject() {
    this.#updateObject.player = null;
    this.#updateObject.msg = null;
  }

  initFunction() {
    this.game.registerCard(BeardCat, 'Beard Cat', 4);
    this.game.registerCard(CatterMelon, 'Cattermelon', 4);
    this.game.registerCard(TacoCat, 'Taco Cat', 4);
    this.game.registerCard(HairyPotato, 'Hairy Potato Cat', 4);
    this.game.registerCard(RainbowRalphing, 'Rainbow Ralphing Cat', 4);
    this.game.registerCard(ExplodingKitten, 'Exploding Kitten', 4);
    this.game.registerCard(Defuse, 'Defuse', 6);
    this.game.registerCard(Attack, 'Attack', 4);
    this.game.registerCard(Favour, 'Favour', 4);
    this.game.registerCard(Nope, 'Nope', 5);
    this.game.registerCard(Shuffle, 'Shuffle', 4);
    this.game.registerCard(Skip, 'Skip', 4);
    this.game.registerCard(Future, 'See The Future', 5);
    this.game.initDefuse(25);
    this.game.initBombs(21);
    this.game.generateStack();
    this.game.dealCards();
    this.game.shuffle(this.game.stack);

    const playerWs = [...this.players.values()];
    playerWs.forEach((el, i) => {
      let dynamicKey = `player${i + 1}`;
      this.privateMessage(el, {
        player: this.game.players[dynamicKey],
        type: 'init',
        message: 'Game is initiated!',
      });
    });

    this.broadcastRoom({
      type: 'playersList',
      data: this.game.players,
    });

    const turnPassMsg = this.game.turnPass();

    this.privateMessage(playerWs[this.game.state - 1], {
      // this.privateMessage(this.players.get(`player-${this.game.state}`)
      type: 'startTurn',
    });

    this.broadcastRoom({
      type: 'gameviewUpdate',
      data: this.game.stack.filter(
        (el) => !(el.setStatus === true) && !(el.discard === true),
      ),
    });

    this.broadcastRoom({
      type: 'turnPass',
      msg: turnPassMsg,
    });

    Object.values(this.game.players)[0].count = 0;
    Object.values(this.game.cards)[0].count = 0;
  }

  registerPlayers(message) {
    if (message.type !== 'name')
      return console.log(
        'error processing message for player registration: registerPlayers()',
      );
    this.game.registerPlayer(message.playerName);
  }

  privateMessage(client, data) {
    if (client.readyState === WebSocket.OPEN) client.send(JSON.stringify(data));
  }

  broadcastRoom(data) {
    for (const [playerNumber, ws] of this.players) {
      if (ws.readyState === WebSocket.OPEN) ws.send(JSON.stringify(data));
    }
  }

  async runGame(ws, wss, msg) {
    const message = JSON.parse(msg);
    console.log('The parsed message is: ', message);

    const callToNope = (nopePlayerWs, clientKey) => {
      return getInput(msg, 'nopeInput', nopePlayerWs)
        .then((data) => {
          if (data === true) return { clientKey, nopePlayerWs, data };
        })
        .catch((err) => {
          throw err;
        });
    };

    const getInput = (msg, msgData, targetWs = ws) => {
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

    if (message.type === 'playCard') {
      let dynamicKey = `player${this.game.state}`;
      let currentWs = [...this.players.values()][this.game.state - 1];
      const card = message.msg;
      // --------------- CHECK FOR A NOPE; IF YES, PLAY IS INTERRUPTED ---------------
      let nopePlayerWsAll;
      let nopePlayerWs;
      let nope;
      let nopePromiseArray = [];

      const nopePlayers = Object.keys(this.game.players).filter(
        (obj) =>
          this.game.players[obj].hand.some((card) => card.name === 'Nope') &&
          this.game.players[obj].alive === true,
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
        this.privateMessage(currentWs, { type: 'nopeCountdown' });

      nopePlayerWsAll = [...this.players.keys()]
        .map((el) => {
          for (const player of nopePlayers) {
            if (el.includes(player)) return this.players.get(el);
          }
        })
        .filter((el) => el);

      nopePlayerWsAll.forEach((el, index) => {
        this.privateMessage(el, {
          type: 'nope',
          msg: `${this.game.players[dynamicKey].name} is trying to play a ${card}...`,
        });
        nopePromiseArray.push(callToNope(el, nopePlayers[index]));
      });

      try {
        const nopeData = await Promise.any(nopePromiseArray);

        if (nopeData.data === true) {
          // If there are any unsettled promises, resolve them manually?
          this.broadcastRoom({
            type: 'announcement',
            msg: `${this.game.players[dynamicKey].name}'s play was noped!`,
          });

          // Send update to nopePlayers which will force their UIs to 'hidden'
          nopePlayerWsAll.forEach((ws) =>
            this.privateMessage(ws, { type: 'nopeClear' }),
          );

          // Send update to active nopePlayer (the one that responded 'yes' to the nope prompt)
          this.privateMessage(nopeData.nopePlayerWs, {
            type: 'nopePlayer',
            msg: 'you noped that guy, Nopestradamus!',
          });

          // Remove Nope card from the hand of active nopePlayer
          let cardIndex = this.game.players[nopeData.clientKey].hand.findIndex(
            (el) => el.name === 'Nope',
          );
          this.game.players[nopeData.clientKey].hand.splice(cardIndex, 1);

          // Send update object to active nopePlayer
          this.#updateObject.player = this.game.players[nopeData.clientKey];
          this.privateMessage(nopeData.nopePlayerWs, this.#updateObject);
          this.clearUpdateObject();

          // Remove card from the hand that nope victim was trying to play -
          //  - 'card' variable is declared at the top of function
          cardIndex = this.game.players[dynamicKey].hand.findIndex(
            (el) => el.name === card,
          );
          this.game.players[dynamicKey].hand[cardIndex].setStatus = true; // Card is now discarded
          this.game.players[dynamicKey].hand.splice(cardIndex, 1);

          // Send update object to nope victim
          this.#updateObject.player = this.game.players[dynamicKey];
          this.privateMessage(currentWs, this.#updateObject);
          this.clearUpdateObject();

          return;
        }
      } catch (err) {
        console.log(err.message);
      }

      // Send update to nopePlayers which will force their UIs to 'hidden'
      nopePlayerWsAll.forEach((ws) =>
        this.privateMessage(ws, { type: 'nopeClear' }),
      );

      // --------------- NO NOPE: PLAY CONTINUES ---------------
      const playObj = this.game.turnPlay(card);
      console.log(`dynamicKey is ${dynamicKey}`);
      this.#updateObject.player = this.game.players[dynamicKey];

      // Send update object to current player
      this.privateMessage(currentWs, this.#updateObject);
      this.clearUpdateObject();

      if (playObj.type === 'skip') {
        // Current player is using Skip as a defense against an Attack
        if (playObj.mode === 'defense') {
          this.#updateObject.player = this.game.players[dynamicKey];
          this.#updateObject.msg =
            'You have played the skip card - your turn has automatically ended.';

          this.privateMessage(currentWs, this.#updateObject);
          this.clearUpdateObject();
        } else if (playObj.mode === 'normal') {
          // CUrrent player is using Skip to simply skip their turn
          this.#updateObject.player = this.game.players[dynamicKey];
          this.#updateObject.msg =
            'You have played the skip card - your turn has automatically ended.';

          this.privateMessage(currentWs, this.#updateObject);
          this.clearUpdateObject();

          this.privateMessage(currentWs, {
            type: 'endTurn',
            mode: 'attack/skip',
          });
          this.game.turnPass();

          let nextPlayerWs = [...this.players.keys()].filter((el) =>
            el.includes(`player${this.game.state}`),
          );

          this.privateMessage(this.players.get(nextPlayerWs[0]), {
            type: 'startTurn',
          });
        }
      }

      if (playObj.type === 'future') {
        this.privateMessage(currentWs, {
          type: 'future',
          data: playObj.data,
        });
      }

      if (playObj.type === 'twoCards') {
        this.privateMessage(currentWs, playObj);

        let victim;
        let victimDynamicKey;
        let victimArr;

        getInput(msg, 'stealInput1')
          .then((data) => {
            if (!data) throw new Error('no data in getInput function!');

            victimDynamicKey = `player${data}`;
            victim = this.game.players[victimDynamicKey];
            victimArr = [...this.players.keys()].filter((el) =>
              el.includes(victimDynamicKey),
            );

            return getInput(msg, 'stealInput2');
          })
          .then((data) => {
            if (!data) throw new Error('no data in getInput function!');

            const card = victim.hand[data];
            this.game.players[dynamicKey].hand.push(card);

            victim.hand.splice(data, 1);

            this.game.players[dynamicKey].twoCards = false;

            // Update hand for current player
            this.#updateObject.player = this.game.players[dynamicKey];
            this.privateMessage(currentWs, this.#updateObject);
            this.clearUpdateObject();
            // Also send to the victim so they see their card disappear!
            this.#updateObject.player = victim;
            const victimWs = this.players.get(victimArr[0]);
            this.privateMessage(victimWs, this.#updateObject);
            this.clearUpdateObject();

            // Tell all clients
            this.broadcastRoom({
              type: 'announcement',
              msg: `${this.game.players[dynamicKey].name} stole a card from ${victim.name}!!`,
            });
          })
          .catch((err) => console.log('error getting input:', err));
      }

      if (playObj.type === 'attack') {
        this.#updateObject.player = this.game.players[dynamicKey];
        this.privateMessage(currentWs, this.#updateObject);
        this.clearUpdateObject();
        this.privateMessage(currentWs, {
          type: 'endTurn',
          mode: 'attack/skip',
        });

        let nextPlayerWs = [...this.players.keys()].filter((el) =>
          el.includes(`player${this.game.state}`),
        );

        this.privateMessage(this.players.get(nextPlayerWs[0]), {
          type: 'startTurn',
        });
        // this.privateMessage(this.players.get(`player${this.game.state}`), {
        //   type: 'startTurn',
        // }); // ???
      }

      if (playObj.type === 'favour') {
        this.privateMessage(currentWs, playObj);
        let victim;
        let victimDynamicKey;
        let victimWs;

        getInput(msg, 'favourInput')
          .then((data) => {
            if (!data) throw new Error('data is missing!');
            victimDynamicKey = `player${data}`;

            victim = this.game.players[victimDynamicKey];
            let victimArr = [...this.players.keys()].filter((el) =>
              el.includes(victimDynamicKey),
            );

            victimWs = this.players.get(victimArr[0]);
            this.privateMessage(victimWs, {
              type: 'favourVictim',
            });

            return getInput(msg, 'favourVictimInput', victimWs);
          })
          .then((data) => {
            if (!data) throw new Error('data is missing!');
            const card = victim.hand[data];
            // Give card to current player
            this.game.players[dynamicKey].hand.push(card);
            // Splice() from original player's hand:
            victim.hand.splice(data, 1);

            // Update hand for current player
            this.#updateObject.player = this.game.players[dynamicKey];
            this.privateMessage(currentWs, this.#updateObject);
            this.clearUpdateObject();
            // Also send to the victim so they see their card disappear!
            this.#updateObject.player = victim;
            this.privateMessage(victimWs, this.#updateObject);
            this.clearUpdateObject();
            // Tell all clients
            this.broadcastRoom({
              type: 'announcement',
              msg: `${this.game.players[dynamicKey].name} rubbed peanut butter on their belly and made some new friends. (Got a card from ${victim.name})`,
            });
          })
          .catch((err) => console.log(err));
      }

      this.broadcastRoom({
        type: 'playCard',
        msg: playObj.msg,
      });
    }
    if (message.type === 'pickUp') {
      let dynamicKey = `player${this.game.state}`;
      let currentWs = [...this.players.values()][this.game.state - 1];
      this.game.pickUp().then((data) => {
        if (data.type === 'playerOut') {
          this.privateMessage(currentWs, data);

          this.broadcastRoom({ type: 'announcement', msg: data.msg });

          setTimeout(() => {
            const turnPassMsg = this.game.turnPass();
            if (turnPassMsg.type === 'winner') {
              this.broadcastRoom({
                type: 'announcement',
                msg: turnPassMsg.msg,
              });

              const winningClientWs = [...this.players.keys()].filter((el) =>
                el.includes(turnPassMsg.data[0]),
              );
              const winner = this.players.get(winningClientWs);

              this.privateMessage(winner, turnPassMsg);
            } else {
              let nextPlayerWs = [...this.players.keys()].filter((el) =>
                el.includes(`player${this.game.state}`),
              );

              this.privateMessage(this.players.get(nextPlayerWs[0]), {
                type: 'startTurn',
              });

              this.broadcastRoom({
                type: 'gameviewUpdate',
                data: this.game.stack.filter(
                  (el) => !(el.setStatus === true) && !(el.discard === true),
                ),
              });
              this.broadcastRoom({ type: 'announcement', msg: turnPassMsg });
            }
          }, 6000);

          return;
        }
        if (data.type === 'defuseBomb') {
          console.log('-------- dynamicKey is:', dynamicKey);
          const bombCard = data.card;

          // Tell current player
          this.privateMessage(currentWs, {
            type: 'defuseBomb',
            msg: 'You have picked up an Exploding Kitten!',
          });

          // Tel all clients - 'type' has to be different so as not to activate the UI for all players
          this.broadcastRoom({
            type: 'announcement',
            msg: data.msg,
          });

          // await input from client for the data to call this.game.reInsertBomb()
          getInput(msg, 'bombInput')
            .then((data) => {
              console.log('---- bomb input data:', data);
              if (!data)
                throw new Error(
                  'no exploding kitten data received from getInput()!',
                );

              this.game.reInsertBomb(bombCard, data);

              this.#updateObject.player = this.game.players[dynamicKey];
              this.#updateObject.msg = data.msg;
              console.log('---------- updateObject: ', this.#updateObject);
              // Tell current player
              this.privateMessage(currentWs, this.#updateObject);
              this.clearUpdateObject();

              // End current turn and get message from function
              let announcementMsg = this.game.endTurn(
                this.game.players[dynamicKey],
              );

              let nextPlayerWs = [...this.players.keys()].filter((el) =>
                el.includes(`player${this.game.state}`),
              );
              console.log('------------ next player is:', nextPlayerWs);

              this.privateMessage(this.players.get(nextPlayerWs[0]), {
                type: 'startTurn',
              });

              // Tell all clients
              this.broadcastRoom({
                type: 'announcement',
                msg: announcementMsg,
              });
            })
            .catch((err) => console.log('Bomb input failed:', err));

          return;
        }
        if (data.type === 'safeCard') {
          const announcementMsg = this.game.endTurn(
            this.game.players[dynamicKey],
          );

          let nextPlayerWs = [...this.players.keys()].filter((el) =>
            el.includes(`player${this.game.state}`),
          );

          this.privateMessage(this.players.get(nextPlayerWs[0]), {
            type: 'startTurn',
          });

          // Tell all clients
          this.broadcastRoom({
            type: 'announcement',
            msg: announcementMsg,
          });

          this.broadcastRoom({
            type: 'gameviewUpdate',
            data: this.game.stack.filter(
              (el) => !(el.setStatus === true) && !(el.discard === true),
            ),
          });

          // Tell individual client - current player

          this.#updateObject.player = this.game.players[dynamicKey];
          this.#updateObject.msg = data.msg;
          this.privateMessage(currentWs, this.#updateObject);
          this.clearUpdateObject();

          return;
        }
      });
    }
    if (message.type === 'displayData') {
      let currentWs = [...this.players.values()][this.game.state - 1];

      const drawPile = this.game.stack.filter(
        (el) => !(el.setStatus === true) && !(el.discard === true),
      );

      this.privateMessage(currentWs, {
        type: 'devData',
        players: this.game.players,
        stack: this.game.stack,
        drawPile,
      });
    }
    if (message.type === 'playTwoCardsIsOn') {
      let dynamicKey = `player${this.game.state}`;

      // Initialise current player's config setting
      this.game.players[dynamicKey].twoCards = true;
    }
  }
}

module.exports = GameRoom;
