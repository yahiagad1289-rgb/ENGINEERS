const stationService = require('../services/station.service');
const { HttpError, parseId } = require('../utils/httpError');

const STATION_STATUSES = ['active', 'inactive', 'maintenance'];

// GET /api/stations
async function list(req, res) {
  const stations = await stationService.listWithOccupancy();
  res.json(stations);
}

// POST /api/stations
async function create(req, res) {
  const { station_name, location_description, latitude, longitude, capacity, station_status } = req.body || {};

  if (!station_name || !location_description) {
    throw new HttpError(400, 'station_name and location_description are required');
  }
  if (latitude != null && latitude !== '' && !(Number(latitude) >= -90 && Number(latitude) <= 90)) {
    throw new HttpError(400, 'latitude must be between -90 and 90');
  }
  if (longitude != null && longitude !== '' && !(Number(longitude) >= -180 && Number(longitude) <= 180)) {
    throw new HttpError(400, 'longitude must be between -180 and 180');
  }
  if (capacity != null && (!Number.isInteger(Number(capacity)) || Number(capacity) <= 0)) {
    throw new HttpError(400, 'capacity must be a positive integer');
  }
  if (station_status !== undefined && !STATION_STATUSES.includes(String(station_status).toLowerCase())) {
    throw new HttpError(400, `station_status must be one of: ${STATION_STATUSES.join(', ')}`);
  }

  const station = await stationService.create({
    station_name: String(station_name).trim(),
    location_description: String(location_description).trim(),
    latitude: latitude != null && latitude !== '' ? Number(latitude) : null,
    longitude: longitude != null && longitude !== '' ? Number(longitude) : null,
    capacity: capacity != null ? Number(capacity) : undefined,
    station_status: station_status ? String(station_status).toLowerCase() : undefined,
  });
  res.status(201).json(station);
}

// PATCH /api/stations/:id
async function update(req, res) {
  const stationId = parseId(req.params.id, 'station id');
  const { station_name, location_description, latitude, longitude, capacity, station_status } = req.body || {};

  if (latitude != null && latitude !== '' && !(Number(latitude) >= -90 && Number(latitude) <= 90)) {
    throw new HttpError(400, 'latitude must be between -90 and 90');
  }
  if (longitude != null && longitude !== '' && !(Number(longitude) >= -180 && Number(longitude) <= 180)) {
    throw new HttpError(400, 'longitude must be between -180 and 180');
  }
  if (capacity != null && (!Number.isInteger(Number(capacity)) || Number(capacity) <= 0)) {
    throw new HttpError(400, 'capacity must be a positive integer');
  }
  if (station_status !== undefined && !STATION_STATUSES.includes(String(station_status).toLowerCase())) {
    throw new HttpError(400, `station_status must be one of: ${STATION_STATUSES.join(', ')}`);
  }

  const updated = await stationService.update(stationId, {
    station_name: typeof station_name === 'string' ? station_name.trim() : undefined,
    location_description: typeof location_description === 'string' ? location_description.trim() : undefined,
    latitude: latitude === null || latitude === '' ? null : latitude !== undefined ? Number(latitude) : undefined,
    longitude: longitude === null || longitude === '' ? null : longitude !== undefined ? Number(longitude) : undefined,
    capacity: capacity !== undefined ? Number(capacity) : undefined,
    station_status: station_status !== undefined ? String(station_status).toLowerCase() : undefined,
  });
  res.json(updated);
}

// DELETE /api/stations/:id
async function remove(req, res) {
  const stationId = parseId(req.params.id, 'station id');
  res.json(await stationService.remove(stationId));
}

module.exports = { list, create, update, remove };
