const { privateMessage, broadcastRoom } = require('../utils/messaging');
const { callToNope } = require('../utils/getInputWrappers');

const nopePlay = async function (gameRoom, ws, card, msg, cardMessages) {
  const game = gameRoom.game;
  const players = gameRoom.players;
  let dynamicKey = `player${game.state}`;
  let playerWs;
  for (const [key, value] of [...players.entries()]) {
    if (key.includes(dynamicKey)) playerWs = value;
  }

  let nopePlayerWsAll;
  let nopePlayerWs;
  let nope;
  let nopePromiseArray = [];

  const nopePlayers = Object.keys(game.players)
    .filter(
      (obj) =>
        game.players[obj].hand.some((card) => card.name === 'Nope') &&
        game.players[obj].alive === true,
    )
    .sort();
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
    privateMessage(playerWs, { type: 'nopeCountdown' });

  nopePlayerWsAll = [...players.entries()]
    .map((el) => {
      for (const player of nopePlayers) {
        if (el[0].includes(player)) return [el[0], el[1]];
      }
    })
    .filter((el) => el);

  nopePlayerWsAll.forEach((el) => {
    privateMessage(el[1], {
      type: 'nope',
      msg:
        game.players[dynamicKey].twoCards === true
          ? `Thieving ${game.players[dynamicKey].name} is trying to play two ${card} cards...`
          : `${game.players[dynamicKey].name} is trying to play a ${card}...`,
    });
    nopePromiseArray.push(callToNope(el[1], el[0].split('-')[0], msg));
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
      const twoCardsVariable =
        game.players[dynamicKey].twoCards === true ? 2 : 1;

      for (let i = 1; i <= twoCardsVariable; i++) {
        cardIndex = game.players[dynamicKey].hand.findIndex(
          (el) => el.name === card,
        );
        game.players[dynamicKey].hand[cardIndex].setStatus = true; // Card is now discarded
        game.players[dynamicKey].hand.splice(cardIndex, 1);
      }

      // cardIndex = game.players[dynamicKey].hand.findIndex(
      //   (el) => el.name === card,
      // );
      // game.players[dynamicKey].hand[cardIndex].setStatus = true; // Card is now discarded
      // game.players[dynamicKey].hand.splice(cardIndex, 1);

      // Send update object to nope victim
      gameRoom.setUpdateObjectPlayer(game.players[dynamicKey]);
      privateMessage(playerWs, gameRoom.getUpdateObject());
      gameRoom.clearUpdateObject();

      return true;
    }
  } catch (err) {}

  // Send update to nopePlayers which will force their UIs to 'hidden'
  nopePlayerWsAll.forEach((ws) => privateMessage(ws, { type: 'nopeClear' }));
};

module.exports = { nopePlay };
