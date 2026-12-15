# Atelier

An editorial clothing storefront for women and men: home page with hero, new
arrivals, departments, categories and bestsellers; a shop page with department
(women / men / unisex), category, size, colour and price filters plus sorting;
product pages with size and colour selection, quantity and an accordion; a
slide-out bag with free-shipping progress; and a demo checkout with an order
confirmation. The bag persists in the browser.

## Run it

```sh
bun install
bun run dev        # http://localhost:5173
bun run build      # dist/client (assets) + dist/store/index.js (Worker)
```

## Make it yours

- `src/data/products.ts` is the catalogue: products, departments, categories,
  sizes, colourways, prices and copy. Images live in `public/images/clothing`.
- `src/app/pages/*` are the screens; `src/app/components/*` the pieces
  (nav, bag drawer, product card, footer, primitives).
- `src/styles.css` holds the tokens: cream canvas, ink text, a single
  terracotta accent, Instrument Serif for display type and Inter for the rest.
  Everything rounded is a squircle via `corner-shape`; true circles use `.round`.
- `src/worker/index.ts` handles `/api/orders` and `/api/newsletter`.
  `src/worker/db.ts` holds the D1 schema (created on first use) and the
  queries. Orders are saved against the signed-in customer's `sub`, and the
  price of every line is re-read from `src/data/products.ts` on the server.

## Accounts and orders

Sign in uses Sign in with Freebuff (`@freebuff/auth`), so there are no
passwords or secrets to configure. Locally, copy `.dev.vars.example` to
`.dev.vars` and fill in the development client ID; Freebuff Sites injects the
production values on deploy. A D1 binding named `DB` is all the storage the
shop needs. `/account` lists the signed-in customer's orders, and placing an
order requires sign-in.

## Files

Customer photos go to the `FILES` R2 bucket, not into the database. Keys look
like `avatars/<hash of the customer's sub>/<uuid>.<ext>`, so one account can
never read or replace another account's uploads. `POST /api/me/avatar` takes
the raw image (4 MB at most), decides the type from the bytes — JPEG, PNG or
WebP — writes the object and remembers its key in the `profiles` table.
`GET /api/me/avatar` serves the signed-in customer's own photo and
`DELETE /api/me/avatar` removes both the object and the row. The account page
has the picker. Locally the binding is `atelier-local-files`; Freebuff Sites
attaches its own `FILES` bucket on deploy.

## Payments

`POST /api/orders` prices the bag on the server, creates a Stripe Checkout
Session (`mode=payment`, `price_data` from the catalogue, shipping as a fixed
shipping option) and returns the Stripe URL to redirect to. The order row is
written as `pending` only after Stripe accepts the session. On return,
`GET /api/orders/confirm?session_id=…` asks Stripe for the session, checks it
belongs to this customer's order, and flips the row to `paid` when
`payment_status` is `paid` — the browser never marks an order paid itself.

Set `STRIPE_SECRET_KEY` in Sites → Secrets for each environment; without it
the order endpoint answers 503 rather than pretending to charge. Prices are
in the catalogue, so no dashboard products or prices are needed. A Stripe
webhook is also wired up: `POST /api/stripe/webhook` verifies the
`Stripe-Signature` header (HMAC-SHA256 over `timestamp.payload`, 5 minute
tolerance) before marking the order paid, so a payment still lands if the
customer closes the tab. Set `STRIPE_WEBHOOK_SECRET` in Sites → Secrets and
point a Stripe endpoint at `https://<site>/api/stripe/webhook` for
`checkout.session.completed` and `checkout.session.async_payment_succeeded`.

## Deploy with Freebuff Sites

`deploy.json` points at the build output. After `bun run build`, deploy with
the `sites_deploy` tool from this directory.
