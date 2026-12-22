const router = require('express').Router();
const ctrl = require('../controllers/report.controller');
const { authenticateToken, requireAdmin } = require('../middleware/auth.middleware');

router.post('/', authenticateToken, ctrl.create);
router.get('/my', authenticateToken, ctrl.listMy);
router.get('/', authenticateToken, requireAdmin, ctrl.list);
router.patch('/:id', authenticateToken, requireAdmin, ctrl.updateStatus);

module.exports = router;
