const router = require('express').Router();
const ctrl = require('../controllers/report.controller');
const { authenticateToken, requireAdmin } = require('../middleware/auth.middleware');

router.get('/stats', authenticateToken, requireAdmin, ctrl.stats);
router.get('/users', authenticateToken, requireAdmin, ctrl.users);
router.get('/rentals', authenticateToken, requireAdmin, ctrl.rentals);

module.exports = router;
