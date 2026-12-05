const pool = require('../config/db');

async function listWithOccupancy() {
  const { rows } = await pool.query(
    `SELECT s.station_id, s.station_name, s.address,
            s.latitude::float AS latitude, s.longitude::float AS longitude,
            s.total_docks, s.status,
            COUNT(b.bike_id) FILTER (WHERE b.status = 'available')::int AS available_bikes
     FROM docking_stations s
     LEFT JOIN bikes b ON b.current_station_id = s.station_id
     GROUP BY s.station_id
     ORDER BY s.station_id`
  );
  return rows;
}


async function create({ station_name, address, latitude, longitude, total_docks }) {
  const { rows } = await pool.query(
    `INSERT INTO docking_stations (station_name, address, latitude, longitude, total_docks)
     VALUES ($1, $2, $3, $4, $5)
     RETURNING *`,
    [station_name, address, latitude, longitude, total_docks]
  );
  return rows[0];
}

module.exports = { listWithOccupancy, create };