const router = require('express').Router();
const { register, login, getMe, updateMe, deleteMe } = require('../controllers/authController');
const { protect } = require('../middleware/authMiddleware');
const validate = require('../middleware/validate');
const { registerRules, loginRules, updateProfileRules, deleteAccountRules } = require('../middleware/validators');

router.post('/register', registerRules, validate, register);
router.post('/login', loginRules, validate, login);
router.get('/me', protect, getMe);
router.put('/me', protect, updateProfileRules, validate, updateMe);
router.delete('/me', protect, deleteAccountRules, validate, deleteMe);

module.exports = router;
