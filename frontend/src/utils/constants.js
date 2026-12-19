export const JOB_TYPES = ['Internship', 'Full-time', 'Part-time', 'Contract'];

export const STATUSES = [
  'Applied',
  'Shortlisted',
  'Online Assessment',
  'Interview',
  'Selected',
  'Rejected',
  'Withdrawn',
];

export const INTERVIEW_MODES = ['Online', 'Offline'];

// One colour per status, shared by badges and the dashboard chart.
export const STATUS_COLORS = {
  Applied: '#3b82f6',
  Shortlisted: '#8b5cf6',
  'Online Assessment': '#f59e0b',
  Interview: '#06b6d4',
  Selected: '#10b981',
  Rejected: '#ef4444',
  Withdrawn: '#94a3b8',
};

export const SORT_OPTIONS = [
  { value: 'newest', label: 'Newest first' },
  { value: 'oldest', label: 'Oldest first' },
  { value: 'company', label: 'Company name' },
];
