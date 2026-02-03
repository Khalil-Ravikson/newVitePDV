// server/controllers/orderController.js
const { pool } = require('../database/db.cjs');
const paymentService = require('../services/paymentService');


const getFullOrderDetails = async (orderId, client = pool) => {
    const orderQuery = await client.query(
        `SELECT o.*, t.number as table_number 
         FROM orders o 
         JOIN tables t ON o.table_id = t.id 
         WHERE o.id = $1`, [orderId]
    );
    if (orderQuery.rows.length === 0) return null;

    const itemsQuery = await client.query(
        `SELECT oi.*, p.name as product_name 
         FROM order_items oi 
         JOIN products p ON oi.product_id = p.id 
         WHERE oi.order_id = $1 ORDER BY oi.id`, [orderId]
    );
    
    const order = orderQuery.rows[0];
    order.items = itemsQuery.rows;
    return order;
};
exports.createOrder = async (req, res) => {
    const { table_id } = req.body;
    if (!table_id) {
        return res.status(400).json({ error: 'ID da mesa (table_id) é obrigatório.' });
    }

    const client = await pool.connect();
    try {
        await client.query('BEGIN');

        const orderResult = await client.query(
            "INSERT INTO orders (table_id, status) VALUES ($1, 'open') RETURNING id", 
            [table_id]
        );
        const orderId = orderResult.rows[0].id;

        await client.query("UPDATE tables SET status = 'occupied' WHERE id = $1", [table_id]);
        
        await client.query('COMMIT');
        
        const newCompleteOrder = await getFullOrderDetails(orderId, client);
        res.status(201).json(newCompleteOrder);

    } catch (err) {
        await client.query('ROLLBACK');
        console.error("[ERRO FATAL] Falha ao criar pedido:", err);
        res.status(400).json({ error: 'Falha ao criar o pedido.', details: err.message });
    } finally {
        client.release();
    }
};

// ✅ ADICIONE ESTA NOVA FUNÇÃO AO SEU CONTROLLER
exports.addItemToOrder = async (req, res) => {
    const { id: orderId } = req.params; // ID da comanda vem da URL
    const { product_id, quantity } = req.body; // Dados do item vêm do corpo da requisição

    if (!product_id || !quantity || quantity <= 0) {
        return res.status(400).json({ error: 'ID do produto e quantidade válida são obrigatórios.' });
    }

    const client = await pool.connect();
    try {
        await client.query('BEGIN');

        // 1. Validações importantes
        const order = (await client.query("SELECT status FROM orders WHERE id = $1 FOR UPDATE", [orderId])).rows[0];
        if (!order) throw new Error("Comanda não encontrada.");
        if (order.status !== 'open') throw new Error("Apenas comandas abertas podem receber novos itens.");
        
        const product = (await client.query("SELECT name, price, quantity FROM products WHERE id = $1 FOR UPDATE", [product_id])).rows[0];
        if (!product) throw new Error("Produto não encontrado.");
        if (product.quantity < quantity) throw new Error(`Estoque insuficiente para ${product.name}.`);

        // 2. Insere o novo item na comanda
        await client.query(
            "INSERT INTO order_items (order_id, product_id, quantity, price) VALUES ($1, $2, $3, $4)",
            [orderId, product_id, quantity, product.price]
        );

        // 3. Atualiza o estoque do produto
        await client.query(
            "UPDATE products SET quantity = quantity - $1 WHERE id = $2",
            [quantity, product_id]
        );
        
        // 4. Recalcula e atualiza o total da comanda
        const totalResult = await client.query(
            "SELECT SUM(price * quantity) as new_total FROM order_items WHERE order_id = $1",
            [orderId]
        );
        const newTotal = totalResult.rows[0].new_total;
        await client.query("UPDATE orders SET total = $1, updated_at = NOW() WHERE id = $2", [newTotal, orderId]);

        await client.query('COMMIT');

        // 5. Retorna a comanda COMPLETA e ATUALIZADA para o frontend
        const updatedOrder = await getFullOrderDetails(orderId, client);
        res.status(200).json(updatedOrder);

    } catch (err) {
        await client.query('ROLLBACK');
        console.error("[ERRO FATAL] Falha ao adicionar item:", err);
        res.status(400).json({ error: 'Falha ao adicionar o item.', details: err.message });
    } finally {
        client.release();
    }
};

// ✅ NOVO: Função para editar/atualizar os itens de uma comanda
exports.updateOrder = async (req, res) => {
    const { id: orderId } = req.params;
    const { items } = req.body; // Espera um array completo de itens

    if (!items || !Array.isArray(items)) {
        return res.status(400).json({ error: 'Um array de itens é obrigatório.' });
    }

    const client = await pool.connect();
    try {
        await client.query('BEGIN');

        // 1. Valida se a comanda existe e está aberta
        const orderResult = await client.query("SELECT status FROM orders WHERE id = $1 FOR UPDATE", [orderId]);
        if (orderResult.rows.length === 0) throw new Error("Pedido não encontrado.");
        if (orderResult.rows[0].status !== 'open') throw new Error("Apenas pedidos abertos podem ser editados.");

        // 2. Devolve o estoque dos itens antigos
        const oldItems = await client.query("SELECT product_id, quantity FROM order_items WHERE order_id = $1", [orderId]);
        for (const item of oldItems.rows) {
            await client.query("UPDATE products SET quantity = quantity + $1 WHERE id = $2", [item.quantity, item.product_id]);
        }
        
        // 3. Remove todos os itens antigos da comanda
        await client.query("DELETE FROM order_items WHERE order_id = $1", [orderId]);

        // 4. Verifica o estoque e insere os novos itens
        let newTotal = 0;
        for (const item of items) {
            const product = await client.query("SELECT price, quantity FROM products WHERE id = $1 FOR UPDATE", [item.product_id]);
            if (product.rows[0].quantity < item.quantity) {
                throw new Error(`Estoque insuficiente para o produto ID ${item.product_id}`);
            }
            await client.query(
                "INSERT INTO order_items (order_id, product_id, quantity, price) VALUES ($1, $2, $3, $4)",
                [orderId, item.product_id, item.quantity, product.rows[0].price]
            );
            await client.query("UPDATE products SET quantity = quantity - $1 WHERE id = $2", [item.quantity, item.product_id]);
            newTotal += parseFloat(product.rows[0].price) * item.quantity;
        }

        // 5. Atualiza o total da comanda
        await client.query("UPDATE orders SET total = $1 WHERE id = $2", [newTotal.toFixed(2), orderId]);

        await client.query('COMMIT');

        // 6. Retorna a comanda completa e atualizada
        const updatedOrder = await getFullOrderDetails(orderId, client);
        res.json(updatedOrder);

    } catch (err) {
        await client.query('ROLLBACK');
        console.error("[ERRO FATAL] Falha ao atualizar pedido:", err);
        res.status(400).json({ error: 'Falha ao atualizar o pedido.', details: err.message });
    } finally {
        client.release();
    }
};
exports.getOrders = async (req, res) => {
    const { status } = req.query; // Allows filtering by status, e.g., /api/orders?status=open
    try {
        let query = `
            SELECT o.id, o.status, o.total, o.created_at, 
                   COALESCE(t.number, 'Mesa Deletada') as table_number
            FROM orders o 
            LEFT JOIN tables t ON o.table_id = t.id`;
        const params = [];

        if (status) {
            query += ' WHERE o.status = $1';
            params.push(status);
        }

        query += ' ORDER BY o.created_at DESC';
        const result = await pool.query(query, params);
        res.json(result.rows);
    } catch (err) {
        console.error("ERRO AO BUSCAR COMANDAS:", err);
        res.status(500).json({ error: 'Erro ao buscar comandas.' });
    }
};
exports.getOrderDetails = async (req, res) => {
    const { id } = req.params;
    try {
        const orderResult = await pool.query("SELECT o.*, t.number as table_number FROM orders o JOIN tables t ON o.table_id = t.id WHERE o.id = $1", [id]);
        if (orderResult.rows.length === 0) {
            return res.status(404).json({ error: 'Pedido não encontrado.' });
        }
        const itemsResult = await pool.query("SELECT oi.*, p.name as product_name FROM order_items oi JOIN products p ON oi.product_id = p.id WHERE oi.order_id = $1", [id]);
        res.json({ ...orderResult.rows[0], items: itemsResult.rows });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Erro ao buscar detalhes do pedido.' });
    }
};

exports.finalizeOrder = async (req, res) => {
    const { id: orderId } = req.params;
    const { payment_method } = req.body; // ex: 'pix', 'dinheiro', 'cartao'

    if (!payment_method) {
        return res.status(400).json({ error: 'O método de pagamento é obrigatório.' });
    }

    const client = await pool.connect();
    try {
        await client.query('BEGIN');

        const orderResult = await client.query("SELECT table_id, status FROM orders WHERE id = $1 FOR UPDATE", [orderId]);
        if (orderResult.rows.length === 0) throw new Error("Pedido não encontrado.");
        const order = orderResult.rows[0];
        if (order.status !== 'open') throw new Error("Apenas pedidos abertos podem ser finalizados.");

        // Atualiza a comanda
        await client.query(
            "UPDATE orders SET status = 'closed', payment_status = 'paid', payment_method = $1, updated_at = NOW() WHERE id = $2",
            [payment_method, orderId]
        );

        // Libera a mesa
        await client.query(
            "UPDATE tables SET status = 'available' WHERE id = $1",
            [order.table_id]
        );

        await client.query('COMMIT');

        const finalOrder = await getFullOrderDetails(orderId, client); // Reutiliza sua função auxiliar
        res.json(finalOrder);

    } catch (err) {
        await client.query('ROLLBACK');
        console.error("[ERRO FATAL] Falha ao finalizar pedido:", err);
        res.status(400).json({ error: 'Falha ao finalizar o pedido.', details: err.message });
    } finally {
        client.release();
    }
};

exports.cancelOrder = async (req, res) => {
    const { id: orderId } = req.params;
    console.log(`[LOG] Recebida requisição para cancelar Pedido ID: ${orderId}`);

    const client = await pool.connect();
    try {
        await client.query('BEGIN');

        const orderResult = await client.query("SELECT table_id, status FROM orders WHERE id = $1 FOR UPDATE", [orderId]);
        if (orderResult.rows.length === 0) throw new Error("Pedido não encontrado.");
        const order = orderResult.rows[0];
        if (order.status !== 'open') throw new Error("Apenas pedidos abertos podem ser cancelados.");

        const itemsResult = await client.query("SELECT product_id, quantity FROM order_items WHERE order_id = $1", [orderId]);
        
        for (const item of itemsResult.rows) {
            await client.query("UPDATE products SET quantity = quantity + $1 WHERE id = $2", [item.quantity, item.product_id]);
        }
        console.log(`[LOG] Estoque dos itens do Pedido ID ${orderId} foi devolvido.`);
        
        await client.query("UPDATE orders SET status = 'cancelled', payment_status = 'cancelled' WHERE id = $1", [orderId]);
        await client.query("UPDATE tables SET status = 'available' WHERE id = $1", [order.table_id]);
        console.log(`[LOG] Pedido ID ${orderId} cancelado e mesa liberada.`);
        
        await client.query('COMMIT');
        res.json({ message: 'Pedido cancelado com sucesso!' });

    } catch (err) {
        await client.query('ROLLBACK');
        console.error("[ERRO FATAL] Falha ao cancelar pedido:", err);
        res.status(400).json({ error: 'Falha ao cancelar o pedido.', details: err.message });
    } finally {
        client.release();
    }
};

// As funções que usam services não precisam de alteração
exports.processPayment = async (req, res) => {
    const { id: orderId } = req.params;
    const paymentDetails = req.body;
    try {
        const result = await paymentService.processPaymentForOrder(orderId, paymentDetails);
        res.json(result);
    } catch (err) {
        res.status(400).json({ error: 'Falha ao processar o pagamento.', details: err.message });
    }
};