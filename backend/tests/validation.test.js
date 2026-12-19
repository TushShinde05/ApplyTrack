/**
 * Tests that need NO database: routing, auth guards and request validation
 * (validation runs before any DB call). Run with: npm run test:unit
 */
process.env.JWT_SECRET = 'test_secret';
process.env.CLIENT_URL = 'http://localhost:5173';

const request = require('supertest');
const jwt = require('jsonwebtoken');
const app = require('../app');

describe('Health & routing', () => {
  it('GET /api/health responds 200', async () => {
    const res = await request(app).get('/api/health');
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
  });

  it('unknown route returns JSON 404', async () => {
    const res = await request(app).get('/api/nope');
    expect(res.status).toBe(404);
    expect(res.body).toEqual({ success: false, message: expect.stringContaining('Route not found') });
  });

  it('malformed JSON body returns 400', async () => {
    const res = await request(app).post('/api/auth/login').set('Content-Type', 'application/json').send('{bad json');
    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
  });

  it('blocks disallowed CORS origins with 403', async () => {
    const res = await request(app).get('/api/health').set('Origin', 'http://evil.example');
    expect(res.status).toBe(403);
  });
});

describe('Protected APIs without a valid token', () => {
  const protectedRoutes = [
    ['get', '/api/auth/me'],
    ['get', '/api/applications'],
    ['post', '/api/applications'],
    ['get', '/api/applications/64b64b64b64b64b64b64b64b'],
    ['put', '/api/applications/64b64b64b64b64b64b64b64b'],
    ['delete', '/api/applications/64b64b64b64b64b64b64b64b'],
    ['get', '/api/dashboard/stats'],
    ['get', '/api/dashboard/upcoming'],
  ];

  it.each(protectedRoutes)('%s %s returns 401 with no token', async (method, url) => {
    const res = await request(app)[method](url);
    expect(res.status).toBe(401);
    expect(res.body.success).toBe(false);
  });

  it('rejects a garbage token', async () => {
    const res = await request(app).get('/api/applications').set('Authorization', 'Bearer not.a.token');
    expect(res.status).toBe(401);
  });

  it('rejects a token signed with the wrong secret', async () => {
    const token = jwt.sign({ id: '64b64b64b64b64b64b64b64b' }, 'other_secret');
    const res = await request(app).get('/api/applications').set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(401);
  });

  it('rejects an expired token with a clear message', async () => {
    const token = jwt.sign({ id: '64b64b64b64b64b64b64b64b' }, 'test_secret', { expiresIn: -10 });
    const res = await request(app).get('/api/applications').set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(401);
    expect(res.body.message).toMatch(/expired/i);
  });
});

describe('Auth request validation', () => {
  it('register: missing name', async () => {
    const res = await request(app).post('/api/auth/register').send({ email: 'a@b.com', password: 'secret1' });
    expect(res.status).toBe(400);
    expect(res.body.message).toBe('Name is required');
  });

  it('register: invalid email', async () => {
    const res = await request(app).post('/api/auth/register').send({ name: 'A', email: 'nope', password: 'secret1' });
    expect(res.status).toBe(400);
    expect(res.body.message).toBe('A valid email is required');
  });

  it('register: short password', async () => {
    const res = await request(app).post('/api/auth/register').send({ name: 'A', email: 'a@b.com', password: '123' });
    expect(res.status).toBe(400);
    expect(res.body.message).toMatch(/Password must be/);
  });

  it('register: rejects NoSQL operator objects as email', async () => {
    const res = await request(app).post('/api/auth/register').send({ name: 'A', email: { $gt: '' }, password: 'secret1' });
    expect(res.status).toBe(400);
  });

  it('login: rejects NoSQL operator objects as email', async () => {
    const res = await request(app).post('/api/auth/login').send({ email: { $gt: '' }, password: 'x' });
    expect(res.status).toBe(400);
  });

  it('login: missing password', async () => {
    const res = await request(app).post('/api/auth/login').send({ email: 'a@b.com' });
    expect(res.status).toBe(400);
    expect(res.body.message).toBe('Password is required');
  });
});
