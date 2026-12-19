const JOB_TYPES = ['Internship', 'Full-time', 'Part-time', 'Contract'];

const STATUSES = [
  'Applied',
  'Shortlisted',
  'Online Assessment',
  'Interview',
  'Selected',
  'Rejected',
  'Withdrawn',
];

// Statuses that mean "still in the pipeline" on the dashboard.
const IN_PROGRESS_STATUSES = ['Applied', 'Shortlisted', 'Online Assessment', 'Interview'];

const INTERVIEW_MODES = ['Online', 'Offline'];

module.exports = { JOB_TYPES, STATUSES, IN_PROGRESS_STATUSES, INTERVIEW_MODES };
