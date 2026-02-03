// server/routes/products.js
const express = require('express');
const router = express.Router();
const productController = require('../controllers/productController');
// const { authenticate } = require('../middleware/auth'); // Middleware de autenticação

// Rota para obter todos os produtos
router.get('/', productController.getAllProducts);

// Rota para adicionar um novo produto
router.post('/', productController.createProduct);

// Rota para ATUALIZAR um produto existente
router.put('/:id', productController.updateProduct);

// Rota para remover um produto
router.delete('/:id', productController.deleteProduct);

module.exports = router;