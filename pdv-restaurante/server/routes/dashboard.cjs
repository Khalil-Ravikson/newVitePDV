// server/routes/dashboard.js
const express = require('express');
const router = express.Router();
const dashboardController = require('../controllers/dashboardController');

// Rota principal do dashboard
// GET /api/dashboard
router.get('/', dashboardController.getDashboardData);

module.exports = router;