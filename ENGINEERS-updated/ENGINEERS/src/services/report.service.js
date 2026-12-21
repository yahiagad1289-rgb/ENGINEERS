const pool = require('../config/db');
const { HttpError } = require('../utils/httpError');

async function create({ riderId, bikeId, description }) {
  const bike = await pool.query('SELECT 1 FROM bikes WHERE bike_id = $1', [bikeId]);
  if (bike.rows.length === 0) throw new HttpError(404, 'Bike not found');

  const { rows } = await pool.query(
    `INSERT INTO damage_reports (bike_id, rider_id, description, report_status)
     VALUES ($1, $2, $3, 'open')
     RETURNING report_id, bike_id, rider_id, description, report_status, reported_at`,
    [bikeId, riderId, description]
  );
  return rows[0];
}

async function listAll({ status }) {
  const { rows } = await pool.query(
    `SELECT r.report_id, r.bike_id, b.qr_code, r.rider_id, u.full_name AS rider_name,
            r.description, r.report_status, r.reported_at, r.reviewed_by_admin_id, r.reviewed_at
     FROM damage_reports r
     JOIN bikes b ON b.bike_id = r.bike_id
     JOIN users u ON u.user_id = r.rider_id
     WHERE ($1::text IS NULL OR r.report_status = $1)
     ORDER BY r.reported_at DESC`,
    [status]
  );
  return rows;
}

async function fleetStats() {
  const [bikes, rentals, users, stations, reports] = await Promise.all([
    pool.query(
      `SELECT COUNT(*)::int AS total,
              COUNT(*) FILTER (WHERE bike_status = 'available')::int   AS available,
              COUNT(*) FILTER (WHERE bike_status = 'rented')::int      AS rented,
              COUNT(*) FILTER (WHERE bike_status = 'maintenance')::int AS maintenance,
              COUNT(*) FILTER (WHERE bike_status = 'damaged')::int     AS damaged
       FROM bikes`
    ),
    pool.query(
      `SELECT COUNT(*)::int AS total,
              COUNT(*) FILTER (WHERE rental_status = 'active')::int    AS active,
              COUNT(*) FILTER (WHERE rental_status = 'completed')::int AS completed,
              COUNT(*) FILTER (WHERE rental_status = 'cancelled')::int AS cancelled,
              COALESCE(SUM(total_cost)       FILTER (WHERE rental_status = 'completed'), 0)::float AS revenue,
              COALESCE(SUM(distance_km)      FILTER (WHERE rental_status = 'completed'), 0)::float AS total_distance_km,
              COALESCE(SUM(co2_saved_kg)     FILTER (WHERE rental_status = 'completed'), 0)::float AS total_co2_saved_kg,
              COALESCE(SUM(calories_burned)  FILTER (WHERE rental_status = 'completed'), 0)::float AS total_calories_burned,
              COALESCE(AVG(EXTRACT(EPOCH FROM (end_time - start_time)) / 60)
                       FILTER (WHERE rental_status = 'completed'), 0)::float AS avg_duration_minutes
       FROM rentals`
    ),
    pool.query(
      `SELECT COUNT(*) FILTER (WHERE role = 'rider')::int AS riders,
              COUNT(*) FILTER (WHERE role = 'admin')::int AS admins
       FROM users`
    ),
    pool.query('SELECT COUNT(*)::int AS total FROM docking_stations'),
    pool.query(
      `SELECT COUNT(*) FILTER (WHERE report_status = 'open')::int      AS open,
              COUNT(*) FILTER (WHERE report_status = 'in_review')::int AS in_review,
              COUNT(*) FILTER (WHERE report_status = 'resolved')::int  AS resolved
       FROM damage_reports`
    ),
  ]);

  return {
    bikes: bikes.rows[0],
    rentals: rentals.rows[0],
    users: users.rows[0],
    stations: stations.rows[0],
    damage_reports: reports.rows[0],
  };
}

module.exports = { create, listAll, fleetStats };
