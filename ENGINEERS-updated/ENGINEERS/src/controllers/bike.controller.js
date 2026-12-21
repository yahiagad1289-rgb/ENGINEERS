const bikeService = require('../services/bike.service');
const { HttpError, parseId } = require('../utils/httpError');

const ALL_STATUSES = ['available', 'rented', 'maintenance', 'damaged'];
// 'rented' is set only by the unlock endpoint, never by hand
const ADMIN_SETTABLE = ['available', 'maintenance', 'damaged'];

// GET /api/bikes?status=&station_id=
// Riders only ever see available bikes. Admins can filter by any status.
async function list(req, res) {
  const isAdmin = String(req.user.role).toLowerCase() === 'admin';
  let status = null;

  if (req.query.status !== undefined) {
    status = String(req.query.status).toLowerCase();
    if (!ALL_STATUSES.includes(status)) {
      throw new HttpError(400, `status must be one of: ${ALL_STATUSES.join(', ')}`);
    }
  }
  if (!isAdmin) status = 'available';

  const stationId = req.query.station_id !== undefined ? parseId(req.query.station_id, 'station_id') : null;
  res.json(await bikeService.list({ status, stationId }));
}

// POST /api/bikes   body: { station_id? }   (admin only)
async function create(req, res) {
  const { station_id } = req.body || {};
  const stationId = station_id !== undefined && station_id !== null ? parseId(station_id, 'station_id') : null;

  const result = await bikeService.create({ stationId });
  res.status(201).json(result);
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

// GET /api/bikes/:id/lock-status   (device key)
async function lockStatus(req, res) {
  res.json(await bikeService.getLockStatus(parseId(req.params.id, 'bike id')));
}

module.exports = { list, create, updateStatus, lockStatus };
