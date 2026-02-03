// server/routes/cashier.js
const express = require('express');
const router = express.Router();
const cashierController = require('../controllers/cashierController');

router.get('/status', cashierController.getCashierStatus);
router.post('/open', cashierController.openCashier);
router.post('/close', cashierController.closeCashier);

module.exports = router;