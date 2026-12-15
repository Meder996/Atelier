// The catalogue for a clothing store. Images live in public/images/clothing.
// Prices are in whole currency units.

export type Department = 'women' | 'men' | 'unisex'
export type Category =
  | 'dresses'
  | 'jumpsuits'
  | 'tops'
  | 'shirts'
  | 'tees'
  | 'knitwear'
  | 'sweats'
  | 'outerwear'
  | 'skirts'
  | 'trousers'
  | 'denim'
  | 'shorts'
  | 'accessories'

export interface Colour {
  name: string
  hex: string
}

const C: Record<string, Colour> = {
  ecru: { name: 'Ecru', hex: '#efe7d8' },
  oat: { name: 'Oat', hex: '#dccdb6' },
  sand: { name: 'Sand', hex: '#cbb79a' },
  camel: { name: 'Camel', hex: '#b08a5e' },
  tan: { name: 'Tan', hex: '#a97c50' },
  espresso: { name: 'Espresso', hex: '#4a3728' },
  charcoal: { name: 'Charcoal', hex: '#3b3a37' },
  black: { name: 'Black', hex: '#1c1a17' },
  ink: { name: 'Ink', hex: '#252b33' },
  navy: { name: 'Navy', hex: '#2b3550' },
  olive: { name: 'Olive', hex: '#5f6347' },
  moss: { name: 'Moss', hex: '#6b7355' },
  sage: { name: 'Sage', hex: '#a8b29c' },
  stone: { name: 'Stone', hex: '#b8b2a6' },
  grey: { name: 'Grey', hex: '#8b8883' },
  sky: { name: 'Sky', hex: '#b7c6d3' },
  stoneblue: { name: 'Stone blue', hex: '#7f95a6' },
  midblue: { name: 'Mid blue', hex: '#5b7ca0' },
  indigo: { name: 'Indigo', hex: '#3b4a63' },
  rinse: { name: 'Rinse', hex: '#303d4d' },
  clay: { name: 'Clay', hex: '#b4755a' },
  white: { name: 'White', hex: '#f7f4ee' },
  natural: { name: 'Natural', hex: '#e3d6bf' },
  tortoise: { name: 'Tortoise', hex: '#8a5a32' },
  cream: { name: 'Cream', hex: '#eee2cc' },
}

export const departments: { key: Department; label: string; image: string; blurb: string }[] = [
  { key: 'women', label: 'Women', image: '/images/clothing/women-dresses.jpg', blurb: 'Dresses, knits and soft tailoring' },
  { key: 'men', label: 'Men', image: '/images/clothing/men-shirts.jpg', blurb: 'Shirting, denim and workwear' },
  { key: 'unisex', label: 'Accessories', image: '/images/clothing/accessories.jpg', blurb: 'Leather, wool and canvas' },
]

export const categories: { key: Category; label: string; blurb: string }[] = [
  { key: 'dresses', label: 'Dresses', blurb: 'Slips, shirts and midis' },
  { key: 'jumpsuits', label: 'Jumpsuits', blurb: 'One-pieces, all day' },
  { key: 'tops', label: 'Tops', blurb: 'Tees, camis and poplin' },
  { key: 'shirts', label: 'Shirts', blurb: 'Linen, oxford and flannel' },
  { key: 'tees', label: 'T-shirts', blurb: 'Heavyweight, everyday' },
  { key: 'knitwear', label: 'Knitwear', blurb: 'Wool, merino, cashmere and polos' },
  { key: 'sweats', label: 'Sweatshirts', blurb: 'Loopback and brushed cotton' },
  { key: 'outerwear', label: 'Outerwear', blurb: 'Coats, jackets and quilted layers' },
  { key: 'skirts', label: 'Skirts', blurb: 'Pleated, denim and bias cut' },
  { key: 'trousers', label: 'Trousers', blurb: 'Wide leg, pleated and tailored' },
  { key: 'denim', label: 'Denim', blurb: 'Jeans and jackets, washed once' },
  { key: 'shorts', label: 'Shorts', blurb: 'Linen and cotton, cut easy' },
  { key: 'accessories', label: 'Accessories', blurb: 'Bags, hats, belts, scarves and eyewear' },
]

export interface Product {
  slug: string
  name: string
  price: number
  compareAt?: number
  department: Department
  category: Category
  image: string
  /** Alternate photo shown when a colourway is picked, keyed by colour name. */
  colourImages?: Record<string, string>
  badge?: 'New' | 'Bestseller' | 'Low stock'
  short: string
  description: string
  details: string[]
  materials: string
  sizes: string[]
  colours: Colour[]
  fit: string
  featured?: boolean
}

const womenSizes = ['XS', 'S', 'M', 'L', 'XL']
const menSizes = ['S', 'M', 'L', 'XL', 'XXL']
const oneSize = ['One size']

export const products: Product[] = [
  // Women
  {
    slug: 'linen-slip-dress',
    name: 'Linen slip dress',
    price: 168,
    department: 'women',
    category: 'dresses',
    image: '/images/clothing/women-dresses.jpg',
    colourImages: {
      Oat: '/images/clothing/women-dresses.jpg',
      Charcoal: '/images/clothing/women-dresses-charcoal.jpg',
      Clay: '/images/clothing/women-dresses-clay.jpg',
    },
    badge: 'New',
    short: 'Oat linen, bias cut',
    description:
      'A bias-cut slip that skims instead of clinging. Cut from washed European linen with a fine adjustable strap and a hem that falls just below the calf.',
    details: ['Midi length, 118 cm from shoulder', 'Adjustable straps', 'Fully lined bodice', 'Machine wash cool, line dry'],
    materials: '100% washed European flax linen, garment-dyed in small batches.',
    sizes: womenSizes,
    colours: [C.oat, C.charcoal, C.clay],
    fit: 'Relaxed through the body, true to size',
    featured: true,
  },
  {
    slug: 'poplin-shirt-dress',
    name: 'Poplin shirt dress',
    price: 148,
    department: 'women',
    category: 'dresses',
    image: '/images/clothing/women-dresses.jpg',
    short: 'Crisp cotton, belted',
    description:
      'The shirt you already live in, lengthened. A clean placket, a removable belt and deep side pockets that hold a phone without pulling.',
    details: ['Midi length', 'Removable self belt', 'Side seam pockets', 'Machine wash cold'],
    materials: '100% organic cotton poplin, 120 gsm.',
    sizes: womenSizes,
    colours: [C.white, C.sky, C.stone],
    fit: 'Straight fit, size down for a closer line',
  },
  {
    slug: 'cotton-poplin-shirt',
    name: 'Cotton poplin shirt',
    price: 98,
    department: 'women',
    category: 'tops',
    image: '/images/clothing/women-tops.jpg',
    badge: 'Bestseller',
    short: 'Ivory, relaxed collar',
    description:
      'A soft-collared poplin shirt with a longer back hem and a generous body. Wear it buttoned, open, or half-tucked into trousers.',
    details: ['Relaxed fit', 'Mother-of-pearl buttons', 'Curved hem', 'Machine wash cold'],
    materials: '100% organic cotton poplin.',
    sizes: womenSizes,
    colours: [C.white, C.stoneblue, C.sand],
    fit: 'Oversized, take your usual size',
    featured: true,
  },
  {
    slug: 'boxy-cotton-tee',
    name: 'Boxy cotton tee',
    price: 48,
    department: 'women',
    category: 'tops',
    image: '/images/clothing/women-tops.jpg',
    colourImages: {
      Sage: '/images/clothing/women-tops-sage.jpg',
    },
    short: 'Heavyweight jersey',
    description:
      'A square, cropped tee in a dense 240 gsm jersey that holds its shape. Ribbed neck, dropped shoulder, nothing else.',
    details: ['240 gsm jersey', 'Cropped boxy fit', 'Pre-shrunk', 'Machine wash cold'],
    materials: '100% organic cotton jersey.',
    sizes: womenSizes,
    colours: [C.white, C.black, C.oat, C.sage],
    fit: 'Boxy and short, size up for length',
  },
  {
    slug: 'silk-camisole',
    name: 'Silk camisole',
    price: 88,
    compareAt: 118,
    department: 'women',
    category: 'tops',
    image: '/images/clothing/women-tops.jpg',
    short: 'Sandwashed silk',
    description:
      'A simple V-neck camisole in sandwashed silk with a subtle lustre. French seams, adjustable straps, and enough weight to fall properly.',
    details: ['Sandwashed 19mm silk', 'French seams', 'Adjustable straps', 'Hand wash cool'],
    materials: '100% mulberry silk, sandwashed for a matte finish.',
    sizes: womenSizes,
    colours: [C.ecru, C.espresso, C.ink],
    fit: 'Close fit, true to size',
  },
  {
    slug: 'chunky-wool-sweater',
    name: 'Chunky wool sweater',
    price: 188,
    department: 'women',
    category: 'knitwear',
    image: '/images/clothing/women-knitwear.jpg',
    colourImages: {
      Oat: '/images/clothing/women-knitwear.jpg',
      Moss: '/images/clothing/women-knitwear-moss.jpg',
      Charcoal: '/images/clothing/women-knitwear-charcoal.jpg',
    },
    badge: 'Bestseller',
    short: 'Oat lambswool, oversized',
    description:
      'Knitted from a soft lambswool yarn on a 5-gauge machine, then washed so it blooms. Dropped shoulders and a rolled neck make it the sweater you reach for first.',
    details: ['5-gauge lambswool', 'Dropped shoulder', 'Hand wash cool, dry flat', 'Knitted in Portugal'],
    materials: '80% lambswool, 20% recycled nylon.',
    sizes: womenSizes,
    colours: [C.oat, C.moss, C.charcoal],
    fit: 'Oversized, take your usual size',
    featured: true,
  },
  {
    slug: 'merino-cardigan',
    name: 'Fine merino cardigan',
    price: 148,
    department: 'women',
    category: 'knitwear',
    image: '/images/clothing/women-knitwear.jpg',
    short: 'Charcoal, slim rib',
    description:
      'A fine-gauge merino cardigan that layers under a coat without bulk. Small horn buttons and a ribbed hem that sits at the hip.',
    details: ['14-gauge merino', 'Horn buttons', 'Ribbed cuffs and hem', 'Hand wash cool'],
    materials: '100% extra-fine merino wool.',
    sizes: womenSizes,
    colours: [C.charcoal, C.camel, C.ecru],
    fit: 'Slim fit, size up to layer',
  },
  {
    slug: 'camel-wool-overcoat',
    name: 'Camel wool overcoat',
    price: 348,
    department: 'women',
    category: 'outerwear',
    image: '/images/clothing/women-outerwear.jpg',
    colourImages: {
      Camel: '/images/clothing/women-outerwear.jpg',
      Olive: '/images/clothing/women-outerwear-olive.jpg',
    },
    badge: 'Bestseller',
    short: 'Double-faced wool',
    description:
      'A single-breasted coat with a clean shoulder and a deep back vent. The double-faced wool is pressed rather than lined, so it stays light on the shoulders.',
    details: ['Knee length', 'Two welt pockets', 'Unlined, bound seams', 'Dry clean only'],
    materials: '90% virgin wool, 10% cashmere, woven in Italy.',
    sizes: womenSizes,
    colours: [C.camel, C.charcoal, C.olive],
    fit: 'Straight fit, fits over a sweater',
    featured: true,
  },
  {
    slug: 'quilted-liner-jacket',
    name: 'Quilted liner jacket',
    price: 228,
    department: 'women',
    category: 'outerwear',
    image: '/images/clothing/women-outerwear.jpg',
    badge: 'New',
    short: 'Olive, recycled down',
    description:
      'A thin diamond-quilted jacket built for the in-between weeks. Packs into its own pocket, snaps at the front, and works under a coat in winter.',
    details: ['Diamond quilting', 'Snap front', 'Packs into pocket', 'Machine wash cold'],
    materials: 'Recycled polyester shell with recycled down fill.',
    sizes: womenSizes,
    colours: [C.olive, C.ink, C.sand],
    fit: 'Close fit, size up for layering',
  },
  {
    slug: 'pleated-midi-skirt',
    name: 'Pleated midi skirt',
    price: 138,
    department: 'women',
    category: 'skirts',
    image: '/images/clothing/women-skirts.jpg',
    colourImages: {
      Sand: '/images/clothing/women-skirts-sand.jpg',
    },
    short: 'Charcoal, knife pleat',
    description:
      'Sharp knife pleats that open as you walk, set into a flat waistband. Long enough to cover a boot, light enough to move.',
    details: ['Midi length', 'Concealed side zip', 'Flat front waistband', 'Hand wash or dry clean'],
    materials: '100% recycled polyester crepe.',
    sizes: womenSizes,
    colours: [C.charcoal, C.sand, C.moss],
    fit: 'High waisted, true to size',
    featured: true,
  },
  {
    slug: 'denim-maxi-skirt',
    name: 'Denim maxi skirt',
    price: 128,
    department: 'women',
    category: 'skirts',
    image: '/images/clothing/women-skirts.jpg',
    badge: 'New',
    short: 'Indigo, front split',
    description:
      'A floor-grazing A-line skirt in rigid denim with a front split for walking. Five-pocket detailing, big enough to be useful.',
    details: ['Maxi length', 'Front split', 'Five-pocket construction', 'Machine wash cold, inside out'],
    materials: '100% cotton denim, 12 oz.',
    sizes: womenSizes,
    colours: [C.indigo, C.rinse],
    fit: 'High waisted, straight through the hip',
  },
  {
    slug: 'wide-leg-wool-trouser',
    name: 'Wide-leg wool trouser',
    price: 158,
    department: 'women',
    category: 'trousers',
    image: '/images/clothing/women-trousers.jpg',
    short: 'Cream, pressed crease',
    description:
      'A high-waisted trouser with a pressed front crease and a wide, pooling leg. Cut from a fluid wool blend that holds the line without ironing.',
    details: ['High rise', 'Pressed crease', 'Side pockets', 'Dry clean'],
    materials: '98% virgin wool, 2% elastane.',
    sizes: womenSizes,
    colours: [C.ecru, C.black, C.stoneblue],
    fit: 'High rise, long inseam',
    featured: true,
  },
  {
    slug: 'straight-leg-jean',
    name: 'Straight-leg jean',
    price: 128,
    department: 'women',
    category: 'denim',
    image: '/images/clothing/women-denim.jpg',
    badge: 'Bestseller',
    short: 'Mid blue, full length',
    description:
      'A true straight jean with a mid rise and a clean, full-length leg. Rigid denim that softens into your own shape after a few wears.',
    details: ['Mid rise, straight leg', 'Full length 78 cm inseam', 'Button fly', 'Machine wash cold'],
    materials: '100% cotton selvedge denim, 13 oz.',
    sizes: womenSizes,
    colours: [C.midblue, C.rinse, C.ecru],
    fit: 'Relaxed straight, true to size',
    featured: true,
  },
  {
    slug: 'cropped-denim-jacket',
    name: 'Cropped denim jacket',
    price: 178,
    department: 'women',
    category: 'denim',
    image: '/images/clothing/women-denim.jpg',
    short: 'Indigo, boxy crop',
    description:
      'A boxy, cropped take on the trucker jacket, with a slightly wider sleeve so it fits over a knit. Washed once for a deep, even indigo.',
    details: ['Cropped boxy fit', 'Chest flap pockets', 'Adjustable waist tabs', 'Machine wash cold'],
    materials: '100% cotton denim, 14 oz.',
    sizes: womenSizes,
    colours: [C.indigo, C.rinse],
    fit: 'Boxy, size up to layer',
  },

  // Men
  {
    slug: 'linen-camp-shirt',
    name: 'Linen camp shirt',
    price: 118,
    department: 'men',
    category: 'shirts',
    image: '/images/clothing/men-shirts.jpg',
    badge: 'Bestseller',
    short: 'Stone blue, open collar',
    description:
      'A relaxed camp-collar shirt in a heavier linen that hangs rather than clings. One chest pocket, a straight hem, and no logo anywhere.',
    details: ['Camp collar', 'Straight hem', 'Chest pocket', 'Machine wash cool'],
    materials: '100% European flax linen, 170 gsm.',
    sizes: menSizes,
    colours: [C.stoneblue, C.ecru, C.olive],
    fit: 'Relaxed, true to size',
    featured: true,
  },
  {
    slug: 'oxford-shirt',
    name: 'Oxford shirt',
    price: 108,
    department: 'men',
    category: 'shirts',
    image: '/images/clothing/men-shirts.jpg',
    colourImages: {
      Sky: '/images/clothing/men-shirts-sky.jpg',
    },
    short: 'White, button-down',
    description:
      'The standard Oxford, done properly: a soft roll to the collar, a box pleat at the back and just enough length to stay tucked.',
    details: ['Button-down collar', 'Box pleat', 'Single-needle stitching', 'Machine wash cold'],
    materials: '100% organic cotton oxford cloth.',
    sizes: menSizes,
    colours: [C.white, C.sky, C.stone],
    fit: 'Regular fit',
    featured: true,
  },
  {
    slug: 'heavyweight-tee',
    name: 'Heavyweight tee',
    price: 52,
    department: 'men',
    category: 'tees',
    image: '/images/clothing/men-tees.jpg',
    colourImages: {
      Charcoal: '/images/clothing/men-tees.jpg',
      White: '/images/clothing/men-tees-white.jpg',
      Olive: '/images/clothing/men-tees-olive.jpg',
    },
    badge: 'Bestseller',
    short: 'Charcoal, 260 gsm',
    description:
      'A dense, dry-handle tee with a sturdy ribbed collar that survives a hundred washes. Cut straight, with a sleeve that ends where it should.',
    details: ['260 gsm jersey', 'Ribbed collar', 'Pre-shrunk', 'Machine wash cold'],
    materials: '100% organic cotton, knit and dyed in Portugal.',
    sizes: menSizes,
    colours: [C.charcoal, C.white, C.sand, C.olive],
    fit: 'Regular fit',
    featured: true,
  },
  {
    slug: 'pocket-tee',
    name: 'Pocket tee',
    price: 44,
    department: 'men',
    category: 'tees',
    image: '/images/clothing/men-tees.jpg',
    short: 'Oat, garment dyed',
    description:
      'A lighter tee, garment dyed so the colour sits soft and uneven. A single patch pocket and a slightly boxy body.',
    details: ['180 gsm jersey', 'Patch pocket', 'Garment dyed', 'Machine wash cold'],
    materials: '100% cotton jersey.',
    sizes: menSizes,
    colours: [C.oat, C.ink, C.white],
    fit: 'Boxy regular fit',
  },
  {
    slug: 'fisherman-sweater',
    name: 'Fisherman sweater',
    price: 198,
    department: 'men',
    category: 'knitwear',
    image: '/images/clothing/men-knitwear.jpg',
    badge: 'Bestseller',
    short: 'Cream, cable knit',
    description:
      'A proper cable knit in a heavy, oily lambswool that sheds light rain. Ribbed cuffs, a rolled neck and a long body that stays over a belt.',
    details: ['7-gauge lambswool', 'Cable and rib knit', 'Hand wash cool, dry flat', 'Knitted in Ireland'],
    materials: '100% lambswool.',
    sizes: menSizes,
    colours: [C.ecru, C.navy, C.moss],
    fit: 'Regular fit, size up for a slouch',
    featured: true,
  },
  {
    slug: 'merino-crew',
    name: 'Merino crew',
    price: 138,
    department: 'men',
    category: 'knitwear',
    image: '/images/clothing/men-knitwear.jpg',
    short: 'Grey, fine gauge',
    description:
      'A fine-gauge merino crewneck that works under a jacket and on its own. Light, warm and quietly plain.',
    details: ['14-gauge merino', 'Ribbed neck, cuffs and hem', 'Hand wash cool', 'Knitted in Italy'],
    materials: '100% extra-fine merino wool.',
    sizes: menSizes,
    colours: [C.grey, C.black, C.navy],
    fit: 'Slim regular fit',
  },
  {
    slug: 'chore-jacket',
    name: 'Cotton chore jacket',
    price: 198,
    department: 'men',
    category: 'outerwear',
    image: '/images/clothing/men-outerwear.jpg',
    badge: 'New',
    short: 'Olive, three pockets',
    description:
      'A work jacket cut a little longer than the original French chore coats, with three patch pockets and a sturdy cotton twill that fades honestly.',
    details: ['Three patch pockets', 'Corozo buttons', 'Straight hem', 'Machine wash cold'],
    materials: '100% cotton twill, 11 oz.',
    sizes: menSizes,
    colours: [C.olive, C.indigo, C.ecru],
    fit: 'Relaxed, true to size',
    featured: true,
  },
  {
    slug: 'waxed-field-coat',
    name: 'Waxed field coat',
    price: 368,
    department: 'men',
    category: 'outerwear',
    image: '/images/clothing/men-outerwear.jpg',
    short: 'Tan, waxed cotton',
    description:
      'A four-pocket field coat in waxed British cotton. The wax dulls and creases with wear, which is the point. Storm cuffs, corduroy collar.',
    details: ['Waxed cotton, re-waxable', 'Four bellows pockets', 'Corduroy collar', 'Sponge clean only'],
    materials: '100% waxed cotton, 8 oz., with a cotton lining.',
    sizes: menSizes,
    colours: [C.tan, C.olive],
    fit: 'Roomy, fits a sweater',
  },
  {
    slug: 'pleated-chino',
    name: 'Pleated chino',
    price: 128,
    department: 'men',
    category: 'trousers',
    image: '/images/clothing/men-trousers.jpg',
    short: 'Cream, single pleat',
    description:
      'A single-pleat chino with a tapered leg and a high enough rise to sit properly. Garment washed so it feels broken in from the first wear.',
    details: ['Single forward pleat', 'Tapered leg', 'Side adjusters', 'Machine wash cold'],
    materials: '98% cotton, 2% elastane twill.',
    sizes: menSizes,
    colours: [C.ecru, C.stone, C.olive],
    fit: 'High rise, tapered leg',
    featured: true,
  },
  {
    slug: 'wool-trouser',
    name: 'Tailored wool trouser',
    price: 168,
    department: 'men',
    category: 'trousers',
    image: '/images/clothing/men-trousers.jpg',
    short: 'Charcoal, flat front',
    description:
      'A flat-front wool trouser with a clean waistband and a straight leg. Dressy without shine, comfortable enough for a long day.',
    details: ['Flat front', 'Straight leg', 'Unfinished hem', 'Dry clean'],
    materials: '100% virgin wool, woven in Italy.',
    sizes: menSizes,
    colours: [C.charcoal, C.navy, C.stone],
    fit: 'Regular, straight leg',
  },
  {
    slug: 'straight-jean-men',
    name: 'Straight jean',
    price: 138,
    department: 'men',
    category: 'denim',
    image: '/images/clothing/men-denim.jpg',
    colourImages: {
      Rinse: '/images/clothing/men-denim.jpg',
      'Mid blue': '/images/clothing/men-denim-midblue.jpg',
    },
    short: 'Rinse, selvedge',
    description:
      'A straight-leg jean in Japanese selvedge denim, rinse washed once so it is soft on day one but still fades with you. Button fly, hidden rivets.',
    details: ['Japanese selvedge denim, 14 oz.', 'Button fly', 'Hidden rivets', 'Machine wash cold, rarely'],
    materials: '100% cotton selvedge denim.',
    sizes: menSizes,
    colours: [C.rinse, C.midblue, C.black],
    fit: 'Mid rise, straight leg',
    featured: true,
  },
  {
    slug: 'denim-jacket',
    name: 'Denim jacket',
    price: 188,
    department: 'men',
    category: 'denim',
    image: '/images/clothing/men-denim.jpg',
    badge: 'New',
    short: 'Indigo, classic trucker',
    description:
      'The trucker jacket, cut with a slightly longer body and a wider sleeve so it layers over a hoodie or a knit without strain.',
    details: ['Classic trucker fit', 'Chest and hand pockets', 'Adjustable waist tabs', 'Machine wash cold'],
    materials: '100% cotton denim, 13.5 oz.',
    sizes: menSizes,
    colours: [C.indigo, C.rinse],
    fit: 'Regular, size up to layer',
  },
  {
    slug: 'linen-short',
    name: 'Linen short',
    price: 78,
    department: 'men',
    category: 'shorts',
    image: '/images/clothing/men-trousers.jpg',
    short: 'Sand, 7-inch inseam',
    description:
      'A relaxed linen-blend short with an elastic back waist and a 7-inch inseam — long enough to be respectable, short enough to be cool.',
    details: ['7-inch inseam', 'Elastic back waist', 'Side pockets', 'Machine wash cool'],
    materials: '55% linen, 45% cotton.',
    sizes: menSizes,
    colours: [C.sand, C.navy, C.olive],
    fit: 'Relaxed, true to size',
  },

  // Accessories
  {
    slug: 'leather-belt',
    name: 'Vegetable-tanned belt',
    price: 88,
    department: 'unisex',
    category: 'accessories',
    image: '/images/clothing/accessories.jpg',
    colourImages: {
      Tan: '/images/clothing/accessories.jpg',
      Black: '/images/clothing/accessories-belt-black.jpg',
    },
    short: 'Tan leather, brass buckle',
    description:
      'A 3 cm belt cut from a single hide of vegetable-tanned leather, with a solid brass buckle. It will darken where it bends.',
    details: ['3 cm wide', 'Solid brass buckle', 'Five holes', 'Condition occasionally'],
    materials: 'Vegetable-tanned full-grain leather.',
    sizes: oneSize,
    colours: [C.tan, C.black],
    fit: 'Cut to length in store, or trim at home',
  },
  {
    slug: 'wool-scarf',
    name: 'Lambswool scarf',
    price: 78,
    department: 'unisex',
    category: 'accessories',
    image: '/images/clothing/accessories.jpg',
    colourImages: {
      Charcoal: '/images/clothing/accessories-scarf-charcoal.jpg',
    },
    badge: 'New',
    short: 'Oat, brushed finish',
    description:
      'A wide, brushed lambswool scarf with hand-knotted fringe. Long enough to loop twice and still hang.',
    details: ['200 by 35 cm', 'Hand-knotted fringe', 'Hand wash cool', 'Woven in Scotland'],
    materials: '100% lambswool.',
    sizes: oneSize,
    colours: [C.oat, C.charcoal, C.moss],
    fit: 'One size',
  },
  {
    slug: 'canvas-tote',
    name: 'Canvas tote',
    price: 58,
    department: 'unisex',
    category: 'accessories',
    image: '/images/clothing/accessories.jpg',
    colourImages: {
      Natural: '/images/clothing/accessories.jpg',
      Ink: '/images/clothing/accessories-tote-ink.jpg',
    },
    short: 'Natural, 18 oz. canvas',
    description:
      'A heavy canvas tote with a flat base that lets it stand up, an inside pocket and handles long enough for a shoulder.',
    details: ['42 by 36 by 14 cm', 'Inner pocket', 'Boxed base', 'Spot clean'],
    materials: '18 oz. cotton canvas with leather handle tabs.',
    sizes: oneSize,
    colours: [C.natural, C.ink],
    fit: 'One size',
  },
  {
    slug: 'ribbed-socks',
    name: 'Ribbed socks, three pairs',
    price: 24,
    department: 'unisex',
    category: 'accessories',
    image: '/images/clothing/accessories.jpg',
    short: 'Oat, charcoal, moss',
    description:
      'A three-pack of ribbed cotton socks with a reinforced heel and a cuff that stays up. One colour per weekday.',
    details: ['Three pairs', 'Reinforced heel and toe', 'Machine wash warm', 'One size, fits 39 to 45'],
    materials: '80% organic cotton, 18% polyamide, 2% elastane.',
    sizes: oneSize,
    colours: [C.oat, C.charcoal, C.moss],
    fit: 'One size',
  },

  // More accessories
  {
    slug: 'leather-crossbody-bag',
    name: 'Leather crossbody bag',
    price: 168,
    department: 'unisex',
    category: 'accessories',
    image: '/images/clothing/accessories-bags.jpg',
    badge: 'New',
    short: 'Tan leather, brass clasp',
    description:
      'A small, structured bag with a single adjustable strap that sits at the hip. One main compartment, one flat pocket inside, and a brass clasp that opens with a push.',
    details: ['22 by 16 by 7 cm', 'Adjustable strap, 100 to 125 cm', 'Cotton twill lining', 'Condition the leather twice a year'],
    materials: 'Vegetable-tanned full-grain leather, lined in organic cotton twill.',
    sizes: oneSize,
    colours: [C.tan, C.black],
    fit: 'One size',
    featured: true,
  },
  {
    slug: 'cashmere-beanie',
    name: 'Cashmere beanie',
    price: 48,
    department: 'unisex',
    category: 'accessories',
    image: '/images/clothing/accessories-hats.jpg',
    badge: 'Bestseller',
    short: 'Oat cashmere, ribbed cuff',
    description:
      'A soft, close-fitting beanie knitted from a two-ply cashmere yarn. The cuff is deep enough to turn twice without pulling.',
    details: ['One size, fits 54 to 60 cm', 'Deep ribbed cuff', 'Hand wash cool, dry flat', 'Knitted in Scotland'],
    materials: '100% recycled cashmere.',
    sizes: oneSize,
    colours: [C.oat, C.charcoal, C.moss],
    fit: 'One size',
    featured: true,
  },
  {
    slug: 'leather-gloves',
    name: 'Lined leather gloves',
    price: 68,
    department: 'unisex',
    category: 'accessories',
    image: '/images/clothing/accessories-gloves.jpg',
    short: 'Camel leather, wool lined',
    description:
      'Hand-stitched gloves in a supple lambskin, lined in fine merino so they slip on without catching. Touchscreen-friendly at the thumb and index.',
    details: ['Hand stitched', 'Merino lining', 'Touchscreen thumb and index', 'Sponge clean only'],
    materials: 'Lambskin leather with a merino wool lining.',
    sizes: ['S', 'M', 'L'],
    colours: [C.camel, C.black],
    fit: 'Slim, true to size',
  },
  {
    slug: 'acetate-sunglasses',
    name: 'Acetate sunglasses',
    price: 88,
    department: 'unisex',
    category: 'accessories',
    image: '/images/clothing/accessories-sunglasses.jpg',
    short: 'Tortoise, rounded frame',
    description:
      'A rounded frame cut from Italian acetate and finished by hand, with a keyhole bridge and green-tinted lenses. Comes with a felt sleeve.',
    details: ['Rounded frame, 48 mm lens', 'Green UV400 lenses', 'Hand-polished acetate', 'Felt sleeve included'],
    materials: 'Italian acetate with CR-39 lenses.',
    sizes: oneSize,
    colours: [C.tortoise, C.black],
    fit: 'One size',
  },
  {
    slug: 'straw-sun-hat',
    name: 'Woven straw hat',
    price: 58,
    department: 'unisex',
    category: 'accessories',
    image: '/images/clothing/accessories-silk.jpg',
    short: 'Natural straw, wide brim',
    description:
      'A wide-brimmed hat woven from paper straw with a soft, packable crown and a cotton band inside for grip. Rolls flat for a bag.',
    details: ['8 cm brim', 'Adjustable inner band', 'Packable', 'Spot clean'],
    materials: 'Woven paper straw with a cotton inner band.',
    sizes: oneSize,
    colours: [C.natural, C.tan],
    fit: 'One size',
  },
  {
    slug: 'silk-bandana',
    name: 'Silk bandana',
    price: 42,
    department: 'unisex',
    category: 'accessories',
    image: '/images/clothing/accessories-silk.jpg',
    short: 'Clay, hand-rolled hem',
    description:
      'A square of washed silk with a hand-rolled hem, printed in small batches. Wear it at the neck, in the hair, or tied to a bag handle.',
    details: ['55 by 55 cm', 'Hand-rolled hem', 'Hand wash cool', 'Printed in Como, Italy'],
    materials: '100% washed silk twill.',
    sizes: oneSize,
    colours: [C.clay, C.sage, C.ink],
    fit: 'One size',
  },
  {
    slug: 'leather-card-holder',
    name: 'Leather card holder',
    price: 58,
    department: 'unisex',
    category: 'accessories',
    image: '/images/clothing/accessories-small.jpg',
    short: 'Tan leather, four slots',
    description:
      'A flat card holder with four slots and a central pocket for folded notes. Cut from the same vegetable-tanned hide as our belts.',
    details: ['Four card slots', 'Centre note pocket', '10 by 7.5 cm', 'Condition occasionally'],
    materials: 'Vegetable-tanned full-grain leather, raw edges.',
    sizes: oneSize,
    colours: [C.tan, C.black],
    fit: 'One size',
  },

  // More women
  {
    slug: 'wool-trench-coat',
    name: 'Wool trench coat',
    price: 328,
    department: 'women',
    category: 'outerwear',
    image: '/images/clothing/women-trench.jpg',
    badge: 'Bestseller',
    short: 'Camel, double breasted',
    description:
      'A long, double-breasted trench cut in a dry, felted wool that sheds a light rain. Storm flap, belted waist and a back vent deep enough to walk in.',
    details: ['Below-knee length', 'Belted waist', 'Back vent', 'Dry clean only'],
    materials: '80% virgin wool, 20% recycled polyamide.',
    sizes: womenSizes,
    colours: [C.camel, C.black],
    fit: 'Straight fit, fits over a knit',
    featured: true,
  },
  {
    slug: 'oversized-wool-blazer',
    name: 'Oversized wool blazer',
    price: 198,
    department: 'women',
    category: 'outerwear',
    image: '/images/clothing/women-blazer.jpg',
    short: 'Charcoal, soft shoulder',
    description:
      'An unstructured blazer with a soft shoulder and a single button, cut long enough to wear over a dress. Two flap pockets low on the hip.',
    details: ['Unlined body', 'Single button', 'Two flap pockets', 'Dry clean'],
    materials: '98% virgin wool, 2% elastane.',
    sizes: womenSizes,
    colours: [C.charcoal, C.sand],
    fit: 'Oversized, size down for a closer line',
    featured: true,
  },
  {
    slug: 'ribbed-cotton-tank',
    name: 'Ribbed cotton tank',
    price: 38,
    department: 'women',
    category: 'tops',
    image: '/images/clothing/women-tank.jpg',
    short: 'Ecru, 2x2 rib',
    description:
      'A close, square-necked tank in a heavy 2x2 cotton rib that holds its shape and never goes sheer. Long enough to tuck.',
    details: ['2x2 cotton rib', 'Square neck', 'Scoop back', 'Machine wash cold'],
    materials: '95% organic cotton, 5% elastane.',
    sizes: womenSizes,
    colours: [C.ecru, C.black, C.sage],
    fit: 'Close fit, true to size',
  },
  {
    slug: 'linen-short-women',
    name: 'Linen short',
    price: 68,
    department: 'women',
    category: 'shorts',
    image: '/images/clothing/women-shorts.jpg',
    badge: 'New',
    short: 'Oat linen, 5-inch inseam',
    description:
      'A loose, pleat-front short in washed linen with an elasticated back waist. Deep pockets and a hem that sits mid-thigh.',
    details: ['5-inch inseam', 'Pleat front', 'Elasticated back waist', 'Machine wash cool'],
    materials: '100% washed European flax linen.',
    sizes: womenSizes,
    colours: [C.oat, C.black],
    fit: 'Relaxed, true to size',
  },
  {
    slug: 'utility-jumpsuit',
    name: 'Utility jumpsuit',
    price: 148,
    department: 'women',
    category: 'jumpsuits',
    image: '/images/clothing/women-jumpsuit.jpg',
    badge: 'New',
    short: 'Olive, belted waist',
    description:
      'A relaxed jumpsuit in a soft cotton twill, with a removable belt, two chest pockets and a straight leg that finishes above the ankle.',
    details: ['Removable fabric belt', 'Two chest pockets', 'Ankle length', 'Machine wash cold'],
    materials: '100% cotton twill, garment washed.',
    sizes: womenSizes,
    colours: [C.olive, C.ink],
    fit: 'Relaxed, true to size',
    featured: true,
  },

  // More men
  {
    slug: 'corduroy-overshirt',
    name: 'Corduroy overshirt',
    price: 128,
    department: 'men',
    category: 'shirts',
    image: '/images/clothing/men-overshirt.jpg',
    badge: 'New',
    short: 'Sand, wide wale',
    description:
      'A shirt jacket in a wide-wale cotton corduroy, cut to layer over a tee or under a coat. Two chest pockets and a straight hem.',
    details: ['Wide-wale corduroy', 'Two chest pockets', 'Straight hem', 'Machine wash cold'],
    materials: '100% cotton corduroy, 8 wale.',
    sizes: menSizes,
    colours: [C.sand, C.olive, C.ink],
    fit: 'Relaxed, true to size',
    featured: true,
  },
  {
    slug: 'knitted-polo',
    name: 'Knitted polo',
    price: 98,
    department: 'men',
    category: 'knitwear',
    image: '/images/clothing/men-polo.jpg',
    short: 'Cream, open collar',
    description:
      'A short-sleeve polo knitted in a fine cotton-silk yarn, with an open collar that sits flat and a ribbed hem that stays put.',
    details: ['Cotton-silk knit', 'Open collar, three buttons', 'Ribbed cuffs and hem', 'Hand wash cool'],
    materials: '70% organic cotton, 30% silk.',
    sizes: menSizes,
    colours: [C.cream, C.navy, C.olive],
    fit: 'Regular fit',
  },
  {
    slug: 'loopback-hoodie',
    name: 'Loopback hoodie',
    price: 118,
    department: 'men',
    category: 'sweats',
    image: '/images/clothing/men-hoodie.jpg',
    short: 'Grey, heavyweight loopback',
    description:
      'A proper heavyweight hoodie in loopback cotton, with a double-layer hood, flat drawcord and a pocket that holds its shape.',
    details: ['420 gsm loopback cotton', 'Double-layer hood', 'Ribbed cuffs and hem', 'Machine wash cold'],
    materials: '100% organic cotton loopback, knitted in Portugal.',
    sizes: menSizes,
    colours: [C.grey, C.black],
    fit: 'Regular fit',
    featured: true,
  },
  {
    slug: 'unstructured-blazer',
    name: 'Unstructured blazer',
    price: 248,
    department: 'men',
    category: 'outerwear',
    image: '/images/clothing/men-blazer.jpg',
    short: 'Navy, soft shoulder',
    description:
      'A soft, unlined blazer with a natural shoulder and patch pockets. Light enough to wear over a tee, smart enough for a dinner.',
    details: ['Unlined', 'Patch pockets', 'Two-button front', 'Dry clean'],
    materials: '100% virgin wool hopsack, woven in Italy.',
    sizes: menSizes,
    colours: [C.navy, C.charcoal],
    fit: 'Regular, slightly relaxed',
    featured: true,
  },
]

export const bySlug = (slug: string) => products.find((p) => p.slug === slug)

/** The photo for a product, swapped for the colourway shot when there is one. */
export const imageFor = (product: Product, colourName?: string) =>
  (colourName && product.colourImages?.[colourName]) || product.image
export const featured = products.filter((p) => p.featured)
export const newArrivals = products.filter((p) => p.badge === 'New')

export const allSizes = ['XS', 'S', 'M', 'L', 'XL', 'XXL', 'One size']

export const allColours: Colour[] = products.reduce<Colour[]>((acc, product) => {
  for (const colour of product.colours) if (!acc.some((c) => c.name === colour.name)) acc.push(colour)
  return acc
}, [])

export const categoryLabel = (key: Category | string) => categories.find((c) => c.key === key)?.label ?? key
export const departmentLabel = (key: Department | string) => departments.find((d) => d.key === key)?.label ?? key

export const FREE_SHIPPING_AT = 150
