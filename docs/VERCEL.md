# Deploy Atelier on Vercel

Vercel's free Hobby plan can host the shop. Vercel serves the built website
from its network and runs the API as a serverless function. Functions have no
disk, so the data goes to a free Turso database, the same one used for the free
Render setup.

| Part | Where it runs on Vercel |
| --- | --- |
| Website (`dist/client`) | Vercel static files |
| API (`/api/*`, `/auth/freebuff/*`) | `api/index.ts` function |
| Database and customer photos | Turso |

The files for this are `api/index.ts` and `vercel.json`.

## 1. Make a free Turso database

1. Sign up at https://turso.tech (no card).
2. Create a database, for example `atelier`.
3. Copy its **URL** (starts with `libsql://`) and create a **database token**.

## 2. Import the repo in Vercel

1. In Vercel, choose **Add New → Project**.
2. Import `Meder996/Atelier`.
3. Framework preset: **Other**. Vercel reads `vercel.json`, so the build
   command is `npm run build` and the output folder is `dist/client`.
4. Before the first deploy, open **Environment Variables** and add:

| Name | Value |
| --- | --- |
| `TURSO_DATABASE_URL` | The `libsql://...` URL from Turso |
| `TURSO_AUTH_TOKEN` | The Turso database token |
| `STRIPE_SECRET_KEY` | Your Stripe secret key (`sk_live_...` or `sk_test_...`) |
| `STRIPE_WEBHOOK_SECRET` | The signing secret of the webhook below (`whsec_...`) |
| `APP_ORIGIN` | Optional. Set `https://your-domain` after adding a custom domain |
| `FREEBUFF_CLIENT_ID` | Optional, see the note below |

5. Deploy.

## 3. Stripe webhook

In the Stripe dashboard, add an endpoint:

```
https://<project>.vercel.app/api/stripe/webhook
```

Listen for `checkout.session.completed` and
`checkout.session.async_payment_succeeded`. Copy the signing secret into
`STRIPE_WEBHOOK_SECRET` in Vercel, then redeploy.

## 4. Check it

- `https://<project>.vercel.app/api/health` returns `{"ok":true}`.
- `/shop` shows the catalogue and `/photos/...` loads images.
- Create an account on `/account` with an email and password, sign out, sign
  in again.
- Add a photo on `/account`, then redeploy from Vercel. The account and photo
  should still be there, because they are in Turso.

## Troubleshooting

**The API says `FUNCTION_INVOCATION_FAILED` or "could not start"**

- Open Vercel → project → **Settings → Environment Variables**.
- `TURSO_DATABASE_URL` must start with `libsql://` (copy it from the Turso
  dashboard). Remove any quotes or spaces around the value.
- `TURSO_AUTH_TOKEN` must be a token from the same Turso database.
- Redeploy after changing any variable. Vercel only reads them on a new
  deployment.
- Check the function logs in Vercel → project → **Logs** for the exact error.

After a redeploy, the sign-in form shows this same message on the page instead
of `[object Object]`.

## Sign in with Freebuff on Vercel

Email and password sign-in works with no extra setup.

Sign in with Freebuff uses the Freebuff OIDC client that was made for the
Freebuff site. That client may only accept the Freebuff callback URL. If
Freebuff rejects the Vercel callback, leave `FREEBUFF_CLIENT_ID` empty and use
email and password. To keep both methods, use the Freebuff Sites deployment
(see `docs/DEPLOY.md`).

## Custom domain

1. Vercel → project → **Settings → Domains**, add the domain and the DNS
   record Vercel shows.
2. Set `APP_ORIGIN` to `https://your-domain` and redeploy, so cookies and the
   same-origin checks use the right address.
3. Update the Stripe webhook URL to the custom domain.

## Limits and notes

- The Hobby plan is free for personal projects. Check the current limits on
  https://vercel.com/pricing.
- Serverless functions have a time limit. The config allows 30 seconds, which
  is enough for Stripe calls and photo uploads.
- Turso stores the database and the customer photos, so there is no separate
  file service.
- To run the function locally, install the Vercel CLI and run `vercel dev`
  with the same environment variables. Or run the Node server with
  `bun run build` and `bun run start:render`.
- The function reads `TURSO_DATABASE_URL`, `TURSO_AUTH_TOKEN`, `APP_ORIGIN`,
  `VERCEL_URL`, `FREEBUFF_CLIENT_ID`, `FREEBUFF_ISSUER`,
  `STRIPE_SECRET_KEY` and `STRIPE_WEBHOOK_SECRET`.
