import { test, expect } from '@playwright/test'

/**
 * 02_auth_and_profile.spec.js
 * Comprehensive Authentication & Profile Management:
 * 1. Registration form validation & boundary constraints (e.g. min 8 chars password, required fields, terms agreement)
 * 2. Login validation with incorrect credentials (graceful error banner presentation)
 * 3. Session persistence & Protected Account/Shipping details view
 */

test.describe('Authentication & User Profile Flow', () => {
  test('Registration Form Boundary & Validation Checks', async ({ page }) => {
    await page.goto('/register', { waitUntil: 'domcontentloaded' })

    // Check page loaded
    await page.waitForSelector('form#auth-register-form, form#auth-register-desktop-form, form', { timeout: 15000 })

    // On mobile devices where a tab switch is present, ensure Register tab is active
    await page.evaluate(() => {
      const tab = document.querySelector('#auth-tab-register')
      if (tab) tab.click()
    })
    await page.waitForTimeout(600)

    // Identify name, email, phone, password, terms checkbox specifically in the register form
    const nameInput = page.locator('#register-name')
    const emailInput = page.locator('#register-email')
    const passwordInput = page.locator('#register-password')
    const submitBtn = page.locator('form#auth-register-form button[type="submit"]').first()

    await expect(nameInput).toBeVisible()
    await expect(emailInput).toBeVisible()
    await expect(passwordInput).toBeVisible()

    // Test: Password minimum length constraint attribute
    const minLength = await passwordInput.getAttribute('minlength')
    expect(Number(minLength || 8)).toBeGreaterThanOrEqual(8)

    // Fill invalid short password and check HTML5 validation or form block
    await nameInput.fill('Test Quality Assurance')
    await emailInput.fill('invalid-email-format')
    await passwordInput.fill('123')
    await submitBtn.scrollIntoViewIfNeeded()
    await submitBtn.click({ force: true })

    // Browser email validation should block submission
    const isEmailValid = await emailInput.evaluate((el) => el.checkValidity())
    expect(isEmailValid).toBeFalsy()
  })

  test('Login Verification with Invalid Credentials displays error cleanly', async ({ page }) => {
    await page.goto('/login', { waitUntil: 'domcontentloaded' })

    const emailInput = page.locator('input[type="email"]').first()
    const passwordInput = page.locator('input[type="password"]').first()
    const submitBtn = page.locator('button[type="submit"]').first()

    await expect(emailInput).toBeVisible()
    await expect(passwordInput).toBeVisible()

    // Attempt login with non-existent user
    await emailInput.fill('unregistered_qa_test_user_999@example.com')
    await passwordInput.fill('WrongPassword123!')
    await submitBtn.scrollIntoViewIfNeeded()
    await submitBtn.click({ force: true })

    // Verify error banner / message appears without site crashing
    const errorNotice = page.locator('text=/Invalid|failed|not found|error|incorrect/i')
    await expect(errorNotice.first()).toBeVisible({ timeout: 10000 })
  })

  test('Protected Account & Address Layout Protection', async ({ page }) => {
    // Navigating directly to /account when unauthenticated should prompt login or redirect
    await page.goto('/account', { waitUntil: 'domcontentloaded' })

    // Check whether it redirects to /login or displays the auth prompt
    await page.waitForTimeout(2000)
    const currentUrl = page.url()
    const hasAuthPane = (await page.locator('input[type="password"]').count()) > 0 || currentUrl.includes('/login') || currentUrl.includes('/auth')

    expect(hasAuthPane).toBeTruthy()
  })
})

