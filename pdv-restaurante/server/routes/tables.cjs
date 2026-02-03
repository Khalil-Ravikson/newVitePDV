// server/routes/tables.js
const express = require('express');
const router = express.Router();
const tableController = require('../controllers/tableController');
// const { authenticate } = require('../middleware/auth'); // Middleware de autenticação (se for usar)

// Rota para obter todas as mesas
router.get('/', tableController.getAllTables);

// Rota para adicionar uma nova mesa (protegida)
router.post('/', tableController.createTable);

// Rota para remover uma mesa (protegida)
router.delete('/:id', tableController.deleteTable);
// Rota para atualizar uma mesa (protegida)
router.put('/:id', tableController.updateTable); // Adicione esta linha
module.exports = router;