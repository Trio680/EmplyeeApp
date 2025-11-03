// db.js
const sql = require('mssql');
require('dotenv').config();

const config = {
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  server: process.env.DB_SERVER,
  database: process.env.DB_DATABASE,
  port: parseInt(process.env.DB_PORT || '1433', 10),
  pool: {
    max: 10,
    min: 0,
    idleTimeoutMillis: 30000
  },
  options: {
    encrypt: false,              // true for Azure
    trustServerCertificate: true // for local dev
  }
};

let poolPromise = null;

async function getPool() {
  if (poolPromise) return poolPromise;
  poolPromise = new sql.ConnectionPool(config)
    .connect()
    .then(pool => {
      console.log('✅ Connected to MSSQL');
      return pool;
    })
    .catch(err => {
      console.error('❌ MSSQL connection error:', err.message || err);
      poolPromise = null;
      throw err;
    });
  return poolPromise;
}

module.exports = { sql, getPool };
