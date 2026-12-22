const pool = require('../config/db');
const { HttpError } = require('../utils/httpError');

const PROFILE_COLUMNS = 'user_id AS id, full_name, email, phone, role, created_at, updated_at';

async function getProfile(userId) {
  const { rows } = await pool.query(
    `SELECT ${PROFILE_COLUMNS} FROM users WHERE user_id = $1`,
    [userId]
  );
  if (rows.length === 0) throw new HttpError(404, 'User not found');
  return rows[0];
}

// Only the fields that were sent are updated. Column names are fixed literals,
// every value goes through a $n placeholder.
async function updateProfile(userId, { full_name, phone }) {
  const sets = [];
  const values = [];
  if (full_name !== undefined) {
    values.push(full_name);
    sets.push(`full_name = $${values.length}`);
  }
  if (phone !== undefined) {
    values.push(phone);
    sets.push(`phone = $${values.length}`);
  }
  values.push(userId);

  const { rows } = await pool.query(
    `UPDATE users SET ${sets.join(', ')}, updated_at = NOW()
     WHERE user_id = $${values.length}
     RETURNING ${PROFILE_COLUMNS}`,
    values
  );
  if (rows.length === 0) throw new HttpError(404, 'User not found');
  return rows[0];
}

async function getStats(userId) {
  const { rows } = await pool.query(
    `SELECT COUNT(*)::int                              AS total_rentals,
            COALESCE(SUM(distance_km), 0)::float       AS total_distance_km,
            COALESCE(SUM(co2_saved_kg), 0)::float      AS total_co2_saved_kg,
            COALESCE(SUM(calories_burned), 0)::float   AS total_calories_burned
     FROM rentals
     WHERE rider_id = $1 AND rental_status = 'completed'`,
    [userId]
  );
  return rows[0];
}

module.exports = { getProfile, updateProfile, getStats };
