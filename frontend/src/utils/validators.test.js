import { describe, expect, it } from 'vitest';
import {
  hasErrors, isValidDate, isValidEmail, isValidUrl,
  validateApplication, validateInterview, validateLogin, validateRegister,
} from './validators';

const validApp = {
  companyName: 'Google', jobRole: 'Intern', jobType: 'Internship',
  applicationDate: '2026-12-01', status: 'Applied',
};

describe('primitive validators', () => {
  it('validates emails', () => {
    expect(isValidEmail('a@b.com')).toBe(true);
    expect(isValidEmail('a@b')).toBe(false);
    expect(isValidEmail('not an email')).toBe(false);
  });

  it('validates http(s) URLs only', () => {
    expect(isValidUrl('https://example.com/job')).toBe(true);
    expect(isValidUrl('example.com')).toBe(false);
    expect(isValidUrl('javascript:alert(1)')).toBe(false);
  });

  it('validates real calendar dates', () => {
    expect(isValidDate('2026-12-31')).toBe(true);
    expect(isValidDate('2026-02-30')).toBe(false);
    expect(isValidDate('31/12/2026')).toBe(false);
  });
});

describe('validateApplication', () => {
  it('accepts a valid application', () => {
    expect(hasErrors(validateApplication(validApp))).toBe(false);
  });

  it('requires company name and job role', () => {
    const errors = validateApplication({ ...validApp, companyName: '  ', jobRole: '' });
    expect(errors.companyName).toBe('Company name is required');
    expect(errors.jobRole).toBe('Job role is required');
  });

  it('requires job type, date and status', () => {
    const errors = validateApplication({ ...validApp, jobType: '', applicationDate: '', status: '' });
    expect(Object.keys(errors).sort()).toEqual(['applicationDate', 'jobType', 'status']);
  });

  it('checks optional fields only when provided', () => {
    expect(hasErrors(validateApplication({ ...validApp, jobUrl: '', recruiterEmail: '' }))).toBe(false);
    const errors = validateApplication({ ...validApp, jobUrl: 'nope', recruiterEmail: 'bad', followUpDate: '2026-13-01' });
    expect(Object.keys(errors).sort()).toEqual(['followUpDate', 'jobUrl', 'recruiterEmail']);
  });
});

describe('validateInterview', () => {
  it('requires round name and date', () => {
    const errors = validateInterview({ roundName: '', interviewDate: '' });
    expect(errors.roundName).toBeDefined();
    expect(errors.interviewDate).toBeDefined();
  });

  it('checks time format and meeting link', () => {
    const errors = validateInterview({ roundName: 'R1', interviewDate: '2026-12-20', interviewTime: '25:00', meetingLink: 'zoom' });
    expect(errors.interviewTime).toBeDefined();
    expect(errors.meetingLink).toBeDefined();
    expect(hasErrors(validateInterview({ roundName: 'R1', interviewDate: '2026-12-20', interviewTime: '14:30' }))).toBe(false);
  });
});

describe('auth validators', () => {
  it('validates registration', () => {
    expect(Object.keys(validateRegister({ name: '', email: 'x', password: '123' })).sort()).toEqual(['email', 'name', 'password']);
    expect(hasErrors(validateRegister({ name: 'T', email: 't@x.com', password: 'secret1' }))).toBe(false);
  });

  it('validates login', () => {
    expect(Object.keys(validateLogin({ email: '', password: '' })).sort()).toEqual(['email', 'password']);
  });
});
