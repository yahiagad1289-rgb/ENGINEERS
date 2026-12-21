const locationService = require('../services/location.service');
const { HttpError, parseId } = require('../utils/httpError');

// POST /api/bikes/:id/location   body: { lat, lng }   (device key required)
async function update(req, res) {
  const bikeId = parseId(req.params.id, 'bike id');
  const { lat, lng } = req.body || {};

  if (
    typeof lat !== 'number' || typeof lng !== 'number' ||
    !Number.isFinite(lat) || !Number.isFinite(lng) ||
    lat < -90 || lat > 90 || lng < -180 || lng > 180
  ) {
    throw new HttpError(400, 'lat and lng must be numbers (lat -90..90, lng -180..180)');
  }

  const location = await locationService.updateLocation(bikeId, lat, lng);
  res.json({ message: 'Location updated successfully', location });
}

// GET /api/bikes/:id/location   (JWT required)
async function get(req, res) {
  const bikeId = parseId(req.params.id, 'bike id');
  res.json(await locationService.getLocation(bikeId));
}

module.exports = { update, get };
