const router = require('express').Router();
const ctrl = require('../controllers/station.controller');
const { authenticateToken, requireAdmin } = require('../middleware/auth.middleware');

// GET /api/stations - public for browsing catalog & station availability
router.get('/', ctrl.list);

// Admin station management
router.post('/', authenticateToken, requireAdmin, ctrl.create);
router.patch('/:id', authenticateToken, requireAdmin, ctrl.update);
router.delete('/:id', authenticateToken, requireAdmin, ctrl.remove);

module.exports = router;
