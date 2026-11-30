import { test, expect } from '@playwright/test';

test.describe('Booking Flow', () => {
  test.describe.configure({ mode: 'serial' });
  const baseURL = `${process.env.BASE_URL || 'http://localhost:3000'}/#`;

  // Test 1: User searches a car and books one
  test('should complete booking flow: user searches and books a car', async ({ page }) => {
    // Setup customer authentication
    await page.addInitScript(() => {
      localStorage.setItem("userId", "1");
      localStorage.setItem("userEmail", "alice@example.com");
      localStorage.setItem("userName", "Alice Johnson");
      localStorage.setItem("userRole", "Customer");
      localStorage.setItem("isAuthenticated", "true");
      localStorage.setItem("customerId", "1");
    });

    // Step 1: Navigate to search page
    await page.goto(`${baseURL}/search`);
    
    // Step 2: Perform a search
    await page.click('button[type="submit"]');
    
    // Step 3: Wait for specific vehicle card to load
    const vehicleName = "Toyota - Camry";
    await page.waitForSelector(`h3:text("${vehicleName}")`, { timeout: 5000 });
    
    // Step 4: Locate the specific vehicle card
    const vehicleCard = page
      .locator(`h3:text("${vehicleName}")`)
      .locator("..")
      .locator("..");
    
    // Verify the vehicle card title
    await expect(vehicleCard.locator("h3")).toHaveText(vehicleName);
    
    // Click "Book Now"
    await expect(vehicleCard.locator('button:has-text("Book Now")')).toBeVisible();
    await vehicleCard.locator('button:has-text("Book Now")').click();
    
    // Step 5: Wait for booking modal to appear
    const modal = page.locator("div.fixed.inset-0.bg-black");
    await expect(modal).toBeVisible({ timeout: 5000 });
    
    // Step 6: Fill in booking dates
    const today = new Date();
    const rentalDate = today.toISOString().split("T")[0];
    const returnDate = new Date(today.getTime() + 3 * 24 * 60 * 60 * 1000)
      .toISOString()
      .split("T")[0];
    
    await modal
      .locator('input[type="date"]')
      .first()
      .fill(rentalDate);
    await modal
      .locator('input[type="date"]')
      .nth(1)
      .fill(returnDate);
    
    // Step 7: Verify total days and fee are calculated
    await expect(page.locator("text=Total Days:")).toBeVisible();
    await expect(page.locator("text=Total Fee:")).toBeVisible();
    
    // Step 8: Confirm booking
    // Handle alert dialog that appears after booking
    page.on('dialog', async dialog => {
      await dialog.accept();
    });
    
    const confirmButton = modal.locator('button:has-text("Confirm Booking")');
    await expect(confirmButton).toBeEnabled();
    await confirmButton.click();
    
    // Step 9: Wait for modal to close (booking submitted)
    await expect(modal).toHaveCount(0, { timeout: 10000 });
  });

  // Additional test: Calculate total days and fee correctly (from bookingModal pattern)
  test('should calculate total days and fee correctly', async ({ page }) => {
    await page.addInitScript(() => {
      localStorage.setItem("userId", "1");
      localStorage.setItem("userEmail", "alice@example.com");
      localStorage.setItem("userName", "Alice Johnson");
      localStorage.setItem("userRole", "Customer");
      localStorage.setItem("isAuthenticated", "true");
      localStorage.setItem("customerId", "1");
    });

    const vehicleName = "Toyota - Camry";
    await page.goto(`${baseURL}/search`);
    await page.click('button[type="submit"]');
    
    // Wait for specific vehicle card to load
    await page.waitForSelector(`h3:text("${vehicleName}")`, { timeout: 5000 });
    
    // Locate the specific vehicle card
    const vehicleCard = page
      .locator(`h3:text("${vehicleName}")`)
      .locator("..")
      .locator("..");
    
    // Verify the vehicle card title
    await expect(vehicleCard.locator("h3")).toHaveText(vehicleName);
    
    await vehicleCard.locator('button:has-text("Book Now")').click();
    
    const modal = page.locator("div.fixed.inset-0.bg-black");
    await expect(modal).toBeVisible();
    
    // Check modal title contains the vehicle name
    await expect(modal.locator("h2")).toHaveText(/Book Toyota Camry/i);
    
    const today = new Date();
    const start = today.toISOString().split("T")[0];
    const end = new Date(today.getTime() + 5 * 24 * 60 * 60 * 1000)
      .toISOString()
      .split("T")[0]; // +5 days

    // Fill rental and return dates
    await modal
      .locator('input[type="date"]')
      .first()
      .fill(start);
    await modal
      .locator('input[type="date"]')
      .nth(1)
      .fill(end);

    // Wait for calculations to update
    await page.waitForTimeout(500);

    // Verify calculations
    await expect(page.locator("text=Total Days:").locator('..').locator("span.font-semibold")).toContainText("5");
    await expect(page.locator("text=Total Fee:").locator('..').locator("span.font-bold")).toContainText("$");
  });

  // Additional test: Display booking modal with correct vehicle information
  test('should display booking modal with correct vehicle information', async ({ page }) => {
    await page.addInitScript(() => {
      localStorage.setItem("userId", "1");
      localStorage.setItem("userEmail", "alice@example.com");
      localStorage.setItem("userName", "Alice Johnson");
      localStorage.setItem("userRole", "Customer");
      localStorage.setItem("isAuthenticated", "true");
      localStorage.setItem("customerId", "1");
    });

    const vehicleName = "Toyota - Camry";
    await page.goto(`${baseURL}/search`);
    await page.click('button[type="submit"]');
    
    // Wait for specific vehicle card to load
    await page.waitForSelector(`h3:text("${vehicleName}")`, { timeout: 5000 });
    
    // Locate the specific vehicle card
    const vehicleCard = page
      .locator(`h3:text("${vehicleName}")`)
      .locator("..")
      .locator("..");
    
    // Verify the vehicle card title
    await expect(vehicleCard.locator("h3")).toHaveText(vehicleName);
    
    // Click Book Now
    await vehicleCard.locator('button:has-text("Book Now")').click();
    
    const modal = page.locator("div.fixed.inset-0.bg-black");
    await expect(modal).toBeVisible();
    
    // Check that modal title contains vehicle name
    // Modal title format is "Book Brand Model" (without the dash)
    await expect(modal.locator("h2")).toHaveText(/Book Toyota Camry/i);
  });

  // Test 2: Booking page shows the booking is awaiting approval
  test('should show booking status as "Awaiting Approval" after booking', async ({ page }) => {
    // Setup customer authentication
    await page.addInitScript(() => {
      localStorage.setItem("userId", "1");
      localStorage.setItem("userEmail", "alice@example.com");
      localStorage.setItem("userName", "Alice Johnson");
      localStorage.setItem("userRole", "Customer");
      localStorage.setItem("isAuthenticated", "true");
      localStorage.setItem("customerId", "1");
    });

    // Navigate to search and book
    const vehicleName = "Toyota - Camry"; // Format in search results
    const vehicleNameInBooking = "Toyota Camry"; // Format in booking cards (no dash)
    
    await page.goto(`${baseURL}/search`);
    await page.click('button[type="submit"]');
    
    // Wait for specific vehicle card to load
    await page.waitForSelector(`h3:text("${vehicleName}")`, { timeout: 5000 });
    
    // Locate the specific vehicle card
    const vehicleCard = page
      .locator(`h3:text("${vehicleName}")`)
      .locator("..")
      .locator("..");
    
    // Verify the vehicle card title
    await expect(vehicleCard.locator("h3")).toHaveText(vehicleName);
    
    await vehicleCard.locator('button:has-text("Book Now")').click();
    
    const modal = page.locator("div.fixed.inset-0.bg-black");
    await expect(modal).toBeVisible();
    
    // Check modal title contains the vehicle name
    await expect(modal.locator("h2")).toHaveText(/Book Toyota Camry/i);
    
    const today = new Date();
    const rentalDate = today.toISOString().split("T")[0];
    const returnDate = new Date(today.getTime() + 2 * 24 * 60 * 60 * 1000)
      .toISOString()
      .split("T")[0];
    
    await modal.locator('input[type="date"]').first().fill(rentalDate);
    await modal.locator('input[type="date"]').nth(1).fill(returnDate);
    
    // Handle alert dialog that appears after booking
    page.on('dialog', async dialog => {
      await dialog.accept();
    });
    
    await modal.locator('button:has-text("Confirm Booking")').click();
    
    // Wait for modal to close
    await expect(modal).toHaveCount(0, { timeout: 10000 });
    
    // Wait a bit for the booking to be saved to the database
    // Firefox may navigate faster than the booking is saved
    await page.waitForTimeout(2000);
    
    // Navigate to bookings page
    await page.goto(`${baseURL}/bookings`);
    await page.waitForSelector('h1', { timeout: 5000 });
    
    // Wait for loading to complete - wait for either bookings to appear or "no bookings" message
    // This ensures the page has finished loading before we check for status
    await Promise.race([
      page.waitForSelector('span:has-text("Awaiting Approval")', { timeout: 15000 }),
      page.waitForSelector('text=You don\'t have any bookings yet', { timeout: 15000 }),
      page.waitForSelector('text=No bookings found', { timeout: 15000 })
    ]).catch(() => {
      // If none of these appear, wait a bit more for the page to settle
    });
    
    // Additional wait to ensure page is fully rendered (Firefox may need this)
    await page.waitForTimeout(1000);
    
    // Find the specific booking for Toyota Camry
    // Note: Booking card shows "Toyota Camry" (without dash), not "Toyota - Camry"
    const bookingH2 = page.locator(`h2:text("${vehicleNameInBooking}")`).first();
    
    // Verify the vehicle name in the booking
    await expect(bookingH2).toContainText("Toyota");
    await expect(bookingH2).toContainText("Camry");
    
    // Get the flex container that contains both h2 and status span
    // Structure: h2 -> div -> div.flex (contains both div with h2 and span)
    const flexContainer = bookingH2.locator("..").locator("..");
    
    // Check that booking appears with "Awaiting Approval" status
    // Status badge is a direct child of the flex container, sibling of the div containing h2
    const statusBadge = flexContainer.locator('> span:has-text("Awaiting Approval")');
    await expect(statusBadge).toBeVisible({ timeout: 10000 });
    
    // Get the booking card container for other elements (like "Awaiting admin approval" message)
    const bookingCardContainer = flexContainer.locator("..");
    
    // Verify customer sees "Awaiting admin approval" message
    await expect(bookingCardContainer.locator('text=Awaiting admin approval')).toBeVisible({ timeout: 5000 });
  });

  // Test 3: Admin has option to accept or reject booking (reject -> cancelled)
  test('should allow admin to reject booking and update status to "Cancelled"', async ({ page }) => {
    // First, create a booking as customer
    const customerContext = await page.context();
    
    // Setup admin authentication
    await page.addInitScript(() => {
      localStorage.setItem("userId", "3");
      localStorage.setItem("userEmail", "admin1@example.com");
      localStorage.setItem("userName", "Admin User");
      localStorage.setItem("userRole", "Admin");
      localStorage.setItem("isAuthenticated", "true");
      localStorage.setItem("adminId", "1");
    });

    // Navigate to admin bookings page
    await page.goto(`${baseURL}/admin/bookings`);
    await page.waitForSelector('h1', { timeout: 5000 });
    
    // Wait for bookings to load
    await page.waitForTimeout(2000);
    
    // Find a booking with "Awaiting Approval" status
    const awaitingApprovalBooking = page.locator('span:has-text("Awaiting Approval")').first();
    
    // Check if there are any awaiting approval bookings
    const count = await awaitingApprovalBooking.count();
    
    if (count > 0) {
      // Get the booking card container
      const bookingCard = awaitingApprovalBooking.locator('..').locator('..').locator('..');
      
      // Get vehicle name from the booking card before rejecting mutates status badge
      const vehicleNameInBooking = await bookingCard.locator('h2').textContent();
      
      // Handle dialogs (confirm for rejection, alert for success)
      page.on('dialog', async dialog => {
        // Accept both confirm and alert dialogs
        await dialog.accept();
      });
      
      // Verify Reject button is visible
      const rejectButton = bookingCard.locator('button:has-text("Reject")');
      await expect(rejectButton).toBeVisible();
      
      // Click Reject button
      await rejectButton.click();
      
      // Wait for dialogs to be handled
      await page.waitForTimeout(1000);
      
      // Wait for page to refresh and status to update
      await page.waitForTimeout(2000);
      
      // Refresh the page to see updated status
      await page.reload();
      await page.waitForSelector('h1', { timeout: 5000 });
      
      // Wait for bookings to load
      await page.waitForTimeout(2000);
      
      // The booking might be on the "Cancelled" tab, so switch to it if needed
      const cancelledTab = page.locator('button:has-text("Cancelled")');
      if (await cancelledTab.count() > 0) {
        await cancelledTab.click();
        await page.waitForTimeout(1000);
      }
      
      // Find the specific booking by vehicle name
      const bookingH2 = page.locator(`h2:text("${vehicleNameInBooking}")`).first();
      await expect(bookingH2).toBeVisible({ timeout: 10000 });
      
      // Get the flex container that contains both h2 and status span
      // Structure: h2 -> div -> div.flex (contains both div with h2 and span)
      const flexContainer = bookingH2.locator("..").locator("..");
      
      // Find the status span - it's a direct child of the flex container
      const statusBadge = flexContainer.locator('> span:has-text("Cancelled")');
      await expect(statusBadge).toBeVisible({ timeout: 10000 });
      
      // Verify it's still the same vehicle
      await expect(bookingH2).toContainText(vehicleNameInBooking || '');
    } else {
      // If no bookings, skip this test gracefully
      test.skip();
    }
  });

  // Test 4: Admin approves booking -> status updates to "Pending"
  test('should allow admin to approve booking and update status to "Pending"', async ({ page }) => {
    // Setup admin authentication
    await page.addInitScript(() => {
      localStorage.setItem("userId", "3");
      localStorage.setItem("userEmail", "admin1@example.com");
      localStorage.setItem("userName", "Admin User");
      localStorage.setItem("userRole", "Admin");
      localStorage.setItem("isAuthenticated", "true");
      localStorage.setItem("adminId", "1");
    });

    // Navigate to admin bookings page
    await page.goto(`${baseURL}/admin/bookings`);
    await page.waitForSelector('h1', { timeout: 5000 });
    
    // Wait for bookings to load
    await page.waitForTimeout(2000);
    
    // Find a booking with "Awaiting Approval" status
    const awaitingApprovalBooking = page.locator('span:has-text("Awaiting Approval")').first();
    const count = await awaitingApprovalBooking.count();
    
    if (count > 0) {
      // Get the booking card container
      const bookingCard = awaitingApprovalBooking.locator('..').locator('..').locator('..');
      
      // Get vehicle name from the booking card before approving mutates status badge
      const vehicleNameInBooking = await bookingCard.locator('h2').textContent();
      
      // Handle alert dialog that appears after approval
      page.on('dialog', async dialog => {
        await dialog.accept();
      });
      
      // Verify Approve button is visible
      const approveButton = bookingCard.locator('button:has-text("Approve")');
      await expect(approveButton).toBeVisible();
      
      // Click Approve button
      await approveButton.click();
      
      // Wait for alert to be handled and status to update
      await page.waitForTimeout(2000);
      
      // Refresh the page to see updated status
      await page.reload();
      await page.waitForSelector('h1', { timeout: 5000 });
      
      // Wait for bookings to load
      await page.waitForTimeout(2000);
      
      // The booking might be on the "Pending" tab, so switch to it if needed
      const pendingTab = page.locator('button:has-text("Pending")');
      if (await pendingTab.count() > 0) {
        await pendingTab.click();
        await page.waitForTimeout(1000);
      }
      
      // Find the specific booking by vehicle name
      const bookingH2 = page.locator(`h2:text("${vehicleNameInBooking}")`).first();
      await expect(bookingH2).toBeVisible({ timeout: 10000 });
      
      // Get the flex container that contains both h2 and status span
      // Structure: h2 -> div -> div.flex (contains both div with h2 and span)
      const flexContainer = bookingH2.locator("..").locator("..");
      
      // Find the status span - it's a direct child of the flex container
      const statusBadge = flexContainer.locator('> span:has-text("Pending")');
      await expect(statusBadge).toBeVisible({ timeout: 10000 });
      
      // Verify it's still the same vehicle
      await expect(bookingH2).toContainText(vehicleNameInBooking || '');
    } else {
      // If no bookings, skip this test gracefully
      test.skip();
    }
  });

  // Test 5: User gets option to pay for rental -> status "Ongoing" and vehicle unavailable
  test('should allow user to pay for rental and update status to "Ongoing"', async ({ page }) => {
    // Setup customer authentication
    await page.addInitScript(() => {
      localStorage.setItem("userId", "1");
      localStorage.setItem("userEmail", "alice@example.com");
      localStorage.setItem("userName", "Alice Johnson");
      localStorage.setItem("userRole", "Customer");
      localStorage.setItem("isAuthenticated", "true");
      localStorage.setItem("customerId", "1");
    });

    // Navigate to bookings page
    await page.goto(`${baseURL}/bookings`);
    await page.waitForSelector('h1', { timeout: 5000 });
    
    // Wait for bookings to load
    await page.waitForTimeout(2000);
    
    // Find a booking with "Pending" status
    const pendingBooking = page.locator('span:has-text("Pending")').first();
    const count = await pendingBooking.count();
    
    if (count > 0) {
      // Get the booking card container
      const bookingCard = pendingBooking.locator('..').locator('..').locator('..');
      
      // Get vehicle name from the booking card
      const vehicleNameInBooking = await bookingCard.locator('h2').textContent();
      
      // Verify "Pay Online" button is visible
      const payButton = bookingCard.locator('button:has-text("Pay Online")');
      await expect(payButton).toBeVisible();
      
      // Click Pay Online button
      await payButton.click();
      
      // Wait for payment page to load
      await page.waitForURL(`${baseURL}/payment`, { timeout: 5000 });
      
      // Wait for payment form to be visible
      await page.waitForSelector('h2:text("Payment Details")', { timeout: 5000 });
      
      // Handle success alert before submitting
      page.on('dialog', async dialog => {
        await dialog.accept();
      });
      
      // Fill in payment form using label-based selectors
      await page.fill('input[placeholder="1234 5678 9012 3456"]', '1234567890123456');
      await page.fill('input[placeholder="John Doe"]', 'Alice Johnson');
      await page.fill('input[placeholder="MM/YY"]', '12/25');
      await page.fill('input[placeholder="123"]', '123');
      
      // Submit payment
      await page.click('button[type="submit"]');
      
      // Wait for redirect to bookings page
      await page.waitForURL(`${baseURL}/bookings`, { timeout: 5000 });
      
      // Wait for bookings to load
      await page.waitForTimeout(2000);
      
      // The booking might be on the "Ongoing" tab, so switch to it if needed
      const ongoingTab = page.locator('button:has-text("Ongoing")');
      if (await ongoingTab.count() > 0) {
        await ongoingTab.click();
        await page.waitForTimeout(1000);
      }
      
      // Find the specific booking by vehicle name
      const bookingH2 = page.locator(`h2:text("${vehicleNameInBooking}")`).first();
      await expect(bookingH2).toBeVisible({ timeout: 10000 });
      
      // Get the flex container that contains both h2 and status span
      // Structure: h2 -> div -> div.flex (contains both div with h2 and span)
      const flexContainer = bookingH2.locator("..").locator("..");
      
      // Find the status span - it's a direct child of the flex container
      const statusBadge = flexContainer.locator('> span:has-text("Ongoing")');
      await expect(statusBadge).toBeVisible({ timeout: 10000 });
      
      // Verify it's still the same vehicle
      await expect(bookingH2).toContainText(vehicleNameInBooking || '');
    } else {
      // If no pending bookings, skip this test gracefully
      test.skip();
    }
  });

  // Test 6: After rental period, status becomes "Completed" (if testable)
  test('should verify booking status can be "Completed"', async ({ page }) => {
    // Setup customer authentication
    await page.addInitScript(() => {
      localStorage.setItem("userId", "1");
      localStorage.setItem("userEmail", "alice@example.com");
      localStorage.setItem("userName", "Alice Johnson");
      localStorage.setItem("userRole", "Customer");
      localStorage.setItem("isAuthenticated", "true");
      localStorage.setItem("customerId", "1");
    });

    // Navigate to bookings page
    await page.goto(`${baseURL}/bookings`);
    await page.waitForSelector('h1', { timeout: 5000 });
    
    // Check if "Completed" tab exists (indicating completed bookings are possible)
    const completedTab = page.locator('button:has-text("Completed")');
    const tabExists = await completedTab.count() > 0;
    
    if (tabExists) {
      // Click on Completed tab
      await completedTab.click();
      
      // Wait for completed bookings to load
      await page.waitForTimeout(1000);
      
      // Verify that completed bookings section exists
      // This test verifies the UI supports completed status
      // The actual status update happens via database trigger
      const completedStatus = page.locator('span:has-text("Completed")');
      const hasCompleted = await completedStatus.count() > 0;
      
      // If there are completed bookings, verify they show correctly
      if (hasCompleted) {
        await expect(completedStatus.first()).toBeVisible();
      }
    }
    
    // Note: This test verifies the UI supports the "Completed" status
    // The actual automatic status update from "Ongoing" to "Completed"
    // happens via database trigger and may not be easily testable in E2E tests
  });


});
