import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'

import { bySlug, type Product } from '../../../../shared/products'

export interface CartLine {
  slug: string
  size?: string
  color?: string
  quantity: number
}

interface CartState {
  lines: CartLine[]
  open: boolean
  add: (product: Product, size?: string, color?: string, quantity?: number) => void
  setQuantity: (slug: string, size: string | undefined, color: string | undefined, quantity: number) => void
  remove: (slug: string, size?: string, color?: string) => void
  clear: () => void
  setOpen: (open: boolean) => void
  count: number
  subtotal: number
  items: (CartLine & { product: Product })[]
}

const CartContext = createContext<CartState | null>(null)
const KEY = 'your-store-cart'

export function CartProvider({ children }: { children: ReactNode }) {
  const [lines, setLines] = useState<CartLine[]>(() => {
    try {
      const raw = localStorage.getItem(KEY)
      return raw ? (JSON.parse(raw) as CartLine[]).filter((l) => bySlug(l.slug)) : []
    } catch {
      return []
    }
  })
  const [open, setOpen] = useState(false)

  useEffect(() => {
    localStorage.setItem(KEY, JSON.stringify(lines))
  }, [lines])

  const same = (a: CartLine, slug: string, size?: string, color?: string) =>
    a.slug === slug && (a.size ?? '') === (size ?? '') && (a.color ?? '') === (color ?? '')

  const add = useCallback((product: Product, size?: string, color?: string, quantity = 1) => {
    setLines((prev) => {
      const existing = prev.find((l) => same(l, product.slug, size, color))
      if (existing) return prev.map((l) => (l === existing ? { ...l, quantity: l.quantity + quantity } : l))
      return [...prev, { slug: product.slug, size, color, quantity }]
    })
    setOpen(true)
  }, [])

  const setQuantity = useCallback((slug: string, size: string | undefined, color: string | undefined, quantity: number) => {
    setLines((prev) => (quantity <= 0 ? prev.filter((l) => !same(l, slug, size, color)) : prev.map((l) => (same(l, slug, size, color) ? { ...l, quantity } : l))))
  }, [])

  const remove = useCallback((slug: string, size?: string, color?: string) => setLines((prev) => prev.filter((l) => !same(l, slug, size, color))), [])
  const clear = useCallback(() => setLines([]), [])

  const value = useMemo<CartState>(() => {
    const items = lines.map((l) => ({ ...l, product: bySlug(l.slug)! }))
    return {
      lines,
      open,
      add,
      setQuantity,
      remove,
      clear,
      setOpen,
      items,
      count: items.reduce((n, l) => n + l.quantity, 0),
      subtotal: items.reduce((n, l) => n + l.quantity * l.product.price, 0),
    }
  }, [lines, open, add, setQuantity, remove, clear])

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>
}

export function useCart(): CartState {
  const ctx = useContext(CartContext)
  if (!ctx) throw new Error('useCart outside CartProvider')
  return ctx
}

export const money = (value: number) => `$${value.toFixed(value % 1 === 0 ? 0 : 2)}`
