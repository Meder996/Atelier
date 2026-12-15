import { Link } from 'react-router'

import { ButtonLink, Container, Reveal } from '../components/ui'
import { usePageTitle } from '../lib/usePageTitle'

export function About() {
  usePageTitle('About')
  return (
    <Container className="pt-10 sm:pt-16">
      <div className="max-w-3xl">
        <p className="text-[14px] text-muted">The atelier</p>
        <h1 className="font-display mt-3 text-balance text-[48px] leading-[1] sm:text-[72px]">Clothes for women and men, made in runs of forty</h1>
      </div>
      <Reveal className="image-frame mt-12 aspect-[16/9] rounded-[32px]">
        <img src="/photos/editorial/lookbook.jpg" alt="A sunlit atelier with garments on a rail" className="size-full object-cover" />
      </Reveal>
      <div className="mt-16 grid gap-12 lg:grid-cols-[1fr_2fr]">
        <Reveal>
          <p className="font-display text-[32px] leading-[1.1]">We started with one shirt pattern and a borrowed sewing machine.</p>
        </Reveal>
        <Reveal delay={0.1} className="flex flex-col gap-5 text-[17px] leading-relaxed text-muted">
          <p>
            Atelier began in 2019 in a two-room studio, cutting a single poplin shirt in three sizes. People asked for it in another colour, then in a dress, then for their partner. The collection grew from there, never faster than we could check the fit ourselves.
          </p>
          <p>
            Today we work with two family-run mills in Portugal and Italy and a small sewing room twenty minutes from the studio. We make forty to eighty of each piece, in natural fibres, and we keep the patterns on the shelf so a good thing can come back.
          </p>
          <p>
            Everything ships from the studio in recycled packaging. If the fit is not right, send it back within thirty days and we will exchange or refund it. Read more in <Link to="/help/shipping" className="text-fg underline underline-offset-4">Shipping</Link> and <Link to="/help/returns" className="text-fg underline underline-offset-4">Returns</Link>.
          </p>
          <ButtonLink to="/shop" className="mt-2 self-start">
            Shop the collection
          </ButtonLink>
        </Reveal>
      </div>
      <dl className="mt-20 grid gap-8 border-t border-line pt-10 sm:grid-cols-3">
        {[
          ['Pieces this season', '32'],
          ['Sizes, XS to XXL', '7'],
          ['Returned last year', '0.8%'],
        ].map(([label, value]) => (
          <div key={label}>
            <dt className="text-[14px] text-muted">{label}</dt>
            <dd className="font-display mt-2 text-[48px] leading-none">{value}</dd>
          </div>
        ))}
      </dl>
    </Container>
  )
}
