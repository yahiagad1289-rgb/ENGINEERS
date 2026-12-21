const router = require('express').Router();
const ctrl = require('../controllers/user.controller');
const { authenticateToken } = require('../middleware/auth.middleware');

// All user endpoints need a valid JWT
router.use(authenticateToken);

router.get('/me', ctrl.getMe);
router.patch('/me', ctrl.updateMe);
router.get('/me/stats', ctrl.getMyStats);

module.exports = router;
