const router = require('express').Router();
const ctrl = require('../controllers/station.controller');
const { authenticate, authorize } = require('../middleware/auth');


router.get('/', authenticate, ctrl.list);


router.post('/', authenticate, authorize('admin'), ctrl.create);

module.exports = router;