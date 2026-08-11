class Card {
  static count = 0;
  constructor(name) {
    this.cardId = ++Card.count;
    this.name = name;
  }

  set count(number) {
    Card.count = number;
  }

  set setStatus(val) {
    this.inactive = val;
  }

  get setStatus() {
    return this.inactive;
  }

  set discard(val) {
    this.discarded = val;
  }

  get discard() {
    return this.discarded;
  }
}

class Player {
  static count = 0;
  constructor(name, id) {
    Player.count++;
    this.playerId = id;
    this.name = name;
    this.hand = [];
    this.extraTurns = 0;
    this.alive = true;
  }

  set count(number) {
    Player.count = number;
  }

  set latestCard(card) {
    this.hand.push(card);
  }
}

class GamePlay {
  constructor() {
    this.stack = [];
    this.cards = {};
    this.players = {};
    this.cardCounter = 0;
    this.playerCounter = 0;
    this.state = 0;
  }

  registerCard(className, cardName, quantity) {
    for (let i = 1; i <= quantity; i++) {
      this.cardCounter++;
      const dynamicKey = `card${this.cardCounter}`;
      this.cards[dynamicKey] = new className(cardName);
    }
  }

  registerPlayer(name, currentPlayer) {
    this.playerCounter++;
    const id = Number(currentPlayer.slice(-1));
    this.players[currentPlayer] = new Player(name, id);
  }

  initDefuse(cardIndex) {
    let cardCount = cardIndex;
    Object.keys(this.players).forEach((obj) => {
      const dynamicKey = `card${cardCount}`;
      this.players[obj].latestCard = this.cards[dynamicKey];
      this.cards[dynamicKey].setStatus = true;
      cardCount++;
    });
  }

  shuffle(array) {
    let currentIndex = array.length;

    while (currentIndex != 0) {
      let randomIndex = Math.floor(Math.random() * currentIndex);
      currentIndex--;

      [array[currentIndex], array[randomIndex]] = [
        array[randomIndex],
        array[currentIndex],
      ];
    }
  }

  initBombs(cardIndex) {
    let z = cardIndex;

    if (Player.count === 4) cards.card21.setStatus = true;
    else if (Player.count === 3) {
      for (let i = 1; i <= Player.count - 1; i++) {
        const dynamicKey = `card${z}`;
        this.cards[dynamicKey].setStatus = true;
        z++;
      }
    } else if (Player.count === 2) {
      for (let i = 1; i <= Player.count + 1; i++) {
        const dynamicKey = `card${z}`;
        this.cards[dynamicKey].setStatus = true;
        z++;
      }
    }
  }

  generateStack() {
    Object.values(this.cards).forEach((el) => {
      if (!el.inactive) this.stack.push(el);
    });

    this.shuffle(this.stack);
  }

  dealCards() {
    const players = Object.keys(this.players);
    let cardCounter = 1;

    players.forEach((obj) => {
      let currentCard;

      for (let i = 1; i <= 7; i++) {
        currentCard = this.stack.at(this.stack.length - cardCounter);

        while (currentCard.name === 'Exploding Kitten') {
          cardCounter++;
          currentCard = this.stack.at(this.stack.length - cardCounter);
        }
        this.players[obj].latestCard = currentCard;
        currentCard.setStatus = true;
        cardCounter++;
      }
      return;
    });
  }

  turnPass() {
    const numberOfPlayers = Object.keys(this.players).length;

    if (this.state < numberOfPlayers) {
      this.state++;
    } else if (this.state >= numberOfPlayers) {
      this.state = 1;
    }

    let dynamicKey = `player${this.state}`;
    let currentPlayer = this.players[dynamicKey];

    while (!currentPlayer.alive) {
      if (this.state < numberOfPlayers) {
        this.state++;
      } else if (this.state >= numberOfPlayers) {
        this.state = 1;
      }
      dynamicKey = `player${this.state}`;
      currentPlayer = this.players[dynamicKey];
    }

    let playersAlive = Object.keys(this.players).filter(
      (key) => this.players[key].alive === true,
    );

    if (playersAlive.length === 1) {
      const winnerKey = playersAlive[0];
      return {
        type: 'winner',
        msg: `Player ${this.players[winnerKey].name} is the winner!!`,
        data: playersAlive,
      };
    } else {
      return `It is now ${currentPlayer?.name}'s turn!`;
    }
  }

  turnPlay(cardName, cardMessages) {
    const dynamicKey = `player${this.state}`;
    const currentPlayer = this.players[dynamicKey];

    // Play
    return this.playCard(currentPlayer, cardName, cardMessages);
  }

  playTwoCards(currentPlayer, cardName) {
    if (
      cardName === 'Beard Cat' ||
      cardName === 'Cattermelon' ||
      cardName === 'Taco Cat' ||
      cardName === 'Hairy Potato Cat' ||
      cardName === 'Rainbow Ralphing Cat'
    ) {
      const array = currentPlayer.hand.filter((el) => el.name === cardName);
      if (array.length < 2)
        return {
          type: 'error',
          msg: `Naughty ${currentPlayer.name} tried to pull a fast one! (Only one card)`,
        };

      const [a, b] = array;

      return {
        type: 'twoCards',
        data: [a, b],
      };
    } else
      return {
        type: 'error',
        msg: `Naughty ${currentPlayer.name} tried to pull a fast one! (Is not a cat card!)`,
      };
  }
  playCard(currentPlayer, cardName, cardMessages) {
    // Locate the index of the card in the player's 'hand' array
    const cardIndex = currentPlayer?.hand?.findIndex(
      (el) => el.name === cardName,
    );
    // Set current card as equal to the element at that index in the array
    const currentCard = currentPlayer.hand[cardIndex];
    //TODO: put a big error catching if statement that returns an object with data if the 'currentCard' is undefined

    if (currentPlayer.twoCards === true) {
      const twoCardsData = this.playTwoCards(currentPlayer, cardName);

      if (twoCardsData.type === 'error')
        return {
          type: 'error',
          msg: twoCardsData.msg,
        };

      const [cardA, cardB] = twoCardsData.data;

      cardA.discard = true;
      cardB.discard = true;

      // fix this splicing function
      for (let i = 1; i <= 2; i++) {
        let cardIndex = currentPlayer.hand.findIndex(
          (el) => el.name === cardName,
        );
        currentPlayer.hand.splice(cardIndex, 1);
      }

      return {
        type: 'twoCards',
        msg: `${currentPlayer.name} plays a pair of ${cardName}s! Whose card is about to be stolen? 👀`,
      };
    } else {
      // Discard the card (in discard pile) and print to the console
      currentPlayer.hand[cardIndex].discard = true;
      const catCardMsg = `${currentPlayer.name} plays ${cardName}! (Which does absolutely nothing😹)`;

      // Remove card from the player's 'hand' array
      currentPlayer?.hand.splice(cardIndex, 1);

      // Play options depending on the card
      if (
        cardName === 'Beard Cat' ||
        cardName === 'Cattermelon' ||
        cardName === 'Taco Cat' ||
        cardName === 'Hairy Potato Cat' ||
        cardName === 'Rainbow Ralphing Cat'
      ) {
        return {
          type: 'catCard',
          msg: catCardMsg,
        };
      }

      if (cardName === 'Skip') {
        if (currentPlayer.extraTurns === 1) {
          currentPlayer.extraTurns++;
          return {
            type: 'skip',
            mode: 'defense',
            msg: `${cardMessages.getGenericMsg(currentPlayer.name, 'skip')} and skipped their turn (as a defense against the attack)`,
          };
        } else {
          return {
            type: 'skip',
            mode: 'normal',
            msg: `${cardMessages.getGenericMsg(currentPlayer.name, 'skip')} and skipped their turn!`,
          };
        }
      }
    }

    if (cardName === 'See The Future') {
      const data = currentCard.previewThreeCards(this.stack);
      return {
        type: 'future',
        msg: `${cardMessages.getGenericMsg(currentPlayer.name, 'future')} to see the future!`,
        data,
      };
    }

    if (cardName === 'Attack') {
      if (currentPlayer.extraTurns === 1)
        // In this case the current player is playing an Attack after being the
        currentPlayer.extraTurns = 0; // -> victim of an Attack; this nullifies the effects of that previous Attack

      const numberOfPlayers = Object.keys(this.players).length;

      let dynamicKey = `player${
        this.state === numberOfPlayers ? 1 : this.state + 1
      }`;

      let nextPlayer = this.players[dynamicKey];

      // But, the next player could have the 'alive' property set to FALSE (they are dead);
      // then the number must move on until it corresponds with a player with 'alive' property set to TRUE

      let counter = 1; // state = 4; counter = 1; nextPlayer = player5
      while (!nextPlayer.alive) {
        // player5.alive = false
        if (counter >= numberOfPlayers) {
          // numberOfPlayers = 5
          dynamicKey = 'player1';
        } else {
          counter++; // counter = 2
          dynamicKey = `player${this.state + counter}`; // 1 + 2 = 3; player3
        }
        nextPlayer = this.players[dynamicKey]; // nextPlayer = player1
      }

      // Finally, the nextPlayer has been selected and is given an extra turn
      nextPlayer.extraTurns = 1;

      this.turnPass();
      return {
        type: 'attack',
        msg: `${cardMessages.getAttackMsg(currentPlayer.name, nextPlayer.name)}😱`,
        data: [currentPlayer, nextPlayer],
      };
    }

    if (cardName === 'Shuffle') {
      this.shuffle(this.stack);
      return {
        type: 'shuffle',
        msg: `${cardMessages.getGenericMsg(undefined, 'shuffle')} (the draw pile is shuffled)`,
      };
    }

    if (cardName === 'Favour') {
      return {
        type: 'favour',
        msg: `${currentPlayer.name} is looking for a favour...`,
      };
    }
  }

  reInsertBomb(card, index) {
    // USE Array.prototype.concat()
    // Split the array at the position of 'index' into two new arrays
    const newArr1 = this.stack.slice(index);
    const newArr2 = this.stack.slice(0, index);
    // Insert new item at the end of the array containing the first half of the original array
    newArr2.push(card);
    // Join the two arrays together
    const newArr3 = newArr2.concat(newArr1);
    this.stack = newArr3;

    return;
  }

  async pickUp(cardMessages) {
    const dynamicKey = `player${this.state}`;
    const currentPlayer = this.players[dynamicKey];

    // End your turn by drawing a card from the top of the Draw Pile
    const pickupCard = this.stack.findLast(
      (el) => !(el.setStatus === true) && !(el.discard === true),
    );
    if (!pickupCard)
      return { type: 'error', msg: 'Error: no card was picked up!' };

    // If the drawn card is an Exploding kitten, there are two scenarios: with or without a Defuse card
    // 1) Game over for current player
    if (
      pickupCard.name === 'Exploding Kitten' &&
      !currentPlayer.hand.some((el) => el.name === 'Defuse')
    ) {
      pickupCard.setStatus = true;
      pickupCard.discard = true;

      return pickupCard.gameEnd(currentPlayer);

      // 2) Player uses Defuse - player still in the game
    } else if (
      pickupCard.name === 'Exploding Kitten' &&
      currentPlayer.hand.some((el) => el.name === 'Defuse')
    ) {
      // Remove exploding kitten from the stack (added back in shortly after this)
      const bombIndex = this.stack.indexOf(pickupCard);
      this.stack.splice(bombIndex, 1);

      // Identify and remove Defuse card from player's hand
      const currentIndex = currentPlayer.hand.findIndex(
        (el) => el.name === 'Defuse',
      );
      currentPlayer.hand[currentIndex].discard = true;
      currentPlayer.hand.splice(currentIndex, 1);
      return {
        type: 'defuseBomb',
        card: pickupCard,
        msg: `${currentPlayer.name} picked up an EXPLODING KITTEN🙀 but defused it ${cardMessages.getGenericMsg(undefined, 'defuse')}`,
      };
    } else {
      currentPlayer.latestCard = pickupCard;
      pickupCard.setStatus = true;

      return {
        type: 'safeCard',
        msg: `Player ${currentPlayer.name}, you have picked up card: ${pickupCard.name}`,
      };
    }
  }
  endTurn(currentPlayer) {
    // If the twoCards propery is accidentally on
    if (currentPlayer.twoCards) currentPlayer.twoCards = false;
    // Next player
    if (currentPlayer.extraTurns === 0 || currentPlayer.extraTurns === 2) {
      currentPlayer.extraTurns = currentPlayer.extraTurns === 2 ? 0 : 0;
      return this.turnPass();
      //return pickupMsg;
    } else if (currentPlayer.extraTurns === 1) {
      currentPlayer.extraTurns++;
      return `${currentPlayer.name} must still pick up another card to end their turn! 💩`;
    }
  }
}

class CatCard extends Card {
  constructor(name) {
    super(name);
    this.class = 'catcard';
    this.img = '/assets/Cat-Icon-PNG-Photo.png';
  }
}
class RainbowRalphing extends CatCard {}
class BeardCat extends CatCard {}
class CatterMelon extends CatCard {}
class TacoCat extends CatCard {}
class HairyPotato extends CatCard {}

class Defuse extends Card {
  constructor(name) {
    super(name);
    this.class = 'defuse';
    this.img =
      '/assets/h09HXnnNby_jSSp4FtqQYBrS6cMkU1rAYVJEqsV7dbZV10_Hr3wr4qqOJmRnzKCyw5IY5BCo0A=s900-c-k-c0x00ffffff-no-rj-4170380086.jpg';
  }
}
class Attack extends Card {
  constructor(name) {
    super(name);
    this.class = 'attack';
    this.img = '/assets/lightning-bolt-512-583274793.gif';
  }
}
class Favour extends Card {
  constructor(name) {
    super(name);
    this.class = 'favour';
    this.img = '/assets/Black-Heart-Flat-icon.png';
  }
}
class Nope extends Card {
  constructor(name) {
    super(name);
    this.class = 'nope';
    this.img =
      '/assets/1000_F_1029556618_924vb5QAwErhNiJZxySv7ds6d1OJPtWc-3654371731.jpg';
  }
}
class Shuffle extends Card {
  constructor(name) {
    super(name);
    this.class = 'shuffle';
    this.img =
      '/assets/cHJpdmF0ZS9sci9pbWFnZXMvd2Vic2l0ZS8yMDI0LTAzL3JtMTc0MC1iYi0xNTQucG5n-2446683966.jpg';
  }
}
class Skip extends Card {
  constructor(name) {
    super(name);
    this.class = 'skip';
    this.img = '/assets/685134.png';
  }
}

class Future extends Card {
  constructor(name) {
    super(name);
    this.class = 'see-the-future';
    this.img = '/assets/red-eyeball-icon-sm-2973528285.png';
  }
  previewThreeCards(array) {
    const stackCards = array.filter((el) => !el.setStatus);
    const threeCards = [];
    for (let i = 1; i <= 3; i++)
      threeCards.push(stackCards[stackCards.length - i]);
    return threeCards;
  }
}

class ExplodingKitten extends Card {
  gameEnd(player) {
    //player.hand.forEach((el) => (el = ''));
    player.alive = false;
    // Delete player from players object(?) and remove player from turn rotation
    return {
      type: 'playerOut',
      msg: `${player.name} has died. RIP!`,
    };
  }
}

module.exports = {
  Card,
  Player,
  GamePlay,
  RainbowRalphing,
  BeardCat,
  CatterMelon,
  TacoCat,
  HairyPotato,
  Defuse,
  Attack,
  Favour,
  Nope,
  Shuffle,
  Skip,
  Future,
  ExplodingKitten,
};
