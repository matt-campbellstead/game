const { privateMessage, broadcastRoom } = require('../utils/messaging');

const skipPlay = function (gameRoom, ws, playObj) {
  const game = gameRoom.game;
  const players = gameRoom.players;
  let dynamicKey = `player${game.state}`;
  let currentWs = [...players.values()][game.state - 1];

  // Current player is using Skip as a defense against an Attack
  if (playObj.mode === 'defense') {
    gameRoom.setUpdateObjectPlayer(game.players[dynamicKey]);
    gameRoom.setUpdateObjectMsg(
      'You have played the skip card - your turn has automatically ended.',
    );

    privateMessage(currentWs, gameRoom.getUpdateObject());

    gameRoom.clearUpdateObject();
  } else if (playObj.mode === 'normal') {
    // CUrrent player is using Skip to simply skip their turn

    gameRoom.setUpdateObjectPlayer(game.players[dynamicKey]);

    gameRoom.setUpdateObjectMsg(
      'You have played the skip card - your turn has automatically ended.',
    );

    privateMessage(currentWs, gameRoom.getUpdateObject());

    gameRoom.clearUpdateObject();

    privateMessage(currentWs, {
      type: 'endTurn',
      mode: 'attack/skip',
    });

    game.turnPass();

    let nextPlayerWs = [...players.keys()].filter((el) =>
      el.includes(`player${game.state}`),
    );

    privateMessage(players.get(nextPlayerWs[0]), {
      type: 'startTurn',
    });
  }
};
module.exports = { skipPlay };
