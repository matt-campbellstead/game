const { privateMessage, broadcastRoom } = require('../utils/messaging');

const playerOutFunction = function (gameRoom, data) {
  const game = gameRoom.game;
  const players = gameRoom.players;
  let dynamicKey = `player${game.state}`;
  let currentWs = [...players.values()][game.state - 1];

  privateMessage(currentWs, data);

  broadcastRoom({ type: 'announcement', msg: data.msg });

  setTimeout(() => {
    const turnPassMsg = game.turnPass();
    if (turnPassMsg.type === 'winner') {
      broadcastRoom({
        type: 'announcement',
        msg: turnPassMsg.msg,
      });

      const winningClientWs = [...players.keys()].filter((el) =>
        el.includes(turnPassMsg.data[0]),
      );
      const winner = players.get(winningClientWs);

      privateMessage(winner, turnPassMsg);
    } else {
      let nextPlayerWs = [...players.keys()].filter((el) =>
        el.includes(`player${game.state}`),
      );

      privateMessage(players.get(nextPlayerWs[0]), {
        type: 'startTurn',
      });

      broadcastRoom({
        type: 'gameviewUpdate',
        data: game.stack.filter(
          (el) => !(el.setStatus === true) && !(el.discard === true),
        ),
      });
      broadcastRoom({ type: 'announcement', msg: turnPassMsg });
    }
  }, 6000);

  return;
};

module.exports = { playerOutFunction };
