import 'dotenv/config';
import { initDb, pool } from './db.js';

// Usage:  npm --prefix server run seed   (requires DATABASE_URL in server/.env)
try {
  await initDb();
  console.log('[seed] Done. Courses & services are in the database.');
} catch (err) {
  console.error('[seed] Failed:', err.message);
  process.exitCode = 1;
} finally {
  await pool?.end();
}
