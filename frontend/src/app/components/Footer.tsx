import { ArrowRight } from 'lucide-react'
import { useEffect, useState, type FormEvent } from 'react'
import { Link } from 'react-router'

import { Container, inputClass } from './ui'
import { Logo } from './Nav'

const columns = [
  { title: 'Shop', links: [['All clothing', '/shop'], ['Women', '/shop?dept=women'], ['Men', '/shop?dept=men'], ['Accessories', '/shop?category=accessories'], ['New in', '/shop?sort=new']] },
  { title: 'Help', links: [['Shipping', '/help/shipping'], ['Returns', '/help/returns'], ['Size guide', '/help/size-guide'], ['Contact', '/help/contact']] },
  { title: 'Atelier', links: [['About', '/about'], ['Privacy', '/help/privacy'], ['Terms', '/help/terms']] },
]

export function Footer() {
  const [email, setEmail] = useState('')
  const [state, setState] = useState<'idle' | 'sending' | 'done' | 'error'>('idle')
  // How many readers are on the list. null means still loading or unavailable.
  const [subscribers, setSubscribers] = useState<number | null>(null)

  useEffect(() => {
    let live = true
    fetch('/api/newsletter')
      .then((response) => (response.ok ? response.json() : null))
      .then((data) => {
        const count = (data as { subscribers?: unknown } | null)?.subscribers
        if (live && typeof count === 'number') setSubscribers(count)
      })
      .catch(() => undefined)
    return () => {
      live = false
    }
  }, [])

  async function submit(e: FormEvent) {
    e.preventDefault()
    setState('sending')
    try {
      const response = await fetch('/api/newsletter', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ email }) })
      setState(response.ok ? 'done' : 'error')
    } catch {
      setState('error')
    }
  }

  return (
    <footer className="mt-24 border-t border-line">
      <Container className="py-16">
        <div className="grid gap-12 lg:grid-cols-[1.3fr_1fr]">
          <div className="max-w-md">
            <h2 className="font-display text-[36px] leading-[1.05]">The fit letter, once a month</h2>
            <p className="mt-3 text-[15px] text-muted">New pieces, restocks and a little on how things are made.</p>
            {subscribers !== null && (
              <p className="mt-2 text-[13px] text-muted">
                {subscribers === 0 ? 'Be the first to join.' : `${subscribers.toLocaleString()} ${subscribers === 1 ? 'reader is' : 'readers are'} already on the list.`}
              </p>
            )}
            {state === 'done' ? (
              <p className="mt-6 inline-flex h-12 items-center rounded-control bg-surface-2 px-5 text-[15px]">You are on the list. Look out for the next letter.</p>
            ) : (
              <form onSubmit={submit} className="mt-6 flex gap-2">
                <label className="sr-only" htmlFor="newsletter">
                  Email
                </label>
                <input id="newsletter" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" className={inputClass} />
                <button type="submit" aria-label="Subscribe" disabled={state === 'sending'} className="grid size-12 shrink-0 place-items-center rounded-control bg-fg text-bg transition-colors hover:bg-[#33302b]">
                  <ArrowRight className="size-4" />
                </button>
              </form>
            )}
            {state === 'error' && <p className="mt-2 text-[13px] text-accent">Could not submit. Check your email and try again.</p>}
          </div>
          <div className="grid grid-cols-3 gap-6">
            {columns.map((col) => (
              <div key={col.title}>
                <p className="text-[13px] font-medium">{col.title}</p>
                <ul className="mt-4 flex flex-col gap-2.5">
                  {col.links.map(([label, to]) => (
                    <li key={label}>
                      <Link to={to} className="text-[14px] text-muted transition-colors hover:text-fg">
                        {label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>
        <div className="mt-16 flex flex-col-reverse items-start justify-between gap-4 border-t border-line pt-6 sm:flex-row sm:items-center">
          <p className="text-[13px] text-faint">© {new Date().getFullYear()} Atelier. Clothes for women and men.</p>
          <Logo className="text-muted" />
        </div>
      </Container>
    </footer>
  )
}
