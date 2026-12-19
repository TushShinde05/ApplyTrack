const router = require('express').Router();
const ctrl = require('../controllers/applicationController');
const { protect } = require('../middleware/authMiddleware');
const validate = require('../middleware/validate');
const v = require('../middleware/validators');

router.use(protect); // every application route requires a logged-in user

router.route('/')
  .get(v.listApplicationRules, validate, ctrl.getApplications)
  .post(v.createApplicationRules, validate, ctrl.createApplication);

router.route('/:id')
  .get(v.idParam, validate, ctrl.getApplication)
  .put(v.updateApplicationRules, validate, ctrl.updateApplication)
  .delete(v.idParam, validate, ctrl.deleteApplication);

router.patch('/:id/status', v.statusRules, validate, ctrl.updateStatus);

module.exports = router;
