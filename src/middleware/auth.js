const jwt = require("jsonwebtoken");


function authenticate(req, res, next) {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return res.status(401).json({
      message: "Authentication token is required"
    });
  }

  const token = authHeader.split(" ")[1];

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.user = decoded;
    next();
  } catch (error) {
    return res.status(401).json({
      message: "Invalid or expired token"
    });
  }
}


function deviceAuth(req, res, next) {
  const deviceKey = req.headers["x-device-key"];

  if (!deviceKey || deviceKey !== process.env.DEVICE_KEY) {
    return res.status(401).json({
      message: "Invalid device key"
    });
  }

  next();
}

module.exports = {
  authenticate,
  deviceAuth
};