# Al Riyah — Storefront & Studio

A complete clothing storefront for **Al Riyah** (`@al_riyah`), built around the brand's real Instagram identity: hand-block Ajrak prints, natural dyes, "Made from Thar", and worldwide shipping from Islamabad.

The site pairs an editorial storefront (hero, Instagram profile mirror, highlights, feed lookbook, craft story) with a small commerce backend: a SQLite database for pieces and orders, a shopping bag with checkout, WhatsApp hand-off using the number published in the brand's captions (**+92 321 9885516**), and an open studio dashboard to add, edit and delete pieces and manage orders — no sign-in required.

## Quick start

On this machine Node is portable, so the start script sets everything up:

```bat
start-al-riyah.bat
```

Then open:

- Storefront: <http://localhost:8787>
- Studio dashboard: <http://localhost:8787/admin> — open, no password

Or from a terminal with Node 24 available:

```bash
npm install
npm run build
npm start
```

For development with hot reload (API on 8787, Vite on 5173 with a proxy):

```bash
npm run dev
```

## Configuration

Copy `.env.example` to `.env` and adjust:

| Variable | Default | Purpose |
| --- | --- | --- |
| `PORT` | `8787` | Port for the Express server |
| `DB_PATH` | `data/alriyah.db` | SQLite database file (created and seeded automatically) |
| `TURSO_DATABASE_URL` | *(unset)* | Optional. When set, the app uses this hosted Turso (libSQL) database instead of the local file |
| `TURSO_AUTH_TOKEN` | *(unset)* | Auth token for the Turso database |
| `BLOB_READ_WRITE_TOKEN` | *(unset)* | Optional. Blob store token for uploads (alternative to the OIDC connection below) |
| `BLOB_STORE_ID` | *(unset)* | Optional. Set automatically when a Vercel Blob store is connected; uploads go to Vercel Blob using Vercel OIDC |

Locally, everything works with no configuration: SQLite on disk and uploaded images stored in `data/uploads/` (served from `/uploads/...`). On Vercel the same code switches to Turso and Vercel Blob automatically when those environment variables are present.

## How ordering works

1. Shoppers browse the collection, filter by category and open any piece for details and sizes.
2. One-size pieces can be quick-added; sized pieces ask for a size. The bag persists in `localStorage`.
3. Checkout collects name, city, country (default Pakistan), optional phone and note.
4. The order is saved to SQLite (`orders` + `order_items`) with server-side prices and an `AR-YYYYMMDD-XXXX` reference.
5. A confirmation panel offers a prefilled WhatsApp message containing the reference, items, quantities, subtotal and customer details. Nothing is charged online — the final quote is confirmed in chat.

Prices on the storefront are **indicative**: the real Al Riyah Instagram asks clients to DM WhatsApp for prices, so seeded figures are placeholders that the studio can edit at any time.

## Studio dashboard (`/admin`)

The studio is a public profile tool, so it opens directly with no password or account. Anyone who knows the `/admin` address can manage the collection and orders.

- **Pieces** — search, add, edit and delete products; upload images (JPG, PNG, WEBP, GIF, AVIF up to 4 MB) or use a site path / https URL; set indicative price, sizes, badge, fabric, stock status (`in_stock`, `made_to_order`, `sold_out`) and an Instagram reel link.
- **Orders** — review customer details, items and indicatives; move status through `new → confirmed → shipped → completed` (or `cancelled`); delete orders.

Deleting a piece keeps the item snapshot on historical orders intact (`product_id` becomes `NULL`). Sold-out pieces cannot be added to the bag or ordered.

## API overview

| Method | Route | Purpose |
| --- | --- | --- |
| `GET` | `/api/health` | Health check |
| `GET` | `/api/products` | List pieces (`?category=`, `?q=`) |
| `GET` | `/api/products/:id` | Single piece |
| `POST` | `/api/orders` | Create order (validated and priced server-side) |
| `POST` | `/api/admin/upload` | Upload one image (`image` field) |
| `POST` | `/api/admin/products` | Create piece |
| `PUT` | `/api/admin/products/:id` | Update piece |
| `DELETE` | `/api/admin/products/:id` | Delete piece |
| `GET` | `/api/admin/orders` | List orders |
| `PATCH` | `/api/admin/orders/:id` | Update order status |
| `DELETE` | `/api/admin/orders/:id` | Delete order |

All routes are public — there is no login or session.

## Deploying to Vercel

Vercel's filesystem is ephemeral, so the production setup swaps both local storage pieces for hosted ones. The code supports this out of the box:

- **Database** — [Turso](https://turso.tech) (hosted libSQL) when `TURSO_DATABASE_URL` and `TURSO_AUTH_TOKEN` are set; tables and the starter collection are created automatically on first request.
- **Uploads** — [Vercel Blob](https://vercel.com/docs/vercel-blob) when a Blob store is connected (`BLOB_STORE_ID`, OIDC) or `BLOB_READ_WRITE_TOKEN` is set; uploaded files get a public Blob URL saved as the product image.
- **Frontend** — `vite build` output in `dist/`, served from Vercel's CDN.
- **API** — one serverless function at `api/index.js` wrapping the same Express app; `vercel.json` rewrites `/api/*` to it and handles SPA deep links like `/admin` with a fallback to `index.html`.

Steps:

1. **Create the Turso database** at <https://turso.tech> (or `turso db create al-riyah` with the Turso CLI), then copy the database URL (`libsql://...`) and create a token (`turso db tokens create al-riyah`).
2. **Create a Vercel Blob store** in your Vercel dashboard: **Storage → Create → Blob**. Copy its `BLOB_READ_WRITE_TOKEN` (it is also added to a project automatically when you connect the store).
3. **Import the repository** at <https://vercel.com/new> (`Slayer00166/al-riyah-store`). Vercel detects Vite; keep the default build command (`vite build`) and output directory (`dist`).
4. **Add environment variables** in the project's **Settings → Environment Variables** (for Production and Preview):
   - `TURSO_DATABASE_URL`
   - `TURSO_AUTH_TOKEN`
   - `BLOB_READ_WRITE_TOKEN`
5. **Deploy**, then open `https://<your-project>.vercel.app` and `/admin`. The first API request creates the tables and seeds the collection in Turso.

Uploads are capped at 4 MB (Vercel Functions accept request bodies up to 4.5 MB).

## Tests

```bash
npm test
```

Runs the backend API suite (`server/app.test.js`) against an in-memory database: catalogue, open studio routes, product CRUD, uploads, orders, sold-out handling and historical order snapshots.

## Project structure

```
api/
  index.js       Vercel Function entry that lazily boots the Express app
server/
  index.js       Local Express entry point (loads .env, starts on PORT)
  app.js         API routes, uploads, static hosting
  db.js          SQLite / Turso data layer, products, orders
  seed-data.js   Initial collection (real Instagram pieces and images)
  app.test.js    API test suite
src/
  pages/         Home storefront, Admin studio
  components/    Hero, profile card, collection, product modal, cart drawer, craft, lookbook, concierge, footer
  context/       Store state (products, bag, toast)
  data/site.js   Brand facts, highlights, lookbook, WhatsApp helpers
  lib/           API client and formatters
  styles.css     Full visual system (responsive, reduced motion)
public/
  images/instagram/   Real photos from the @al_riyah profile
  favicon.svg
vercel.json      Rewrites for /api/* and SPA deep links, function bundle excludes
```

## Credits & notes

- Brand facts, bio, highlights, stats and photos come from the public [Al Riyah Instagram profile](https://www.instagram.com/al_riyah/).
- WhatsApp number and ordering flow ("share a picture of the article for price and details") come from the brand's public captions.
- Prices, product descriptions and the seeded catalogue are an editable starting point, not official price lists.
- For production, serve over HTTPS. Locally the SQLite file and uploads live on disk; on a serverless host use Turso and Vercel Blob as described under [Deploying to Vercel](#deploying-to-vercel).
- The studio has no password by design; keep the `/admin` link private if you do not want visitors to edit the collection.
