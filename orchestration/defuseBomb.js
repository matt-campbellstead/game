const { privateMessage, broadcastRoom } = require('../utils/messaging');
const { getInput } = require('../utils/getInput');

const defuseBombFunction = function (gameRoom, data, msg, ws) {
  const game = gameRoom.game;
  const players = gameRoom.players;
  let dynamicKey = `player${game.state}`;
  let currentWs = [...players.values()][game.state - 1];

  console.log('-------- dynamicKey is:', dynamicKey);
  const bombCard = data.card;

  // Tell current player
  privateMessage(currentWs, {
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
      console.log('---- bomb input data:', data);
      if (!data)
        throw new Error('no exploding kitten data received from getInput()!');

      game.reInsertBomb(bombCard, data);

      gameRoom.setUpdateObjectPlayer(game.players[dynamicKey]);
      gameRoom.setUpdateObjectMsg(data.msg);

      // Tell current player
      privateMessage(currentWs, gameRoom.getUpdateObject());
      gameRoom.clearUpdateObject();

      // End current turn and get message from function
      let announcementMsg = game.endTurn(game.players[dynamicKey]);

      let nextPlayerWs = [...players.keys()].filter((el) =>
        el.includes(`player${game.state}`),
      );
      console.log('- next player is:', nextPlayerWs);

      privateMessage(players.get(nextPlayerWs[0]), {
        type: 'startTurn',
      });

      // Tell all clients
      broadcastRoom(players, {
        type: 'announcement',
        msg: announcementMsg,
      });
    })
    .catch((err) => console.log('Bomb input failed:', err));

  return;
};

module.exports = { defuseBombFunction };
