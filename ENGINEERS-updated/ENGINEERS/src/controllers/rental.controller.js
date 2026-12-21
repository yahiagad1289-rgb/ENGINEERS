const rentalService = require('../services/rental.service');
const { HttpError, parseId } = require('../utils/httpError');

// POST /api/bikes/:id/unlock   body: { qr_payload, pricing_plan_id? }
async function unlock(req, res) {
  const bikeId = parseId(req.params.id, 'bike id');
  const { qr_payload, pricing_plan_id } = req.body || {};

  if (typeof qr_payload !== 'string' || !qr_payload.trim()) {
    throw new HttpError(400, 'qr_payload is required');
  }
  const planId = pricing_plan_id !== undefined && pricing_plan_id !== null
    ? parseId(pricing_plan_id, 'pricing_plan_id')
    : null;

  const rental = await rentalService.unlockBike({
    bikeId,
    riderId: req.user.id,
    qrPayload: qr_payload.trim(),
    pricingPlanId: planId,
  });
  res.status(201).json({ message: 'Bike unlocked. Rental started.', rental, lock: { command: 'UNLOCK' } });
}

// POST /api/rentals/:id/end   body: { end_station_id? }
async function end(req, res) {
  const rentalId = parseId(req.params.id, 'rental id');
  const { end_station_id } = req.body || {};
  const endStationId = end_station_id !== undefined && end_station_id !== null
    ? parseId(end_station_id, 'end_station_id')
    : null;

  const rental = await rentalService.endRental({
    rentalId,
    userId: req.user.id,
    isAdmin: String(req.user.role).toLowerCase() === 'admin',
    endStationId,
  });
  res.json({ message: 'Rental ended.', rental });
}

// GET /api/rentals/history
async function history(req, res) {
  res.json(await rentalService.history(req.user.id));
}

module.exports = { unlock, end, history };
