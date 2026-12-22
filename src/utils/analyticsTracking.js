/**
 * Unified GA4 + Meta Pixel + Google Ads e-commerce tracking helpers.
 * Safe no-op when scripts are blocked or not configured.
 */

let _initializedMetaId = null
let _initializedGadsId = null

export function initTrackingPixels({ metaPixelId = '', googleAdsId = '' } = {}) {
  if (typeof window === 'undefined') return

  const cleanMeta = String(metaPixelId || '').replace(/[^0-9]/g, '')
  if (cleanMeta && _initializedMetaId !== cleanMeta) {
    _initializedMetaId = cleanMeta
    if (!window.fbq) {
      ;(function (f, b, e, v, n, t, s) {
        if (f.fbq) return
        n = f.fbq = function () {
          n.callMethod ? n.callMethod.apply(n, arguments) : n.queue.push(arguments)
        }
        if (!f._fbq) f._fbq = n
        n.push = n
        n.loaded = !0
        n.version = '2.0'
        n.queue = []
        t = b.createElement(e)
        t.async = !0
        t.src = v
        s = b.getElementsByTagName(e)[0]
        s.parentNode.insertBefore(t, s)
      })(window, document, 'script', 'https://connect.facebook.net/en_US/fbevents.js')
    }
    window.fbq('init', cleanMeta)
    window.fbq('track', 'PageView')
  }

  const cleanGads = String(googleAdsId || '').trim()
  if (cleanGads && _initializedGadsId !== cleanGads && typeof window.gtag === 'function') {
    _initializedGadsId = cleanGads
    window.gtag('config', cleanGads)
  }
}

export function trackPageView(path) {
  if (typeof window === 'undefined') return
  if (typeof window.gtag === 'function') {
    window.gtag('event', 'page_view', {
      page_path: path,
      page_location: window.location.href,
    })
  }
  if (typeof window.fbq === 'function') {
    window.fbq('track', 'PageView')
  }
}

function toGaItem(product, priceOverride, qty = 1) {
  const price = Number(priceOverride ?? product?.rentPrice ?? product?.salePrice ?? product?.price ?? 0)
  return {
    item_id: String(product?.code || product?.id || ''),
    item_name: String(product?.name || ''),
    item_category: String(product?.category || (product?.type === 'garments' ? 'Bridal Wear' : 'Jewellery')),
    price,
    quantity: Number(qty || 1),
  }
}

export function trackViewItem(product) {
  if (!product?.id || typeof window === 'undefined') return
  const value = Number(product.rentPrice || product.salePrice || product.price || 0)
  const item = toGaItem(product, value, 1)

  if (typeof window.gtag === 'function') {
    window.gtag('event', 'view_item', {
      currency: 'INR',
      value,
      items: [item],
    })
  }
  if (typeof window.fbq === 'function') {
    window.fbq('track', 'ViewContent', {
      content_ids: [item.item_id],
      content_name: item.item_name,
      content_type: 'product',
      value,
      currency: 'INR',
    })
  }
}

export function trackAddToCart(product, { orderType = 'rent', price = 0, days = 3 } = {}) {
  if (!product?.id || typeof window === 'undefined') return
  const value = Number(price || product.rentPrice || product.salePrice || 0)
  const item = { ...toGaItem(product, value, 1), item_variant: orderType === 'rent' ? `Rent-${days}d` : 'Buy' }

  if (typeof window.gtag === 'function') {
    window.gtag('event', 'add_to_cart', {
      currency: 'INR',
      value,
      items: [item],
    })
  }
  if (typeof window.fbq === 'function') {
    window.fbq('track', 'AddToCart', {
      content_ids: [item.item_id],
      content_name: item.item_name,
      content_type: 'product',
      value,
      currency: 'INR',
    })
  }
}

export function trackViewItemList(items = [], listName = 'Shop Catalog') {
  if (!Array.isArray(items) || !items.length || typeof window === 'undefined') return
  const mapped = items.slice(0, 20).map((p, idx) => ({
    ...toGaItem(p, p?.rentPrice || p?.salePrice || p?.price || 0, 1),
    index: idx + 1,
  }))
  if (typeof window.gtag === 'function') {
    window.gtag('event', 'view_item_list', {
      item_list_name: listName,
      items: mapped,
    })
  }
}

export function trackSearch(searchTerm = '') {
  const q = String(searchTerm || '').trim()
  if (!q || typeof window === 'undefined') return
  if (typeof window.gtag === 'function') {
    window.gtag('event', 'search', { search_term: q })
  }
  if (typeof window.fbq === 'function') {
    window.fbq('track', 'Search', { search_string: q })
  }
}

export function trackViewCart(cart = [], total = 0) {
  if (!Array.isArray(cart) || !cart.length || typeof window === 'undefined') return
  const items = cart.map((c) => toGaItem(c, c.price, c.quantity))
  if (typeof window.gtag === 'function') {
    window.gtag('event', 'view_cart', {
      currency: 'INR',
      value: Number(total || 0),
      items,
    })
  }
}

export function trackBeginCheckout(cart = [], total = 0, couponCode = '') {
  if (!cart.length || typeof window === 'undefined') return
  const items = cart.map((c) => toGaItem(c, c.price, c.quantity))
  if (typeof window.gtag === 'function') {
    window.gtag('event', 'begin_checkout', {
      currency: 'INR',
      value: Number(total || 0),
      coupon: couponCode || undefined,
      items,
    })
  }
  if (typeof window.fbq === 'function') {
    window.fbq('track', 'InitiateCheckout', {
      content_ids: items.map((i) => i.item_id),
      num_items: items.reduce((s, i) => s + i.quantity, 0),
      value: Number(total || 0),
      currency: 'INR',
    })
  }
}

export function trackAddShippingInfo(cart = [], total = 0, shippingCharge = 0, couponCode = '') {
  if (!cart.length || typeof window === 'undefined') return
  const items = cart.map((c) => toGaItem(c, c.price, c.quantity))
  if (typeof window.gtag === 'function') {
    window.gtag('event', 'add_shipping_info', {
      currency: 'INR',
      value: Number(total || 0),
      coupon: couponCode || undefined,
      shipping_tier: Number(shippingCharge || 0) === 0 ? 'Free Shipping' : 'Standard Shipping',
      items,
    })
  }
}

export function trackAddPaymentInfo(cart = [], total = 0, paymentType = 'Razorpay', couponCode = '') {
  if (!cart.length || typeof window === 'undefined') return
  const items = cart.map((c) => toGaItem(c, c.price, c.quantity))
  if (typeof window.gtag === 'function') {
    window.gtag('event', 'add_payment_info', {
      currency: 'INR',
      value: Number(total || 0),
      coupon: couponCode || undefined,
      payment_type: paymentType,
      items,
    })
  }
  if (typeof window.fbq === 'function') {
    window.fbq('track', 'AddPaymentInfo', {
      content_ids: items.map((i) => i.item_id),
      value: Number(total || 0),
      currency: 'INR',
    })
  }
}

export function trackPurchase({ orderId, total = 0, cart = [], shippingCharge = 0, couponCode = '' } = {}) {
  if (typeof window === 'undefined') return
  const items = cart.map((c) => toGaItem(c, c.price, c.quantity))
  const txId = orderId ? `SR-${Number(orderId) + 5000}` : `SR-${Date.now()}`

  if (typeof window.gtag === 'function') {
    window.gtag('event', 'purchase', {
      transaction_id: txId,
      currency: 'INR',
      value: Number(total || 0),
      shipping: Number(shippingCharge || 0),
      coupon: couponCode || undefined,
      items,
    })
  }
  if (typeof window.fbq === 'function') {
    window.fbq('track', 'Purchase', {
      content_ids: items.map((i) => i.item_id),
      content_type: 'product',
      value: Number(total || 0),
      currency: 'INR',
    })
  }
}

export function trackWhatsAppClick(context = 'floating', product = null) {
  if (typeof window === 'undefined') return
  const val = Number(product?.rentPrice || product?.salePrice || product?.price || 0)
  if (typeof window.gtag === 'function') {
    window.gtag('event', 'whatsapp_click', {
      event_category: 'engagement',
      event_label: context,
      item_id: product?.code || product?.id || undefined,
      item_name: product?.name || undefined,
    })
    window.gtag('event', 'generate_lead', {
      currency: 'INR',
      value: val,
      lead_source: `whatsapp_${context}`,
      item_id: product?.code || product?.id || undefined,
      item_name: product?.name || undefined,
    })
  }
  if (typeof window.fbq === 'function') {
    window.fbq('track', 'Contact', {
      content_name: product?.name || context,
    })
  }
}
