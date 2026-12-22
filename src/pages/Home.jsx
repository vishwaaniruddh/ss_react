import { lazy, Suspense, useEffect, useState } from 'react'
import SEO from '@/seo/SEO'
import { organizationSchema } from '@/seo/schemas'
import { getSeoMeta } from '@/utils/api'
import Hero from '@/sections/Hero'
import InViewSection from '@/components/ui/InViewSection'

// Truly lazy below-the-fold sections — only downloaded & mounted when scrolled near
const MarqueeSection = lazy(() => import('@/sections/MarqueeSection'))
const BridalShowcase = lazy(() => import('@/sections/BridalShowcase'))
const FeaturedProducts = lazy(() => import('@/sections/FeaturedProducts'))
const CollectionsGrid = lazy(() => import('@/sections/CollectionsGrid'))
const RentalProcess = lazy(() => import('@/sections/RentalProcess'))
const VideoSection = lazy(() => import('@/sections/VideoSection'))
const TestimonialSection = lazy(() => import('@/sections/TestimonialSection'))

function LazySection({ children }) {
  return <Suspense fallback={null}>{children}</Suspense>
}

export default function Home() {
  const [seoMeta, setSeoMeta] = useState(null)

  useEffect(() => {
    const ctrl = new AbortController()
    getSeoMeta({ pageType: 'page', slug: '/', signal: ctrl.signal }).then((data) => {
      if (data) setSeoMeta(data)
    })
    return () => ctrl.abort()
  }, [])

  return (
    <>
      <SEO
        title={seoMeta?.meta_title || 'Sri Shringarr | Bridal Jewellery & Designer Outfits on Rent'}
        description={
          seoMeta?.meta_description ||
          'Rent or buy bridal lehengas, evening gowns, Kundan, Polki & AD jewellery at Sri Shringarr Mumbai. Custom-fitted luxury rentals delivered across India.'
        }
        keywords={seoMeta?.meta_keywords || undefined}
        canonical="https://srishringarr.com/"
        schema={organizationSchema()}
      />

      <Hero />

      <InViewSection minHeight="120px">
        <LazySection><MarqueeSection /></LazySection>
      </InViewSection>

      <InViewSection minHeight="600px">
        <LazySection><BridalShowcase /></LazySection>
      </InViewSection>

      <InViewSection minHeight="600px">
        <LazySection><FeaturedProducts /></LazySection>
      </InViewSection>

      <InViewSection minHeight="500px">
        <LazySection><CollectionsGrid /></LazySection>
      </InViewSection>

      <InViewSection minHeight="400px">
        <LazySection><RentalProcess /></LazySection>
      </InViewSection>

      <InViewSection minHeight="400px">
        <LazySection><VideoSection /></LazySection>
      </InViewSection>

      <InViewSection minHeight="500px">
        <LazySection><TestimonialSection /></LazySection>
      </InViewSection>
    </>
  )
}
