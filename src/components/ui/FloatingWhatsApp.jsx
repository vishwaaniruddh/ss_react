import { MessageCircle } from 'lucide-react'
import { useLocation } from 'react-router-dom'
import useStorefrontConfig, { buildWhatsAppHref } from '@/hooks/useStorefrontConfig'
import { trackWhatsAppClick } from '@/utils/analyticsTracking'

export default function FloatingWhatsApp() {
  const { pathname } = useLocation()
  const { settings } = useStorefrontConfig()

  if (pathname.startsWith('/checkout')) return null

  const href = buildWhatsAppHref(settings.whatsapp_number, settings.whatsapp_floating_message)

  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      onClick={() => trackWhatsAppClick('floating_concierge')}
      aria-label="Chat with Sri Shringarr on WhatsApp"
      id="floating-whatsapp-cta"
      className="fixed bottom-5 right-5 z-40 inline-flex items-center gap-2.5 px-4 py-3 rounded-full shadow-2xl transition-transform duration-200 hover:scale-105"
      style={{
        background: '#16a34a',
        color: '#ffffff',
        border: '1px solid rgba(255, 255, 255, 0.2)',
        boxShadow: '0 10px 28px rgba(0, 0, 0, 0.45)',
        fontFamily: 'var(--font-sans)',
      }}
    >
      <MessageCircle size={19} fill="currentColor" strokeWidth={1.6} />
      <span className="hidden sm:inline text-xs font-semibold tracking-[0.06em]">
        WhatsApp Concierge
      </span>
    </a>
  )
}
