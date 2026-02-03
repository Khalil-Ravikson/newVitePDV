// client/src/pages/ReportsView.jsx
import React, { useState } from 'react';
import api from '../services/api';
import EndOfDayReportModal from '../components/EndOfDayReportModal';
import FeedbackModal from '../components/FeedbackModal';

function ReportsView() {
  const [activeTab, setActiveTab] = useState('weekly');
  const [reportData, setReportData] = useState(null);
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0]);
  const [loading, setLoading] = useState(false);
  const [showModal, setShowModal] = useState(false);
  const [feedback, setFeedback] = useState({ show: false, message: '', isError: false });

  const fetchReport = async () => {
    setLoading(true);
    setReportData(null);
    try {
      let response;
      if (activeTab === 'daily') {
        // Busca um relatório salvo
        response = await api.get(`/reports/end-of-day?date=${selectedDate}`);
        if (!response.data || !response.data.summary) {
          setFeedback({ show: true, message: 'Nenhum fechamento salvo para esta data foi encontrado.', isError: true });
          return;
        }
        setReportData(response.data);
        setShowModal(true);
      } else if (activeTab === 'weekly') {
        // Busca o resumo da semana
        response = await api.get(`/reports/last-week?date=${selectedDate}`);
        setReportData(response.data);
      }
    } catch (err) {
      setFeedback({ show: true, message: 'Falha ao gerar relatório. Verifique o servidor.', isError: true });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div>
      <EndOfDayReportModal show={showModal} data={reportData} onClose={() => setShowModal(false)} />
      <FeedbackModal {...feedback} onClose={() => setFeedback({ show: false, message: '', isError: false })} />

      <h1 className="h2">Relatórios Gerenciais</h1>
      <ul className="nav nav-tabs mb-3">
        <li className="nav-item">
            <button className={`nav-link ${activeTab === 'weekly' ? 'active' : ''}`} onClick={() => { setActiveTab('weekly'); setReportData(null); }}>
                Resumo Semanal
            </button>
        </li>
        <li className="nav-item">
            <button className={`nav-link ${activeTab === 'daily' ? 'active' : ''}`} onClick={() => { setActiveTab('daily'); setReportData(null); }}>
                Consultar Fechamento Salvo
            </button>
        </li>
      </ul>
      
      <div className="row align-items-end mb-4 bg-dark p-3 rounded">
        <div className="col-md-4">
            <label className="form-label">
                {activeTab === 'weekly' ? "Vendas da semana até a data:" : "Consultar o dia:"}
            </label>
            <input type="date" className="form-control" value={selectedDate} onChange={(e) => setSelectedDate(e.target.value)} />
        </div>
        <div className="col-md-4 d-flex align-items-end">
          <button className="btn btn-primary w-100" onClick={fetchReport} disabled={loading}>
            {loading ? 'Gerando...' : 'Gerar Relatório'}
          </button>
        </div>
      </div>
      
      <div className="tab-content">
        {loading && <p className="text-center">Carregando...</p>}
        {activeTab === 'weekly' && reportData && (
             <table className="table table-dark table-striped">
                <thead><tr><th>Data da Venda</th><th>Nº de Pedidos</th><th>Faturamento (R$)</th></tr></thead>
                <tbody>
                  {reportData.length > 0 ? reportData.map(row => (
                    <tr key={row.sale_date}>
                      <td>{new Date(row.sale_date).toLocaleDateString('pt-BR', {timeZone: 'UTC'})}</td>
                      <td>{row.orders_count}</td>
                      <td>{parseFloat(row.total_revenue).toFixed(2)}</td>
                    </tr>
                  )) : (
                    <tr><td colSpan="3" className="text-center text-secondary">Nenhuma venda encontrada no período.</td></tr>
                  )}
                </tbody>
            </table>
        )}
      </div>
    </div>
  );
}
export default ReportsView;