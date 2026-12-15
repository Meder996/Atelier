// Orders, customer photo pointers and the mailing list live in D1. The schema
// is created on first use, idempotently, so a fresh database works without a
// manual step.
export interface StoredLine {
  slug: string
  name: string
  size: string | null
  colour: string | null
  quantity: number
  unitPriceCents: number
}

export interface StoredOrder {
  reference: string
  status: string
  subtotalCents: number
  shippingCents: number
  totalCents: number
  currency: string
  createdAt: string
  items: StoredLine[]
}

// D1's exec() splits on newlines, so each statement is sent separately and
// batched instead. Every statement is idempotent.
const schema: string[] = [
  `CREATE TABLE IF NOT EXISTS orders (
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
  )`,
  `CREATE INDEX IF NOT EXISTS orders_by_user ON orders (user_id, created_at DESC)`,
  `CREATE TABLE IF NOT EXISTS order_items (
    order_id TEXT NOT NULL,
    product_slug TEXT NOT NULL,
    product_name TEXT NOT NULL,
    size TEXT,
    colour TEXT,
    quantity INTEGER NOT NULL,
    unit_price_cents INTEGER NOT NULL
  )`,
  `CREATE INDEX IF NOT EXISTS order_items_by_order ON order_items (order_id)`,
  // The photo itself is an R2 object; this row only points at it.
  `CREATE TABLE IF NOT EXISTS profiles (
    user_id TEXT PRIMARY KEY,
    avatar_key TEXT,
    avatar_type TEXT,
    updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
  )`,
  `CREATE TABLE IF NOT EXISTS newsletter_subscribers (
    email TEXT PRIMARY KEY,
    created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
  )`,
  // One row per customer. Freebuff sign-ins keep the Freebuff `sub` as the
  // key; password sign-ups get a `usr_...` key.
  `CREATE TABLE IF NOT EXISTS customers (
    user_id TEXT PRIMARY KEY,
    email TEXT,
    name TEXT,
    picture TEXT,
    created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
    last_sign_in_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
  )`,
  // One customer per lower-cased email. Freebuff sign-ins that arrive with an
  // email already in this table are linked to that row, never inserted again.
  `CREATE UNIQUE INDEX IF NOT EXISTS customers_email_unique ON customers (lower(email)) WHERE email IS NOT NULL`,
  // Email and password logins. The password is stored only as a salted hash.
  `CREATE TABLE IF NOT EXISTS password_logins (
    user_id TEXT PRIMARY KEY,
    password_hash TEXT NOT NULL,
    created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
  )`,
  // Maps a sign-in identity (Freebuff `sub` or password email) to a customer.
  `CREATE TABLE IF NOT EXISTS logins (
    method TEXT NOT NULL,
    subject TEXT NOT NULL,
    user_id TEXT NOT NULL,
    created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
    PRIMARY KEY (method, subject)
  )`,
  // Password sign-in sessions. Only a hash of the cookie token is stored.
  `CREATE TABLE IF NOT EXISTS sessions (
    token_hash TEXT PRIMARY KEY,
    user_id TEXT NOT NULL,
    expires_at INTEGER NOT NULL
  )`,
  // Messages sent from the contact page. A signed-in customer's `sub` is kept
  // with the message so support can see who wrote in.
  `CREATE TABLE IF NOT EXISTS messages (
    id TEXT PRIMARY KEY,
    user_id TEXT,
    name TEXT,
    email TEXT NOT NULL,
    body TEXT NOT NULL,
    created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
  )`,
]

let ready: Promise<void> | undefined

export function ensureSchema(db: D1Database): Promise<void> {
  ready ??= db
    .batch(schema.map((statement) => db.prepare(statement)))
    .then(
      () => undefined,
      (error) => {
        ready = undefined
        throw error
      },
    )
  return ready
}

export interface NewOrder {
  id: string
  reference: string
  userId: string
  email: string
  subtotalCents: number
  shippingCents: number
  totalCents: number
  items: StoredLine[]
  status?: string
}

export async function saveOrder(db: D1Database, order: NewOrder): Promise<void> {
  await ensureSchema(db)
  await db
    .prepare(
      `INSERT INTO orders (id, reference, user_id, email, subtotal_cents, shipping_cents, total_cents, status)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    )
    .bind(order.id, order.reference, order.userId, order.email, order.subtotalCents, order.shippingCents, order.totalCents, order.status ?? 'pending')
    .run()
  if (!order.items.length) return
  await db.batch(
    order.items.map((line) =>
      db
        .prepare(
          `INSERT INTO order_items (order_id, product_slug, product_name, size, colour, quantity, unit_price_cents)
           VALUES (?, ?, ?, ?, ?, ?, ?)`,
        )
        .bind(order.id, line.slug, line.name, line.size, line.colour, line.quantity, line.unitPriceCents),
    ),
  )
}

export async function listOrders(db: D1Database, userId: string, limit = 50): Promise<StoredOrder[]> {
  await ensureSchema(db)
  const orders = await db
    .prepare(`SELECT id, reference, status, subtotal_cents, shipping_cents, total_cents, currency, created_at FROM orders WHERE user_id = ? ORDER BY created_at DESC LIMIT ?`)
    .bind(userId, limit)
    .all<{
      id: string
      reference: string
      status: string
      subtotal_cents: number
      shipping_cents: number
      total_cents: number
      currency: string
      created_at: string
    }>()
  const rows = orders.results ?? []
  if (!rows.length) return []

  const items = await db
    .prepare(
      `SELECT order_id, product_slug, product_name, size, colour, quantity, unit_price_cents
       FROM order_items WHERE order_id IN (${rows.map(() => '?').join(',')})`,
    )
    .bind(...rows.map((row) => row.id))
    .all<{
      order_id: string
      product_slug: string
      product_name: string
      size: string | null
      colour: string | null
      quantity: number
      unit_price_cents: number
    }>()

  const byOrder = new Map<string, StoredLine[]>()
  for (const line of items.results ?? []) {
    const list = byOrder.get(line.order_id) ?? []
    list.push({
      slug: line.product_slug,
      name: line.product_name,
      size: line.size,
      colour: line.colour,
      quantity: line.quantity,
      unitPriceCents: line.unit_price_cents,
    })
    byOrder.set(line.order_id, list)
  }

  return rows.map((row) => ({
    reference: row.reference,
    status: row.status,
    subtotalCents: row.subtotal_cents,
    shippingCents: row.shipping_cents,
    totalCents: row.total_cents,
    currency: row.currency,
    createdAt: row.created_at,
    items: byOrder.get(row.id) ?? [],
  }))
}

export async function getOrderByReference(db: D1Database, userId: string, reference: string): Promise<StoredOrder | null> {
  await ensureSchema(db)
  const row = await db
    .prepare(
      `SELECT id, reference, status, subtotal_cents, shipping_cents, total_cents, currency, created_at
       FROM orders WHERE user_id = ? AND reference = ?`,
    )
    .bind(userId, reference)
    .first<{
      id: string
      reference: string
      status: string
      subtotal_cents: number
      shipping_cents: number
      total_cents: number
      currency: string
      created_at: string
    }>()
  if (!row) return null

  const items = await db
    .prepare(
      `SELECT product_slug, product_name, size, colour, quantity, unit_price_cents
       FROM order_items WHERE order_id = ?`,
    )
    .bind(row.id)
    .all<{ product_slug: string; product_name: string; size: string | null; colour: string | null; quantity: number; unit_price_cents: number }>()

  return {
    reference: row.reference,
    status: row.status,
    subtotalCents: row.subtotal_cents,
    shippingCents: row.shipping_cents,
    totalCents: row.total_cents,
    currency: row.currency,
    createdAt: row.created_at,
    items: (items.results ?? []).map((line) => ({
      slug: line.product_slug,
      name: line.product_name,
      size: line.size,
      colour: line.colour,
      quantity: line.quantity,
      unitPriceCents: line.unit_price_cents,
    })),
  }
}

export async function markOrderPaid(db: D1Database, userId: string, reference: string): Promise<void> {
  await ensureSchema(db)
  await db.prepare(`UPDATE orders SET status = 'paid' WHERE user_id = ? AND reference = ?`).bind(userId, reference).run()
}

export interface StoredAvatar {
  key: string
  type: string
  updatedAt: string
}

export async function getAvatar(db: D1Database, userId: string): Promise<StoredAvatar | null> {
  await ensureSchema(db)
  const row = await db
    .prepare('SELECT avatar_key, avatar_type, updated_at FROM profiles WHERE user_id = ?')
    .bind(userId)
    .first<{ avatar_key: string | null; avatar_type: string | null; updated_at: string }>()
  if (!row?.avatar_key) return null
  return { key: row.avatar_key, type: row.avatar_type ?? 'application/octet-stream', updatedAt: row.updated_at }
}

// Returns the key that was replaced, so the caller can delete the old object.
export async function saveAvatar(db: D1Database, userId: string, key: string, type: string): Promise<string | null> {
  await ensureSchema(db)
  const previous = await getAvatar(db, userId)
  await db
    .prepare(
      `INSERT INTO profiles (user_id, avatar_key, avatar_type, updated_at)
       VALUES (?, ?, ?, strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
       ON CONFLICT(user_id) DO UPDATE SET avatar_key = excluded.avatar_key, avatar_type = excluded.avatar_type, updated_at = excluded.updated_at`,
    )
    .bind(userId, key, type)
    .run()
  return previous?.key ?? null
}

export async function clearAvatar(db: D1Database, userId: string): Promise<string | null> {
  await ensureSchema(db)
  const previous = await getAvatar(db, userId)
  await db.prepare('DELETE FROM profiles WHERE user_id = ?').bind(userId).run()
  return previous?.key ?? null
}

// The fit letter mailing list. Emails are stored lower-case so the same address
// cannot join twice with different capitals.
export async function saveSubscriber(db: D1Database, email: string): Promise<void> {
  await ensureSchema(db)
  await db.prepare('INSERT INTO newsletter_subscribers (email) VALUES (?) ON CONFLICT(email) DO NOTHING').bind(email.toLowerCase()).run()
}

export async function countSubscribers(db: D1Database): Promise<number> {
  await ensureSchema(db)
  const row = await db.prepare('SELECT COUNT(*) AS count FROM newsletter_subscribers').first<{ count: number }>()
  return row?.count ?? 0
}

export interface SignedInUser {
  sub: string
  email?: string
  name?: string
  picture?: string
}

export interface CustomerUser {
  sub: string
  email?: string
  name?: string
  picture?: string
}

function cleanEmail(value: string | null | undefined): string | null {
  const email = value?.trim().toLowerCase()
  return email ? email : null
}

export async function findCustomerIdByEmail(db: D1Database, email: string): Promise<string | null> {
  await ensureSchema(db)
  const row = await db
    .prepare('SELECT user_id FROM customers WHERE lower(email) = ?')
    .bind(cleanEmail(email))
    .first<{ user_id: string }>()
  return row?.user_id ?? null
}

// Resolves a Freebuff sign-in to a customer row and returns that row's id.
//   - A known Freebuff account maps to the same customer every time.
//   - A new Freebuff account with an email that already has a customer is
//     linked to that customer, so one email never has two accounts.
//   - Any other new account gets the Freebuff `sub` as its customer id.
export async function resolveFreebuffCustomer(db: D1Database, user: SignedInUser): Promise<string> {
  await ensureSchema(db)
  const email = cleanEmail(user.email)
  const linked = await db
    .prepare('SELECT user_id FROM logins WHERE method = ? AND subject = ?')
    .bind('freebuff', user.sub)
    .first<{ user_id: string }>()

  let userId = linked?.user_id ?? null
  if (!userId) {
    let candidate = (email ? await findCustomerIdByEmail(db, email) : null) ?? user.sub
    if (candidate === user.sub) {
      try {
        await db
          .prepare(
            `INSERT INTO customers (user_id, email, name, picture) VALUES (?, ?, ?, ?)
             ON CONFLICT(user_id) DO NOTHING`,
          )
          .bind(candidate, email, user.name ?? null, user.picture ?? null)
          .run()
      } catch (error) {
        // A concurrent sign-up may have claimed this email first. Link to it.
        const existing = email ? await findCustomerIdByEmail(db, email) : null
        if (!existing) throw error
        candidate = existing
      }
    }
    userId = candidate
    await db
      .prepare(`INSERT INTO logins (method, subject, user_id) VALUES ('freebuff', ?, ?) ON CONFLICT(method, subject) DO NOTHING`)
      .bind(user.sub, userId)
      .run()
    // First Freebuff sign-in for an existing email account: keep anything
    // already stored under the raw Freebuff id with the same customer.
    if (userId !== user.sub) {
      await db
        .batch([
          db.prepare('UPDATE orders SET user_id = ? WHERE user_id = ?').bind(userId, user.sub),
          db.prepare('UPDATE profiles SET user_id = ? WHERE user_id = ?').bind(userId, user.sub),
          db.prepare('DELETE FROM customers WHERE user_id = ?').bind(user.sub),
        ])
        .catch(() => undefined)
    }
  }

  await db
    .prepare(
      `UPDATE customers SET name = COALESCE(?, name), picture = COALESCE(?, picture),
         last_sign_in_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
       WHERE user_id = ?`,
    )
    .bind(user.name ?? null, user.picture ?? null, userId)
    .run()
  if (email) {
    try {
      await db.prepare('UPDATE customers SET email = ? WHERE user_id = ?').bind(email, userId).run()
    } catch {
      // The new Freebuff email belongs to another customer; keep the old one.
    }
  }
  return userId
}

export async function registerPasswordCustomer(
  db: D1Database,
  input: { id: string; email: string; name: string | null; passwordHash: string },
): Promise<void> {
  await ensureSchema(db)
  const email = cleanEmail(input.email)
  await db.batch([
    db.prepare('INSERT INTO customers (user_id, email, name) VALUES (?, ?, ?)').bind(input.id, email, input.name),
    db.prepare('INSERT INTO password_logins (user_id, password_hash) VALUES (?, ?)').bind(input.id, input.passwordHash),
    db.prepare(`INSERT INTO logins (method, subject, user_id) VALUES ('password', ?, ?)`).bind(email, input.id),
  ])
}

export async function findPasswordLogin(
  db: D1Database,
  email: string,
): Promise<{ userId: string; email: string; name: string | null; picture: string | null; passwordHash: string } | null> {
  await ensureSchema(db)
  const row = await db
    .prepare(
      `SELECT c.user_id, c.email, c.name, c.picture, p.password_hash
       FROM password_logins p JOIN customers c ON c.user_id = p.user_id
       WHERE lower(c.email) = ?`,
    )
    .bind(cleanEmail(email))
    .first<{ user_id: string; email: string; name: string | null; picture: string | null; password_hash: string }>()
  if (!row) return null
  return { userId: row.user_id, email: row.email, name: row.name, picture: row.picture, passwordHash: row.password_hash }
}

export async function saveSession(db: D1Database, tokenHash: string, userId: string, expiresAt: number): Promise<void> {
  await ensureSchema(db)
  await db.batch([
    db.prepare('DELETE FROM sessions WHERE expires_at <= ?').bind(Date.now()),
    db.prepare('INSERT INTO sessions (token_hash, user_id, expires_at) VALUES (?, ?, ?)').bind(tokenHash, userId, expiresAt),
  ])
}

export async function getSessionCustomer(db: D1Database, tokenHash: string, now: number): Promise<CustomerUser | null> {
  await ensureSchema(db)
  const row = await db
    .prepare(
      `SELECT c.user_id, c.email, c.name, c.picture
       FROM sessions s JOIN customers c ON c.user_id = s.user_id
       WHERE s.token_hash = ? AND s.expires_at > ?`,
    )
    .bind(tokenHash, now)
    .first<{ user_id: string; email: string | null; name: string | null; picture: string | null }>()
  if (!row) return null
  return {
    sub: row.user_id,
    email: row.email ?? undefined,
    name: row.name ?? undefined,
    picture: row.picture ?? undefined,
  }
}

export async function removeSession(db: D1Database, tokenHash: string): Promise<void> {
  await ensureSchema(db)
  await db.prepare('DELETE FROM sessions WHERE token_hash = ?').bind(tokenHash).run()
}

export async function saveMessage(db: D1Database, message: { id: string; userId: string | null; name: string | null; email: string; body: string }): Promise<void> {
  await ensureSchema(db)
  await db
    .prepare('INSERT INTO messages (id, user_id, name, email, body) VALUES (?, ?, ?, ?, ?)')
    .bind(message.id, message.userId, message.name, message.email, message.body)
    .run()
}
