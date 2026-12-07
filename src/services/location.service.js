const pool = require("../config/db");

async function updateLocation(id, lat, lng) {
  return await pool.query(
    `UPDATE bikes
     SET lat = $1, lng = $2,
         location_updated_at = NOW()
     WHERE bike_id = $3
     RETURNING *`,
    [lat, lng, id]
  );
}

async function getLocation(id) {
  return await pool.query(
    `SELECT bike_id, lat, lng, location_updated_at
     FROM bikes
     WHERE bike_id = $1`,
    [id]
  );
}

module.exports = {
  updateLocation,
  getLocation
};