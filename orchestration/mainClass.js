const logger = require('../utils/logger');
const padAndPrintStr = require('../utils/padAndPrintStr');
const { nopePlay } = require('./nopePlay');
const { skipPlay } = require('./skipPlay');
const { twoCardsPlay } = require('./twoCards');
const { attackPlay } = require('./attackPlay');
const { favourPlay } = require('./favourPlay');

const { privateMessage, broadcastRoom } = require('../utils/messaging');
const CardMessages = require('../utils/cardMessages');
const { defuseBombFunction } = require('./defuseBomb');
const { safeCardFunction } = require('./safeCard');
const { playerOutFunction } = require('./playerOut');

class GameRoom {
  static count = 0;
  players;
  #updateObject = {
    type: 'updateHand',
    msg: 'Here is the updated set of cards for this hand.',
    player: null,
    // send the player their hands etc.
  };
  cardMessages;
  status;
  voteCount;
  winners;

  constructor(game) {
    this.id = `gameRoom${++GameRoom.count}`;
    this.game = game;
    this.players = new Map();
    this.cardMessages = new CardMessages();
    this.status = 0;
    this.voteCount = 0;
    //TODO:
    this.winners = [];
  }

  printToConsole() {
    console.log(`Displaying ${this.id}...`);
    padAndPrintStr(`room status: ${this.status}`, 5);
    padAndPrintStr('game players:', 5);

    const playersObject = this.game.players;
    for (const [key, value] of Object.entries(playersObject)) {
      const playerObject = Object.values(value);
      padAndPrintStr(
        `${key}: "${playerObject[1]}", ${playerObject[playerObject.length - 1]}`,
        10,
      );
    }

    padAndPrintStr(`game state: ${this.game.state}`, 5);
    padAndPrintStr(`game player count: ${this.game.playerCounter}`, 5);
    padAndPrintStr('players(clients):', 5);
    [...this.players].forEach((el) => {
      padAndPrintStr(`${el[0]}`, 10);
    });
  }

  setPlayer(playerKey, playerValue) {
    this.players.set(playerKey, playerValue);
  }

  registerPlayers(message, currentPlayer) {
    if (message.type !== 'name')
      return console.error(
        'error processing message for player registration: registerPlayers()',
      );
    const currentPlayerStr = currentPlayer.split('-')[0];
    this.game.registerPlayer(message.playerName, currentPlayerStr);
  }

  setUpdateObjectPlayer(player) {
    this.#updateObject.player = player;
  }

  setUpdateObjectMsg(msg) {
    this.#updateObject.msg = msg;
  }

  getUpdateObject() {
    return this.#updateObject;
  }

  clearUpdateObject() {
    this.#updateObject.player = null;
    this.#updateObject.msg = null;
  }

  async runGame(ws, wss, msg) {
    const message = JSON.parse(msg);

    if (message.type === 'playCard') {
      const card = message.msg;

      // -- CHECK FOR A NOPE; IF YES, PLAY IS INTERRUPTED -----
      const nopeBoolean = await nopePlay(
        this,
        ws,
        card,
        msg,
        this.cardMessages,
      );
      if (nopeBoolean) return;
      // -- NO NOPE: PLAY CONTINUES ----
      let playObj;
      try {
        playObj = this.game.turnPlay(card, this.cardMessages);
      } catch (err) {
        console.error(err);
      }

      let dynamicKey = `player${this.game.state}`;
      let currentWs;
      for (const [key, value] of [...this.players.entries()]) {
        if (key.includes(`player${this.game.state}`)) currentWs = value;
      }

      this.#updateObject.player = this.game.players[dynamicKey];

      // Send update object to current player
      privateMessage(currentWs, this.#updateObject);
      this.clearUpdateObject();

      if (playObj.type === 'skip') skipPlay(this, ws, playObj);

      if (playObj.type === 'future')
        privateMessage(currentWs, {
          type: 'future',
          data: playObj.data,
        });

      if (playObj.type === 'twoCards') twoCardsPlay(this, ws, playObj, msg);

      if (playObj.type === 'attack') attackPlay(this, ws, playObj.data);

      if (playObj.type === 'favour')
        favourPlay(this, ws, playObj, msg, this.cardMessages);

      broadcastRoom(this.players, {
        type: 'playCard',
        subtype: playObj.type,
        msg: playObj.msg,
      });

      broadcastRoom(this.players, {
        type: 'playersHandsList',
        data: this.game.players, //Object.values(this.game.players).map((player) => player.hand),
      });
    }

    if (message.type === 'pickUp') {
      this.game.pickUp(this.cardMessages).then((data) => {
        if (data.type === 'playerOut') playerOutFunction(this, data);

        if (data.type === 'defuseBomb') defuseBombFunction(this, data, msg, ws);

        if (data.type === 'safeCard') safeCardFunction(this, data);
      });
    }

    if (message.type === 'playTwoCardsIsOn') {
      let dynamicKey = `player${this.game.state}`;

      // Initialise current player's config setting
      this.game.players[dynamicKey].twoCards = true;
    }

    if (message.type === 'displayData') {
      let currentWs = [...this.players.values()][this.game.state - 1];

      const drawPile = this.game.stack.filter(
        (el) => !(el.setStatus === true) && !(el.discard === true),
      );

      privateMessage(currentWs, {
        type: 'devData',
        players: this.game.players,
        stack: this.game.stack,
        drawPile,
      });
    }
  }
}

module.exports = GameRoom;
