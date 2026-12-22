const reportService = require('../services/report.service');
const { HttpError, parseId } = require('../utils/httpError');

const REPORT_STATUSES = ['open', 'in_review', 'resolved'];

// POST /api/reports   body: { bike_id, description }   (any logged-in user)
async function create(req, res) {
  const { bike_id, description } = req.body || {};

  if (bike_id === undefined || bike_id === null) throw new HttpError(400, 'bike_id is required');
  if (typeof description !== 'string' || !description.trim()) {
    throw new HttpError(400, 'description is required');
  }
  if (description.length > 2000) throw new HttpError(400, 'description must be at most 2000 characters');

  const report = await reportService.create({
    riderId: req.user.id,
    bikeId: parseId(bike_id, 'bike_id'),
    description: description.trim(),
  });
  res.status(201).json({ message: 'Damage report submitted', report });
}

// GET /api/reports/my   (logged-in rider's own reports)
async function listMy(req, res) {
  res.json(await reportService.listByRider(req.user.id));
}

// GET /api/reports?status=   (admin only)
async function list(req, res) {
  let status = null;
  if (req.query.status !== undefined && req.query.status !== '') {
    status = String(req.query.status).toLowerCase();
    if (!REPORT_STATUSES.includes(status)) {
      throw new HttpError(400, `status must be one of: ${REPORT_STATUSES.join(', ')}`);
    }
  }
  res.json(await reportService.listAll({ status }));
}

// PATCH /api/reports/:id   body: { status }   (admin only)
async function updateStatus(req, res) {
  const reportId = parseId(req.params.id, 'report id');
  const status = typeof req.body?.status === 'string' ? req.body.status.toLowerCase() : '';
  if (!REPORT_STATUSES.includes(status)) {
    throw new HttpError(400, `status must be one of: ${REPORT_STATUSES.join(', ')}`);
  }
  res.json(await reportService.updateStatus({ reportId, status, adminId: req.user.id }));
}

// GET /api/admin/stats   (admin only)
async function stats(req, res) {
  res.json(await reportService.fleetStats());
}

// GET /api/admin/users   (admin only)
async function users(req, res) {
  res.json(await reportService.listUsers());
}

// GET /api/admin/rentals   (admin only)
async function rentals(req, res) {
  res.json(await reportService.listAllRentals());
}

module.exports = { create, listMy, list, updateStatus, stats, users, rentals };
