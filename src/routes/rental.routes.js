// Mounted at /api
const router = require('express').Router();
const ctrl = require('../controllers/rental.controller');
const { authenticateToken, authorize } = require('../middleware/auth.middleware');

router.get('/pricing-plans', ctrl.pricingPlans);
router.post('/bikes/:id/unlock', authenticateToken, authorize('rider', 'admin'), ctrl.unlock);
router.post('/rentals/book', authenticateToken, authorize('rider', 'admin'), ctrl.book);
router.get('/rentals/history', authenticateToken, ctrl.history);
router.post('/rentals/:id/start', authenticateToken, ctrl.start);
router.post('/rentals/:id/cancel', authenticateToken, ctrl.cancel);
router.post('/rentals/:id/end', authenticateToken, ctrl.end);

module.exports = router;
