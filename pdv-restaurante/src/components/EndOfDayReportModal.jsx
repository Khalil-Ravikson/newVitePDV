// client/src/components/EndOfDayReportModal.jsx
import React from 'react';
import { CSVLink } from 'react-csv';
import { Modal, Button } from 'react-bootstrap'; // ✅ Imports

function EndOfDayReportModal({ show, data, onClose }) {
    if (!data || !data.summary ) return null;

    const totalRevenue = parseFloat(data.summary.total_revenue) || 0;

    const csvData = [
        { A: "RELATÓRIO DE FECHAMENTO DO DIA", B: data.report_date }, { A: "" },
        { A: "RESUMO GERAL" },
        { A: "Faturamento Total (R$)", B: totalRevenue.toFixed(2) },
        { A: "Total de Pedidos Pagos", B: data.summary.total_orders }, { A: "" },
        { A: "VENDAS POR FORMA DE PAGAMENTO" },
        ...data.paymentMethods.map(pm => ({ A: pm.payment_method, B: `R$ ${(parseFloat(pm.revenue) || 0).toFixed(2)} (${pm.count} vendas)` })), { A: "" },
        { A: "PRODUTOS MAIS VENDIDOS" },
        ...data.topProducts.map(p => ({ A: p.name, B: `${p.total_sold} unidades` }))
    ];

    return (
        <Modal show={show} onHide={onClose} centered>
            <Modal.Header closeButton>
                <Modal.Title>Fechamento do Dia - {new Date(data.report_date).toLocaleDateString('pt-BR', {timeZone:'UTC'})}</Modal.Title>
                    {data.from_cache !== undefined && (
                    <span className={`badge ms-3 ${data.from_cache ? 'bg-success' : 'bg-info'}`}>
                        {data.from_cache ? '⚡ Cache' : '📊 Em tempo real'} 
                    </span>
                     )}
            </Modal.Header>
            <Modal.Body>
                <h5>Resumo Geral</h5>
                <p><strong>Faturamento Total:</strong> <span className="text-success">R$ {totalRevenue.toFixed(2)}</span></p>
                <p><strong>Total de Pedidos Pagos:</strong> {data.summary.total_orders}</p>
                <hr/>
                <h5>Vendas por Pagamento</h5>
                <ul className="list-unstyled">
                    {data.paymentMethods.map(pm => (
                        <li key={pm.payment_method}><strong>{pm.payment_method}:</strong> R$ {(parseFloat(pm.revenue) || 0).toFixed(2)} ({pm.count} vendas)</li>
                    ))}
                </ul>
                <hr/>
                 <h5>Produtos Mais Vendidos</h5>
                <ul className="list-unstyled">
                    {data.topProducts.map(p => (
                        <li key={p.name}><strong>{p.name}:</strong> {p.total_sold} unidades</li>
                    ))}
                </ul>
            </Modal.Body>
            <Modal.Footer>
                <CSVLink
                    data={csvData}
                    filename={`fechamento_dia_${data.report_date}.csv`}
                    className="btn btn-success"
                    target="_blank"
                >
                    <i className="bi bi-download me-2"></i>Salvar Relatório (CSV)
                </CSVLink>
                <Button variant="secondary" onClick={onClose}>Fechar</Button>
            </Modal.Footer>
        </Modal>
    );
}

export default EndOfDayReportModal;