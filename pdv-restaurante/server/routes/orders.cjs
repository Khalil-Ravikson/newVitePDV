// server/routes/orders.js
const express = require('express');
const router = express.Router();
const orderController = require('../controllers/orderController');

// Rota para criar um novo pedido (comanda)
router.post('/', orderController.createOrder);

// Rota para processar o pagamento de um pedido
router.post('/:id/payment', orderController.processPayment);
router.delete('/:id/cancel', orderController.cancelOrder); // Adicione esta linha
router.get('/', orderController.getOrders);
router.get('/:id', orderController.getOrderDetails);
router.post('/:id/items', orderController.addItemToOrder);
router.post('/:id/finalize', orderController.finalizeOrder);
router.put('/:id', orderController.updateOrder); // Nova rota para atualizar o pedido
router.delete('/:id/cancel', orderController.cancelOrder);
module.exports = router;