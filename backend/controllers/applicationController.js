const Application = require('../models/Application');
const ApiError = require('../utils/ApiError');

const ok = (res, status, message, data, extra = {}) =>
  res.status(status).json({ success: true, message, data, ...extra });

// Fields a client is allowed to set. userId, _id and timestamps are never accepted.
const ALLOWED_FIELDS = [
  'companyName', 'jobRole', 'jobType', 'location', 'jobDescription', 'jobUrl', 'salary',
  'applicationDate', 'status', 'recruiterName', 'recruiterEmail', 'interviews',
  'followUpDate', 'notes',
];

const pickFields = (body) => {
  const data = {};
  for (const key of ALLOWED_FIELDS) {
    if (body[key] === undefined) continue;
    data[key] = body[key];
  }
  // An emptied date field clears the value.
  if (data.followUpDate === '') data.followUpDate = null;
  if (Array.isArray(data.interviews)) {
    // Never let the client dictate subdocument _ids.
    data.interviews = data.interviews.map(({ _id, ...rest }) => rest);
  }
  return data;
};

const escapeRegex = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const SORTS = {
  newest: { applicationDate: -1, createdAt: -1 },
  oldest: { applicationDate: 1, createdAt: 1 },
  company: { companyName: 1 },
};

// Looks up an application owned by the current user, or throws 404.
// (404 rather than 403 so we do not reveal that another user's record exists.)
const findOwned = async (id, userId) => {
  const application = await Application.findOne({ _id: id, userId });
  if (!application) throw new ApiError(404, 'Application not found');
  return application;
};

// POST /api/applications
const createApplication = async (req, res) => {
  const application = await Application.create({ ...pickFields(req.body), userId: req.user._id });
  ok(res, 201, 'Application created successfully', application);
};

// GET /api/applications?search=&status=&jobType=&dateFrom=&dateTo=&sort=
const getApplications = async (req, res) => {
  // Repeated query params (?status=a&status=b) arrive as arrays; only accept plain strings.
  const str = (v) => (typeof v === 'string' ? v : undefined);
  const search = str(req.query.search);
  const status = str(req.query.status);
  const jobType = str(req.query.jobType);
  const dateFrom = str(req.query.dateFrom);
  const dateTo = str(req.query.dateTo);
  const sort = str(req.query.sort) || 'newest';
  const filter = { userId: req.user._id };

  if (search && search.trim()) {
    const rx = new RegExp(escapeRegex(search.trim()), 'i');
    filter.$or = [{ companyName: rx }, { jobRole: rx }];
  }
  if (status) filter.status = status;
  if (jobType) filter.jobType = jobType;
  if (dateFrom || dateTo) {
    filter.applicationDate = {};
    if (dateFrom) filter.applicationDate.$gte = new Date(dateFrom);
    if (dateTo) {
      // Make dateTo inclusive of the whole day when only a date is given.
      const end = new Date(dateTo);
      if (/^\d{4}-\d{2}-\d{2}$/.test(dateTo)) end.setUTCHours(23, 59, 59, 999);
      filter.applicationDate.$lte = end;
    }
  }

  const applications = await Application.find(filter).sort(SORTS[sort] || SORTS.newest);
  ok(res, 200, 'Applications fetched successfully', applications, { count: applications.length });
};

// GET /api/applications/:id
const getApplication = async (req, res) => {
  const application = await findOwned(req.params.id, req.user._id);
  ok(res, 200, 'Application fetched successfully', application);
};

// PUT /api/applications/:id
const updateApplication = async (req, res) => {
  const application = await findOwned(req.params.id, req.user._id);
  application.set(pickFields(req.body));
  await application.save(); // runs schema validators
  ok(res, 200, 'Application updated successfully', application);
};

// PATCH /api/applications/:id/status
const updateStatus = async (req, res) => {
  const application = await findOwned(req.params.id, req.user._id);
  application.status = req.body.status;
  await application.save();
  ok(res, 200, 'Status updated successfully', application);
};

// DELETE /api/applications/:id
const deleteApplication = async (req, res) => {
  const application = await findOwned(req.params.id, req.user._id);
  await application.deleteOne();
  ok(res, 200, 'Application deleted successfully', { _id: application._id });
};

module.exports = {
  createApplication,
  getApplications,
  getApplication,
  updateApplication,
  updateStatus,
  deleteApplication,
};
