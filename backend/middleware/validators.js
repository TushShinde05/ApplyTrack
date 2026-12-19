const { body, param, query } = require('express-validator');
const { JOB_TYPES, STATUSES, INTERVIEW_MODES } = require('../utils/constants');

// Treat "" / null as "not provided" for optional fields.
const optional = { values: 'falsy' };
const urlOptions = { protocols: ['http', 'https'], require_protocol: true };

/* ------------------------------ Auth ------------------------------ */

const registerRules = [
  body('name').isString().withMessage('Name is required').trim().notEmpty().withMessage('Name is required')
    .isLength({ max: 60 }).withMessage('Name cannot exceed 60 characters'),
  body('email').isString().withMessage('A valid email is required').trim().isEmail().withMessage('A valid email is required').normalizeEmail({ gmail_remove_dots: false }),
  body('password').isString().withMessage('Password is required').isLength({ min: 6, max: 72 })
    .withMessage('Password must be between 6 and 72 characters'),
];

const loginRules = [
  body('email').isString().withMessage('A valid email is required').trim().isEmail().withMessage('A valid email is required').normalizeEmail({ gmail_remove_dots: false }),
  body('password').isString().withMessage('Password is required').notEmpty().withMessage('Password is required'),
];

const updateProfileRules = [
  body('name').optional().isString().trim().notEmpty().withMessage('Name cannot be empty')
    .isLength({ max: 60 }).withMessage('Name cannot exceed 60 characters'),
  body('email').optional().isString().trim().isEmail().withMessage('A valid email is required').normalizeEmail({ gmail_remove_dots: false }),
  body('newPassword').optional(optional).isString().isLength({ min: 6, max: 72 })
    .withMessage('New password must be between 6 and 72 characters'),
  body('currentPassword').if(body('newPassword').exists({ values: 'falsy' })).isString().notEmpty()
    .withMessage('Current password is required to set a new password'),
];

const deleteAccountRules = [
  body('password').isString().withMessage('Password is required to delete your account').notEmpty()
    .withMessage('Password is required to delete your account'),
];

/* --------------------------- Applications --------------------------- */

const idParam = [param('id').isMongoId().withMessage('Invalid application id')];

const interviewRules = [
  body('interviews').optional().isArray({ max: 20 }).withMessage('Interviews must be a list of up to 20 rounds'),
  body('interviews.*.roundName').isString().trim().notEmpty().withMessage('Interview round name is required')
    .isLength({ max: 100 }).withMessage('Round name cannot exceed 100 characters'),
  body('interviews.*.interviewDate').isISO8601().withMessage('Interview date must be a valid date'),
  body('interviews.*.interviewTime').optional(optional).matches(/^([01]\d|2[0-3]):[0-5]\d$/)
    .withMessage('Interview time must be in HH:mm format'),
  body('interviews.*.mode').optional(optional).isIn(INTERVIEW_MODES)
    .withMessage(`Interview mode must be one of: ${INTERVIEW_MODES.join(', ')}`),
  body('interviews.*.meetingLink').optional(optional).isURL(urlOptions)
    .withMessage('Meeting link must be a valid URL (include http:// or https://)'),
  body('interviews.*.notes').optional(optional).isString().isLength({ max: 2000 })
    .withMessage('Interview notes cannot exceed 2000 characters'),
];

const optionalFieldRules = [
  body('location').optional(optional).isString().isLength({ max: 120 }).withMessage('Location cannot exceed 120 characters'),
  body('jobDescription').optional(optional).isString().isLength({ max: 5000 }).withMessage('Job description cannot exceed 5000 characters'),
  body('jobUrl').optional(optional).isURL(urlOptions).withMessage('Job URL must be a valid URL (include http:// or https://)'),
  body('salary').optional(optional).isString().isLength({ max: 60 }).withMessage('Salary cannot exceed 60 characters'),
  body('recruiterName').optional(optional).isString().isLength({ max: 100 }).withMessage('Recruiter name cannot exceed 100 characters'),
  body('recruiterEmail').optional(optional).isEmail().withMessage('Recruiter email must be a valid email'),
  body('followUpDate').optional(optional).isISO8601().withMessage('Follow-up date must be a valid date'),
  body('notes').optional(optional).isString().isLength({ max: 5000 }).withMessage('Notes cannot exceed 5000 characters'),
  ...interviewRules,
];

const createApplicationRules = [
  body('companyName').isString().withMessage('Company name is required').trim().notEmpty().withMessage('Company name is required')
    .isLength({ max: 120 }).withMessage('Company name cannot exceed 120 characters'),
  body('jobRole').isString().withMessage('Job role is required').trim().notEmpty().withMessage('Job role is required')
    .isLength({ max: 120 }).withMessage('Job role cannot exceed 120 characters'),
  body('jobType').isIn(JOB_TYPES).withMessage(`Job type must be one of: ${JOB_TYPES.join(', ')}`),
  body('applicationDate').isISO8601().withMessage('Application date is required and must be a valid date'),
  body('status').isIn(STATUSES).withMessage(`Status must be one of: ${STATUSES.join(', ')}`),
  ...optionalFieldRules,
];

// PUT is a partial update: every field is optional, but any provided value must be valid.
const updateApplicationRules = [
  ...idParam,
  body('companyName').optional().isString().trim().notEmpty().withMessage('Company name cannot be empty')
    .isLength({ max: 120 }).withMessage('Company name cannot exceed 120 characters'),
  body('jobRole').optional().isString().trim().notEmpty().withMessage('Job role cannot be empty')
    .isLength({ max: 120 }).withMessage('Job role cannot exceed 120 characters'),
  body('jobType').optional().isIn(JOB_TYPES).withMessage(`Job type must be one of: ${JOB_TYPES.join(', ')}`),
  body('applicationDate').optional().isISO8601().withMessage('Application date must be a valid date'),
  body('status').optional().isIn(STATUSES).withMessage(`Status must be one of: ${STATUSES.join(', ')}`),
  ...optionalFieldRules,
];

const statusRules = [
  ...idParam,
  body('status').isIn(STATUSES).withMessage(`Status must be one of: ${STATUSES.join(', ')}`),
];

const listApplicationRules = [
  query('search').optional().isString().withMessage('Search must be text').isLength({ max: 100 }).withMessage('Search is too long'),
  query('status').optional(optional).isIn(STATUSES).withMessage(`Status must be one of: ${STATUSES.join(', ')}`),
  query('jobType').optional(optional).isIn(JOB_TYPES).withMessage(`Job type must be one of: ${JOB_TYPES.join(', ')}`),
  query('dateFrom').optional(optional).isISO8601().withMessage('dateFrom must be a valid date'),
  query('dateTo').optional(optional).isISO8601().withMessage('dateTo must be a valid date'),
  query('sort').optional(optional).isIn(['newest', 'oldest', 'company']).withMessage('sort must be newest, oldest or company'),
];

module.exports = {
  registerRules,
  loginRules,
  updateProfileRules,
  deleteAccountRules,
  idParam,
  createApplicationRules,
  updateApplicationRules,
  statusRules,
  listApplicationRules,
};
