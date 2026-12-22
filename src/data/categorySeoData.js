/**
 * Editorial SEO guides & FAQs for collection landing pages.
 * Keeps helpful, buyer-focused copy (sizing, rental terms, styling, delivery)
 * mapped cleanly by pathname so category pages stay DRY.
 */

const DEFAULT_RENTAL_FAQS = [
  {
    question: 'How does renting from Sri Shringarr work?',
    answer: 'Choose your favourite outfit or jewellery piece, select your 3 to 7-day rental dates, and reserve online or visit our Vile Parle East, Mumbai studio. Every piece is sanitized and custom-fitted before dispatch, with doorstep return pickup arranged after your event.',
  },
  {
    question: 'Is the security deposit 100% refundable?',
    answer: 'Yes. The refundable security deposit is returned in full once the rented garment or jewellery passes our post-event quality inspection.',
  },
  {
    question: 'Do you deliver outside Mumbai?',
    answer: 'Yes, Sri Shringarr ships pan-India for both rental bookings and outright purchases.',
  },
]

export const CATEGORY_SEO_DATA = {
  '/shop': {
    heading: 'Rent or Buy Designer Bridal Wear & Heritage Jewellery',
    paragraphs: [
      'Sri Shringarr Fashion Studio brings together over 3,000 curated bridal lehengas, reception gowns, Indo-western outfits, and statement imitation jewellery pieces under one roof in Vile Parle East, Mumbai — with doorstep delivery across India.',
      'Whether you want to rent a couture outfit for 3 to 7 days without repeating it or purchase timeless Kundan, Vilandi Polki, Temple, and American Diamond jewellery to keep forever, every piece undergoes strict sanitization, dry-cleaning, and quality checks before dispatch.',
    ],
    faqs: DEFAULT_RENTAL_FAQS,
  },
  '/bridal': {
    heading: 'Bridal Lehengas & Designer Gowns on Rent in Mumbai',
    paragraphs: [
      'Why spend lakhs on a bridal outfit worn once when you can wear fresh, designer-grade couture at a fraction of the retail price? Sri Shringarr offers heavily embroidered bridal lehengas, cocktail evening gowns, pre-wedding trail gowns, and contemporary Indo-western sets for brides, bridesmaids, and wedding guests.',
      'Our in-house tailors in Vile Parle East, Mumbai provide complimentary custom blouse and length alterations prior to delivery, and every garment is professionally dry-cleaned and steam-sanitized after each event.',
    ],
    faqs: [
      {
        question: 'Are custom blouse and lehenga alterations included in rental?',
        answer: 'Yes. Our studio tailors adjust fitting, blouse margins, and length to your measurements before pickup or courier dispatch.',
      },
      ...DEFAULT_RENTAL_FAQS,
    ],
  },
  '/bridal/lehenga-choli': {
    heading: 'Designer Bridal & Sangeet Lehenga Choli Collection',
    paragraphs: [
      'Explore hand-embroidered silk, velvet, and raw-silk bridal lehenga cholis crafted with zardozi, gota patti, mirror work, and sequin detailing. Ideal for pheras, sangeet nights, and wedding receptions in classic crimson, pastel rose, emerald, and ivory palettes.',
      'Pair your lehenga with matching Kundan or Polki bridal jewellery sets from our Mumbai collection to complete your head-to-toe wedding look.',
    ],
    faqs: [
      {
        question: 'How far in advance should I book a bridal lehenga on rent?',
        answer: 'We recommend reserving bridal lehengas 2 to 4 weeks ahead during peak wedding season so we can lock your dates and complete custom fitting.',
      },
      ...DEFAULT_RENTAL_FAQS,
    ],
  },
  '/bridal/evening-gowns': {
    heading: 'Cocktail, Engagement & Reception Evening Gowns on Rent',
    paragraphs: [
      'Make an unforgettable entrance at your engagement, sangeet, or reception in floor-sweeping designer evening gowns featuring hand-embellished bodices, structured drapes, and shimmer silhouettes.',
      'Pair your gown with our American Diamond or cubic zirconia necklace sets and statement drop earrings for an effortless red-carpet finish.',
    ],
    faqs: DEFAULT_RENTAL_FAQS,
  },
  '/bridal/indo-western-outfits': {
    heading: 'Indo-Western Outfits for Mehendi, Haldi & Sangeet',
    paragraphs: [
      'Designed for modern bridesmaids and brides who love movement and drama, our Indo-western collection blends traditional Indian embroidery with contemporary cape sets, peplum lehengas, and pre-draped silhouettes.',
    ],
    faqs: DEFAULT_RENTAL_FAQS,
  },
  '/bridal/trail-gowns': {
    heading: 'Flowing Trail & Infinity Gowns for Pre-Wedding & Maternity Shoots',
    paragraphs: [
      'Capture cinematic pre-wedding, destination, and maternity portraits with our dramatic trail gowns and convertible infinity gowns crafted in rich satin, organza, and tulle.',
    ],
    faqs: DEFAULT_RENTAL_FAQS,
  },
  '/jewellery': {
    heading: 'Bridal & Statement Imitation Jewellery — Rent or Buy',
    paragraphs: [
      'From royal Rajasthani Kundan chokers and Vilandi Polki bridal sets to South Indian Temple necklaces and sparkling American Diamond suites, Sri Shringarr curates heirloom-inspired jewellery crafted on brass with high-grade micro-gold and rhodium finishes.',
      'Most pieces are available both to rent for 3 to 7 days and to purchase outright, making it easy to style multiple wedding functions without stretching your budget.',
    ],
    faqs: [
      {
        question: 'Can I both rent and buy jewellery on Sri Shringarr?',
        answer: 'Yes. Most jewellery pieces display both a 3-day rental option and an outright purchase price directly on the product page.',
      },
      ...DEFAULT_RENTAL_FAQS,
    ],
  },
  '/jewellery/necklace-sets': {
    heading: 'Bridal Necklace Sets — Kundan, Polki, Antique & American Diamond',
    paragraphs: [
      'Discover multi-layered bridal rani haars, royal Kundan chokers, Temple gold harams, and sleek American Diamond sets complete with matching earrings and dori adjustments.',
    ],
    faqs: DEFAULT_RENTAL_FAQS,
  },
  '/jewellery/necklace-sets/kundan': {
    heading: 'Handcrafted Kundan Bridal Necklace Sets on Rent & Sale',
    paragraphs: [
      'Inspired by Mughal and Rajasthani royal ateliers, our Kundan necklace sets combine uncut-look stones, meenakari backs, and fine pearl drops with emerald, ruby, and pastel accents — crafted to photograph brilliantly under wedding lighting.',
    ],
    faqs: DEFAULT_RENTAL_FAQS,
  },
  '/jewellery/necklace-sets/vilandi-polki': {
    heading: 'Vilandi & Polki Bridal Jewellery Sets',
    paragraphs: [
      'Experience the timeless lustre of uncut Vilandi and Polki sets featuring intricate Jadau-style framing, delicate pearl clusters, and matching chandbali earrings for pheras and receptions.',
    ],
    faqs: DEFAULT_RENTAL_FAQS,
  },
  '/jewellery/necklace-sets/american-diamond': {
    heading: 'American Diamond & Cubic Zirconia Necklace Sets',
    paragraphs: [
      'Pair cocktail gowns, reception sarees, and pastel lehengas with high-clarity American Diamond necklace sets in silver-rhodium, rose-gold, and emerald-cut finishes.',
    ],
    faqs: DEFAULT_RENTAL_FAQS,
  },
  '/jewellery/earrings': {
    heading: 'Bridal Jhumkas, Chandbalis & Statement Earrings',
    paragraphs: [
      'Elevate any festive or bridal silhouette with handcrafted Kundan chandbalis, antique gold temple jhumkas, Vilandi drops, and lightweight American Diamond earrings.',
    ],
    faqs: DEFAULT_RENTAL_FAQS,
  },
}

export function getCategorySeoContent(pathname, label = '') {
  if (CATEGORY_SEO_DATA[pathname]) {
    return CATEGORY_SEO_DATA[pathname]
  }
  const safeLabel = label || 'Curated Bridal Collection'
  const isBridal = pathname.startsWith('/bridal')
  return {
    heading: `${safeLabel} — Rent or Buy at Sri Shringarr`,
    paragraphs: [
      isBridal
        ? `Explore our ${safeLabel} collection available to rent or purchase from Sri Shringarr Fashion Studio in Vile Parle East, Mumbai. Every garment is professionally dry-cleaned, sanitized, and tailored to your measurements prior to delivery.`
        : `Discover handcrafted ${safeLabel} pieces designed for Indian weddings, sangeets, receptions, and festive celebrations. Available for flexible 3 to 7-day rentals or outright purchase with pan-India delivery.`,
    ],
    faqs: DEFAULT_RENTAL_FAQS,
  }
}
