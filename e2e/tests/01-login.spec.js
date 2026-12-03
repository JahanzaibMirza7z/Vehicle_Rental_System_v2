import { test, expect } from '@playwright/test';

test.describe('Login Page', () => {
  const baseURL = `${process.env.BASE_URL || 'http://localhost:3000'}/#`;
  const validEmailAdmin = 'admin1@example.com';
  const validPasswordAdmin = 'hashed_pw_3';
  const validEmailCust = "alice@example.com";
  const validPasswordCust = "hashed_pw_1";
  const invalidPassword = 'wrongpass';

  test('should show error for invalid credentials', async ({ page }) => {
    await page.goto(`${baseURL}/login`);
    await page.fill('input[name="email"]', validEmailAdmin);
    await page.fill('input[name="password"]', invalidPassword);
    await page.click('button[type="submit"]');

    const error = await page.locator('text=Invalid email or password');
    await expect(error).toBeVisible();
  });

  test('should successfully log in Admin and redirect to dashboard', async ({ page }) => {
    await page.goto(`${baseURL}/login`);
    await page.fill('input[name="email"]', validEmailAdmin);
    await page.fill('input[name="password"]', validPasswordAdmin);
    await page.click('button[type="submit"]');

    await page.waitForURL(`${baseURL}/admin/dashboard`);

    expect(page.url()).toContain('/admin/dashboard');

    const userRole = await page.evaluate(() => localStorage.getItem('userRole'));
    expect(userRole).toBe('Admin');
  });

  test('should successfully log in Customer and redirect to home', async ({ page }) => {
    await page.goto(`${baseURL}/login`);
    await page.fill('input[name="email"]', validEmailCust);
    await page.fill('input[name="password"]', validPasswordCust);
    await page.click('button[type="submit"]');

    await page.waitForURL(`${baseURL}/`);

    expect(page.url()).toBe(`${baseURL}/`);

    const userRole = await page.evaluate(() => localStorage.getItem('userRole'));
    expect(userRole).toBe('Customer');
  });

  test('should clear localStorage and redirect to login on logout', async ({ page }) => {
    // Ensure some auth data exists
    await page.goto(`${baseURL}/`);
    await page.evaluate(() => {
      localStorage.setItem('userId', '10');
      localStorage.setItem('customerId', '20');
      localStorage.setItem('userEmail', 'temp@example.com');
      localStorage.setItem('userName', 'Temp User');
      localStorage.setItem('userRole', 'Customer');
      localStorage.setItem('isAuthenticated', 'true');
    });

    // Navigate to logout route which clears storage and redirects
    await page.goto(`${baseURL}/logout`);

    await page.waitForURL(`${baseURL}/login`);

    const keys = await page.evaluate(() => ({
      userId: localStorage.getItem('userId'),
      customerId: localStorage.getItem('customerId'),
      userEmail: localStorage.getItem('userEmail'),
      userName: localStorage.getItem('userName'),
      userRole: localStorage.getItem('userRole'),
      isAuthenticated: localStorage.getItem('isAuthenticated')
    }));

    expect(keys.userId).toBeNull();
    expect(keys.customerId).toBeNull();
    expect(keys.userEmail).toBeNull();
    expect(keys.userName).toBeNull();
    expect(keys.userRole).toBeNull();
    expect(keys.isAuthenticated).toBeNull();
  });
});
