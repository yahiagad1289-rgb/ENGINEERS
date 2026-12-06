const { Pool } = require("pg");
require("dotenv").config();

const isLocal = /localhost|127\.0\.0\.1/.test(process.env.DATABASE_URL || "");

module.exports = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: isLocal ? false : { rejectUnauthorized: false },
});