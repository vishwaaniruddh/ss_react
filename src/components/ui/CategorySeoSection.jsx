import { ChevronDown } from 'lucide-react'
import { useState } from 'react'

/**
 * Editorial SEO guide + interactive FAQ accordion placed below category grids.
 * Gives Googlebot rich topical context while keeping product cards above the fold.
 */
export default function CategorySeoSection({ content }) {
  const [openIdx, setOpenIdx] = useState(0)
  if (!content) return null

  const { heading, paragraphs = [], introHtml = '', faqs = [] } = content

  // Extract clean plain-text paragraphs from saved intro_copy_html to avoid dangerouslySetInnerHTML XSS
  const resolvedParagraphs = (() => {
    if (introHtml) {
      const tmp = typeof document !== 'undefined' ? document.createElement('div') : null
      if (tmp) {
        tmp.innerHTML = introHtml
        const blocks = Array.from(tmp.querySelectorAll('p, li'))
          .map((el) => el.textContent?.trim())
          .filter(Boolean)
        if (blocks.length > 0) return blocks
        const plain = tmp.textContent?.trim()
        if (plain) return [plain]
      } else {
        const stripped = introHtml.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim()
        if (stripped) return [stripped]
      }
    }
    return paragraphs
  })()

  return (
    <section
      className="pt-14 pb-16"
      style={{
        background: 'var(--color-charcoal)',
        borderTop: '1px solid rgba(201, 169, 110, 0.1)',
      }}
      aria-labelledby="category-seo-heading"
    >
      <div className="container-luxury max-w-4xl">
        {heading && (
          <h2
            id="category-seo-heading"
            className="heading-md mb-5"
            style={{ fontFamily: 'var(--font-serif)', color: 'var(--color-ivory)' }}
          >
            {heading}
          </h2>
        )}

        <div className="space-y-4 mb-10">
          {resolvedParagraphs.map((p, idx) => (
            <p
              key={idx}
              className="text-sm leading-relaxed"
              style={{ color: 'var(--color-ivory-muted)', fontFamily: 'var(--font-sans)' }}
            >
              {p}
            </p>
          ))}
        </div>

        {faqs.length > 0 && (
          <div>
            <p
              className="text-[11px] tracking-[0.2em] uppercase mb-4"
              style={{ color: 'var(--color-gold)', fontFamily: 'var(--font-sans)' }}
            >
              Frequently Asked Questions
            </p>
            <div className="space-y-3">
              {faqs.map((faq, idx) => {
                const isOpen = openIdx === idx
                return (
                  <div
                    key={faq.question}
                    className="rounded-xl overflow-hidden"
                    style={{
                      background: 'rgba(10, 10, 10, 0.35)',
                      border: '1px solid rgba(201, 169, 110, 0.15)',
                    }}
                  >
                    <button
                      type="button"
                      onClick={() => setOpenIdx(isOpen ? -1 : idx)}
                      aria-expanded={isOpen}
                      className="w-full px-5 py-4 flex items-center justify-between gap-4 text-left cursor-pointer"
                    >
                      <span
                        className="text-sm font-medium"
                        style={{ color: 'var(--color-ivory)', fontFamily: 'var(--font-sans)' }}
                      >
                        {faq.question}
                      </span>
                      <ChevronDown
                        size={16}
                        className="shrink-0 transition-transform duration-200"
                        style={{
                          color: 'var(--color-gold)',
                          transform: isOpen ? 'rotate(180deg)' : 'rotate(0deg)',
                        }}
                      />
                    </button>
                    {isOpen && (
                      <div
                        className="px-5 pb-4 text-xs leading-relaxed"
                        style={{ color: 'var(--color-ivory-muted)', fontFamily: 'var(--font-sans)' }}
                      >
                        {faq.answer}
                      </div>
                    )}
                  </div>
                )
              })}
            </div>
          </div>
        )}
      </div>
    </section>
  )
}
