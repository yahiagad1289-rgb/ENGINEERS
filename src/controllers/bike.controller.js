const bikeService = require('../services/bike.service');
const { HttpError, parseId } = require('../utils/httpError');

const ALL_STATUSES = ['available', 'rented', 'maintenance', 'damaged'];
const ADMIN_SETTABLE = ['available', 'maintenance', 'damaged'];
const BIKE_TYPES = ['city', 'electric', 'mountain', 'hybrid'];

// GET /api/bikes?status=&station_id=&bike_type=&max_price=&search=
async function list(req, res) {
  let status = null;
  if (req.query.status !== undefined && req.query.status !== '') {
    status = String(req.query.status).toLowerCase();
    if (!ALL_STATUSES.includes(status)) {
      throw new HttpError(400, `status must be one of: ${ALL_STATUSES.join(', ')}`);
    }
  }

  let bikeType = null;
  if (req.query.bike_type !== undefined && req.query.bike_type !== '') {
    bikeType = String(req.query.bike_type).toLowerCase();
    if (!BIKE_TYPES.includes(bikeType)) {
      throw new HttpError(400, `bike_type must be one of: ${BIKE_TYPES.join(', ')}`);
    }
  }

  const stationId = req.query.station_id !== undefined && req.query.station_id !== ''
    ? parseId(req.query.station_id, 'station_id')
    : null;

  let maxPrice = null;
  if (req.query.max_price !== undefined && req.query.max_price !== '') {
    const parsed = Number(req.query.max_price);
    if (!Number.isFinite(parsed) || parsed < 0) {
      throw new HttpError(400, 'max_price must be a non-negative number');
    }
    maxPrice = parsed;
  }

  const search = typeof req.query.search === 'string' && req.query.search.trim()
    ? req.query.search.trim()
    : null;

  res.json(await bikeService.list({ status, stationId, bikeType, maxPrice, search }));
}

// GET /api/bikes/:id
async function getById(req, res) {
  const bikeId = parseId(req.params.id, 'bike id');
  res.json(await bikeService.getById(bikeId));
}

// POST /api/bikes   (admin only)
async function create(req, res) {
  const { station_id, model_name, bike_type, hourly_rate, image_url, description } = req.body || {};
  const stationId = station_id !== undefined && station_id !== null && station_id !== ''
    ? parseId(station_id, 'station_id')
    : null;

  if (bike_type !== undefined && !BIKE_TYPES.includes(String(bike_type).toLowerCase())) {
    throw new HttpError(400, `bike_type must be one of: ${BIKE_TYPES.join(', ')}`);
  }
  if (hourly_rate !== undefined && (!Number.isFinite(Number(hourly_rate)) || Number(hourly_rate) < 0)) {
    throw new HttpError(400, 'hourly_rate must be a non-negative number');
  }

  const result = await bikeService.create({
    stationId,
    model_name: typeof model_name === 'string' && model_name.trim() ? model_name.trim() : undefined,
    bike_type: bike_type ? String(bike_type).toLowerCase() : undefined,
    hourly_rate: hourly_rate !== undefined ? Number(hourly_rate) : undefined,
    image_url: typeof image_url === 'string' && image_url.trim() ? image_url.trim() : undefined,
    description: typeof description === 'string' && description.trim() ? description.trim() : undefined,
  });
  res.status(201).json(result);
}

// PATCH /api/bikes/:id   (admin only)
async function update(req, res) {
  const bikeId = parseId(req.params.id, 'bike id');
  const { model_name, bike_type, hourly_rate, image_url, description, current_station_id, bike_status } = req.body || {};

  if (bike_type !== undefined && !BIKE_TYPES.includes(String(bike_type).toLowerCase())) {
    throw new HttpError(400, `bike_type must be one of: ${BIKE_TYPES.join(', ')}`);
  }
  if (hourly_rate !== undefined && (!Number.isFinite(Number(hourly_rate)) || Number(hourly_rate) < 0)) {
    throw new HttpError(400, 'hourly_rate must be a non-negative number');
  }
  if (bike_status !== undefined && !ADMIN_SETTABLE.includes(String(bike_status).toLowerCase())) {
    throw new HttpError(400, `bike_status must be one of: ${ADMIN_SETTABLE.join(', ')}`);
  }

  const stationId = current_station_id === null || current_station_id === ''
    ? null
    : current_station_id !== undefined
      ? parseId(current_station_id, 'current_station_id')
      : undefined;

  const updated = await bikeService.update(bikeId, {
    model_name: typeof model_name === 'string' ? model_name.trim() : undefined,
    bike_type: bike_type !== undefined ? String(bike_type).toLowerCase() : undefined,
    hourly_rate: hourly_rate !== undefined ? Number(hourly_rate) : undefined,
    image_url: typeof image_url === 'string' ? image_url.trim() : undefined,
    description: typeof description === 'string' ? description.trim() : undefined,
    current_station_id: stationId,
    bike_status: bike_status !== undefined ? String(bike_status).toLowerCase() : undefined,
  });
  res.json(updated);
}

// PATCH /api/bikes/:id/status   body: { status }   (admin only)
async function updateStatus(req, res) {
  const bikeId = parseId(req.params.id, 'bike id');
  const status = typeof req.body?.status === 'string' ? req.body.status.toLowerCase() : '';

  if (!ADMIN_SETTABLE.includes(status)) {
    throw new HttpError(400, `status must be one of: ${ADMIN_SETTABLE.join(', ')}`);
  }
  res.json(await bikeService.updateStatus(bikeId, status));
}

// DELETE /api/bikes/:id   (admin only)
async function remove(req, res) {
  const bikeId = parseId(req.params.id, 'bike id');
  res.json(await bikeService.remove(bikeId));
}

// GET /api/bikes/:id/lock-status   (device key)
async function lockStatus(req, res) {
  res.json(await bikeService.getLockStatus(parseId(req.params.id, 'bike id')));
}

module.exports = { list, getById, create, update, updateStatus, remove, lockStatus };
