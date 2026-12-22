const pool = require('../config/db');
const { HttpError } = require('../utils/httpError');

const LOCATION_COLUMNS = 'bike_id, lat::float AS lat, lng::float AS lng, location_updated_at';

async function updateLocation(bikeId, lat, lng) {
  const { rows } = await pool.query(
    `UPDATE bikes SET lat = $2, lng = $3, location_updated_at = NOW()
     WHERE bike_id = $1
     RETURNING ${LOCATION_COLUMNS}`,
    [bikeId, lat, lng]
  );
  if (rows.length === 0) throw new HttpError(404, 'Bike not found');
  return rows[0];
}

async function getLocation(bikeId) {
  const { rows } = await pool.query(
    `SELECT ${LOCATION_COLUMNS}, bike_status FROM bikes WHERE bike_id = $1`,
    [bikeId]
  );
  if (rows.length === 0) throw new HttpError(404, 'Bike not found');
  return rows[0];
}

module.exports = { updateLocation, getLocation };
