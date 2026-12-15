// Service: business rules + SQL. No req/res here.
const pool = require('../config/db');
const HttpError = require('../utils/httpError');

// password_hash is never selected, so it can never leak to the client
const PUBLIC_COLUMNS = 'user_id, full_name, email, phone, role, created_at';

async function getProfile(userId) {
  const { rows } = await pool.query(
    `SELECT ${PUBLIC_COLUMNS} FROM users WHERE user_id = $1`,
    [userId]
  );
  if (!rows[0]) throw new HttpError(404, 'User not found');
  return rows[0];
}

async function updateProfile(userId, { full_name, phone }) {
  if (full_name === undefined && phone === undefined) {
    throw new HttpError(400, 'Send full_name and/or phone');
  }
  if (full_name !== undefined &&
      (typeof full_name !== 'string' || !full_name.trim() || full_name.trim().length > 120)) {
    throw new HttpError(400, 'full_name must be 1-120 characters');
  }
  if (phone !== undefined &&
      (typeof phone !== 'string' || !/^\+?[0-9]{8,15}$/.test(phone.trim()))) {
    throw new HttpError(400, 'phone must be 8-15 digits, optionally starting with +');
  }

  // COALESCE keeps the old value when a field was not sent
  const { rows } = await pool.query(
    `UPDATE users
        SET full_name = COALESCE($2, full_name),
            updated_at = NOW(),
            phone     = COALESCE($3, phone)
      WHERE user_id = $1
      RETURNING ${PUBLIC_COLUMNS}`,
    [userId, full_name?.trim() ?? null, phone?.trim() ?? null]
  );
  if (!rows[0]) throw new HttpError(404, 'User not found');
  return rows[0];
}

async function getStats(userId) {
  // LEFT JOIN: a user with no rides still gets a row of zeros.
  // Only completed rides are counted.
  const { rows } = await pool.query(
    `SELECT COUNT(r.rental_id)::int                  AS total_rides,
            COALESCE(SUM(r.distance_km), 0)::float     AS total_distance_km,
            COALESCE(SUM(r.co2_saved_g), 0)::float     AS total_co2_saved_g,
            COALESCE(SUM(r.calories_burned), 0)::float AS total_calories_burned
       FROM users u
       LEFT JOIN rentals r ON r.rider_id = u.user_id AND r.rental_status = 'completed'
      WHERE u.user_id = $1
      GROUP BY u.user_id`,
    [userId]
  );
  if (!rows[0]) throw new HttpError(404, 'User not found');
  return rows[0];
}

module.exports = { getProfile, updateProfile, getStats };
