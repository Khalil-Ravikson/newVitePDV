const { pool } = require('../database/db.cjs');

exports.getDashboardData = async (req, res) => {
    try {
        // 1. PRIMEIRO, VERIFICAMOS O STATUS ATUAL DO CAIXA
        const cashierStatusResult = await pool.query("SELECT value FROM system_settings WHERE key = 'cashier_status'");
        const cashierInfo = cashierStatusResult.rows.length > 0 
            ? JSON.parse(cashierStatusResult.rows[0].value) 
            : { status: 'closed' };

        // 2. SE O CAIXA ESTIVER FECHADO, RETORNAMOS DADOS ZERADOS IMEDIATAMENTE
        if (cashierInfo.status === 'closed') {
            // Buscamos dados que não dependem das vendas do dia (como estoque baixo)
            const lowStockResult = await pool.query('SELECT name, quantity FROM products WHERE quantity <= min_stock ORDER BY quantity ASC');
            
            return res.json({
                today: { revenue: 0, orders: 0, customers: 0 },
                occupiedTables: 0, // Se o caixa está fechado, nenhuma mesa está ativa
                lowStock: lowStockResult.rows,
                topProducts: [],
                paymentMethods: [],
                cashierStatus: 'closed'
            });
        }

        // 3. SE O CAIXA ESTIVER ABERTO, CALCULAMOS OS DADOS A PARTIR DA HORA DE ABERTURA
        const openTime = cashierInfo.open_time; // Ex: '2025-10-15T10:00:00.000Z'
        
        // As queries agora usam a data de abertura para filtrar apenas as vendas do "dia fiscal" atual
        const todayResult = await pool.query(
            `SELECT 
                COALESCE(SUM(total), 0) as revenue, 
                COUNT(*) as orders
             FROM orders 
             WHERE payment_status = 'paid' AND created_at >= $1`,
            [openTime]
        );

        const occupiedTablesResult = await pool.query("SELECT COUNT(*) FROM tables WHERE status = 'occupied'");
        const lowStockResult = await pool.query('SELECT name, quantity FROM products WHERE quantity <= min_stock ORDER BY quantity ASC');

        const topProductsResult = await pool.query(`
            SELECT p.name, SUM(oi.quantity) as total_sold 
            FROM order_items oi 
            JOIN products p ON oi.product_id = p.id 
            JOIN orders o ON oi.order_id = o.id 
            WHERE o.payment_status = 'paid' AND o.created_at >= $1
            GROUP BY p.name ORDER BY total_sold DESC LIMIT 5`,
            [openTime]
        );
        
        const paymentMethodsResult = await pool.query(`
            SELECT payment_method, SUM(total) as total, COUNT(*) as count 
            FROM orders 
            WHERE payment_status = 'paid' AND created_at >= $1
            GROUP BY payment_method`,
            [openTime]
        );
        
        // Monta o objeto de resposta final
        res.json({
            today: {
                revenue: parseFloat(todayResult.rows[0].revenue),
                orders: parseInt(todayResult.rows[0].orders, 10),
                customers: 0 // Lógica de clientes distintos pode ser adicionada aqui se necessário
            },
            occupiedTables: parseInt(occupiedTablesResult.rows[0].count, 10),
            lowStock: lowStockResult.rows,
            topProducts: topProductsResult.rows,
            paymentMethods: paymentMethodsResult.rows,
            cashierStatus: 'open'
        });

    } catch (err) {
        console.error("❌ Erro ao carregar dados do dashboard:", err);
        res.status(500).json({ error: 'Falha ao carregar dados do dashboard.' });
    }
};
