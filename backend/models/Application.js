const mongoose = require('mongoose');
const { JOB_TYPES, STATUSES, INTERVIEW_MODES } = require('../utils/constants');

const interviewSchema = new mongoose.Schema({
  roundName: { type: String, required: [true, 'Interview round name is required'], trim: true, maxlength: 100 },
  interviewDate: { type: Date, required: [true, 'Interview date is required'] },
  interviewTime: { type: String, trim: true, default: '' }, // "HH:mm"
  mode: {
    type: String,
    enum: { values: INTERVIEW_MODES, message: 'Interview mode must be Online or Offline' },
    default: 'Online',
  },
  meetingLink: { type: String, trim: true, default: '' },
  notes: { type: String, trim: true, maxlength: 2000, default: '' },
});

const applicationSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    companyName: { type: String, required: [true, 'Company name is required'], trim: true, maxlength: 120 },
    jobRole: { type: String, required: [true, 'Job role is required'], trim: true, maxlength: 120 },
    jobType: {
      type: String,
      required: [true, 'Job type is required'],
      enum: { values: JOB_TYPES, message: `Job type must be one of: ${JOB_TYPES.join(', ')}` },
    },
    location: { type: String, trim: true, maxlength: 120, default: '' },
    jobDescription: { type: String, trim: true, maxlength: 5000, default: '' },
    jobUrl: { type: String, trim: true, maxlength: 500, default: '' },
    salary: { type: String, trim: true, maxlength: 60, default: '' },
    applicationDate: { type: Date, required: [true, 'Application date is required'] },
    status: {
      type: String,
      required: [true, 'Status is required'],
      enum: { values: STATUSES, message: `Status must be one of: ${STATUSES.join(', ')}` },
      default: 'Applied',
    },
    recruiterName: { type: String, trim: true, maxlength: 100, default: '' },
    recruiterEmail: { type: String, trim: true, lowercase: true, maxlength: 120, default: '' },
    interviews: { type: [interviewSchema], default: [] },
    followUpDate: { type: Date, default: null },
    notes: { type: String, trim: true, maxlength: 5000, default: '' },
  },
  { timestamps: true }
);

// Common access patterns: a user's list (sorted/filtered) and dashboard queries.
applicationSchema.index({ userId: 1, createdAt: -1 });
applicationSchema.index({ userId: 1, status: 1 });
applicationSchema.index({ userId: 1, applicationDate: -1 });

applicationSchema.set('toJSON', {
  transform: (_doc, ret) => {
    delete ret.__v;
    return ret;
  },
});

module.exports = mongoose.model('Application', applicationSchema);
