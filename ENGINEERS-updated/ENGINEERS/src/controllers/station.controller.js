const stationService = require('../services/station.service');
const { HttpError } = require('../utils/httpError');

// GET /api/stations
async function list(req, res) {
  const stations = await stationService.listWithOccupancy();
  res.json(stations);
}

// POST /api/stations  (admin only - enforced in the route)
async function create(req, res) {
  const { station_name, location_description, latitude, longitude, capacity } = req.body || {};

  if (typeof station_name !== 'string' || !station_name.trim() ||
      typeof location_description !== 'string' || !location_description.trim()) {
    throw new HttpError(400, 'station_name and location_description are required');
  }
  if (station_name.length > 120) {
    throw new HttpError(400, 'station_name must be at most 120 characters');
  }
  if (latitude != null && !(typeof latitude === 'number' && latitude >= -90 && latitude <= 90)) {
    throw new HttpError(400, 'latitude must be a number between -90 and 90');
  }
  if (longitude != null && !(typeof longitude === 'number' && longitude >= -180 && longitude <= 180)) {
    throw new HttpError(400, 'longitude must be a number between -180 and 180');
  }

  if (capacity != null && !(Number.isInteger(capacity) && capacity > 0 && capacity <= 1000)) {
    throw new HttpError(400, 'capacity must be a whole number between 1 and 1000');
  }

  const station = await stationService.create({
    station_name: station_name.trim(),
    location_description: location_description.trim(),
    latitude: latitude ?? null,
    longitude: longitude ?? null,
    capacity: capacity ?? null,
  });
  res.status(201).json(station);
}

module.exports = { list, create };
