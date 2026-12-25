import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createApp } from './app.js';
import { openDatabase } from './db.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.join(__dirname, '..');
const envPath = path.join(rootDir, '.env');

if (fs.existsSync(envPath)) {
  try {
    process.loadEnvFile(envPath);
  } catch (error) {
    console.warn('[al-riyah] Could not load .env:', error.message);
  }
}

const port = Number(process.env.PORT) || 8787;
const db = await openDatabase();
const app = createApp({ db });

const server = app.listen(port, () => {
  console.log(`Al Riyah storefront is running at http://localhost:${port}`);
  console.log(`Studio dashboard: http://localhost:${port}/admin`);
  console.log(`Database: ${process.env.TURSO_DATABASE_URL ? 'Turso' : 'local SQLite'}`);
  console.log(`Uploads: ${process.env.BLOB_READ_WRITE_TOKEN || process.env.BLOB_STORE_ID ? 'Vercel Blob' : 'local disk'}`);
  console.log(`Studio login: ${process.env.ADMIN_ID && process.env.ADMIN_PASSWORD ? 'password protected' : 'disabled (set ADMIN_ID and ADMIN_PASSWORD)'}`);
});

function shutdown() {
  server.close(() => {
    Promise.resolve()
      .then(() => db.close())
      .catch(() => {
        // The connection may already be closed.
      })
      .finally(() => process.exit(0));
  });
}

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
