const { createLogger, format, transports } = require('winston');
const { combine, timestamp, label, printf } = format;

const mattFormat = printf(({ level, message, label, timestamp }) => {
  return `${timestamp}[${label}]${level}: ${message}`;
});

const logger = createLogger({
  level: 'info',
  format: combine(label({ label: 'meeuw' }), timestamp(), mattFormat),
  transports: [
    new transports.File({ filename: 'app-info.log ', level: 'info' }),
    new transports.File({
      filename: 'app-error.log',
      level: 'error',
    }),
  ],
});

module.exports = logger;
