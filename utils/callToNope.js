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

module.exports = { callToNope };
