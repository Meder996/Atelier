# Deploying Atelier

Atelier is one deployable app made of two parts:

| Part | Folder | Build output | Runs on |
| --- | --- | --- | --- |
| Front end (React pages) | `frontend/` | `dist/client/` | Static files |
| Backend (API + accounts) | `backend/` | `dist/atelier/index.js` | Cloudflare Worker |

`dist/client/` also gets `dist/client/photos/` from the root `photos/` folder
during the build. The Worker serves the API and the sign-in routes, and hands
everything else to the static files. `deploy.json` tells Freebuff Sites where
both parts are.

## 1. Build

```sh
bun install
bun run typecheck
bun test tests
bun run build
```

After a good build you should see:

- `dist/client/index.html`, `dist/client/assets/...`, `dist/client/photos/...`
- `dist/atelier/index.js`
- `dist/atelier/wrangler.json` (generated Worker config for the build)

## 2. What the backend needs on the host

The backend reads these bindings and secrets. In Freebuff Sites they are set in
the site dashboard; nothing secret belongs in this repository.

| Name | Kind | Used for |
| --- | --- | --- |
| `DB` | D1 database | Orders, order lines, profiles, newsletter list, contact messages. Tables are created automatically on first use. |
| `FILES` | R2 bucket | Customer profile photos, one folder per account. |
| `ASSETS` | Static assets | Serves `dist/client` (wired by `deploy.json`). |
| `FREEBUFF_CLIENT_ID` | Variable (public) | Sign in with Freebuff client ID for the deployed site. Freebuff Sites injects it when auth is enabled. |
| `FREEBUFF_ISSUER` | Variable (public) | `https://freebuff.com/oidc` (default if empty). |
| `APP_ORIGIN` | Variable (public) | The full public URL, e.g. `https://atelier-0o9b0s.freebuff.site`. Used for sign-in callbacks, Stripe return URLs and same-origin checks. |
| `STRIPE_SECRET_KEY` | Secret | Creating and reading Stripe Checkout Sessions. Without it, checkout answers 503 and nothing pretends to charge. |
| `STRIPE_WEBHOOK_SECRET` | Secret | Checking the `Stripe-Signature` header on `POST /api/stripe/webhook`. |

`wrangler.jsonc` holds the local development bindings (`atelier-local` D1 and
`atelier-local-files` R2). Freebuff Sites attaches its own production `DB` and
`FILES` bindings on deploy, so the IDs in `wrangler.jsonc` are not used in
production.

## 3. Deploy with Freebuff Sites (how this site is deployed)

1. In the site settings, make sure the **Preview** and **Production**
   environments each have the D1 binding `DB`, the R2 binding `FILES`, and
   Sign in with Freebuff enabled.
2. Add secrets in **Sites → Secrets** for each environment:
   - `STRIPE_SECRET_KEY` (Stripe secret key, `sk_live_...` or `sk_test_...`)
   - `STRIPE_WEBHOOK_SECRET` (from the Stripe webhook endpoint, `whsec_...`)
3. Run `bun run build`.
4. Deploy the project folder with the Freebuff Sites deploy tool. It reads
   `deploy.json`:
   - entrypoint: `dist/atelier/index.js`
   - static files: `dist/client`
   - SPA fallback: on
5. Check the live URL:
   - `GET /` returns 200 (home page)
   - `GET /api/health` returns `{"ok":true}`
   - `GET /api/me` returns 401 JSON when signed out
   - `GET /shop` returns the shop, `GET /help/shipping` returns 200
   - `/photos/women/dresses.jpg` returns an image

### Stripe webhook

After the first deploy, create a webhook endpoint in the Stripe dashboard:

- URL: `https://<your-domain>/api/stripe/webhook`
- Events: `checkout.session.completed`,
  `checkout.session.async_payment_succeeded`

Copy the signing secret into `STRIPE_WEBHOOK_SECRET` and redeploy (or update
the secret). The webhook marks an order paid even if the customer closes the
browser before returning from Stripe.

### Sign in with Freebuff

The Worker wraps every request with `@freebuff/auth`, so `/auth/freebuff/*` is
served by the same app. No extra server is needed. For local development, copy
`.dev.vars.example` to `.dev.vars` and fill in the development client ID and
`APP_ORIGIN=http://localhost:3000` (or the port Vite prints).

## 4. Deploy on a plain Cloudflare account (alternative)

You can deploy the same build to your own Cloudflare account with Wrangler:

1. Create the resources:
   ```sh
   bunx wrangler d1 create atelier-db
   bunx wrangler r2 bucket create atelier-files
   ```
2. Put the real database ID and bucket name into `wrangler.jsonc` (replace the
   local ones), and add an `assets.directory` of `./dist/client` so a direct
   Wrangler deploy can find the static files.
3. Set the secrets and variables:
   ```sh
   bunx wrangler secret put STRIPE_SECRET_KEY
   bunx wrangler secret put STRIPE_WEBHOOK_SECRET
   ```
   Set `APP_ORIGIN` and `FREEBUFF_CLIENT_ID` under `vars` in `wrangler.jsonc`.
4. Build, then deploy:
   ```sh
   bun run build
   bunx wrangler deploy
   ```
5. Point a Stripe webhook at `https://<your-worker-url>/api/stripe/webhook`.

The Freebuff sign-in wrapper expects the request origin to match `APP_ORIGIN`,
so set it to the final public URL (custom domain or workers.dev URL).

## 5. Custom domain

Add the domain in the Freebuff Sites dashboard and create the DNS record it
shows. Then update `APP_ORIGIN` to that domain (if it is not set
automatically) and redeploy so sign-in callbacks and Stripe return URLs use it.

## 6. Rollback

Every deploy is a build of a Git commit. To roll back, check out the earlier
commit, run `bun run build` and deploy again. Database tables are additive and
idempotent, so an older build keeps working.
