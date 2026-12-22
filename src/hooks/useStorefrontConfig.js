import { useEffect, useState } from 'react'
import { API_BASE_URL } from '@/utils/api'
import { initTrackingPixels } from '@/utils/analyticsTracking'

const DEFAULT_SETTINGS = {
  whatsapp_number: '917400413163',
  whatsapp_btn_label: 'Inquire on WhatsApp',
  whatsapp_product_message:
    'Hello Sri Shringarr Fashion Studio, I am interested in "{product_name}" (SKU: {sku}, {price}). Link: {product_url}',
  whatsapp_floating_message:
    'Hi Sri Shringarr Studio! I would like to inquire about bridal outfits, jewellery rentals, or booking a studio trial.',
  store_phone: '+91-7400413163',
  store_email: 'support@srishringarr.com',
  store_hours: 'Tue-Sun 11:00 AM - 8:00 PM (Closed Monday)',
  store_address:
    'Shyamkamal Building B/1, Office No. 104, 1st Floor, Agarwal Market, Vile Parle East, Mumbai - 400057',
  meta_pixel_id: '',
  google_ads_id: '',
}

let _cachedData = null
let _inflightPromise = null

async function fetchStorefrontConfig() {
  if (_cachedData) return _cachedData
  if (_inflightPromise) return _inflightPromise

  _inflightPromise = fetch(`${API_BASE_URL}/storefront-config.php`, {
    method: 'GET',
    credentials: 'omit',
  })
    .then((r) => r.json())
    .then((json) => {
      if (json?.status === 'success' && json?.data) {
        _cachedData = {
          settings: { ...DEFAULT_SETTINGS, ...(json.data.settings || {}) },
          activeOffer: json.data.active_offer || null,
        }
        initTrackingPixels({
          metaPixelId: _cachedData.settings.meta_pixel_id,
          googleAdsId: _cachedData.settings.google_ads_id,
        })
      } else {
        _cachedData = { settings: DEFAULT_SETTINGS, activeOffer: null }
      }
      return _cachedData
    })
    .catch(() => ({ settings: DEFAULT_SETTINGS, activeOffer: null }))
    .finally(() => {
      _inflightPromise = null
    })

  return _inflightPromise
}

export function buildWhatsAppHref(phoneNumber, message) {
  const cleanPhone = String(phoneNumber || DEFAULT_SETTINGS.whatsapp_number).replace(/[^0-9]/g, '') || '917400413163'
  return `https://wa.me/${cleanPhone}?text=${encodeURIComponent(message || '')}`
}

export function formatProductWhatsAppMessage(template, { product, priceLabel = '', mode = 'rent', days = 3, url = '' } = {}) {
  const rawTpl = template || DEFAULT_SETTINGS.whatsapp_product_message
  const productUrl = url || (typeof window !== 'undefined' ? window.location.href : 'https://srishringarr.com')
  return rawTpl
    .replace(/\{product_name\}/g, product?.name || 'this piece')
    .replace(/\{sku\}/g, product?.code || `SS-${product?.id || ''}`)
    .replace(/\{price\}/g, `${mode === 'buy' ? 'Buy' : `${days}-Day Rent`}: ${priceLabel}`)
    .replace(/\{product_url\}/g, productUrl)
}

export default function useStorefrontConfig() {
  const [config, setConfig] = useState(() => _cachedData || { settings: DEFAULT_SETTINGS, activeOffer: null })

  useEffect(() => {
    let active = true
    fetchStorefrontConfig().then((res) => {
      if (active && res) setConfig(res)
    })
    return () => {
      active = false
    }
  }, [])

  return config
}
