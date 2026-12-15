import { ButtonLink, Container } from '../components/ui'
import { usePageTitle } from '../lib/usePageTitle'

export function NotFound() {
  usePageTitle('Page not found')
  return (
    <Container className="pt-20 sm:pt-28">
      <div className="mx-auto max-w-md text-center">
        <p className="text-[14px] text-muted">404</p>
        <h1 className="font-display mt-3 text-[44px] leading-[1.02] sm:text-[56px]">This page is not here</h1>
        <p className="mt-4 text-[16px] leading-relaxed text-muted">The link may be old, or the piece may have sold out. The collection is still open.</p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <ButtonLink to="/shop">Shop the collection</ButtonLink>
          <ButtonLink to="/" variant="secondary">
            Go to the home page
          </ButtonLink>
        </div>
      </div>
    </Container>
  )
}
