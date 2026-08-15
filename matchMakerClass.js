const { GamePlay } = require('./gameplay');
const GameRoom = require('./orchestration/mainClass');
const CardMessages = require('./utils/cardMessages');
const { callToVote } = require('./utils/getInputWrappers');
const { initFunction } = require('./orchestration/initialise');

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

      //check for number 1 at 1st index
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
      console.log(voteData);
      if (voteData) return true;
    } catch (err) {
      console.log(err, 'Not all players voted for a rematch');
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
    // what needs to be reset on the client side?
    // i.e. what does the client side look like at the start of a new game?
    // reset game state back to the initialising stage
    gameRoom.state = 0;
    gameRoom.game = new GamePlay();
    gameRoom.cardMessages = new CardMessages();
    gameRoom.game.players = playersObjects;
    initFunction(gameRoom.game, gameRoom.players);
  }
  //TODO: refactor into these methods
  handleNewConnection() {}
  handleGameWon() {}
  handlePlayerOut() {}
}

module.exports = MatchMaker;
