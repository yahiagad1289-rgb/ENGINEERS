const pool = require('../config/db');
const { HttpError } = require('../utils/httpError');

// Get all stations with the number of available bikes at each one
async function listWithOccupancy() {
  const { rows } = await pool.query(
    `SELECT s.station_id, s.station_name, s.location_description, s.capacity,
            s.latitude::float AS latitude, s.longitude::float AS longitude,
            s.station_status, s.created_at,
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
async function create({ station_name, location_description, latitude, longitude, capacity, station_status }) {
  const { rows } = await pool.query(
    `INSERT INTO docking_stations (station_name, location_description, latitude, longitude, capacity, station_status)
     VALUES ($1, $2, $3, $4, COALESCE($5, 10), COALESCE($6, 'active'))
     RETURNING station_id, station_name, location_description, capacity,
               latitude::float AS latitude, longitude::float AS longitude,
               station_status, created_at`,
    [station_name, location_description, latitude ?? null, longitude ?? null, capacity ?? null, station_status ?? null]
  );
  return rows[0];
}

async function update(stationId, { station_name, location_description, latitude, longitude, capacity, station_status }) {
  const sets = [];
  const values = [];
  const addSet = (col, val) => {
    values.push(val);
    sets.push(`${col} = $${values.length}`);
  };

  if (station_name !== undefined) addSet('station_name', station_name);
  if (location_description !== undefined) addSet('location_description', location_description);
  if (latitude !== undefined) addSet('latitude', latitude);
  if (longitude !== undefined) addSet('longitude', longitude);
  if (capacity !== undefined) addSet('capacity', capacity);
  if (station_status !== undefined) addSet('station_status', station_status);

  if (sets.length === 0) throw new HttpError(400, 'No fields provided to update');

  values.push(stationId);
  const { rows } = await pool.query(
    `UPDATE docking_stations SET ${sets.join(', ')}
     WHERE station_id = $${values.length}
     RETURNING station_id, station_name, location_description, capacity,
               latitude::float AS latitude, longitude::float AS longitude,
               station_status, created_at`,
    values
  );
  if (rows.length === 0) throw new HttpError(404, 'Station not found');
  return rows[0];
}

async function remove(stationId) {
  const exists = await pool.query('SELECT 1 FROM docking_stations WHERE station_id = $1', [stationId]);
  if (exists.rows.length === 0) throw new HttpError(404, 'Station not found');

  const bikes = await pool.query('SELECT 1 FROM bikes WHERE current_station_id = $1 LIMIT 1', [stationId]);
  if (bikes.rows.length > 0) {
    throw new HttpError(409, 'Station still has bikes docked; move them before deleting');
  }

  const rentals = await pool.query(
    'SELECT 1 FROM rentals WHERE start_station_id = $1 OR end_station_id = $1 LIMIT 1',
    [stationId]
  );
  if (rentals.rows.length > 0) {
    throw new HttpError(409, 'Station is referenced by rental history; set its status to inactive instead');
  }

  await pool.query('DELETE FROM docking_stations WHERE station_id = $1', [stationId]);
  return { deleted: true, station_id: stationId };
}

module.exports = { listWithOccupancy, create, update, remove };
