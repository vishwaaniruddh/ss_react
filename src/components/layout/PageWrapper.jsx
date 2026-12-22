import { useEffect } from 'react'
import { useLocation } from 'react-router-dom'
import { useScrollProgress } from '@/hooks/useScrollProgress'
import { getLenis } from '@/hooks/useLenis'
import { useAnalytics } from '@/hooks/useAnalytics'

export default function PageWrapper({ children }) {
  const location = useLocation()
  const progress = useScrollProgress()
  
  // Initialize automatic page view tracking
  useAnalytics()

  // Scroll to top on route change
  useEffect(() => {
    const lenis = getLenis()
    if (lenis) {
      lenis.scrollTo(0, { immediate: true, force: true })
    } else {
      window.scrollTo(0, 0)
      document.documentElement.scrollTop = 0
      document.body.scrollTop = 0
    }
  }, [location.pathname])

  return (
    <>
      {/* Scroll progress indicator */}
      <div
        className="fixed top-0 left-0 right-0 z-[60] h-[2px] pointer-events-none"
        style={{ background: 'transparent' }}
      >
        <div
          className="h-full origin-left transition-transform duration-100 ease-out will-change-transform"
          style={{
            background: 'linear-gradient(90deg, var(--color-gold), var(--color-gold-light))',
            transform: `scaleX(${progress})`,
            transformOrigin: '0 50%',
          }}
        />
      </div>

      <main
        key={location.pathname}
        className="w-full flex-1 flex flex-col transition-opacity duration-300 ease-out"
      >
        {children}
      </main>
    </>
  )
}
