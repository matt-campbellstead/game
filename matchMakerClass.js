const { GamePlay } = require('./gameplay');
const GameRoom = require('./orchestration/mainClass');

class MatchMaker {
  clientCounter;
  gameRooms;
  roomCounter;
  roomId;

  constructor() {
    this.clientCounter = 0;
    this.roomCounter = 1;
    this.roomId = `gameRoom${this.roomCounter}`;
    this.gameRooms = new Map();
    this.gameRooms.set(this.roomId, new GameRoom(new GamePlay()));
  }

  makeNewRoom() {
    this.clientCounter = 1;
    this.roomCounter++;
    this.roomId = `gameRoom${this.roomCounter}`;
    this.gameRooms.set(this.roomId, new GameRoom(new GamePlay()));
  }
}

module.exports = MatchMaker;
