# Atelier

An editorial clothing store for women and men. The shop has a full catalogue,
filters and search, colourway photos, a persistent bag, Stripe Checkout, saved
orders and cash-free accounts with Sign in with Freebuff, profile photos in
file storage, a mailing list and help pages.

## Folders

```
frontend/            The website (React + Vite)
  index.html         Page shell
  public/            Favicon and other small static files
  src/app/           Screens, components and client logic
  src/main.tsx       Browser entry point
  src/styles.css     Design tokens and base styles
backend/             The API (Hono; runs as a Worker or a Node server)
  src/index.ts       Routes: accounts, orders, payments, photos, contact,
                     newsletter and the Stripe webhook
  src/db.ts          D1 schema (created on first use) and queries
  src/files.ts       Photo checks and per-account storage keys (R2)
  src/stripe.ts      Stripe REST calls and webhook signature check
  src/node.ts        Node entry for Render (Turso or SQLite in place of D1 + R2)
  src/node/          Turso, SQLite, disk storage and static file adapters
shared/products.ts   The catalogue: products, prices, categories and photos.
                     Both sides read it. The server prices every order here,
                     never from the browser.
photos/              All shop photos, grouped by department:
  women/  men/  accessories/  editorial/
scripts/postbuild.mjs  Copies photos into the build and cleans the output
tests/api.test.ts    API checks (bun test)
deploy.json          Freebuff Sites manifest for the built site
wrangler.jsonc       Worker entry, bindings and local D1/R2 setup
render.yaml          Render blueprint (free Node service, Turso, secrets)
.node-version        Node version for Render
api/index.ts         Vercel serverless entry for the API
vercel.json          Vercel build, rewrites and function settings
docs/DEPLOY.md       How to deploy the front end and backend together
docs/RENDER.md       How to deploy the same app on Render for free
docs/VERCEL.md       How to deploy the same app on Vercel
docs/CHECKLIST.md    What is done and what a real shop still needs
```

## Run it

```sh
bun install
bun run dev          # front end + API together (Vite prints the local URL)
bun run typecheck    # TypeScript, no output on success
bun test tests       # API checks
bun run build        # dist/client (site + photos), dist/atelier/index.js (API)
```

The front end and the backend run as one app in development: Vite serves the
pages and `/photos/...`, and sends `/api/*` and `/auth/*` to the Worker.

## Photos

Shop photos live in `photos/` at the repository root, not inside the front-end
source. Put a new image in the folder for its department and use its path in
`shared/products.ts` or a page:

- `photos/women/dresses.jpg` is served as `/photos/women/dresses.jpg`
- `photos/men/shirts.jpg` is served as `/photos/men/shirts.jpg`
- `photos/accessories/bags.jpg` is served as `/photos/accessories/bags.jpg`
- `photos/editorial/hero.jpg` is served as `/photos/editorial/hero.jpg`

`vite.config.ts` serves this folder in development and
`scripts/postbuild.mjs` copies it to `dist/client/photos` for production, so no
other file needs to change when you add a photo.

Customer profile photos are different: they are uploads, kept per account in
Cloudflare R2 (the `FILES` binding). `POST /api/me/avatar` accepts the raw
image (JPEG, PNG or WebP, 4 MB at most), checks the bytes rather than the file
name and writes it under `avatars/<account hash>/`. The account page has the
picker. Replacing or removing a photo deletes the old object.

## Accounts, orders and data

- **Accounts:** two ways to sign in on `/account`:
  - Email and password (`POST /api/auth/register`, `POST /api/auth/login`,
    `POST /api/auth/logout`). Passwords are stored only as salted PBKDF2
    hashes in `password_logins`; the session cookie holds a random token and
    D1 keeps only its SHA-256 hash, with a 30 day expiry. After 10 wrong
    passwords for one email and IP, login waits 10 minutes.
  - Sign in with Freebuff (`@freebuff/auth`). The Worker handles
    `/auth/freebuff/*` and reads the signed-in customer from its session
    cookie. Production values are injected by Freebuff Sites; for local work
    copy `.dev.vars.example` to `.dev.vars` and fill in the development client
    ID.
- **Database:** one D1 database (binding `DB`) holds customers, password
  logins, sign-in links, sessions, orders, order lines, profiles, contact
  messages and the newsletter list. Tables are created on first use. A
  customer is one row in `customers`. A unique index on `lower(email)` makes
  sure one email has only one customer: a second password sign-up for the
  same email (in any letter case) is refused with "An account with this email
  already exists. Sign in instead.", and a Freebuff sign-in with an email that
  already has a customer is linked to that customer instead of making a new
  row. Freebuff accounts without an email still get their own row keyed by
  the Freebuff account id.
- **Payments:** `POST /api/orders` prices the bag on the server, creates a
  Stripe Checkout Session and saves the order as `pending`. On return,
  `GET /api/orders/confirm` asks Stripe for the session and marks the order
  `paid` only when Stripe says so. `POST /api/stripe/webhook` verifies the
  Stripe signature and does the same if the customer closes the tab.
- **Help:** Shipping, returns, size guide, contact, privacy and terms are pages
  under `/help/...`. Contact messages are saved in D1.

## SQLite database diagram

[Open the SQLite schema](docs/schema.sql) or import it into a SQLite diagram tool.
To create an empty copy from the repository root, run this command with the SQLite CLI.

```sh
sqlite3 atelier-demo.sqlite < docs/schema.sql
```

The first nine tables match [the application schema](backend/src/db.ts).
Only [Turso](backend/src/node/turso.ts) uses the final `files` table. Local SQLite
stores uploads on disk and Cloudflare uses R2.

Dashed lines show relationships the app manages without SQLite foreign key
constraints. Customer records share `user_id`. Order lines join through
`order_items.order_id = orders.id` and preserve the product name and price at
purchase. Guests can send messages or subscribe without an account.

```mermaid
erDiagram
    direction LR
    customers ||..o{ orders : places
    orders ||..|{ order_items : contains
    customers ||..o| profiles : has
    profiles |o..o| files : "avatar on Turso"
    customers ||..o{ logins : links
    customers ||..o| password_logins : uses
    customers ||..o{ sessions : starts
    customers |o..o{ messages : sends

    orders {
        TEXT id PK
        TEXT reference UK
        TEXT user_id
        TEXT email
        INTEGER subtotal_cents
        INTEGER shipping_cents
        INTEGER total_cents
        TEXT currency
        TEXT status
        TEXT created_at
    }

    order_items {
        TEXT order_id
        TEXT product_slug
        TEXT product_name
        TEXT size
        TEXT colour
        INTEGER quantity
        INTEGER unit_price_cents
    }

    profiles {
        TEXT user_id PK
        TEXT avatar_key
        TEXT avatar_type
        TEXT updated_at
    }

    newsletter_subscribers {
        TEXT email PK
        TEXT created_at
    }

    customers {
        TEXT user_id PK
        TEXT email
        TEXT name
        TEXT picture
        TEXT created_at
        TEXT last_sign_in_at
    }

    password_logins {
        TEXT user_id PK
        TEXT password_hash
        TEXT created_at
    }

    logins {
        TEXT method PK
        TEXT subject PK
        TEXT user_id
        TEXT created_at
    }

    sessions {
        TEXT token_hash PK
        TEXT user_id
        INTEGER expires_at
    }

    messages {
        TEXT id PK
        TEXT user_id
        TEXT name
        TEXT email
        TEXT body
        TEXT created_at
    }

    files {
        TEXT key PK
        TEXT type
        BLOB bytes
        TEXT updated_at
    }
```

<details>
<summary>View the complete SQLite code</summary>

```sql
-- Atelier core tables and indexes from backend/src/db.ts
CREATE TABLE IF NOT EXISTS orders (
  id TEXT PRIMARY KEY,
  reference TEXT NOT NULL UNIQUE,
  user_id TEXT NOT NULL,
  email TEXT NOT NULL,
  subtotal_cents INTEGER NOT NULL,
  shipping_cents INTEGER NOT NULL,
  total_cents INTEGER NOT NULL,
  currency TEXT NOT NULL DEFAULT 'USD',
  status TEXT NOT NULL DEFAULT 'pending',
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

CREATE INDEX IF NOT EXISTS orders_by_user ON orders (user_id, created_at DESC);

CREATE TABLE IF NOT EXISTS order_items (
  order_id TEXT NOT NULL,
  product_slug TEXT NOT NULL,
  product_name TEXT NOT NULL,
  size TEXT,
  colour TEXT,
  quantity INTEGER NOT NULL,
  unit_price_cents INTEGER NOT NULL
);

CREATE INDEX IF NOT EXISTS order_items_by_order ON order_items (order_id);

CREATE TABLE IF NOT EXISTS profiles (
  user_id TEXT PRIMARY KEY,
  avatar_key TEXT,
  avatar_type TEXT,
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

CREATE TABLE IF NOT EXISTS newsletter_subscribers (
  email TEXT PRIMARY KEY,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

CREATE TABLE IF NOT EXISTS customers (
  user_id TEXT PRIMARY KEY,
  email TEXT,
  name TEXT,
  picture TEXT,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  last_sign_in_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

CREATE UNIQUE INDEX IF NOT EXISTS customers_email_unique ON customers (lower(email)) WHERE email IS NOT NULL;

CREATE TABLE IF NOT EXISTS password_logins (
  user_id TEXT PRIMARY KEY,
  password_hash TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

CREATE TABLE IF NOT EXISTS logins (
  method TEXT NOT NULL,
  subject TEXT NOT NULL,
  user_id TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  PRIMARY KEY (method, subject)
);

CREATE TABLE IF NOT EXISTS sessions (
  token_hash TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  expires_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS messages (
  id TEXT PRIMARY KEY,
  user_id TEXT,
  name TEXT,
  email TEXT NOT NULL,
  body TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

-- Optional upload storage from backend/src/node/turso.ts (Turso only)
CREATE TABLE IF NOT EXISTS files (
  key TEXT PRIMARY KEY,
  type TEXT NOT NULL,
  bytes BLOB NOT NULL,
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);
```

</details>

## Deploy

Two ways to run the same app:

- **Freebuff Sites (Cloudflare Worker, D1, R2):** see
  [`docs/DEPLOY.md`](docs/DEPLOY.md). In short: run `bun run build`, then
  deploy the built site (manifest in `deploy.json`) with Freebuff Sites.
- **Render free (Node, Turso):** see [`docs/RENDER.md`](docs/RENDER.md).
  Push the repo, create a Blueprint from `render.yaml`, then add a free Turso
  database URL and token plus the Stripe secrets. The Node server is
  `backend/src/node.ts`; run it locally with `bun run build` then
  `bun run start:render`.
- **Vercel (serverless, Turso):** see [`docs/VERCEL.md`](docs/VERCEL.md).
  Import the repo in Vercel, add the Turso URL and token plus the Stripe
  secrets, and deploy. Vercel serves the website and runs `api/index.ts` for
  the API.
