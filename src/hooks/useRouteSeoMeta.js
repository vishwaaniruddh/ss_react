import { useEffect, useMemo, useState } from 'react'
import { getSeoMeta } from '@/utils/api'

const _seoCache = new Map()

/**
 * Fetch saved `seo_meta` (title, description, keywords, h1, intro copy, FAQs)
 * for a canonical route path and merge safely over hardcoded defaults.
 */
export default function useRouteSeoMeta(
  pathname,
  fallbackContent = null,
  { defaultTitle = '', defaultDesc = '', defaultH1 = '', pageType = 'category' } = {}
) {
  const normalizedPath = pathname || '/'
  const [liveSeo, setLiveSeo] = useState(() => _seoCache.get(normalizedPath) || null)

  useEffect(() => {
    let active = true
    if (_seoCache.has(normalizedPath)) {
      setLiveSeo(_seoCache.get(normalizedPath))
      return undefined
    }
    const ctrl = new AbortController()
    getSeoMeta({ pageType, slug: normalizedPath, signal: ctrl.signal }).then((data) => {
      if (!active) return
      if (data) {
        _seoCache.set(normalizedPath, data)
        setLiveSeo(data)
      }
    })
    return () => {
      active = false
      ctrl.abort()
    }
  }, [normalizedPath, pageType])

  return useMemo(() => {
    const seoTitle = (liveSeo?.meta_title || '').trim() || defaultTitle
    const seoDesc = (liveSeo?.meta_description || '').trim() || defaultDesc
    const seoKeywords = (liveSeo?.meta_keywords || '').trim() || undefined
    const pageH1 = (liveSeo?.h1 || '').trim() || defaultH1
    const liveFaqs = Array.isArray(liveSeo?.faqs) && liveSeo.faqs.length > 0 ? liveSeo.faqs : null
    const liveIntroHtml = (liveSeo?.intro_copy_html || '').trim()

    const mergedSeoContent = fallbackContent || liveIntroHtml || liveFaqs
      ? {
          ...(fallbackContent || {}),
          heading: pageH1 || fallbackContent?.heading || '',
          introHtml: liveIntroHtml || '',
          paragraphs: liveIntroHtml ? [] : (fallbackContent?.paragraphs || []),
          faqs: liveFaqs || fallbackContent?.faqs || [],
        }
      : null

    return {
      liveSeo,
      seoTitle,
      seoDesc,
      seoKeywords,
      pageH1,
      mergedSeoContent,
    }
  }, [liveSeo, fallbackContent, defaultTitle, defaultDesc, defaultH1])
}
