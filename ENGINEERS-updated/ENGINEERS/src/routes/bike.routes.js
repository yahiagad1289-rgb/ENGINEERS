const router = require('express').Router();
const ctrl = require('../controllers/bike.controller');
const deviceAuth = require('../middleware/deviceAuth');
const { authenticateToken, requireAdmin } = require('../middleware/auth.middleware');

router.get('/', authenticateToken, ctrl.list);
router.post('/', authenticateToken, requireAdmin, ctrl.create);
router.patch('/:id/status', authenticateToken, requireAdmin, ctrl.updateStatus);
router.get('/:id/lock-status', deviceAuth, ctrl.lockStatus);   // polled by the bike's lock

module.exports = router;
