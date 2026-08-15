const { privateMessage, broadcastRoom } = require('../utils/messaging');

const safeCardFunction = function (gameRoom, data) {
  const game = gameRoom.game;
  const players = gameRoom.players;
  let dynamicKey = `player${game.state}`;
  let playerWs;
  for (const [key, value] of [...players.entries()]) {
    if (key.includes(`player${game.state}`)) playerWs = value;
  }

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

  broadcastRoom(players, {
    type: 'playersHandsList',
    data: game.players, //Object.values(this.game.players).map((player) => player.hand),
  });

  // Tell individual client - current player
  gameRoom.setUpdateObjectPlayer(game.players[dynamicKey]);
  gameRoom.setUpdateObjectMsg(data.msg);
  privateMessage(playerWs, gameRoom.getUpdateObject());
  gameRoom.clearUpdateObject();

  return;
};

module.exports = { safeCardFunction };
