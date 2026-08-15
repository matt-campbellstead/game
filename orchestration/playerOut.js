const { privateMessage, broadcastRoom } = require('../utils/messaging');

const playerOutFunction = function (gameRoom, data) {
  const game = gameRoom.game;
  const players = gameRoom.players;
  let dynamicKey = `player${game.state}`;
  let playerWs;
  for (const [key, value] of [...players.entries()]) {
    if (key.includes(`player${game.state}`)) playerWs = value;
  }

  privateMessage(playerWs, data);

  broadcastRoom(players, { type: 'announcement', msg: data.msg });

  setTimeout(() => {
    const turnPassMsg = game.turnPass();

    if (turnPassMsg.type === 'winner') {
      broadcastRoom(players, {
        type: 'announcement',
        msg: turnPassMsg.msg,
        data: game.players,
      });

      broadcastRoom(players, {
        type: 'playersHandsList',
        data: game.players, //Object.values(this.game.players).map((player) => player.hand),
      });

      const winningClientWs = [...players.keys()].filter(
        (el) => el.includes(turnPassMsg.data[0]), // E.g. 'player1'
      );

      const winner = players.get(winningClientWs[0]);

      privateMessage(winner, turnPassMsg);
    } else {
      let nextPlayerWs = [...players.keys()].filter((el) =>
        el.includes(`player${game.state}`),
      );

      privateMessage(players.get(nextPlayerWs[0]), {
        type: 'startTurn',
      });

      broadcastRoom(players, {
        type: 'gameviewUpdate',
        data: game.stack.filter(
          (el) => !(el.setStatus === true) && !(el.discard === true),
        ),
      });
      broadcastRoom(players, { type: 'announcement', msg: turnPassMsg });
      broadcastRoom(players, {
        type: 'playersHandsList',
        data: game.players, //Object.values(this.game.players).map((player) => player.hand),
      });
    }
  }, 6000);

  return;
};

module.exports = { playerOutFunction };
