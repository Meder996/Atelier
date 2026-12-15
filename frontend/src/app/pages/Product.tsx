import { AnimatePresence, motion } from 'motion/react'
import { ArrowLeft, Check, Minus, Plus } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link, Navigate, useParams } from 'react-router'

import { bySlug, categoryLabel, departmentLabel, FREE_SHIPPING_AT, imageFor, products } from '../../../../shared/products'
import { ProductCard } from '../components/ProductCard'
import { Button, Container, Stepper } from '../components/ui'
import { money, useCart } from '../lib/cart'
import { cx } from '../lib/cx'
import { usePageTitle } from '../lib/usePageTitle'

export function Product() {
  const { slug } = useParams()
  const product = slug ? bySlug(slug) : undefined
  const cart = useCart()
  const [size, setSize] = useState<string | undefined>(product?.sizes[0])
  const [colour, setColour] = useState<string | undefined>(product?.colours[0]?.name)
  const [quantity, setQuantity] = useState(1)
  const [view, setView] = useState(0)
  const [added, setAdded] = useState(false)
  const [open, setOpen] = useState<number | null>(0)
  usePageTitle(product?.name)

  useEffect(() => {
    setSize(product?.sizes[0])
    setColour(product?.colours[0]?.name)
    setQuantity(1)
    setView(0)
    window.scrollTo({ top: 0 })
  }, [product])

  if (!product) return <Navigate to="/shop" replace />

  // When a product has colourway photography the gallery shows a shot per
  // colour; otherwise the single photo is shown at three framings.
  const hasColourShots = product.colours.filter((c) => product.colourImages?.[c.name]).length > 1
  const colourShots = product.colours.map((c) => ({
    key: c.name,
    label: c.name,
    colour: c.name as string | undefined,
    src: imageFor(product, c.name),
    style: {} as React.CSSProperties,
  }))
  const crops = [
    { key: 'full', label: 'Full', colour: undefined as string | undefined, src: product.image, style: {} as React.CSSProperties },
    { key: 'detail', label: 'Detail', colour: undefined as string | undefined, src: product.image, style: { transform: 'scale(1.8)', transformOrigin: '50% 30%' } },
    { key: 'texture', label: 'Texture', colour: undefined as string | undefined, src: product.image, style: { transform: 'scale(2.4)', transformOrigin: '50% 68%' } },
  ]
  const gallery = hasColourShots ? colourShots : crops
  const mainSrc = hasColourShots ? imageFor(product, colour) : product.image
  const mainStyle = hasColourShots ? {} : crops[view]?.style ?? {}
  const related = products.filter((p) => p.slug !== product.slug && (p.category === product.category || p.department === product.department)).slice(0, 4)
  const sections = [
    { title: 'Details', body: product.details },
    { title: 'Fit and fabric', body: [product.fit, product.materials] },
    {
      title: 'Shipping and returns',
      body: [`Ships in 1 to 3 working days. Free over ${money(FREE_SHIPPING_AT)}.`, 'Returns accepted within 30 days, unworn with tags.'],
    },
  ]

  function add() {
    cart.add(product!, size, colour, quantity)
    setAdded(true)
    window.setTimeout(() => setAdded(false), 1600)
  }

  return (
    <Container className="pt-6 sm:pt-10">
      <div className="flex flex-wrap items-center gap-1.5 text-[14px] text-muted">
        <Link to="/shop" className="inline-flex h-9 items-center gap-1.5 transition-colors hover:text-fg">
          <ArrowLeft className="size-4" />
          Shop
        </Link>
        <span className="text-faint">/</span>
        <Link to={`/shop?dept=${product.department}`} className="transition-colors hover:text-fg">
          {departmentLabel(product.department)}
        </Link>
        <span className="text-faint">/</span>
        <Link to={`/shop?category=${product.category}`} className="transition-colors hover:text-fg">
          {categoryLabel(product.category)}
        </Link>
      </div>

      <div className="mt-6 grid gap-10 lg:grid-cols-[1.1fr_1fr] lg:gap-16">
        <div className="grid grid-cols-[64px_1fr] gap-3 sm:gap-4">
          <div className="flex flex-col gap-3">
            {gallery.map((v, i) => {
              const activeThumb = hasColourShots ? v.colour === colour : view === i
              return (
                <button
                  key={v.key}
                  type="button"
                  aria-label={hasColourShots ? `${v.label} colourway` : `${v.label} view`}
                  aria-pressed={activeThumb}
                  title={v.label}
                  onClick={() => (hasColourShots ? setColour(v.colour) : setView(i))}
                  className={cx('image-frame aspect-[3/4] rounded-[14px] border-2 transition-colors', activeThumb ? 'border-fg' : 'border-transparent hover:border-line-strong')}
                >
                  <img src={v.src} alt="" className="size-full object-cover" style={v.style} />
                </button>
              )
            })}
          </div>
          <div className="image-frame relative aspect-[3/4] rounded-image">
            <AnimatePresence mode="wait" initial={false}>
              <motion.img
                key={`${mainSrc}-${view}`}
                src={mainSrc}
                alt={`${product.name}${colour ? ` in ${colour}` : ''}`}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.3 }}
                className="absolute inset-0 size-full object-cover"
                style={mainStyle}
              />
            </AnimatePresence>
            {product.badge && <span className="absolute left-4 top-4 rounded-[10px] bg-surface/90 px-2.5 py-1 text-[12px] font-medium backdrop-blur">{product.badge}</span>}
            {hasColourShots && colour && (
              <span className="absolute bottom-4 left-4 rounded-[10px] bg-surface/90 px-2.5 py-1 text-[12px] font-medium backdrop-blur">Shown in {colour}</span>
            )}
          </div>
        </div>

        <div className="lg:pt-4">
          <p className="text-[14px] text-muted">
            {departmentLabel(product.department)} · {categoryLabel(product.category)}
          </p>
          <h1 className="font-display mt-2 text-[44px] leading-[1] sm:text-[56px]">{product.name}</h1>
          <p className="mt-4 flex items-baseline gap-3 text-[22px] tabular-nums">
            {money(product.price)}
            {product.compareAt && <span className="text-[16px] text-faint line-through">{money(product.compareAt)}</span>}
          </p>
          <p className="mt-6 text-pretty text-[16px] leading-relaxed text-muted">{product.description}</p>

          <div className="mt-8">
            <div className="flex items-center justify-between">
              <p className="text-[14px] font-medium">
                Size <span className="ml-1 font-normal text-muted">{size}</span>
              </p>
              <Link to="/help/size-guide" className="text-[13px] text-muted underline underline-offset-4 hover:text-fg">
                Size guide
              </Link>
            </div>
            <div className="mt-3 flex flex-wrap gap-2">
              {product.sizes.map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => setSize(s)}
                  aria-pressed={size === s}
                  className={cx(
                    'h-10 min-w-[52px] rounded-[12px] border px-4 text-[14px] transition-colors',
                    size === s ? 'border-fg bg-fg text-bg' : 'border-line-strong text-fg hover:border-fg',
                  )}
                >
                  {s}
                </button>
              ))}
            </div>
          </div>

          <div className="mt-7">
            <p className="text-[14px] font-medium">
              Colour <span className="ml-1 font-normal text-muted">{colour}</span>
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              {product.colours.map((c) => (
                <button
                  key={c.name}
                  type="button"
                  onClick={() => setColour(c.name)}
                  aria-pressed={colour === c.name}
                  aria-label={c.name}
                  className={cx(
                    'grid size-10 place-items-center rounded-full border transition-colors',
                    colour === c.name ? 'border-fg' : 'border-transparent hover:border-line-strong',
                  )}
                >
                  <span className="round size-7 rounded-full border border-line-strong" style={{ background: c.hex }} />
                </button>
              ))}
            </div>
          </div>

          <div className="mt-8 grid grid-cols-[144px_1fr] gap-3">
            <Stepper value={quantity} onChange={setQuantity} />
            <Button size="md" onClick={add} className={cx('h-12 w-full', added && 'bg-accent hover:bg-accent')}>
              {added ? (
                <>
                  <Check />
                  Added to bag
                </>
              ) : (
                `Add to bag for ${money(product.price * quantity)}`
              )}
            </Button>
          </div>
          <p className="mt-3 text-[13px] text-faint">Free shipping over {money(FREE_SHIPPING_AT)}. 30 day returns.</p>

          <ul className="mt-10 divide-y divide-line border-y border-line">
            {sections.map((s, i) => {
              const isOpen = open === i
              return (
                <li key={s.title}>
                  <button type="button" aria-expanded={isOpen} onClick={() => setOpen(isOpen ? null : i)} className="flex h-14 w-full items-center justify-between text-left text-[15px] font-medium">
                    {s.title}
                    {isOpen ? <Minus className="size-4 text-muted" /> : <Plus className="size-4 text-muted" />}
                  </button>
                  <AnimatePresence initial={false}>
                    {isOpen && (
                      <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }} className="overflow-hidden">
                        <ul className="flex flex-col gap-1.5 pb-5 text-[14.5px] leading-relaxed text-muted">
                          {s.body.map((line) => (
                            <li key={line}>{line}</li>
                          ))}
                        </ul>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </li>
              )
            })}
          </ul>
        </div>
      </div>

      <section className="pt-24 sm:pt-32">
        <h2 className="font-display text-[36px] sm:text-[44px]">You may also like</h2>
        <div className="mt-10 grid grid-cols-2 gap-x-4 gap-y-10 lg:grid-cols-4 lg:gap-x-6">
          {related.map((p, i) => (
            <ProductCard key={p.slug} product={p} index={i} />
          ))}
        </div>
      </section>
    </Container>
  )
}
