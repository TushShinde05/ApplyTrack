const Application = require('../models/Application');
const { STATUSES, IN_PROGRESS_STATUSES } = require('../utils/constants');

const ok = (res, message, data) => res.status(200).json({ success: true, message, data });

const startOfToday = () => {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  return d;
};

// GET /api/dashboard/stats  - every number is computed from the user's stored records.
const getStats = async (req, res) => {
  const userId = req.user._id;

  const [grouped, recent] = await Promise.all([
    Application.aggregate([
      { $match: { userId } },
      { $group: { _id: '$status', count: { $sum: 1 } } },
    ]),
    Application.find({ userId }).sort({ createdAt: -1 }).limit(5),
  ]);

  // Zero-fill so the UI always gets every status.
  const byStatus = Object.fromEntries(STATUSES.map((s) => [s, 0]));
  grouped.forEach(({ _id, count }) => { byStatus[_id] = count; });

  const total = Object.values(byStatus).reduce((a, b) => a + b, 0);
  const inProgress = IN_PROGRESS_STATUSES.reduce((sum, s) => sum + byStatus[s], 0);

  ok(res, 'Dashboard statistics fetched', {
    total,
    inProgress,
    interviews: byStatus.Interview,
    offers: byStatus.Selected,
    rejections: byStatus.Rejected,
    byStatus,
    distribution: STATUSES.map((status) => ({ status, count: byStatus[status] })),
    recent,
  });
};

// GET /api/dashboard/upcoming - future interviews and follow-ups, soonest first.
const getUpcoming = async (req, res) => {
  const from = startOfToday();

  const applications = await Application.find({
    userId: req.user._id,
    $or: [{ 'interviews.interviewDate': { $gte: from } }, { followUpDate: { $gte: from } }],
  });

  const items = [];
  applications.forEach((app) => {
    const base = { applicationId: app._id, companyName: app.companyName, jobRole: app.jobRole };

    app.interviews.forEach((iv) => {
      if (iv.interviewDate >= from) {
        items.push({
          ...base,
          type: 'interview',
          title: iv.roundName,
          date: iv.interviewDate,
          time: iv.interviewTime,
          mode: iv.mode,
          meetingLink: iv.meetingLink,
        });
      }
    });

    if (app.followUpDate && app.followUpDate >= from) {
      items.push({ ...base, type: 'follow-up', title: 'Follow up', date: app.followUpDate });
    }
  });

  items.sort((a, b) => a.date - b.date || (a.time || '').localeCompare(b.time || ''));
  ok(res, 'Upcoming events fetched', items.slice(0, 20));
};

module.exports = { getStats, getUpcoming };
