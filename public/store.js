let playersData = {};
let inputString = null;
let nope = false;
let audioBoolean = false;

const setPlayersData = (data) => (playersData = data);
const getPlayersData = () => playersData;
const setInputString = (string) => (inputString = string);
const getInputString = () => inputString;
const getNope = () => nope;
const setNope = (bool) => (nope = bool);
const getAudioBoolean = () => audioBoolean;
const toggleAudioBoolean = () => (audioBoolean = !audioBoolean ? true : false);

export {
  setPlayersData,
  getPlayersData,
  setInputString,
  getInputString,
  getNope,
  setNope,
  getAudioBoolean,
  toggleAudioBoolean,
};
