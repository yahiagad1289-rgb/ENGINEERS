function deviceAuth(req, res, next) {
  const deviceKey = req.headers["x-device-key"];

  if (
    !process.env.DEVICE_KEY ||
    !deviceKey ||
    deviceKey !== process.env.DEVICE_KEY
  ) {
    return res.status(401).json({
      message: "Unauthorized device"
    });
  }

  next();
}

module.exports = deviceAuth;