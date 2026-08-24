const wsCheckIp = (counts, ws, req) => {
  // ---- server-side rate limiting
  const ip =
    process.env.NODE_ENV === 'production'
      ? req.headers['x-forwarded-for'].split(',')[0].trim()
      : req.socket.remoteAddress;

  const count = counts.get(ip) || 0;

  if (process.env.NODE_ENV === 'production') {
    if (count >= 5) {
      ws.close(1008, 'Connection limit exceeded');
      return;
    }
  }

  counts.set(ip, count + 1);
  // ----
};

module.exports = { wsCheckIp };
