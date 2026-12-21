const router = require('express').Router();
const ctrl = require('../controllers/report.controller');
const { authenticateToken, requireAdmin } = require('../middleware/auth.middleware');

router.post('/', authenticateToken, ctrl.create);
router.get('/', authenticateToken, requireAdmin, ctrl.list);

module.exports = router;
