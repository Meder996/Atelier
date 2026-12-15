import { useEffect, useState, type FormEvent } from 'react'
import { Link, Navigate, useParams } from 'react-router'

import { FREE_SHIPPING_AT } from '../../../../shared/products'
import { Button, Container, inputClass } from '../components/ui'
import { money } from '../lib/cart'
import { usePageTitle } from '../lib/usePageTitle'
import { useAuth } from '../lib/auth'
import { errorMessage } from '../lib/errors'

const topics = ['shipping', 'returns', 'size-guide', 'contact', 'privacy', 'terms'] as const
type Topic = (typeof topics)[number]

const titles: Record<Topic, string> = {
  shipping: 'Shipping',
  returns: 'Returns and exchanges',
  'size-guide': 'Size guide',
  contact: 'Contact',
  privacy: 'Privacy',
  terms: 'Terms of sale',
}

export function Help() {
  const { topic } = useParams()
  if (!topic || !topics.includes(topic as Topic)) return <Navigate to="/" replace />
  const current = topic as Topic
  usePageTitle(titles[current])

  return (
    <Container className="pt-10 sm:pt-16">
      <div className="max-w-3xl">
        <p className="text-[14px] text-muted">Help</p>
        <h1 className="font-display mt-3 text-[44px] leading-[1] sm:text-[60px]">{titles[current]}</h1>
        <div className="mt-10 text-[16px] leading-relaxed text-muted [&_a]:text-fg [&_a]:underline [&_a]:underline-offset-4 [&_h2]:mt-10 [&_h2]:font-display [&_h2]:text-[28px] [&_h2]:leading-tight [&_h2]:text-fg [&_li]:mt-1.5 [&_p]:mt-4 [&_strong]:font-medium [&_strong]:text-fg [&_table]:mt-5 [&_table]:w-full [&_table]:text-left [&_td]:border-t [&_td]:border-line [&_td]:py-3 [&_td]:pr-4 [&_th]:pb-3 [&_th]:pr-4 [&_th]:text-[13px] [&_th]:font-medium [&_th]:text-fg [&_ul]:mt-3 [&_ul]:list-disc [&_ul]:pl-5">
          {current === 'shipping' && <Shipping />}
          {current === 'returns' && <Returns />}
          {current === 'size-guide' && <SizeGuide />}
          {current === 'contact' && <Contact />}
          {current === 'privacy' && <Privacy />}
          {current === 'terms' && <Terms />}
        </div>
      </div>
    </Container>
  )
}

function Shipping() {
  return (
    <>
      <p>Every order is packed by hand at the studio and ships in 1 to 3 working days.</p>
      <h2>Rates</h2>
      <ul>
        <li>Standard shipping is {money(8)} per order.</li>
        <li>Shipping is free on orders of {money(FREE_SHIPPING_AT)} or more. The bag shows how far away you are.</li>
      </ul>
      <h2>Where to see your order</h2>
      <p>
        Paid orders appear in <Link to="/account">your account</Link> with every piece, size and colour. Payment is taken securely by Stripe Checkout, and an order is marked paid only after Stripe confirms the payment.
      </p>
    </>
  )
}

function Returns() {
  return (
    <>
      <p>If a piece does not fit or is not right, send it back within 30 days.</p>
      <h2>What we accept</h2>
      <ul>
        <li>Pieces must be unworn, unwashed and have their tags.</li>
        <li>Send back the whole order or part of it. You choose an exchange or a refund.</li>
        <li>Refunds go back to the card you paid with, after we receive the return.</li>
      </ul>
      <h2>How to start a return</h2>
      <p>
        Write to us on the <Link to="/help/contact">contact page</Link> with your order reference (it looks like AT-123ABC). We will tell you where to send the parcel.
      </p>
    </>
  )
}

function SizeGuide() {
  return (
    <>
      <p>Each product page lists the sizes available and the fit notes for that piece. Use the table below as a starting point for body measurements.</p>
      <h2>Body measurements (inches)</h2>
      <table>
        <thead>
          <tr>
            <th>Size</th>
            <th>Chest / bust</th>
            <th>Waist</th>
          </tr>
        </thead>
        <tbody>
          {[
            ['XS', '32–34', '26–28'],
            ['S', '35–37', '29–31'],
            ['M', '38–40', '32–34'],
            ['L', '41–43', '35–37'],
            ['XL', '44–46', '38–40'],
            ['XXL', '47–49', '41–43'],
          ].map(([size, chest, waist]) => (
            <tr key={size}>
              <td>{size}</td>
              <td>{chest}</td>
              <td>{waist}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <h2>Between two sizes?</h2>
      <p>Many of our pieces are cut to be worn loose. Read the fit notes on the product page; if it says relaxed or oversized, take your usual size. If you are not sure, write to us and we will help before you order.</p>
    </>
  )
}

function Contact() {
  const { user } = useAuth()
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [message, setMessage] = useState('')
  const [state, setState] = useState<'idle' | 'sending' | 'done' | 'error'>('idle')
  const [error, setError] = useState('')

  useEffect(() => {
    if (!user) return
    if (user.name) setName((current) => current || user.name!)
    if (user.email) setEmail((current) => current || user.email!)
  }, [user])

  async function submit(e: FormEvent) {
    e.preventDefault()
    setState('sending')
    setError('')
    try {
      const response = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ name, email, message }),
      })
      const body = (await response.json().catch(() => ({}))) as { error?: string }
      if (!response.ok) throw new Error(errorMessage(body, 'Could not send your message. Please try again.'))
      setState('done')
    } catch (err) {
      setState('error')
      setError(err instanceof Error ? err.message : 'Could not send your message. Please try again.')
    }
  }

  if (state === 'done') {
    return (
      <div className="not-italic">
        <p className="text-[17px] text-fg">Thank you. Your message has been saved.</p>
        <p className="mt-2">We answer by email, usually within 1 to 3 working days. Add your order reference if you wrote about an order.</p>
        <Button variant="secondary" className="mt-6" onClick={() => { setState('idle'); setMessage('') }}>
          Write another message
        </Button>
      </div>
    )
  }

  return (
    <>
      <p>Questions about a piece, a size, an order or a return? Write to us below and we will reply by email.</p>
      <form onSubmit={submit} className="not-italic mt-8 flex max-w-lg flex-col gap-4">
        <label>
          <span className="mb-1.5 block text-[13px] font-medium text-fg">Name</span>
          <input className={inputClass} value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" maxLength={120} />
        </label>
        <label>
          <span className="mb-1.5 block text-[13px] font-medium text-fg">Email</span>
          <input className={inputClass} type="email" required value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" />
        </label>
        <label>
          <span className="mb-1.5 block text-[13px] font-medium text-fg">Message</span>
          <textarea className="min-h-36 w-full rounded-card border border-line-strong bg-surface px-4 py-3 text-[15px] text-fg placeholder:text-faint transition-colors focus:border-fg focus:outline-none" required minLength={10} maxLength={4000} value={message} onChange={(e) => setMessage(e.target.value)} placeholder="How can we help?" />
        </label>
        {state === 'error' && <p className="text-[14px] text-accent">{error}</p>}
        <Button type="submit" loading={state === 'sending'} className="self-start">
          Send message
        </Button>
      </form>
    </>
  )
}

function Privacy() {
  return (
    <>
      <p>This page explains what Atelier stores when you use the shop, and why.</p>
      <h2>Your account</h2>
      <p>Sign in uses Freebuff. Freebuff shares your name, email address and a stable account ID with the shop. We never see or store your password or your social network login.</p>
      <h2>Orders</h2>
      <p>When you place an order we store your email address, the pieces, sizes, colours, prices, shipping and payment status in our database. Card details are entered on Stripe Checkout and are handled by Stripe; they never reach our servers.</p>
      <h2>Optional photo</h2>
      <p>If you add a profile photo on your account page, the image is stored in our file storage under a folder for your account only. You can remove it at any time on the same page.</p>
      <h2>The fit letter</h2>
      <p>If you join the mailing list we store your email address. It is used only for the letter.</p>
      <h2>Messages</h2>
      <p>When you use the contact page we store your name, email address and message so we can reply.</p>
      <h2>Your bag</h2>
      <p>Your bag is kept in your own browser and is not sent to us until you check out. We do not use advertising or analytics cookies.</p>
      <h2>Your choices</h2>
      <p>
        To ask for a copy of your data or for it to be deleted, send us a message on the <Link to="/help/contact">contact page</Link>.
      </p>
    </>
  )
}

function Terms() {
  return (
    <>
      <p>These terms apply when you buy from Atelier.</p>
      <h2>Prices and payment</h2>
      <ul>
        <li>Prices are shown in US dollars. Shipping is added at checkout and shown before you pay.</li>
        <li>Payment is taken by Stripe Checkout. An order is accepted when the payment is paid.</li>
        <li>If a piece is no longer available after payment, we will cancel that line and refund it in full.</li>
      </ul>
      <h2>Shipping and returns</h2>
      <p>
        See <Link to="/help/shipping">Shipping</Link> and <Link to="/help/returns">Returns and exchanges</Link>. They form part of these terms.
      </p>
      <h2>Your account</h2>
      <p>Keep your sign-in secure. You are responsible for orders placed through your signed-in account. Tell us at once if you think someone else used it.</p>
      <h2>Contact</h2>
      <p>
        Questions about these terms? Use the <Link to="/help/contact">contact page</Link>.
      </p>
    </>
  )
}
