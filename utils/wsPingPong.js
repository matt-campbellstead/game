module.exports = (wss) =>
  setInterval(() => {
    wss.clients.forEach((ws) => {
      if (!ws.isAlive) {
        console.log(
          `Zombie connection: wss clients: connection terminated`,
          ws,
        );
        return ws.terminate();
      }
      ws.isAlive = false;
      ws.ping();
    });
  }, 25000);
