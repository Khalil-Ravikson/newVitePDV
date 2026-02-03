// server/controllers/quickSaleController.js
const paymentService = require('../services/paymentService');

exports.processQuickSale = async (req, res) => {
  const saleDetails = req.body; // { items, payment_method }

  // 1. Validação básica da requisição
  if (!saleDetails.items || saleDetails.items.length === 0 || !saleDetails.payment_method) {
    return res.status(400).json({ error: 'Itens e método de pagamento são obrigatórios.' });
  }

  try {
    // 2. A única responsabilidade do controller é chamar o serviço
    const result = await paymentService.processQuickSale(saleDetails);
    
    // 3. E retornar o resultado de sucesso
    res.status(201).json(result);

  } catch (err) {
    // 4. Se o serviço der erro, o controller apenas o repassa para o frontend
    res.status(400).json({ error: 'Falha ao processar a venda rápida.', details: err.message });
  }
};