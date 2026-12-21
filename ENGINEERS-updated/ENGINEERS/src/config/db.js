const { Pool, types } = require("pg");
require("dotenv").config();

// BIGINT ids come back from pg as strings by default; ids here are far below 2^53, so use numbers
types.setTypeParser(20, (value) => parseInt(value, 10));

// Use SSL only for online databases, not for a local one
const isLocal = /localhost|127\.0\.0\.1/.test(process.env.DATABASE_URL || "");

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: isLocal ? false : { rejectUnauthorized: false }
});

module.exports = pool;