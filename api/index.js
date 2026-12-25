import { createApp } from '../server/app.js';
import { openDatabase } from '../server/db.js';

let appPromise;

function getApp() {
  if (!appPromise) {
    appPromise = (async () => {
      const db = await openDatabase();
      return createApp({ db });
    })().catch((error) => {
      appPromise = undefined;
      throw error;
    });
  }
  return appPromise;
}

export default async function handler(req, res) {
  try {
    const app = await getApp();
    return app(req, res);
  } catch (error) {
    console.error('[al-riyah] function failed to start:', error);
    if (!res.headersSent) {
      res.statusCode = 500;
      res.setHeader('Content-Type', 'application/json');
      res.end(JSON.stringify({ error: 'Something went wrong on our side. Please try again.' }));
    }
    return undefined;
  }
}
