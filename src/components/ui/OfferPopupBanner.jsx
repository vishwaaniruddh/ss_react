import { useEffect, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { X, Tag, Check } from 'lucide-react'
import useStorefrontConfig from '@/hooks/useStorefrontConfig'
import useStore from '@/store/useStore'
import { API_BASE_URL } from '@/utils/api'

export default function OfferPopupBanner() {
  const { pathname } = useLocation()
  const { activeOffer } = useStorefrontConfig()
  const { applyCoupon, getCartTotal, showToast } = useStore()
  const [visible, setVisible] = useState(false)
  const [copied, setCopied] = useState(false)

  useEffect(() => {
    if (!activeOffer?.id) return
    if (pathname.startsWith('/checkout')) {
      setVisible(false)
      return
    }
    try {
      if (localStorage.getItem(`ss_offer_dismissed_${activeOffer.id}`) === '1') {
        return
      }
    } catch {
      // Ignore storage errors
    }

    if (activeOffer.layout_type === 'top_banner') {
      setVisible(true)
      return
    }

    const timer = setTimeout(() => setVisible(true), 4500)
    return () => clearTimeout(timer)
  }, [activeOffer, pathname])

  if (!activeOffer || !visible) return null

  const dismiss = (persist = false) => {
    setVisible(false)
    if (persist && activeOffer.allow_dont_show_again) {
      try {
        localStorage.setItem(`ss_offer_dismissed_${activeOffer.id}`, '1')
      } catch {
        // Ignore
      }
    }
  }

  const handleCouponAction = async () => {
    const code = activeOffer.coupon_code?.trim()
    if (!code) return

    try {
      await navigator.clipboard?.writeText(code)
      setCopied(true)
      setTimeout(() => setCopied(false), 2500)
    } catch {
      // Ignore clipboard failure
    }

    if (activeOffer.auto_apply_coupon) {
      const cartTotal = getCartTotal()
      if (cartTotal > 0) {
        try {
          const res = await fetch(`${API_BASE_URL}/validate-coupon.php`, {
            method: 'POST',
            credentials: 'include',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ code, cartTotal }),
          })
          const data = await res.json()
          if (data.status === 'success') {
            applyCoupon(data.coupon)
            showToast(`Coupon ${code} applied to your bag.`, { type: 'success' })
            return
          }
        } catch {
          // Fall back to toast below
        }
      }
      showToast(`Code ${code} copied — apply at Cart or Checkout.`, { type: 'info' })
    }
  }

  if (activeOffer.layout_type === 'top_banner') {
    return (
      <div
        className="w-full px-4 py-2.5 text-xs flex items-center justify-center gap-3 flex-wrap relative z-30"
        style={{
          background: 'linear-gradient(90deg, #1b1710 0%, #2a2112 50%, #1b1710 100%)',
          borderBottom: '1px solid rgba(201, 169, 110, 0.25)',
          color: '#FAF6F0',
          fontFamily: 'var(--font-sans)',
        }}
      >
        {activeOffer.badge_text && (
          <span
            className="px-2 py-0.5 rounded-full text-[10px] font-semibold tracking-[0.14em] uppercase"
            style={{ background: 'var(--color-gold)', color: 'var(--color-obsidian)' }}
          >
            {activeOffer.badge_text}
          </span>
        )}
        <span className="font-medium">{activeOffer.heading || activeOffer.title}</span>
        {activeOffer.coupon_code && (
          <button
            type="button"
            onClick={handleCouponAction}
            className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded border border-dashed text-[11px] font-mono cursor-pointer"
            style={{ borderColor: 'var(--color-gold)', color: 'var(--color-gold)' }}
          >
            {copied ? <Check size={12} /> : <Tag size={12} />}
            {activeOffer.coupon_code}
          </button>
        )}
        {activeOffer.cta_label && activeOffer.cta_url && (
          <Link
            to={activeOffer.cta_url}
            className="underline font-medium"
            style={{ color: 'var(--color-gold)' }}
          >
            {activeOffer.cta_label}
          </Link>
        )}
        <button
          type="button"
          onClick={() => dismiss(true)}
          aria-label="Dismiss offer"
          className="ml-2 opacity-70 hover:opacity-100 cursor-pointer"
        >
          <X size={14} />
        </button>
      </div>
    )
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      style={{ background: 'rgba(0, 0, 0, 0.72)', backdropFilter: 'blur(4px)' }}
      role="dialog"
      aria-modal="true"
      aria-label={activeOffer.heading || activeOffer.title}
    >
      <div
        className="relative w-full max-w-md rounded-2xl p-7 text-center shadow-2xl"
        style={{
          background: '#121212',
          border: '1px solid rgba(201, 169, 110, 0.35)',
          color: '#FAF6F0',
        }}
      >
        <button
          type="button"
          onClick={() => dismiss(false)}
          aria-label="Close offer"
          className="absolute top-4 right-4 p-1.5 rounded-full opacity-70 hover:opacity-100 cursor-pointer"
          style={{ color: '#FAF6F0' }}
        >
          <X size={16} />
        </button>

        {activeOffer.badge_text && (
          <span
            className="inline-block px-3 py-1 rounded-full text-[10px] font-semibold tracking-[0.2em] uppercase mb-4"
            style={{
              background: 'rgba(201, 169, 110, 0.14)',
              border: '1px solid rgba(201, 169, 110, 0.35)',
              color: 'var(--color-gold)',
            }}
          >
            {activeOffer.badge_text}
          </span>
        )}

        <h3 className="heading-md mb-2" style={{ fontFamily: 'var(--font-serif)', color: '#FAF6F0' }}>
          {activeOffer.heading || activeOffer.title}
        </h3>

        {activeOffer.body_text && (
          <p className="text-sm leading-relaxed mb-5" style={{ color: 'var(--color-ivory-muted)' }}>
            {activeOffer.body_text}
          </p>
        )}

        {activeOffer.coupon_code && (
          <button
            type="button"
            onClick={handleCouponAction}
            className="mb-5 inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-dashed font-mono text-sm cursor-pointer"
            style={{
              borderColor: 'var(--color-gold)',
              background: 'rgba(201, 169, 110, 0.08)',
              color: 'var(--color-gold)',
            }}
          >
            {copied ? <Check size={15} /> : <Tag size={15} />}
            <span>{copied ? `Copied ${activeOffer.coupon_code}` : `Use Code: ${activeOffer.coupon_code}`}</span>
          </button>
        )}

        <div className="flex flex-col gap-3">
          {activeOffer.cta_label && activeOffer.cta_url && (
            <Link
              to={activeOffer.cta_url}
              onClick={() => dismiss(false)}
              className="w-full py-3 rounded-lg text-xs font-semibold tracking-[0.15em] uppercase inline-block"
              style={{ background: 'var(--color-gold)', color: 'var(--color-obsidian)' }}
            >
              {activeOffer.cta_label}
            </Link>
          )}
          {activeOffer.allow_dont_show_again && (
            <button
              type="button"
              onClick={() => dismiss(true)}
              className="text-xs opacity-60 hover:opacity-100 cursor-pointer"
            >
              No thanks, don&apos;t show again
            </button>
          )}
        </div>
      </div>
    </div>
  )
}
