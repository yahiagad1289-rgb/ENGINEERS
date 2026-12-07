const express = require("express");
require("dotenv").config();

const app = express();

app.use(express.json());
const rentalRoutes = require("./routes/rental.routes");
app.use("/api", rentalRoutes);

app.get("/", (req, res) => {
  res.send("Smart Bike Rental API is running!");
});

const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});