const stationService = require('../services/station.service');

// GET /api/stations
async function list(req, res) {
  const stations = await stationService.listWithOccupancy();
  res.json(stations);
}


async function create(req, res) {
  const { station_name, address, latitude, longitude, total_docks } = req.body || {};


  if (!station_name || !address || !Number.isInteger(total_docks) || total_docks <= 0) {
    return res.status(400).json({
      error: 'station_name, address and a positive whole number total_docks are required'
    });
  }

  // Optional location, but it must be valid if given
  if (latitude != null && !(latitude >= -90 && latitude <= 90)) {
    return res.status(400).json({ error: 'latitude must be between -90 and 90' });
  }
  if (longitude != null && !(longitude >= -180 && longitude <= 180)) {
    return res.status(400).json({ error: 'longitude must be between -180 and 180' });
  }

  const station = await stationService.create({
    station_name, address, latitude, longitude, total_docks
  });
  res.status(201).json(station);
}

module.exports = { list, create };