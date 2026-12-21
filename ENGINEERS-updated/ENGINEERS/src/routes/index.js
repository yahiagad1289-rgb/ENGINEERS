// Every router is mounted here, so app.js only needs: app.use('/api', routes)
const router = require('express').Router();

router.use('/auth', require('./auth.routes'));
router.use('/users', require('./user.routes'));
router.use('/stations', require('./station.routes'));
router.use('/bikes', require('./bike.routes'));
router.use('/bikes', require('./location.routes'));     // /bikes/:id/location
router.use('/', require('./rental.routes'));            // /bikes/:id/unlock, /rentals/:id/end, /rentals/history
router.use('/reports', require('./report.routes'));
router.use('/admin', require('./admin.routes'));

module.exports = router;
