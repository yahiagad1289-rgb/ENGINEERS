// Mounted at /api/bikes
const router = require('express').Router();
const ctrl = require('../controllers/location.controller');
const deviceAuth = require('../middleware/deviceAuth');
const { authenticateToken } = require('../middleware/auth.middleware');

router.post('/:id/location', deviceAuth, ctrl.update);          // called by the bike's GPS device
router.get('/:id/location', authenticateToken, ctrl.get);      // called by logged-in users

module.exports = router;
