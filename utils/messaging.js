const privateMessage = (client, data) => {
  if (client.readyState === WebSocket.OPEN) client.send(JSON.stringify(data));
};

const broadcastRoom = (players, data) => {
  for (const [playerNumber, ws] of players) {
    if (ws.readyState === WebSocket.OPEN) ws.send(JSON.stringify(data));
  }
};

const broadcastAll = (data, clients) => {
  for (const client of clients) {
    // wss.clients
    if (client.readyState === WebSocket.OPEN) client.send(JSON.stringify(data));
  }
};

module.exports = { privateMessage, broadcastRoom, broadcastAll };
