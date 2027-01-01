const { GamePlay } = require('./gameplay');
const GameRoom = require('./orchestration/mainClass');
const CardMessages = require('./utils/cardMessages');
const { callToVote } = require('./utils/getInputWrappers');
const { initFunction } = require('./orchestration/initialise');
const { broadcastRoom, privateMessage } = require('./utils/messaging');

class MatchMaker {
  clientCounter;
  gameRooms;
  roomCounter;
  roomId;
  backfill;
  backfillRooms;

  constructor() {
    this.clientCounter = 0;
    this.roomCounter = 1;
    this.roomId = `gameRoom${this.roomCounter}`;
    this.gameRooms = new Map();
    this.gameRooms.set(this.roomId, new GameRoom(new GamePlay()));
    this.backfill = false;
    this.backfillRooms = [];
  }

  makeNewRoom() {
    this.clientCounter = 1;
    this.roomCounter++;
    this.roomId = `gameRoom${this.roomCounter}`;
    this.gameRooms.set(this.roomId, new GameRoom(new GamePlay()));
  }

  toggleBackfill() {
    this.backfill = this.backfill === true ? false : true;
  }

  backfillFunction(gameRoom, ws) {
    let currentPlayers;
    let lastIndex = 0;

    if (gameRoom.players.size < 5) {
      currentPlayers = Array.from(gameRoom.players.keys()).sort();

      if (Number(currentPlayers[0].slice(6, 7)) > 1) {
        const difference = Number(currentPlayers[0].slice(6, 7)) - 1;

        gameRoom.setPlayer(`player${difference}-${crypto.randomUUID()}`, ws);

        return;
      }
      currentPlayers = Array.from(gameRoom.players.keys()).sort();

      // check for a player5 and if not, put one in
      const player5Bool = currentPlayers.some((el) => el.includes('player5'));
      if (!player5Bool) {
        gameRoom.setPlayer(`player5-${crypto.randomUUID()}`, ws);
        return;
      }
      currentPlayers = Array.from(gameRoom.players.keys()).sort();

      // then iterate over the following indexes to fill the gaps
      for (const [i, key] of currentPlayers.entries()) {
        if (i === 0) continue;
        lastIndex = currentPlayers[i - 1];
        if (Number(key.slice(6, 7)) - Number(lastIndex.slice(6, 7)) > 1) {
          gameRoom.setPlayer(
            `player${Number(key.slice(6, 7) - 1)}-${crypto.randomUUID()}`,
            ws,
          );
          return;
        }
      }
    }
  }

  async rematchVote(gameRoom, msg) {
    let votersWs = [...gameRoom.players.values()];
    let promiseArray = [];

    votersWs.forEach((ws) => promiseArray.push(callToVote(msg, ws)));

    try {
      const voteData = await Promise.all(promiseArray);

      if (voteData) return true;
    } catch (err) {
      console.log('Not all players voted for a rematch');
    }
  }

  rematchInit(gameRoom) {
    console.log('----- STARTING THE REMATCH - GameRoom: ', gameRoom.id);
    // player reset fields: alive, hand, extraTurns
    const playersObjects = gameRoom.game.players;

    Object.keys(playersObjects).forEach((key) => {
      playersObjects[key].alive = true;
      playersObjects[key].hand = [];
      playersObjects[key].extraTurns = 0;
    });

    // delete state stored in memory that will no longer be needed
    delete gameRoom.game;
    delete gameRoom.cardMessages;

    // reset game state back to the initialising stage
    gameRoom.state = 0;
    gameRoom.game = new GamePlay();
    gameRoom.cardMessages = new CardMessages();
    gameRoom.game.players = playersObjects;

    initFunction(gameRoom.game, gameRoom.players);
  }

  handleNewConnection(ws) {
    let currentGameRoom;
    let clientId;

    if (!this.backfill) {
      this.clientCounter++;
      clientId = `player${this.clientCounter}-${crypto.randomUUID()}`;
      currentGameRoom = this.gameRooms.get(this.roomId);

      if (this.clientCounter <= 5) {
        currentGameRoom.setPlayer(clientId, ws);
      }

      if (this.clientCounter === 5)
        [...this.gameRooms].forEach((map) => map[1].printToConsole());

      if (this.clientCounter > 5) {
        this.makeNewRoom();
        currentGameRoom = this.gameRooms.get(this.roomId);
        clientId = `player${this.clientCounter}-${crypto.randomUUID()}`;
        currentGameRoom.setPlayer(clientId, ws);
      }
    }

    if (this.backfill) {
      currentGameRoom = this.gameRooms.get(this.backfillRooms[0]);
      console.log(
        'current game room on backfill mode is: ',
        currentGameRoom.id,
      );

      this.backfillFunction(currentGameRoom, ws);

      if (currentGameRoom.players.size === 5) this.backfillRooms.shift();

      if (this.backfillRooms.length < 1) {
        console.log('---- Backfill mode: OFF ----');
        this.toggleBackfill();
      }
    }
  }

  handleNameInputAndInit(currentMessageRoom, message, ws) {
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

  async handleGameWon(currentMessageRoom, msg) {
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

    const voteResult = await this.rematchVote(currentMessageRoom, msg);

    if (voteResult && currentMessageRoom.players.size === 5) {
      broadcastRoom(currentMessageRoom.players, {
        type: 'announcement',
        msg: '---- REMATCH STARTING! ----',
      });
      this.rematchInit(currentMessageRoom);
    }

    if (!voteResult) {
      currentMessageRoom.players.forEach((ws) =>
        ws.close(1000, 'Game finished'),
      );
      currentMessageRoom.status = 2;
    }
  }

  handleRoomAfterPlayerExit(currentMessageRoom, playerOut) {
    if (currentMessageRoom.status === 0) {
      if (!this.backfill) {
        this.toggleBackfill();
        console.log('---- Backfill mode: ON ----');
      }

      if (!this.backfillRooms.some((el) => el === currentMessageRoom.id)) {
        if (Number(currentMessageRoom.id.slice(-1)) === this.gameRooms.size) {
          this.makeNewRoom();
          this.clientCounter = 0;
        }
        this.backfillRooms.push(currentMessageRoom.id);
      }
    }

    //if currentMessageRoom.status === 0 && currentMessageRoom.players.size < 1 ... no longer eligible for backfill
    if (
      currentMessageRoom.status === 0 &&
      currentMessageRoom.players.size < 1
    ) {
      const roomIndex = this.backfillRooms.indexOf(currentMessageRoom.id);
      this.backfillRooms.splice(roomIndex, 1);

      if (this.backfillRooms.length < 1) {
        console.log('---- Backfill mode: OFF ----');
        this.toggleBackfill();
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
        for (const [key, value] of [...currentMessageRoom.players.entries()]) {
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
  }
}

module.exports = MatchMaker;
