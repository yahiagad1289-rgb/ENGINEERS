const router = require('express').Router();
const ctrl = require('../controllers/bike.controller');
const deviceAuth = require('../middleware/deviceAuth');
const { authenticateToken, requireAdmin } = require('../middleware/auth.middleware');

router.get('/', ctrl.list);
router.get('/:id/lock-status', deviceAuth, ctrl.lockStatus);   // polled by the bike's lock
router.get('/:id', ctrl.getById);
router.post('/', authenticateToken, requireAdmin, ctrl.create);
router.patch('/:id', authenticateToken, requireAdmin, ctrl.update);
router.patch('/:id/status', authenticateToken, requireAdmin, ctrl.updateStatus);
router.delete('/:id', authenticateToken, requireAdmin, ctrl.remove);

module.exports = router;
