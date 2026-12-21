require('dotenv').config({ quiet: true });

// Fail fast on missing configuration instead of failing on the first request
const missing = ['DATABASE_URL', 'JWT_SECRET', 'DEVICE_KEY'].filter((name) => !process.env[name]);
if (missing.length > 0) {
  console.error(`Missing environment variables: ${missing.join(', ')}. Copy .env.example to .env and fill it in.`);
  process.exit(1);
}

const app = require('./app');
const pool = require('./config/db');

const PORT = process.env.PORT || 3000;

// Fail fast if the PostgreSQL server (the one pgAdmin shows) is unreachable
pool.query('SELECT NOW()')
  .then(() => app.listen(PORT, () => console.log(`API on :${PORT}`)))
  .catch((err) => {
    console.error('DB connection failed:', err.message);
    process.exit(1);
  });
