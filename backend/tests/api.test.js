/**
 * End-to-end API tests against a real MongoDB (mirrors the PRD test table).
 *
 * By default an in-memory MongoDB is started with mongodb-memory-server
 * (downloads a MongoDB binary on first run). To use your own database instead:
 *   MONGO_TEST_URI=mongodb://127.0.0.1:27017/applytrack_test npm test
 * WARNING: that database is wiped between tests.
 */
process.env.JWT_SECRET = 'test_secret';
process.env.CLIENT_URL = 'http://localhost:5173';

const mongoose = require('mongoose');
const request = require('supertest');
const { MongoMemoryServer } = require('mongodb-memory-server');
const app = require('../app');
const Application = require('../models/Application');
const User = require('../models/User');

let mongod;

beforeAll(async () => {
  let uri = process.env.MONGO_TEST_URI;
  if (!uri) {
    mongod = await MongoMemoryServer.create();
    uri = mongod.getUri();
  }
  await mongoose.connect(uri);
  await User.init(); // make sure the unique email index exists
});

afterAll(async () => {
  await mongoose.disconnect();
  if (mongod) await mongod.stop();
});

afterEach(async () => {
  await Promise.all([User.deleteMany({}), Application.deleteMany({})]);
});

const api = () => request(app);

const registerUser = async (overrides = {}) => {
  const body = { name: 'Test User', email: 'test@example.com', password: 'secret123', ...overrides };
  const res = await api().post('/api/auth/register').send(body);
  return { res, token: res.body.data && res.body.data.token, body };
};

const sampleApplication = (overrides = {}) => ({
  companyName: 'Google',
  jobRole: 'Software Developer Intern',
  jobType: 'Internship',
  applicationDate: '2026-12-01',
  status: 'Applied',
  ...overrides,
});

const createApp = (token, overrides) =>
  api().post('/api/applications').set('Authorization', `Bearer ${token}`).send(sampleApplication(overrides));

const auth = (token) => ({ Authorization: `Bearer ${token}` });

/* ------------------------------ Auth ------------------------------ */
describe('Authentication', () => {
  it('registers with valid details (201) and never returns the password', async () => {
    const { res } = await registerUser();
    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.token).toBeDefined();
    expect(res.body.data.user.email).toBe('test@example.com');
    expect(res.body.data.user.password).toBeUndefined();
  });

  it('stores the password hashed, not as plain text', async () => {
    await registerUser();
    const user = await User.findOne({ email: 'test@example.com' }).select('+password');
    expect(user.password).not.toBe('secret123');
    expect(user.password).toMatch(/^\$2[aby]\$/);
  });

  it('rejects registration with an existing email (409)', async () => {
    await registerUser();
    const { res } = await registerUser({ name: 'Other' });
    expect(res.status).toBe(409);
    expect(res.body.message).toMatch(/already exists/);
  });

  it('treats emails case-insensitively for duplicates', async () => {
    await registerUser();
    const { res } = await registerUser({ email: 'TEST@Example.com' });
    expect(res.status).toBe(409);
  });

  it('logs in with correct credentials', async () => {
    await registerUser();
    const res = await api().post('/api/auth/login').send({ email: 'test@example.com', password: 'secret123' });
    expect(res.status).toBe(200);
    expect(res.body.data.token).toBeDefined();
  });

  it('rejects login with the wrong password (401)', async () => {
    await registerUser();
    const res = await api().post('/api/auth/login').send({ email: 'test@example.com', password: 'wrongpass' });
    expect(res.status).toBe(401);
    expect(res.body.message).toBe('Invalid email or password');
  });

  it('rejects login for an unknown email with the same message', async () => {
    const res = await api().post('/api/auth/login').send({ email: 'nobody@example.com', password: 'secret123' });
    expect(res.status).toBe(401);
    expect(res.body.message).toBe('Invalid email or password');
  });

  it('GET /api/auth/me returns the authenticated user', async () => {
    const { token } = await registerUser();
    const res = await api().get('/api/auth/me').set(auth(token));
    expect(res.status).toBe(200);
    expect(res.body.data.user.name).toBe('Test User');
  });

  it('updates profile name and password, then logs in with the new password', async () => {
    const { token } = await registerUser();
    const res = await api().put('/api/auth/me').set(auth(token))
      .send({ name: 'Renamed', currentPassword: 'secret123', newPassword: 'newsecret456' });
    expect(res.status).toBe(200);
    expect(res.body.data.user.name).toBe('Renamed');

    const login = await api().post('/api/auth/login').send({ email: 'test@example.com', password: 'newsecret456' });
    expect(login.status).toBe(200);
  });

  it('refuses a password change with a wrong current password', async () => {
    const { token } = await registerUser();
    const res = await api().put('/api/auth/me').set(auth(token)).send({ currentPassword: 'nope', newPassword: 'newsecret456' });
    expect(res.status).toBe(400);
  });

  it('deleting the account also deletes its applications', async () => {
    const { token } = await registerUser();
    await createApp(token);
    await createApp(token, { companyName: 'Microsoft' });
    expect(await Application.countDocuments()).toBe(2);

    const res = await api().delete('/api/auth/me').set(auth(token)).send({ password: 'secret123' });
    expect(res.status).toBe(200);
    expect(await Application.countDocuments()).toBe(0);
    expect(await User.countDocuments()).toBe(0);
  });
});

/* -------------------------- Applications CRUD -------------------------- */
describe('Applications CRUD', () => {
  it('adds a valid application (201) and persists it in MongoDB', async () => {
    const { token } = await registerUser();
    const res = await createApp(token, { location: 'Pune', recruiterEmail: 'hr@google.com', jobUrl: 'https://careers.google.com/x' });
    expect(res.status).toBe(201);
    expect(res.body.data.companyName).toBe('Google');
    expect(res.body.data.userId).toBeDefined();

    const stored = await Application.findById(res.body.data._id);
    expect(stored.jobRole).toBe('Software Developer Intern');
  });

  it('rejects an application without a company name (400)', async () => {
    const { token } = await registerUser();
    const res = await createApp(token, { companyName: '' });
    expect(res.status).toBe(400);
    expect(res.body).toMatchObject({ success: false, message: 'Company name is required' });
    expect(await Application.countDocuments()).toBe(0);
  });

  it.each([
    [{ jobType: 'Gig' }, /Job type/],
    [{ status: 'Ghosted' }, /Status/],
    [{ applicationDate: 'yesterday-ish' }, /Application date/],
    [{ jobUrl: 'not a url' }, /Job URL/],
    [{ recruiterEmail: 'bad' }, /Recruiter email/],
  ])('rejects invalid input %j', async (override, messageRx) => {
    const { token } = await registerUser();
    const res = await createApp(token, override);
    expect(res.status).toBe(400);
    expect(res.body.message).toMatch(messageRx);
  });

  it('ignores a client-supplied userId (cannot create records for someone else)', async () => {
    const { token } = await registerUser();
    const other = new mongoose.Types.ObjectId().toString();
    const res = await createApp(token, { userId: other });
    expect(res.status).toBe(201);
    expect(res.body.data.userId).not.toBe(other);
  });

  it('lists only the authenticated user\'s applications', async () => {
    const a = await registerUser();
    const b = await registerUser({ email: 'b@example.com' });
    await createApp(a.token, { companyName: 'A-Corp' });
    await createApp(b.token, { companyName: 'B-Corp' });

    const res = await api().get('/api/applications').set(auth(a.token));
    expect(res.status).toBe(200);
    expect(res.body.count).toBe(1);
    expect(res.body.data[0].companyName).toBe('A-Corp');
  });

  it('gets one application by id', async () => {
    const { token } = await registerUser();
    const created = await createApp(token);
    const res = await api().get(`/api/applications/${created.body.data._id}`).set(auth(token));
    expect(res.status).toBe(200);
    expect(res.body.data.companyName).toBe('Google');
  });

  it('edits an application and saves the changes', async () => {
    const { token } = await registerUser();
    const created = await createApp(token);
    const id = created.body.data._id;

    const res = await api().put(`/api/applications/${id}`).set(auth(token)).send({ status: 'Shortlisted', notes: 'Referral from Sam' });
    expect(res.status).toBe(200);
    expect(res.body.data.status).toBe('Shortlisted');

    const stored = await Application.findById(id);
    expect(stored.notes).toBe('Referral from Sam');
    expect(stored.companyName).toBe('Google'); // untouched fields stay
  });

  it('updates status through PATCH /:id/status', async () => {
    const { token } = await registerUser();
    const created = await createApp(token);
    const res = await api().patch(`/api/applications/${created.body.data._id}/status`).set(auth(token)).send({ status: 'Interview' });
    expect(res.status).toBe(200);
    expect(res.body.data.status).toBe('Interview');

    const bad = await api().patch(`/api/applications/${created.body.data._id}/status`).set(auth(token)).send({ status: 'Nope' });
    expect(bad.status).toBe(400);
  });

  it('allows flexible status changes in any order', async () => {
    const { token } = await registerUser();
    const created = await createApp(token, { status: 'Rejected' });
    const res = await api().put(`/api/applications/${created.body.data._id}`).set(auth(token)).send({ status: 'Applied' });
    expect(res.status).toBe(200);
    expect(res.body.data.status).toBe('Applied');
  });

  it('deletes an application', async () => {
    const { token } = await registerUser();
    const created = await createApp(token);
    const id = created.body.data._id;

    const res = await api().delete(`/api/applications/${id}`).set(auth(token));
    expect(res.status).toBe(200);
    expect(await Application.findById(id)).toBeNull();

    const again = await api().get(`/api/applications/${id}`).set(auth(token));
    expect(again.status).toBe(404);
  });

  it('returns 400 for a malformed id and 404 for a missing one', async () => {
    const { token } = await registerUser();
    const bad = await api().get('/api/applications/123').set(auth(token));
    expect(bad.status).toBe(400);
    expect(bad.body.message).toBe('Invalid application id');

    const missing = await api().get(`/api/applications/${new mongoose.Types.ObjectId()}`).set(auth(token));
    expect(missing.status).toBe(404);
  });
});

/* ------------------------------ Ownership ------------------------------ */
describe('Ownership enforcement', () => {
  it("another user cannot read, edit, change status of, or delete someone else's record (404)", async () => {
    const owner = await registerUser();
    const intruder = await registerUser({ email: 'intruder@example.com' });
    const created = await createApp(owner.token);
    const id = created.body.data._id;

    const read = await api().get(`/api/applications/${id}`).set(auth(intruder.token));
    const edit = await api().put(`/api/applications/${id}`).set(auth(intruder.token)).send({ companyName: 'Hacked' });
    const patch = await api().patch(`/api/applications/${id}/status`).set(auth(intruder.token)).send({ status: 'Rejected' });
    const del = await api().delete(`/api/applications/${id}`).set(auth(intruder.token));

    [read, edit, patch, del].forEach((r) => expect(r.status).toBe(404));

    const stored = await Application.findById(id);
    expect(stored.companyName).toBe('Google');
    expect(stored.status).toBe('Applied');
  });
});

/* ------------------------ Search, filter, sort ------------------------ */
describe('Search, filtering and sorting', () => {
  let token;

  beforeEach(async () => {
    ({ token } = await registerUser());
    await createApp(token, { companyName: 'Google', jobRole: 'SDE Intern', jobType: 'Internship', status: 'Applied', applicationDate: '2026-11-01' });
    await createApp(token, { companyName: 'Amazon', jobRole: 'Backend Developer', jobType: 'Full-time', status: 'Interview', applicationDate: '2026-12-05' });
    await createApp(token, { companyName: 'Zoho', jobRole: 'Support Engineer (QA)', jobType: 'Full-time', status: 'Rejected', applicationDate: '2026-12-15' });
  });

  const list = (qs) => api().get(`/api/applications${qs}`).set(auth(token));
  const names = (res) => res.body.data.map((a) => a.companyName);

  it('searches by company name (case-insensitive)', async () => {
    expect(names(await list('?search=goog'))).toEqual(['Google']);
  });

  it('searches by job role', async () => {
    expect(names(await list('?search=backend'))).toEqual(['Amazon']);
  });

  it('treats regex characters in search as plain text', async () => {
    const res = await list('?search=' + encodeURIComponent('(QA)'));
    expect(res.status).toBe(200);
    expect(names(res)).toEqual(['Zoho']);
  });

  it('filters by status', async () => {
    expect(names(await list('?status=Interview'))).toEqual(['Amazon']);
  });

  it('filters by job type', async () => {
    expect(names(await list('?jobType=Full-time&sort=company')).sort()).toEqual(['Amazon', 'Zoho']);
  });

  it('filters by application date range (inclusive)', async () => {
    const res = await list('?dateFrom=2026-12-01&dateTo=2026-12-15');
    expect(names(res).sort()).toEqual(['Amazon', 'Zoho']);
  });

  it('combines filters', async () => {
    expect(names(await list('?jobType=Full-time&status=Rejected'))).toEqual(['Zoho']);
  });

  it('sorts newest first, oldest first and by company name', async () => {
    expect(names(await list('?sort=newest'))).toEqual(['Zoho', 'Amazon', 'Google']);
    expect(names(await list('?sort=oldest'))).toEqual(['Google', 'Amazon', 'Zoho']);
    expect(names(await list('?sort=company'))).toEqual(['Amazon', 'Google', 'Zoho']);
  });

  it('rejects invalid filter values with 400', async () => {
    expect((await list('?status=Bogus')).status).toBe(400);
    expect((await list('?sort=random')).status).toBe(400);
    expect((await list('?dateFrom=notadate')).status).toBe(400);
  });
});

/* -------------------- Interviews, follow-ups, dashboard -------------------- */
describe('Interview tracking and dashboard', () => {
  const daysFromNow = (n) => {
    const d = new Date();
    d.setDate(d.getDate() + n);
    return d.toISOString().slice(0, 10);
  };

  it('stores interview rounds and a follow-up date', async () => {
    const { token } = await registerUser();
    const res = await createApp(token, {
      status: 'Interview',
      followUpDate: daysFromNow(5),
      interviews: [{ roundName: 'Technical Round 1', interviewDate: daysFromNow(2), interviewTime: '14:30', mode: 'Online', meetingLink: 'https://meet.example.com/abc', notes: 'DSA focus' }],
    });
    expect(res.status).toBe(201);
    expect(res.body.data.interviews).toHaveLength(1);
    expect(res.body.data.interviews[0]).toMatchObject({ roundName: 'Technical Round 1', interviewTime: '14:30', mode: 'Online' });
  });

  it('rejects invalid interview data', async () => {
    const { token } = await registerUser();
    const res = await createApp(token, { interviews: [{ roundName: 'R1', interviewDate: 'soon', interviewTime: '25:99', mode: 'Telepathy' }] });
    expect(res.status).toBe(400);
    expect(res.body.errors.length).toBeGreaterThanOrEqual(3);
  });

  it('allows clearing the follow-up date and replacing interviews on edit', async () => {
    const { token } = await registerUser();
    const created = await createApp(token, { followUpDate: daysFromNow(3), interviews: [{ roundName: 'HR', interviewDate: daysFromNow(1) }] });
    const res = await api().put(`/api/applications/${created.body.data._id}`).set(auth(token)).send({ followUpDate: '', interviews: [] });
    expect(res.status).toBe(200);
    expect(res.body.data.followUpDate).toBeNull();
    expect(res.body.data.interviews).toHaveLength(0);
  });

  it('dashboard stats match the stored records and are zero for a new user', async () => {
    const { token } = await registerUser();

    const empty = await api().get('/api/dashboard/stats').set(auth(token));
    expect(empty.status).toBe(200);
    expect(empty.body.data.total).toBe(0);
    expect(empty.body.data.byStatus.Applied).toBe(0);

    for (const status of ['Applied', 'Applied', 'Shortlisted', 'Interview', 'Selected', 'Rejected', 'Rejected', 'Withdrawn']) {
      await createApp(token, { status });
    }

    const res = await api().get('/api/dashboard/stats').set(auth(token));
    const d = res.body.data;
    expect(d.total).toBe(8);
    expect(d.inProgress).toBe(4); // Applied x2 + Shortlisted + Interview
    expect(d.interviews).toBe(1);
    expect(d.offers).toBe(1);
    expect(d.rejections).toBe(2);
    expect(d.byStatus).toMatchObject({ Applied: 2, Shortlisted: 1, Interview: 1, Selected: 1, Rejected: 2, Withdrawn: 1, 'Online Assessment': 0 });
    expect(d.recent.length).toBe(5);
    expect(d.distribution.reduce((s, x) => s + x.count, 0)).toBe(8);
  });

  it("dashboard stats only count the current user's records", async () => {
    const a = await registerUser();
    const b = await registerUser({ email: 'b@example.com' });
    await createApp(a.token);
    await createApp(b.token);
    await createApp(b.token);
    const res = await api().get('/api/dashboard/stats').set(auth(a.token));
    expect(res.body.data.total).toBe(1);
  });

  it('upcoming returns future interviews and follow-ups (soonest first) and skips past ones', async () => {
    const { token } = await registerUser();
    await createApp(token, {
      companyName: 'Future Co',
      followUpDate: daysFromNow(7),
      interviews: [
        { roundName: 'Past round', interviewDate: daysFromNow(-3) },
        { roundName: 'Next round', interviewDate: daysFromNow(2), interviewTime: '10:00' },
      ],
    });
    await createApp(token, { companyName: 'Old Co', followUpDate: daysFromNow(-5) });

    const res = await api().get('/api/dashboard/upcoming').set(auth(token));
    expect(res.status).toBe(200);
    const items = res.body.data;
    expect(items.map((i) => `${i.type}:${i.title}`)).toEqual(['interview:Next round', 'follow-up:Follow up']);
    expect(items.every((i) => i.companyName === 'Future Co')).toBe(true);
  });
});
