const getInput = (msg, msgData, targetWs = ws) => {
  return new Promise((resolve, reject) => {
    const handleMessage = (msg) => {
      try {
        const message = JSON.parse(msg);
        if (message.type === msgData) {
          targetWs.off('message', handleMessage);
          if (message.data === false) throw new Error('player input is false!');
          resolve(message.data);
        }
      } catch (err) {
        reject(err);
      }
    };
    targetWs.on('message', handleMessage);
  });
};

module.exports = { getInput };
