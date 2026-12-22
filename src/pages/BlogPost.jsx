import { useEffect, useMemo, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import SEO from '@/seo/SEO'
import { breadcrumbSchema } from '@/seo/schemas'
import { getBlogBySlug } from '@/utils/api'
import bridalHero from '@/assets/images/bridal-hero.webp'

function sanitizeHtml(html) {
  return String(html || '')
    .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '')
    .replace(/\son\w+="[^"]*"/gi, '')
}

export default function BlogPost() {
  const { slug } = useParams()
  const [post, setPost] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const ctrl = new AbortController()
    setLoading(true)
    getBlogBySlug({ slug, signal: ctrl.signal })
      .then((data) => setPost(data))
      .finally(() => setLoading(false))
    return () => ctrl.abort()
  }, [slug])

  const safeHtml = useMemo(() => sanitizeHtml(post?.content), [post?.content])

  if (loading) {
    return (
      <section className="page-header min-h-[60vh] flex items-center justify-center" style={{ background: 'var(--color-obsidian)' }}>
        <p className="text-sm" style={{ color: 'var(--color-ivory-muted)' }}>Loading article...</p>
      </section>
    )
  }

  if (!post) {
    return (
      <section className="page-header min-h-[60vh] flex flex-col items-center justify-center text-center" style={{ background: 'var(--color-obsidian)' }}>
        <h1 className="heading-lg mb-4" style={{ fontFamily: 'var(--font-serif)', color: 'var(--color-ivory)' }}>Article Not Found</h1>
        <Link to="/blogs" className="text-xs uppercase tracking-[0.15em]" style={{ color: 'var(--color-gold)' }}>
          &larr; Back to Journal
        </Link>
      </section>
    )
  }

  const canonicalUrl = `https://www.srishringarr.com/blogs/${post.slug || slug}`
  const heroCover = post.image_url || bridalHero
  const articleSchema = {
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline: post.title,
    image: heroCover,
    description: post.meta_description || post.excerpt,
    datePublished: post.created_at,
    author: { '@type': 'Organization', name: 'Sri Shringarr' },
    publisher: { '@type': 'Organization', name: 'Sri Shringarr' },
    mainEntityOfPage: canonicalUrl,
  }

  return (
    <>
      <SEO
        title={post.meta_title || post.title}
        description={post.meta_description || post.excerpt}
        keywords={post.meta_keywords || post.focus_keyword || undefined}
        canonical={canonicalUrl}
        type="article"
        schema={[
          articleSchema,
          breadcrumbSchema([
            { name: 'Home', url: '/' },
            { name: 'Journal', url: '/blogs' },
            { name: post.title, url: `/blogs/${post.slug || slug}` },
          ]),
        ]}
      />

      <section className="page-header" style={{ background: 'var(--color-obsidian)' }}>
        <div className="container-luxury max-w-4xl mx-auto">
          <Link to="/blogs" className="inline-block text-xs uppercase tracking-[0.14em] mb-6" style={{ color: 'var(--color-gold)' }}>
            &larr; Back to Bridal Journal
          </Link>
          <h1 className="heading-xl mb-4" style={{ fontFamily: 'var(--font-serif)', color: 'var(--color-ivory)' }}>
            {post.title}
          </h1>
          <div className="flex flex-wrap items-center gap-3 text-xs uppercase tracking-[0.12em]" style={{ color: 'var(--color-ivory-muted)' }}>
            {post.created_at && (
              <span>
                Published {new Date(post.created_at).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' })}
              </span>
            )}
            {post.reading_minutes && (
              <span style={{ color: 'var(--color-gold)' }}>&bull; {post.reading_minutes} min read</span>
            )}
            <span>&bull; Sri Shringarr Studio, Vile Parle East, Mumbai</span>
          </div>

          <div className="mt-8 rounded-2xl overflow-hidden glass-gold aspect-[16/9] max-h-[460px]">
            <img
              src={heroCover}
              alt={post.title}
              onError={(e) => {
                e.currentTarget.onerror = null
                e.currentTarget.src = bridalHero
              }}
              className="w-full h-full object-cover"
            />
          </div>
        </div>
      </section>

      <section className="py-14" style={{ background: 'var(--color-charcoal)' }}>
        <div className="container-luxury max-w-4xl mx-auto">
          <style>{`
            .editorial-prose .blog-callout {
              background: rgba(212, 175, 55, 0.08);
              border-left: 3px solid var(--color-gold);
              border-radius: 0.75rem;
              padding: 1.1rem 1.25rem;
              margin: 1.5rem 0;
              color: var(--color-ivory);
            }
            .editorial-prose .blog-callout strong { color: var(--color-gold); }
            .editorial-prose table {
              width: 100%;
              border-collapse: collapse;
              margin: 1.75rem 0;
              font-size: 0.92rem;
              overflow: hidden;
              border-radius: 0.75rem;
              border: 1px solid rgba(212, 175, 55, 0.25);
            }
            .editorial-prose th, .editorial-prose td {
              padding: 0.75rem 1rem;
              border-bottom: 1px solid rgba(255, 255, 255, 0.08);
              text-align: left;
            }
            .editorial-prose th {
              background: rgba(212, 175, 55, 0.14);
              color: var(--color-gold);
              font-weight: 600;
              text-transform: uppercase;
              font-size: 0.75rem;
              letter-spacing: 0.08em;
            }
            .editorial-prose .blog-product-showcase {
              margin: 2rem 0;
              padding: 1.5rem;
              border-radius: 1rem;
              background: rgba(10, 10, 10, 0.45);
              border: 1px solid rgba(212, 175, 55, 0.22);
            }
            .editorial-prose .blog-product-showcase h3 {
              margin-top: 0;
              margin-bottom: 1rem;
              color: var(--color-gold);
              font-family: var(--font-serif);
            }
            .editorial-prose .blog-product-grid {
              display: grid;
              grid-template-columns: repeat(auto-fit, minmax(210px, 1fr));
              gap: 1rem;
            }
            .editorial-prose .blog-product-card {
              display: flex;
              flex-direction: column;
              border-radius: 0.75rem;
              overflow: hidden;
              background: rgba(255, 255, 255, 0.03);
              border: 1px solid rgba(255, 255, 255, 0.1);
              text-decoration: none;
              transition: transform 0.25s ease, border-color 0.25s ease;
            }
            .editorial-prose .blog-product-card:hover {
              transform: translateY(-3px);
              border-color: var(--color-gold);
            }
            .editorial-prose .blog-product-thumb img {
              width: 100%;
              height: 220px;
              object-fit: cover;
              display: block;
            }
            .editorial-prose .blog-product-info {
              padding: 0.9rem;
              display: flex;
              flex-direction: column;
              gap: 0.35rem;
              flex: 1;
            }
            .editorial-prose .blog-product-cat {
              font-size: 0.68rem;
              text-transform: uppercase;
              letter-spacing: 0.12em;
              color: var(--color-gold);
            }
            .editorial-prose .blog-product-name {
              color: var(--color-ivory);
              font-size: 0.95rem;
              line-height: 1.35;
            }
            .editorial-prose .blog-product-price {
              color: var(--color-ivory-muted);
              font-size: 0.8rem;
            }
            .editorial-prose .blog-product-cta {
              margin-top: auto;
              padding-top: 0.4rem;
              color: var(--color-gold);
              font-size: 0.75rem;
              text-transform: uppercase;
              letter-spacing: 0.1em;
            }
          `}</style>
          <div
            className="editorial-prose glass-gold rounded-2xl p-8 md:p-10 space-y-4 leading-relaxed text-base [&_h2]:text-2xl [&_h2]:mt-8 [&_h2]:mb-3 [&_h2]:font-serif [&_h2]:text-[var(--color-gold)] [&_h3]:text-xl [&_h3]:mt-6 [&_h3]:mb-2 [&_ul]:list-disc [&_ul]:pl-6 [&_ul]:space-y-1.5"
            style={{ color: 'var(--color-ivory)' }}
            dangerouslySetInnerHTML={{ __html: safeHtml }}
          />

          <div className="mt-10 glass-gold rounded-2xl p-6 flex flex-col sm:flex-row items-center justify-between gap-4">
            <div>
              <h2 className="heading-sm" style={{ fontFamily: 'var(--font-serif)', color: 'var(--color-gold)' }}>
                Ready to Rent or Buy Your Bridal Look?
              </h2>
              <p className="body-sm mt-1" style={{ color: 'var(--color-ivory-muted)' }}>
                Explore curated bridal lehengas, evening gowns, and heritage jewellery online or at our Vile Parle East showroom.
              </p>
            </div>
            <div className="flex gap-3">
              <Link to="/bridal" className="px-5 py-2.5 rounded-lg text-xs uppercase tracking-[0.12em] font-semibold" style={{ background: 'var(--color-gold)', color: '#0a0a0a' }}>
                Bridal Outfits
              </Link>
              <Link to="/jewellery" className="px-5 py-2.5 rounded-lg text-xs uppercase tracking-[0.12em] font-semibold border" style={{ borderColor: 'var(--color-gold)', color: 'var(--color-gold)' }}>
                Jewellery
              </Link>
            </div>
          </div>
        </div>
      </section>
    </>
  )
}
