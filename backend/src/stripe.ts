// Minimal Stripe REST client. Checkout Sessions are created with price_data,
// so no dashboard products or prices are needed — the catalogue stays the
// source of truth and prices are set on the server for every order.
const API = 'https://api.stripe.com/v1'

type Params = Record<string, unknown>

function encode(value: unknown, prefix: string, out: URLSearchParams): URLSearchParams {
  if (value === undefined || value === null) return out
  if (Array.isArray(value)) {
    value.forEach((entry, index) => encode(entry, `${prefix}[${index}]`, out))
    return out
  }
  if (typeof value === 'object') {
    for (const [key, entry] of Object.entries(value as Record<string, unknown>)) encode(entry, prefix ? `${prefix}[${key}]` : key, out)
    return out
  }
  out.append(prefix, String(value))
  return out
}

async function stripe(secret: string, path: string, init?: { method?: 'POST'; params?: Params }) {
  const body = init?.params ? encode(init.params, '', new URLSearchParams()) : undefined
  const response = await fetch(`${API}${path}`, {
    method: init?.method ?? 'GET',
    headers: {
      authorization: `Bearer ${secret}`,
      ...(body ? { 'content-type': 'application/x-www-form-urlencoded' } : {}),
    },
    body,
  })
  const payload = (await response.json().catch(() => null)) as Record<string, unknown> | null
  if (!response.ok) {
    const error = payload?.error as { message?: string } | undefined
    throw new Error(error?.message ?? `Stripe request failed with ${response.status}.`)
  }
  return payload ?? {}
}

export interface CheckoutSession {
  id?: string
  url?: string
  status?: string
  payment_status?: string
  amount_total?: number
  currency?: string
  client_reference_id?: string
  metadata?: Record<string, string>
}

export interface CheckoutLine {
  name: string
  description?: string
  unitAmountCents: number
  quantity: number
}

export async function createCheckoutSession(
  secret: string,
  options: {
    reference: string
    orderId: string
    userId: string
    email: string
    lines: CheckoutLine[]
    shippingCents: number
    origin: string
  },
): Promise<CheckoutSession> {
  const session = await stripe(secret, '/checkout/sessions', {
    method: 'POST',
    params: {
      mode: 'payment',
      customer_email: options.email,
      client_reference_id: options.reference,
      metadata: { order_reference: options.reference, order_id: options.orderId, user_sub: options.userId },
      line_items: options.lines.map((line) => ({
        quantity: line.quantity,
        price_data: {
          currency: 'usd',
          unit_amount: line.unitAmountCents,
          product_data: { name: line.name, ...(line.description ? { description: line.description } : {}) },
        },
      })),
      ...(options.shippingCents > 0
        ? {
            shipping_options: [
              {
                shipping_rate_data: {
                  type: 'fixed_amount',
                  display_name: 'Standard shipping',
                  fixed_amount: { amount: options.shippingCents, currency: 'usd' },
                },
              },
            ],
          }
        : {}),
      success_url: `${options.origin}/order/${options.reference}?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${options.origin}/checkout`,
    },
  })
  return session as CheckoutSession
}

export async function retrieveCheckoutSession(secret: string, id: string): Promise<CheckoutSession> {
  return (await stripe(secret, `/checkout/sessions/${encodeURIComponent(id)}`)) as CheckoutSession
}

async function hmacHex(secret: string, payload: string): Promise<string> {
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign'])
  const signature = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(payload))
  return [...new Uint8Array(signature)].map((byte) => byte.toString(16).padStart(2, '0')).join('')
}

function constantTimeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false
  let diff = 0
  for (let index = 0; index < a.length; index += 1) diff |= a.charCodeAt(index) ^ b.charCodeAt(index)
  return diff === 0
}

/** Verifies the Stripe-Signature header: HMAC-SHA256 over `timestamp.payload`. */
export async function verifyStripeSignature(payload: string, header: string | undefined, secret: string, toleranceSeconds = 300): Promise<boolean> {
  if (!header) return false
  const parts = header.split(',').reduce<Record<string, string[]>>((acc, part) => {
    const [key, value] = part.split('=')
    if (key && value) (acc[key] ??= []).push(value)
    return acc
  }, {})
  const timestamp = Number(parts.t?.[0])
  if (!Number.isFinite(timestamp) || Math.abs(Date.now() / 1000 - timestamp) > toleranceSeconds) return false
  const expected = await hmacHex(secret, `${timestamp}.${payload}`)
  return (parts.v1 ?? []).some((signature) => constantTimeEqual(signature, expected))
}
