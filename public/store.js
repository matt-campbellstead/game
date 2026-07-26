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

const title = document.querySelector('.title');
// Gameplay UI
const gameplay = {
  playerName: document.querySelector('.player-name-display'),
  playerList: document.querySelector('.players-list'),
  gameplayBox: document.getElementById('gameplay'),
  gameviewBox: document.getElementById('gameview'),
  cardStack: document.querySelector('.cardstack'),
  cardStackCount: document.querySelector('.cardstack-count'),
  movesTracker: document.querySelector('.movestracker'),
  mainButtons: document.querySelector('.button-box'),
  cardsContainer: document.querySelector('.cards-container'),
  cardsBox: document.querySelector('.cardsBox'),
};

// Lobby UI
const lobby = {
  lobbyBox1: document.querySelector('.lobby-box--1'),
  lobbyBox2: document.querySelector('.lobby-box--2'),
  lobbyTitle: document.querySelector('.lobby-title'),
  lobbyHeading: document.querySelector('.lobby-heading'),
  lobbyForm: document.getElementById('lobby-form'),
  lobbyFormContainer: document.querySelector('.formBox'),
  loadingText: document.querySelector('.loading-title'),
  loadingTextReady: document.querySelector('.ready-title'),
  loadingTextFull: document.querySelector('.game-full'),
};

// Events UI
const bombBox = document.getElementById('bombBox');
const gameEndContainer = document.getElementById('game-end-box');
const gameEndTitle = document.getElementById('game-end-title');

const colourArr = [
  'rgb( 171, 32, 217)',
  'rgb( 44, 194, 216)',
  'rgb(52,229,181)',
  'rgb(250,242,24)',
  'rgb(245,52,179)',
];

const cardsMarkup =
  "<div class='handClass' tabindex='0'><div class='%%CLASS%%'><img class='card-icon' src='%%IMG%%'><h3 class='card-title'>%%TITLE%%</h3></div></div>";

const errorHeadingHtml =
  "<div class='error--heading'><h1>%ERRHEADING%</h1></div>";

const errorMsgHtml = "<div class='error--text'><h2>%ERRMESSAGE%</h2></div>";

const displayCardIcons = (numberOfCards) => {
  let iconString = '';
  for (let i = 1; i <= numberOfCards; i++) iconString += '🃏';
  return iconString;
};

let playersData = {};

const setPlayersData = (data) => {
  playersData = data;
};

const getPlayersData = () => {
  return playersData;
};

export {
  hideAlert,
  showAlert,
  wait,
  toggleButtons,
  title,
  gameplay,
  lobby,
  colourArr,
  gameEndContainer,
  gameEndTitle,
  cardsMarkup,
  errorHeadingHtml,
  errorMsgHtml,
  displayCardIcons,
  setPlayersData,
  getPlayersData,
};
