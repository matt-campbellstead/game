let playersData = {};
let inputString = null;
let nope = false;
let audioBoolean = false;
let vote = false;
let isCurrentTurn = false;

const setPlayersData = (data) => (playersData = data);
const getPlayersData = () => playersData;
const setInputString = (string) => (inputString = string);
const getInputString = () => inputString;
const getNope = () => nope;
const setNope = (bool) => (nope = bool);
const getAudioBoolean = () => audioBoolean;
const toggleAudioBoolean = () => (audioBoolean = !audioBoolean ? true : false);
const getVote = () => vote;
const setVote = (bool) => (vote = bool);
const toggleCurrentTurn = () => (isCurrentTurn = !isCurrentTurn ? true : false);
const getIsCurrentTurn = () => isCurrentTurn;

export {
  setPlayersData,
  getPlayersData,
  setInputString,
  getInputString,
  getNope,
  setNope,
  getAudioBoolean,
  toggleAudioBoolean,
  getVote,
  setVote,
  toggleCurrentTurn,
  getIsCurrentTurn,
};
