let playersData = {};
let inputString = null;
let nope = false;

const setPlayersData = (data) => {
  playersData = data;
};

const getPlayersData = () => {
  return playersData;
};

const setInputString = (string) => {
  inputString = string;
};

const getInputString = () => {
  return inputString;
};

const getNope = () => {
  return nope;
};

const setNope = (bool) => {
  nope = bool;
};

export {
  setPlayersData,
  getPlayersData,
  setInputString,
  getInputString,
  getNope,
  setNope,
};
