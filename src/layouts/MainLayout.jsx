import { lazy, Suspense } from 'react'
import { Outlet, useLocation } from 'react-router-dom'
import Navbar from '@/components/layout/Navbar'
import AdminTopBar from '@/components/layout/AdminTopBar'
import Footer from '@/components/layout/Footer'
import PageWrapper from '@/components/layout/PageWrapper'
import useStore from '@/store/useStore'
import useAdminAuth from '@/store/useAdminAuth'
import useComparisonStore from '@/store/useComparisonStore'

const SearchOverlay = lazy(() => import('@/components/ui/SearchOverlay'))
const Toaster = lazy(() => import('@/components/ui/Toaster'))
const ComparisonBar = lazy(() => import('@/components/ui/ComparisonBar'))
const FloatingWhatsApp = lazy(() => import('@/components/ui/FloatingWhatsApp'))
const OfferPopupBanner = lazy(() => import('@/components/ui/OfferPopupBanner'))

export default function MainLayout() {
  const location = useLocation()
  const isSearchOpen = useStore((s) => s.isSearchOpen)
  const isAdmin = useAdminAuth((s) => s.isAdmin)
  const hasToasts = useStore((s) => s.toasts.length > 0)
  const hasComparison = useComparisonStore((s) => s.comparisonItems.length > 0)
  const isHomeV2 = location.pathname === '/home-2' || location.pathname === '/home-v2'

  return (
    <div
      className="flex flex-col min-h-screen"
      style={{ paddingTop: isAdmin ? '32px' : undefined }}
    >
      <AdminTopBar />
      <Navbar />
      <Suspense fallback={null}>
        <OfferPopupBanner />
      </Suspense>
      <PageWrapper>
        <div className="flex-1">
          <Outlet />
        </div>
        {!isHomeV2 && <Footer />}
      </PageWrapper>
      {isSearchOpen && (
        <Suspense fallback={null}>
          <SearchOverlay />
        </Suspense>
      )}
      {hasToasts && (
        <Suspense fallback={null}>
          <Toaster />
        </Suspense>
      )}
      {hasComparison && (
        <Suspense fallback={null}>
          <ComparisonBar />
        </Suspense>
      )}
      <Suspense fallback={null}>
        <FloatingWhatsApp />
      </Suspense>
    </div>
  )
}
