// Person 3: User APIs. Mounted in routes/index.js as router.use('/users', userRoutes)
const router = require('express').Router();
const { authenticateToken: authenticate } = require('../middleware/auth.middleware');
const ctrl = require('../controllers/user.controller');

router.get('/me', authenticate, ctrl.getMe);
router.patch('/me', authenticate, ctrl.updateMe);
router.get('/me/stats', authenticate, ctrl.getMyStats);

module.exports = router;
