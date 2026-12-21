const pool = require('../config/db');

// Get all stations with the number of available bikes at each one
async function listWithOccupancy() {
  const { rows } = await pool.query(
    `SELECT s.station_id, s.station_name, s.location_description, s.capacity,
            s.latitude::float AS latitude, s.longitude::float AS longitude,
            s.station_status,
            COUNT(b.bike_id)::int AS bikes_docked,
            COUNT(b.bike_id) FILTER (WHERE b.bike_status = 'available')::int AS available_bikes
     FROM docking_stations s
     LEFT JOIN bikes b ON b.current_station_id = s.station_id
     GROUP BY s.station_id
     ORDER BY s.station_id`
  );
  return rows;
}

// Add a new station
async function create({ station_name, location_description, latitude, longitude, capacity }) {
  const { rows } = await pool.query(
    `INSERT INTO docking_stations (station_name, location_description, latitude, longitude, capacity)
     VALUES ($1, $2, $3, $4, COALESCE($5, 10))
     RETURNING station_id, station_name, location_description, capacity,
               latitude::float AS latitude, longitude::float AS longitude,
               station_status, created_at`,
    [station_name, location_description, latitude, longitude, capacity ?? null]
  );
  return rows[0];
}

module.exports = { listWithOccupancy, create };