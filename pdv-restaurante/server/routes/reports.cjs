const express = require('express');
const router = express.Router();
const reportController = require('../controllers/reportController');

// Rota para o relatório de vendas
// Exemplo de uso: GET /api/reports/sales?startDate=2025-09-20&endDate=2025-09-21
router.get('/sales', reportController.getSalesReport);

// Rota para o relatório de produtos mais vendidos
// Exemplo de uso: GET /api/reports/top-products?limit=5
router.get('/top-products', reportController.getTopProductsReport);

// Rota para o relatório de inventário/estoque
// Exemplo de uso: GET /api/reports/inventory
router.get('/inventory', reportController.getInventoryReport);

// ✅ CORREÇÃO: Mude de .post para .get para corresponder ao front-end
router.get('/end-of-day', reportController.generateEndOfDayReport);

router.get('/last-week', reportController.getLastWeekReport); // Adicione esta linha
module.exports = router;