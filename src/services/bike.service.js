const crypto = require('crypto');
const QRCode = require('qrcode');
const pool = require('../config/db');
const { HttpError } = require('../utils/httpError');

const BIKE_COLUMNS = `b.bike_id, b.qr_code, b.bike_status, b.lock_state,
                      b.current_station_id, s.station_name, s.location_description AS station_location,
                      b.model_name, b.bike_type, b.hourly_rate::float AS hourly_rate,
                      b.image_url, b.description,
                      b.lat::float AS lat, b.lng::float AS lng, b.location_updated_at,
                      b.added_at, b.updated_at`;

// Optional filters: status, stationId, bikeType, maxPrice, search
async function list({ status, stationId, bikeType, maxPrice, search }) {
  const { rows } = await pool.query(
    `SELECT ${BIKE_COLUMNS}
     FROM bikes b
     LEFT JOIN docking_stations s ON s.station_id = b.current_station_id
     WHERE ($1::text IS NULL OR b.bike_status = $1)
       AND ($2::bigint IS NULL OR b.current_station_id = $2)
       AND ($3::text IS NULL OR b.bike_type = $3)
       AND ($4::numeric IS NULL OR b.hourly_rate <= $4)
       AND (
         $5::text IS NULL
         OR b.model_name ILIKE '%' || $5 || '%'
         OR b.qr_code ILIKE '%' || $5 || '%'
         OR COALESCE(b.description, '') ILIKE '%' || $5 || '%'
         OR COALESCE(s.station_name, '') ILIKE '%' || $5 || '%'
       )
     ORDER BY b.bike_id`,
    [status, stationId, bikeType, maxPrice, search]
  );
  return rows;
}

async function getById(bikeId) {
  const { rows } = await pool.query(
    `SELECT ${BIKE_COLUMNS}, q.image_data_url AS qr_image
     FROM bikes b
     LEFT JOIN docking_stations s ON s.station_id = b.current_station_id
     LEFT JOIN qr_codes q ON q.bike_id = b.bike_id
     WHERE b.bike_id = $1`,
    [bikeId]
  );
  if (rows.length === 0) throw new HttpError(404, 'Bike not found');
  const bike = rows[0];
  if (!bike.qr_image && bike.qr_code) {
    bike.qr_image = await QRCode.toDataURL(bike.qr_code, { width: 300, margin: 2 });
  }
  return bike;
}

// Creates the bike, generates its QR code and stores it - all or nothing.
async function create({ stationId, model_name, bike_type, hourly_rate, image_url, description }) {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    if (stationId) {
      const station = await client.query(
        'SELECT 1 FROM docking_stations WHERE station_id = $1',
        [stationId]
      );
      if (station.rows.length === 0) throw new HttpError(404, 'Station not found');
    }

    const payload = `QR-BIKE-${crypto.randomBytes(4).toString('hex').toUpperCase()}`;
    const inserted = await client.query(
      `INSERT INTO bikes (qr_code, bike_status, current_station_id, model_name, bike_type, hourly_rate, image_url, description)
       VALUES ($1, 'available', $2, COALESCE($3, 'City Cruiser'), COALESCE($4, 'city'), COALESCE($5, 25.00), $6, $7)
       RETURNING bike_id`,
      [
        payload,
        stationId || null,
        model_name || null,
        bike_type || null,
        hourly_rate ?? null,
        image_url || null,
        description || null,
      ]
    );
    const bikeId = inserted.rows[0].bike_id;

    const qrImage = await QRCode.toDataURL(payload, { width: 300, margin: 2 });
    await client.query(
      'INSERT INTO qr_codes (bike_id, payload, image_data_url) VALUES ($1, $2, $3)',
      [bikeId, payload, qrImage]
    );

    const bike = await client.query(
      `SELECT ${BIKE_COLUMNS}
       FROM bikes b LEFT JOIN docking_stations s ON s.station_id = b.current_station_id
       WHERE b.bike_id = $1`,
      [bikeId]
    );

    await client.query('COMMIT');
    return { bike: bike.rows[0], qr_payload: payload, qr_image: qrImage };
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}

async function update(bikeId, { model_name, bike_type, hourly_rate, image_url, description, current_station_id, bike_status }) {
  const existing = await pool.query('SELECT bike_status FROM bikes WHERE bike_id = $1', [bikeId]);
  if (existing.rows.length === 0) throw new HttpError(404, 'Bike not found');

  if (bike_status && existing.rows[0].bike_status === 'rented' && bike_status !== 'rented') {
    throw new HttpError(409, 'Bike is currently rented; end the rental first');
  }

  if (current_station_id !== undefined && current_station_id !== null) {
    const station = await pool.query('SELECT 1 FROM docking_stations WHERE station_id = $1', [current_station_id]);
    if (station.rows.length === 0) throw new HttpError(404, 'Station not found');
  }

  const sets = [];
  const values = [];
  const addSet = (col, val) => {
    values.push(val);
    sets.push(`${col} = $${values.length}`);
  };

  if (model_name !== undefined) addSet('model_name', model_name);
  if (bike_type !== undefined) addSet('bike_type', bike_type);
  if (hourly_rate !== undefined) addSet('hourly_rate', hourly_rate);
  if (image_url !== undefined) addSet('image_url', image_url);
  if (description !== undefined) addSet('description', description);
  if (current_station_id !== undefined) addSet('current_station_id', current_station_id);
  if (bike_status !== undefined) {
    addSet('bike_status', bike_status);
    if (bike_status !== 'rented') addSet('lock_state', 'LOCKED');
  }

  if (sets.length === 0) throw new HttpError(400, 'No fields provided to update');

  values.push(bikeId);
  await pool.query(
    `UPDATE bikes SET ${sets.join(', ')}, updated_at = NOW() WHERE bike_id = $${values.length}`,
    values
  );
  return getById(bikeId);
}

// A bike that is out on a ride cannot be changed by hand - the rental must end first.
async function updateStatus(bikeId, status) {
  const { rows } = await pool.query(
    `UPDATE bikes
     SET bike_status = $2, lock_state = 'LOCKED', updated_at = NOW()
     WHERE bike_id = $1 AND bike_status <> 'rented'
     RETURNING bike_id, qr_code, bike_status, lock_state, current_station_id, updated_at`,
    [bikeId, status]
  );
  if (rows.length > 0) return rows[0];

  const exists = await pool.query('SELECT 1 FROM bikes WHERE bike_id = $1', [bikeId]);
  if (exists.rows.length === 0) throw new HttpError(404, 'Bike not found');
  throw new HttpError(409, 'Bike is currently rented; end the rental first');
}

async function remove(bikeId) {
  const bike = await pool.query('SELECT bike_status FROM bikes WHERE bike_id = $1', [bikeId]);
  if (bike.rows.length === 0) throw new HttpError(404, 'Bike not found');
  if (bike.rows[0].bike_status === 'rented') {
    throw new HttpError(409, 'Cannot delete a bike that is currently rented');
  }

  const refs = await pool.query(
    'SELECT 1 FROM rentals WHERE bike_id = $1 LIMIT 1',
    [bikeId]
  );
  if (refs.rows.length > 0) {
    throw new HttpError(409, 'Bike has rental history; set its status to maintenance instead of deleting');
  }

  await pool.query('DELETE FROM damage_reports WHERE bike_id = $1', [bikeId]);
  await pool.query('DELETE FROM bikes WHERE bike_id = $1', [bikeId]);
  return { deleted: true, bike_id: bikeId };
}

// The bike's lock hardware polls this and opens when it reads "unlock"
async function getLockStatus(bikeId) {
  const { rows } = await pool.query(
    'SELECT bike_id, lock_state FROM bikes WHERE bike_id = $1',
    [bikeId]
  );
  if (rows.length === 0) throw new HttpError(404, 'Bike not found');
  return {
    bike_id: rows[0].bike_id,
    lock_state: rows[0].lock_state,
    command: rows[0].lock_state === 'UNLOCKED' ? 'unlock' : 'lock',
  };
}

module.exports = { list, getById, create, update, updateStatus, remove, getLockStatus };
