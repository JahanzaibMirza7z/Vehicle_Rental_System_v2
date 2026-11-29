import { test, expect } from '@playwright/test';

test.describe('Search Functionality', () => {
  const baseURL = `${process.env.BASE_URL || 'http://localhost:3000'}/#`;

  test.beforeEach(async ({ page }) => {
    await page.addInitScript(() => {
      localStorage.setItem("userId", "1");
      localStorage.setItem("userEmail", "alice@example.com");
      localStorage.setItem("userName", "Alice Johnson");
      localStorage.setItem("userRole", "Customer");
      localStorage.setItem("isAuthenticated", "true");
      localStorage.setItem("customerId", "1");
    });

    await page.goto(`${baseURL}/search`);
  });

  test('should display search form with all filters', async ({ page }) => {
    // Check that all search form elements are present
    await expect(page.locator('select[name="brand"]')).toBeVisible();
    await expect(page.locator('select[name="model"]')).toBeVisible();
    await expect(page.locator('select[name="type"]')).toBeVisible();
    await expect(page.locator('select[name="color"]')).toBeVisible();
    await expect(page.locator('select[name="transmission"]')).toBeVisible();
    await expect(page.locator('input[name="minPrice"]')).toBeVisible();
    await expect(page.locator('input[name="maxPrice"]')).toBeVisible();
    await expect(page.locator('input[name="availability"]')).toBeVisible();
    await expect(page.locator('button[type="submit"]')).toBeVisible();
  });

  test('should search by brand and display results', async ({ page }) => {
    // Select brand
    const searchBrand = "Toyota";
    await page.selectOption('select[name="brand"]', { value: searchBrand });
    
    // Wait for models to load
    await page.waitForTimeout(500);
    
    // Submit search
    await page.click('button[type="submit"]');
    
    // Wait for results
    await page.waitForSelector('h3', { timeout: 5000 });
    
    // Check that at least one vehicle card is displayed
    const vehicleCards = page.locator('h3');
    const count = await vehicleCards.count();
    expect(count).toBeGreaterThan(0);
    
    // Verify all displayed vehicles match the brand
    for (let i = 0; i < count; i++) {
      const vehicleCard = vehicleCards.nth(i).locator("..").locator("..");
      const vehicleTitle = await vehicleCard.locator("h3").textContent();
      expect(vehicleTitle).toContain(searchBrand);
    }
  });

  test('should search by type and display results', async ({ page }) => {
    // Select type
    const searchType = "SUV";
    await page.selectOption('select[name="type"]', { value: searchType });
    
    // Submit search
    await page.click('button[type="submit"]');
    
    // Wait for results
    await page.waitForSelector('h3', { timeout: 5000 });
    
    // Check that at least one vehicle card is displayed
    const vehicleCards = page.locator('h3');
    const count = await vehicleCards.count();
    expect(count).toBeGreaterThan(0);
    
    // Verify all displayed vehicles match the type
    for (let i = 0; i < count; i++) {
      const vehicleCard = vehicleCards.nth(i).locator("..").locator("..");
      const typeParagraph = vehicleCard.locator('text=/Type:/').locator('..');
      const typeText = await typeParagraph.textContent();
      expect(typeText).toContain(searchType);
    }
  });

  test('should search by color and display results', async ({ page }) => {
    // Select color
    const searchColor = "Black";
    await page.selectOption('select[name="color"]', { value: searchColor });
    
    // Submit search
    await page.click('button[type="submit"]');
    
    // Wait for results
    await page.waitForSelector('h3', { timeout: 5000 });
    
    // Check that at least one vehicle card is displayed
    const vehicleCards = page.locator('h3');
    const count = await vehicleCards.count();
    expect(count).toBeGreaterThan(0);
    
    // Verify all displayed vehicles match the color
    for (let i = 0; i < count; i++) {
      const vehicleCard = vehicleCards.nth(i).locator("..").locator("..");
      const colorParagraph = vehicleCard.locator('text=/Color:/').locator('..');
      const colorText = await colorParagraph.textContent();
      expect(colorText).toContain(searchColor);
    }
  });

  test('should search by transmission and display results', async ({ page }) => {
    // Select transmission
    const searchTransmission = "Automatic";
    await page.selectOption('select[name="transmission"]', { value: searchTransmission });
    
    // Submit search
    await page.click('button[type="submit"]');
    
    // Wait for results
    await page.waitForSelector('h3', { timeout: 5000 });
    
    // Check that at least one vehicle card is displayed
    const vehicleCards = page.locator('h3');
    const count = await vehicleCards.count();
    expect(count).toBeGreaterThan(0);
    
    // Verify all displayed vehicles match the transmission
    for (let i = 0; i < count; i++) {
      const vehicleCard = vehicleCards.nth(i).locator("..").locator("..");
      const transmissionParagraph = vehicleCard.locator('text=/Transmission:/').locator('..');
      const transmissionText = await transmissionParagraph.textContent();
      expect(transmissionText).toContain(searchTransmission);
    }
  });

  test('should search by price range and display results', async ({ page }) => {
    // Set price range
    const minPrice = 50;
    const maxPrice = 150;
    await page.fill('input[name="minPrice"]', minPrice.toString());
    await page.fill('input[name="maxPrice"]', maxPrice.toString());
    
    // Submit search
    await page.click('button[type="submit"]');
    
    // Wait for results
    await page.waitForSelector('h3', { timeout: 5000 });
    
    // Check that at least one vehicle card is displayed
    const vehicleCards = page.locator('h3');
    const count = await vehicleCards.count();
    expect(count).toBeGreaterThan(0);
    
    // Verify all displayed vehicles have prices within the range
    for (let i = 0; i < count; i++) {
      const vehicleCard = vehicleCards.nth(i).locator("..").locator("..");
      const priceParagraph = vehicleCard.locator('text=/Price:/').locator('..');
      const priceText = await priceParagraph.textContent();
      // Extract price from text like "Price: $75"
      const priceMatch = priceText.match(/\$(\d+)/);
      if (priceMatch) {
        const price = parseInt(priceMatch[1]);
        expect(price).toBeGreaterThanOrEqual(minPrice);
        expect(price).toBeLessThanOrEqual(maxPrice);
      }
    }
  });

  test('should search with multiple filters combined', async ({ page }) => {
    // Set multiple filters
    const searchBrand = "Toyota";
    const searchType = "Sedan";
    const searchTransmission = "Automatic";
    const minPrice = 40;
    const maxPrice = 100;
    
    await page.selectOption('select[name="brand"]', { value: searchBrand });
    await page.waitForTimeout(500);
    await page.selectOption('select[name="type"]', { value: searchType });
    await page.selectOption('select[name="transmission"]', { value: searchTransmission });
    await page.fill('input[name="minPrice"]', minPrice.toString());
    await page.fill('input[name="maxPrice"]', maxPrice.toString());
    
    // Ensure availability checkbox is checked
    const availabilityCheckbox = page.locator('input[name="availability"]');
    if (!(await availabilityCheckbox.isChecked())) {
      await availabilityCheckbox.check();
    }
    
    // Submit search
    await page.click('button[type="submit"]');
    
    // Wait for results
    await page.waitForSelector('h3', { timeout: 5000 });
    
    // Check that at least one vehicle card is displayed
    const vehicleCards = page.locator('h3');
    const count = await vehicleCards.count();
    expect(count).toBeGreaterThan(0);
    
    // Verify all displayed vehicles match all search criteria
    for (let i = 0; i < count; i++) {
      const vehicleCard = vehicleCards.nth(i).locator("..").locator("..");
      
      // Check brand
      const vehicleTitle = await vehicleCard.locator("h3").textContent();
      expect(vehicleTitle).toContain(searchBrand);
      
      // Check type
      const typeParagraph = vehicleCard.locator('text=/Type:/').locator('..');
      const typeText = await typeParagraph.textContent();
      expect(typeText).toContain(searchType);
      
      // Check transmission
      const transmissionParagraph = vehicleCard.locator('text=/Transmission:/').locator('..');
      const transmissionText = await transmissionParagraph.textContent();
      expect(transmissionText).toContain(searchTransmission);
      
      // Check price range
      const priceParagraph = vehicleCard.locator('text=/Price:/').locator('..');
      const priceText = await priceParagraph.textContent();
      const priceMatch = priceText.match(/\$(\d+)/);
      if (priceMatch) {
        const price = parseInt(priceMatch[1]);
        expect(price).toBeGreaterThanOrEqual(minPrice);
        expect(price).toBeLessThanOrEqual(maxPrice);
      }
      
      // Check availability
      const availabilityParagraph = vehicleCard.locator('text=/Available:/').locator('..');
      const availabilityText = await availabilityParagraph.textContent();
      expect(availabilityText).toContain("Yes");
    }
  });

  test('should show no results message when no vehicles match criteria', async ({ page }) => {
    // Set very restrictive filters that likely won't match
    await page.selectOption('select[name="brand"]', { value: "BMW" });
    await page.waitForTimeout(500);
    await page.selectOption('select[name="type"]', { value: "Bike" });
    await page.fill('input[name="minPrice"]', '1000');
    await page.fill('input[name="maxPrice"]', '2000');
    
    // Submit search
    await page.click('button[type="submit"]');
    
    // Wait for results section to appear
    await page.waitForSelector('h2:text("Search Results")', { timeout: 5000 });
    
    // Verify no vehicle cards are displayed
    const vehicleCards = page.locator('h3');
    const count = await vehicleCards.count();
    expect(count).toBe(0);
    
    // Check for "No cars found" message
    await expect(page.locator('text=No cars found matching your criteria')).toBeVisible();
  });

  test('should update model dropdown when brand is selected', async ({ page }) => {
    // Initially, model should have default options
    const initialModelOptions = await page.locator('select[name="model"] option').count();
    
    // Select a brand
    await page.selectOption('select[name="brand"]', { value: "Toyota" });
    
    // Wait for models to load
    await page.waitForTimeout(1000);
    
    // Check that model dropdown has been updated (should have more options than just "Select a Model" and "all models")
    const modelOptions = await page.locator('select[name="model"] option');
    const optionCount = await modelOptions.count();
    expect(optionCount).toBeGreaterThan(2);
  });

  test('should filter by availability checkbox', async ({ page }) => {
    // Check availability checkbox
    await page.check('input[name="availability"]');
    
    // Submit search
    await page.click('button[type="submit"]');
    
    // Wait for results
    await page.waitForSelector('h3', { timeout: 5000 });
    
    // Check that at least one vehicle card is displayed
    const vehicleCards = page.locator('h3');
    const count = await vehicleCards.count();
    expect(count).toBeGreaterThan(0);
    
    // Verify all displayed vehicles are available
    for (let i = 0; i < count; i++) {
      const vehicleCard = vehicleCards.nth(i).locator("..").locator("..");
      const availabilityParagraph = vehicleCard.locator('text=/Available:/').locator('..');
      const availabilityText = await availabilityParagraph.textContent();
      expect(availabilityText).toContain("Yes");
    }
  });

  test('should display vehicle cards with correct information', async ({ page }) => {
    // Perform a search
    await page.click('button[type="submit"]');
    
    // Wait for results
    await page.waitForSelector('h3', { timeout: 5000 });
    
    // Get first vehicle card using the same pattern as bookingModal
    const firstVehicleCard = page.locator('h3').first().locator("..").locator("..");
    await expect(firstVehicleCard.locator("h3")).toBeVisible();
    
    // Check that vehicle card contains expected elements
    // Check for vehicle title (brand - model)
    const vehicleTitle = await firstVehicleCard.locator("h3").textContent();
    expect(vehicleTitle).toBeTruthy();
    expect(vehicleTitle).toContain(" - ");
    
    // Check for price
    await expect(firstVehicleCard.locator('text=/Price:/')).toBeVisible();
    
    // Check for color
    await expect(firstVehicleCard.locator('text=/Color:/')).toBeVisible();
    
    // Check for transmission
    await expect(firstVehicleCard.locator('text=/Transmission:/')).toBeVisible();
    
    // Check for type
    await expect(firstVehicleCard.locator('text=/Type:/')).toBeVisible();
    
    // Check for "Book Now" button (if available)
    const bookButton = firstVehicleCard.locator('button:has-text("Book Now")');
    const notAvailableButton = firstVehicleCard.locator('button:has-text("Not Available")');
    const hasBookButton = await bookButton.count() > 0;
    const hasNotAvailableButton = await notAvailableButton.count() > 0;
    expect(hasBookButton || hasNotAvailableButton).toBeTruthy();
  });


});

