import { test, expect } from '@playwright/test';

test.describe('Vehicle Reviews and Review Submission', () => {
  const baseURL = `${process.env.BASE_URL || 'http://localhost:3000'}/#`;
  // Demo vehicles from database
  const vehicles = {
    CAMRY: { id: 1, brand: 'Toyota', model: 'Camry', type: 'Sedan', color: 'White', year: 2021, price_per_day: 50 },
    RANGER: { id: 2, brand: 'Ford', model: 'Ranger', type: 'Truck', color: 'Blue', year: 2020, price_per_day: 75 },
    MODEL3: { id: 3, brand: 'Tesla', model: 'Model 3', type: 'Sedan', color: 'Black', year: 2023, price_per_day: 120 }
  };
  // Demo reviews from database
  const demoReviews = [
    { review_id: 1, rating: 5, comments: 'Smooth ride and clean car.', customer_name: 'Alice Johnson', review_date: '2024-04-04' },
    { review_id: 2, rating: 4, comments: 'Strong truck, worked great.', customer_name: 'Bob Smith', review_date: '2024-04-08' }
  ];

  test('should open vehicle reviews page and display reviews', async ({ page }) => {
    // Mock vehicle reviews and rating endpoints using demo data
    await page.route('**/vehicles/1/reviews', route => {
      route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          vehicle: { ...vehicles.CAMRY, image_path: '/images/vehicles/camry.jpg' },
          reviews: demoReviews
        })
      });
    });

    await page.route('**/vehicles/1/rating', route => {
      route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ average_rating: 4.5, review_count: 2 })
      });
    });

    await page.goto(`${baseURL}/vehicle/1/reviews`);

    // Page should show vehicle title and reviews from demo data
    await expect(page.locator('text=Toyota Camry')).toBeVisible();
    await expect(page.locator('text=Customer Reviews (2)')).toBeVisible();

    // Check that demo review comments are visible
    await expect(page.locator('text=Smooth ride and clean car.')).toBeVisible();
    await expect(page.locator('text=Strong truck, worked great.')).toBeVisible();
  });

  test('should submit a review successfully from bookings flow', async ({ page }) => {
    // Set localStorage with demo customer data (Alice Johnson, customer_id: 1)
    await page.addInitScript(() => {
      localStorage.setItem('isAuthenticated', 'true');
      localStorage.setItem('userRole', 'Customer');
      localStorage.setItem('customerId', '1');
      localStorage.setItem('userName', 'Alice Johnson');
    });

    // Mock customer's bookings endpoint using demo data (Alice's completed rental with Tesla Model 3)
    await page.route('**/rentals/customer/1', route => {
      route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify([
          {
            rental_id: 3,
            vehicle_id: 3,
            rental_date: '2024-03-20',
            return_date: '2024-03-25',
            status: 'Completed',
            total_fee: 600,
            vehicle: {
              vehicle_id: 3,
              brand: 'Tesla',
              model: 'Model 3',
              image_path: '/images/vehicles/model3.jpg',
              type: 'Sedan',
              color: 'Black',
              year: 2023,
              price_per_day: 120
            }
          }
        ])
      });
    });

    // Mock rating endpoint used by bookings
    await page.route('**/vehicles/3/rating', route => {
      route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ average_rating: 5.0, review_count: 1 }) });
    });

    // Mock the check existing reviews endpoint - return false so booking is not marked as reviewed
    // This is called by checkExistingReviews() function in Bookings component
    await page.route('**/reviews/check*', route => {
      route.fulfill({ 
        status: 200, 
        contentType: 'application/json', 
        body: JSON.stringify({ hasReviewed: false }) 
      });
    });

    // Mock the update rental statuses endpoint (called on page load)
    await page.route('**/rentals/update-status', route => {
      route.fulfill({ 
        status: 200, 
        contentType: 'application/json', 
        body: JSON.stringify({ updated: 0 }) 
      });
    });

    // Intercept review submission and respond with success
    let reviewRequestBody = null;
    await page.route('**/reviews', async route => {
      const req = route.request();
      if (route.request().method() === 'POST') {
        reviewRequestBody = await req.postData();
        route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ success: true }) });
      } else {
        route.continue();
      }
    });

    await page.goto(`${baseURL}/bookings`);

    // Wait for the page to load
    await page.waitForSelector('h1', { timeout: 10000 });
    
    // The booking might be on the "Completed" tab, so switch to it if needed
    const completedTab = page.locator('button:has-text("Completed")');
    if (await completedTab.count() > 0) {
      await completedTab.click();
      await page.waitForTimeout(500);
    }
    
    // Wait for Tesla Model 3 booking card to render
    await expect(page.locator('h2:text("Tesla Model 3")')).toBeVisible({ timeout: 10000 });
    
    // Wait for the bookings to fully load and actions to render
    await page.waitForTimeout(2000);
    
    // Try to find the "Write Review" button - it should be on the page for completed bookings
    // First, let's check if the button exists anywhere on the page
    const writeReviewButton = page.locator('button:has-text("Write Review")');
    const buttonCount = await writeReviewButton.count();
    
    if (buttonCount === 0) {
      // If button is not found, it might be because the booking is already reviewed
      // or the status is not "Completed". Let's check what's actually displayed
      const reviewSubmitted = page.locator('text=Review Submitted');
      const reviewSubmittedCount = await reviewSubmitted.count();
      
      if (reviewSubmittedCount > 0) {
        // Booking already reviewed - this is expected if reviewedBookings state has this rental_id
        // We need to ensure the booking is not in reviewedBookings
        throw new Error('Booking already has a review submitted. The test data should not have this rental_id in reviewedBookings.');
      } else {
        // Button should exist but doesn't - check if we're on the right tab
        throw new Error('Write Review button not found. Make sure the booking has status "Completed" and is not already reviewed.');
      }
    }
    
    // Wait for the button to be visible
    await expect(writeReviewButton.first()).toBeVisible({ timeout: 10000 });
    
    // Click "Write Review" button
    await writeReviewButton.first().click();

    // Modal should open
    await expect(page.locator('text=Review Your Rental')).toBeVisible({ timeout: 5000 });
    
    // Wait for the modal to fully render
    await page.waitForTimeout(500);
    
    // Find the stars - they are in a div with flex class, siblings of the "Rate your experience" label
    // The stars are FaStar components (SVG) inside label elements
    // We can find them by looking for SVG elements within the modal, or by clicking the label
    const modal = page.locator('div.fixed.inset-0.z-50');
    await expect(modal).toBeVisible();
    
    // Find the label containing the 5th star (index 4, which is the 5th star)
    // The stars are in labels, and we can click on the label to select the rating
    const starLabels = modal.locator('label:has(input[type="radio"][name="rating"])');
    await expect(starLabels).toHaveCount(5, { timeout: 5000 });
    
    // Click the 5th star (index 4)
    await starLabels.nth(4).click();

    // Fill comments and submit with a review comment
    await page.fill('textarea#comments', 'Absolutely loved the Tesla!');
    await page.click('button:has-text("Submit Review")');

    // After successful submission, Bookings component sets reviewedBookings and shows "Review Submitted"
    await expect(page.locator('text=Review Submitted')).toBeVisible({ timeout: 5000 });

    // Optional: assert the POST body contains rating and comments
    if (reviewRequestBody) {
      const parsed = JSON.parse(reviewRequestBody);
      // Ensure it contains rating and comments (rental_id is included by parent)
      expect(parsed.rating).toBe(5);
      expect(parsed.comments).toBe('Absolutely loved the Tesla!');
    }
  });
});
