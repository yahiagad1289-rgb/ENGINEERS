
const express = require("express");
const cors = require("cors");
require("dotenv").config();

const { updateLocation, getLocation } = require("./services/location.service");
const deviceAuth = require("./middleware/deviceAuth");
const locationAuth = require("./middleware/locationAuth");

const app = express();

app.use(cors());
app.use(express.json());

// Rental routes
const rentalRoutes = require("./routes/rental.routes");
app.use("/api", rentalRoutes);

// Root test
app.get("/", (req, res) => {
  res.send("Smart Bike Rental API is running!");
});

// Update bike GPS location
app.post("/api/bikes/:id/location", deviceAuth, async (req, res) => {
  const { id } = req.params;
  const { lat, lng } = req.body || {};

  if (
    !Number.isFinite(lat) ||
    !Number.isFinite(lng) ||
    lat < -90 || lat > 90 ||
    lng < -180 || lng > 180
  ) {
    return res.status(400).json({
      message: "Invalid latitude or longitude"
    });
  }

  try {
    const result = await updateLocation(id, lat, lng);

    if (result.rows.length === 0) {
      return res.status(404).json({
        message: "Bike not found"
      });
    }

    res.json({
      message: "Location updated successfully",
      bike: result.rows[0]
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({
      message: "Server error"
    });
  }
});

// Get bike GPS location
app.get("/api/bikes/:id/location", locationAuth, async (req, res) => {
  const { id } = req.params;

  try {
    const result = await getLocation(id);

    if (result.rows.length === 0) {
      return res.status(404).json({
        message: "Bike not found"
      });
    }

    res.json(result.rows[0]);
  } catch (error) {
    console.error(error);
    res.status(500).json({
      message: "Server error"
    });
  }
});

// Authentication routes
const authRoutes = require("./routes/auth.routes");
app.use("/api/auth", authRoutes);

// Station routes
const stationRoutes = require("./routes/station.routes");
app.use("/api/stations", stationRoutes);

// Bike routes
const bikeRoutes = require("./routes/bike.routes");
app.use("/api/bikes", bikeRoutes);

// Reports and admin routes
app.use("/api/reports", require("./routes/report.routes"));
app.use("/api/admin", require("./routes/admin.routes"));

const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
