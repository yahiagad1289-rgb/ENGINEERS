const express = require("express");
const router = express.Router();

const rentalController = require("../controllers/rental.controller");
const { authenticate, deviceAuth } = require("../middleware/auth");


router.post(
  "/bikes/:id/unlock",
  authenticate,
  rentalController.unlockBike
);


router.get(
  "/bikes/:id/lock-status",
  deviceAuth,
  rentalController.getLockStatus
);


router.post(
  "/rentals/:id/end",
  authenticate,
  rentalController.endRental
);

module.exports = router;