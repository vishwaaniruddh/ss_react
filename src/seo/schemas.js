/**
 * Schema.org structured data generators for SEO
 */

export function organizationSchema() {
  return {
    '@context': 'https://schema.org',
    '@type': ['Organization', 'LocalBusiness', 'ClothingStore', 'JewelryStore'],
    name: 'Sri Shringarr Fashion Studio',
    description: 'Mumbai luxury Indian Bridal Jewellery & Designer Outfits available to Rent and Buy across India.',
    url: 'https://srishringarr.com',
    logo: 'https://srishringarr.com/logo.png',
    image: 'https://srishringarr.com/banners/rental-collection.jpg',
    telephone: '+91-7400413163',
    priceRange: '₹₹-₹₹₹',
    openingHours: 'Tu-Su 11:00-20:00',
    openingHoursSpecification: [
      {
        '@type': 'OpeningHoursSpecification',
        dayOfWeek: ['Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'],
        opens: '11:00',
        closes: '20:00',
      },
    ],
    address: {
      '@type': 'PostalAddress',
      streetAddress: 'Shyamkamal Building B, Wing B-1, Flat 104, First Floor, Agarwal Market, Vile Parle East',
      addressLocality: 'Mumbai',
      addressRegion: 'MH',
      postalCode: '400057',
      addressCountry: 'IN',
    },
    sameAs: [
      'https://www.instagram.com/flyrobe_srishringarr/',
      'https://www.facebook.com/srishringarr/',
      'https://in.pinterest.com/srishringarr/',
    ],
    contactPoint: {
      '@type': 'ContactPoint',
      telephone: '+91-7400413163',
      contactType: 'customer service',
      availableLanguage: ['English', 'Hindi'],
    },
  }
}

const SITE_ORIGIN = 'https://srishringarr.com'

function absoluteUrl(path) {
  if (!path) return undefined
  return path.startsWith('http') ? path : `${SITE_ORIGIN}${path}`
}

function calcShippingInr(amount) {
  if (amount <= 500) return 50
  if (amount <= 1500) return 60
  if (amount <= 3000) return 80
  if (amount <= 5000) return 90
  if (amount <= 10000) return 150
  return 250
}

function offerShippingSchema(price) {
  return {
    '@type': 'OfferShippingDetails',
    shippingRate: {
      '@type': 'MonetaryAmount',
      value: calcShippingInr(Number(price || 0)),
      currency: 'INR',
    },
    shippingDestination: {
      '@type': 'DefinedRegion',
      addressCountry: 'IN',
    },
    deliveryTime: {
      '@type': 'ShippingDeliveryTime',
      handlingTime: {
        '@type': 'QuantitativeValue',
        minValue: 1,
        maxValue: 2,
        unitCode: 'DAY',
      },
      transitTime: {
        '@type': 'QuantitativeValue',
        minValue: 3,
        maxValue: 7,
        unitCode: 'DAY',
      },
    },
  }
}

const OFFER_RETURN_POLICY = {
  '@type': 'MerchantReturnPolicy',
  applicableCountry: 'IN',
  returnPolicyCategory: 'https://schema.org/MerchantReturnFiniteReturnWindow',
  merchantReturnDays: 7,
  returnMethod: 'https://schema.org/ReturnByMail',
  returnFees: 'https://schema.org/FreeReturn',
}

export function productSchema(product, { canonicalUrl } = {}) {
  const images = (product.images || []).map(absoluteUrl)
  const stockAvailability = product.inStock
    ? 'https://schema.org/InStock'
    : 'https://schema.org/OutOfStock'
  const offers = []
  const buyPrice = product.salePrice ?? product.price
  if (buyPrice && Number(buyPrice) > 0 && product.availability !== 'rent') {
    offers.push({
      '@type': 'Offer',
      description: 'Buy Price',
      url: canonicalUrl,
      price: Number(buyPrice),
      priceCurrency: 'INR',
      itemCondition: 'https://schema.org/NewCondition',
      availability: stockAvailability,
      shippingDetails: offerShippingSchema(buyPrice),
      hasMerchantReturnPolicy: OFFER_RETURN_POLICY,
      seller: { '@type': 'Organization', name: 'Sri Shringarr' },
    })
  }
  if (product.rentPrice && Number(product.rentPrice) > 0 && product.availability !== 'sell') {
    offers.push({
      '@type': 'Offer',
      description: '3-Day Rental',
      url: canonicalUrl,
      price: Number(product.rentPrice),
      priceCurrency: 'INR',
      availability: stockAvailability,
      shippingDetails: offerShippingSchema(product.rentPrice),
      hasMerchantReturnPolicy: OFFER_RETURN_POLICY,
      seller: { '@type': 'Organization', name: 'Sri Shringarr' },
    })
  }

  return {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: product.name,
    description: String(product.description || product.name || '').replace(/<[^>]+>/g, ' ').trim(),
    image: images.length > 1 ? images : images[0],
    sku: product.code || `SS-${product.id}`,
    mpn: product.code || `SS-${product.id}`,
    category: product.category,
    brand: {
      '@type': 'Brand',
      name: product.brand_name || 'Sri Shringarr',
    },
    offers: offers.length > 1 ? offers : (offers[0] || {
      '@type': 'Offer',
      url: canonicalUrl,
      price: product.price || 0,
      priceCurrency: 'INR',
      availability: stockAvailability,
      seller: { '@type': 'Organization', name: 'Sri Shringarr' },
    }),
    aggregateRating: product.rating
      ? {
          '@type': 'AggregateRating',
          ratingValue: product.rating,
          reviewCount: product.reviewCount,
        }
      : undefined,
  }
}

export function collectionSchema(collection) {
  return {
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    name: collection.name,
    description: collection.description,
    url: collection.url,
  }
}

export function breadcrumbSchema(items) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name: item.name,
      item: absoluteUrl(item.url),
    })),
  }
}

export function faqSchema(faqs) {
  if (!Array.isArray(faqs) || faqs.length === 0) return null
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: faqs.map((f) => ({
      '@type': 'Question',
      name: f.question,
      acceptedAnswer: {
        '@type': 'Answer',
        text: f.answer,
      },
    })),
  }
}
