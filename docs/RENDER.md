# Deploy Atelier on Render

Render runs the shop as a normal Node web service. The same Hono app is used,
with two swaps:

| On Freebuff Sites / Cloudflare | On Render |
| --- | --- |
| D1 database (`DB`) | SQLite file in `DATA_DIR` |
| R2 bucket (`FILES`) | folder in `DATA_DIR` |
| Worker assets | `dist/client` served by the Node server |

The files for this are `backend/src/node.ts`, `backend/src/node/` and
`render.yaml`.

## 1. Push the repo

The repo is https://github.com/Meder996/Atelier. Render deploys from `main`.

## 2. Create the service

1. In Render, choose **New → Blueprint**.
2. Pick the `Meder996/Atelier` repo. Render reads `render.yaml`.
3. Apply the blueprint. The first deploy starts automatically.

The blueprint uses the **Starter** plan because the shop needs a persistent
disk for the database and customer photos. A free service has no disk, so
orders and photos would be lost on each deploy. To try it on the free plan,
remove the `disk:` block and set `plan: free`, and accept that data is
temporary.

## 3. Set the secrets

Open the service → **Environment** and fill in:

| Name | Value |
| --- | --- |
| `APP_ORIGIN` | Leave empty to use `https://<service>.onrender.com`, or set your custom domain |
| `STRIPE_SECRET_KEY` | Your Stripe secret key (`sk_live_...` or `sk_test_...`) |
| `STRIPE_WEBHOOK_SECRET` | The signing secret of the webhook below (`whsec_...`) |
| `FREEBUFF_CLIENT_ID` | Optional, see the note below |

`DATA_DIR` is set to `/var/data` by the blueprint. Do not change it unless you
also change the disk mount path.

## 4. Stripe webhook

In the Stripe dashboard, add an endpoint:

```
https://<service>.onrender.com/api/stripe/webhook
```

Listen for `checkout.session.completed` and
`checkout.session.async_payment_succeeded`. Copy the signing secret into
`STRIPE_WEBHOOK_SECRET`, then redeploy.

## 5. Check it

- `https://<service>.onrender.com/api/health` returns `{"ok":true}`.
- `/shop` shows the catalogue and `/photos/...` loads images.
- Create an account on `/account` with an email and password, sign out, sign
  in again.
- Add a photo on `/account`, then redeploy and check the photo is still there
  (this proves the disk is mounted).

## Sign in with Freebuff on Render

Email and password sign-in works on Render with no extra setup.

Sign in with Freebuff uses the Freebuff OIDC client that was made for the
Freebuff site. That client may only accept the Freebuff callback URL. If
Freebuff rejects the Render callback, leave `FREEBUFF_CLIENT_ID` empty: the
Freebuff button then does nothing useful, and customers use email and
password. To keep both methods, use the Freebuff Sites deployment instead
(see `docs/DEPLOY.md`).

## Custom domain

1. Render → service → **Settings → Custom Domains**, add the domain and the
   DNS record Render shows.
2. Set `APP_ORIGIN` to `https://your-domain` and redeploy, so cookies and the
   same-origin checks use the right address.
3. Update the Stripe webhook URL to the custom domain.

## Notes

- The SQLite file is `DATA_DIR/atelier.sqlite`; uploads are in
  `DATA_DIR/uploads`. Back up the disk from Render if you need a copy.
- The Node server reads `PORT`, `DATA_DIR`, `APP_ORIGIN`,
  `RENDER_EXTERNAL_URL`, `FREEBUFF_CLIENT_ID`, `FREEBUFF_ISSUER`,
  `STRIPE_SECRET_KEY` and `STRIPE_WEBHOOK_SECRET`.
- Run it locally with `bun run build` then
  `DATA_DIR=.data APP_ORIGIN=http://localhost:3000 bun run start:render`.
