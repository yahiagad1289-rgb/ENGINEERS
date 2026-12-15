const router = require("express").Router();
const { authenticate } = require("../middleware/auth");
const ctrl = require("../controllers/bike.controller");

// GET /api/bikes - logged-in users
router.get("/", authenticate, ctrl.list);

module.exports = router;