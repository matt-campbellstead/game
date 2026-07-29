const { privateMessage, broadcastRoom } = require('../utils/messaging');

const attackPlay = function (gameRoom, ws, data) {
  const attacker = `player${data[0].playerId}`;
  const currentPlayer = `player${data[1].playerId}`;

  const attackerWs = [...gameRoom.players.keys()].filter((el) =>
    el.includes(attacker),
  );

  gameRoom.setUpdateObjectPlayer(gameRoom.game.players[attacker]);

  privateMessage(
    gameRoom.players.get(attackerWs[0]),
    gameRoom.getUpdateObject(),
  );

  gameRoom.clearUpdateObject();

  privateMessage(gameRoom.players.get(attackerWs[0]), {
    type: 'endTurn',
    mode: 'attack/skip',
  });

  let currentWs = [...gameRoom.players.keys()].filter((el) =>
    el.includes(currentPlayer),
  );

  privateMessage(gameRoom.players.get(currentWs[0]), {
    type: 'startTurn',
  });
};

module.exports = { attackPlay };
