const authService = require('../services/auth.service');
const { HttpError } = require('../utils/httpError');

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// POST /api/auth/register
const register = async (req, res) => {
  const { full_name, email, password } = req.body || {};

  if (!full_name || !email || !password) {
    throw new HttpError(400, 'Full name, email, and password are required');
  }
  if (typeof full_name !== 'string' || typeof email !== 'string' || typeof password !== 'string') {
    throw new HttpError(400, 'Full name, email, and password must be strings');
  }
  const cleanEmail = email.trim().toLowerCase();
  if (!EMAIL_RE.test(cleanEmail)) throw new HttpError(400, 'Email is not valid');
  if (password.length < 8) throw new HttpError(400, 'Password must be at least 8 characters');
  if (full_name.trim().length === 0 || full_name.length > 120) {
    throw new HttpError(400, 'Full name must be 1-120 characters');
  }

  const user = await authService.registerUser({
    full_name: full_name.trim(),
    email: cleanEmail,
    password,
  });
  res.status(201).json({ message: 'User registered successfully', user });
};

// POST /api/auth/login
const login = async (req, res) => {
  const { email, password } = req.body || {};

  if (!email || !password || typeof email !== 'string' || typeof password !== 'string') {
    throw new HttpError(400, 'Email and password are required');
  }

  const data = await authService.loginUser({ email: email.trim().toLowerCase(), password });
  res.status(200).json({ message: 'Login successful', token: data.token, user: data.user });
};

module.exports = { register, login };
