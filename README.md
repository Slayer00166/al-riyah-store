# Al Riyah — Storefront & Studio

A complete clothing storefront for **Al Riyah** (`@al_riyah`), built around the brand's real Instagram identity: hand-block Ajrak prints, natural dyes, "Made from Thar", and worldwide shipping from Islamabad.

The site pairs an editorial storefront (hero, Instagram profile mirror, highlights, feed lookbook, craft story, and a dismissible time-aware greeting bar) with a small commerce backend: a SQLite database for pieces and orders, a shopping bag with checkout, WhatsApp hand-off using the number published in the brand's captions (**+92 321 9885516**), and a password-protected studio dashboard to add, edit and delete pieces and manage orders, customers and stock quantities. Shoppers browse and order freely; only the studio needs a sign-in.

## Quick start

On this machine Node is portable, so the start script sets everything up:

```bat
start-al-riyah.bat
```

Then open:

- Storefront: <http://localhost:8787>
- Studio dashboard: <http://localhost:8787/admin> — sign in with the `ADMIN_ID` / `ADMIN_PASSWORD` from your `.env` (you can also sign in from the **Admin** dropdown in the storefront header)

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
| `ADMIN_ID` | *(unset)* | Admin login ID. Required to sign in to `/admin` |
| `ADMIN_PASSWORD` | *(unset)* | Admin login password. Required to sign in to `/admin` |
| `ADMIN_SESSION_SECRET` | derived | Optional. Random string used to sign the studio session cookie. If omitted, a key is derived from `ADMIN_ID` and `ADMIN_PASSWORD` |

Locally, everything works with no configuration: SQLite on disk and uploaded images stored in `data/uploads/` (served from `/uploads/...`). On Vercel the same code switches to Turso and Vercel Blob automatically when those environment variables are present.

The admin credentials are read **only on the server** from environment variables — they are never hardcoded in the frontend bundle, the database, or anything committed to git. Without `ADMIN_ID` and `ADMIN_PASSWORD` the studio stays locked (login returns `503`) while the storefront keeps working.

## How ordering works

1. Shoppers browse the collection, filter by category and open any piece for details and sizes.
2. One-size pieces can be quick-added; sized pieces ask for a size. The bag persists in `localStorage`.
3. Checkout collects name, city, country (default Pakistan), optional phone and note.
4. The order is saved to SQLite (`orders` + `order_items`) with server-side prices and an `AR-YYYYMMDD-XXXX` reference; for pieces with tracked units, the requested quantity is checked against what is on hand.
5. A confirmation panel offers a prefilled WhatsApp message containing the reference, items, quantities, subtotal and customer details. Nothing is charged online — the final quote is confirmed in chat.

Prices on the storefront are **indicative**: the real Al Riyah Instagram asks clients to DM WhatsApp for prices, so seeded figures are placeholders that the studio can edit at any time.

## Studio dashboard (`/admin`)

The storefront stays completely public — anyone can browse pieces and place orders without signing in. The studio itself sits behind a login:

- **Signing in** — open the **Admin** dropdown in the storefront header and enter the admin ID and password (it takes you straight to orders and customers), or open `/admin` directly and use the sign-in card. Sessions last 12 hours in an `HttpOnly`, `SameSite=Lax` signed cookie (also `Secure` over HTTPS); signing in is rate limited to 10 attempts per 10 minutes per IP.
- **Pieces** — search, add, edit and delete products; upload images (JPG, PNG, WEBP, GIF, AVIF up to 4 MB, verified by real file bytes) or use a site path / https URL; set indicative price, sizes, badge, fabric, stock status (`in_stock`, `made_to_order`, `sold_out`), units on hand and an Instagram reel link.
- **Stock** — one line per piece with its availability and units on hand. Use −/+ or type a quantity, leave units blank for made-to-order pieces, and see totals for units on hand, tracked pieces and low stock (3 or fewer). At 0 units an `in_stock` piece shows as sold out on the site.
- **Orders** — review customer details, items and indicatives; move status through `new → confirmed → shipped → completed` (or `cancelled`); delete orders.
- **Customers** — every customer who ordered, grouped with phone, city, order count, references, indicative total and latest order.

Deleting a piece keeps the item snapshot on historical orders intact (`product_id` becomes `NULL`). A piece is treated as sold out when it is marked `sold_out` or is `in_stock` with 0 units; sold-out pieces cannot be added to the bag or ordered, and the storefront flags pieces with 3 or fewer units as "Only N left".

## API overview

| Method | Route | Purpose |
| --- | --- | --- |
| `GET` | `/api/health` | Health check |
| `GET` | `/api/products` | List pieces (`?category=`, `?q=`) |
| `GET` | `/api/products/:id` | Single piece |
| `POST` | `/api/orders` | Create order (validated and priced server-side) |
| `GET` | `/api/admin/session` | Whether the caller has a studio session |
| `POST` | `/api/admin/login` | Sign in with `{ id, password }`, sets the session cookie |
| `POST` | `/api/admin/logout` | Clear the session cookie |
| `POST` | `/api/admin/upload` | Upload one image (`image` field) — needs a session |
| `POST` | `/api/admin/products` | Create piece — needs a session |
| `PUT` | `/api/admin/products/:id` | Update piece — needs a session |
| `PATCH` | `/api/admin/products/:id/stock` | Change availability and/or units on hand — needs a session |
| `DELETE` | `/api/admin/products/:id` | Delete piece — needs a session |
| `GET` | `/api/admin/orders` | List orders and customer details — needs a session |
| `PATCH` | `/api/admin/orders/:id` | Update order status — needs a session |
| `DELETE` | `/api/admin/orders/:id` | Delete order — needs a session |

Catalogue and ordering routes are public. Everything under `/api/admin/*` except `login`, `logout` and `session` returns `401` without a valid session cookie. State-changing API calls also reject cross-site origins, and responses carry CSP, `X-Frame-Options`, `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy` and (for `/admin` and `/api`) `X-Robots-Tag: noindex`.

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
   - `ADMIN_ID`
   - `ADMIN_PASSWORD`
   - `ADMIN_SESSION_SECRET` (optional random string, e.g. 64 hex characters)
5. **Deploy**, then open `https://<your-project>.vercel.app` and `/admin`. The first API request creates the tables and seeds the collection in Turso.

Uploads are capped at 4 MB (Vercel Functions accept request bodies up to 4.5 MB).

## Tests

```bash
npm test
```

Runs the backend API suite (`server/app.test.js`) against an in-memory database: catalogue, studio login/session/logout, locked admin routes, forged and tampered cookies, login throttling, product CRUD, uploads, orders, stock quantity updates and ordering limits, sold-out handling and historical order snapshots. The suite uses its own throwaway credentials, never the real admin login.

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
  components/    Greeting bar, nav, hero, profile card, collection, product modal, cart drawer, craft, lookbook, concierge, footer
  context/       Store state (products, bag, toast, studio session)
  data/site.js   Brand facts, highlights, lookbook, WhatsApp helpers
  lib/           API client and formatters
  styles.css     Full visual system (responsive, reduced motion)
public/
  images/instagram/            Real photos from the @al_riyah profile
  images/instagram-exclusive/  Real photos from the @alriyah_exclusive profile
  favicon.svg
vercel.json      Rewrites for /api/* and SPA deep links, security headers, function bundle excludes
```

## Credits & notes

- Brand facts, bio, highlights, stats and photos come from the public [Al Riyah Instagram profile](https://www.instagram.com/al_riyah/).
- WhatsApp number and ordering flow ("share a picture of the article for price and details") come from the brand's public captions.
- Prices, product descriptions and the seeded catalogue are an editable starting point, not official price lists.
- For production, serve over HTTPS. Locally the SQLite file and uploads live on disk; on a serverless host use Turso and Vercel Blob as described under [Deploying to Vercel](#deploying-to-vercel).
- The studio login is controlled by server-side environment variables (`ADMIN_ID`, `ADMIN_PASSWORD`, `ADMIN_SESSION_SECRET`); keep those values in `.env` / Vercel settings only and never in frontend code or git.
- A second bespoke profile, `@alriyah_exclusive`, is featured in the "Al Riyah Exclusive" section ([src/components/ExclusiveSection.jsx](src/components/ExclusiveSection.jsx)); its photos and captions come from that public profile.
