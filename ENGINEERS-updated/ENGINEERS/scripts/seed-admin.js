// Creates (or resets the password of) an administrator account.
// Public registration only creates riders, so this is how the first admin is made.
//   npm run seed:admin
//   npm run seed:admin -- someone@example.com MyPassword123
require('dotenv').config({ quiet: true });
const bcrypt = require('bcrypt');
const pool = require('../src/config/db');

async function main() {
  const email = (process.argv[2] || process.env.ADMIN_EMAIL || 'admin@bikeapp.test').trim().toLowerCase();
  const password = process.argv[3] || process.env.ADMIN_PASSWORD || 'Admin@12345';
  const fullName = process.env.ADMIN_NAME || 'System Admin';

  const hash = await bcrypt.hash(password, 10);
  const { rows } = await pool.query(
    `INSERT INTO users (full_name, email, password_hash, role)
     VALUES ($1, $2, $3, 'admin')
     ON CONFLICT (email) DO UPDATE
       SET password_hash = EXCLUDED.password_hash, role = 'admin', updated_at = NOW()
     RETURNING user_id, email, role`,
    [fullName, email, hash]
  );
  console.log('Admin ready:', rows[0]);
  console.log(`Log in with email "${email}" and the password you configured.`);
}

main()
  .catch((err) => {
    console.error('Could not seed admin:', err.message);
    process.exitCode = 1;
  })
  .finally(() => pool.end());
