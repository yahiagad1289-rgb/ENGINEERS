
const pool = require("../config/db");
const QRCode = require("qrcode");

// GET: Retrieve bikes, with optional filters
async function getBikes(filters = {}) {
  let query = "SELECT * FROM bikes";
  const conditions = [];
  const values = [];

  if (filters.status) {
    values.push(filters.status);
    conditions.push(`bike_status = $${values.length}`);
  }

  if (filters.stationId) {
    values.push(filters.stationId);
    conditions.push(`current_station_id = $${values.length}`);
  }

  if (conditions.length > 0) {
    query += " WHERE " + conditions.join(" AND ");
  }

  query += " ORDER BY bike_id";

  const result = await pool.query(query, values);
  return result.rows;
}

// POST: Create a bike and generate its QR code
async function createBike(bikeData) {
  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    const { status, stationId } = bikeData;

    if (!status) {
      throw new Error("Bike status is required");
    }

    const bikeResult = await client.query(
      `INSERT INTO bikes (bike_status, current_station_id)
       VALUES ($1, $2)
       RETURNING *`,
      [status, stationId || null]
    );

    const bike = bikeResult.rows[0];

    const qrData = `BIKE-${bike.bike_id}`;
    const qrImage = await QRCode.toDataURL(qrData);

    await client.query(
      `INSERT INTO qr_codes (bike_id, qr_data)
       VALUES ($1, $2)`,
      [bike.bike_id, qrData]
    );

    await client.query("COMMIT");

    return {
      bike,
      qrData,
      qrImage
    };
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}

// PATCH: Update a bike's status
async function updateBikeStatus(id, status) {
  if (!status) {
    throw new Error("New bike status is required");
  }

  const result = await pool.query(
    `UPDATE bikes
     SET bike_status = $1
     WHERE bike_id = $2
     RETURNING *`,
    [status, id]
  );

  if (result.rows.length === 0) {
    const error = new Error("Bike not found");
    error.status = 404;
    throw error;
  }

  return result.rows[0];
}

module.exports = {
  getBikes,
  createBike,
  updateBikeStatus
};
