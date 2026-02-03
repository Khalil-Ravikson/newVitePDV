// server/controllers/settingsController.js
const axios = require('axios');
const { pool } = require('../database/db.cjs');
// ✅ 1. IMPORTAMOS A LÓGICA REAL DE GERAÇÃO DE RELATÓRIO!
const { getEndOfDayData } = require('./reportController');

exports.generateHistoricReport = async (req, res) => {
  const { date } = req.body;
  if (!date) return res.status(400).json({ message: 'Data é obrigatória.' });

  try {
    // ✅ 2. VERIFICA SE O RELATÓRIO JÁ EXISTE PARA NÃO REFAZER O TRABALHO
    const existingReport = await pool.query('SELECT date FROM daily_reports WHERE date = $1', [date]);
    if (existingReport.rows.length > 0) {
      return res.status(409).json({ message: `O relatório para o dia ${date} já existe no cache.` });
    }

    // ✅ 3. USA A FUNÇÃO IMPORTADA PARA GERAR OS DADOS REAIS
    console.log(`⚙️ Gerando relatório histórico para o dia: ${date}`);
    const reportData = await getEndOfDayData(date);
    
    // ✅ 4. SALVA OS DADOS REAIS NO BANCO
    await pool.query(
      'INSERT INTO daily_reports (date, report_data) VALUES ($1, $2)',
      [date, JSON.stringify(reportData)]
    );
    
    res.status(201).json({ message: `Relatório do dia ${date} gerado e salvo com sucesso.` });
  } catch (err) {
    console.error("❌ Erro ao gerar relatório histórico:", err);
    res.status(500).json({ message: 'Erro ao gerar relatório.' });
  }
};

exports.getSettings = async (req, res) => {
  try {
    const result = await pool.query('SELECT key, value FROM system_settings');
    const settings = {};
    // Converte o resultado do banco (array de {key, value}) em um objeto único
    result.rows.forEach(row => {
      try {
        // Tenta fazer o parse do JSON. Se falhar, usa o valor como string.
        settings[row.key] = JSON.parse(row.value);
      } catch {
        settings[row.key] = row.value;
      }
    });
    res.json(settings);
  } catch (err) {
    console.error("❌ Erro ao carregar configurações:", err);
    res.status(500).json({ message: 'Erro ao carregar configurações.' });
  }
};

exports.updateSettings = async (req, res) => {
  const settings = req.body;
  const client = await pool.connect();
  try {
    await client.query('BEGIN'); // Inicia uma transação

    for (const [key, value] of Object.entries(settings)) {
      // O valor é sempre armazenado como uma string JSON para consistência
      const valueAsString = JSON.stringify(value);
      await client.query(
        `INSERT INTO system_settings (key, value) VALUES ($1, $2)
         ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value`,
        [key, valueAsString]
      );
    }
    
    await client.query('COMMIT'); // Confirma a transação
    res.json({ message: 'Configurações salvas com sucesso.' });
  } catch (err) {
    await client.query('ROLLBACK'); // Desfaz em caso de erro
    console.error("❌ Erro ao salvar configurações:", err);
    res.status(500).json({ message: 'Erro ao salvar configurações.' });
  } finally {
    client.release();
  }
};

exports.testWebhook = async (req, res) => {
  const { url } = req.body;
  if (!url) return res.status(400).json({ message: 'URL do webhook é obrigatória.' });

  try {
    const response = await axios.post(url, {
      test: true,
      message: 'Webhook de teste do PDV funcionando corretamente!',
      timestamp: new Date(),
    });
    res.json({ message: `Webhook respondeu com status ${response.status}.` });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: `Falha ao enviar webhook: ${err.message}` });
  }
};