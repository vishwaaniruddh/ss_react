import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import SEO from '@/seo/SEO'
import SplitText from '@/components/ui/SplitText'
import { getBlogs } from '@/utils/api'
import bridalHero from '@/assets/images/bridal-hero.webp'
import craftsmanship from '@/assets/images/craftsmanship.webp'

const FALLBACK_COVERS = [bridalHero, craftsmanship]

export default function Blogs() {
  const [blogs, setBlogs] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const ctrl = new AbortController()
    getBlogs({ limit: 30, signal: ctrl.signal })
      .then((list) => setBlogs(list))
      .finally(() => setLoading(false))
    return () => ctrl.abort()
  }, [])

  return (
    <>
      <SEO
        title="Bridal Fashion & Jewellery Journal"
        description="Explore bridal lehenga rental guides, Kundan & Polki jewellery styling tips, and wedding fashion inspiration from Sri Shringarr, Mumbai."
        keywords="bridal lehenga blog, wedding jewellery styling guide, lehenga rental tips Mumbai, Sri Shringarr blog"
      />

      <section className="page-header" style={{ background: 'var(--color-obsidian)' }}>
        <div className="container-luxury text-center">
          <p className="label-text mb-3" style={{ color: 'var(--color-gold)' }}>
            Editorial Journal
          </p>
          <SplitText className="heading-xl mb-4" style={{ fontFamily: 'var(--font-serif)', color: 'var(--color-ivory)' }}>
            Bridal Styling &amp; Rental Guides
          </SplitText>
          <p className="body-lg mx-auto" style={{ color: 'var(--color-ivory-muted)', maxWidth: '640px' }}>
            Expert advice on choosing designer bridal lehengas, pairing heritage jewellery, and renting or buying wedding looks in Mumbai and across India.
          </p>
        </div>
      </section>

      <section className="py-16" style={{ background: 'var(--color-charcoal)', minHeight: '55vh' }}>
        <div className="container-luxury">
          {loading ? (
            <div className="text-center py-20 text-sm" style={{ color: 'var(--color-ivory-muted)' }}>
              Loading journal articles...
            </div>
          ) : blogs.length === 0 ? (
            <div className="text-center py-20 text-sm" style={{ color: 'var(--color-ivory-muted)' }}>
              No articles published yet. Check back soon for bridal styling &amp; rental guides.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7">
              {blogs.map((post, idx) => {
                const fallbackImg = FALLBACK_COVERS[idx % FALLBACK_COVERS.length]
                const coverSrc = post.image_url || fallbackImg
                const isFeatured = idx === 0 && blogs.length >= 2

                return (
                  <article
                    key={post.id}
                    className={`glass-gold rounded-2xl overflow-hidden flex flex-col justify-between transition-transform duration-300 hover:-translate-y-1 group ${
                      isFeatured ? 'md:col-span-2 lg:col-span-2 lg:grid lg:grid-cols-12' : ''
                    }`}
                  >
                    <Link
                      to={`/blogs/${post.slug}`}
                      className={`block overflow-hidden relative bg-black/40 ${
                        isFeatured ? 'lg:col-span-6 h-64 lg:h-full min-h-[260px]' : 'h-56'
                      }`}
                    >
                      <img
                        src={coverSrc}
                        alt={post.title}
                        loading={idx < 3 ? 'eager' : 'lazy'}
                        onError={(e) => {
                          e.currentTarget.onerror = null
                          e.currentTarget.src = fallbackImg
                        }}
                        className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                      />
                      <span
                        className="absolute top-3 left-3 px-2.5 py-1 rounded-full text-[10px] uppercase tracking-[0.12em] font-medium backdrop-blur-md"
                        style={{
                          background: 'rgba(10, 10, 10, 0.72)',
                          color: 'var(--color-gold)',
                          border: '1px solid rgba(212, 175, 55, 0.35)',
                        }}
                      >
                        {post.reading_minutes ? `${post.reading_minutes} min read` : 'Editorial'}
                      </span>
                    </Link>

                    <div className={`p-6 flex flex-col justify-between ${isFeatured ? 'lg:col-span-6 lg:p-8' : 'flex-1'}`}>
                      <div>
                        <div className="text-xs uppercase tracking-[0.12em] mb-2" style={{ color: 'var(--color-gold)' }}>
                          {post.created_at ? new Date(post.created_at).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : 'Journal'}
                        </div>
                        <h2
                          className={`${isFeatured ? 'heading-md' : 'heading-sm'} mb-3`}
                          style={{ fontFamily: 'var(--font-serif)', color: 'var(--color-ivory)' }}
                        >
                          <Link to={`/blogs/${post.slug}`} className="hover:underline">
                            {post.title}
                          </Link>
                        </h2>
                        <p className="body-sm mb-5 line-clamp-3" style={{ color: 'var(--color-ivory-muted)' }}>
                          {post.excerpt}
                        </p>
                      </div>
                      <div>
                        <Link
                          to={`/blogs/${post.slug}`}
                          className="inline-flex items-center gap-2 text-xs uppercase tracking-[0.14em] font-medium"
                          style={{ color: 'var(--color-gold)' }}
                        >
                          Read Full Story &rarr;
                        </Link>
                      </div>
                    </div>
                  </article>
                )
              })}
            </div>
          )}
        </div>
      </section>
    </>
  )
}
