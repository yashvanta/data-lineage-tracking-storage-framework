// backend/db/pool.js
require('dotenv').config();
const mysql = require('mysql2/promise');

const pool = mysql.createPool({
  host:               process.env.DB_HOST     || 'localhost',
  port:               parseInt(process.env.DB_PORT) || 3306,
  database:           process.env.DB_NAME     || 'lineage_db',
  user:               process.env.DB_USER     || 'root',
  password:           process.env.DB_PASSWORD || 'Yash@2002',
  waitForConnections: true,
  connectionLimit:    20,
  queueLimit:         0,
  timezone:           'Z',
  dateStrings:        false,
});

// Main query helper — mirrors pg API style: db(sql, params)
const db = async (sql, params = []) => {
  const [rows] = await pool.execute(sql, params);
  return { rows };
};

const testConnection = async () => {
  const conn   = await pool.getConnection();
  const [rows] = await conn.execute('SELECT NOW() AS now');
  conn.release();
  console.log('✅  MySQL connected:', rows[0].now);
};

module.exports = { pool, db, testConnection };