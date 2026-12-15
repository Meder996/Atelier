# Atelier: real-shop checklist

This is the checklist of what a shop needs to feel and work like a real shop,
with what Atelier has now.

## Done

**Catalogue and browsing**
- [x] 47 products for women, men and unisex, across 16 categories
- [x] Filters for department, category, size, colour and price, stored in the URL
- [x] Text search in the shop, combined with the filters
- [x] Sorting: featured, newest, price low to high, price high to low
- [x] Colourway photos and hover colour swap
- [x] Product pages with size, colour, quantity, details, fit, shipping notes,
      related pieces and a size-guide link
- [x] Mobile navigation, filter sheet, bag drawer and responsive layouts
- [x] Empty states for filters and bag
- [x] 404 page instead of silently redirecting
- [x] Per-page browser titles

**Buying**
- [x] Bag saved in the browser and kept across visits
- [x] Free-shipping progress bar and threshold ($150), $8 standard shipping
- [x] Checkout requires sign-in; bag lines include size and colour
- [x] Prices recalculated on the server from the catalogue
- [x] Stripe Checkout for payment (card data never touches the shop)
- [x] Stripe webhook with signature check marks orders paid
- [x] Order confirmation page that asks Stripe before showing "paid"
- [x] Same-origin check on state-changing requests
- [x] Request size limits and JSON errors for bad input
- [x] Render deploy files: `render.yaml`, free Node server with Turso or
      SQLite storage, `.node-version`, and `docs/RENDER.md`
- [x] Vercel deploy files: `api/index.ts`, `vercel.json`, and `docs/VERCEL.md`

**Accounts and data**
- [x] Create an account and sign in with email and password (salted PBKDF2
      hash, random session token stored as a hash, 30 day cookie)
- [x] Sign in with Freebuff (Google, GitHub or Apple)
- [x] Sign out of both kinds of account
- [x] One email has one customer account: a unique index on the lower-cased
      email refuses a second password sign-up, and a Freebuff sign-in with an
      existing email links to that customer instead of adding a row
- [x] Sign-in details saved in the database (name, email, last sign-in time)
- [x] Login throttled after 10 wrong passwords (10 minute wait)
- [ ] Password reset by email (needs an email sender; not built yet)
- [ ] Email address confirmation on sign-up (needs an email sender)
- [x] Account page with order history and paid / awaiting payment badges
- [x] Profile photo upload, replace and remove (R2, per-account folder,
      magic-byte type check, 4 MB limit)
- [x] One D1 database for orders, order lines, profiles, newsletter and
      contact messages; tables created on first use
- [x] Newsletter join form with subscriber count, stored in D1
- [x] Contact form stored in D1

**Trust and help**
- [x] Shipping, returns, size guide, contact, privacy and terms pages
- [x] Footer links go to real pages
- [x] Privacy page describes the data the app actually stores
- [x] API tests, typecheck and production build in the repo
- [x] Deploy guide for front end and backend together

## Still needs you or a new decision

These cannot be finished from code alone, or need an owner choice.

- [ ] **Stripe keys:** add `STRIPE_SECRET_KEY` and `STRIPE_WEBHOOK_SECRET` in
      Sites → Secrets for Production and Preview, then redeploy and make one
      real test payment.
- [ ] **Stripe webhook endpoint:** create it in the Stripe dashboard pointing at
      `/api/stripe/webhook` with the two checkout events.
- [ ] **Sign-in and photo check:** sign in once on the live site, place a test
      order and add/change/remove a profile photo. The builder has no Freebuff
      account session, so these signed-in paths are not checked end to end.
- [ ] **Custom domain:** finish the DNS record for `atelier.jo3.org`, then set
      `APP_ORIGIN` to it and redeploy.
- [ ] **Support email notification:** contact messages are saved in D1, but no
      email is sent and there is no owner inbox screen yet. Choose an email
      service (for example Resend) or add an owner-only messages view.
- [ ] **Order fulfilment:** orders have `pending` and `paid`. Marking orders
      shipped and adding tracking numbers needs an owner-only admin screen.
- [ ] **Stock counts:** there is no inventory limit yet; every piece can be
      ordered in any quantity. Add stock per size/colour if you need it.
- [ ] **Order confirmation emails:** Stripe sends its own receipt if enabled in
      Stripe; the shop itself does not send email yet.
- [ ] **Legal review:** privacy and terms text is written for how the app works
      today, but a real business should have it reviewed and add its legal
      entity name and address.
- [ ] **Analytics / monitoring:** none is installed on purpose. Add only if you
      want it, and update the privacy page if you do.
- [ ] **Photo rights:** all shop images were generated for this project. If you
      replace them with real photos, use ones you own or have licensed.
- [ ] **Real catalogue details:** prices, materials and the about-page numbers
      are demo content. Check them before selling.
