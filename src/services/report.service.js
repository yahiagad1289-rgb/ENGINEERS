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

async function listByRider(riderId) {
  const { rows } = await pool.query(
    `SELECT r.report_id, r.bike_id, b.qr_code, b.model_name,
            r.description, r.report_status, r.reported_at, r.reviewed_at
     FROM damage_reports r
     JOIN bikes b ON b.bike_id = r.bike_id
     WHERE r.rider_id = $1
     ORDER BY r.reported_at DESC`,
    [riderId]
  );
  return rows;
}

async function listAll({ status }) {
  const { rows } = await pool.query(
    `SELECT r.report_id, r.bike_id, b.qr_code, b.model_name, r.rider_id, u.full_name AS rider_name, u.email AS rider_email,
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

async function updateStatus({ reportId, status, adminId }) {
  const { rows } = await pool.query(
    `UPDATE damage_reports
     SET report_status = $2, reviewed_by_admin_id = $3, reviewed_at = NOW()
     WHERE report_id = $1
     RETURNING report_id, bike_id, rider_id, description, report_status, reported_at, reviewed_by_admin_id, reviewed_at`,
    [reportId, status, adminId]
  );
  if (rows.length === 0) throw new HttpError(404, 'Damage report not found');
  return rows[0];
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
              COUNT(*) FILTER (WHERE rental_status = 'requested')::int AS requested,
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

async function listUsers() {
  const { rows } = await pool.query(
    `SELECT u.user_id AS id, u.full_name, u.email, u.phone, u.role, u.created_at,
            COUNT(r.rental_id)::int AS total_rentals,
            COALESCE(SUM(r.total_cost) FILTER (WHERE r.rental_status = 'completed'), 0)::float AS total_spent
     FROM users u
     LEFT JOIN rentals r ON r.rider_id = u.user_id
     GROUP BY u.user_id
     ORDER BY u.created_at DESC`
  );
  return rows;
}

async function listAllRentals() {
  const { rows } = await pool.query(
    `SELECT r.rental_id, r.rider_id, u.full_name AS rider_name, u.email AS rider_email,
            r.bike_id, b.qr_code, b.model_name,
            p.plan_name,
            r.start_station_id, ss.station_name AS start_station,
            r.end_station_id,   es.station_name AS end_station,
            r.rental_status, r.requested_at, r.scheduled_start, r.scheduled_end,
            r.start_time, r.end_time, r.cancelled_at,
            r.total_cost::float AS total_cost, r.distance_km::float AS distance_km
     FROM rentals r
     JOIN users u ON u.user_id = r.rider_id
     JOIN bikes b ON b.bike_id = r.bike_id
     JOIN pricing_plans p ON p.pricing_plan_id = r.pricing_plan_id
     LEFT JOIN docking_stations ss ON ss.station_id = r.start_station_id
     LEFT JOIN docking_stations es ON es.station_id = r.end_station_id
     ORDER BY r.requested_at DESC, r.rental_id DESC`
  );
  return rows;
}

module.exports = { create, listByRider, listAll, updateStatus, fleetStats, listUsers, listAllRentals };
