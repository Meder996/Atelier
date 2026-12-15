import { Check } from 'lucide-react'
import { useEffect, useState, type FormEvent } from 'react'
import { Link, Navigate, useParams, useSearchParams } from 'react-router'

import { FREE_SHIPPING_AT } from '../../../../shared/products'
import { Button, ButtonLink, Container, inputClass } from '../components/ui'
import { money, useCart } from '../lib/cart'
import { useAuth } from '../lib/auth'
import { errorMessage } from '../lib/errors'
import { usePageTitle } from '../lib/usePageTitle'

function Field({ label, children, className }: { label: string; children: React.ReactNode; className?: string }) {
  return (
    <label className={className}>
      <span className="mb-1.5 block text-[13px] font-medium">{label}</span>
      {children}
    </label>
  )
}

export function Checkout() {
  const cart = useCart()
  const { user, isLoading } = useAuth()
  const [email, setEmail] = useState('')
  const [state, setState] = useState<'idle' | 'sending' | 'error'>('idle')
  const [error, setError] = useState('')
  usePageTitle('Checkout')

  useEffect(() => {
    if (user?.email) setEmail((current) => current || user.email!)
  }, [user])

  if (cart.items.length === 0) return <Navigate to="/shop" replace />

  const shipping = cart.subtotal >= FREE_SHIPPING_AT ? 0 : 8
  const total = cart.subtotal + shipping

  async function submit(e: FormEvent) {
    e.preventDefault()
    setState('sending')
    setError('')
    try {
      const response = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ email: email, items: cart.items.map((i) => ({ id: i.slug, size: i.size, color: i.color, quantity: i.quantity })) }),
      })
      const body = (await response.json()) as { reference?: string; url?: string; error?: string }
      if (!response.ok || !body.url) throw new Error(errorMessage(body, 'Something went wrong.'))
      // Stripe Checkout takes over; the bag is cleared once the payment is confirmed.
      window.location.assign(body.url)
    } catch (err) {
      setState('error')
      setError(err instanceof Error ? err.message : 'Something went wrong.')
    }
  }

  return (
    <Container className="pt-10 sm:pt-14">
      <h1 className="font-display text-[44px] sm:text-[56px]">Checkout</h1>
      <div className="mt-8 grid grid-cols-1 gap-12 lg:grid-cols-[1fr_420px] lg:gap-20">
        <form onSubmit={submit} className="min-w-0 flex flex-col gap-10 [overflow-wrap:anywhere]">
          <section>
            <h2 className="text-[16px] font-medium">Contact</h2>
            <Field label="Email" className="mt-4 block">
              <input type="email" required className={inputClass} value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" />
            </Field>
            {user?.email && user.email !== email && <p className="mt-2 text-[13px] text-muted">Signed in as {user.email}.</p>}
          </section>

          {isLoading ? (
            <p className="text-[14px] text-muted">Checking your sign-in…</p>
          ) : user ? (
            <p className="rounded-card border border-line bg-surface p-5 text-[14px] text-muted">
              Signed in as <span className="text-fg">{user.name ?? user.email ?? 'a customer'}</span>. Your order will be saved to your account.
            </p>
          ) : (
            <div className="rounded-card border border-line bg-surface p-5">
              <p className="text-[15px] font-medium">Sign in to place your order</p>
              <p className="mt-1 text-[14px] text-muted">Orders are saved to your account, so you can find them again and never retype your details.</p>
              <ButtonLink to="/account?returnTo=%2Fcheckout" className="mt-4">
                Sign in or create an account
              </ButtonLink>
            </div>
          )}

          {state === 'error' && <p role="alert" className="text-[14px] text-accent">{error}</p>}
          <Button type="submit" size="lg" loading={state === 'sending'} disabled={!user} className="w-full sm:w-auto">
            {state === 'sending' ? 'Opening secure payment' : `Pay ${money(total)}`}
          </Button>
          <p className="text-[13px] text-faint">Payment is taken by Stripe Checkout. Shipping is calculated from your bag at checkout.</p>
        </form>

        <aside className="lg:sticky lg:top-24 lg:self-start">
          <div className="rounded-card border border-line bg-surface p-6">
            <h2 className="text-[16px] font-medium">Order summary</h2>
            <ul className="mt-4 divide-y divide-line">
              {cart.items.map((item) => (
                <li key={`${item.slug}-${item.size ?? ''}-${item.color ?? ''}`} className="flex items-center gap-4 py-3">
                  <span className="image-frame relative size-16 shrink-0 rounded-[14px]">
                    <img src={item.product.image} alt="" className="size-full object-cover" />
                    <span className="round absolute -right-1.5 -top-1.5 grid min-w-5 place-items-center rounded-full bg-fg px-1.5 text-[11px] font-semibold tabular-nums text-bg">{item.quantity}</span>
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[14px] font-medium">{item.product.name}</span>
                    {(item.size || item.color) && <span className="block text-[13px] text-muted">{[item.size, item.color].filter(Boolean).join(' · ')}</span>}
                  </span>
                  <span className="tabular-nums">{money(item.product.price * item.quantity)}</span>
                </li>
              ))}
            </ul>
            <dl className="mt-4 flex flex-col gap-2 border-t border-line pt-4 text-[14.5px]">
              <div className="flex justify-between">
                <dt className="text-muted">Subtotal</dt>
                <dd className="tabular-nums">{money(cart.subtotal)}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-muted">Shipping</dt>
                <dd className="tabular-nums">{shipping === 0 ? 'Free' : money(shipping)}</dd>
              </div>
              <div className="flex justify-between border-t border-line pt-3 text-[16px] font-medium">
                <dt>Total</dt>
                <dd className="tabular-nums">{money(total)}</dd>
              </div>
            </dl>
          </div>
        </aside>
      </div>
    </Container>
  )
}

export function OrderConfirmed() {
  const { reference } = useParams()
  const [params] = useSearchParams()
  const sessionId = params.get('session_id')
  const { clear } = useCart()
  const [state, setState] = useState<'checking' | 'paid' | 'unpaid' | 'error'>('checking')
  usePageTitle('Your order')

  useEffect(() => {
    if (!sessionId) {
      setState('unpaid')
      return
    }
    let cancelled = false
    fetch(`/api/orders/confirm?session_id=${encodeURIComponent(sessionId)}`)
      .then(async (response) => {
        const body = (await response.json()) as { paid?: boolean; error?: string }
        if (!response.ok) throw new Error(errorMessage(body, 'Could not confirm the payment.'))
        if (cancelled) return
        if (body.paid) {
          clear()
          setState('paid')
        } else {
          setState('unpaid')
        }
      })
      .catch(() => {
        if (!cancelled) setState('error')
      })
    return () => {
      cancelled = true
    }
  }, [sessionId, clear])

  const paid = state === 'paid'
  return (
    <Container className="pt-16 sm:pt-24">
      <div className="mx-auto max-w-md text-center">
        <span className={paid ? 'round mx-auto grid size-14 place-items-center rounded-full bg-accent text-bg' : 'round mx-auto grid size-14 place-items-center rounded-full bg-fg text-bg'}>
          <Check className="size-6" />
        </span>
        <h1 className="font-display mt-6 text-[44px] leading-[1.02] sm:text-[56px]">
          {state === 'checking' ? 'Confirming payment' : paid ? 'Payment received' : state === 'error' ? 'Payment unconfirmed' : 'Order placed'}
        </h1>
        <p className="mt-4 text-[16px] leading-relaxed text-muted">
          {state === 'checking' && 'Checking with Stripe that your payment went through…'}
          {paid && (
            <>
              Thank you. Order {reference && <span className="font-medium text-fg">{reference}</span>} is paid and saved to your account.
            </>
          )}
          {state === 'unpaid' && (
            <>Your order {reference && <span className="font-medium text-fg">{reference}</span>} is saved but not paid yet. Open it from your account if you need to finish paying.</>
          )}
          {state === 'error' && 'We could not reach Stripe to confirm this payment. If you were charged, the order will show as paid in your account shortly.'}
        </p>
        <ButtonLink to="/account" className="mt-8">
          View my orders
        </ButtonLink>
        <ButtonLink to="/shop" variant="secondary" className="mt-3">
          Continue shopping
        </ButtonLink>
        <p className="mt-10 text-[13px] text-faint">
          Questions? <Link to="/help/contact" className="underline underline-offset-4">Write to us</Link>
        </p>
      </div>
    </Container>
  )
}
