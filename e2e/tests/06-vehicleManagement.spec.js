import { test, expect } from "@playwright/test";
import { randomInt } from "crypto";

test.describe("Vehicle Management", () => {
  const baseURL = `${process.env.BASE_URL || 'http://localhost:3000'}/#`;
  const imgAdd = "data:image/jpeg;base64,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";

  test.beforeEach(async ({ page }) => {
    await page.addInitScript(() => {
      localStorage.setItem("userId", "3");
      localStorage.setItem("userEmail", "admin1@example.com");
      localStorage.setItem("userName", "Alice Admin");
      localStorage.setItem("userRole", "Admin");
      localStorage.setItem("isAuthenticated", "true");
      localStorage.setItem("adminId", "1");
    });

    await page.goto(`${baseURL}/admin/vehicles`);
  });

  test("should succesfully add new vehicle", async ({ page }) => {
    await page.click('a:has-text("Add new Vehicle")');
    await page.waitForSelector('h2:text("Add New Vehicle")');
    
    // Brand
    await page.selectOption('select[name="brand"]', { value: "BMW" });
    // Model
    await page.fill('input[name="model"]', "iX");
    // Type
    await page.selectOption('select[name="type"]', { value: "SUV" });
    // Color
    await page.selectOption('select[name="color"]', { value: "Gray" });
    // Transmission
    await page.selectOption('select[name="transmission"]', { value: "Automatic" });
    // Year
    await page.fill('input[name="year"]', "2025");
    // Price per Day
    await page.fill('input[name="price_per_day"]', "125");
    // Vehicle Number Plate
    const plate = "ABC-123"+randomInt(100);
    await page.fill('input[name="vehicle_no_plate"]', plate);
    // Image Path
    await page.fill('input[name="image_path"]', imgAdd);
    
    await page.click('button:has-text("Add Vehicle")');
    await page.waitForURL(`${baseURL}/admin/vehicles`);

    expect(page.url()).toContain('/admin/vehicles');
    await expect(page.locator(`p:has-text('${plate}')`)).toContainText(plate);
  });

  test("should succesfully update vehicle", async ({ page }) => {
    await page.locator('h3:has-text("Ford Ranger")').locator("..").locator('a:has-text("Edit")').click();

    await page.waitForSelector('h2:text("Update Vehicle")');
    
    const currPrice = await page.getAttribute('input[name="price_per_day"]', "value");
    await page.fill('input[name="price_per_day"]', `${parseInt(currPrice)+10}`);

    const plate = await page.getAttribute('input[name="vehicle_no_plate"]', "value");

    
    await page.click('button:has-text("Update Vehicle")');
    await page.waitForURL(`${baseURL}/admin/vehicles`);

    expect(page.url()).toContain('/admin/vehicles');
    await expect(page.locator(`p:has-text('${plate}')`).locator("..").locator(`p:has-text('Price per day')`)).toContainText(`${parseInt(currPrice)+10}`);


  });

  test("should successfully delete vehicle without active bookings or maintenance", async ({ page }) => {
    // First, add a vehicle that we can safely delete
    await page.click('a:has-text("Add new Vehicle")');
    await page.waitForSelector('h2:text("Add New Vehicle")');
    
    // Brand
    await page.selectOption('select[name="brand"]', { value: "BMW" });
    // Model
    await page.fill('input[name="model"]', "TestDelete");
    // Type
    await page.selectOption('select[name="type"]', { value: "Sedan" });
    // Color
    await page.selectOption('select[name="color"]', { value: "Black" });
    // Transmission
    await page.selectOption('select[name="transmission"]', { value: "Automatic" });
    // Year
    await page.fill('input[name="year"]', "2024");
    // Price per Day
    await page.fill('input[name="price_per_day"]', "100");
    // Vehicle Number Plate
    const plate = "DELETE-TEST-"+randomInt(10000);
    await page.fill('input[name="vehicle_no_plate"]', plate);
    // Image Path
    await page.fill('input[name="image_path"]', imgAdd);
    
    await page.click('button:has-text("Add Vehicle")');
    await page.waitForURL(`${baseURL}/admin/vehicles`);
    
    // Verify vehicle was added
    await expect(page.locator(`p:has-text('${plate}')`)).toContainText(plate);
    
    // Find the vehicle card and click Edit
    const vehicleCard = page.locator(`h3:has-text("BMW TestDelete")`).locator("..").locator("..");
    await vehicleCard.locator('a:has-text("Edit")').click();
    
    await page.waitForSelector('h2:text("Update Vehicle")');
    
    // Handle confirmation dialog
    page.on('dialog', async dialog => {
      await dialog.accept();
    });
    
    // Click Delete Vehicle button
    await page.click('button:has-text("Delete Vehicle")');
    
    // Wait for redirect back to vehicles page
    await page.waitForURL(`${baseURL}/admin/vehicles`, { timeout: 5000 });
    
    // Verify vehicle is no longer in the list
    await expect(page.locator(`p:has-text('${plate}')`)).toHaveCount(0);
  });

  test("should prevent deletion of vehicle with active booking", async ({ page }) => {
    // Navigate to vehicles page and find a vehicle
    await page.waitForSelector('h3', { timeout: 5000 });
    
    // Get the first vehicle card
    const firstVehicle = page.locator('h3').first();
    
    // Navigate to edit page
    const vehicleCard = firstVehicle.locator("..").locator("..");
    await vehicleCard.locator('a:has-text("Edit")').click();
    
    await page.waitForSelector('h2:text("Update Vehicle")');
    
    // Get the vehicle ID from the URL
    const currentURL = page.url();
    const vehicleIdMatch = currentURL.match(/\/edit-vehicle\/(\d+)/);
    const vehicleId = vehicleIdMatch ? vehicleIdMatch[1] : '1';
    
    // Intercept DELETE request and simulate backend error response
    await page.route(`**/vehicles/${vehicleId}`, async route => {
      if (route.request().method() === 'DELETE') {
        // Simulate backend response: Cannot delete vehicle with active rentals
        await route.fulfill({
          status: 400,
          contentType: 'application/json',
          body: JSON.stringify({
            error: 'Cannot delete vehicle with active rentals',
            activeRentals: [
              {
                rental_id: 1,
                status: 'Ongoing',
                rental_date: '2024-01-01',
                return_date: '2024-01-10'
              }
            ]
          })
        });
      } else {
        // Let other requests pass through
        await route.continue();
      }
    });
    
    // Set up dialog handler to accept confirmation
    page.on('dialog', async dialog => {
      await dialog.accept();
    });
    
    // Try to delete - this should fail with error message
    await page.click('button:has-text("Delete Vehicle")');
    
    // Wait for error message to appear
    await page.waitForTimeout(1000);
    
    // Verify we're still on the edit page (deletion was prevented)
    expect(page.url()).toContain('/edit-vehicle');
    
    // Verify error message is displayed
    const errorElement = page.locator('div.bg-red-100.border-red-400.text-red-700');
    await expect(errorElement).toBeVisible({ timeout: 5000 });
    
    // Verify error message contains the expected text
    const errorText = await errorElement.textContent();
    expect(errorText.toLowerCase()).toContain('cannot delete');
    expect(errorText.toLowerCase()).toMatch(/active rental|ongoing|pending|awaiting approval/i);
  });

  test("should prevent deletion of vehicle with scheduled maintenance", async ({ page }) => {
    // Navigate to vehicles page
    await page.waitForSelector('h3', { timeout: 5000 });
    
    // Get the first vehicle card
    const firstVehicle = page.locator('h3').first();
    
    // Navigate to edit page
    const vehicleCard = firstVehicle.locator("..").locator("..");
    await vehicleCard.locator('a:has-text("Edit")').click();
    
    await page.waitForSelector('h2:text("Update Vehicle")');
    
    // Get the vehicle ID from the URL
    const currentURL = page.url();
    const vehicleIdMatch = currentURL.match(/\/edit-vehicle\/(\d+)/);
    const vehicleId = vehicleIdMatch ? vehicleIdMatch[1] : '1';
    
    // Intercept DELETE request and simulate backend error response
    await page.route(`**/vehicles/${vehicleId}`, async route => {
      if (route.request().method() === 'DELETE') {
        // Simulate backend response: Cannot delete vehicle with scheduled maintenance
        await route.fulfill({
          status: 400,
          contentType: 'application/json',
          body: JSON.stringify({
            error: 'Cannot delete vehicle with scheduled or ongoing maintenance',
            scheduledMaintenance: [
              {
                maintenance_id: 1,
                status: 'Scheduled',
                scheduled_date: '2024-01-15',
                maintenance_type: 'Regular Service'
              }
            ]
          })
        });
      } else {
        // Let other requests pass through
        await route.continue();
      }
    });
    
    // Set up dialog handler
    page.on('dialog', async dialog => {
      await dialog.accept();
    });
    
    // Try to delete
    await page.click('button:has-text("Delete Vehicle")');
    
    // Wait for error message to appear
    await page.waitForTimeout(1000);
    
    // Verify we're still on the edit page (deletion was prevented)
    expect(page.url()).toContain('/edit-vehicle');
    
    // Verify error message is displayed
    const errorElement = page.locator('div.bg-red-100.border-red-400.text-red-700');
    await expect(errorElement).toBeVisible({ timeout: 5000 });
    
    // Verify error message contains the expected text about maintenance
    const errorText = await errorElement.textContent();
    expect(errorText.toLowerCase()).toContain('cannot delete');
    expect(errorText.toLowerCase()).toMatch(/maintenance|scheduled|ongoing/i);
  });

  test("should prevent deletion of vehicle with ongoing maintenance", async ({ page }) => {
    // Navigate to vehicles page
    await page.waitForSelector('h3', { timeout: 5000 });
    
    // Get the first vehicle card
    const firstVehicle = page.locator('h3').first();
    
    // Navigate to edit page
    const vehicleCard = firstVehicle.locator("..").locator("..");
    await vehicleCard.locator('a:has-text("Edit")').click();
    
    await page.waitForSelector('h2:text("Update Vehicle")');
    
    // Get the vehicle ID from the URL
    const currentURL = page.url();
    const vehicleIdMatch = currentURL.match(/\/edit-vehicle\/(\d+)/);
    const vehicleId = vehicleIdMatch ? vehicleIdMatch[1] : '1';
    
    // Intercept DELETE request and simulate backend error response
    await page.route(`**/vehicles/${vehicleId}`, async route => {
      if (route.request().method() === 'DELETE') {
        // Simulate backend response: Cannot delete vehicle with ongoing maintenance
        await route.fulfill({
          status: 400,
          contentType: 'application/json',
          body: JSON.stringify({
            error: 'Cannot delete vehicle with scheduled or ongoing maintenance',
            scheduledMaintenance: [
              {
                maintenance_id: 1,
                status: 'Ongoing',
                scheduled_date: '2024-01-10',
                maintenance_type: 'Repair'
              }
            ]
          })
        });
      } else {
        // Let other requests pass through
        await route.continue();
      }
    });
    
    // Set up dialog handler
    page.on('dialog', async dialog => {
      await dialog.accept();
    });
    
    // Try to delete
    await page.click('button:has-text("Delete Vehicle")');
    
    // Wait for error message to appear
    await page.waitForTimeout(1000);
    
    // Verify we're still on the edit page (deletion was prevented)
    expect(page.url()).toContain('/edit-vehicle');
    
    // Verify error message is displayed
    const errorElement = page.locator('div.bg-red-100.border-red-400.text-red-700');
    await expect(errorElement).toBeVisible({ timeout: 5000 });
    
    // Verify error message contains the expected text about maintenance
    const errorText = await errorElement.textContent();
    expect(errorText.toLowerCase()).toContain('cannot delete');
    expect(errorText.toLowerCase()).toMatch(/maintenance|ongoing/i);
  });
})