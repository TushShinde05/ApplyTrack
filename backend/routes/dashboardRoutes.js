const router = require('express').Router();
const { getStats, getUpcoming } = require('../controllers/dashboardController');
const { protect } = require('../middleware/authMiddleware');

router.use(protect);

router.get('/stats', getStats);
router.get('/upcoming', getUpcoming);

module.exports = router;
