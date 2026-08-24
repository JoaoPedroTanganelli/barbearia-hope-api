require("dotenv").config();



/*
const mysql = require("mysql2/promise");

const pool = mysql.createPool({
  host: process.env.DB_HOST || "localhost",
  port: Number(process.env.DB_PORT || 3306),
  user: process.env.DB_USER || "root",
  password: process.env.DB_PASSWORD || "",
  database: process.env.DB_NAME || "barbearia_hope",
  waitForConnections: true,
  connectionLimit: 10,
  dateStrings: true
});

module.exports = pool;
*/


function createDbDisabledError() {
  const error = new Error(
    "Database connection is disabled. Uncomment the MySQL block in src/db.js to use the real database."
  );
  error.status = 503;
  return error;
}

const pool = {
  async query() {
    throw createDbDisabledError();
  },
  async getConnection() {
    throw createDbDisabledError();
  }
};

module.exports = pool;
