const { privateMessage, broadcastRoom } = require('../utils/messaging');
const { getInput } = require('../utils/getInput');
const logger = require('../utils/logger');

const defuseBombFunction = function (gameRoom, data, msg, ws) {
  const game = gameRoom.game;
  const players = gameRoom.players;
  let dynamicKey = `player${game.state}`;
  let playerWs;
  for (const [key, value] of [...players.entries()]) {
    if (key.includes(`player${game.state}`)) playerWs = value;
  }

  const bombCard = data.card;

  // Tell current player
  privateMessage(playerWs, {
    type: 'defuseBomb',
    msg: 'You have picked up an Exploding Kitten!',
  });

  // Tel all clients - 'type' has to be different so as not to activate the UI for all players
  broadcastRoom(players, {
    type: 'announcement',
    msg: data.msg,
  });

  // await input from client for the data to call game.reInsertBomb()
  getInput(msg, 'bombInput', ws)
    .then((data) => {
      if (!data)
        throw new Error('no exploding kitten data received from getInput()!');

      game.reInsertBomb(bombCard, data);

      gameRoom.setUpdateObjectPlayer(game.players[dynamicKey]);
      gameRoom.setUpdateObjectMsg(data.msg);

      // Tell current player
      privateMessage(playerWs, gameRoom.getUpdateObject());
      gameRoom.clearUpdateObject();

      // End current turn and get message from function
      let announcementMsg = game.endTurn(game.players[dynamicKey]);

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
        type: 'playersHandsList',
        data: game.players, //Object.values(this.game.players).map((player) => player.hand),
      });
    })
    .catch((err) => {
      logger.error(`Bomb input failed (defuseBomb): ${err}`);
      console.error(`Bomb input failed (defuseBomb): ${err}`);
    });
  return;
};

module.exports = { defuseBombFunction };
