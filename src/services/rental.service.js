const pool = require('../config/db');
const { HttpError } = require('../utils/httpError');
const { computeTripMetrics } = require('../utils/sustainability');

const RENTAL_COLUMNS = `rental_id, rider_id, bike_id, pricing_plan_id, start_station_id, end_station_id,
                        rental_status, requested_at, scheduled_start, scheduled_end, start_time, end_time, cancelled_at,
                        total_cost::float AS total_cost, distance_km::float AS distance_km,
                        co2_saved_kg::float AS co2_saved_kg, calories_burned::float AS calories_burned`;

async function inTransaction(work) {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const result = await work(client);
    await client.query('COMMIT');
    return result;
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}

async function listPricingPlans() {
  const { rows } = await pool.query(
    `SELECT pricing_plan_id, plan_name, plan_type, price::float AS price, currency_code, duration_minutes
     FROM pricing_plans
     WHERE is_active = TRUE
     ORDER BY price ASC`
  );
  return rows;
}

// Book a bike for a scheduled date & time window (creates a 'requested' reservation)
async function bookBike({ bikeId, riderId, pricingPlanId, scheduledStart, scheduledEnd }) {
  return inTransaction(async (client) => {
    const startDt = new Date(scheduledStart);
    const endDt = new Date(scheduledEnd);
    if (Number.isNaN(startDt.getTime()) || Number.isNaN(endDt.getTime())) {
      throw new HttpError(400, 'scheduled_start and scheduled_end must be valid ISO dates');
    }
    if (endDt <= startDt) {
      throw new HttpError(400, 'scheduled_end must be after scheduled_start');
    }

    const bikeRes = await client.query(
      'SELECT bike_id, bike_status, current_station_id, hourly_rate::float AS hourly_rate FROM bikes WHERE bike_id = $1 FOR UPDATE',
      [bikeId]
    );
    if (bikeRes.rows.length === 0) throw new HttpError(404, 'Bike not found');
    const bike = bikeRes.rows[0];
    if (bike.bike_status !== 'available') {
      throw new HttpError(409, `Bike is not available for booking (status: ${bike.bike_status})`);
    }

    // Check overlapping requested bookings for the same bike
    const overlap = await client.query(
      `SELECT 1 FROM rentals
       WHERE bike_id = $1
         AND rental_status = 'requested'
         AND scheduled_start IS NOT NULL
         AND scheduled_end IS NOT NULL
         AND scheduled_start < $3
         AND scheduled_end > $2
       LIMIT 1`,
      [bikeId, startDt.toISOString(), endDt.toISOString()]
    );
    if (overlap.rows.length > 0) {
      throw new HttpError(409, 'Bike is already booked during the selected time window');
    }

    let plan;
    if (pricingPlanId) {
      plan = await client.query(
        'SELECT pricing_plan_id, plan_type, price::float AS price FROM pricing_plans WHERE pricing_plan_id = $1 AND is_active',
        [pricingPlanId]
      );
      if (plan.rows.length === 0) throw new HttpError(404, 'Pricing plan not found or not active');
    } else {
      plan = await client.query(
        `SELECT pricing_plan_id, plan_type, price::float AS price FROM pricing_plans
         WHERE is_active AND plan_type = 'pay_per_ride'
         ORDER BY pricing_plan_id LIMIT 1`
      );
      if (plan.rows.length === 0) throw new HttpError(400, 'No active pay-per-ride pricing plan exists');
    }

    const hours = Math.max(1, (endDt - startDt) / (1000 * 60 * 60));
    const chosenPlan = plan.rows[0];
    const estimatedCost = chosenPlan.plan_type === 'pay_per_ride'
      ? Number((hours * bike.hourly_rate).toFixed(2))
      : chosenPlan.price;

    const rental = await client.query(
      `INSERT INTO rentals
         (rider_id, bike_id, pricing_plan_id, start_station_id, rental_status, scheduled_start, scheduled_end, total_cost)
       VALUES ($1, $2, $3, $4, 'requested', $5, $6, $7)
       RETURNING ${RENTAL_COLUMNS}`,
      [riderId, bikeId, chosenPlan.pricing_plan_id, bike.current_station_id, startDt.toISOString(), endDt.toISOString(), estimatedCost]
    );

    return rental.rows[0];
  });
}

// Start a previously requested booking
async function startBooking({ rentalId, riderId }) {
  return inTransaction(async (client) => {
    await client.query('SELECT pg_advisory_xact_lock($1)', [riderId]);

    const res = await client.query(
      `SELECT rental_id, rider_id, bike_id, rental_status FROM rentals WHERE rental_id = $1 FOR UPDATE`,
      [rentalId]
    );
    if (res.rows.length === 0) throw new HttpError(404, 'Rental not found');
    const r = res.rows[0];

    if (String(r.rider_id) !== String(riderId)) throw new HttpError(403, 'This booking belongs to another user');
    if (r.rental_status !== 'requested') throw new HttpError(409, `Booking cannot be started (status: ${r.rental_status})`);

    const active = await client.query(
      "SELECT 1 FROM rentals WHERE rider_id = $1 AND rental_status = 'active'",
      [riderId]
    );
    if (active.rows.length > 0) throw new HttpError(409, 'You already have an active rental');

    const bikeRes = await client.query('SELECT bike_status FROM bikes WHERE bike_id = $1 FOR UPDATE', [r.bike_id]);
    if (bikeRes.rows[0].bike_status !== 'available') {
      throw new HttpError(409, `Bike is currently ${bikeRes.rows[0].bike_status}`);
    }

    await client.query(
      `UPDATE bikes SET bike_status = 'rented', lock_state = 'UNLOCKED', current_station_id = NULL, updated_at = NOW()
       WHERE bike_id = $1`,
      [r.bike_id]
    );

    const updated = await client.query(
      `UPDATE rentals SET rental_status = 'active', start_time = NOW()
       WHERE rental_id = $1
       RETURNING ${RENTAL_COLUMNS}`,
      [rentalId]
    );

    await client.query(
      `INSERT INTO notifications (user_id, rental_id, notification_type, message)
       VALUES ($1, $2, 'rental_started', 'Your booked ride has started. Enjoy!')`,
      [riderId, rentalId]
    );

    return updated.rows[0];
  });
}

// Cancel a 'requested' booking
async function cancelRental({ rentalId, userId, isAdmin }) {
  return inTransaction(async (client) => {
    const res = await client.query(
      'SELECT rental_id, rider_id, rental_status FROM rentals WHERE rental_id = $1 FOR UPDATE',
      [rentalId]
    );
    if (res.rows.length === 0) throw new HttpError(404, 'Rental not found');
    const r = res.rows[0];

    if (String(r.rider_id) !== String(userId) && !isAdmin) {
      throw new HttpError(403, 'This rental belongs to another user');
    }
    if (r.rental_status !== 'requested') {
      throw new HttpError(409, `Only requested bookings can be cancelled (current status: ${r.rental_status})`);
    }

    const updated = await client.query(
      `UPDATE rentals SET rental_status = 'cancelled', cancelled_at = NOW()
       WHERE rental_id = $1
       RETURNING ${RENTAL_COLUMNS}`,
      [rentalId]
    );
    return updated.rows[0];
  });
}

// Unlock: bike update + rental creation succeed or fail together.
async function unlockBike({ bikeId, riderId, qrPayload, pricingPlanId }) {
  return inTransaction(async (client) => {
    await client.query('SELECT pg_advisory_xact_lock($1)', [riderId]);

    const bikeRes = await client.query(
      'SELECT bike_id, qr_code, bike_status, current_station_id FROM bikes WHERE bike_id = $1 FOR UPDATE',
      [bikeId]
    );
    if (bikeRes.rows.length === 0) throw new HttpError(404, 'Bike not found');
    const bike = bikeRes.rows[0];

    if (bike.qr_code !== qrPayload) throw new HttpError(400, 'Invalid QR code');
    if (bike.bike_status !== 'available') {
      throw new HttpError(409, `Bike is not available (status: ${bike.bike_status})`);
    }

    const active = await client.query(
      "SELECT 1 FROM rentals WHERE rider_id = $1 AND rental_status = 'active'",
      [riderId]
    );
    if (active.rows.length > 0) throw new HttpError(409, 'You already have an active rental');

    let plan;
    if (pricingPlanId) {
      plan = await client.query(
        'SELECT pricing_plan_id FROM pricing_plans WHERE pricing_plan_id = $1 AND is_active',
        [pricingPlanId]
      );
      if (plan.rows.length === 0) throw new HttpError(404, 'Pricing plan not found or not active');
    } else {
      plan = await client.query(
        `SELECT pricing_plan_id FROM pricing_plans
         WHERE is_active AND plan_type = 'pay_per_ride'
         ORDER BY pricing_plan_id LIMIT 1`
      );
      if (plan.rows.length === 0) throw new HttpError(400, 'No active pay-per-ride pricing plan exists');
    }

    await client.query(
      `UPDATE bikes
       SET bike_status = 'rented', lock_state = 'UNLOCKED', current_station_id = NULL, updated_at = NOW()
       WHERE bike_id = $1`,
      [bikeId]
    );

    const rental = await client.query(
      `INSERT INTO rentals (rider_id, bike_id, pricing_plan_id, start_station_id, rental_status, start_time)
       VALUES ($1, $2, $3, $4, 'active', NOW())
       RETURNING ${RENTAL_COLUMNS}`,
      [riderId, bikeId, plan.rows[0].pricing_plan_id, bike.current_station_id]
    );

    await client.query(
      `INSERT INTO notifications (user_id, rental_id, notification_type, message)
       VALUES ($1, $2, 'rental_started', 'Your rental has started. Enjoy the ride!')`,
      [riderId, rental.rows[0].rental_id]
    );
    return rental.rows[0];
  });
}

// End rental: closes the rental, locks the bike, returns it to a station, computes statistics.
async function endRental({ rentalId, userId, isAdmin, endStationId }) {
  return inTransaction(async (client) => {
    const rentalRes = await client.query(
      `SELECT r.rental_id, r.rider_id, r.bike_id, r.rental_status, r.start_station_id, r.start_time,
              r.total_cost::float AS existing_cost,
              EXTRACT(EPOCH FROM (NOW() - r.start_time))::float / 60 AS minutes,
              p.price::float AS price, p.plan_type,
              b.hourly_rate::float AS hourly_rate,
              ss.latitude AS start_lat, ss.longitude AS start_lng,
              b.lat AS bike_lat, b.lng AS bike_lng, b.location_updated_at
       FROM rentals r
       JOIN pricing_plans p ON p.pricing_plan_id = r.pricing_plan_id
       JOIN bikes b ON b.bike_id = r.bike_id
       LEFT JOIN docking_stations ss ON ss.station_id = r.start_station_id
       WHERE r.rental_id = $1
       FOR UPDATE OF r, b`,
      [rentalId]
    );
    if (rentalRes.rows.length === 0) throw new HttpError(404, 'Rental not found');
    const r = rentalRes.rows[0];

    if (String(r.rider_id) !== String(userId) && !isAdmin) {
      throw new HttpError(403, 'This rental belongs to another user');
    }
    if (r.rental_status !== 'active') {
      throw new HttpError(409, `Rental is not active (status: ${r.rental_status})`);
    }

    let endStation = null;
    if (endStationId) {
      const st = await client.query(
        'SELECT station_id, latitude, longitude, capacity FROM docking_stations WHERE station_id = $1 FOR UPDATE',
        [endStationId]
      );
      if (st.rows.length === 0) throw new HttpError(404, 'End station not found');
      endStation = st.rows[0];
      const docked = await client.query(
        'SELECT COUNT(*)::int AS n FROM bikes WHERE current_station_id = $1',
        [endStationId]
      );
      if (docked.rows[0].n >= endStation.capacity) throw new HttpError(409, 'Station is full');
    }

    let endPoint = null;
    if (endStation && endStation.latitude !== null) {
      endPoint = { lat: endStation.latitude, lng: endStation.longitude };
    } else if (r.bike_lat !== null && r.location_updated_at && r.location_updated_at > r.start_time) {
      endPoint = { lat: r.bike_lat, lng: r.bike_lng };
    }
    const startPoint = r.start_lat !== null ? { lat: r.start_lat, lng: r.start_lng } : null;

    const metrics = computeTripMetrics({ start: startPoint, end: endPoint, minutes: r.minutes });
    const finalStationId = endStationId || r.start_station_id || null;
    const finalCost = r.existing_cost ?? r.price;

    const updated = await client.query(
      `UPDATE rentals
       SET rental_status = 'completed', end_time = NOW(), end_station_id = $2, total_cost = $3,
           distance_km = $4, co2_saved_kg = $5, calories_burned = $6
       WHERE rental_id = $1
       RETURNING ${RENTAL_COLUMNS}`,
      [rentalId, finalStationId, finalCost, metrics.distance_km, metrics.co2_saved_kg, metrics.calories_burned]
    );

    await client.query(
      `UPDATE bikes
       SET bike_status = 'available', lock_state = 'LOCKED', current_station_id = $2, updated_at = NOW()
       WHERE bike_id = $1`,
      [r.bike_id, finalStationId]
    );

    await client.query(
      `INSERT INTO notifications (user_id, rental_id, notification_type, message)
       VALUES ($1, $2, 'rental_ended', $3)`,
      [r.rider_id, rentalId, `Ride finished. Distance ${metrics.distance_km} km.`]
    );

    return { ...updated.rows[0], distance_source: metrics.distance_source };
  });
}

// A rider's past (and current) rides, newest first
async function history(userId) {
  const { rows } = await pool.query(
    `SELECT r.rental_id, r.bike_id, b.qr_code, b.model_name, b.bike_type, b.image_url,
            b.hourly_rate::float AS hourly_rate,
            p.plan_name, p.plan_type,
            r.start_station_id, ss.station_name AS start_station,
            r.end_station_id,   es.station_name AS end_station,
            r.rental_status, r.requested_at, r.scheduled_start, r.scheduled_end,
            r.start_time, r.end_time, r.cancelled_at,
            r.total_cost::float AS total_cost, r.distance_km::float AS distance_km,
            r.co2_saved_kg::float AS co2_saved_kg, r.calories_burned::float AS calories_burned
     FROM rentals r
     JOIN bikes b ON b.bike_id = r.bike_id
     JOIN pricing_plans p ON p.pricing_plan_id = r.pricing_plan_id
     LEFT JOIN docking_stations ss ON ss.station_id = r.start_station_id
     LEFT JOIN docking_stations es ON es.station_id = r.end_station_id
     WHERE r.rider_id = $1
     ORDER BY r.requested_at DESC, r.rental_id DESC`,
    [userId]
  );
  return rows;
}

module.exports = { listPricingPlans, bookBike, startBooking, cancelRental, unlockBike, endRental, history };
