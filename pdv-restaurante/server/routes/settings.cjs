const express = require('express');
const router = express.Router();
const settingsController = require('../controllers/settingsController');

// Obter configurações atuais
router.get('/', settingsController.getSettings);
// Geração de relatório histórico
router.post('/generate-historic-report', settingsController.generateHistoricReport);

// Atualização das configurações do sistema
router.post('/update', settingsController.updateSettings);

// Teste de webhook
router.post('/test-webhook', settingsController.testWebhook);

module.exports = router;
