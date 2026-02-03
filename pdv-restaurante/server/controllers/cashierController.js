const { pool } = require('../database/db.cjs');
// Garante que estamos usando a função de gerar relatório do controller correto
const { getEndOfDayData } = require('./reportController');

// Obtém o status atual do caixa (aberto/fechado)
exports.getCashierStatus = async (req, res) => {
    try {
        const result = await pool.query("SELECT value FROM system_settings WHERE key = 'cashier_status'");
        const status = result.rows.length > 0 ? result.rows[0].value : '{"status":"closed"}';
        res.json(JSON.parse(status));
    } catch (err) {
        res.status(500).json({ error: 'Erro ao buscar status do caixa.' });
    }
};

// Abre o caixa para iniciar as vendas do dia
exports.openCashier = async (req, res) => {
    try {
        const status = { status: 'open', open_time: new Date().toISOString() };
        await pool.query(
            "INSERT INTO system_settings (key, value) VALUES ('cashier_status', $1) ON CONFLICT (key) DO UPDATE SET value = $1",
            [JSON.stringify(status)]
        );
        res.json({ message: 'Caixa aberto com sucesso!', status });
    } catch (err) {
        res.status(500).json({ error: 'Erro ao abrir o caixa.' });
    }
};

// FECHA O CAIXA: A AÇÃO MAIS IMPORTANTE!
exports.closeCashier = async (req, res) => {
    try {
        // 1. Gera o relatório completo do dia de hoje
        const reportData = await getEndOfDayData(new Date());

        // 2. Salva o relatório permanentemente na tabela 'daily_reports'
        await pool.query(
            `INSERT INTO daily_reports (date, report_data) VALUES ($1, $2)
             ON CONFLICT (date) DO UPDATE SET report_data = EXCLUDED.report_data`,
            [reportData.report_date, JSON.stringify(reportData)]
        );
        console.log(`💾 Relatório do dia ${reportData.report_date} salvo com sucesso no banco de dados.`);

        // 3. Atualiza o status do sistema para "fechado"
        const status = { status: 'closed', close_time: new Date().toISOString() };
        await pool.query(
            "UPDATE system_settings SET value = $1 WHERE key = 'cashier_status'",
            [JSON.stringify(status)]
        );
        
        // ✅ PONTO CRÍTICO: Responde para o front-end com os dados do relatório gerado.
        // É esta resposta que o Dashboard vai usar para mostrar o modal.
        res.json(reportData);
    } catch (err) {
        console.error("❌ Erro ao fechar o caixa:", err);
        res.status(500).json({ error: 'Erro ao fechar o caixa.' });
    }
};
