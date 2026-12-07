const router = require('express').Router();
const { authenticateToken, requireAdmin } = require('../middleware/auth.middleware');
const ctrl = require('../controllers/report.controller');

router.post('/', authenticateToken, ctrl.createReport);
router.get('/', authenticateToken, requireAdmin, ctrl.getAllReports);

module.exports = router;
