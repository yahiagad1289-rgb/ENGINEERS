const router = require('express').Router();
const { authenticateToken, requireAdmin } = require('../middleware/auth.middleware');
const ctrl = require('../controllers/report.controller');

router.get('/stats', authenticateToken, requireAdmin, ctrl.getAdminStats);

module.exports = router;
