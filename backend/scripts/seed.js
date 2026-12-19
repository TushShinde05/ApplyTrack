/**
 * Optional demo data: creates demo@applytrack.dev / demo1234 with sample applications.
 * Usage: npm run seed   (re-running replaces the demo user's data)
 */
require('dotenv').config();
const mongoose = require('mongoose');
const connectDB = require('../config/db');
const User = require('../models/User');
const Application = require('../models/Application');

const day = (offset) => {
  const d = new Date();
  d.setUTCHours(0, 0, 0, 0);
  d.setUTCDate(d.getUTCDate() + offset);
  return d;
};

const SAMPLES = [
  { companyName: 'Google', jobRole: 'Software Engineer Intern', jobType: 'Internship', location: 'Bengaluru', status: 'Interview', applicationDate: day(-20), salary: '1 LPM',
    recruiterName: 'Anita Rao', recruiterEmail: 'anita@example.com', jobUrl: 'https://careers.google.com',
    interviews: [{ roundName: 'Technical Round 1', interviewDate: day(2), interviewTime: '15:00', mode: 'Online', meetingLink: 'https://meet.google.com/demo-link', notes: 'DSA + system design basics' }],
    followUpDate: day(6), notes: 'Referred by a senior.' },
  { companyName: 'Frigga Cloud Labs', jobRole: 'Software Developer Intern', jobType: 'Internship', location: 'Remote', status: 'Online Assessment', applicationDate: day(-5), followUpDate: day(3), notes: 'MERN assignment due in 72 hours.' },
  { companyName: 'Quantiphi', jobRole: 'Test Automation Intern', jobType: 'Internship', location: 'Mumbai', status: 'Shortlisted', applicationDate: day(-12) },
  { companyName: 'Infosys', jobRole: 'Systems Engineer', jobType: 'Full-time', location: 'Pune', status: 'Selected', applicationDate: day(-40), salary: '4.5 LPA' },
  { companyName: 'Zoho', jobRole: 'Member Technical Staff', jobType: 'Full-time', location: 'Chennai', status: 'Rejected', applicationDate: day(-35) },
  { companyName: 'Startup X', jobRole: 'Backend Developer', jobType: 'Contract', location: 'Remote', status: 'Applied', applicationDate: day(-1) },
  { companyName: 'Acme Corp', jobRole: 'Java Developer', jobType: 'Full-time', location: 'Hyderabad', status: 'Withdrawn', applicationDate: day(-28) },
];

(async () => {
  try {
    await connectDB();
    // Remove any previous demo account together with its applications.
    const old = await User.findOne({ email: 'demo@applytrack.dev' });
    if (old) {
      await Application.deleteMany({ userId: old._id });
      await old.deleteOne();
    }

    const user = await User.create({ name: 'Demo User', email: 'demo@applytrack.dev', password: 'demo1234' });
    await Application.insertMany(SAMPLES.map((s) => ({ ...s, userId: user._id })));
    console.log(`Seeded ${SAMPLES.length} applications. Log in with demo@applytrack.dev / demo1234`);
  } catch (err) {
    console.error('Seed failed:', err.message);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
})();
