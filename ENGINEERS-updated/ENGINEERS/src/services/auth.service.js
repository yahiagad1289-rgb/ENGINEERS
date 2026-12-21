const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const pool = require('../config/db');
const { HttpError } = require('../utils/httpError');

const SALT_ROUNDS = 10;

const registerUser = async ({ full_name, email, password }) => {
  const existingUser = await pool.query(
    'SELECT user_id FROM users WHERE email = $1',
    [email]
  );
  if (existingUser.rows.length > 0) {
    throw new HttpError(409, 'Email is already registered');
  }

  const passwordHash = await bcrypt.hash(password, SALT_ROUNDS);

  // Public registration always creates a rider. Admins are created with scripts/seed-admin.js
  const result = await pool.query(
    `INSERT INTO users (full_name, email, password_hash, role)
     VALUES ($1, $2, $3, 'rider')
     RETURNING user_id AS id, full_name, email, role, created_at`,
    [full_name, email, passwordHash]
  );
  return result.rows[0];
};

const loginUser = async ({ email, password }) => {
  const result = await pool.query(
    'SELECT user_id, full_name, email, password_hash, role FROM users WHERE email = $1',
    [email]
  );

  // Same message for "no such user" and "wrong password" so emails cannot be probed
  const invalid = () => new HttpError(401, 'Invalid email or password');
  if (result.rows.length === 0) throw invalid();

  const user = result.rows[0];
  const isMatch = await bcrypt.compare(password, user.password_hash);
  if (!isMatch) throw invalid();

  const token = jwt.sign(
    { id: user.user_id, email: user.email, role: user.role },
    process.env.JWT_SECRET,
    { expiresIn: '24h' }
  );

  return {
    token,
    user: { id: user.user_id, full_name: user.full_name, email: user.email, role: user.role },
  };
};

module.exports = { registerUser, loginUser };
