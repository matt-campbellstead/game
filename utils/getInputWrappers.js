const { getInput } = require('./getInput');

const callToNope = (nopePlayerWs, clientKey, msg) => {
  return getInput(msg, 'nopeInput', nopePlayerWs)
    .then((data) => {
      if (data === true) return { clientKey, nopePlayerWs, data };
    })
    .catch((err) => {
      throw err;
    });
};

const callToVote = (msg, ws) => {
  return getInput(msg, 'sentVote', ws)
    .then((data) => {
      console.log('data in callToVote()');
      if (data === true) return data;
    })
    .catch((err) => {
      throw err;
    });
};

module.exports = { callToNope, callToVote };
