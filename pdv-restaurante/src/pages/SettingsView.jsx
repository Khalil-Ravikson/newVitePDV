import React, { useState, useEffect } from 'react';
import api from '../services/api';
import FeedbackModal from '../components/FeedbackModal';

function SettingsView() {
  const yesterday = new Date();
  yesterday.setDate(yesterday.getDate() - 1);
  const yesterdayString = yesterday.toISOString().split('T')[0];

  const [selectedDate, setSelectedDate] = useState(yesterdayString);
  const [systemSettings, setSystemSettings] = useState({
    storeName: '',
    timezone: 'America/Sao_Paulo',
    rounding: '0.05',
    offlineMode: false,
    webhookUrl: '',
  });
  const [loading, setLoading] = useState(false);
  const [feedback, setFeedback] = useState({ show: false, message: '', isError: false });

  // 🔹 Novo: Carregar configurações ao abrir a página
  useEffect(() => {
    const loadSettings = async () => {
      try {
        const res = await api.get('/settings');
        setSystemSettings((prev) => ({ ...prev, ...res.data }));
      } catch (err) {
        console.error(err);
        setFeedback({ show: true, message: 'Erro ao carregar configurações.', isError: true });
      }
    };
    loadSettings();
  }, []);

  const handleGenerate = async () => {
    if (!selectedDate) {
      setFeedback({ show: true, message: 'Por favor, selecione uma data.', isError: true });
      return;
    }

    setLoading(true);
    try {
      const response = await api.post('/settings/generate-historic-report', { date: selectedDate });
      setFeedback({ show: true, message: response.data.message, isError: false });
    } catch (err) {
      const errorMessage = err.response?.data?.message || 'Erro desconhecido.';
      setFeedback({ show: true, message: `Falha ao gerar relatório: ${errorMessage}`, isError: true });
    } finally {
      setLoading(false);
    }
  };

  const handleSaveSystemSettings = async () => {
    try {
      await api.post('/settings/update', systemSettings);
      setFeedback({ show: true, message: 'Configurações atualizadas com sucesso!', isError: false });
    } catch (err) {
      setFeedback({ show: true, message: 'Erro ao salvar configurações.', isError: true });
    }
  };

  const handleWebhookTest = async () => {
    try {
      const response = await api.post('/settings/test-webhook', { url: systemSettings.webhookUrl });
      setFeedback({ show: true, message: response.data.message, isError: false });
    } catch (err) {
      const msg = err.response?.data?.message || 'Falha ao testar o webhook.';
      setFeedback({ show: true, message: msg, isError: true });
    }
  };

  return (
    <div>
      <FeedbackModal
        show={feedback.show}
        message={feedback.message}
        isError={feedback.isError}
        onClose={() => setFeedback({ show: false, message: '', isError: false })}
      />

      <h1 className="h2 mb-4">Configurações do Sistema</h1>

      {/* Configurações de Data/Hora */}
      <div className="card bg-dark text-white mb-4">
        <div className="card-header">Configurações de Data e Hora</div>
        <div className="card-body">
          <label className="form-label">Data Atual</label>
          <input
            type="date"
            className="form-control mb-3"
            value={selectedDate}
            onChange={(e) => setSelectedDate(e.target.value)}
          />
          <button
            className="btn btn-primary"
            onClick={handleGenerate}
            disabled={loading}
          >
            {loading ? 'Processando...' : 'Gerar Relatório da Data'}
          </button>
        </div>
      </div>

      {/* Configurações Gerais */}
      <div className="card bg-dark text-white mb-4">
        <div className="card-header">Configurações Gerais do Sistema</div>
        <div className="card-body">
          <div className="row mb-3">
            <div className="col-md-6">
              <label className="form-label">Nome da Loja</label>
              <input
                type="text"
                className="form-control"
                value={systemSettings.storeName}
                onChange={(e) =>
                  setSystemSettings({ ...systemSettings, storeName: e.target.value })
                }
              />
            </div>
            <div className="col-md-6">
              <label className="form-label">Fuso Horário</label>
              <select
                className="form-select"
                value={systemSettings.timezone}
                onChange={(e) =>
                  setSystemSettings({ ...systemSettings, timezone: e.target.value })
                }
              >
                <option value="America/Sao_Paulo">America/Sao_Paulo</option>
                <option value="America/Fortaleza">America/Fortaleza</option>
                <option value="America/Manaus">America/Manaus</option>
              </select>
            </div>
          </div>

          <div className="row mb-3">
            <div className="col-md-4">
              <label className="form-label">Arredondamento (R$)</label>
              <input
                type="number"
                step="0.01"
                className="form-control"
                value={systemSettings.rounding}
                onChange={(e) =>
                  setSystemSettings({ ...systemSettings, rounding: e.target.value })
                }
              />
            </div>
            <div className="col-md-4 d-flex align-items-center">
              <div className="form-check mt-3">
                <input
                  className="form-check-input"
                  type="checkbox"
                  checked={systemSettings.offlineMode}
                  onChange={(e) =>
                    setSystemSettings({ ...systemSettings, offlineMode: e.target.checked })
                  }
                  id="offlineMode"
                />
                <label htmlFor="offlineMode" className="form-check-label">
                  Modo Offline
                </label>
              </div>
            </div>
          </div>

          <button className="btn btn-success" onClick={handleSaveSystemSettings}>
            Salvar Configurações
          </button>
        </div>
      </div>

      {/* Webhook */}
      <div className="card bg-dark text-white">
        <div className="card-header">Webhook de Integração (Testes)</div>
        <div className="card-body">
          <p className="text-secondary">
            Configure um endpoint para testar a comunicação entre o PDV e sistemas externos.
          </p>
          <div className="row mb-3">
            <div className="col-md-8">
              <label className="form-label">URL do Webhook</label>
              <input
                type="text"
                className="form-control"
                placeholder="https://exemplo.com/webhook"
                value={systemSettings.webhookUrl}
                onChange={(e) =>
                  setSystemSettings({ ...systemSettings, webhookUrl: e.target.value })
                }
              />
            </div>
            <div className="col-md-4 d-flex align-items-end">
              <button className="btn btn-warning w-100" onClick={handleWebhookTest}>
                Testar Webhook
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default SettingsView;
