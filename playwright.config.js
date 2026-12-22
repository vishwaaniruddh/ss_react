import { defineConfig, devices } from '@playwright/test'

/**
 * Playwright configuration for Sri Shringarr Testing Suite
 * Supports: Small Mobile, Medium Mobile, Tablet, Large Desktop, and XL Desktop
 * Can run against production (https://srishringarr.com) or local dev server (http://localhost:5173)
 */
export default defineConfig({
  testDir: './tests',
  fullyParallel: false,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 1,
  workers: 1, // Sequential execution for predictable database & cart state
  reporter: [
    ['list'],
    ['html', { outputFolder: 'playwright-report', open: 'never' }],
    ['json', { outputFile: 'playwright-report/test-results.json' }],
  ],
  timeout: 60000,
  expect: {
    timeout: 10000,
  },
  use: {
    baseURL: process.env.TEST_BASE_URL || 'https://srishringarr.com',
    trace: 'on-first-retry',
    screenshot: 'only-on-failure',
    video: 'retain-on-failure',
    ignoreHTTPSErrors: true,
  },

  projects: [
    // 1. Small Mobile (e.g. iPhone SE / 375px)
    {
      name: 'Mobile-Small (375px)',
      use: {
        viewport: { width: 375, height: 667 },
        isMobile: true,
        hasTouch: true,
        userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 16_0 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148',
      },
    },

    // 2. Medium Mobile (e.g. iPhone 14/15 / 393px)
    {
      name: 'Mobile-Medium (393px)',
      use: {
        viewport: { width: 393, height: 852 },
        isMobile: true,
        hasTouch: true,
        userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148',
      },
    },

    // 3. Medium Tablet (e.g. iPad Mini / iPad 768px)
    {
      name: 'Tablet-Medium (768px)',
      use: {
        viewport: { width: 768, height: 1024 },
        hasTouch: true,
      },
    },

    // 4. Large Desktop (1280px Laptop)
    {
      name: 'Desktop-Large (1280px)',
      use: {
        viewport: { width: 1280, height: 800 },
      },
    },

    // 5. X-Large Desktop (1920px Full HD)
    {
      name: 'Desktop-XLarge (1920px)',
      use: {
        viewport: { width: 1920, height: 1080 },
      },
    },
  ],
})

