// Mounted at /api, so the full paths are:
//   POST /api/bikes/:id/unlock     (riders only)
//   POST /api/rentals/:id/end
//   GET  /api/rentals/history
const router = require('express').Router();
const ctrl = require('../controllers/rental.controller');
const { authenticateToken, authorize } = require('../middleware/auth.middleware');

router.post('/bikes/:id/unlock', authenticateToken, authorize('rider'), ctrl.unlock);
router.get('/rentals/history', authenticateToken, ctrl.history);
router.post('/rentals/:id/end', authenticateToken, ctrl.end);

module.exports = router;
