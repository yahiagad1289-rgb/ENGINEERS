const router = require('express').Router();
const auth = require('../middleware/auth');
const requireAdmin = require('../middleware/admin');
const ctrl = require('../controllers/report.controller');

router.get('/stats', auth, requireAdmin, ctrl.getAdminStats);

module.exports = router;