// server/routes/quickSale.js
const express = require('express');
const router = express.Router();
const quickSaleController = require('../controllers/quickSaleController');

router.post('/checkout', quickSaleController.processQuickSale);

module.exports = router;