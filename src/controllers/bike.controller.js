const pool = require("../config/db");

async function list(req, res) {
  try {
    const { rows } = await pool.query(`
      SELECT
        b.bike_id,
        b.qr_code,
        b.bike_status,
        b.lock_state,
        b.current_station_id,
        s.station_name
      FROM bikes b
      LEFT JOIN docking_stations s
        ON b.current_station_id = s.station_id
      ORDER BY b.bike_id
    `);

    res.json(rows);
  } catch (error) {
    console.error("Error fetching bikes:", error);
    res.status(500).json({
      message: "Failed to fetch bikes"
    });
  }
}

module.exports = { list };