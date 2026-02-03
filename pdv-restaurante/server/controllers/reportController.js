// server/controllers/reportController.js
const { pool } = require('../database/db.cjs');

const generateReportData = async (date) => {
    const targetDate = date ? new Date(date) : new Date();
    const dateString = targetDate.toISOString().split('T')[0];
    const summaryResult = await pool.query(
        `SELECT COUNT(*) as total_orders, COALESCE(SUM(total), 0) as total_revenue FROM orders WHERE created_at::date = $1 AND payment_status = 'paid'`,
        [dateString]
    );
    const paymentMethodsResult = await pool.query(
        `SELECT payment_method, COUNT(*) as count, SUM(total) as revenue FROM orders WHERE created_at::date = $1 AND payment_status = 'paid' GROUP BY payment_method`,
        [dateString]
    );
    const topProductsResult = await pool.query(`
        SELECT p.name, SUM(oi.quantity) as total_sold 
        FROM order_items oi 
        JOIN products p ON oi.product_id = p.id 
        JOIN orders o ON oi.order_id = o.id 
        WHERE o.created_at::date = $1 AND o.payment_status = 'paid'
        GROUP BY p.id, p.name
        ORDER BY total_sold DESC 
        LIMIT 5`,
        [dateString]
    );
    return {
        report_date: dateString,
        summary: summaryResult.rows[0],
        paymentMethods: paymentMethodsResult.rows,
        topProducts: topProductsResult.rows
    };
};

const generateEndOfDayReport = async (req, res) => {
    try {
        const { date } = req.query;
        const targetDateString = date ? date : new Date().toISOString().split('T')[0];
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        const targetDate = new Date(targetDateString + 'T00:00:00');

        if (targetDate < today) {
            const cachedReport = await pool.query(
                `SELECT report_data FROM daily_reports WHERE date = $1`,
                [targetDateString]
            );
            if (cachedReport.rows.length > 0) {
                console.log(`⚡ Retornando relatório do cache para o dia ${targetDateString}`);
                return res.json({ ...cachedReport.rows[0].report_data, from_cache: true });
            }
            console.log(`💡 Cache para ${targetDateString} não encontrado. Gerando e salvando...`);
            const reportData = await generateReportData(targetDate);
            await pool.query(
                `INSERT INTO daily_reports (date, report_data) VALUES ($1, $2)
                 ON CONFLICT (date) DO UPDATE SET report_data = EXCLUDED.report_data`,
                [targetDateString, JSON.stringify(reportData)]
            );
            return res.json({ ...reportData, from_cache: false });
        }

        console.log(`📊 Gerando relatório em tempo real para o dia de hoje: ${targetDateString}`);
        const report = await generateReportData(new Date());
        res.json({ ...report, from_cache: false });

    } catch(err) {
        console.error("ERRO AO GERAR FECHAMENTO:", err);
        res.status(500).json({ error: 'Falha ao gerar relatório de fechamento.', details: err.message });
    }
};

const getSalesReport = async (req, res) => {
    const { startDate, endDate } = req.query;
    if (!startDate || !endDate) {
        return res.status(400).json({ error: 'Data inicial e final são obrigatórias.' });
    }
    try {
        const query = `
            SELECT created_at::date as date, COUNT(*) as orders, SUM(total) as revenue
            FROM orders 
            WHERE created_at::date BETWEEN $1 AND $2 AND payment_status = 'paid'
            GROUP BY created_at::date ORDER BY date`;
        const result = await pool.query(query, [startDate, endDate]);
        res.json(result.rows);
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Erro ao buscar relatório de vendas.' });
    }
};

const getTopProductsReport = async (req, res) => {
    const { startDate, endDate, limit = 10 } = req.query;
    try {
        let query = `
            SELECT p.name, p.category, SUM(oi.quantity) as total_sold, SUM(oi.quantity * oi.price) as total_revenue
            FROM order_items oi 
            JOIN products p ON oi.product_id = p.id 
            JOIN orders o ON oi.order_id = o.id`;
        const params = [];
        if (startDate && endDate) {
            query += " WHERE o.created_at::date BETWEEN $1 AND $2";
            params.push(startDate, endDate);
        }
        query += ` GROUP BY p.id, p.name, p.category ORDER BY total_sold DESC LIMIT $${params.length + 1}`;
        params.push(parseInt(limit));
        
        const result = await pool.query(query, params);
        res.json(result.rows);
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Erro ao buscar relatório de produtos.' });
    }
};

const getInventoryReport = async (req, res) => {
    try {
        // ✅ CORREÇÃO: Removido o "a" que estava sobrando antes de "(quantity <= min_stock)"
        const query = `
            SELECT name, category, quantity, min_stock,
            (quantity <= min_stock) as is_low_stock
            FROM products 
            ORDER BY is_low_stock DESC, quantity ASC`;
        const result = await pool.query(query);
        res.json(result.rows);
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Erro ao buscar relatório de estoque.' });
    }
};


const getLastWeekReport = async (req, res) => {
    const { date } = req.query;
    const endDate = date ? date : new Date().toISOString().split('T')[0];

    try {
        const query = `
            SELECT created_at::date as sale_date, COUNT(*) as orders_count, SUM(total) as total_revenue
            FROM orders
            WHERE payment_status = 'paid' AND created_at::date BETWEEN ($1::date - INTERVAL '6 days') AND $1::date
            GROUP BY sale_date ORDER BY sale_date DESC;
        `;
        const result = await pool.query(query, [endDate]);
        res.json(result.rows);
    } catch (err) {
        res.status(500).json({ error: 'Erro ao buscar relatório da última semana.' });
    }
};

module.exports = {
    generateEndOfDayReport,
    getSalesReport,
    getTopProductsReport,
    getInventoryReport,
    getLastWeekReport,
    getEndOfDayData: generateReportData
    
};