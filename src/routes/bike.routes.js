
const express = require("express");
const router = express.Router();

const bikeController = require("../controllers/bike.controller");

// Get all bikes, with optional filters
router.get("/", bikeController.getBikes);

// Add a new bike
router.post("/", bikeController.createBike);

// Update a bike's status
router.patch("/:id/status", bikeController.updateBikeStatus);

module.exports = router;
