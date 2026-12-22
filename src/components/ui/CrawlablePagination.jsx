import { Link, useLocation } from 'react-router-dom'
import { ChevronLeft, ChevronRight } from 'lucide-react'

/**
 * Real <a href="?page=N"> pagination links rendered below infinite-scroll grids
 * so search crawlers can discover every catalog page without scrolling.
 */
export default function CrawlablePagination({ currentPage = 1, totalPages = 1 }) {
  const { pathname, search } = useLocation()
  const safeTotal = Math.max(1, Number(totalPages) || 1)
  const safeCurrent = Math.max(1, Math.min(safeTotal, Number(currentPage) || 1))

  if (safeTotal <= 1) return null

  const pageHref = (pageNum) => {
    const params = new URLSearchParams(search)
    if (pageNum <= 1) {
      params.delete('page')
    } else {
      params.set('page', String(pageNum))
    }
    const qs = params.toString()
    return qs ? `${pathname}?${qs}` : pathname
  }

  // Build compact page window: 1 ... [cur-1, cur, cur+1] ... total
  const pages = []
  for (let p = 1; p <= safeTotal; p++) {
    if (p === 1 || p === safeTotal || (p >= safeCurrent - 1 && p <= safeCurrent + 1)) {
      pages.push(p)
    } else if (pages[pages.length - 1] !== '...') {
      pages.push('...')
    }
  }

  return (
    <nav
      aria-label="Catalog pagination"
      className="mt-10 flex items-center justify-center flex-wrap gap-2"
      style={{ fontFamily: 'var(--font-sans)' }}
    >
      {safeCurrent > 1 && (
        <Link
          to={pageHref(safeCurrent - 1)}
          rel="prev"
          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs transition-colors"
          style={{
            border: '1px solid rgba(201, 169, 110, 0.25)',
            color: 'var(--color-ivory-muted)',
          }}
        >
          <ChevronLeft size={14} /> Prev
        </Link>
      )}

      {pages.map((p, i) =>
        p === '...' ? (
          <span key={`ellipsis-${i}`} className="px-2 text-xs" style={{ color: 'var(--color-ivory-muted)' }}>
            …
          </span>
        ) : (
          <Link
            key={p}
            to={pageHref(p)}
            aria-current={p === safeCurrent ? 'page' : undefined}
            className="min-w-[32px] h-8 px-2.5 rounded-lg inline-flex items-center justify-center text-xs transition-colors"
            style={{
              background: p === safeCurrent ? 'var(--color-gold)' : 'transparent',
              color: p === safeCurrent ? 'var(--color-obsidian)' : 'var(--color-ivory-muted)',
              border: `1px solid ${p === safeCurrent ? 'var(--color-gold)' : 'rgba(201, 169, 110, 0.2)'}`,
              fontWeight: p === safeCurrent ? 600 : 400,
            }}
          >
            {p}
          </Link>
        ),
      )}

      {safeCurrent < safeTotal && (
        <Link
          to={pageHref(safeCurrent + 1)}
          rel="next"
          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs transition-colors"
          style={{
            border: '1px solid rgba(201, 169, 110, 0.25)',
            color: 'var(--color-ivory-muted)',
          }}
        >
          Next <ChevronRight size={14} />
        </Link>
      )}
    </nav>
  )
}
