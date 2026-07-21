const { privateMessage, broadcastRoom } = require('../utils/messaging');

const safeCardFunction = function (gameRoom, data) {
  const game = gameRoom.game;
  const players = gameRoom.players;
  let dynamicKey = `player${game.state}`;
  let currentWs = [...players.values()][game.state - 1];

  const announcementMsg = game.endTurn(game.players[dynamicKey]);

  let nextPlayerWs = [...players.keys()].filter((el) =>
    el.includes(`player${game.state}`),
  );

  privateMessage(players.get(nextPlayerWs[0]), {
    type: 'startTurn',
  });

  // Tell all clients
  broadcastRoom(players, {
    type: 'announcement',
    msg: announcementMsg,
  });

  broadcastRoom(players, {
    type: 'gameviewUpdate',
    data: game.stack.filter(
      (el) => !(el.setStatus === true) && !(el.discard === true),
    ),
  });

  // Tell individual client - current player
  gameRoom.setUpdateObjectPlayer(game.players[dynamicKey]);
  gameRoom.setUpdateObjectMsg(data.msg);
  privateMessage(currentWs, gameRoom.getUpdateObject());
  gameRoom.clearUpdateObject();

  return;
};

module.exports = { safeCardFunction };
