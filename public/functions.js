import {
  getPlayersData,
  setInputString,
  getInputString,
  getNope,
  setNope,
} from './store.js';

const hideAlert = () => {
  const el = document.querySelector('.alert');
  if (el) el.parentElement.removeChild(el);
};

const showAlert = (type, message) => {
  hideAlert();
  const markup = `<div class='alert alert--${type}'>${message}</div>`;
  document.querySelector('body').insertAdjacentHTML('afterbegin', markup);
  window.setTimeout(hideAlert, 4500);
};

const wait = (seconds) => {
  return new Promise((res) => {
    setTimeout(res, seconds * 1000);
  });
};

const toggleButtons = (type = true) => {
  document
    .querySelectorAll('.btn.gameplay')
    .forEach((el) => (el.disabled = type));
};

const displayCardIcons = (numberOfCards) => {
  let iconString = '';
  for (let i = 1; i <= numberOfCards; i++) iconString += '🃏';
  return iconString;
};

/*
const countdownTimer = (element, ws) => {
  wait(1)
    .then(() => {
      document.querySelector(element).textContent = '5...';
      return wait(1);
    })
    .then(() => {
      document.querySelector(element).textContent = '4...';
      return wait(1);
    })
    .then(() => {
      document.querySelector(element).textContent = '3...';
      return wait(1);
    })
    .then(() => (document.querySelector(element).textContent = '2...'))
    .catch((err) => ws.send(JSON.stringify('countdown function error:', err)));
};
*/

const getHandLength = (dynamicKey) => {
  const currentPlayersData = getPlayersData();
  let handLength;
  Object.keys(currentPlayersData).forEach((player) => {
    if (player === dynamicKey)
      handLength = currentPlayersData[player].hand.length;
  });
  return handLength;
};

const attachCardListeners = () => {
  document.querySelectorAll('.handClass').forEach((el) => {
    el.addEventListener('click', function () {
      setInputString(
        getInputString() === null
          ? this.children[0].children[1].textContent
          : null,
      );
    });
  });
};

const nopeInputGetter = () => {
  return new Promise((res) => {
    setTimeout(() => {
      res(getNope());
      //nope ? res : rej;
    }, 6000);
  });
};

export {
  showAlert,
  wait,
  toggleButtons,
  displayCardIcons,
  getHandLength,
  attachCardListeners,
  nopeInputGetter,
};
