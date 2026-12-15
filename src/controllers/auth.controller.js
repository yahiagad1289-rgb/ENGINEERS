const authService = require('../services/auth.service');

const register = async (req, res) => {
  try {
    const { full_name, email, password } = req.body;

    if (!full_name || !email || !password) {
      return res.status(400).json({
        message: 'Full name, email, and password are required',
      });
    }

    const user = await authService.registerUser({ full_name, email, password });

    return res.status(201).json({
      message: 'User registered successfully',
      user,
    });
  } catch (error) {
    return res.status(error.statusCode || 500).json({
      message: error.message || 'Server error during registration',
    });
  }
};

const login = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        message: 'Email and password are required',
      });
    }

    const data = await authService.loginUser({ email, password });

    return res.status(200).json({
      message: 'Login successful',
      token: data.token,
      user: data.user,
    });
  } catch (error) {
    return res.status(error.statusCode || 500).json({
      message: error.message || 'Server error during login',
    });
  }
};

module.exports = {
  register,
  login,
};