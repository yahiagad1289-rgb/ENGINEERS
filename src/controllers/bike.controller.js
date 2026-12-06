
const bikeService = require("../services/bike.service");

// GET /api/bikes
async function getBikes(req, res, next) {
  try {
    const bikes = await bikeService.getBikes(req.query);
    res.status(200).json(bikes);
  } catch (error) {
    next(error);
  }
}

// POST /api/bikes
async function createBike(req, res, next) {
  try {
    const bike = await bikeService.createBike(req.body);
    res.status(201).json(bike);
  } catch (error) {
    next(error);
  }
}

// PATCH /api/bikes/:id/status
async function updateBikeStatus(req, res, next) {
  try {
    const bike = await bikeService.updateBikeStatus(
      req.params.id,
      req.body.status
    );

    res.status(200).json(bike);
  } catch (error) {
    next(error);
  }
}

module.exports = {
  getBikes,
  createBike,
  updateBikeStatus
};
