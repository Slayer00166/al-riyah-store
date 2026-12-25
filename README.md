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

Uploaded images are stored in `data/uploads/` and served from `/uploads/...`.

## How ordering works

1. Shoppers browse the collection, filter by category and open any piece for details and sizes.
2. One-size pieces can be quick-added; sized pieces ask for a size. The bag persists in `localStorage`.
3. Checkout collects name, city, country (default Pakistan), optional phone and note.
4. The order is saved to SQLite (`orders` + `order_items`) with server-side prices and an `AR-YYYYMMDD-XXXX` reference.
5. A confirmation panel offers a prefilled WhatsApp message containing the reference, items, quantities, subtotal and customer details. Nothing is charged online — the final quote is confirmed in chat.

Prices on the storefront are **indicative**: the real Al Riyah Instagram asks clients to DM WhatsApp for prices, so seeded figures are placeholders that the studio can edit at any time.

## Studio dashboard (`/admin`)

The studio is a public profile tool, so it opens directly with no password or account. Anyone who knows the `/admin` address can manage the collection and orders.

- **Pieces** — search, add, edit and delete products; upload images (JPG, PNG, WEBP, GIF, AVIF up to 6 MB) or use a site path / https URL; set indicative price, sizes, badge, fabric, stock status (`in_stock`, `made_to_order`, `sold_out`) and an Instagram reel link.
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

## Tests

```bash
npm test
```

Runs the backend API suite (`server/app.test.js`) against an in-memory database: catalogue, open studio routes, product CRUD, uploads, orders, sold-out handling and historical order snapshots.

## Project structure

```
server/
  index.js       Express entry point (loads .env, starts on PORT)
  app.js         API routes, uploads, static hosting
  db.js          SQLite schema, products, orders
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
```

## Credits & notes

- Brand facts, bio, highlights, stats and photos come from the public [Al Riyah Instagram profile](https://www.instagram.com/al_riyah/).
- WhatsApp number and ordering flow ("share a picture of the article for price and details") come from the brand's public captions.
- Prices, product descriptions and the seeded catalogue are an editable starting point, not official price lists.
- For production, serve over HTTPS. The SQLite file plus uploads live on local disk — use a persistent disk or a managed database if you deploy to an ephemeral host.
- The studio has no password by design; keep the `/admin` link private if you do not want visitors to edit the collection.
