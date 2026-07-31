import * as Store from './store.js';

let inputString = null;

const attachCardListeners = () => {
  document.querySelectorAll('.handClass').forEach((el) => {
    el.addEventListener('click', function () {
      inputString =
        inputString === null ? this.children[0].children[1].textContent : null;
    });
  });
};

let nope = false;

const nopeInputGetter = () => {
  return new Promise((res) => {
    setTimeout(() => {
      res(nope);
      //nope ? res : rej;
    }, 6000);
  });
};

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

  if (event.code === 1008) {
    displayErrorHeading = Store.errorHeadingHtml.replace(
      '%ERRHEADING%',
      'Server is closed',
    );
    displayErrorMsg = Store.errorMsgHtml.replace(
      '%ERRMESSAGE%',
      'Please try again later.',
    );
  } else if (event.code === 1001) {
    displayErrorHeading = Store.errorHeadingHtml.replace(
      '%ERRHEADING%',
      'Server shutting down',
    );
    displayErrorMsg = Store.errorMsgHtml.replace(
      '%ERRMESSAGE%',
      'The server will be up and running again shortly.',
    );
  } else {
    displayErrorHeading = Store.errorHeadingHtml.replace(
      '%ERRHEADING%',
      'Something went wrong :(',
    );
    displayErrorMsg = Store.errorMsgHtml.replace(
      '%ERRMESSAGE%',
      'Please come back again later.',
    );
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
    if (message.type === msgType) Store.showAlert('success', message.msg);
  };

  const displayUi = (msgType, el, type) => {
    if (message.type === msgType) {
      type === 'show'
        ? document.getElementById(el).classList.remove('hidden')
        : document.getElementById(el).classList.add('hidden');
    }
    if (message.msg) Store.showAlert('success', message.msg);
  };

  const displayEndUi = (msgType, alertType, text) => {
    if (message.type === msgType) {
      if (msgType === 'winner') {
        document
          .querySelectorAll('.player-list-name')
          .forEach((el) => (el.textContent = ''));
        /*
        Object.values(message.data).forEach((player) => {
          if (!player.alive)
            Store.gameplay.playerList.insertAdjacentHTML(
              'afterbegin',
              `<li class="player-list-name">player${player.playerId}: ${player.name}☠️</li>`,
            );
          else if (player.alive)
            Store.gameplay.playerList.insertAdjacentHTML(
              'afterbegin',
              `<li class="player-list-name">player${player.playerId}: ${player.name}🏆</li>`,
            );

          document.querySelector('.player-list-name').style.color =
            Store.colourArr[player.playerId - 1];
        }); */
      }
      Store.showAlert(alertType, message.msg);
      // hide gameplay UI
      Store.gameplay.gameplayBox.classList.add('hidden');
      // show game over UI
      Store.gameEndContainer.classList.remove('hidden');
      Store.gameEndTitle.textContent = text;
      //Store.title.insertAdjacentText('beforeend', text);
    }
  };

  const applyColourStyle = () => {
    for (let i = 1; i <= 5; i++) {
      if (message.player.playerId === i)
        Store.gameplay.playerName.style.color = Store.colourArr[i - 1];
    }
  };

  if (message.type === 'gameFull') {
    Store.lobby.lobbyBox2.style.opacity = 1;
    Store.lobby.lobbyTitle.classList.add('hidden');
    Store.lobby.lobbyForm.classList.add('hidden');
    Store.lobby.loadingTextReady.style.opacity = 0;
    Store.lobby.loadingTextFull.style.opacity = 1;
  }

  if (message.type === 'init') {
    playerId = message.player.playerId;
    Store.lobby.lobbyTitle.classList.add('hidden');
    Store.lobby.loadingText.classList.add('hidden');
    Store.lobby.loadingTextReady.style.opacity = 1;
    applyColourStyle();

    setTimeout(() => {
      // hide
      Store.lobby.lobbyBox1.classList.add('hidden');
      Store.lobby.lobbyBox1.style.height = '0px';
      Store.lobby.lobbyBox2.style.height = '0px';
      Store.lobby.loadingTextReady.style.opacity = 0;
      document.querySelector('.legal-disclaimer').classList.add('hidden');
      // show
      Store.gameplay.gameplayBox.classList.remove('hidden');
      Store.gameplay.gameviewBox.classList.remove('hidden');
      Store.gameplay.cardStack.style.opacity = 1;
      Store.gameplay.movesTracker.style.opacity = 1;
      Store.gameplay.mainButtons.style.opacity = 1;
      Store.gameplay.cardsContainer.style.opacity = 1;
      //Store.gameplay.playerName.textContent = message.player.name;
      document.querySelector('.player-name-display--text').textContent =
        message.player.name;

      // If there is a hand displayed, clear it
      if (Store.gameplay.cardsBox) Store.gameplay.cardsBox.textContent = '';

      // Display the new hand
      message.player.hand.forEach((el) => {
        const cardHtml = Store.cardsMarkup
          .replace('%%TITLE%%', el.name)
          .replace('%%CLASS%%', el.class)
          .replace('%%IMG%%', el.img);

        Store.gameplay.cardsBox.insertAdjacentHTML('afterbegin', cardHtml);
      });

      attachCardListeners();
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

    // then insert HTML
    Object.values(message.data).forEach((player) => {
      const cardIconsString = Store.displayCardIcons(player.hand.length);
      if (!player.alive)
        Store.gameplay.playerList.insertAdjacentHTML(
          'afterbegin',
          `<li class="player-list-name">player${player.playerId}: ${player.name}☠️</li>`,
        );
      else
        Store.gameplay.playerList.insertAdjacentHTML(
          'afterbegin',
          `<li class="player-list-name">player${player.playerId}: ${player.name}${cardIconsString.padStart(30)}(x${player.hand.length})</li>`,
        );

      document.querySelector('.player-list-name').style.color =
        Store.colourArr[player.playerId - 1];
    });
  }

  if (message.type === 'startTurn') Store.toggleButtons(false);

  if (message.type === 'updateHand') {
    // console.log(message.msg);
    // Store.showAlert('success', message.msg);
    // If there is a hand displayed, clear it
    if (Store.gameplay.cardsBox) Store.gameplay.cardsBox.textContent = '';

    message.player.hand.forEach((el) => {
      const cardHtml = Store.cardsMarkup
        .replace('%%TITLE%%', el.name)
        .replace('%%CLASS%%', el.class)
        .replace('%%IMG%%', el.img);

      Store.gameplay.cardsBox.insertAdjacentHTML('afterbegin', cardHtml);
    });
    attachCardListeners();
  }

  if (message.type === 'defuseBomb') {
    Store.showAlert('success', message.msg);

    //Display UI to reinsert the exploding kitten into the draw pile
    document.getElementById('bombBox').classList.remove('hidden');
  }

  if (message.type === 'future') {
    Store.wait(5)
      .then(() => {
        Store.showAlert('success', `last card: ${message.data[0].name}`);
        return Store.wait(4.6);
      })
      .then(() => {
        Store.showAlert('success', `2nd last card: ${message.data[1].name}`);
        return Store.wait(4.6);
      })
      .then(() => {
        Store.showAlert('success', `3rd last card: ${message.data[2].name}`);
      });
  }

  if (message.type === 'endTurn' && message.mode === 'attack/skip') {
    Store.toggleButtons();
  }

  if (message.type === 'announcement' || message.type === 'playCard') {
    const date = new Date().toLocaleString('en-ZA');
    Store.showAlert('success', message.msg);

    Store.gameplay.movesTracker.insertAdjacentHTML(
      'afterbegin',
      `<li class="moves-message">${date.split(', ')[1]} // ${message.msg} //</li>`,
    );
  }

  if (message.type === 'gameviewUpdate') {
    document.querySelector('.cardstack-count').textContent =
      `${message.data.length} remaining`;
  }

  if (message.type === 'nope') {
    document.getElementById('nopeBox').classList.remove('hidden');
    Store.showAlert('success', message.msg);

    Store.wait(1)
      .then(() => {
        document.querySelector('.countdown-text.nope-text').textContent =
          '5...';
        return Store.wait(1);
      })
      .then(() => {
        document.querySelector('.countdown-text.nope-text').textContent =
          '4...';
        return Store.wait(1);
      })
      .then(() => {
        document.querySelector('.countdown-text.nope-text').textContent =
          '3...';
        return Store.wait(1);
      })
      .then(
        () =>
          (document.querySelector('.countdown-text.nope-text').textContent =
            '2...'),
      )
      .catch((err) =>
        ws.send(JSON.stringify('countdown function error:', err)),
      );

    nopeInputGetter()
      .then(() => {
        ws.send(
          JSON.stringify({
            type: 'nopeInput',
            data: nope,
          }),
        );
        ws.send(
          JSON.stringify({
            type: 'nopeTrueSource',
          }),
        );
      })
      .catch((err) => {
        ws.send(JSON.stringify('Nope function error:', err));
      })
      .finally(() => {
        document.getElementById('nopeBox').classList.add('hidden');
        document.getElementById('nope-btn1').classList.remove('selected');
        document.querySelector('.countdown-text').textContent = '6...';
        nope = false;
      });
  }

  if (message.type === 'nopeCountdown') {
    document.querySelector('.countdown-box').style.opacity = 1;

    Store.wait(1)
      .then(() => {
        document.querySelector('.countdown-text.play').textContent = '5...';
        return Store.wait(1);
      })
      .then(() => {
        document.querySelector('.countdown-text.play').textContent = '4...';
        return Store.wait(1);
      })
      .then(() => {
        document.querySelector('.countdown-text.play').textContent = '3...';
        return Store.wait(1);
      })
      .then(() => {
        document.querySelector('.countdown-text.play').textContent = '2...';
        return Store.wait(1);
      })
      .then(() => {
        document.querySelector('.countdown-text.play').textContent = '1...';
        Store.wait(1);
      })
      .catch((err) => ws.send(JSON.stringify('countdown function error:', err)))
      .finally(() => {
        // Reset the element and hide it
        document.querySelector('.countdown-text.play').textContent = '6...';
        document.querySelector('.countdown-box').style.opacity = 0;
      });
  }

  receiveMsg('endTurn');

  receiveMsg('turnPass');

  receiveMsg('playCard');

  receiveMsg('nopePlayer');

  displayUi('twoCards', 'stealBox1', 'show');

  //displayUi('twoCards', 'stealBox2', 'show');

  displayUi('favour', 'favourBox', 'show');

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

  if (message.type === 'devData') console.log(message);
};

Store.gameplay.cardsBox.style.opacity = 1;

Store.lobby.lobbyForm.addEventListener('submit', function (e) {
  e.preventDefault();
  const name = document.getElementById('player-name-input').value;
  if (name === '') {
    Store.showAlert('error', 'Your name cannot be empty');
    return;
  }
  if (name.length < 3 || name.length > 15) {
    Store.showAlert(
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
  Store.lobby.lobbyTitle.style.opacity = 0;
  Store.lobby.lobbyFormContainer.style.opacity = 0;
  Store.lobby.lobbyForm.style.opacity = 0;
  Store.lobby.lobbyHeading.style.opacity = 0;
  Store.lobby.lobbyBox1.style.height = '0px';
  // Display Lobby UI part 2
  Store.lobby.lobbyBox2.style.opacity = 1;
  Store.lobby.loadingText.style.opacity = 1;
});

document.getElementById('btn1').addEventListener('click', () => {
  if (inputString === null) {
    Store.showAlert('error', 'You have not selected a card! Please try again.');
    return;
  }

  if (inputString === 'Nope' || inputString === 'Defuse') {
    Store.showAlert(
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
  inputString = null;
  //game.turnPlay.call(game, playerInput);
});

document.getElementById('btn2').addEventListener('click', () => {
  ws.send(
    JSON.stringify({
      type: 'pickUp',
    }),
  );
  if (document.getElementById('btn3').classList.value.includes('selected'))
    document.getElementById('btn3').classList.remove('selected');
  Store.toggleButtons();
});

document.getElementById('btn3').addEventListener('click', () => {
  // const dynamicKey = `player${game.state}`;
  // game.players[dynamicKey].twoCards = true;
  document.getElementById('btn3').classList.add('selected');
  Store.showAlert(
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
    Store.showAlert(
      'error',
      'You have not selected a drawpile position! Please try again.',
    );
    return;
  }

  if (bombPositionInput <= 0 || bombPositionInput > sizeOfDrawpile) {
    Store.showAlert('error', 'Invalid position number. Please try again.');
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
  let whichPlayerHandLength;
  const dynamicKey = `player${whichPlayer}`;
  const currentPlayersData = Store.getPlayersData();

  Object.keys(currentPlayersData).forEach((player) => {
    if (player === dynamicKey)
      whichPlayerHandLength = currentPlayersData[player].hand.length;
  });

  if (whichPlayerHandLength === 0) {
    Store.showAlert(
      'error',
      'That player has no cards to steal! Choose another player.',
    );
    return;
  }

  if (currentPlayersData[dynamicKey].alive === false) {
    Store.showAlert(
      'error',
      'That player is out! (RIP)... Choose another player.',
    );
    return;
  }

  if (whichPlayer < 1 || whichPlayer > 5) {
    Store.showAlert(
      'error',
      'Invalid player number! Choose a number from the player list.',
    );
    return;
  }

  if (whichPlayer === playerId) {
    Store.showAlert('error', 'You cannot steal from yourself!');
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
  let whichPlayerHandLength;

  const currentPlayersData = Store.getPlayersData();
  Object.keys(currentPlayersData).forEach((player) => {
    if (player === `player${whichPlayer}`)
      whichPlayerHandLength = currentPlayersData[player].hand.length;
  });

  if (whichCard < 1 || whichCard > whichPlayerHandLength) {
    Store.showAlert(
      'error',
      "Invalid card number. Choose a number based on the player's hand",
    );
    return;
  }

  ws.send(
    JSON.stringify({
      type: 'stealInput2',
      data: whichCard - 1,
    }),
  );

  document.getElementById('stealBox1').classList.add('hidden');
  document.getElementById('stealBox2').classList.add('hidden');
  document.getElementById('btn3').classList.remove('selected');
  document.getElementById('steal-btn1').disabled = false;
});

document.getElementById('favour-btn').addEventListener('click', () => {
  const whichPlayer = Number(document.getElementById('favour-input').value);
  let whichPlayerHandLength;
  const dynamicKey = `player${whichPlayer}`;
  const currentPlayersData = Store.getPlayersData();

  Object.keys(currentPlayersData).forEach((player) => {
    if (player === dynamicKey)
      whichPlayerHandLength = currentPlayersData[player].hand.length;
  });

  if (whichPlayerHandLength === 0) {
    Store.showAlert(
      'error',
      'That player has no cards to steal! Choose another player.',
    );
    return;
  }

  if (currentPlayersData[dynamicKey].alive === false) {
    Store.showAlert(
      'error',
      'That player is out! (RIP)... Choose another player.',
    );
    return;
  }

  if (whichPlayer < 1 || whichPlayer > 5) {
    Store.showAlert(
      'error',
      'Invalid player number! Choose a number from the player list.',
    );
    return;
  }

  if (whichPlayer === playerId) {
    Store.showAlert('error', 'You cannot steal from yourself!');
    return;
  }

  ws.send(
    JSON.stringify({
      type: 'favourInput',
      data: whichPlayer,
    }),
  );
  document.getElementById('favourBox').classList.add('hidden');
});

document.getElementById('favour-btn2').addEventListener('click', () => {
  const whichCard = document.getElementById('favour-input2').value;

  const currentPlayersData = Store.getPlayersData();
  const dynamicKey = `player${playerId}`;

  if (whichCard < 1 || whichCard > currentPlayersData[dynamicKey].hand.length) {
    Store.showAlert(
      'error',
      'Invalid number. Choose a number that correlates to your current hand!',
    );
    return;
  }

  ws.send(
    JSON.stringify({
      type: 'favourVictimInput',
      data: whichCard - 1,
    }),
  );

  document.getElementById('favourBox2').classList.add('hidden');
});

document.getElementById('nope-btn1').addEventListener('click', function () {
  this.classList.add('selected');
  nope = true;
});
