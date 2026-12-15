import { createFreebuffAuth, isSameOriginRequest, type FreebuffAuth, type FreebuffUser } from '@freebuff/auth'
import { Hono } from 'hono'
import { bodyLimit } from 'hono/body-limit'

import { bySlug, FREE_SHIPPING_AT } from '../../shared/products'
import {
  clearAvatar,
  countSubscribers,
  getAvatar,
  getOrderByReference,
  listOrders,
  markOrderPaid,
  saveAvatar,
  saveCustomer,
  saveMessage,
  saveOrder,
  saveSubscriber,
  type StoredLine,
} from './db'
import { avatarPrefix, imageType, MAX_AVATAR_BYTES } from './files'
import { createCheckoutSession, retrieveCheckoutSession, verifyStripeSignature } from './stripe'

// The Worker in front of the storefront. The catalogue is static data shipped
// with the app; orders, profiles and the mailing list are stored in D1, photos
// in R2, and accounts come from Sign in with Freebuff.
type Env = {
  ASSETS: Fetcher
  DB: D1Database
  FILES: R2Bucket
  FREEBUFF_CLIENT_ID: string
  FREEBUFF_ISSUER?: string
  APP_ORIGIN: string
  STRIPE_SECRET_KEY?: string
  STRIPE_WEBHOOK_SECRET?: string
}

const SHIPPING_CENTS = 800
const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

// One auth instance per isolate caches discovery and signing keys.
let auth: FreebuffAuth | undefined
let wrapped: ((request: Request, env: Env) => Promise<Response>) | undefined

function authFor(env: Env) {
  auth ??= createFreebuffAuth({
    clientId: env.FREEBUFF_CLIENT_ID,
    issuer: env.FREEBUFF_ISSUER,
    baseUrl: env.APP_ORIGIN,
    // Only ever honoured for loopback origins; production stays https.
    allowInsecureLocalhost: env.APP_ORIGIN.startsWith('http://'),
  })
  return auth
}

async function currentUser(request: Request): Promise<FreebuffUser | null> {
  if (!auth) return null
  return auth.getUser(request)
}

export const app = new Hono<{ Bindings: Env; Variables: { user: FreebuffUser | null } }>()

const smallBody = bodyLimit({ maxSize: 16 * 1024, onError: (c) => c.json({ error: 'Request is too large.' }, 413) })

// JSON endpoints stay small; the photo upload gets its own, larger limit.
app.use('/api/*', (c, next) => (c.req.path === '/api/me/avatar' ? next() : smallBody(c, next)))

// Every API request starts by reading the signed-in customer. A signed-in
// account is saved to D1 on the way through, with one row per Freebuff `sub`,
// so the same account is never registered twice. The user is put on the
// request context so each route does not check the session again.
app.use('/api/*', async (c, next) => {
  const user = await currentUser(c.req.raw)
  c.set('user', user)
  if (user && c.env?.DB) {
    try {
      await saveCustomer(c.env.DB, user)
    } catch (error) {
      // A storage hiccup must not lock a customer out of the shop.
      console.error('customer sign-in save failed', error instanceof Error ? error.message : error)
    }
  }
  await next()
})

app.get('/api/health', (c) => c.json({ ok: true }))

app.get('/api/me', async (c) => {
  const user = c.get('user')
  c.header('Cache-Control', 'private, no-store')
  return user ? c.json({ user }) : c.json({ error: 'Sign in required.' }, 401)
})

// The signed-in customer's own orders. Ownership comes from the session, never
// from anything the browser can send.
app.get('/api/orders', async (c) => {
  const user = c.get('user')
  c.header('Cache-Control', 'private, no-store')
  if (!user) return c.json({ error: 'Sign in to see your orders.' }, 401)
  const orders = await listOrders(c.env.DB, user.sub)
  return c.json({ orders })
})

app.post('/api/orders', async (c) => {
  const order = await c.req.json<{ email?: unknown; items?: unknown }>().catch(() => null)
  if (typeof order?.email !== 'string' || !emailPattern.test(order.email)) return c.json({ error: 'Enter a valid email address.' }, 400)
  if (!Array.isArray(order.items) || !order.items.length || order.items.length > 100) return c.json({ error: 'Add between 1 and 100 items to your bag.' }, 400)

  const lines: StoredLine[] = []
  for (const item of order.items as Record<string, unknown>[]) {
    if (!item || typeof item.id !== 'string') return c.json({ error: 'Check the items in your bag.' }, 400)
    if (!Number.isInteger(item.quantity) || (item.quantity as number) < 1 || (item.quantity as number) > 99) return c.json({ error: 'Check the quantities in your bag.' }, 400)
    const product = bySlug(item.id)
    if (!product) return c.json({ error: `We no longer stock one of those pieces.` }, 400)
    const quantity = item.quantity as number
    // Sizes and colours are display data; the price always comes from the catalogue.
    lines.push({
      slug: product.slug,
      name: product.name,
      size: typeof item.size === 'string' ? item.size.slice(0, 40) : null,
      colour: typeof item.color === 'string' ? item.color.slice(0, 40) : null,
      quantity,
      unitPriceCents: product.price * 100,
    })
  }

  if (!isSameOriginRequest(c.req.raw, c.env.APP_ORIGIN)) return c.json({ error: 'Request blocked.' }, 403)

  const user = c.get('user')
  if (!user) return c.json({ error: 'Sign in to place your order.' }, 401)

  const secret = c.env.STRIPE_SECRET_KEY
  if (!secret) return c.json({ error: 'Payments are not configured yet. Add STRIPE_SECRET_KEY to this site.' }, 503)

  const subtotalCents = lines.reduce((sum, line) => sum + line.unitPriceCents * line.quantity, 0)
  const shippingCents = subtotalCents >= FREE_SHIPPING_AT * 100 ? 0 : SHIPPING_CENTS
  const id = crypto.randomUUID()
  const reference = `AT-${id.replace(/-/g, '').slice(0, 6).toUpperCase()}`

  let session
  try {
    session = await createCheckoutSession(secret, {
      reference,
      orderId: id,
      userId: user.sub,
      email: order.email,
      origin: c.env.APP_ORIGIN,
      shippingCents,
      lines: lines.map((line) => ({
        name: line.name,
        description: [line.size, line.colour].filter(Boolean).join(' · ') || undefined,
        unitAmountCents: line.unitPriceCents,
        quantity: line.quantity,
      })),
    })
  } catch (error) {
    console.error('checkout session failed', error instanceof Error ? error.message : error)
    return c.json({ error: 'Could not start the payment. Please try again.' }, 502)
  }
  if (!session.url) return c.json({ error: 'Could not start the payment. Please try again.' }, 502)

  // Saved only after Stripe accepted the session, so no orphan pending orders.
  await saveOrder(c.env.DB, {
    id,
    reference,
    userId: user.sub,
    email: order.email,
    subtotalCents,
    shippingCents,
    totalCents: subtotalCents + shippingCents,
    items: lines,
    status: 'pending',
  })

  c.header('Cache-Control', 'private, no-store')
  return c.json({ reference, url: session.url, total: (subtotalCents + shippingCents) / 100 }, 201)
})

// Returning from Stripe: verify the session with Stripe itself, then mark the
// customer's order paid. The browser cannot claim payment on its own.
app.get('/api/orders/confirm', async (c) => {
  const user = c.get('user')
  c.header('Cache-Control', 'private, no-store')
  if (!user) return c.json({ error: 'Sign in required.' }, 401)
  const sessionId = c.req.query('session_id')
  if (!sessionId) return c.json({ error: 'Missing payment session.' }, 400)
  const secret = c.env.STRIPE_SECRET_KEY
  if (!secret) return c.json({ error: 'Payments are not configured yet.' }, 503)

  const session = await retrieveCheckoutSession(secret, sessionId).catch((error: unknown) => {
    console.error('checkout retrieve failed', error instanceof Error ? error.message : error)
    return null
  })
  if (!session) return c.json({ error: 'Could not verify the payment.' }, 502)

  const reference = session.metadata?.order_reference ?? session.client_reference_id ?? ''
  if (!reference) return c.json({ error: 'Order not found.' }, 404)
  const order = await getOrderByReference(c.env.DB, user.sub, reference)
  if (!order) return c.json({ error: 'Order not found.' }, 404)

  const paid = session.payment_status === 'paid'
  if (paid && order.status !== 'paid') await markOrderPaid(c.env.DB, user.sub, reference)
  return c.json({ order: { ...order, status: paid ? 'paid' : order.status }, paid })
})

// Customer photo. The bytes are checked, kept in R2 under a per-account folder
// and pointed at by a row in D1; the old object is removed on replacement.
app.get('/api/me/avatar', async (c) => {
  const user = c.get('user')
  c.header('Cache-Control', 'private, no-store')
  if (!user) return c.json({ error: 'Sign in required.' }, 401)
  const avatar = await getAvatar(c.env.DB, user.sub)
  if (!avatar) return c.json({ error: 'No photo yet.' }, 404)
  const object = await c.env.FILES.get(avatar.key)
  if (!object) return c.json({ error: 'No photo yet.' }, 404)
  return new Response(object.body, {
    headers: {
      'Content-Type': avatar.type,
      'Cache-Control': 'private, max-age=60',
      'X-Content-Type-Options': 'nosniff',
      'Content-Disposition': 'inline',
    },
  })
})

app.post('/api/me/avatar', async (c) => {
  const user = c.get('user')
  c.header('Cache-Control', 'private, no-store')
  if (!user) return c.json({ error: 'Sign in to add a photo.' }, 401)
  if (!isSameOriginRequest(c.req.raw, c.env.APP_ORIGIN)) return c.json({ error: 'Request blocked.' }, 403)

  const declared = Number(c.req.header('content-length') ?? '0')
  if (declared > MAX_AVATAR_BYTES) return c.json({ error: 'Choose a photo under 4 MB.' }, 413)
  const bytes = new Uint8Array(await c.req.arrayBuffer())
  if (!bytes.length) return c.json({ error: 'Choose a photo to upload.' }, 400)
  if (bytes.length > MAX_AVATAR_BYTES) return c.json({ error: 'Choose a photo under 4 MB.' }, 413)

  const type = imageType(bytes)
  if (!type) return c.json({ error: 'Use a JPEG, PNG or WebP photo.' }, 415)

  const key = `${await avatarPrefix(user.sub)}/${crypto.randomUUID()}.${type.ext}`
  await c.env.FILES.put(key, bytes, { httpMetadata: { contentType: type.type, cacheControl: 'private, max-age=60' } })
  const replaced = await saveAvatar(c.env.DB, user.sub, key, type.type)
  if (replaced && replaced !== key) await c.env.FILES.delete(replaced).catch(() => undefined)
  return c.json({ ok: true })
})

app.delete('/api/me/avatar', async (c) => {
  const user = c.get('user')
  c.header('Cache-Control', 'private, no-store')
  if (!user) return c.json({ error: 'Sign in required.' }, 401)
  if (!isSameOriginRequest(c.req.raw, c.env.APP_ORIGIN)) return c.json({ error: 'Request blocked.' }, 403)
  const removed = await clearAvatar(c.env.DB, user.sub)
  if (removed) await c.env.FILES.delete(removed).catch(() => undefined)
  return c.json({ ok: true })
})

// Contact page messages. They are kept in D1 with the sender's email so the
// shop can reply; nothing is sent to third parties.
app.post('/api/contact', async (c) => {
  const body = await c.req.json<{ name?: unknown; email?: unknown; message?: unknown }>().catch(() => null)
  if (typeof body?.email !== 'string' || !emailPattern.test(body.email)) return c.json({ error: 'Enter a valid email address.' }, 400)
  if (typeof body?.message !== 'string' || body.message.trim().length < 10) return c.json({ error: 'Write a message of at least 10 characters.' }, 400)
  if (body.message.length > 4000) return c.json({ error: 'Keep your message under 4000 characters.' }, 400)
  if (body.name !== undefined && (typeof body.name !== 'string' || body.name.length > 120)) return c.json({ error: 'Check your name.' }, 400)
  if (!isSameOriginRequest(c.req.raw, c.env.APP_ORIGIN)) return c.json({ error: 'Request blocked.' }, 403)

  const user = c.get('user')
  await saveMessage(c.env.DB, {
    id: crypto.randomUUID(),
    userId: user?.sub ?? null,
    name: typeof body.name === 'string' && body.name.trim() ? body.name.trim() : null,
    email: body.email.trim().toLowerCase(),
    body: body.message.trim(),
  })
  return c.json({ ok: true }, 201)
})

// The mailing list lives in D1, like orders and profiles.
app.get('/api/newsletter', async (c) => {
  try {
    const subscribers = await countSubscribers(c.env.DB)
    c.header('Cache-Control', 'public, max-age=60')
    return c.json({ subscribers })
  } catch (error) {
    console.error('newsletter count failed', error instanceof Error ? error.message : error)
    return c.json({ error: 'Could not load the mailing list.' }, 503)
  }
})

app.post('/api/newsletter', async (c) => {
  const body = await c.req.json<{ email?: unknown }>().catch(() => null)
  if (typeof body?.email !== 'string' || !emailPattern.test(body.email)) return c.json({ error: 'Enter a valid email address.' }, 400)
  if (!isSameOriginRequest(c.req.raw, c.env.APP_ORIGIN)) return c.json({ error: 'Request blocked.' }, 403)
  try {
    await saveSubscriber(c.env.DB, body.email)
  } catch (error) {
    console.error('newsletter signup failed', error instanceof Error ? error.message : error)
    return c.json({ error: 'Could not add you to the list. Please try again.' }, 503)
  }
  return c.json({ ok: true }, 201)
})

// Stripe calls this after a payment settles, so an order is marked paid even if
// the customer closes the tab before returning to the shop.
app.post('/api/stripe/webhook', async (c) => {
  const secret = c.env.STRIPE_WEBHOOK_SECRET
  if (!secret) return c.json({ error: 'Webhook is not configured.' }, 503)

  // The raw body is what Stripe signed; parse it only after verifying.
  const payload = await c.req.text()
  if (!(await verifyStripeSignature(payload, c.req.header('stripe-signature'), secret))) return c.json({ error: 'Invalid signature.' }, 400)

  let event: { type?: string; data?: { object?: { payment_status?: string; metadata?: Record<string, string> } } }
  try {
    event = JSON.parse(payload)
  } catch {
    return c.json({ error: 'Invalid payload.' }, 400)
  }

  const type = event.type ?? ''
  if (type === 'checkout.session.completed' || type === 'checkout.session.async_payment_succeeded') {
    const session = event.data?.object
    const reference = session?.metadata?.order_reference
    const userId = session?.metadata?.user_sub
    if (session?.payment_status === 'paid' && reference && userId) await markOrderPaid(c.env.DB, userId, reference)
  }

  return c.json({ received: true })
})

app.all('/api/*', (c) => c.json({ error: 'Not found.' }, 404))

app.all('*', (c) => c.env.ASSETS.fetch(c.req.raw))

export default {
  fetch(request: Request, env: Env) {
    // Sign in with Freebuff serves /auth/freebuff/* before the app sees anything.
    wrapped ??= authFor(env).wrap((req: Request, bound: Env) => app.fetch(req, bound))
    return wrapped(request, env)
  },
}
