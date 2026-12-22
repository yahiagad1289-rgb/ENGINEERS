const userService = require('../services/user.service');
const { HttpError } = require('../utils/httpError');

const PHONE_RE = /^\+?[0-9][0-9 ()-]{5,28}$/;

// GET /api/users/me
async function getMe(req, res) {
  res.json(await userService.getProfile(req.user.id));
}

// PATCH /api/users/me   body: { full_name?, phone? }
async function updateMe(req, res) {
  const { full_name, phone } = req.body || {};
  const changes = {};

  if (full_name === undefined && phone === undefined) {
    throw new HttpError(400, 'Send at least one of: full_name, phone');
  }
  if (full_name !== undefined) {
    if (typeof full_name !== 'string' || !full_name.trim() || full_name.length > 120) {
      throw new HttpError(400, 'full_name must be 1-120 characters');
    }
    changes.full_name = full_name.trim();
  }
  if (phone !== undefined) {
    // null clears the phone number
    if (phone !== null && (typeof phone !== 'string' || !PHONE_RE.test(phone.trim()))) {
      throw new HttpError(400, 'phone is not a valid phone number');
    }
    changes.phone = phone === null ? null : phone.trim();
  }

  res.json(await userService.updateProfile(req.user.id, changes));
}

// GET /api/users/me/stats
async function getMyStats(req, res) {
  res.json(await userService.getStats(req.user.id));
}

module.exports = { getMe, updateMe, getMyStats };
