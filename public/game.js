import * as Store from './store.js';
import * as UI from './ui.js';
import * as Funcs from './functions.js';

let playerId;
const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
const host = window.location.host;
const ws = new WebSocket(`${protocol}//${host}`);

ws.onopen = () => {
  console.log('Connected');
  ws.send(JSON.stringify({ type: 'hello' }));
};

ws.onerror = (err) => console.error('Websocket error:', err);

ws.onclose = (event) => {
  document.querySelector('.eventsview').classList.add('hidden');
  document.getElementById('gameview').classList.add('hidden');
  document.getElementById('gameplay').classList.add('hidden');

  let displayErrorHeading;
  let displayErrorMsg;

  switch (event.code) {
    case 1000: {
      [displayErrorHeading, displayErrorMsg] = Funcs.getClosingMsg(
        'Game closed',
        'Thank you for playing. To join another game please revisit the start page',
      );
      break;
    }
    case 1001: {
      [displayErrorHeading, displayErrorMsg] = Funcs.getClosingMsg(
        'Server shutting down',
        'The server will be up and running again shortly.',
      );
      break;
    }
    case 1006: {
      [displayErrorHeading, displayErrorMsg] = Funcs.getClosingMsg(
        'Something went very wrong! :( :(',
        'Please come back again later.',
      );
      break;
    }
    case 1008: {
      [displayErrorHeading, displayErrorMsg] = Funcs.getClosingMsg(
        'Server is closed',
        'Please try again later.',
      );
      break;
    }
    case 1011: {
      [displayErrorHeading, displayErrorMsg] = Funcs.getClosingMsg(
        'Something went wrong :(',
        'Please come back again later.',
      );
      break;
    }
  }
  document
    .querySelector('.title-box')
    .insertAdjacentHTML('afterend', displayErrorHeading);
  document
    .querySelector('.error--heading')
    .insertAdjacentHTML('afterend', displayErrorMsg);

  console.log('Websocket disconnected.');
};

ws.onmessage = (event) => {
  if (event.data instanceof Blob) {
    console.log('Message from server:', event.data);
    return;
  }

  const message = JSON.parse(event.data);

  const receiveMsg = (msgType) => {
    if (message.type === msgType) Funcs.showAlert('success', message.msg);
  };

  const displayUi = (msgType, el, type) => {
    if (message.type === msgType) {
      type === 'show'
        ? document.getElementById(el).classList.remove('hidden')
        : document.getElementById(el).classList.add('hidden');
    }
    if (message.msg) Funcs.showAlert('success', message.msg);
  };

  const displayEndUi = (msgType, alertType, text) => {
    if (message.type === msgType) {
      if (msgType === 'winner') {
        UI.audio.winnerSound.play();
        document
          .querySelectorAll('.player-list-name')
          .forEach((el) => (el.textContent = ''));

        let milliseconds = 0;
        document.getElementById('winner-animation').classList.remove('hidden');
        document.querySelectorAll('.animated-award').forEach((el) => {
          milliseconds += 100;
          setTimeout(
            () => (el.style.animation = 'flyUp 2s ease-out 0.5s forwards'),
            milliseconds,
          );
        });
        /*
        Object.values(message.data).forEach((player) => {
          if (!player.alive)
            UI.gameplay.playerList.insertAdjacentHTML(
              'afterbegin',
              `<li class="player-list-name">player${player.playerId}: ${player.name}☠️</li>`,
            );
          else if (player.alive)
            UI.gameplay.playerList.insertAdjacentHTML(
              'afterbegin',
              `<li class="player-list-name">player${player.playerId}: ${player.name}🏆</li>`,
            );

          document.querySelector('.player-list-name').style.color =
            UI.colourArr[player.playerId - 1];
        }); */
      }

      if (msgType === 'playerOut') {
        let milliseconds = 0;
        document.getElementById('loser-animation').classList.remove('hidden');
        document.querySelectorAll('.animated-bomb').forEach((el) => {
          milliseconds += 100;
          setTimeout(
            () => (el.style.animation = 'flyUp 2s ease-out 0.5s forwards'),
            milliseconds,
          );
        });
        UI.audio.explosionSound.play();
        setTimeout(() => UI.audio.loserSound.play(), 2500);
      }

      Funcs.showAlert(alertType, message.msg);
      // hide gameplay UI
      UI.gameplay.gameplayBox.classList.add('hidden');
      // show game over UI
      UI.events.gameEndContainer.classList.remove('hidden');
      UI.events.gameEndContainer.style.margin = '5rem';
      UI.events.gameEndTitle.textContent = text;
      UI.events.gameEndTitle.classList.remove('hidden');
      //Store.title.insertAdjacentText('beforeend', text);
    }
  };

  const applyColourStyle = () => {
    for (let i = 1; i <= 5; i++) {
      if (message.player.playerId === i)
        UI.gameplay.playerName.style.color = UI.colourArr[i - 1];
    }
  };

  if (message.type === 'gameFull') {
    UI.lobby.lobbyBox2.style.opacity = 1;
    UI.lobby.lobbyTitle.classList.add('hidden');
    UI.lobby.lobbyForm.classList.add('hidden');
    UI.lobby.loadingTextReady.style.opacity = 0;
    UI.lobby.loadingTextFull.style.opacity = 1;
  }

  if (message.type === 'init') {
    playerId = message.player.playerId;
    document.getElementById('game-end-title').classList.add('hidden');
    UI.events.votingCountBox.classList.add('hidden');
    UI.lobby.lobbyTitle.classList.add('hidden');
    UI.lobby.loadingText.classList.add('hidden');
    UI.lobby.loadingTextReady.style.opacity = 1;
    UI.events.gameEndContainer.style.margin = '0rem';
    document.querySelector('.countdown-box').style.width = '0px';
    applyColourStyle();

    setTimeout(() => {
      UI.audio.backgroundMusic.pause();
      // hide
      UI.lobby.lobbyBox1.classList.add('hidden');
      UI.lobby.lobbyBox1.style.height = '0px';
      UI.lobby.lobbyBox2.style.height = '0px';
      UI.lobby.loadingTextReady.style.opacity = 0;
      document.querySelector('.legal-disclaimer').classList.add('hidden');
      document.querySelector('.credits').classList.add('hidden');
      // show
      UI.gameplay.gameplayBox.classList.remove('hidden');
      UI.gameplay.gameviewBox.classList.remove('hidden');
      UI.gameplay.cardStack.style.opacity = 1;
      UI.gameplay.movesTracker.style.opacity = 1;
      UI.gameplay.mainButtons.style.opacity = 1;
      UI.gameplay.cardsContainer.style.opacity = 1;
      //UI.gameplay.playerName.textContent = message.player.name;
      document.querySelector('.player-name-display--text').textContent =
        message.player.name;
      Funcs.resizeToFit(document.querySelector('.player-name-display--text'));

      // If there is a hand displayed, clear it
      if (UI.gameplay.cardsBox) UI.gameplay.cardsBox.textContent = '';

      // Display the new hand
      message.player.hand.forEach((el) => {
        const cardHtml = UI.html.cardsMarkup
          .replace('%%TITLE%%', el.name)
          .replace('%%CLASS%%', el.class)
          .replace('%%IMG%%', el.img);

        UI.gameplay.cardsBox.insertAdjacentHTML('afterbegin', cardHtml);
      });

      Funcs.attachCardListeners();
    }, 5000);
  }

  if (message.type === 'playersHandsList') {
    if (Object.keys(message.data).length === 0) {
      document.querySelector('.players-list').classList.add('hidden');
      return;
    }
    Store.setPlayersData(message.data);
    // first clear it
    document
      .querySelectorAll('.player-list-name')
      .forEach((el) => (el.textContent = ''));
    //TODO:
    let maximumStringLength = Math.max(
      ...Object.values(message.data).map((player) => player.name.length),
    );
    maximumStringLength += 15;

    // then insert HTML
    Object.values(message.data).forEach((player) => {
      const cardIconsString = Funcs.displayCardIcons(player.hand.length);
      if (!player.alive)
        UI.gameplay.playerList.insertAdjacentHTML(
          'afterbegin',
          `<li class="player-list-name">player${player.playerId}: ${player.name}☠️</li>`,
        );
      else {
        const playerInfoString = `player${player.playerId}: ${player.name}`;
        UI.gameplay.playerList.insertAdjacentHTML(
          'afterbegin',
          `<li class="player-list-name">${playerInfoString.padEnd(maximumStringLength, '_')}|${cardIconsString.padStart(20, '_')}(x${player.hand.length})</li>`,
        );
      }

      document.querySelector('.player-list-name').style.color =
        UI.colourArr[player.playerId - 1];
    });
  }

  if (message.type === 'startTurn') {
    Store.setCurrentTurn(true);
    UI.audio.startTurnSound.play();
    setTimeout(() => Funcs.toggleButtons(false), 2500);
  }

  if (message.type === 'updateHand') {
    // If there is a hand displayed, clear it
    if (UI.gameplay.cardsBox) UI.gameplay.cardsBox.textContent = '';

    message.player.hand.forEach((el) => {
      const cardHtml = UI.html.cardsMarkup
        .replace('%%TITLE%%', el.name)
        .replace('%%CLASS%%', el.class)
        .replace('%%IMG%%', el.img);

      UI.gameplay.cardsBox.insertAdjacentHTML('afterbegin', cardHtml);
    });
    Funcs.attachCardListeners();
  }

  if (message.type === 'defuseBomb') {
    Funcs.showAlert('success', message.msg);

    //Display UI to reinsert the exploding kitten into the draw pile
    document.getElementById('bombBox').classList.remove('hidden');
  }

  if (message.type === 'future') {
    Funcs.wait(5)
      .then(() => {
        Funcs.showAlert('success', `last card: ${message.data[0].name}`);
        return Funcs.wait(4.6);
      })
      .then(() => {
        Funcs.showAlert('success', `2nd last card: ${message.data[1].name}`);
        return Funcs.wait(4.6);
      })
      .then(() => {
        Funcs.showAlert('success', `3rd last card: ${message.data[2].name}`);
      });
  }

  if (message.type === 'endTurn' && message.mode === 'attack/skip')
    setTimeout(() => Funcs.toggleButtons(), 500);

  if (message.type === 'playCard') {
    if (message.subtype === 'skip') UI.audio.skipSound.play();
    if (message.subtype === 'future') UI.audio.seeingFutureSound.play();
    if (message.subtype === 'attack') UI.audio.attackSound.play();
    if (message.subtype === 'shuffle') UI.audio.shufflingSound.play();
  }

  if (message.type === 'announcement') {
    if (message.msg.includes('NOPED')) UI.audio.nopeSound.play();
    if (message.msg.includes('favour')) {
      if (Store.getIsCurrentTurn() === true) Funcs.toggleButtons(false);
      UI.audio.favourSound.play();
    }
    if (message.msg.includes('stole')) UI.audio.stealSound.play();
  }

  if (message.type === 'announcement' || message.type === 'playCard') {
    const date = new Date().toLocaleString('en-ZA');
    Funcs.showAlert('success', message.msg);

    UI.gameplay.movesTracker.insertAdjacentHTML(
      'beforeend',
      `<li class="moves-message">${date.split(', ')[1]} // ${message.msg} //</li>`,
    );

    UI.gameplay.movesTracker.scroll({
      top: Store.getYCoordCount(),
      left: 0,
      behavior: 'smooth',
    });
    Store.incrementYCoord();
  }

  if (message.type === 'gameviewUpdate') {
    document.querySelector('.cardstack-count').textContent =
      `${message.data.length} remaining`;
  }

  if (message.type === 'nope') {
    document.getElementById('nopeBox').classList.remove('hidden');
    Funcs.showAlert('success', message.msg);

    Funcs.wait(1)
      .then(() => {
        document.querySelector('.countdown-text.nope-text').textContent =
          '5...';
        return Funcs.wait(1);
      })
      .then(() => {
        document.querySelector('.countdown-text.nope-text').textContent =
          '4...';
        return Funcs.wait(1);
      })
      .then(() => {
        document.querySelector('.countdown-text.nope-text').textContent =
          '3...';
        return Funcs.wait(1);
      })
      .then(
        () =>
          (document.querySelector('.countdown-text.nope-text').textContent =
            '2...'),
      )
      .catch((err) =>
        ws.send(
          JSON.stringify({
            type: 'error',
            string: '(nope) countdown function error:',
            err,
          }),
        ),
      );

    Funcs.nopeInputGetter()
      .then(() => {
        ws.send(
          JSON.stringify({
            type: 'nopeInput',
            data: Store.getNope(),
          }),
        );
        ws.send(
          JSON.stringify({
            type: 'nopeTrueSource',
          }),
        );
      })
      .catch((err) => {
        ws.send(
          JSON.stringify({
            type: 'error',
            string: 'Nope function error:',
            err,
          }),
        );
      })
      .finally(() => {
        document.getElementById('nopeBox').classList.add('hidden');
        //document.getElementById('nope-btn1').classList.remove('selected');
        document.getElementById('nope-btn1').disabled = false;
        document.querySelector('.countdown-text.nope-text').textContent =
          '6...';
        Store.setNope(false);
      });
  }

  if (message.type === 'nopeCountdown') {
    Funcs.toggleButtons();
    document.querySelector('.countdown-box').style.opacity = 1;
    document.querySelector('.countdown-box').style.width = 'unset';

    Funcs.wait(1)
      .then(() => {
        document.querySelector('.countdown-text.play').textContent = '5...';
        return Funcs.wait(1);
      })
      .then(() => {
        document.querySelector('.countdown-text.play').textContent = '4...';
        return Funcs.wait(1);
      })
      .then(() => {
        document.querySelector('.countdown-text.play').textContent = '3...';
        return Funcs.wait(1);
      })
      .then(() => {
        document.querySelector('.countdown-text.play').textContent = '2...';
        return Funcs.wait(1);
      })
      .then(() => {
        document.querySelector('.countdown-text.play').textContent = '1...';
        return Funcs.wait(1);
      })
      .catch((err) =>
        ws.send(
          JSON.stringify({
            type: 'error',
            string: '(nopeCountdown) countdown function error:',
            err,
          }),
        ),
      )
      .finally(() => {
        UI.audio.playCardSound.play();
        Funcs.toggleButtons(false);

        // Reset the element and hide it
        document.querySelector('.countdown-text.play').textContent = '6...';
        document.querySelector('.countdown-box').style.opacity = 0;
        document.querySelector('.countdown-box').style.width = '0px';
      });
  }

  if (message.type === 'rematchVote') {
    UI.events.votingBox.classList.remove('hidden');
    UI.events.votingCountBox.classList.remove('hidden');

    setTimeout(() => {
      Funcs.wait(1)
        .then(() => {
          document.querySelector('.countdown-text.vote-text').textContent =
            '10...';
          return Funcs.wait(1);
        })
        .then(() => {
          document.querySelector('.countdown-text.vote-text').textContent =
            '9...';
          return Funcs.wait(1);
        })
        .then(() => {
          document.querySelector('.countdown-text.vote-text').textContent =
            '8...';
          return Funcs.wait(1);
        })
        .then(() => {
          document.querySelector('.countdown-text.vote-text').textContent =
            '7...';
          return Funcs.wait(1);
        })
        .then(() => {
          document.querySelector('.countdown-text.vote-text').textContent =
            '6...';
          return Funcs.wait(1);
        })
        .then(() => {
          document.querySelector('.countdown-text.vote-text').textContent =
            '5...';
          return Funcs.wait(1);
        })
        .then(() => {
          document.querySelector('.countdown-text.vote-text').textContent =
            '4...';
          return Funcs.wait(1);
        })
        .then(() => {
          document.querySelector('.countdown-text.vote-text').textContent =
            '3...';
          return Funcs.wait(1);
        })
        .then(
          () =>
            (document.querySelector('.countdown-text.vote-text').textContent =
              '2...'),
        )
        .catch((err) =>
          ws.send(
            JSON.stringify({
              type: 'error',
              string: '(vote) countdown function error:',
              err,
            }),
          ),
        );
    }, 20000);

    Funcs.voteInputGetter()
      .then(() => {
        ws.send(
          JSON.stringify({
            type: 'sentVote',
            data: Store.getVote(),
          }),
        );
      })
      .catch((err) => {
        ws.send(
          JSON.stringify({
            type: 'error',
            string: 'Vote getter function error:',
            err,
          }),
        );
      })
      .finally(() => {
        document.getElementById('voting-box').classList.add('hidden');
        //document.getElementById('vote-btn').classList.remove('selected');
        document.getElementById('vote-btn').disabled = false;
        UI.events.votingCountBox.classList.add('hidden');

        Store.setVote(false);
      });
  }

  if (message.type === 'currentVoteCount')
    UI.events.voteCount.textContent = `${message.data}/5`;

  if (message.type === 'endTurn') Store.setCurrentTurn(false);

  receiveMsg('endTurn');
  receiveMsg('turnPass');
  receiveMsg('playCard');
  receiveMsg('nopePlayer');

  displayUi('twoCards', 'stealBox1', 'show');
  if (message.type === 'twoCards') Funcs.toggleButtons();

  displayUi('favour', 'favourBox', 'show');
  if (message.type === 'favour') Funcs.toggleButtons();

  displayUi('favourVictim', 'favourBox2', 'show');
  displayUi('nope', 'nopeBox', 'show');
  displayUi('nopeClear', 'nopeBox', 'hide');

  displayEndUi(
    'playerOut',
    'error',
    'Game Over: you are full of incendiary loser sadsauce',
  );

  displayEndUi(
    'winner',
    'success',
    'You WIN! You are full of greatness. Good job, buddy!',
  );

  if (message.type === 'winner') ws.send(JSON.stringify({ type: 'gameWon' }));

  if (message.type === 'devData') console.log(message);
};

UI.gameplay.cardsBox.style.opacity = 1;

document
  .querySelector('.audio-icon')
  .addEventListener('click', () => Funcs.toggleMusic());

UI.lobby.lobbyForm.addEventListener('submit', function (e) {
  e.preventDefault();
  const name = document.getElementById('player-name-input').value;
  if (name === '') {
    Funcs.showAlert('error', 'Your name cannot be empty');
    return;
  }
  if (name.length < 3 || name.length > 15) {
    Funcs.showAlert(
      'error',
      'Your name must be between 3 and 15 characters in length',
    );
    return;
  }

  const validatedName = name.replace(/[^a-z0-9]/gi, '');

  ws.send(
    JSON.stringify({
      type: 'name',
      playerName: validatedName,
    }),
  );

  // Hide Lobby UI part 1
  UI.lobby.lobbyTitle.style.opacity = 0;
  UI.lobby.lobbyFormContainer.style.opacity = 0;
  UI.lobby.lobbyForm.style.opacity = 0;
  UI.lobby.lobbyHeading.style.opacity = 0;
  UI.lobby.lobbyBox1.style.height = '0px';
  // Display Lobby UI part 2
  UI.lobby.lobbyBox2.style.opacity = 1;
  UI.lobby.loadingText.style.opacity = 1;
});

document.getElementById('btn1').addEventListener('click', () => {
  UI.audio.buttonSound.play();
  const inputString = Store.getInputString();

  if (inputString === null) {
    Funcs.showAlert('error', 'You have not selected a card! Please try again.');
    return;
  }

  if (inputString === 'Nope' || inputString === 'Defuse') {
    Funcs.showAlert(
      'error',
      'You cannot play that card right now. Please try again.',
    );
    return;
  }

  ws.send(
    JSON.stringify({
      type: 'playCard',
      msg: inputString,
    }),
  );

  if (document.getElementById('btn3').classList.value.includes('selected'))
    document.getElementById('btn3').classList.remove('selected');
  Store.setInputString(null);
  //game.turnPlay.call(game, playerInput);
});

document.getElementById('btn2').addEventListener('click', () => {
  UI.audio.pickupCardSound.play();

  ws.send(
    JSON.stringify({
      type: 'pickUp',
    }),
  );

  if (document.getElementById('btn3').classList.value.includes('selected'))
    document.getElementById('btn3').classList.remove('selected');
  Funcs.toggleButtons();
  Store.setCurrentTurn(false);
});

document.getElementById('btn3').addEventListener('click', () => {
  UI.audio.buttonSound.play();
  document.getElementById('btn3').classList.add('selected');

  Funcs.showAlert(
    'success',
    'TIP: Choose one of the cards of which you have two, then both cards will be played.',
  );

  ws.send(JSON.stringify({ type: 'playTwoCardsIsOn' }));
});

document.getElementById('bomb-form').addEventListener('submit', function (e) {
  e.preventDefault();
  let bombPositionInput = document.getElementById('bomb-input').value;

  let drawpileString = document.querySelector('.cardstack-count').textContent;
  drawpileString = drawpileString.split(' ')[0];
  const sizeOfDrawpile = Number(drawpileString);

  if (bombPositionInput === null) {
    Funcs.showAlert(
      'error',
      'You have not selected a drawpile position! Please try again.',
    );
    return;
  }

  if (bombPositionInput <= 0 || bombPositionInput > sizeOfDrawpile) {
    Funcs.showAlert('error', 'Invalid position number. Please try again.');
    return;
  }

  ws.send(
    JSON.stringify({
      type: 'bombInput',
      data: bombPositionInput,
    }),
  );
  // Clear it
  document.getElementById('bomb-input').value = '';
  bombPositionInput = null;
  document.getElementById('bombBox').classList.add('hidden');
});

document.getElementById('steal-btn1').addEventListener('click', () => {
  const whichPlayer = Number(document.getElementById('steal-input1').value);
  const dynamicKey = `player${whichPlayer}`;
  const currentPlayersData = Store.getPlayersData();
  const whichPlayerHandLength = Funcs.getHandLength(dynamicKey);

  if (whichPlayerHandLength === 0) {
    Funcs.showAlert(
      'error',
      'That player has no cards to steal! Choose another player.',
    );
    return;
  }

  if (currentPlayersData[dynamicKey].alive === false) {
    Funcs.showAlert(
      'error',
      'That player is out! (RIP)... Choose another player.',
    );
    return;
  }

  if (whichPlayer < 1 || whichPlayer > 5) {
    Funcs.showAlert(
      'error',
      'Invalid player number! Choose a number from the player list.',
    );
    return;
  }

  if (whichPlayer === playerId) {
    Funcs.showAlert('error', 'You cannot steal from yourself!');
    return;
  }

  ws.send(
    JSON.stringify({
      type: 'stealInput1',
      data: whichPlayer,
    }),
  );

  document.getElementById('stealBox2').classList.remove('hidden');
  document.getElementById('steal-btn1').disabled = true;
});

document.getElementById('steal-btn2').addEventListener('click', () => {
  const whichPlayer = Number(document.getElementById('steal-input1').value);
  const whichCard = Number(document.getElementById('steal-input2').value);
  const dynamicKey = `player${whichPlayer}`;

  const whichPlayerHandLength = Funcs.getHandLength(dynamicKey);

  if (whichCard < 1 || whichCard > whichPlayerHandLength) {
    Funcs.showAlert(
      'error',
      "Invalid card number. Choose a number based on the player's hand",
    );
    return;
  }

  ws.send(
    JSON.stringify({
      type: 'stealInput2',
      data: String(whichCard - 1),
    }),
  );

  Funcs.toggleButtons(false);
  document.getElementById('stealBox1').classList.add('hidden');
  document.getElementById('stealBox2').classList.add('hidden');
  document.getElementById('btn3').classList.remove('selected');
  document.getElementById('steal-btn1').disabled = false;
});

document.getElementById('favour-btn').addEventListener('click', () => {
  const whichPlayer = Number(document.getElementById('favour-input').value);
  const dynamicKey = `player${whichPlayer}`;
  const currentPlayersData = Store.getPlayersData();
  const whichPlayerHandLength = Funcs.getHandLength(dynamicKey);

  if (whichPlayerHandLength === 0) {
    Funcs.showAlert(
      'error',
      'That player has no cards to steal! Choose another player.',
    );
    return;
  }

  if (currentPlayersData[dynamicKey].alive === false) {
    Funcs.showAlert(
      'error',
      'That player is out! (RIP)... Choose another player.',
    );
    return;
  }

  if (whichPlayer < 1 || whichPlayer > 5) {
    Funcs.showAlert(
      'error',
      'Invalid player number! Choose a number from the player list.',
    );
    return;
  }

  if (whichPlayer === playerId) {
    Funcs.showAlert('error', 'You cannot steal from yourself!');
    return;
  }

  ws.send(
    JSON.stringify({
      type: 'favourInput',
      data: whichPlayer,
    }),
  );

  //Funcs.toggleButtons(false);
  document.getElementById('favourBox').classList.add('hidden');
});

document.getElementById('favour-btn2').addEventListener('click', () => {
  const whichCard = document.getElementById('favour-input2').value;
  const currentPlayersData = Store.getPlayersData();
  const dynamicKey = `player${playerId}`;

  if (whichCard < 1 || whichCard > currentPlayersData[dynamicKey].hand.length) {
    Funcs.showAlert(
      'error',
      'Invalid number. Choose a number that correlates to your current hand!',
    );
    return;
  }

  ws.send(
    JSON.stringify({
      type: 'favourVictimInput',
      data: String(whichCard - 1),
    }),
  );

  document.getElementById('favourBox2').classList.add('hidden');
});

document.getElementById('nope-btn1').addEventListener('click', function () {
  this.disabled = true;
  //this.classList.add('selected');
  Store.setNope(true);
});

document.getElementById('vote-btn').addEventListener('click', function () {
  this.disabled = true;
  //this.classList.add('selected');
  Store.setVote(true);

  ws.send(
    JSON.stringify({
      type: 'voteCount',
    }),
  );
});
