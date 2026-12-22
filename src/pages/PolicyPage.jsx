import { motion } from 'framer-motion'
import { Truck, RotateCcw, ShieldCheck, CheckCircle2, Clock, Mail, Phone } from 'lucide-react'
import { Link } from 'react-router-dom'
import SEO from '@/seo/SEO'
import SplitText from '@/components/ui/SplitText'
import { fadeInUp, staggerContainer, staggerItem } from '@/animations/variants'

const POLICY_CONTENT = {
  shipping: {
    seoTitle: 'Shipping & Delivery Policy | Sri Shringarr',
    seoDescription:
      'Pan-India shipping rates, 1–2 business days dispatch, 5:00 PM IST order cutoff, and 3–7 business days delivery timeline at Sri Shringarr.',
    eyebrow: 'Delivery & Dispatch',
    heading: 'Shipping & Delivery Policy',
    intro:
      'Sri Shringarr delivers sanitized rental couture, jewellery, and ready-to-buy pieces across India from our Mumbai studio with transparent shipping slabs and tracked dispatch.',
    updated: 'Updated December 2026',
    highlights: [
      { label: 'Order Cutoff Time', value: '5:00 PM IST (Tue–Sun)' },
      { label: 'Handling & Dispatch', value: '1–2 Business Days' },
      { label: 'India Transit Time', value: '3–7 Business Days' },
    ],
    sections: [
      {
        icon: Clock,
        title: 'Handling Time & Order Cutoff',
        points: [
          'Orders placed before 5:00 PM IST (Tuesday to Sunday; studio closed Mondays) begin processing the same business day.',
          'Handling and quality-inspection dispatch takes 1–2 business days for ready-to-buy items.',
          'For rental bookings, outfits and jewellery are dispatched ahead of your selected start date so they reach you on time.',
        ],
      },
      {
        icon: Truck,
        title: 'Pan-India Shipping Rates',
        points: [
          'Orders ₹0 – ₹500: ₹50 flat shipping',
          'Orders ₹501 – ₹1,500: ₹60 flat shipping',
          'Orders ₹1,501 – ₹3,000: ₹80 flat shipping',
          'Orders ₹3,001 – ₹5,000: ₹90 flat shipping',
          'Orders ₹5,001 – ₹10,000: ₹150 flat shipping',
          'Orders ₹10,001 and above: ₹250 flat shipping',
        ],
      },
      {
        icon: ShieldCheck,
        title: 'Studio Pickup & Tracking',
        points: [
          'You may also collect or return orders at our showroom: Shyamkamal Building B/1, Office No. 104, 1st Floor, Agarwal Market, Vile Parle (East), Mumbai 400057.',
          'Tracking details are shared by email and phone once your order is handed over to our courier partner.',
        ],
      },
    ],
  },
  returns: {
    seoTitle: 'Return, Exchange & Refund Policy | Sri Shringarr',
    seoDescription:
      '7-day returns and exchanges on ready-to-buy items with free return shipping paid by Sri Shringarr, plus rental deposit refund timelines.',
    eyebrow: 'Buyer Protection',
    heading: 'Return & Refund Policy',
    intro:
      'Shop with confidence. Ready-to-buy purchases are covered by a hassle-free 7-day return and exchange policy with return shipping paid by Sri Shringarr.',
    updated: 'Updated December 2026',
    highlights: [
      { label: 'Return Window', value: '7 Days from Delivery' },
      { label: 'Return Shipping Cost', value: 'Free (Paid by Sri Shringarr)' },
      { label: 'Restocking Fee', value: '₹0 (No Fee)' },
    ],
    sections: [
      {
        icon: RotateCcw,
        title: '7-Day Returns & Exchanges (Ready-to-Buy Items)',
        points: [
          'Eligible ready-to-buy jewellery and outfits can be returned or exchanged within 7 calendar days of delivery.',
          'Items must be unused, unworn, unwashed, and returned with original tags, packaging, and invoice.',
          'Sri Shringarr covers 100% of return shipping costs and arranges doorstep reverse pickup at no restocking fee.',
        ],
      },
      {
        icon: ShieldCheck,
        title: 'Refund Processing & Damaged Items',
        points: [
          'Once your returned item passes quality inspection, refunds are initiated within 5–7 business days to your original payment method.',
          'If an item arrives damaged or defective, please share unboxing photos/video within 48 hours of delivery for an immediate replacement or full refund.',
        ],
      },
      {
        icon: Clock,
        title: 'Custom Orders & Rental Security Deposits',
        points: [
          'Custom-made or bespoke tailored purchase orders are non-returnable once production begins (except transit damage or manufacturing defects).',
          'For rentals, the refundable security deposit is released within 3–5 business days after the returned item passes inspection.',
        ],
      },
    ],
  },
  privacy: {
    seoTitle: 'Privacy Policy | Sri Shringarr',
    seoDescription:
      'How Sri Shringarr Fashion Studio collects, protects, and uses your contact, shipping, and payment information.',
    eyebrow: 'Data & Security',
    heading: 'Privacy Policy',
    intro:
      'Sri Shringarr Fashion Studio respects your privacy and safeguards every personal detail you share while browsing, renting, or purchasing on srishringarr.com.',
    updated: 'Updated December 2026',
    highlights: [
      { label: 'Payment Security', value: 'Encrypted via Razorpay' },
      { label: 'Data Selling', value: 'Never Sold or Rented' },
      { label: 'Support Contact', value: 'support@srishringarr.com' },
    ],
    sections: [
      {
        icon: ShieldCheck,
        title: 'Information We Collect',
        points: [
          'Contact and delivery details (name, phone number, email address, and shipping address) provided during account registration, checkout, or inquiries.',
          'Measurement preferences and rental dates needed to tailor and schedule your order.',
          'Basic analytics and session cookies used to preserve your shopping bag and improve site performance.',
        ],
      },
      {
        icon: CheckCircle2,
        title: 'How We Use & Protect Your Data',
        points: [
          'To process orders, verify rental bookings, arrange doorstep delivery/pickup, and issue refunds.',
          'Online card/UPI transactions are processed over SSL directly by Razorpay; Sri Shringarr does not store card numbers or banking credentials.',
          'You may request access, correction, or deletion of your account data anytime by emailing support@srishringarr.com.',
        ],
      },
    ],
  },
}

export default function PolicyPage({ type = 'shipping' }) {
  const data = POLICY_CONTENT[type] || POLICY_CONTENT.shipping

  return (
    <>
      <SEO title={data.seoTitle} description={data.seoDescription} />

      <section className="page-header" style={{ background: 'var(--color-obsidian)' }}>
        <div className="container-luxury">
          <div className="text-center mb-10">
            <motion.p className="label-text mb-4" style={{ color: 'var(--color-gold)' }} {...fadeInUp}>
              {data.eyebrow}
            </motion.p>
            <SplitText
              className="heading-xl mb-5"
              style={{ fontFamily: 'var(--font-serif)', color: 'var(--color-ivory)' }}
            >
              {data.heading}
            </SplitText>
            <motion.p
              className="body-lg max-w-2xl mx-auto"
              style={{ color: 'var(--color-ivory-muted)' }}
              {...fadeInUp}
            >
              {data.intro}
            </motion.p>
            <p className="text-xs tracking-[0.2em] uppercase mt-6" style={{ color: 'var(--color-gold)' }}>
              {data.updated}
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 max-w-4xl mx-auto">
            {data.highlights.map((h) => (
              <div
                key={h.label}
                className="rounded-xl p-5 text-center"
                style={{
                  background: 'rgba(201, 169, 110, 0.06)',
                  border: '1px solid rgba(201, 169, 110, 0.2)',
                }}
              >
                <p className="text-[11px] uppercase tracking-[0.18em] mb-1" style={{ color: 'var(--color-gold)' }}>
                  {h.label}
                </p>
                <p className="text-sm font-medium" style={{ color: 'var(--color-ivory)' }}>
                  {h.value}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="pt-12 pb-24" style={{ background: 'var(--color-charcoal)' }}>
        <div className="container-luxury max-w-4xl">
          <motion.div
            className="flex flex-col gap-8"
            variants={staggerContainer}
            initial="initial"
            whileInView="animate"
            viewport={{ once: true, margin: '-50px' }}
          >
            {data.sections.map((sec) => {
              const Icon = sec.icon
              return (
                <motion.article key={sec.title} variants={staggerItem} className="glass-gold rounded-2xl p-8">
                  <div className="flex items-center gap-4 mb-5">
                    <div
                      className="w-11 h-11 rounded-full flex items-center justify-center shrink-0"
                      style={{
                        background: 'rgba(201, 169, 110, 0.12)',
                        border: '1px solid rgba(201, 169, 110, 0.3)',
                      }}
                    >
                      <Icon size={18} strokeWidth={1.5} style={{ color: 'var(--color-gold)' }} />
                    </div>
                    <h2 className="heading-sm" style={{ fontFamily: 'var(--font-serif)', color: 'var(--color-ivory)' }}>
                      {sec.title}
                    </h2>
                  </div>
                  <ul className="flex flex-col gap-3">
                    {sec.points.map((pt) => (
                      <li key={pt} className="flex gap-3 body-sm" style={{ color: 'var(--color-ivory-muted)' }}>
                        <CheckCircle2
                          size={16}
                          strokeWidth={1.5}
                          className="shrink-0 mt-0.5"
                          style={{ color: 'var(--color-gold)' }}
                        />
                        <span>{pt}</span>
                      </li>
                    ))}
                  </ul>
                </motion.article>
              )
            })}
          </motion.div>

          <div
            className="mt-12 rounded-2xl p-6 flex flex-col sm:flex-row items-center justify-between gap-4"
            style={{
              background: 'rgba(10, 10, 10, 0.45)',
              border: '1px solid rgba(201, 169, 110, 0.15)',
            }}
          >
            <div>
              <p className="text-sm font-medium" style={{ color: 'var(--color-ivory)' }}>
                Need help with an order, return, or delivery timeline?
              </p>
              <p className="text-xs mt-1" style={{ color: 'var(--color-ivory-muted)' }}>
                Shyamkamal Building B/1, Office 104, Vile Parle East, Mumbai 400057
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-4 text-xs">
              <a href="tel:+917400413163" className="inline-flex items-center gap-1.5" style={{ color: 'var(--color-gold)' }}>
                <Phone size={13} /> +91 74004 13163
              </a>
              <a href="mailto:support@srishringarr.com" className="inline-flex items-center gap-1.5" style={{ color: 'var(--color-gold)' }}>
                <Mail size={13} /> support@srishringarr.com
              </a>
              <Link to="/terms" className="underline" style={{ color: 'var(--color-ivory-muted)' }}>
                Terms of Service
              </Link>
            </div>
          </div>
        </div>
      </section>
    </>
  )
}
