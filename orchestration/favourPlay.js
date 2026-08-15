const { privateMessage, broadcastRoom } = require('../utils/messaging');
const { getInput } = require('../utils/getInput');
const logger = require('../utils/logger');

const favourPlay = function (gameRoom, ws, playObj, msg, cardMessages) {
  const game = gameRoom.game;
  const players = gameRoom.players;
  let dynamicKey = `player${game.state}`;
  let playerWs;
  for (const [key, value] of [...players.entries()]) {
    if (key.includes(`player${game.state}`)) playerWs = value;
  }

  privateMessage(playerWs, playObj);

  let victim;
  let victimDynamicKey;
  let victimWs;

  getInput(msg, 'favourInput', ws)
    .then((data) => {
      if (!data) throw new Error('data is missing!');
      victimDynamicKey = `player${data}`;

      victim = game.players[victimDynamicKey];
      let victimArr = [...players.keys()].filter((el) =>
        el.includes(victimDynamicKey),
      );

      victimWs = players.get(victimArr[0]);
      privateMessage(victimWs, {
        type: 'favourVictim',
      });

      return getInput(msg, 'favourVictimInput', victimWs);
    })
    .then((data) => {
      if (!data) throw new Error('data is missing!');
      const card = victim.hand[Number(data)];
      // Give card to current player
      game.players[dynamicKey].hand.push(card);
      // Splice() from original player's hand:
      victim.hand.splice(data, 1);

      // Update hand for current player
      gameRoom.getUpdateObject();
      gameRoom.setUpdateObjectPlayer();
      gameRoom.setUpdateObjectPlayer(game.players[dynamicKey]);
      privateMessage(playerWs, gameRoom.getUpdateObject());
      gameRoom.clearUpdateObject();

      // Also send to the victim so they see their card disappear!
      gameRoom.setUpdateObjectPlayer(victim);
      privateMessage(victimWs, gameRoom.getUpdateObject());
      gameRoom.clearUpdateObject();

      // Tell all clients
      broadcastRoom(players, {
        type: 'announcement',
        msg: `${cardMessages.getGenericMsg(game.players[dynamicKey].name, 'favour')} (obtained a favour from ${victim.name}).`,
      });
    })
    .catch((err) => {
      logger.error(err);
      console.error(err);
    });
};

module.exports = { favourPlay };
