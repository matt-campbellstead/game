import {
  getPlayersData,
  setInputString,
  getInputString,
  getNope,
  setNope,
  getVote,
} from './store.js';

import { getAudioBoolean, toggleAudioBoolean } from './store.js';
import { audio, html } from './ui.js';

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

const toggleButtonsBool = () =>
  document.querySelector('.btn.gameplay').disabled;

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

const voteInputGetter = () => {
  return new Promise((res) => {
    setTimeout(() => {
      res(getVote());
    }, 30000);
  });
};

const toggleMusic = () => {
  if (!getAudioBoolean()) {
    document.querySelector('.audio-icon').src = '/assets/sound-icon-png-13.png';
    audio.backgroundMusic.play();
    document.querySelector('.audio-icon').style.animation =
      'pulse 1s linear infinite';
    toggleAudioBoolean();
  } else {
    document.querySelector('.audio-icon').src =
      '/assets/bronze-mute-icon-free-png-820139764.png';
    audio.backgroundMusic.pause();
    document.querySelector('.audio-icon').style.animation = 'none';
    toggleAudioBoolean();
  }
};

const getClosingMsg = (strHeading, strMessage) => {
  const str1 = html.errorHeadingHtml.replace('%ERRHEADING%', strHeading);
  const str2 = html.errorMsgHtml.replace('%ERRMESSAGE%', strMessage);
  return [str1, str2];
};

const resizeToFit = (textEl) => {
  let fontSize = window.getComputedStyle(textEl).fontSize;

  if (textEl.textContent.length >= 8 && textEl.textContent.length < 10)
    textEl.style.fontSize = parseFloat(fontSize) - 5 + 'px';

  if (textEl.textContent.length >= 10 && textEl.textContent.length < 13)
    textEl.style.fontSize = parseFloat(fontSize) - 8 + 'px';

  if (textEl.textContent.length >= 13 && textEl.textContent.length <= 15)
    textEl.style.fontSize = parseFloat(fontSize) - 12 + 'px';
};

export {
  showAlert,
  wait,
  toggleButtons,
  toggleButtonsBool,
  displayCardIcons,
  getHandLength,
  attachCardListeners,
  nopeInputGetter,
  toggleMusic,
  getClosingMsg,
  voteInputGetter,
  resizeToFit,
};
