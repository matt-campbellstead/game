const { privateMessage, broadcastRoom } = require('../utils/messaging');
const { callToNope } = require('../utils/callToNope');

const nopePlay = async function (gameRoom, ws, card, msg, cardMessages) {
  const game = gameRoom.game;
  const players = gameRoom.players;
  let dynamicKey = `player${game.state}`;
  let currentWs = [...players.values()][game.state - 1];

  let nopePlayerWsAll;
  let nopePlayerWs;
  let nope;
  let nopePromiseArray = [];

  const nopePlayers = Object.keys(game.players).filter(
    (obj) =>
      game.players[obj].hand.some((card) => card.name === 'Nope') &&
      game.players[obj].alive === true,
  );
  // Except the current player (they will not nope themselves)
  nopePlayers.forEach((player) => {
    let playerIndex;

    if (player === dynamicKey) {
      playerIndex = nopePlayers.indexOf(player);
      nopePlayers.splice(playerIndex, 1);
    }
  });
  // Send UI prompt to the current player to trigger countdown UI
  if (nopePlayers.length > 0)
    privateMessage(currentWs, { type: 'nopeCountdown' });

  nopePlayerWsAll = [...players.keys()]
    .map((el) => {
      for (const player of nopePlayers) {
        if (el.includes(player)) return players.get(el);
      }
    })
    .filter((el) => el);

  nopePlayerWsAll.forEach((el, index) => {
    privateMessage(el, {
      type: 'nope',
      msg: `${game.players[dynamicKey].name} is trying to play a ${card}...`,
    });
    nopePromiseArray.push(callToNope(el, nopePlayers[index], msg));
  });

  try {
    const nopeData = await Promise.any(nopePromiseArray);

    if (nopeData.data === true) {
      let nopePlayerKey;

      for (const [key, value] of players.entries()) {
        if (nopeData.nopePlayerWs === value) nopePlayerKey = key;
      }

      nopePlayerKey = nopePlayerKey.split('-')[0];

      // If there are any unsettled promises, resolve them manually?
      broadcastRoom(players, {
        type: 'announcement',
        msg: cardMessages.getNopeMsg(
          game.players[nopePlayerKey].name,
          game.players[dynamicKey].name,
        ),
        //msg: `${game.players[dynamicKey].name}'s play was noped by ${game.players[nopePlayerKey].name}!`,
      });

      // Send update to nopePlayers which will force their UIs to 'hidden'
      nopePlayerWsAll.forEach((ws) =>
        privateMessage(ws, { type: 'nopeClear' }),
      );
      //TODO:
      // Send update to active nopePlayer (the one that responded 'yes' to the nope prompt)
      privateMessage(nopeData.nopePlayerWs, {
        type: 'nopePlayer',
        msg: 'you noped that guy, Nopestradamus!',
      });

      // Remove Nope card from the hand of active nopePlayer
      let cardIndex = game.players[nopeData.clientKey].hand.findIndex(
        (el) => el.name === 'Nope',
      );
      game.players[nopeData.clientKey].hand.splice(cardIndex, 1);

      // Send update object to active nopePlayer
      gameRoom.setUpdateObjectPlayer(game.players[nopeData.clientKey]);
      privateMessage(nopeData.nopePlayerWs, gameRoom.getUpdateObject());
      gameRoom.clearUpdateObject();

      // Remove card from the hand that nope victim was trying to play -
      //  - 'card' variable is declared at the top of function
      cardIndex = game.players[dynamicKey].hand.findIndex(
        (el) => el.name === card,
      );
      game.players[dynamicKey].hand[cardIndex].setStatus = true; // Card is now discarded
      game.players[dynamicKey].hand.splice(cardIndex, 1);

      // Send update object to nope victim
      gameRoom.setUpdateObjectPlayer(game.players[dynamicKey]);
      privateMessage(currentWs, gameRoom.getUpdateObject());
      gameRoom.clearUpdateObject();

      return true;
    }
  } catch (err) {}

  // Send update to nopePlayers which will force their UIs to 'hidden'
  nopePlayerWsAll.forEach((ws) => privateMessage(ws, { type: 'nopeClear' }));
};

module.exports = { nopePlay };
