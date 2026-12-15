const stationService = require('../services/station.service');

// GET /api/stations
async function list(req, res) {
  const stations = await stationService.listWithOccupancy();
  res.json(stations);
}

// POST /api/stations
async function create(req, res) {
  const { station_name, location_description, latitude, longitude } = req.body || {};

  if (!station_name || !location_description) {
    return res.status(400).json({
      error: 'station_name and location_description are required'
    });
  }
  if (latitude != null && !(latitude >= -90 && latitude <= 90)) {
    return res.status(400).json({ error: 'latitude must be between -90 and 90' });
  }
  if (longitude != null && !(longitude >= -180 && longitude <= 180)) {
    return res.status(400).json({ error: 'longitude must be between -180 and 180' });
  }

  const station = await stationService.create({
    station_name, location_description, latitude, longitude
  });
  res.status(201).json(station);
}

module.exports = { list, create };