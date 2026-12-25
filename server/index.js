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
const db = openDatabase();
const app = createApp({ db });

const server = app.listen(port, () => {
  console.log(`Al Riyah storefront is running at http://localhost:${port}`);
  console.log(`Studio dashboard: http://localhost:${port}/admin`);
});

function shutdown() {
  server.close(() => {
    try {
      db.close();
    } catch {
      // The connection may already be closed.
    }
    process.exit(0);
  });
}

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
