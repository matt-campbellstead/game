const {
  BeardCat,
  CatterMelon,
  TacoCat,
  HairyPotato,
  RainbowRalphing,
  ExplodingKitten,
  Defuse,
  Attack,
  Favour,
  Nope,
  Shuffle,
  Skip,
  Future,
} = require('../gameplay');

const { privateMessage, broadcastRoom } = require('../utils/messaging');

const initFunction = function (game, clients) {
  game.registerCard(BeardCat, 'Beard Cat', 4);
  game.registerCard(CatterMelon, 'Cattermelon', 4);
  game.registerCard(TacoCat, 'Taco Cat', 4);
  game.registerCard(HairyPotato, 'Hairy Potato Cat', 4);
  game.registerCard(RainbowRalphing, 'Rainbow Ralphing Cat', 4);
  game.registerCard(ExplodingKitten, 'Exploding Kitten', 4);
  game.registerCard(Defuse, 'Defuse', 6);
  game.registerCard(Attack, 'Attack', 4);
  game.registerCard(Favour, 'Favour', 4);
  game.registerCard(Nope, 'Nope', 5);
  game.registerCard(Shuffle, 'Shuffle', 4);
  game.registerCard(Skip, 'Skip', 4);
  game.registerCard(Future, 'See The Future', 5);
  game.initDefuse(25);
  game.initBombs(21);
  game.generateStack();
  game.dealCards();
  game.shuffle(game.stack);

  const playerWs = [...clients.entries()];
  playerWs.forEach((el) => {
    const dynamicKey = el[0].split('-')[0];

    privateMessage(el[1], {
      player: game.players[dynamicKey],
      type: 'init',
      message: 'Game is initiated!',
    });
  });

  broadcastRoom(clients, {
    type: 'playersHandsList',
    data: game.players,
  });

  const turnPassMsg = game.turnPass();

  let firstPlayerWs;
  playerWs.forEach((clientEntry) => {
    if (clientEntry[0].includes('player1')) firstPlayerWs = clientEntry[1];
  });

  privateMessage(firstPlayerWs, {
    type: 'startTurn',
  });

  broadcastRoom(clients, {
    type: 'gameviewUpdate',
    data: game.stack.filter(
      (el) => !(el.setStatus === true) && !(el.discard === true),
    ),
  });

  broadcastRoom(clients, {
    type: 'turnPass',
    msg: turnPassMsg,
  });

  Object.values(game.players)[0].count = 0;
  Object.values(game.cards)[0].count = 0;
};

module.exports = { initFunction };
