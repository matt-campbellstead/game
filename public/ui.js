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
const events = {
  bombBox: document.getElementById('bombBox'),
  gameEndContainer: document.getElementById('game-end-box'),
  gameEndTitle: document.getElementById('game-end-title'),
  votingBox: document.getElementById('voting-box'),
  votingCountBox: document.getElementById('voting-count-box'),
  voteCount: document.querySelector('.voting-count-text'),
};

const colourArr = [
  'rgb( 171, 32, 217)',
  'rgb( 44, 194, 216)',
  'rgb(52,229,181)',
  'rgb(250,242,24)',
  'rgb(245,52,179)',
];

const html = {
  cardsMarkup:
    "<div class='handClass' tabindex='0'><div class='%%CLASS%%'><img class='card-icon' src='%%IMG%%'><h3 class='card-title'>%%TITLE%%</h3></div></div>",
  errorHeadingHtml: "<div class='error--heading'><h1>%ERRHEADING%</h1></div>",
  errorMsgHtml: "<div class='error--text'><h2>%ERRMESSAGE%</h2></div>",
};

const audio = {
  backgroundMusic: new Audio(
    '/assets/pineapplemusic-the-rhyme-comedy-169641.mp3',
  ),
  startTurnSound: new Audio(
    '/assets/olivia_parker-notification-sounds-modern-and-clean-demo-310469.mp3',
  ),
  playCardSound: new Audio(
    '/assets/oxidvideos-placing-playing-card-522514.mp3',
  ),
  buttonSound: new Audio(
    '/assets/vadim_makes_sound-soft-app-button-tap-sound-2-547872 (1).mp3',
  ),
  pickupCardSound: new Audio(
    '/assets/oxidvideos-taking-playing-card-2-522516.mp3',
  ),
  nopeSound: new Audio('/assets/freesound_community-wrong-47985.mp3'),
  winnerSound: new Audio('/assets/freesound_community-clapping-106694.mp3'),
  explosionSound: new Audio(
    '/assets/universfield-cartoon-explosion-567193.mp3',
  ),
  loserSound: new Audio('/assets/universfield-fail-trumpet-02-383962.mp3'),
  shufflingSound: new Audio(
    '/assets/oxidvideos-shuffling-deck-of-cards-522518.mp3',
  ),
  favourSound: new Audio(
    '/assets/freesound_gamestudio-material-buy-success-394517.mp3',
  ),
  attackSound: new Audio(
    '/assets/daviddumaisaudio-sword-slash-and-swing-185432.mp3',
  ),
  skipSound: new Audio('/assets/dragon-studio-simple-whoosh-382724.mp3'),
  seeingFutureSound: new Audio(
    '/assets/universfield-magic-spell-03-242245.mp3',
  ),
  stealSound: new Audio('/assets/universfield-fail-trombone-229173.mp3'),
};

audio.backgroundMusic.volume = 0.2;
audio.nopeSound.volume = 0.2;
audio.startTurnSound.volume = 0.7;
audio.shufflingSound.volume = 0.4;
audio.seeingFutureSound.volume = 0.2;
audio.skipSound.volume = 0.2;
audio.attackSound.volume = 0.1;
audio.favourSound.volume = 0.2;
audio.stealSound.volume = 0.2;

export { title, gameplay, lobby, events, colourArr, html, audio };
