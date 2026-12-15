const pool = require('../config/db');

// Get all stations with the number of available bikes at each one
async function listWithOccupancy() {
  const { rows } = await pool.query(
    `SELECT s.station_id, s.station_name, s.location_description,
            s.latitude::float AS latitude, s.longitude::float AS longitude,
            s.station_status,
            COUNT(b.bike_id) FILTER (WHERE LOWER(b.bike_status) = 'available')::int AS available_bikes
     FROM docking_stations s
     LEFT JOIN bikes b ON b.current_station_id = s.station_id
     GROUP BY s.station_id
     ORDER BY s.station_id`
  );
  return rows;
}

// Add a new station
async function create({ station_name, location_description, latitude, longitude }) {
  const { rows } = await pool.query(
    `INSERT INTO docking_stations (station_name, location_description, latitude, longitude)
     VALUES ($1, $2, $3, $4)
     RETURNING *`,
    [station_name, location_description, latitude, longitude]
  );
  return rows[0];
}

module.exports = { listWithOccupancy, create };