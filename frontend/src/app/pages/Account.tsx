import { ArrowRight, Package } from 'lucide-react'
import { useEffect, useRef, useState, type FormEvent } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router'

import { Button, ButtonAnchor, ButtonLink, Container, inputClass } from '../components/ui'
import { useAuth } from '../lib/auth'
import { errorMessage } from '../lib/errors'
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

// Only same-shop paths are allowed as a place to return after sign-in.
function safeReturnTo(value: string | null): string | null {
  if (!value || !value.startsWith('/') || value.startsWith('//') || /[\\\x00-\x1f]/.test(value)) return null
  return value
}

export function Account() {
  const { user, provider, isLoading, refresh } = useAuth()
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const returnTo = safeReturnTo(searchParams.get('returnTo'))
  const [orders, setOrders] = useState<Order[] | null>(null)
  const [error, setError] = useState('')
  const [signingOut, setSigningOut] = useState(false)
  usePageTitle('Your account')

  useEffect(() => {
    setOrders(null)
    setError('')
    if (!user) return
    let cancelled = false
    fetch('/api/orders', { headers: { accept: 'application/json' } })
      .then(async (response) => {
        const body = (await response.json()) as { orders?: Order[]; error?: string }
        if (!response.ok) throw new Error(errorMessage(body, 'Could not load your orders.'))
        if (!cancelled) setOrders(body.orders ?? [])
      })
      .catch((err: unknown) => {
        if (!cancelled) setError(err instanceof Error ? err.message : 'Could not load your orders.')
      })
    return () => {
      cancelled = true
    }
  }, [user])

  async function signOut() {
    setSigningOut(true)
    try {
      const response = await fetch('/api/auth/logout', { method: 'POST', headers: { accept: 'application/json' } })
      if (!response.ok || (await refresh())) throw new Error()
    } catch {
      setError('Could not sign out. Please try again.')
    } finally {
      setSigningOut(false)
    }
  }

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
        <div className="mx-auto max-w-md">
          <div className="text-center">
            <h1 className="font-display text-[44px] leading-[1.02] sm:text-[56px]">Your account</h1>
            <p className="mt-4 text-[16px] leading-relaxed text-muted">Sign in to see your orders and keep your details in one place. The bag stays as it is either way.</p>
          </div>
          <SignedOut
            returnTo={returnTo ?? '/account'}
            onSignedIn={async () => {
              const session = await refresh()
              if (!session) throw new Error('We couldn’t confirm your session. Allow cookies and sign in again.')
              if (returnTo) navigate(returnTo, { replace: true })
            }}
          />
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
            {user.email && <p className="mt-2 text-[14px] text-muted [overflow-wrap:anywhere]">{user.email}</p>}
          </div>
        </div>
        {provider === 'freebuff' ? (
          <form
            method="post"
            action="/auth/freebuff/signout"
            onSubmit={() => {
              // Also end any password session in this browser.
              void fetch('/api/auth/logout', { method: 'POST', headers: { accept: 'application/json' }, keepalive: true })
            }}
          >
            <Button type="submit" variant="secondary" size="sm">
              Sign out
            </Button>
          </form>
        ) : (
          <Button type="button" variant="secondary" size="sm" loading={signingOut} onClick={() => void signOut()}>
            Sign out
          </Button>
        )}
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

// Signed-out account page: email + password first, Freebuff beside it.
function SignedOut({ returnTo, onSignedIn }: { returnTo: string; onSignedIn: () => Promise<void> }) {
  const { freebuffEnabled } = useAuth()
  const [mode, setMode] = useState<'signin' | 'register'>('signin')
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const creating = mode === 'register'

  async function submit(event: FormEvent) {
    event.preventDefault()
    setBusy(true)
    setError('')
    try {
      const response = await fetch(creating ? '/api/auth/register' : '/api/auth/login', {
        method: 'POST',
        headers: { 'content-type': 'application/json', accept: 'application/json' },
        body: JSON.stringify(creating ? { name, email, password } : { email, password }),
      })
      const body = (await response.json().catch(() => ({}))) as { error?: string }
      if (response.status >= 500) throw new Error('Accounts are temporarily unavailable. Please try again later.')
      if (!response.ok) throw new Error(errorMessage(body, 'Could not sign you in. Please try again.'))
      await onSignedIn()
    } catch (err) {
      setError(err instanceof TypeError ? 'Check your connection and try again.' : err instanceof Error ? err.message : 'Could not sign you in. Please try again.')
    } finally {
      setBusy(false)
    }
  }

  function switchMode(next: 'signin' | 'register') {
    setMode(next)
    setError('')
  }

  return (
    <div className="mt-8">
      <form onSubmit={submit} className="rounded-card border border-line bg-surface p-6 text-left sm:p-7">
        <h2 className="font-display text-[26px]">{creating ? 'Create an account' : 'Sign in with email'}</h2>
        <div className="mt-5 flex flex-col gap-4">
          {creating && (
            <label className="block">
              <span className="mb-1.5 block text-[13px] font-medium">Name</span>
              <input className={inputClass} type="text" value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" maxLength={120} />
            </label>
          )}
          <label className="block">
            <span className="mb-1.5 block text-[13px] font-medium">Email</span>
            <input className={inputClass} type="email" required value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" />
          </label>
          <label className="block">
            <span className="mb-1.5 block text-[13px] font-medium">Password</span>
            <input
              className={inputClass}
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete={creating ? 'new-password' : 'current-password'}
              minLength={creating ? 8 : undefined}
              maxLength={200}
            />
            {creating && <span className="mt-1.5 block text-[12px] text-faint">At least 8 characters.</span>}
          </label>
        </div>
        {error && (
          <p role="alert" className="mt-4 text-[14px] text-accent">
            {error}
          </p>
        )}
        <Button type="submit" size="lg" loading={busy} className="mt-5 w-full">
          {creating ? 'Create account' : 'Sign in'}
        </Button>
        <p className="mt-4 text-center text-[14px] text-muted">
          {creating ? 'Already have an account?' : 'New to Atelier?'}{' '}
          <button disabled={busy} type="button" className="font-medium text-fg underline underline-offset-4" onClick={() => switchMode(creating ? 'signin' : 'register')}>
            {creating ? 'Sign in' : 'Create an account'}
          </button>
        </p>
      </form>

      {freebuffEnabled && (
        <>
          <div className="my-6 flex items-center gap-4 text-[13px] text-faint">
            <span className="h-px flex-1 bg-line" />
            or
            <span className="h-px flex-1 bg-line" />
          </div>

          <div className="text-center">
            <ButtonAnchor href={`/auth/freebuff/signin?returnTo=${encodeURIComponent(returnTo)}`} size="lg" variant="secondary" className="w-full sm:w-auto">
              Sign in with Freebuff
            </ButtonAnchor>
            <p className="mt-4 text-[13px] text-faint">Google, GitHub or Apple through Freebuff. No password to remember.</p>
          </div>
        </>
      )}
    </div>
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
      if (!response.ok) throw new Error(errorMessage(body, 'Could not save your photo.'))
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
