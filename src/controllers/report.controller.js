const reportService = require('../services/report.service');

exports.createReport = async (req, res) => {
  try {
    const { bike_id, description } = req.body;

    if (!bike_id || !description || description.trim() === '') {
      return res.status(400).json({ message: 'bike_id and description are required' });
    }

    if (!(await reportService.bikeExists(bike_id))) {
      return res.status(404).json({ message: 'Bike not found' });
    }

    const report = await reportService.createReport(req.user.id, bike_id, description.trim());
    res.status(201).json(report);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
};

exports.getAllReports = async (req, res) => {
  try {
    res.json(await reportService.getAllReports());
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
};

exports.getAdminStats = async (req, res) => {
  try {
    res.json(await reportService.getAdminStats());
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
};