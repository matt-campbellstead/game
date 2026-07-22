const { privateMessage, broadcastRoom } = require('../utils/messaging');

const attackPlay = function (gameRoom, ws) {
  let dynamicKey;
  let attackerWs;
  if (gameRoom.game.state === 1) {
    // If current player is player1 (state has already changed; attacker is player5)
    dynamicKey = `player5`;
    attackerWs = [...gameRoom.players.values()][4]; // Array index; it's the fifth item in array
  } else {
    dynamicKey = `player${gameRoom.game.state - 1}`; // added (-1) because state has already changed; attacker is previous player
    attackerWs = [...gameRoom.players.values()][gameRoom.game.state - 2]; // added (-1) because state changes prior to this function
  }

  gameRoom.setUpdateObjectPlayer(gameRoom.game.players[dynamicKey]);

  privateMessage(attackerWs, gameRoom.getUpdateObject());

  gameRoom.clearUpdateObject();

  privateMessage(attackerWs, {
    type: 'endTurn',
    mode: 'attack/skip',
  });

  let currentWs = [...gameRoom.players.keys()].filter((el) =>
    el.includes(`player${gameRoom.game.state}`),
  );

  privateMessage(gameRoom.players.get(currentWs[0]), {
    type: 'startTurn',
  });
};

module.exports = { attackPlay };
