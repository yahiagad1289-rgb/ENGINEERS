const router = require('express').Router();
const auth = require('../middleware/auth');
const requireAdmin = require('../middleware/admin');
const ctrl = require('../controllers/report.controller');

router.post('/', auth, ctrl.createReport);
router.get('/', auth, requireAdmin, ctrl.getAllReports);

module.exports = router;