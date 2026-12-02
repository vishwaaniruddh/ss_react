import { useEffect } from 'react'
import { RouterProvider } from 'react-router-dom'
import { HelmetProvider } from 'react-helmet-async'
import { router } from '@/routes'
import { useLenis } from '@/hooks/useLenis'
import useAuth from '@/store/useAuth'
import useAdminAuth from '@/store/useAdminAuth'

export default function App() {
  // Initialize smooth scrolling (desktop only)
  useLenis()

  // Check customer & admin auth sessions
  const checkSession = useAuth((s) => s.checkSession)
  const checkAdminSession = useAdminAuth((s) => s.checkAdminSession)

  useEffect(() => {
    checkAdminSession(true)

    const onFocus = () => checkAdminSession(false)
    window.addEventListener('focus', onFocus)

    let idleId
    let timeoutId
    if ('requestIdleCallback' in window) {
      idleId = requestIdleCallback(() => checkSession())
    } else {
      timeoutId = setTimeout(checkSession, 1500)
    }

    return () => {
      window.removeEventListener('focus', onFocus)
      if (idleId !== undefined) cancelIdleCallback(idleId)
      if (timeoutId !== undefined) clearTimeout(timeoutId)
    }
  }, [checkSession, checkAdminSession])

  // Scroll to #product-<id> when returning from new_admin product edit
  useEffect(() => {
    const hash = window.location.hash
    if (!hash || !/^#product-\d+$/.test(hash)) return

    const targetId = hash.slice(1)
    let attempts = 0
    const maxAttempts = 30

    const tryScroll = () => {
      const el = document.getElementById(targetId)
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'center' })
        el.style.outline = '2px solid var(--color-gold)'
        el.style.outlineOffset = '6px'
        el.style.borderRadius = '12px'
        setTimeout(() => {
          el.style.outline = ''
          el.style.outlineOffset = ''
        }, 3000)
        return true
      }
      return false
    }

    if (tryScroll()) return

    const interval = setInterval(() => {
      attempts += 1
      if (tryScroll() || attempts >= maxAttempts) {
        clearInterval(interval)
      }
    }, 250)

    return () => clearInterval(interval)
  }, [])

  return (
    <HelmetProvider>
      <RouterProvider router={router} />
    </HelmetProvider>
  )
}
