const request = require('supertest');
const { app } = require('../server');
const pool = require('../database');

describe('Backend PostgreSQL Integration Tests', () => {
  afterAll(async () => {
    await pool.end();
  });

  test('GET /health connects to real PostgreSQL database', async () => {
    const res = await request(app).get('/health');
    expect(res.statusCode).toBe(200);
    expect(res.body.status).toBe('ok');
    expect(res.body.database).toBe('connected');
  });

  test('GET /search and GET /models/:brand return seeded vehicles', async () => {
    const searchRes = await request(app).get('/search?brand=Toyota');
    expect(searchRes.statusCode).toBe(200);
    expect(Array.isArray(searchRes.body)).toBe(true);
    expect(searchRes.body.length).toBeGreaterThanOrEqual(1);
    expect(searchRes.body[0].brand).toBe('Toyota');

    const modelsRes = await request(app).get('/models/Toyota');
    expect(modelsRes.statusCode).toBe(200);
    expect(modelsRes.body).toEqual(
      expect.arrayContaining([expect.objectContaining({ model: 'Camry' })])
    );
  });

  test('POST /login verifies pgcrypto password hash for seeded and invalid credentials', async () => {
    const validRes = await request(app).post('/login').send({
      email: 'alice@example.com',
      password: 'hashed_pw_1',
    });
    expect(validRes.statusCode).toBe(200);
    expect(validRes.body.email).toBe('alice@example.com');
    expect(validRes.body.role).toBe('Customer');
    expect(validRes.body.customer_id).toBeTruthy();

    const invalidRes = await request(app).post('/login').send({
      email: 'alice@example.com',
      password: 'wrong_password',
    });
    expect(invalidRes.statusCode).toBe(401);
  });

  test('POST /register persists user and customer cleanly and allows login', async () => {
    const suffix = Date.now();
    const email = `int_test_${suffix}@example.com`;
    const password = 'IntTestPassword123!';
    const phone = `999${String(suffix).slice(-7)}`;
    const licenseNumber = `INT-${String(suffix).slice(-6)}`;
    let createdUserId = null;

    try {
      const registerRes = await request(app).post('/register').send({
        email,
        password,
        name: 'Integration Test User',
        phone,
        licenseNumber,
      });

      expect(registerRes.statusCode).toBe(201);
      expect(registerRes.body.userId).toBeTruthy();
      createdUserId = registerRes.body.userId;

      const loginRes = await request(app).post('/login').send({
        email,
        password,
      });
      expect(loginRes.statusCode).toBe(200);
      expect(loginRes.body.email).toBe(email);
      expect(loginRes.body.role).toBe('Customer');
      expect(loginRes.body.name).toBe('Integration Test User');
    } finally {
      if (createdUserId) {
        await pool.query('DELETE FROM customer WHERE user_id = $1', [createdUserId]);
        await pool.query('DELETE FROM users WHERE user_id = $1', [createdUserId]);
      }
    }
  });

  test('Booking -> Approve -> Payment -> Trigger -> Reject -> Cleanup lifecycle', async () => {
    const vehicleRes = await pool.query(
      'SELECT vehicle_id, availability FROM vehicle WHERE availability = TRUE ORDER BY vehicle_id LIMIT 1'
    );
    expect(vehicleRes.rows.length).toBe(1);
    const vehicleId = vehicleRes.rows[0].vehicle_id;

    const customerRes = await pool.query(
      'SELECT customer_id FROM customer ORDER BY customer_id LIMIT 1'
    );
    expect(customerRes.rows.length).toBe(1);
    const customerId = customerRes.rows[0].customer_id;

    let rentalId = null;

    try {
      const createRes = await request(app).post('/rentals').send({
        customer_id: customerId,
        vehicle_id: vehicleId,
        rental_date: '2026-12-10',
        return_date: '2026-12-12',
        total_fee: 150,
      });
      expect(createRes.statusCode).toBe(201);
      expect(createRes.body.status).toBe('Awaiting Approval');
      rentalId = createRes.body.rental_id;

      const approveRes = await request(app).put(`/rentals/${rentalId}/approve`);
      expect(approveRes.statusCode).toBe(200);
      expect(approveRes.body.status).toBe('Pending');

      const paymentRes = await request(app).post('/payments').send({
        rental_id: rentalId,
        amount: 150,
        payment_status: 'Completed',
      });
      expect(paymentRes.statusCode).toBe(201);

      const afterPaymentVehicle = await pool.query(
        'SELECT availability FROM vehicle WHERE vehicle_id = $1',
        [vehicleId]
      );
      expect(afterPaymentVehicle.rows[0].availability).toBe(false);

      const rejectRes = await request(app).put(`/rentals/${rentalId}/reject`);
      expect(rejectRes.statusCode).toBe(200);
      expect(rejectRes.body.status).toBe('Cancelled');

      const afterRejectVehicle = await pool.query(
        'SELECT availability FROM vehicle WHERE vehicle_id = $1',
        [vehicleId]
      );
      expect(afterRejectVehicle.rows[0].availability).toBe(true);
    } finally {
      if (rentalId) {
        await pool.query('DELETE FROM payment WHERE rental_id = $1', [rentalId]);
        await pool.query('DELETE FROM rental WHERE rental_id = $1', [rentalId]);
      }
      await pool.query('UPDATE vehicle SET availability = TRUE WHERE vehicle_id = $1', [vehicleId]);
    }
  });

  test('CALL update_maintenance_status() stored procedure executes cleanly', async () => {
    await expect(pool.query('CALL update_maintenance_status()')).resolves.toBeDefined();
  });
});
