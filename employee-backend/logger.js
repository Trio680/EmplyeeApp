/* const { createLogger, format, transports } = require('winston');

const logger = createLogger({
  level: 'info',
  format: format.combine(
    format.timestamp({ format: 'YYYY-MM-DD HH:mm:ss' }),
    format.printf(info => `${info.timestamp} [${info.level.toUpperCase()}]: ${info.message}`)
  ),
  transports: [
    new transports.Console(),
    new transports.File({ filename: 'logs/app.log' }) // log file path
  ]
});

module.exports = logger;
 */ 


const winston = require("winston");
const path = require("path");

const logPath = path.join(__dirname, "observability", "otel-collector", "app-logs.json");

const logger = winston.createLogger({
  level: "info",
  format: winston.format.combine(
    winston.format.timestamp(),
    winston.format.json()
  ),
  transports: [
    new winston.transports.File({ filename: logPath }),
    new winston.transports.Console({ format: winston.format.simple() })
  ]
});

module.exports = logger;
