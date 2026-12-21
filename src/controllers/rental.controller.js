const rentalService = require('../services/rental.service');
const { HttpError, parseId } = require('../utils/httpError');

// GET /api/pricing-plans
async function pricingPlans(req, res) {
  res.json(await rentalService.listPricingPlans());
}

// POST /api/rentals/book   body: { bike_id, pricing_plan_id?, scheduled_start, scheduled_end }
async function book(req, res) {
  const { bike_id, pricing_plan_id, scheduled_start, scheduled_end } = req.body || {};
  if (bike_id === undefined || bike_id === null) throw new HttpError(400, 'bike_id is required');
  if (!scheduled_start || !scheduled_end) {
    throw new HttpError(400, 'scheduled_start and scheduled_end are required');
  }

  const bikeId = parseId(bike_id, 'bike_id');
  const planId = pricing_plan_id !== undefined && pricing_plan_id !== null && pricing_plan_id !== ''
    ? parseId(pricing_plan_id, 'pricing_plan_id')
    : null;

  const rental = await rentalService.bookBike({
    bikeId,
    riderId: req.user.id,
    pricingPlanId: planId,
    scheduledStart: scheduled_start,
    scheduledEnd: scheduled_end,
  });
  res.status(201).json({ message: 'Bike booked successfully.', rental });
}

// POST /api/rentals/:id/start
async function start(req, res) {
  const rentalId = parseId(req.params.id, 'rental id');
  const rental = await rentalService.startBooking({ rentalId, riderId: req.user.id });
  res.json({ message: 'Booking started. Bike unlocked.', rental });
}

// POST /api/rentals/:id/cancel
async function cancel(req, res) {
  const rentalId = parseId(req.params.id, 'rental id');
  const rental = await rentalService.cancelRental({
    rentalId,
    userId: req.user.id,
    isAdmin: String(req.user.role).toLowerCase() === 'admin',
  });
  res.json({ message: 'Booking cancelled.', rental });
}

// POST /api/bikes/:id/unlock   body: { qr_payload, pricing_plan_id? }
async function unlock(req, res) {
  const bikeId = parseId(req.params.id, 'bike id');
  const { qr_payload, pricing_plan_id } = req.body || {};

  if (typeof qr_payload !== 'string' || !qr_payload.trim()) {
    throw new HttpError(400, 'qr_payload is required');
  }
  const planId = pricing_plan_id !== undefined && pricing_plan_id !== null && pricing_plan_id !== ''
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
  const endStationId = end_station_id !== undefined && end_station_id !== null && end_station_id !== ''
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

module.exports = { pricingPlans, book, start, cancel, unlock, end, history };
