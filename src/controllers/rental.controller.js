
const rentalService = require("../services/rental.service");


async function unlockBike(req, res) {
  try {
    const bikeId = req.params.id;
    const { qr_code, pricing_plan_id } = req.body;
const rider_id = req.user.user_id;
if (!bikeId || !qr_code || !pricing_plan_id) {
  return res.status(400).json({
    message: "Bike ID, QR code, and pricing plan ID are required"
  });
}

    const result = await rentalService.unlockBike(
      bikeId,
      qr_code,
      rider_id,
      pricing_plan_id
    );

    res.status(201).json({
  message: "Bike unlocked and rental started successfully",
  rental: result,
  lock: {
    command: "UNLOCK"
  }
});
  } catch (error) {
    res.status(error.statusCode || 500).json({
      message: error.message
    });
  }
}


async function endRental(req, res) {
  try {
    const rentalId = req.params.id;
    const riderId = req.user.user_id;
    const { end_station_id } = req.body;
    if (!end_station_id) {
  return res.status(400).json({
    message: "Return station ID is required"
  });
}

    const result = await rentalService.endRental(
  rentalId,
  riderId,
  end_station_id
);
   res.status(200).json({
  message: "Rental ended successfully",
  rental: result,
  lock: {
    command: "LOCK"
  }
});
  } catch (error) {
    res.status(error.statusCode || 500).json({
      message: error.message
    });
  }
}
async function getLockStatus(req, res) {
  try {
    const bikeId = req.params.id;

    const result = await rentalService.getLockStatus(bikeId);

    res.status(200).json({
      message: "Lock status retrieved successfully",
      lock: result
    });
  } catch (error) {
    res.status(error.statusCode || 500).json({
      message: error.message
    });
  }
}
module.exports = {
  unlockBike,
  endRental,
  getLockStatus
};
