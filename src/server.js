const express = require("express");
require("dotenv").config();

const app = express();

app.use(express.json());
const bikeRoutes = require("./routes/bike.routes");
app.use("/api/bikes", bikeRoutes);

app.get("/", (req, res) => {
  res.send("Smart Bike Rental API is running!");
});

const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});