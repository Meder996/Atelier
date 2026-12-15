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
backend/             The API (Cloudflare Worker with Hono)
  src/index.ts       Routes: accounts, orders, payments, photos, contact,
                     newsletter and the Stripe webhook
  src/db.ts          D1 schema (created on first use) and queries
  src/files.ts       Photo checks and per-account storage keys (R2)
  src/stripe.ts      Stripe REST calls and webhook signature check
shared/products.ts   The catalogue: products, prices, categories and photos.
                     Both sides read it. The server prices every order here,
                     never from the browser.
photos/              All shop photos, grouped by department:
  women/  men/  accessories/  editorial/
scripts/postbuild.mjs  Copies photos into the build and cleans the output
tests/api.test.ts    API checks (bun test)
deploy.json          Freebuff Sites manifest for the built site
wrangler.jsonc       Worker entry, bindings and local D1/R2 setup
docs/DEPLOY.md       How to deploy the front end and backend together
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

- **Accounts:** Sign in with Freebuff (`@freebuff/auth`). No passwords. The
  Worker handles `/auth/freebuff/*` and reads the signed-in customer from the
  session cookie. Production values are injected by Freebuff Sites; for local
  work copy `.dev.vars.example` to `.dev.vars` and fill in the development
  client ID.
- **Database:** one D1 database (binding `DB`) holds customers, orders,
  order lines, profiles, contact messages and the newsletter list. Tables are
  created on first use. When a customer is signed in, the backend saves their
  name, email and account id into `customers`; the account id is the primary
  key, so signing in again updates that row instead of adding a duplicate.
- **Payments:** `POST /api/orders` prices the bag on the server, creates a
  Stripe Checkout Session and saves the order as `pending`. On return,
  `GET /api/orders/confirm` asks Stripe for the session and marks the order
  `paid` only when Stripe says so. `POST /api/stripe/webhook` verifies the
  Stripe signature and does the same if the customer closes the tab.
- **Help:** Shipping, returns, size guide, contact, privacy and terms are pages
  under `/help/...`. Contact messages are saved in D1.

## Deploy

See [`docs/DEPLOY.md`](docs/DEPLOY.md) for the full steps for the front end,
the backend and every binding and secret. In short: run `bun run build`, then
deploy the built site (manifest in `deploy.json`) with Freebuff Sites.
