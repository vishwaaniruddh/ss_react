import { useMemo, useState, useCallback, useEffect } from 'react'
import { useSearchParams } from 'react-router-dom'
import { X, SlidersHorizontal } from 'lucide-react'
import ProductCard from '@/components/ui/ProductCard'
import InfiniteScrollSentinel from '@/components/ui/InfiniteScrollSentinel'
import CrawlablePagination from '@/components/ui/CrawlablePagination'
import CategorySeoSection from '@/components/ui/CategorySeoSection'
import { getCategorySeoContent } from '@/data/categorySeoData'
import useRouteSeoMeta from '@/hooks/useRouteSeoMeta'
import SEO from '@/seo/SEO'
import { collectionSchema, faqSchema } from '@/seo/schemas'
import { PRODUCT_SORT_OPTIONS } from '@/utils/api'
import { BRIDAL_CATEGORIES, JEWELLERY_CATEGORIES, buildCategoryQuery } from '@/utils/categories'
import useInfiniteProducts from '@/hooks/useInfiniteProducts'
import { useAnalytics } from '@/hooks/useAnalytics'
import { trackSearch, trackViewItemList } from '@/utils/analyticsTracking'

/* ────────────────────────────────────────────────────────────────────────────
 * Filter chip data
 * ──────────────────────────────────────────────────────────────────────────── */
const ALL_CHIP = { key: 'all', label: 'All', query: null }

const FILTER_CHIPS = [
  ALL_CHIP,
  ...JEWELLERY_CATEGORIES.map((c) => ({
    key: `jewel-${c.slug}`,
    label: c.label,
    query: buildCategoryQuery(c),
  })),
  ...BRIDAL_CATEGORIES.map((c) => ({
    key: `bridal-${c.slug}`,
    label: c.label,
    query: buildCategoryQuery(c),
  })),
]

const PRICE_BOUNDS = { min: 0, max: 500000 }

const MODE_OPTIONS = [
  { value: '', label: 'All (Rent & Buy)' },
  { value: 'rent', label: 'Rent Only' },
  { value: 'buy', label: 'Buy Only' },
]

const OCCASION_OPTIONS = [
  { value: '', label: 'All Occasions' },
  { value: 'bridal', label: 'Wedding / Bridal' },
  { value: 'haldi', label: 'Haldi' },
  { value: 'mehendi', label: 'Mehendi' },
  { value: 'sangeet', label: 'Sangeet' },
  { value: 'reception', label: 'Reception / Cocktail' },
]

const COLOR_OPTIONS = [
  'Gold', 'Antique Gold', 'Rose Gold', 'Silver', 'Ruby', 'Maroon',
  'Red', 'Emerald Green', 'Mint Green', 'Green', 'Peach', 'Pink', 'White', 'Navy Blue',
]

const SIZE_OPTIONS = ['34', '36', '38', '40', '42']

export default function Shop() {
  const [searchParams, setSearchParams] = useSearchParams()
  const searchQuery = (searchParams.get('q') || '').trim()
  const initialPage = Math.max(1, Number(searchParams.get('page')) || 1)

  const [activeKey, setActiveKey] = useState('all')
  const [sort, setSort] = useState('sku_desc')
  const [mode, setMode] = useState(() => searchParams.get('mode') || '')
  const [occasion, setOccasion] = useState(() => searchParams.get('occasion') || '')
  const [color, setColor] = useState(() => searchParams.get('color') || '')
  const [size, setSize] = useState(() => searchParams.get('size') || '')
  const [minPrice, setMinPrice] = useState(() => searchParams.get('min_price') || '')
  const [maxPrice, setMaxPrice] = useState(() => searchParams.get('max_price') || '')
  const [priceInput, setPriceInput] = useState(() => ({
    min: searchParams.get('min_price') || '',
    max: searchParams.get('max_price') || '',
  }))
  const [hiddenIds, setHiddenIds] = useState(new Set())

  const applyPriceFilter = useCallback(() => {
    setMinPrice(priceInput.min)
    setMaxPrice(priceInput.max)
  }, [priceInput])

  const resetAllFilters = useCallback(() => {
    setActiveKey('all')
    setMode('')
    setOccasion('')
    setColor('')
    setSize('')
    setMinPrice('')
    setMaxPrice('')
    setPriceInput({ min: '', max: '' })
    setSort('sku_desc')
  }, [])

  const hasActiveFilters = Boolean(
    activeKey !== 'all' || mode || occasion || color || size || minPrice !== '' || maxPrice !== '',
  )

  const handleImageInvalid = useCallback((id) => {
    setHiddenIds((prev) => {
      const next = new Set(prev)
      next.add(id)
      return next
    })
  }, [])

  const activeChip = useMemo(
    () => FILTER_CHIPS.find((c) => c.key === activeKey) || ALL_CHIP,
    [activeKey],
  )

  const parsedMinPrice = minPrice === '' ? PRICE_BOUNDS.min : Number(minPrice)
  const parsedMaxPrice = maxPrice === '' ? PRICE_BOUNDS.max : Number(maxPrice)

  // When a search query is active, ignore the category filter so users can
  // search across the entire catalogue.
  const {
    items,
    searchMeta,
    currentPage,
    totalPages,
    isLoading,
    isLoadingMore,
    hasMore,
    loadMore,
    error,
    refetch,
    totalCount,
  } = useInfiniteProducts({
    category: searchQuery ? null : activeChip.query,
    search: searchQuery || null,
    minPrice: parsedMinPrice,
    maxPrice: parsedMaxPrice,
    color,
    mode,
    occasion,
    size,
    sort,
    initialPage,
  })

  // Track search queries and category views
  const { trackEvent } = useAnalytics()
  
  useEffect(() => {
    if (searchQuery && !isLoading) {
      trackSearch(searchQuery)
      trackEvent('search', {
        metadata: {
          query: searchQuery,
          resultsCount: totalCount || 0
        }
      })
    }
  }, [searchQuery, isLoading, totalCount, trackEvent])

  useEffect(() => {
    if (!isLoading && items.length > 0 && currentPage === 1) {
      trackViewItemList(items, searchQuery ? `Search: ${searchQuery}` : activeChip.label)
    }
  }, [isLoading, items, currentPage, searchQuery, activeChip.label])

  useEffect(() => {
    if (activeKey !== 'all') {
      trackEvent('category_view', {
        metadata: {
          categoryKey: activeKey,
          categoryLabel: activeChip.label
        }
      })
    }
  }, [activeKey, activeChip.label, trackEvent])

  const clearSearch = () => {
    const next = new URLSearchParams(searchParams)
    next.delete('q')
    setSearchParams(next, { replace: true })
  }

  const fallbackSeoContent = useMemo(() => getCategorySeoContent('/shop', 'All Bridal Couture & Jewellery'), [])
  const {
    seoTitle: shopSeoTitle,
    seoDesc: shopSeoDesc,
    seoKeywords: shopSeoKeywords,
    mergedSeoContent: seoContent,
  } = useRouteSeoMeta('/shop', fallbackSeoContent, {
    defaultTitle: 'Shop, Rent & Buy Bridal Wear & Jewellery',
    defaultDesc: 'Explore our curated collection of handcrafted Indian jewellery and bridal apparels to rent or buy from Sri Shringarr.',
    defaultH1: 'Shop, Rent & Buy Bridal Couture & Heritage Jewellery',
    pageType: 'page',
  })
  const shopSchemas = useMemo(() => {
    const list = [
      collectionSchema({
        name: shopSeoTitle || 'Shop All Bridal Wear & Jewellery | Sri Shringarr',
        description: shopSeoDesc,
        url: 'https://srishringarr.com/shop',
      }),
    ]
    const faqLd = faqSchema(seoContent?.faqs)
    if (faqLd) list.push(faqLd)
    return list
  }, [shopSeoTitle, shopSeoDesc, seoContent])

  return (
    <>
      <SEO
        title={shopSeoTitle}
        description={shopSeoDesc}
        keywords={shopSeoKeywords}
        schema={shopSchemas}
      />

      {/* Search-active banner */}
      {searchQuery && (
        <section
          className="pt-24 lg:pt-28 pb-3"
          style={{ background: 'var(--color-obsidian)' }}
        >
          <div className="container-luxury flex items-center justify-between gap-3 flex-wrap">
            <div className="flex items-center gap-3 min-w-0 flex-wrap">
              <span className="label-text" style={{ color: 'var(--color-ivory-muted)' }}>
                Searching
              </span>
              <span
                className="pl-3 pr-2 pt-1 pb-1 rounded-full flex items-center gap-2 text-sm"
                style={{
                  background: 'rgba(201, 169, 110, 0.1)',
                  border: '1px solid rgba(201, 169, 110, 0.3)',
                  color: 'var(--color-ivory)',
                  fontFamily: 'var(--font-sans)',
                }}
              >
                “{searchQuery}”
                <button
                  type="button"
                  onClick={clearSearch}
                  className="w-5 h-5 rounded-full flex items-center justify-center cursor-pointer transition-colors duration-200"
                  style={{ color: 'var(--color-ivory-muted)' }}
                  onMouseEnter={(e) => (e.currentTarget.style.color = 'var(--color-gold)')}
                  onMouseLeave={(e) => (e.currentTarget.style.color = 'var(--color-ivory-muted)')}
                  aria-label="Clear search"
                >
                  <X size={12} />
                </button>
              </span>

              {Array.isArray(searchMeta?.filter_chips) && searchMeta.filter_chips.map((chip) => (
                <span
                  key={`${chip.key}-${chip.value}`}
                  className="px-2.5 py-1 rounded-full text-xs"
                  style={{
                    background: 'rgba(255, 255, 255, 0.04)',
                    border: '1px solid rgba(201, 169, 110, 0.2)',
                    color: 'var(--color-gold)',
                  }}
                >
                  {chip.label}
                </span>
              ))}

              {searchMeta?.did_you_mean && searchMeta.did_you_mean.toLowerCase() !== searchQuery.toLowerCase() && (
                <button
                  type="button"
                  onClick={() => {
                    const next = new URLSearchParams(searchParams)
                    next.set('q', searchMeta.did_you_mean)
                    setSearchParams(next, { replace: true })
                  }}
                  className="text-xs underline cursor-pointer"
                  style={{ color: 'var(--color-gold)' }}
                >
                  Try “{searchMeta.did_you_mean}”
                </button>
              )}

              {searchMeta?.helper_note && (
                <span className="text-xs" style={{ color: 'var(--color-ivory-muted)' }}>
                  · {searchMeta.helper_note}
                </span>
              )}
            </div>
          </div>
        </section>
      )}

      {/* Header strip — title + sort sit on a compact bar so products are
       * immediately in view. No hero image on listing pages. */}
      <section
        className={`${searchQuery ? 'pt-3' : 'pt-24 lg:pt-28'} pb-4`}
        style={{ background: 'var(--color-obsidian)' }}
      >
        <div className="container-luxury flex items-center justify-between gap-4 flex-wrap">
          <div>
            <p
              className="text-[11px] tracking-[0.25em] uppercase mb-1"
              style={{ color: 'var(--color-gold)', fontFamily: 'var(--font-sans)' }}
            >
              Our Collection
            </p>
            <h1
              className="text-2xl"
              style={{
                fontFamily: 'var(--font-serif)',
                color: 'var(--color-ivory)',
                fontWeight: 500,
                letterSpacing: '-0.005em',
              }}
            >
              The Shop
            </h1>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <span className="text-sm" style={{ color: 'var(--color-ivory-muted)' }}>
              {isLoading ? 'Loading…' : `${totalCount} ${totalCount === 1 ? 'piece' : 'pieces'}`}
            </span>
            <select
              value={sort}
              onChange={(e) => setSort(e.target.value)}
              className="text-xs tracking-[0.08em] uppercase pl-3 pr-8 pt-2 pb-2 rounded-full cursor-pointer"
              style={{
                fontFamily: 'var(--font-sans)',
                background: 'transparent',
                color: 'var(--color-ivory-muted)',
                border: '1px solid rgba(201, 169, 110, 0.2)',
                appearance: 'none',
              }}
              aria-label="Sort products"
            >
              {PRODUCT_SORT_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value} style={{ background: 'var(--color-charcoal)' }}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>
        </div>
      </section>

      {/* Filters */}
      <section
        className="pt-3 pb-3"
        style={{
          background: 'var(--color-obsidian)',
          borderTop: '1px solid rgba(201, 169, 110, 0.08)',
          borderBottom: '1px solid rgba(201, 169, 110, 0.08)',
        }}
      >
        <div className="container-luxury">
          <div className="flex gap-2 overflow-x-auto scrollbar-hide pb-3">
            {FILTER_CHIPS.map((chip) => {
              const active = activeKey === chip.key
              return (
                <button
                  key={chip.key}
                  onClick={() => setActiveKey(chip.key)}
                  className="pl-4 pr-4 pt-2 pb-2 rounded-full text-xs tracking-[0.08em] uppercase whitespace-nowrap transition-all duration-300 cursor-pointer"
                  style={{
                    fontFamily: 'var(--font-sans)',
                    background: active ? 'var(--color-gold)' : 'transparent',
                    color: active ? 'var(--color-obsidian)' : 'var(--color-ivory-muted)',
                    border: `1px solid ${active ? 'var(--color-gold)' : 'rgba(201, 169, 110, 0.15)'}`,
                  }}
                  id={`filter-${chip.key}`}
                  aria-pressed={active}
                >
                  {chip.label}
                </button>
              )
            })}
          </div>

          {/* Discovery Filters: Rent/Buy, Occasion, Price, Color, Size */}
          <div
            className="pt-3 flex flex-wrap items-center justify-between gap-3"
            style={{ borderTop: '1px solid rgba(201, 169, 110, 0.08)' }}
          >
            <div className="flex items-center gap-2 flex-wrap">
              {/* Rent vs Buy toggle */}
              <div
                className="inline-flex rounded-full p-0.5"
                style={{ border: '1px solid rgba(201, 169, 110, 0.2)', background: 'rgba(10,10,10,0.4)' }}
                role="group"
                aria-label="Order mode filter"
              >
                {MODE_OPTIONS.map((opt) => {
                  const active = mode === opt.value
                  return (
                    <button
                      key={opt.value || 'all'}
                      type="button"
                      onClick={() => setMode(opt.value)}
                      className="px-3 py-1 rounded-full text-[11px] tracking-[0.06em] uppercase transition-colors cursor-pointer"
                      style={{
                        background: active ? 'var(--color-gold)' : 'transparent',
                        color: active ? 'var(--color-obsidian)' : 'var(--color-ivory-muted)',
                        fontWeight: active ? 600 : 400,
                      }}
                      id={`shop-mode-${opt.value || 'all'}`}
                    >
                      {opt.label}
                    </button>
                  )
                })}
              </div>

              {/* Occasion pills */}
              <div className="flex items-center gap-1.5 flex-wrap">
                {OCCASION_OPTIONS.map((occ) => {
                  const active = occasion === occ.value
                  return (
                    <button
                      key={occ.value || 'all-occ'}
                      type="button"
                      onClick={() => setOccasion(occ.value)}
                      className="px-3 py-1.5 rounded-full text-[11px] tracking-[0.05em] transition-colors cursor-pointer"
                      style={{
                        background: active ? 'rgba(201, 169, 110, 0.18)' : 'transparent',
                        color: active ? 'var(--color-gold)' : 'var(--color-ivory-muted)',
                        border: `1px solid ${active ? 'var(--color-gold)' : 'rgba(201, 169, 110, 0.14)'}`,
                      }}
                      id={`shop-occasion-${occ.value || 'all'}`}
                    >
                      {occ.label}
                    </button>
                  )
                })}
              </div>
            </div>

            {/* Price, Color, Size controls */}
            <div className="flex items-center gap-2 flex-wrap text-xs" style={{ fontFamily: 'var(--font-sans)' }}>
              <SlidersHorizontal size={13} style={{ color: 'var(--color-gold)' }} aria-hidden="true" />
              <input
                type="number"
                min="0"
                placeholder="Min ₹"
                value={priceInput.min}
                onChange={(e) => setPriceInput((p) => ({ ...p, min: e.target.value }))}
                onKeyDown={(e) => e.key === 'Enter' && applyPriceFilter()}
                aria-label="Minimum price"
                className="w-20 px-2.5 py-1.5 rounded-full text-xs outline-none"
                style={{
                  background: 'rgba(10, 10, 10, 0.45)',
                  border: '1px solid rgba(201, 169, 110, 0.2)',
                  color: 'var(--color-ivory)',
                }}
              />
              <input
                type="number"
                min="0"
                placeholder="Max ₹"
                value={priceInput.max}
                onChange={(e) => setPriceInput((p) => ({ ...p, max: e.target.value }))}
                onKeyDown={(e) => e.key === 'Enter' && applyPriceFilter()}
                aria-label="Maximum price"
                className="w-20 px-2.5 py-1.5 rounded-full text-xs outline-none"
                style={{
                  background: 'rgba(10, 10, 10, 0.45)',
                  border: '1px solid rgba(201, 169, 110, 0.2)',
                  color: 'var(--color-ivory)',
                }}
              />
              <button
                type="button"
                onClick={applyPriceFilter}
                className="px-3 py-1.5 rounded-full text-[11px] uppercase tracking-wider cursor-pointer"
                style={{
                  background: 'rgba(201, 169, 110, 0.14)',
                  border: '1px solid rgba(201, 169, 110, 0.3)',
                  color: 'var(--color-gold)',
                }}
              >
                Go
              </button>

              <select
                value={color}
                onChange={(e) => setColor(e.target.value)}
                aria-label="Filter by color"
                className="px-3 py-1.5 rounded-full text-xs cursor-pointer outline-none"
                style={{
                  background: 'rgba(10, 10, 10, 0.45)',
                  border: '1px solid rgba(201, 169, 110, 0.2)',
                  color: 'var(--color-ivory)',
                }}
              >
                <option value="" style={{ background: 'var(--color-charcoal)' }}>All Colors</option>
                {COLOR_OPTIONS.map((c) => (
                  <option key={c} value={c} style={{ background: 'var(--color-charcoal)' }}>{c}</option>
                ))}
              </select>

              <select
                value={size}
                onChange={(e) => setSize(e.target.value)}
                aria-label="Filter by size"
                className="px-3 py-1.5 rounded-full text-xs cursor-pointer outline-none"
                style={{
                  background: 'rgba(10, 10, 10, 0.45)',
                  border: '1px solid rgba(201, 169, 110, 0.2)',
                  color: 'var(--color-ivory)',
                }}
              >
                <option value="" style={{ background: 'var(--color-charcoal)' }}>All Sizes</option>
                {SIZE_OPTIONS.map((sz) => (
                  <option key={sz} value={sz} style={{ background: 'var(--color-charcoal)' }}>Size {sz}</option>
                ))}
              </select>

              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={resetAllFilters}
                  className="px-3 py-1.5 rounded-full text-[11px] uppercase tracking-wider cursor-pointer underline"
                  style={{ color: 'var(--color-ivory-muted)' }}
                >
                  Reset
                </button>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Products grid */}
      <section className="pt-6 pb-24" style={{ background: 'var(--color-obsidian)' }}>
        <div className="container-luxury">
          {error && !isLoading && (
            <div className="text-center pt-20 pb-20">
              <p className="heading-sm mb-3" style={{ color: 'var(--color-ivory)' }}>
                Couldn't load products
              </p>
              <p className="body-sm mb-6" style={{ color: 'var(--color-ivory-muted)' }}>
                {error.message}
              </p>
              <button
                onClick={refetch}
                className="pl-5 pr-5 pt-2 pb-2 rounded-full text-xs tracking-[0.08em] uppercase cursor-pointer"
                style={{
                  fontFamily: 'var(--font-sans)',
                  background: 'var(--color-gold)',
                  color: 'var(--color-obsidian)',
                }}
              >
                Retry
              </button>
            </div>
          )}

          {!error && isLoading && (
            <div
              className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6"
              aria-busy="true"
              aria-live="polite"
            >
              {Array.from({ length: 8 }).map((_, i) => (
                <ProductSkeleton key={i} />
              ))}
            </div>
          )}

          {!error && !isLoading && items.length > 0 && (
            <>
              <div
                className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6"
                key={`${activeKey}-${mode}-${occasion}-${color}-${size}-${minPrice}-${maxPrice}-${sort}-${searchQuery}`}
              >
                {items.map((product, i) => (
                  <div key={product.id} style={{ display: hiddenIds.has(product.id) ? 'none' : undefined }}>
                    <ProductCard product={product} index={i} onImageInvalid={handleImageInvalid} />
                  </div>
                ))}
              </div>

              {/* Skeleton tail while appending pages */}
              {isLoadingMore && (
                <div
                  className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6 mt-6"
                  aria-busy="true"
                  aria-live="polite"
                >
                  {Array.from({ length: 4 }).map((_, i) => (
                    <ProductSkeleton key={`more-${i}`} />
                  ))}
                </div>
              )}

              {/* End-of-list marker */}
              {!hasMore && !isLoadingMore && (
                <p
                  className="text-center mt-12 text-[11px] tracking-[0.25em] uppercase"
                  style={{ color: 'rgba(245, 240, 232, 0.4)' }}
                >
                  ✦ End of Collection ✦
                </p>
              )}

              <InfiniteScrollSentinel
                onIntersect={loadMore}
                disabled={!hasMore || isLoadingMore || isLoading || Boolean(error)}
              />

              <CrawlablePagination currentPage={currentPage} totalPages={totalPages} />
            </>
          )}

          {!error && !isLoading && items.length === 0 && (
            <div className="text-center pt-20 pb-20">
              <p className="heading-sm" style={{ color: 'var(--color-ivory-muted)' }}>
                No pieces found in this category.
              </p>
            </div>
          )}
        </div>
      </section>

      <CategorySeoSection content={seoContent} />
    </>
  )
}

/* ────────────────────────────────────────────────────────────────────────────
 * Skeleton card — matches ProductCard's aspect ratio so the grid doesn't
 * shift when real content swaps in.
 * ──────────────────────────────────────────────────────────────────────────── */
function ProductSkeleton() {
  return (
    <div className="animate-pulse">
      <div
        className="aspect-[4/5] rounded-xl mb-4"
        style={{ background: 'rgba(201, 169, 110, 0.06)' }}
      />
      <div
        className="h-3 rounded w-1/3 mb-2"
        style={{ background: 'rgba(201, 169, 110, 0.08)' }}
      />
      <div
        className="h-4 rounded w-3/4 mb-2"
        style={{ background: 'rgba(201, 169, 110, 0.08)' }}
      />
      <div
        className="h-4 rounded w-1/4"
        style={{ background: 'rgba(201, 169, 110, 0.08)' }}
      />
    </div>
  )
}
