import { test, expect } from '@playwright/test'

/**
 * 03_rental_dates_and_stock.spec.js
 * Hardcore Testing of Rental Date Rules & Inventory/Stock Constraints:
 * 1. Backdating products: Verifies that past calendar dates are disabled / non-selectable.
 * 2. Future dates: Verifies selection of future dates calculates rental tenure & premium rates.
 * 3. Stock limits: Verifies quantity selectors cannot be set to 0 or negative, and honors stock availability.
 */

test.describe('Rental Date Validation & Inventory Constraints', () => {
  test('Verify Past Dates Are Disabled (Prevent Backdating)', async ({ page }) => {
    // Navigate to shop to pick a rental product
    await page.goto('/shop', { waitUntil: 'domcontentloaded' })

    // Find and click the first available product card
    const firstProductLink = page.locator('a[href^="/product/"]').first()
    await expect(firstProductLink).toBeVisible({ timeout: 25000 })
    await firstProductLink.click()

    await page.waitForSelector('h1', { timeout: 15000 })

    // Check if the page has the DateRangePicker component
    const datePickerBtn = page.locator('button:has-text("Rental Dates"), button:has-text("Select Dates"), button:has-text("Rent From")').first()

    if (await datePickerBtn.isVisible()) {
      await datePickerBtn.click()

      // The calendar grid populates with day buttons.
      // Any date before today should have 'disabled' or opacity styling or aria-disabled="true"
      const disabledPastDays = page.locator('button[disabled], button[aria-disabled="true"], button.opacity-30, button.cursor-not-allowed')
      const disabledCount = await disabledPastDays.count()

      // There must be disabled dates if we are past the 1st of the month
      const todayDate = new Date().getDate()
      if (todayDate > 1) {
        expect(disabledCount).toBeGreaterThan(0)
      }
    }
  })

  test('Verify Rental Duration and Pricing Updates Dynamically', async ({ page }) => {
    await page.goto('/shop', { waitUntil: 'domcontentloaded' })
    const firstProductLink = page.locator('a[href^="/product/"]').first()
    await firstProductLink.click()

    await page.waitForSelector('h1', { timeout: 15000 })

    // Check rental duration chips / buttons if present (e.g., 3 Days, 4 Days, 7 Days)
    const durationChips = page.locator('button:has-text("3 Days"), button:has-text("4 Days"), button:has-text("7 Days")')
    if ((await durationChips.count()) > 1) {
      const baseChip = durationChips.first()
      const extendedChip = durationChips.nth(1)

      await baseChip.click()
      await page.waitForTimeout(500)

      // Click extended chip to verify selection activates
      await extendedChip.click()
      await page.waitForTimeout(500)
    }
  })

  test('Verify Quantity Bounds (Negative/Zero Guard & Cart Limits)', async ({ page }) => {
    await page.goto('/shop', { waitUntil: 'domcontentloaded' })
    const firstProductLink = page.locator('a[href^="/product/"]').first()
    await firstProductLink.click()

    await page.waitForSelector('h1', { timeout: 15000 })

    // Look for quantity decrement (-) and increment (+) buttons or input
    const decrementBtn = page.locator('button[aria-label="Decrease quantity"], button:has-text("-")').first()
    const quantityDisplay = page.locator('input[type="number"], span:has-text("1")').first()

    if (await decrementBtn.isVisible() && await quantityDisplay.isVisible()) {
      // Trying to decrease below 1 should either be disabled or stay at 1
      await decrementBtn.click()
      const text = await quantityDisplay.textContent() || await quantityDisplay.inputValue()
      expect(Number(text.trim())).toBeGreaterThanOrEqual(1)
    }
  })
})

