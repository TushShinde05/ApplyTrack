/** Schema-level tests (no database needed): required fields, enums, subdocuments. */
const mongoose = require('mongoose');
const Application = require('../models/Application');
const User = require('../models/User');

// validate() resolves with the ValidationError (or undefined when valid)
const check = async (doc) => {
  try {
    await doc.validate();
  } catch (err) {
    return err;
  }
  return undefined;
};

const valid = () => ({
  userId: new mongoose.Types.ObjectId(),
  companyName: 'Acme',
  jobRole: 'Intern',
  jobType: 'Internship',
  applicationDate: new Date(),
  status: 'Applied',
});

describe('Application schema', () => {
  it('accepts a valid application and applies defaults', async () => {
    const doc = new Application(valid());
    expect(await check(doc)).toBeUndefined();
    expect(doc.interviews).toHaveLength(0);
    expect(doc.followUpDate).toBeNull();
  });

  it.each(['companyName', 'jobRole', 'jobType', 'applicationDate', 'userId'])('requires %s', async (field) => {
    const data = valid();
    delete data[field];
    const err = await check(new Application(data));
    expect(err.errors[field]).toBeDefined();
  });

  it('rejects an invalid status', async () => {
    const err = await check(new Application({ ...valid(), status: 'Ghosted' }));
    expect(err.errors.status).toBeDefined();
  });

  it('rejects an invalid job type', async () => {
    const err = await check(new Application({ ...valid(), jobType: 'Gig' }));
    expect(err.errors.jobType).toBeDefined();
  });

  it('validates interview subdocuments', async () => {
    const err = await check(new Application({ ...valid(), interviews: [{ roundName: '', mode: 'Telepathy' }] }));
    expect(err.errors['interviews.0.roundName']).toBeDefined();
    expect(err.errors['interviews.0.interviewDate']).toBeDefined();
    expect(err.errors['interviews.0.mode']).toBeDefined();
  });
});

describe('User schema', () => {
  it('requires name, email and password', async () => {
    const err = await check(new User({}));
    expect(Object.keys(err.errors).sort()).toEqual(['email', 'name', 'password']);
  });

  it('lowercases email and hides the password in JSON', () => {
    const user = new User({ name: 'T', email: 'T@Example.COM', password: 'secret1' });
    expect(user.email).toBe('t@example.com');
    expect(user.toJSON().password).toBeUndefined();
  });
});
