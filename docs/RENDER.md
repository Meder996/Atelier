# Deploy Atelier on Render for free

Render's free web service costs $0. It has no disk, and its local files are
lost when it sleeps or redeploys. So the shop keeps its data in a free Turso
database instead. Turso speaks SQLite, so the same tables and queries work.

| On Freebuff Sites / Cloudflare | On Render free |
| --- | --- |
| D1 database (`DB`) | Turso database |
| R2 bucket (`FILES`) | `files` table in Turso |
| Worker assets | `dist/client` served by the Node server |

The files for this are `backend/src/node.ts`, `backend/src/node/` and
`render.yaml`.

## What the free plans include

- **Render free web service:** $0, 512 MB memory, 750 instance hours a month.
  It sleeps after 15 minutes without traffic and wakes in about one minute.
  No persistent disk.
- **Turso free:** $0, no card, 100 databases, 5 GB storage, 500 million rows
  read and 10 million rows written a month. Enough for a small shop.

Render's free Postgres is not used because it expires 30 days after creation.

## 1. Make a free Turso database

1. Sign up at https://turso.tech (no card).
2. Create a database, for example `atelier`.
3. Copy its **URL** (starts with `libsql://`) and create a **database token**.
   The Turso dashboard shows both under the database's connect details.

## 2. Create the Render service

1. In Render, choose **New → Blueprint**.
2. Pick the `Meder996/Atelier` repo. Render reads `render.yaml`.
3. Apply the blueprint. The first deploy starts automatically.

## 3. Set the environment

Open the service → **Environment** and fill in:

| Name | Value |
| --- | --- |
| `TURSO_DATABASE_URL` | The `libsql://...` URL from Turso |
| `TURSO_AUTH_TOKEN` | The Turso database token |
| `STRIPE_SECRET_KEY` | Your Stripe secret key (`sk_live_...` or `sk_test_...`) |
| `STRIPE_WEBHOOK_SECRET` | The signing secret of the webhook below (`whsec_...`) |
| `APP_ORIGIN` | Leave empty to use `https://<service>.onrender.com`, or set your custom domain |
| `FREEBUFF_CLIENT_ID` | Optional, see the note below |

Save, then redeploy. Without the two Turso values the shop still runs, but
orders and photos are lost when the service restarts.

## 4. Stripe webhook

In the Stripe dashboard, add an endpoint:

```
https://<service>.onrender.com/api/stripe/webhook
```

Listen for `checkout.session.completed` and
`checkout.session.async_payment_succeeded`. Copy the signing secret into
`STRIPE_WEBHOOK_SECRET`, then redeploy.

## 5. Check it

- `https://<service>.onrender.com/api/health` returns `{"ok":true}`. The first
  request after a sleep can take about a minute.
- `/shop` shows the catalogue and `/photos/...` loads images.
- Create an account on `/account` with an email and password, sign out, sign
  in again.
- Add a photo on `/account`, then use Render → **Manual Deploy → Restart
  service**. After it wakes, the account and photo should still be there.
  This proves the data is in Turso, not on the lost disk.

## Sign in with Freebuff on Render

Email and password sign-in works on Render with no extra setup.

Sign in with Freebuff uses the Freebuff OIDC client that was made for the
Freebuff site. That client may only accept the Freebuff callback URL. If
Freebuff rejects the Render callback, leave `FREEBUFF_CLIENT_ID` empty:
customers then use email and password. To keep both methods, use the Freebuff
Sites deployment instead (see `docs/DEPLOY.md`).

## Custom domain

1. Render → service → **Settings → Custom Domains**, add the domain and the
   DNS record Render shows.
2. Set `APP_ORIGIN` to `https://your-domain` and redeploy, so cookies and the
   same-origin checks use the right address.
3. Update the Stripe webhook URL to the custom domain.

## Limits and notes

- The free service sleeps after 15 minutes without traffic. The next visitor
  waits about a minute. A paid service ($7/month) stays awake.
- Turso stores the database and customer photos. The `files` table holds the
  photo bytes, so there is no separate file service.
- Run it locally with `bun run build` then
  `DATA_DIR=.data APP_ORIGIN=http://localhost:3000 bun run start:render`.
  Add `TURSO_DATABASE_URL=file:.data/turso.db` to try the Turso code path
  without a Turso account.
- The Node server reads `PORT`, `DATA_DIR`, `APP_ORIGIN`,
  `RENDER_EXTERNAL_URL`, `TURSO_DATABASE_URL`, `TURSO_AUTH_TOKEN`,
  `FREEBUFF_CLIENT_ID`, `FREEBUFF_ISSUER`, `STRIPE_SECRET_KEY` and
  `STRIPE_WEBHOOK_SECRET`.
- Another free option is the existing Freebuff Sites deployment, which uses
  Cloudflare's free D1 and R2. It is already live.
