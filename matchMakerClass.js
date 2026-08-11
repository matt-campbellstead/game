const { GamePlay } = require('./gameplay');
const GameRoom = require('./orchestration/mainClass');

class MatchMaker {
  clientCounter;
  gameRooms;
  roomCounter;
  roomId;
  backfill;
  backfillRoomId;

  constructor() {
    this.clientCounter = 0;
    this.roomCounter = 1;
    this.roomId = `gameRoom${this.roomCounter}`;
    this.gameRooms = new Map();
    this.gameRooms.set(this.roomId, new GameRoom(new GamePlay()));
    this.backfill = false;
    this.backfillRoomId = null;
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

        //this.backfillMap.set(`player${difference}-${crypto.randomUUID()}`, ws);
        gameRoom.setPlayer(`player${difference}-${crypto.randomUUID()}`, ws);
        console.log(
          `Client connected at backfill stage1: player${difference}-/randomID/`,
        );
        return;
      }
      currentPlayers = Array.from(gameRoom.players.keys()).sort();

      // check for a player5 and if not, put one in
      const player5Bool = currentPlayers.some((el) => el.includes('player5'));
      if (!player5Bool) {
        //this.backfillMap.set(`player5-${crypto.randomUUID()}`, ws);
        gameRoom.setPlayer(`player5-${crypto.randomUUID()}`, ws);
        console.log(`Client connected at backfill stage2: player5-/randomID`);
        return;
      }
      currentPlayers = Array.from(gameRoom.players.keys()).sort();

      // then iterate over the following indexes to fill the gaps
      for (const [i, key] of currentPlayers.entries()) {
        if (i === 0) continue;
        lastIndex = currentPlayers[i - 1];
        if (Number(key.slice(6, 7)) - Number(lastIndex.slice(6, 7)) > 1) {
          // this.backfillMap.set(
          //   `player${Number(key.slice(6, 7) - 1)}-${crypto.randomUUID()}`,
          //   ws,
          // );
          gameRoom.setPlayer(
            `player${Number(key.slice(6, 7) - 1)}-${crypto.randomUUID()}`,
            ws,
          );
          console.log(
            `Client connected at backfill stage3: player${Number(key.slice(6, 7) - 1)}-/randomID`,
          );
          return;
        }
      }
    }
  }

  /**
       * old code
      let playerVariable;
  
      while (currentGameRoom.players.size < 5) {
        const currentPlayers = Array.from(currentGameRoom.players.keys());
        console.log(currentPlayers);
        for (const [i, value] of currentPlayers.entries()) {
          if (!value.includes(`player${i + 1}`)) {
            console.log(`${value} does not include 'player${i + 1}'`);
            playerVariable = `player${i + 1}`;
            break;
          }
        }
        if (!playerVariable) playerVariable = 'player5';
  
        console.log(playerVariable);
        clientId = `${playerVariable}-${crypto.randomUUID()}`;
        currentGameRoom.setPlayer(clientId, ws);
        console.log(currentGameRoom.players.keys());
      } */

  // evaluateRooms() {
  //   const dynamicKey = `gameRoom${this.roomCounter}`;
  //   const lastRoom = this.gameRooms.get(dynamicKey);
  //   // if (lastRoom.status === 0 && lastRoom.players.size === 5)
  //   //    return false;
  //   // if (lastRoom.status === 0 && lastRoom.players.size < 5) return true;
  //   if (lastRoom.status === 0)
  //     return lastRoom.players.size === 5 ? false : true;
  //   if (lastRoom.status === 1 || lastRoom.status === 2) return false;
  // }
}

module.exports = MatchMaker;
