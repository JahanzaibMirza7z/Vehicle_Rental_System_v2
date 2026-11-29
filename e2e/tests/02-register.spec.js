import { test, expect } from '@playwright/test';

test.describe('Register Page', () => {
  const baseURL = `${process.env.BASE_URL || 'http://localhost:3000'}/#`;

  test('should register a new customer successfully', async ({ page }) => {
    // Use a unique email to avoid collisions
    const uniqueEmail = `testuser+${Date.now()}@example.com`;
    const password = 'strongpassword';

    await page.goto(`${baseURL}/register`);

    // Step 1 - account credentials
    await page.fill('input[name="email"]', uniqueEmail);
    await page.fill('input[name="password"]', password);
    await page.fill('input[name="confirmPassword"]', password);
    await page.click('button:has-text("Next")');

    // Step 2 - profile details
    await page.waitForSelector('input[name="name"]');
    await page.fill('input[name="name"]', 'Playwright Test');
    await page.fill('input[name="phone"]', `555${String(Date.now()).slice(-7)}`);
    await page.fill('input[name="licenseNumber"]', `PLW-${String(Date.now()).slice(-6)}`);

    // Submit registration
    await page.click('button:has-text("Create Account")');

    // After successful registration the app navigates to login with a success message
    await page.waitForURL(`${baseURL}/login`);

    const successBanner = page.locator('text=Registration successful! Please log in with your new account.');
    await expect(successBanner).toBeVisible({ timeout: 5000 });
  });

  test('should show validation error when passwords do not match', async ({ page }) => {
    await page.goto(`${baseURL}/register`);

    // Fill step 1 with mismatched passwords
    await page.fill('input[name="email"]', `mismatch+${Date.now()}@example.com`);
    await page.fill('input[name="password"]', 'password123');
    await page.fill('input[name="confirmPassword"]', 'different123');
    await page.click('button:has-text("Next")');

    // Expect validation error on step 1
    const errorBanner = page.locator('text=Passwords do not match');
    await expect(errorBanner).toBeVisible();
  });

  test('should show validation error for short password (<6 chars)', async ({ page }) => {
    await page.goto(`${baseURL}/register`);

    await page.fill('input[name="email"]', `shortpw+${Date.now()}@example.com`);
    await page.fill('input[name="password"]', '123');
    await page.fill('input[name="confirmPassword"]', '123');
    await page.click('button:has-text("Next")');

    const errorBanner = page.locator('text=Password must be at least 6 characters');
    await expect(errorBanner).toBeVisible();
  });
});
