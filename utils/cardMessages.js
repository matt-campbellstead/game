class CardMessages {
  defuse;
  attack;
  nope;
  skip;
  favour;
  shuffle;
  future;

  constructor() {
    this.defuse = {
      count: 0,
      messages: [
        'via catnip sandwiches💚',
        'via 3am flatulence💚',
        'via kitten therapy💚',
        'via participation in kitten yoga💚',
        'via belly rubs💚',
        'via laser pointer💚',
      ],
    };
    this.attack = {
      count: 0,
      messages: [
        '⚡️ fired the crab-a-pult🦀💨',
        '⚡️ deployed the thousand-year back hair🪮',
        '⚡️ unleashed the catterwocky👀',
        '⚡️ awakened the bear-o-dactyl🙀',
      ],
    };
    this.nope = {
      count: 0,
      messages: [
        '⛔️ a nope ninja, player1, delivered a wicked dragon kick and noped player2🫶🏻',
        '⛔️ player1 feeds player2 a nope sandwich with extra nopesauce (they got noped)🫶🏻',
        '⛔️ nopestradamus speaks the truth (player1 noped player2)🫶🏻',
        '⛔️ a jackanope bounds into the room (player1 noped player2)🫶🏻',
        '⛔️ player1 wins the nopebell peace price (they noped player2)🫶🏻',
      ],
    };
    this.skip = {
      count: 0,
      messages: [
        'commandeered a bunnyraptor🐇🦖',
        'crab walked with some crabs🦀🦀',
        'donned a portable cheetah butt💨',
        'engaged the hypergoat✨🐐',
      ],
    };
    this.favour = {
      count: 0,
      messages: [
        'gets enslaved by party squirrels 🐿️🐿️🐿️',
        'takes their friends beard-sailing on their beard boat 🧔🏼‍♂️',
        'asks for a back hair shampoo👀',
        'rubs peanut butter on their belly button and makes some new friends🌝',
      ],
    };
    this.shuffle = {
      count: 0,
      messages: [
        'a plague of bat farts descends from the sky🦇💨',
        'a transdimensional litter box materialises💩',
        'abacrab lincoln is elected president🇺🇸🫡',
        'an electromagnetic Pomeranian storm rolls in from the east ⚡️🌪️',
      ],
    };
    this.future = {
      count: 0,
      messages: [
        'rubbed the belly of a pig-a-corn 🐖🌽',
        'summoned the mantis shrimp 🦐',
        'asked the all-seeing goat wizard 🪄🐐',
        'feasted upon a unicorn enchilada and gained its enchilada powers 🦄🫔',
      ],
    };
  }

  getGenericMsg(player = '', card) {
    const dynamicField = `${card}`;
    let message = this[dynamicField].messages[this[dynamicField].count];
    message = `${player} ${message.toUpperCase()}`;

    if (this[dynamicField].count > this[dynamicField].messages.length - 1)
      return console.error('limit of messages reached for the future card.');

    this[dynamicField].count++;
    return message;
  }

  getAttackMsg(player1, player2) {
    let message = this.attack.messages[this.attack.count];
    message = `${player1} ${message.toUpperCase()}, forcing ${player2} to take two turns!`;

    if (this.attack.count > this.attack.messages.length - 1)
      return console.error('limit of messages reached for the future card.');

    this.attack.count++;
    return message;
  }

  getNopeMsg(player1, player2) {
    let message = this.nope.messages[this.nope.count];
    message = message
      .toUpperCase()
      .replace('PLAYER1', player1)
      .replace('PLAYER2', player2);

    if (this.nope.count > this.nope.messages.length - 1)
      return console.error('limit of messages reached for the future card.');

    this.nope.count++;
    return message;
  }
}

module.exports = CardMessages;
