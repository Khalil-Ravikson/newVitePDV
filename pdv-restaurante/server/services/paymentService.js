// server/services/paymentService.js
const { pool } = require('../database/db.cjs');

async function processPaymentForOrder(orderId, paymentDetails) {
  const { payment_method, service_fee = 0, cover_charge = 0 } = paymentDetails;
  console.log(`[PaymentService] Iniciando pagamento para Pedido ID: ${orderId}`);

  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    const orderResult = await client.query(
        "SELECT total, table_id FROM orders WHERE id = $1 AND payment_status = 'pending' FOR UPDATE",
        [orderId]
    );
    if (orderResult.rows.length === 0) {
      throw new Error('Pedido não encontrado ou já foi pago.');
    }
    const order = orderResult.rows[0];

    const finalAmount = parseFloat(order.total) + parseFloat(service_fee) + parseFloat(cover_charge);

    await client.query(
        "UPDATE orders SET payment_method = $1, payment_status = 'paid', status = 'closed', updated_at = NOW() WHERE id = $2",
        [payment_method, orderId]
    );
      
    const transaction_id = `${payment_method.toUpperCase()}_TXN_${Date.now()}`;
    await client.query(
        "INSERT INTO payments (order_id, amount, payment_method, status, transaction_id) VALUES ($1, $2, $3, 'approved', $4)",
        [orderId, finalAmount, payment_method, transaction_id]
    );
      
    await client.query("UPDATE tables SET status = 'available' WHERE id = $1", [order.table_id]);

    await client.query('COMMIT');
    console.log(`[PaymentService] Transação concluída com sucesso.`);
    return { message: 'Pagamento processado com sucesso!', transaction_id };

  } catch (err) {
    await client.query('ROLLBACK');
    console.error("[PaymentService] Erro no processamento:", err);
    throw err;
  } finally {
    client.release();
  }
}

async function processQuickSale(saleDetails) {
  const { items, payment_method } = saleDetails;
  console.log('[PaymentService] Iniciando Venda Rápida.');

  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    const tableResult = await client.query("SELECT id FROM tables WHERE number = 'Balcão'");
    if (tableResult.rows.length === 0) throw new Error("Mesa 'Balcão' não encontrada.");
    const balconyTableId = tableResult.rows[0].id;

    const orderResult = await client.query(
      "INSERT INTO orders (table_id, status, payment_method, payment_status, created_at) VALUES ($1, 'closed', $2, 'paid', NOW()) RETURNING id",
      [balconyTableId, payment_method]
    );
    const orderId = orderResult.rows[0].id;
    let total = 0;

    for (const item of items) {
      const productResult = await client.query("SELECT quantity FROM products WHERE id = $1 FOR UPDATE", [item.product_id]);
      if (productResult.rows.length === 0) throw new Error(`Produto com ID ${item.product_id} não encontrado.`);
      if (productResult.rows[0].quantity < item.quantity) {
        throw new Error(`Estoque insuficiente para o produto ID ${item.product_id}`);
      }

      await client.query(
        "INSERT INTO order_items (order_id, product_id, quantity, price) VALUES ($1, $2, $3, $4)",
        [orderId, item.product_id, item.quantity, item.price]
      );
      await client.query(
        "UPDATE products SET quantity = quantity - $1 WHERE id = $2",
        [item.quantity, item.product_id]
      );
      total += item.price * item.quantity;
    }

    await client.query("UPDATE orders SET total = $1 WHERE id = $2", [total.toFixed(2), orderId]);
    
    const transaction_id = `QS_TXN_${Date.now()}`;
    await client.query(
      "INSERT INTO payments (order_id, amount, payment_method, status, transaction_id) VALUES ($1, $2, $3, 'approved', $4)",
      [orderId, total, payment_method, transaction_id]
    );
    
    await client.query('COMMIT');
    console.log(`[PaymentService] Venda Rápida (Pedido ID ${orderId}) concluída.`);
    return { message: 'Venda rápida finalizada com sucesso!', order_id: orderId, transaction_id };

  } catch(err) {
    await client.query('ROLLBACK');
    console.error("[PaymentService] Erro na Venda Rápida:", err);
    throw err;
  } finally {
    client.release();
  }
}

module.exports = {
  processPaymentForOrder,
  processQuickSale,
};