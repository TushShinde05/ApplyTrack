// Frontend validation mirrors the backend rules for fast feedback.
// The backend remains the source of truth.

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export const isValidEmail = (value) => EMAIL_RE.test(String(value).trim());

export const isValidUrl = (value) => {
  try {
    const url = new URL(String(value).trim());
    return url.protocol === 'http:' || url.protocol === 'https:';
  } catch {
    return false;
  }
};

export const isValidDate = (value) => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(value))) return false;
  const d = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === value;
};

const isValidTime = (value) => /^([01]\d|2[0-3]):[0-5]\d$/.test(String(value));

export const validateRegister = ({ name, email, password }) => {
  const errors = {};
  if (!name || !name.trim()) errors.name = 'Name is required';
  if (!email || !isValidEmail(email)) errors.email = 'A valid email is required';
  if (!password || password.length < 6) errors.password = 'Password must be at least 6 characters';
  return errors;
};

export const validateLogin = ({ email, password }) => {
  const errors = {};
  if (!email || !isValidEmail(email)) errors.email = 'A valid email is required';
  if (!password) errors.password = 'Password is required';
  return errors;
};

export const validateApplication = (v) => {
  const errors = {};
  if (!v.companyName || !v.companyName.trim()) errors.companyName = 'Company name is required';
  if (!v.jobRole || !v.jobRole.trim()) errors.jobRole = 'Job role is required';
  if (!v.jobType) errors.jobType = 'Select a job type';
  if (!v.applicationDate) errors.applicationDate = 'Application date is required';
  else if (!isValidDate(v.applicationDate)) errors.applicationDate = 'Enter a valid date';
  if (!v.status) errors.status = 'Select a status';
  if (v.jobUrl && !isValidUrl(v.jobUrl)) errors.jobUrl = 'Enter a valid URL starting with http:// or https://';
  if (v.recruiterEmail && !isValidEmail(v.recruiterEmail)) errors.recruiterEmail = 'Enter a valid email address';
  if (v.followUpDate && !isValidDate(v.followUpDate)) errors.followUpDate = 'Enter a valid date';
  return errors;
};

export const validateInterview = (v) => {
  const errors = {};
  if (!v.roundName || !v.roundName.trim()) errors.roundName = 'Round name is required';
  if (!v.interviewDate) errors.interviewDate = 'Interview date is required';
  else if (!isValidDate(v.interviewDate)) errors.interviewDate = 'Enter a valid date';
  if (v.interviewTime && !isValidTime(v.interviewTime)) errors.interviewTime = 'Use HH:mm format';
  if (v.meetingLink && !isValidUrl(v.meetingLink)) errors.meetingLink = 'Enter a valid URL starting with http:// or https://';
  return errors;
};

export const hasErrors = (errors) => Object.keys(errors).length > 0;
