const request = require('supertest');

jest.mock('../database', () => ({
  query: jest.fn(),
  connect: jest.fn(),
  end: jest.fn(),
}));

const pool = require('../database');
const { app, updateMaintenanceStatusBasedOnDate } = require('../server');

describe('Vehicle Rental System Backend API', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('GET / and GET /health', () => {
    it('GET / returns Hello World', async () => {
      const res = await request(app).get('/');
      expect(res.status).toBe(500);
      expect(res.text).toBe('Hello World');
    });

    it('GET /health returns 200 when database responds', async () => {
      pool.query.mockResolvedValueOnce({ rows: [{ '?column?': 1 }] });

      const res = await request(app).get('/health');
      expect(res.status).toBe(200);
      expect(res.body.status).toBe('ok');
      expect(res.body.database).toBe('connected');
      expect(pool.query).toHaveBeenCalledWith('SELECT 1');
    });

    it('GET /health returns 503 when database fails', async () => {
      pool.query.mockRejectedValueOnce(new Error('Connection refused'));

      const res = await request(app).get('/health');
      expect(res.status).toBe(503);
      expect(res.body.status).toBe('error');
      expect(res.body.database).toBe('disconnected');
    });
  });

  describe('GET /models/:brand and GET /search', () => {
    it('GET /models/:brand returns distinct models', async () => {
      pool.query.mockResolvedValueOnce({ rows: [{ model: 'Camry' }, { model: 'Corolla' }] });

      const res = await request(app).get('/models/Toyota');
      expect(res.status).toBe(200);
      expect(res.body).toEqual([{ model: 'Camry' }, { model: 'Corolla' }]);
    });

    it('GET /models/:brand returns 500 on database error', async () => {
      pool.query.mockRejectedValueOnce(new Error('Query failed'));

      const res = await request(app).get('/models/Toyota');
      expect(res.status).toBe(500);
      expect(res.body.error).toBe('Failed to fetch models');
    });

    it('GET /search builds dynamic query filters', async () => {
      pool.query.mockResolvedValueOnce({
        rows: [{ vehicle_id: 1, brand: 'Toyota', model: 'Camry', price_per_day: 50 }],
      });

      const res = await request(app).get('/search?brand=Toyota&minPrice=20&maxPrice=100&availability=true');
      expect(res.status).toBe(200);
      expect(res.body).toHaveLength(1);
      expect(pool.query).toHaveBeenCalledWith(
        expect.stringContaining('price_per_day BETWEEN $1 AND $2'),
        [20, 100, 'Toyota', 'true']
      );
    });

    it('GET /search returns 500 on database error', async () => {
      pool.query.mockRejectedValueOnce(new Error('DB failure'));

      const res = await request(app).get('/search');
      expect(res.status).toBe(500);
      expect(res.body.error).toBe('Internal Server Error');
    });
  });

  describe('Authentication: POST /register and POST /login', () => {
    it('POST /register returns 400 when required fields are missing', async () => {
      const res = await request(app).post('/register').send({ email: 'test@example.com' });
      expect(res.status).toBe(400);
      expect(res.body.error).toBe('Email, password, and name are required');
    });

    it('POST /register returns 400 if email is already registered', async () => {
      pool.query.mockResolvedValueOnce({ rows: [{ user_id: 1, email: 'alice@example.com' }] });

      const res = await request(app).post('/register').send({
        email: 'alice@example.com',
        password: 'password123',
        name: 'Alice',
      });
      expect(res.status).toBe(400);
      expect(res.body.error).toBe('Email already registered');
    });

    it('POST /register commits transaction and returns 201 on success', async () => {
      const mockClient = {
        query: jest.fn()
          .mockResolvedValueOnce({}) // BEGIN
          .mockResolvedValueOnce({ rows: [{ user_id: 42 }] }) // INSERT users
          .mockResolvedValueOnce({}) // INSERT customer
          .mockResolvedValueOnce({}), // COMMIT
        release: jest.fn(),
      };
      pool.query.mockResolvedValueOnce({ rows: [] });
      pool.connect.mockResolvedValueOnce(mockClient);

      const res = await request(app).post('/register').send({
        email: 'new@example.com',
        password: 'password123',
        name: 'New User',
        phone: '123-456-7890',
        licenseNumber: 'LIC999',
      });

      expect(res.status).toBe(201);
      expect(res.body).toEqual({ message: 'Registration successful', userId: 42 });
      expect(mockClient.query).toHaveBeenCalledWith('COMMIT');
      expect(mockClient.release).toHaveBeenCalled();
    });

    it('POST /register rolls back transaction on error', async () => {
      const mockClient = {
        query: jest.fn()
          .mockResolvedValueOnce({}) // BEGIN
          .mockRejectedValueOnce(new Error('Constraint violation')),
        release: jest.fn(),
      };
      pool.query.mockResolvedValueOnce({ rows: [] });
      pool.connect.mockResolvedValueOnce(mockClient);

      const res = await request(app).post('/register').send({
        email: 'new@example.com',
        password: 'password123',
        name: 'New User',
      });

      expect(res.status).toBe(500);
      expect(mockClient.query).toHaveBeenCalledWith('ROLLBACK');
      expect(mockClient.release).toHaveBeenCalled();
    });

    it('POST /login returns 400 when email or password is missing', async () => {
      const res = await request(app).post('/login').send({ email: 'a@b.com' });
      expect(res.status).toBe(400);
    });

    it('POST /login returns 401 for unknown user or invalid password', async () => {
      pool.query.mockResolvedValueOnce({ rows: [] });
      const resNotFound = await request(app).post('/login').send({ email: 'x@y.com', password: '123' });
      expect(resNotFound.status).toBe(401);

      pool.query.mockResolvedValueOnce({ rows: [{ user_id: 1, email: 'x@y.com', is_valid: false }] });
      const resBadPw = await request(app).post('/login').send({ email: 'x@y.com', password: 'wrong' });
      expect(resBadPw.status).toBe(401);
    });

    it('POST /login returns 200 with customer_id for Customer', async () => {
      pool.query
        .mockResolvedValueOnce({
          rows: [{ user_id: 1, email: 'alice@example.com', role: 'Customer', is_valid: true }],
        })
        .mockResolvedValueOnce({
          rows: [{ customer_id: 10, name: 'Alice Johnson' }],
        });

      const res = await request(app).post('/login').send({ email: 'alice@example.com', password: 'secret' });
      expect(res.status).toBe(200);
      expect(res.body).toEqual({
        user_id: 1,
        email: 'alice@example.com',
        role: 'Customer',
        customer_id: 10,
        admin_id: null,
        name: 'Alice Johnson',
      });
    });

    it('POST /login returns 200 with admin_id for Admin', async () => {
      pool.query
        .mockResolvedValueOnce({
          rows: [{ user_id: 3, email: 'admin@example.com', role: 'Admin', is_valid: true }],
        })
        .mockResolvedValueOnce({
          rows: [{ admin_id: 2, name: 'Alice Admin' }],
        });

      const res = await request(app).post('/login').send({ email: 'admin@example.com', password: 'secret' });
      expect(res.status).toBe(200);
      expect(res.body.admin_id).toBe(2);
      expect(res.body.customer_id).toBeNull();
    });
  });

  describe('Rentals, Reviews & Admin Vehicles', () => {
    it('POST /rentals validates required fields and maintenance conflicts', async () => {
      const missingRes = await request(app).post('/rentals').send({ customer_id: 1 });
      expect(missingRes.status).toBe(400);

      pool.query.mockResolvedValueOnce({ rows: [{ maintenance_id: 9 }] });
      const conflictRes = await request(app).post('/rentals').send({
        customer_id: 1,
        vehicle_id: 2,
        rental_date: '2026-12-01',
        return_date: '2026-12-05',
        total_fee: 200,
      });
      expect(conflictRes.status).toBe(409);

      pool.query
        .mockResolvedValueOnce({ rows: [] })
        .mockResolvedValueOnce({ rows: [{ rental_id: 7, status: 'Awaiting Approval' }] });
      const createdRes = await request(app).post('/rentals').send({
        customer_id: 1,
        vehicle_id: 2,
        rental_date: '2026-12-01',
        return_date: '2026-12-05',
        total_fee: 200,
      });
      expect(createdRes.status).toBe(201);
      expect(createdRes.body.status).toBe('Awaiting Approval');
    });

    it('POST /reviews validates rating range 1..5 and GET /reviews/check works', async () => {
      const badRating = await request(app).post('/reviews').send({ rental_id: 1, rating: 6, comments: 'Great' });
      expect(badRating.status).toBe(400);

      pool.query.mockResolvedValueOnce({ rows: [{ review_id: 5, rating: 5 }] });
      const validReview = await request(app).post('/reviews').send({ rental_id: 1, rating: 5, comments: 'Great!' });
      expect(validReview.status).toBe(201);

      const missingCheck = await request(app).get('/reviews/check');
      expect(missingCheck.status).toBe(400);

      pool.query.mockResolvedValueOnce({ rows: [{ review_id: 5 }] });
      const checkRes = await request(app).get('/reviews/check?rental_id=1');
      expect(checkRes.status).toBe(200);
      expect(checkRes.body).toEqual({ hasReviewed: true });
    });

    it('POST /vehicles enforces adminAuthMiddleware', async () => {
      const noAuth = await request(app).post('/vehicles').send({});
      expect(noAuth.status).toBe(401);

      const nonAdmin = await request(app)
        .post('/vehicles')
        .set('Authorization', 'Bearer Customer')
        .send({});
      expect(nonAdmin.status).toBe(401);

      pool.query
        .mockResolvedValueOnce({ rows: [{ vehicle_id: 99, brand: 'Toyota', model: 'Camry' }] })
        .mockResolvedValueOnce({ rows: [] });

      const adminRes = await request(app)
        .post('/vehicles')
        .set('Authorization', 'Bearer Admin')
        .send({
          brand: 'Toyota',
          model: 'Camry',
          type: 'Sedan',
          color: 'White',
          transmission: 'Automatic',
          year: 2023,
          price_per_day: 60,
          vehicle_no_plate: 'XYZ-123',
          image_path: '/images/vehicles/camry.jpg',
          admin_id: 1,
        });
      expect(adminRes.status).toBe(201);
      expect(adminRes.body.vehicle_id).toBe(99);
    });

    it('PUT /maintenance/:maintenanceId/status enforces cancellation rules', async () => {
      const invalidStatus = await request(app)
        .put('/maintenance/1/status')
        .send({ status: 'Completed' });
      expect(invalidStatus.status).toBe(400);

      pool.query.mockResolvedValueOnce({ rows: [] });
      const notFound = await request(app)
        .put('/maintenance/999/status')
        .send({ status: 'Cancelled' });
      expect(notFound.status).toBe(404);

      pool.query.mockResolvedValueOnce({ rows: [{ maintenance_id: 1, status: 'Ongoing' }] });
      const ongoing = await request(app)
        .put('/maintenance/1/status')
        .send({ status: 'Cancelled' });
      expect(ongoing.status).toBe(403);

      pool.query
        .mockResolvedValueOnce({ rows: [{ maintenance_id: 2, status: 'Scheduled' }] })
        .mockResolvedValueOnce({ rows: [] });
      const cancelled = await request(app)
        .put('/maintenance/2/status')
        .send({ status: 'Cancelled' });
      expect(cancelled.status).toBe(200);
      expect(cancelled.body.status).toBe('Cancelled');
    });
  });

  describe('updateMaintenanceStatusBasedOnDate', () => {
    it('returns Scheduled for future, Ongoing for today, Completed for past, and preserves Cancelled', () => {
      const today = new Date();
      today.setHours(12, 0, 0, 0);

      const tomorrow = new Date(today);
      tomorrow.setDate(tomorrow.getDate() + 2);

      const yesterday = new Date(today);
      yesterday.setDate(yesterday.getDate() - 2);

      const futureRecord = { maintenance_id: 1, maintenance_date: tomorrow.toISOString(), status: 'Ongoing' };
      const updatedFuture = updateMaintenanceStatusBasedOnDate(futureRecord);
      expect(updatedFuture.status).toBe('Scheduled');
      expect(futureRecord.status).toBe('Ongoing'); // does not mutate input

      expect(updateMaintenanceStatusBasedOnDate({ maintenance_date: today.toISOString(), status: 'Scheduled' }).status).toBe('Ongoing');
      expect(updateMaintenanceStatusBasedOnDate({ maintenance_date: yesterday.toISOString(), status: 'Ongoing' }).status).toBe('Completed');
      expect(updateMaintenanceStatusBasedOnDate({ maintenance_date: yesterday.toISOString(), status: 'Cancelled' }).status).toBe('Cancelled');
    });
  });
});
