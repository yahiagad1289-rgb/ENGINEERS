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

// GET /api/reports?status=   (admin only)
async function list(req, res) {
  let status = null;
  if (req.query.status !== undefined) {
    status = String(req.query.status).toLowerCase();
    if (!REPORT_STATUSES.includes(status)) {
      throw new HttpError(400, `status must be one of: ${REPORT_STATUSES.join(', ')}`);
    }
  }
  res.json(await reportService.listAll({ status }));
}

// GET /api/admin/stats   (admin only)
async function stats(req, res) {
  res.json(await reportService.fleetStats());
}

module.exports = { create, list, stats };
