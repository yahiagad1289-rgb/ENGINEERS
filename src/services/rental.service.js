
const pool = require("../config/db");


function createError(message, statusCode) {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
}


async function unlockBike(bikeId, qrCode, riderId, pricingPlanId) {
  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    
    const bikeResult = await client.query(
      `SELECT bike_id, qr_code, bike_status, current_station_id
       FROM bikes
       WHERE bike_id = $1
       FOR UPDATE`,
      [bikeId]
    );

    if (bikeResult.rows.length === 0) {
      throw createError("Bike not found", 404);
    }

    const bike = bikeResult.rows[0];
    if (!bike.current_station_id) {
  throw createError("Bike is not assigned to a station", 409);
}

    
    if (bike.qr_code !== qrCode) {
      throw createError("Invalid QR code", 400);
    }

    
    if (bike.bike_status !== "available") {
      throw createError("Bike is not available", 409);
    }

    
    const activeRental = await client.query(
      `SELECT rental_id
       FROM rentals
       WHERE rider_id = $1
       AND rental_status = 'active'
       LIMIT 1`,
      [riderId]
    );

    if (activeRental.rows.length > 0) {
      throw createError("You already have an active rental", 409);
    }

    
    const planResult = await client.query(
      `SELECT pricing_plan_id
       FROM pricing_plans
       WHERE pricing_plan_id = $1
       AND is_active = TRUE`,
      [pricingPlanId]
    );

    if (planResult.rows.length === 0) {
      throw createError("Invalid or inactive pricing plan", 400);
    }

    
    const rentalResult = await client.query(
      `INSERT INTO rentals
       (rider_id, bike_id, pricing_plan_id, start_station_id,
        rental_status, start_time)
       VALUES ($1, $2, $3, $4, 'active', NOW())
       RETURNING *`,
      [riderId, bikeId, pricingPlanId, bike.current_station_id]
    );

    
   await client.query(
  `UPDATE bikes
   SET bike_status = 'rented',
       lock_state = 'UNLOCKED',
       current_station_id = NULL,
       updated_at = NOW()
   WHERE bike_id = $1`,
  [bikeId]
);

    await client.query("COMMIT");

    return rentalResult.rows[0];

  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}



async function endRental(rentalId, riderId, endStationId) {
  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    const rentalResult = await client.query(
      `SELECT rental_id, bike_id, rental_status, start_station_id
       FROM rentals
       WHERE rental_id = $1 AND rider_id = $2
       FOR UPDATE`,
      [rentalId, riderId]
    );

    if (rentalResult.rows.length === 0) {
      throw createError("Rental not found", 404);
    }

    const rental = rentalResult.rows[0];

    if (rental.rental_status !== "active") {
      throw createError("This rental is not active", 409);
    }

    if (!endStationId) {
      throw createError("Return station ID is required", 400);
    }

    const stationResult = await client.query(
      `SELECT station_id,
              latitude::float8 AS latitude,
              longitude::float8 AS longitude
       FROM docking_stations
       WHERE station_id IN ($1, $2)`,
      [rental.start_station_id, endStationId]
    );

    const startStation = stationResult.rows.find(
      s => String(s.station_id) === String(rental.start_station_id)
    );

    const endStation = stationResult.rows.find(
      s => String(s.station_id) === String(endStationId)
    );

    if (!startStation || !endStation) {
      throw createError("Start or return station not found", 404);
    }

   
   const updatedRental = await client.query(
  `UPDATE rentals r
   SET rental_status = 'completed',
       end_time = NOW(),
       end_station_id = $2,
       distance_km = (
         SELECT 6371 * 2 * ASIN(SQRT(
           POWER(SIN(RADIANS(s2.latitude::double precision - s1.latitude::double precision) / 2), 2) +
           COS(RADIANS(s1.latitude::double precision)) *
           COS(RADIANS(s2.latitude::double precision)) *
           POWER(SIN(RADIANS(s2.longitude::double precision - s1.longitude::double precision) / 2), 2)
         ))
         FROM docking_stations s1, docking_stations s2
         WHERE s1.station_id = r.start_station_id
           AND s2.station_id = $2
       ),
       co2_saved_g = (
         SELECT 6371 * 2 * ASIN(SQRT(
           POWER(SIN(RADIANS(s2.latitude::double precision - s1.latitude::double precision) / 2), 2) +
           COS(RADIANS(s1.latitude::double precision)) *
           COS(RADIANS(s2.latitude::double precision)) *
           POWER(SIN(RADIANS(s2.longitude::double precision - s1.longitude::double precision) / 2), 2)
         )) * 120
         FROM docking_stations s1, docking_stations s2
         WHERE s1.station_id = r.start_station_id
           AND s2.station_id = $2
       ),
       calories_burned = (
         SELECT 6371 * 2 * ASIN(SQRT(
           POWER(SIN(RADIANS(s2.latitude::double precision - s1.latitude::double precision) / 2), 2) +
           COS(RADIANS(s1.latitude::double precision)) *
           COS(RADIANS(s2.latitude::double precision)) *
           POWER(SIN(RADIANS(s2.longitude::double precision - s1.longitude::double precision) / 2), 2)
         )) * 30
         FROM docking_stations s1, docking_stations s2
         WHERE s1.station_id = r.start_station_id
           AND s2.station_id = $2
       )
   WHERE r.rental_id = $1
   RETURNING r.*`,
  [rentalId, endStationId]
);
console.log("UPDATED RENTAL:", updatedRental.rows[0]);
    await client.query(
      `UPDATE bikes
       SET bike_status = 'available',
           lock_state = 'LOCKED',
           current_station_id = $2,
           updated_at = NOW()
       WHERE bike_id = $1`,
      [rental.bike_id, endStationId]
    );

    await client.query("COMMIT");

    return updatedRental.rows[0];

  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}

async function getLockStatus(bikeId) {
  const result = await pool.query(
    `SELECT bike_id, lock_state FROM bikes WHERE bike_id = $1`,
    [bikeId]
  );

  if (result.rows.length === 0) {
    throw createError("Bike not found", 404);
  }

  return {
    bike_id: result.rows[0].bike_id,
    lock_status: result.rows[0].lock_state
  };
}

module.exports = { unlockBike, endRental, getLockStatus };
