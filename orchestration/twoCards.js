const logger = require('../utils/logger');
const { getInput } = require('../utils/getInput');
const { privateMessage, broadcastRoom } = require('../utils/messaging');

const twoCardsPlay = function (gameRoom, ws, playObj, msg) {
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
  let victimArr;

  getInput(msg, 'stealInput1', ws)
    .then((data) => {
      if (!data) throw new Error('no data in getInput function!');

      victimDynamicKey = `player${data}`;
      victim = game.players[victimDynamicKey];
      victimArr = [...players.keys()].filter((el) =>
        el.includes(victimDynamicKey),
      );

      return getInput(msg, 'stealInput2', ws);
    })
    .then((data) => {
      if (!data) throw new Error('no data in getInput function!');

      const card = victim.hand[Number(data)];
      game.players[dynamicKey].hand.push(card);

      victim.hand.splice(data, 1);

      game.players[dynamicKey].twoCards = false;

      // Update hand for current player
      gameRoom.setUpdateObjectPlayer(game.players[dynamicKey]);
      privateMessage(playerWs, gameRoom.getUpdateObject());
      gameRoom.clearUpdateObject();
      // Also send to the victim so they see their card disappear!
      gameRoom.setUpdateObjectPlayer(victim);

      const victimWs = players.get(victimArr[0]);
      privateMessage(victimWs, gameRoom.getUpdateObject());
      gameRoom.clearUpdateObject();

      // Tell all clients
      broadcastRoom(players, {
        type: 'announcement',
        msg: `${game.players[dynamicKey].name} stole a card from ${victim.name}!!`,
      });
    })
    .catch((err) => {
      logger.error(`error getting input (twoCards): ${err}`);
      console.error(`error getting input (twoCards): ${err}`);
    });
};

module.exports = { twoCardsPlay };
