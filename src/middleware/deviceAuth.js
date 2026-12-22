const crypto = require('crypto');

// Authenticates the bike's GPS hardware with a shared secret.
// The device sends:  x-device-key: <DEVICE_KEY from .env>
const digest = (value) => crypto.createHash('sha256').update(String(value)).digest();

function deviceAuth(req, res, next) {
  const expected = process.env.DEVICE_KEY;
  if (!expected) {
    return res.status(500).json({ error: 'Device authentication is not configured on the server' });
  }

  const provided = req.headers['x-device-key'];
  if (!provided) {
    return res.status(401).json({ error: 'Missing x-device-key header' });
  }
  // Compare hashes so the comparison is constant-time and length-safe
  if (!crypto.timingSafeEqual(digest(provided), digest(expected))) {
    return res.status(401).json({ error: 'Invalid device key' });
  }
  next();
}

module.exports = deviceAuth;
