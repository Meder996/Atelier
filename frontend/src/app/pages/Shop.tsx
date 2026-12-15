import { AnimatePresence, motion } from 'motion/react'
import { Search, SlidersHorizontal, X } from 'lucide-react'
import { useMemo, useState } from 'react'
import { useSearchParams } from 'react-router'

import { allColours, allSizes, categories, departments, departmentLabel, products, type Department } from '../../../../shared/products'
import { ProductCard } from '../components/ProductCard'
import { Button, Container } from '../components/ui'
import { cx } from '../lib/cx'
import { usePageTitle } from '../lib/usePageTitle'

const priceOptions = [
  { key: '', label: 'Any price' },
  { key: '0-75', label: 'Under $75' },
  { key: '75-150', label: '$75 to $150' },
  { key: '150-250', label: '$150 to $250' },
  { key: '250-', label: 'Over $250' },
]
const sortOptions = [
  { key: 'featured', label: 'Featured' },
  { key: 'new', label: 'Newest' },
  { key: 'price-asc', label: 'Price, low to high' },
  { key: 'price-desc', label: 'Price, high to low' },
]

export function Shop() {
  const [params, setParams] = useSearchParams()
  const [mobileOpen, setMobileOpen] = useState(false)
  const dept = params.get('dept') ?? ''
  const category = params.get('category') ?? ''
  const size = params.get('size') ?? ''
  const colour = params.get('colour') ?? ''
  const price = params.get('price') ?? ''
  const q = params.get('q') ?? ''
  const query = q.trim().toLowerCase()
  const sort = params.get('sort') ?? 'featured'

  function update(next: Record<string, string>) {
    const merged = new URLSearchParams(params)
    for (const [k, v] of Object.entries(next)) v ? merged.set(k, v) : merged.delete(k)
    setParams(merged, { replace: true })
  }

  const list = useMemo(() => {
    let items = products.filter((p) => !dept || p.department === dept)
    if (query) {
      items = items.filter((p) =>
        [p.name, p.description, p.category, p.department, ...p.colours.map((c) => c.name)]
          .join(' ')
          .toLowerCase()
          .includes(query),
      )
    }
    if (category) items = items.filter((p) => p.category === category)
    if (size) items = items.filter((p) => p.sizes.includes(size))
    if (colour) items = items.filter((p) => p.colours.some((c) => c.name === colour))
    if (price) {
      const [min, max] = price.split('-').map((v) => (v === '' ? undefined : Number(v)))
      items = items.filter((p) => (min === undefined || p.price >= min) && (max === undefined || p.price < max))
    }
    if (sort === 'price-asc') items = [...items].sort((a, b) => a.price - b.price)
    if (sort === 'price-desc') items = [...items].sort((a, b) => b.price - a.price)
    if (sort === 'new') items = [...items].sort((a, b) => (b.badge === 'New' ? 1 : 0) - (a.badge === 'New' ? 1 : 0))
    if (sort === 'featured') items = [...items].sort((a, b) => (b.featured ? 1 : 0) - (a.featured ? 1 : 0))
    return items
  }, [dept, category, size, colour, price, query, sort])

  const inDepartment = useMemo(() => products.filter((p) => !dept || p.department === dept), [dept])
  const title = category ? categories.find((c) => c.key === category)?.label ?? 'All clothing' : dept ? departmentLabel(dept) : 'All clothing'
  usePageTitle('Shop')

  const active: { key: string; value: string; label: string }[] = [
    ...(dept ? [{ key: 'dept', value: dept, label: departmentLabel(dept) }] : []),
    ...(category ? [{ key: 'category', value: category, label: categories.find((c) => c.key === category)?.label ?? category }] : []),
    ...(size ? [{ key: 'size', value: size, label: `Size ${size}` }] : []),
    ...(colour ? [{ key: 'colour', value: colour, label: colour }] : []),
    ...(price ? [{ key: 'price', value: price, label: priceOptions.find((p) => p.key === price)?.label ?? price }] : []),
    ...(query ? [{ key: 'q', value: q, label: `Search: ${q}` }] : []),
  ]

  const filters = (
    <div className="flex flex-col gap-7">
      <FilterGroup label="Department">
        {[{ key: '', label: 'Everyone' }, ...departments.map((d) => ({ key: d.key as Department | '', label: d.label }))].map((d) => (
          <FilterOption key={d.key} active={dept === d.key} onClick={() => update({ dept: d.key })}>
            {d.label}
            <span className="ml-auto text-[12.5px] tabular-nums text-faint">
              {d.key ? products.filter((p) => p.department === d.key).length : products.length}
            </span>
          </FilterOption>
        ))}
      </FilterGroup>

      <FilterGroup label="Category">
        {[{ key: '', label: 'All categories' }, ...categories.map((c) => ({ key: c.key as string, label: c.label }))].map((c) => (
          <FilterOption key={c.key} active={category === c.key} onClick={() => update({ category: c.key })}>
            {c.label}
            <span className="ml-auto text-[12.5px] tabular-nums text-faint">
              {c.key ? inDepartment.filter((p) => p.category === c.key).length : inDepartment.length}
            </span>
          </FilterOption>
        ))}
      </FilterGroup>

      <FilterGroup label="Size">
        <div className="mt-1 flex flex-wrap gap-1.5">
          {allSizes.map((s) => (
            <button
              key={s}
              type="button"
              aria-pressed={size === s}
              onClick={() => update({ size: size === s ? '' : s })}
              className={cx(
                'h-9 rounded-[11px] border px-3 text-[13px] transition-colors',
                size === s ? 'border-fg bg-fg text-bg' : 'border-line-strong text-muted hover:border-fg hover:text-fg',
              )}
            >
              {s}
            </button>
          ))}
        </div>
      </FilterGroup>

      <FilterGroup label="Colour">
        <ul className="mt-1 flex flex-col gap-0.5">
          {allColours.map((c) => (
            <FilterOption key={c.name} active={colour === c.name} onClick={() => update({ colour: colour === c.name ? '' : c.name })}>
              <span className="round size-4 shrink-0 rounded-full border border-line-strong" style={{ background: c.hex }} />
              {c.name}
              <span className="ml-auto text-[12.5px] tabular-nums text-faint">{inDepartment.filter((p) => p.colours.some((x) => x.name === c.name)).length}</span>
            </FilterOption>
          ))}
        </ul>
      </FilterGroup>

      <FilterGroup label="Price">
        {priceOptions.map((p) => (
          <FilterOption key={p.key} active={price === p.key} onClick={() => update({ price: p.key })}>
            {p.label}
          </FilterOption>
        ))}
      </FilterGroup>
    </div>
  )

  return (
    <Container className="pt-10 sm:pt-14">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[14px] text-muted">Shop</p>
          <h1 className="font-display mt-2 text-[44px] sm:text-[56px]">
            {title} <span className="text-[24px] text-faint">{list.length}</span>
          </h1>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="secondary" size="sm" className="lg:hidden" onClick={() => setMobileOpen(true)}>
            <SlidersHorizontal />
            Filters{active.length > 0 && ` (${active.length})`}
          </Button>
          <label className="relative">
            <span className="sr-only">Search the shop</span>
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted" />
            <input
              type="search"
              value={q}
              onChange={(e) => update({ q: e.target.value })}
              placeholder="Search pieces"
              className="h-10 w-[180px] rounded-[12px] border border-line-strong bg-transparent pl-9 pr-3 text-[14px] placeholder:text-faint focus:border-fg focus:outline-none sm:w-[220px]"
            />
          </label>
          <label className="relative">
            <span className="sr-only">Sort</span>
            <select value={sort} onChange={(e) => update({ sort: e.target.value })} className="h-10 appearance-none rounded-[12px] border border-line-strong bg-transparent pl-4 pr-9 text-[14px] focus:border-fg focus:outline-none">
              {sortOptions.map((s) => (
                <option key={s.key} value={s.key}>
                  {s.label}
                </option>
              ))}
            </select>
            <svg className="pointer-events-none absolute right-3 top-1/2 size-4 -translate-y-1/2 text-muted" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="m6 9 6 6 6-6" />
            </svg>
          </label>
        </div>
      </div>

      {active.length > 0 && (
        <div className="mt-6 flex flex-wrap items-center gap-2">
          {active.map((f) => (
            <button
              key={f.key}
              type="button"
              onClick={() => update({ [f.key]: '' })}
              className="inline-flex h-8 items-center gap-1.5 rounded-[10px] bg-surface-2 px-3 text-[13px] transition-colors hover:bg-line"
            >
              {f.label}
              <X className="size-3.5 text-muted" />
            </button>
          ))}
          <button type="button" onClick={() => update({ dept: '', category: '', size: '', colour: '', price: '', q: '' })} className="ml-1 text-[13px] text-muted underline underline-offset-4 hover:text-fg">
            Clear all
          </button>
        </div>
      )}

      <div className="mt-10 grid gap-10 lg:grid-cols-[230px_1fr] lg:gap-14">
        <aside className="hidden lg:block">
          <div className="sticky top-24 max-h-[calc(100vh-8rem)] overflow-y-auto pb-6 pr-1 scrollbar-none">{filters}</div>
        </aside>
        <div>
          <motion.div layout className="grid grid-cols-2 gap-x-4 gap-y-10 xl:grid-cols-3 xl:gap-x-6">
            <AnimatePresence mode="popLayout">
              {list.map((p, i) => (
                <motion.div key={p.slug} layout initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.3 }}>
                  <ProductCard product={p} index={i} />
                </motion.div>
              ))}
            </AnimatePresence>
          </motion.div>
          {list.length === 0 && (
            <div className="py-24 text-center">
              <p className="font-display text-[32px]">Nothing in this combination yet</p>
              <p className="mx-auto mt-2 max-w-sm text-[15px] text-muted">Try another size or colour, or clear the filters to see the whole collection.</p>
              <Button variant="secondary" className="mt-6" onClick={() => update({ dept: '', category: '', size: '', colour: '', price: '', q: '' })}>
                Clear filters
              </Button>
            </div>
          )}
        </div>
      </div>

      <AnimatePresence>
        {mobileOpen && (
          <motion.div className="fixed inset-0 z-50 bg-fg/30 lg:hidden" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setMobileOpen(false)}>
            <motion.div
              initial={{ y: 40, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: 40, opacity: 0 }}
              transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
              className="absolute inset-x-2 bottom-2 max-h-[85vh] overflow-y-auto rounded-dialog bg-bg p-6 shadow-drawer"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between">
                <p className="font-display text-[28px]">Filters</p>
                <button type="button" aria-label="Close" onClick={() => setMobileOpen(false)} className="grid size-10 place-items-center rounded-control hover:bg-surface-2">
                  <X className="size-5" />
                </button>
              </div>
              <div className="mt-6">{filters}</div>
              <Button className="mt-8 w-full" onClick={() => setMobileOpen(false)}>
                Show {list.length} {list.length === 1 ? 'piece' : 'pieces'}
              </Button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </Container>
  )
}

function FilterGroup({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <p className="text-[13px] font-medium">{label}</p>
      <ul className="mt-2 flex flex-col gap-0.5">{children}</ul>
    </div>
  )
}

function FilterOption({ active, onClick, children }: { active: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <li>
      <button
        type="button"
        onClick={onClick}
        aria-pressed={active}
        className={cx('flex h-9 w-full items-center gap-2 rounded-[11px] px-2.5 text-left text-[14px] transition-colors', active ? 'bg-surface-2 text-fg' : 'text-muted hover:text-fg')}
      >
        {children}
      </button>
    </li>
  )
}
