const callToNope = (nopePlayerWs, clientKey) => {
  return getInput(msg, 'nopeInput', nopePlayerWs)
    .then((data) => {
      if (data === true) return { clientKey, nopePlayerWs, data };
    })
    .catch((err) => {
      throw err;
    });
};

module.exports = { callToNope };
