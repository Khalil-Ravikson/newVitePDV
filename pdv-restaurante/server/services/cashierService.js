// server/services/cashierService.js
const { pool } = require('../database/db.cjs');
// Importamos o controller para reutilizar a função de gerar o relatório
const reportController = require('../controllers/reportController');

async function closeDay() {
    console.log('[CashierService] Iniciando fechamento de caixa.');

    const client = await pool.connect();
    try {
        await client.query('BEGIN');

        // 1. Gera o relatório do dia usando a função assíncrona do reportController
        const reportData = await reportController.getEndOfDayData();

        if (reportData && reportData.summary) {
            const today = new Date().toISOString().split('T')[0];
            await client.query(
                `INSERT INTO daily_reports (date, revenue, orders) VALUES ($1, $2, $3)`,
                [
                    today,
                    reportData.summary.total_revenue || 0,
                    reportData.summary.total_orders || 0,
                ]
            );
            console.log('[CashierService] Relatório diário salvo com sucesso.');
        }

        // 2. Apaga os registros do dia na ordem correta para não violar as chaves estrangeiras
        await client.query("DELETE FROM payments");
        await client.query("DELETE FROM order_items");
        await client.query("DELETE FROM orders");
        console.log('[CashierService] Registros de vendas do dia foram limpos.');

        // 3. Atualiza o status do caixa
        await client.query("UPDATE system_settings SET value = 'closed' WHERE key = 'cashier_status'");
        console.log('[CashierService] Caixa fechado com sucesso no banco.');

        await client.query('COMMIT');
        return reportData;

    } catch (err) {
        await client.query('ROLLBACK');
        console.error('[CashierService] Erro ao fechar o caixa:', err.message);
        throw err; // Lança o erro para o controller capturar
    } finally {
        client.release();
    }
}

async function openDay() {
    console.log('[CashierService] Abrindo caixa.');
    try {
        await pool.query("UPDATE system_settings SET value = 'open' WHERE key = 'cashier_status'");
        console.log('[CashierService] Caixa aberto com sucesso no banco.');
        return { message: 'Caixa aberto com sucesso!' };
    } catch (err) {
        console.error('[CashierService] Erro ao abrir o caixa:', err.message);
        throw err;
    }
}

module.exports = { closeDay, openDay };