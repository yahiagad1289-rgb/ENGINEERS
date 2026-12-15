const pool = require('../config/db');

async function bikeExists(bikeId) {
  const r = await pool.query('SELECT bike_id FROM bikes WHERE bike_id = $1', [bikeId]);
  return r.rowCount > 0;
}

async function createReport(userId, bikeId, description) {
  const r = await pool.query(
    `INSERT INTO reports (user_id, bike_id, description, status)
     VALUES ($1, $2, $3, 'OPEN')
     RETURNING report_id, user_id, bike_id, description, status, created_at`,
    [userId, bikeId, description]
  );
  return r.rows[0];
}

async function getAllReports() {
  const r = await pool.query(
    `SELECT r.report_id, r.user_id, u.full_name, r.bike_id, r.description,
            r.status, r.created_at
     FROM reports r
     JOIN users u ON u.user_id = r.user_id
     ORDER BY r.created_at DESC`
  );
  return r.rows;
}

async function getAdminStats() {
  const bikes = await pool.query(
    `SELECT COUNT(*)::int AS total_bikes,
            COUNT(*) FILTER (WHERE status = 'AVAILABLE')::int   AS available_bikes,
            COUNT(*) FILTER (WHERE status = 'RENTED')::int      AS rented_bikes,
            COUNT(*) FILTER (WHERE status = 'MAINTENANCE')::int AS maintenance_bikes
     FROM bikes`
  );

  const rentals = await pool.query(
    `SELECT COUNT(*)::int AS total_rentals,
            COUNT(*) FILTER (WHERE end_time IS NULL)::int AS active_rentals
     FROM rentals`
  );

  const reports = await pool.query(
    `SELECT COUNT(*)::int AS total_reports,
            COUNT(*) FILTER (WHERE status = 'OPEN')::int AS open_reports
     FROM reports`
  );

  return { ...bikes.rows[0], ...rentals.rows[0], ...reports.rows[0] };
}

module.exports = { bikeExists, createReport, getAllReports, getAdminStats };