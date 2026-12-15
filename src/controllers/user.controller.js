// Controller: reads req, calls the service, sends res. No SQL here.
// Express 5 passes errors from async functions to the error handler automatically.
const userService = require('../services/user.service');

async function getMe(req, res) {
  res.json(await userService.getProfile(req.user.id));
}

async function updateMe(req, res) {
  res.json(await userService.updateProfile(req.user.id, req.body || {}));
}

async function getMyStats(req, res) {
  res.json(await userService.getStats(req.user.id));
}

module.exports = { getMe, updateMe, getMyStats };
