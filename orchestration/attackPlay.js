const { privateMessage, broadcastRoom } = require('../utils/messaging');

const attackPlay = function (gameRoom, ws) {
  let dynamicKey = `player${gameRoom.game.state - 1}`; // added (-1) because state has already changed
  let currentWs = [...gameRoom.players.values()][gameRoom.game.state - 2]; // added (-1) because state changes prior to this function
  gameRoom.setUpdateObjectPlayer(gameRoom.game.players[dynamicKey]);

  privateMessage(currentWs, gameRoom.getUpdateObject());

  gameRoom.clearUpdateObject();

  privateMessage(currentWs, {
    type: 'endTurn',
    mode: 'attack/skip',
  });

  let nextPlayerWs = [...gameRoom.players.keys()].filter((el) =>
    el.includes(`player${gameRoom.game.state}`),
  );

  privateMessage(gameRoom.players.get(nextPlayerWs[0]), {
    type: 'startTurn',
  });
  // this.privateMessage(this.players.get(`player${this.game.state}`), {
  //   type: 'startTurn',
  // }); // ???
};

module.exports = { attackPlay };
