const express = require("express");
require("dotenv").config();
const pool = require("./config/db");
const app = express();

app.use(express.json());

app.get("/", (req, res) => {
  res.send("Smart Bike Rental API is running!");
});
// Update bike GPS location
app.put("/api/bikes/:id/location", async (req, res) => {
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
    const result = await pool.query(
      `UPDATE bikes
       SET lat = $1, lng = $2,
           location_updated_at = NOW()
       WHERE bike_id = $3
       RETURNING *`,
      [lat, lng, id]
    );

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
const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});

const authRoutes = require('./routes/auth.routes');


app.use(express.json());


app.use('/api/auth', authRoutes);
const stationRoutes = require('./routes/station.routes');
app.use('/api/stations', stationRoutes);