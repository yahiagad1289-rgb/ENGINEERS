const express = require("express");
require("dotenv").config();

const app = express();

app.use(express.json());

app.get("/", (req, res) => {
  res.send("Smart Bike Rental API is running!");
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