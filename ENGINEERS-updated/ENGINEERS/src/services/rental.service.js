const pool = require('../config/db');
const { HttpError } = require('../utils/httpError');
const { computeTripMetrics } = require('../utils/sustainability');

const RENTAL_COLUMNS = `rental_id, rider_id, bike_id, pricing_plan_id, start_station_id, end_station_id,
                        rental_status, start_time, end_time,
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

// Unlock: bike update + rental creation succeed or fail together.
async function unlockBike({ bikeId, riderId, qrPayload, pricingPlanId }) {
  return inTransaction(async (client) => {
    // Serialise concurrent unlocks by the same rider
    await client.query('SELECT pg_advisory_xact_lock($1)', [riderId]);

    // 1. bike exists (row is locked until the transaction ends)
    const bikeRes = await client.query(
      'SELECT bike_id, qr_code, bike_status, current_station_id FROM bikes WHERE bike_id = $1 FOR UPDATE',
      [bikeId]
    );
    if (bikeRes.rows.length === 0) throw new HttpError(404, 'Bike not found');
    const bike = bikeRes.rows[0];

    // 2. QR code is valid for this bike
    if (bike.qr_code !== qrPayload) throw new HttpError(400, 'Invalid QR code');

    // 3. bike is available
    if (bike.bike_status !== 'available') {
      throw new HttpError(409, `Bike is not available (status: ${bike.bike_status})`);
    }

    // 4. rider has no other active rental
    const active = await client.query(
      "SELECT 1 FROM rentals WHERE rider_id = $1 AND rental_status = 'active'",
      [riderId]
    );
    if (active.rows.length > 0) throw new HttpError(409, 'You already have an active rental');

    // pricing plan (rentals.pricing_plan_id is NOT NULL in the schema)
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

    // 5-8. bike -> RENTED / UNLOCKED, leaves its station
    await client.query(
      `UPDATE bikes
       SET bike_status = 'rented', lock_state = 'UNLOCKED', current_station_id = NULL, updated_at = NOW()
       WHERE bike_id = $1`,
      [bikeId]
    );

    // 9. new rental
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
              EXTRACT(EPOCH FROM (NOW() - r.start_time))::float / 60 AS minutes,
              p.price::float AS price,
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

    // Where does the bike end up?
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

    // End point: the end station if given, otherwise a GPS fix that was sent during this ride
    let endPoint = null;
    if (endStation && endStation.latitude !== null) {
      endPoint = { lat: endStation.latitude, lng: endStation.longitude };
    } else if (r.bike_lat !== null && r.location_updated_at && r.location_updated_at > r.start_time) {
      endPoint = { lat: r.bike_lat, lng: r.bike_lng };
    }
    const startPoint = r.start_lat !== null ? { lat: r.start_lat, lng: r.start_lng } : null;

    const metrics = computeTripMetrics({ start: startPoint, end: endPoint, minutes: r.minutes });
    const finalStationId = endStationId || r.start_station_id || null;

    const updated = await client.query(
      `UPDATE rentals
       SET rental_status = 'completed', end_time = NOW(), end_station_id = $2, total_cost = $3,
           distance_km = $4, co2_saved_kg = $5, calories_burned = $6
       WHERE rental_id = $1
       RETURNING ${RENTAL_COLUMNS}`,
      [rentalId, finalStationId, r.price, metrics.distance_km, metrics.co2_saved_kg, metrics.calories_burned]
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
    `SELECT r.rental_id, r.bike_id, b.qr_code,
            r.start_station_id, ss.station_name AS start_station,
            r.end_station_id,   es.station_name AS end_station,
            r.rental_status, r.start_time, r.end_time,
            r.total_cost::float AS total_cost, r.distance_km::float AS distance_km,
            r.co2_saved_kg::float AS co2_saved_kg, r.calories_burned::float AS calories_burned
     FROM rentals r
     JOIN bikes b ON b.bike_id = r.bike_id
     LEFT JOIN docking_stations ss ON ss.station_id = r.start_station_id
     LEFT JOIN docking_stations es ON es.station_id = r.end_station_id
     WHERE r.rider_id = $1
     ORDER BY r.requested_at DESC, r.rental_id DESC`,
    [userId]
  );
  return rows;
}

module.exports = { unlockBike, endRental, history };
