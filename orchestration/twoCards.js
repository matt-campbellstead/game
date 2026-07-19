const { getInput } = require('../utils/getInput');
const { privateMessage, broadcastRoom } = require('../utils/messaging');

const twoCardsPlay = function (gameRoom, ws, playObj, msg) {
  let dynamicKey = `player${game.state}`;
  let currentWs = [...players.values()][game.state - 1];

  privateMessage(currentWs, playObj);

  let victim;
  let victimDynamicKey;
  let victimArr;

  getInput(msg, 'stealInput1')
    .then((data) => {
      if (!data) throw new Error('no data in getInput function!');

      victimDynamicKey = `player${data}`;
      victim = game.players[victimDynamicKey];
      victimArr = [...players.keys()].filter((el) =>
        el.includes(victimDynamicKey),
      );

      return getInput(msg, 'stealInput2');
    })
    .then((data) => {
      if (!data) throw new Error('no data in getInput function!');

      const card = victim.hand[data];
      game.players[dynamicKey].hand.push(card);

      victim.hand.splice(data, 1);

      game.players[dynamicKey].twoCards = false;

      // Update hand for current player
      updateObject.player = game.players[dynamicKey];
      privateMessage(currentWs, updateObject);
      clearUpdateObject();
      // Also send to the victim so they see their card disappear!
      updateObject.player = victim;
      const victimWs = players.get(victimArr[0]);
      privateMessage(victimWs, updateObject);
      clearUpdateObject();

      // Tell all clients
      broadcastRoom({
        type: 'announcement',
        msg: `${game.players[dynamicKey].name} stole a card from ${victim.name}!!`,
      });
    })
    .catch((err) => console.log('error getting input:', err));
};

module.exports = { twoCardsPlay };
