import { test, expect } from '@playwright/test'

/**
 * 01_page_crawler_responsive.spec.js
 * Comprehensive Page Crawler & Responsive Viewport Testing:
 * Runs across Small Mobile (375px), Medium Mobile (393px), Tablet (768px), Large Desktop (1280px), XL Desktop (1920px).
 * Ensures no 404/500 HTTP errors, no unhandled fatal console exceptions, and no horizontal layout overflow bugs.
 */

const CRITICAL_PAGES = [
  { path: '/', name: 'Homepage' },
  { path: '/shop', name: 'Shop / Catalog' },
  { path: '/bridal', name: 'Bridal Collections' },
  { path: '/jewellery', name: 'Jewellery Collections' },
  { path: '/about', name: 'About Us' },
  { path: '/contact', name: 'Contact' },
  { path: '/terms', name: 'Terms of Service' },
  { path: '/faq', name: 'FAQ' },
  { path: '/how-it-works', name: 'How It Works' },
  { path: '/client-diary', name: 'Client Diary' },
  { path: '/wishlist', name: 'Wishlist' },
  { path: '/cart', name: 'Cart' },
  { path: '/login', name: 'Login / Register' },
]

test.describe('Responsive Page Crawler & Layout Verifications', () => {
  for (const pageItem of CRITICAL_PAGES) {
    test(`Verify ${pageItem.name} (${pageItem.path}) loads cleanly without layout overflow`, async ({ page }) => {
      const consoleErrors = []
      page.on('console', (msg) => {
        if (msg.type() === 'error') {
          consoleErrors.push(msg.text())
        }
      })

      // Navigate to page
      const response = await page.goto(pageItem.path, {
        waitUntil: 'domcontentloaded',
        timeout: 45000,
      })

      // Ensure valid HTTP response
      expect(response?.status(), `Page ${pageItem.path} returned HTTP ${response?.status()}`).toBeLessThan(400)

      // Ensure main root container rendered
      await page.waitForSelector('#root, main, body', { timeout: 15000 })

      // Check for horizontal overflow (common mobile responsiveness bug)
      const isOverflowing = await page.evaluate(() => {
        return document.documentElement.scrollWidth > window.innerWidth + 2
      })

      expect(
        isOverflowing,
        `Page ${pageItem.path} has horizontal layout overflow (width ${await page.evaluate(() => document.documentElement.scrollWidth)}px > window ${await page.evaluate(() => window.innerWidth)}px)`
      ).toBeFalsy()

      // Ensure no blocking uncaught JS runtime crashes
      const fatalErrors = consoleErrors.filter(
        (err) => err.includes('Uncaught') || err.includes('TypeError') || err.includes('ReferenceError')
      )
      expect(fatalErrors, `Fatal JS errors found on ${pageItem.path}: ${fatalErrors.join(', ')}`).toHaveLength(0)
    })
  }
})

