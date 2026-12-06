const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const pool = require("../config/db");

const registerUser = async ({ full_name, email, password }) => {
  const existing = await pool.query("SELECT user_id FROM users WHERE email = $1", [email]);
  if (existing.rows.length > 0) {
    const error = new Error("Email is already registered");
    error.statusCode = 409;
    throw error;
  }
  const passwordHash = await bcrypt.hash(password, 10);
  const result = await pool.query(
    `INSERT INTO users (full_name, email, password_hash, role)
     VALUES ($1, $2, $3, 'rider')
     RETURNING user_id, full_name, email, role, created_at`,
    [full_name, email, passwordHash]
  );
  return result.rows[0];
};

const loginUser = async ({ email, password }) => {
  const result = await pool.query(
    "SELECT user_id, full_name, email, password_hash, role FROM users WHERE email = $1",
    [email]
  );
  const user = result.rows[0];
  if (!user || !(await bcrypt.compare(password, user.password_hash))) {
    const error = new Error("Invalid email or password");
    error.statusCode = 401;
    throw error;
  }
  const token = jwt.sign(
    { id: user.user_id, email: user.email, role: user.role },
    process.env.JWT_SECRET,
    { expiresIn: "24h" }
  );
  return {
    token,
    user: { id: user.user_id, full_name: user.full_name, email: user.email, role: user.role },
  };
};

module.exports = { registerUser, loginUser };