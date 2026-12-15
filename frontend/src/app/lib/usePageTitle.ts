import { useEffect } from 'react'

// Sets the browser tab title for a screen; the home page keeps the default
// from index.html.
export function usePageTitle(title?: string) {
  useEffect(() => {
    document.title = title ? `${title} — Atelier` : 'Atelier — Clothing for women and men'
  }, [title])
}
