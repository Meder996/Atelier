import { useFreebuffUser } from '@freebuff/auth/react'
import { ArrowRight, Package } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router'

import { Button, ButtonAnchor, ButtonLink, Container } from '../components/ui'
import { money } from '../lib/cart'
import { usePageTitle } from '../lib/usePageTitle'

interface OrderLine {
  slug: string
  name: string
  size: string | null
  colour: string | null
  quantity: number
  unitPriceCents: number
}

interface Order {
  reference: string
  status: string
  totalCents: number
  currency: string
  createdAt: string
  items: OrderLine[]
}

export const signInHref = (returnTo: string) => `/auth/freebuff/signin?returnTo=${encodeURIComponent(returnTo)}`

export function Account() {
  const { user, isLoading } = useFreebuffUser()
  const [orders, setOrders] = useState<Order[] | null>(null)
  const [error, setError] = useState('')
  usePageTitle('Your account')

  useEffect(() => {
    if (!user) {
      setOrders(null)
      return
    }
    let cancelled = false
    fetch('/api/orders', { headers: { accept: 'application/json' } })
      .then(async (response) => {
        const body = (await response.json()) as { orders?: Order[]; error?: string }
        if (!response.ok) throw new Error(body.error ?? 'Could not load your orders.')
        if (!cancelled) setOrders(body.orders ?? [])
      })
      .catch((err: unknown) => {
        if (!cancelled) setError(err instanceof Error ? err.message : 'Could not load your orders.')
      })
    return () => {
      cancelled = true
    }
  }, [user])

  if (isLoading) {
    return (
      <Container className="pt-16 sm:pt-24">
        <p className="text-[15px] text-muted">Checking your account…</p>
      </Container>
    )
  }

  if (!user) {
    return (
      <Container className="pt-16 sm:pt-24">
        <div className="mx-auto max-w-md text-center">
          <h1 className="font-display text-[44px] leading-[1.02] sm:text-[56px]">Your account</h1>
          <p className="mt-4 text-[16px] leading-relaxed text-muted">Sign in to see your orders and keep your details in one place. The bag stays as it is either way.</p>
          <ButtonAnchor href={signInHref('/account')} size="lg" className="mt-8">
            Sign in with Freebuff
          </ButtonAnchor>
          <p className="mt-6 text-[13px] text-faint">Google, GitHub or Apple through Freebuff. No password to remember.</p>
        </div>
      </Container>
    )
  }

  return (
    <Container className="pt-10 sm:pt-14">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="flex flex-wrap items-center gap-5">
          <AvatarPicker name={user.name || user.email || ''} />
          <div>
            <p className="text-[14px] text-muted">Account</p>
            <h1 className="font-display mt-2 text-[44px] sm:text-[56px]">Hello, {user.name?.split(' ')[0] || 'there'}</h1>
            {user.email && <p className="mt-2 text-[14px] text-muted">{user.email}</p>}
          </div>
        </div>
        <form method="post" action="/auth/freebuff/signout">
          <Button type="submit" variant="secondary" size="sm">
            Sign out
          </Button>
        </form>
      </div>

      <section className="mt-12">
        <h2 className="font-display text-[30px] sm:text-[36px]">Orders</h2>
        {error && <p className="mt-4 text-[14px] text-accent">{error}</p>}
        {orders === null && !error && <p className="mt-4 text-[15px] text-muted">Loading your orders…</p>}
        {orders?.length === 0 && (
          <div className="mt-6 rounded-card border border-line bg-surface p-8">
            <span className="round grid size-12 place-items-center rounded-full bg-bg">
              <Package className="size-5 text-muted" />
            </span>
            <p className="mt-4 font-display text-[24px]">No orders yet</p>
            <p className="mt-1 text-[15px] text-muted">When you place an order it is saved here, with every size and colour.</p>
            <ButtonLink to="/shop" variant="secondary" className="mt-6">
              Start shopping <ArrowRight />
            </ButtonLink>
          </div>
        )}
        {orders && orders.length > 0 && (
          <ul className="mt-6 flex flex-col gap-4">
            {orders.map((order) => (
              <li key={order.reference} className="rounded-card border border-line bg-surface p-6">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <div>
                    <p className="text-[15px] font-medium">{order.reference}</p>
                    <p className="text-[13px] text-muted">{formatDate(order.createdAt)}</p>
                  </div>
                  <span className={order.status === 'paid' ? 'rounded-[10px] bg-accent-soft px-2.5 py-1 text-[12px] font-medium text-accent' : 'rounded-[10px] bg-bg px-2.5 py-1 text-[12px] font-medium text-muted'}>
                    {order.status === 'paid' ? 'Paid' : 'Awaiting payment'}
                  </span>
                  <p className="text-[15px] tabular-nums">{money(order.totalCents / 100)}</p>
                </div>
                <ul className="mt-4 divide-y divide-line border-t border-line">
                  {order.items.map((line) => (
                    <li key={`${order.reference}-${line.slug}-${line.size ?? ''}-${line.colour ?? ''}`} className="flex items-center justify-between gap-4 py-2.5 text-[14px]">
                      <Link to={`/product/${line.slug}`} className="min-w-0 truncate hover:underline">
                        {line.name}
                        {(line.size || line.colour) && <span className="text-muted"> · {[line.size, line.colour].filter(Boolean).join(' · ')}</span>}
                      </Link>
                      <span className="shrink-0 tabular-nums text-muted">
                        {line.quantity} × {money(line.unitPriceCents / 100)}
                      </span>
                    </li>
                  ))}
                </ul>
              </li>
            ))}
          </ul>
        )}
      </section>
    </Container>
  )
}

// The photo is stored in R2 by the Worker; this only picks a file and sends it.
function AvatarPicker({ name }: { name: string }) {
  const fileInput = useRef<HTMLInputElement>(null)
  const [version, setVersion] = useState(0)
  const [hasPhoto, setHasPhoto] = useState(true)
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')
  const [failed, setFailed] = useState(false)

  const initials = name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join('')

  async function send(request: () => Promise<Response>, done: string) {
    setBusy(true)
    setFailed(false)
    setMessage('')
    try {
      const response = await request()
      const body = (await response.json().catch(() => ({}))) as { error?: string }
      if (!response.ok) throw new Error(body.error ?? 'Could not save your photo.')
      setVersion((value) => value + 1)
      setMessage(done)
    } catch (error) {
      setFailed(true)
      setMessage(error instanceof Error ? error.message : 'Could not save your photo.')
    } finally {
      setBusy(false)
    }
  }

  function upload(file: File | undefined) {
    if (!file) return
    if (file.size > 4 * 1024 * 1024) {
      setFailed(true)
      setMessage('Choose a photo under 4 MB.')
      return
    }
    if (!/^image\/(jpeg|png|webp)$/.test(file.type)) {
      setFailed(true)
      setMessage('Use a JPEG, PNG or WebP photo.')
      return
    }
    void send(
      () => fetch('/api/me/avatar', { method: 'POST', headers: { 'content-type': file.type }, body: file }),
      'Photo updated.',
    )
  }

  return (
    <div className="flex items-center gap-3">
      <div className="grid size-20 shrink-0 place-items-center overflow-hidden rounded-full border border-line bg-bg text-[20px] text-muted">
        {hasPhoto ? (
          <img
            key={version}
            src={`/api/me/avatar?v=${version}`}
            alt=""
            className="size-full object-cover"
            onLoad={() => setHasPhoto(true)}
            onError={() => setHasPhoto(false)}
          />
        ) : (
          <span aria-hidden>{initials || '·'}</span>
        )}
      </div>
      <div>
        <input ref={fileInput} type="file" accept="image/jpeg,image/png,image/webp" className="hidden" onChange={(event) => void upload(event.target.files?.[0])} />
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="secondary" size="sm" loading={busy} onClick={() => fileInput.current?.click()}>
            {hasPhoto ? 'Change photo' : 'Add photo'}
          </Button>
          {hasPhoto && (
            <Button variant="ghost" size="sm" disabled={busy} onClick={() => void send(() => fetch('/api/me/avatar', { method: 'DELETE' }), 'Photo removed.').then(() => setHasPhoto(false))}>
              Remove
            </Button>
          )}
        </div>
        <p className={failed ? 'mt-1.5 text-[12px] text-accent' : 'mt-1.5 text-[12px] text-faint'}>
          {message || 'JPEG, PNG or WebP · up to 4 MB'}
        </p>
      </div>
    </div>
  )
}

function formatDate(value: string) {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return value
  return date.toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' })
}
