const router = require('express').Router();
const ctrl = require('../controllers/station.controller');
const { authenticateToken, requireAdmin } = require('../middleware/auth.middleware');

// GET /api/stations - any logged-in user
router.get('/', authenticateToken, ctrl.list);

// POST /api/stations - admins only
router.post('/', authenticateToken, requireAdmin, ctrl.create);

module.exports = router;