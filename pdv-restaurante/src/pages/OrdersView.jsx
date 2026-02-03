// client/src/pages/OrdersView.jsx
import React from 'react';
import { useState, useEffect } from 'react';
import { CSVLink } from 'react-csv';
import { Modal, Button, Form, InputGroup, Row, Col, ListGroup, Spinner } from 'react-bootstrap';
import api from '../services/api';
import eventService from '../services/eventService';
import FeedbackModal from '../components/FeedbackModal';

// -----------------------------------------------------------------------------
// MODAL DE DETALHES E PAGAMENTO
// -----------------------------------------------------------------------------
function OrderDetailsModal({ show, orderId, onClose, onPaymentSuccess }) {
  const [details, setDetails] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [serviceFee, setServiceFee] = useState('10'); // Padrão 10%
  const [coverCharge, setCoverCharge] = useState('0');
  const [amountPaid, setAmountPaid] = useState('');
  const [splitCount, setSplitCount] = useState(1);
  const [feedback, setFeedback] = useState({ show: false, message: '', isError: false });
  
  useEffect(() => {
    if (show && orderId) {
      setIsLoading(true);
      api.get(`/orders/${orderId}`)
        .then(res => setDetails(res.data))
        .catch(err => console.error("Erro ao buscar detalhes:", err))
        .finally(() => setIsLoading(false));
    } else {
      setDetails(null); // Limpa os detalhes ao fechar
    }
  }, [show, orderId]);

  const calculateGrandTotal = () => {
    if (!details) return 0;
    const total = parseFloat(details.total);
    const serviceAmount = total * (parseFloat(serviceFee) / 100 || 0);
    const coverAmount = parseFloat(coverCharge) || 0;
    return total + serviceAmount + coverAmount;
  };

  const grandTotal = calculateGrandTotal();
  const changeDue = (parseFloat(amountPaid) || 0) - grandTotal;
  const splitAmount = splitCount > 0 ? grandTotal / splitCount : grandTotal;
  
  const handlePayment = async (payment_method) => {
    if (payment_method === 'cash' && (!amountPaid || parseFloat(amountPaid) < grandTotal)) {
      setFeedback({ show: true, message: 'O valor pago em dinheiro deve ser maior ou igual ao total.', isError: true });
      return;
    }
    
    // Simulação para PIX e Cartão
    if (['pix', 'card'].includes(payment_method)) {
      setFeedback({ show: true, message: `Aguardando implementação da maquininha/API de ${payment_method}.`, isError: true });
      return;
    }

    try {
      const payload = {
        payment_method,
        service_fee: parseFloat(serviceFee) || 0,
        cover_charge: parseFloat(coverCharge) || 0,
      };
      await api.post(`/orders/${orderId}/payment`, payload);
      onPaymentSuccess('Pagamento registrado com sucesso!');
    } catch(err) {
      setFeedback({ show: true, message: `Erro no pagamento: ${err.response?.data?.details || err.message}`, isError: true });
    }
  }

  return (
    <Modal show={show} onHide={onClose} size="lg" backdrop="static">
      <Modal.Header closeButton>
        <Modal.Title>Finalizar Comanda - {details?.table_number || '...'}</Modal.Title>
      </Modal.Header>
      <Modal.Body>
        {isLoading || !details ? <div className="text-center"><Spinner animation="border" /></div> : (
          <>
            <ListGroup variant="flush" className="mb-3">
              {details.items.map(item => (
                <ListGroup.Item key={item.id} className="d-flex justify-content-between">
                  <span>{item.quantity}x {item.product_name}</span>
                  <strong>R$ {(parseFloat(item.price) * item.quantity).toFixed(2)}</strong>
                </ListGroup.Item>))}
            </ListGroup>
            <hr/>
            <Row>
              <Col md={6}><Form.Label>Taxa de Serviço (%)</Form.Label><Form.Control type="number" value={serviceFee} onChange={e => setServiceFee(e.target.value)} /></Col>
              <Col md={6}><Form.Label>Couvert/Apresentação (R$)</Form.Label><Form.Control type="number" value={coverCharge} onChange={e => setCoverCharge(e.target.value)} /></Col>
            </Row>
            <hr/>
            <h5 className="text-end text-muted">Subtotal: R$ {parseFloat(details.total).toFixed(2)}</h5>
            <h3 className="text-end">Total Geral: <span className="text-success">R$ {grandTotal.toFixed(2)}</span></h3>
            <hr/>
            <Row className="align-items-center">
              <Col xs={7}>
                <InputGroup>
                  <InputGroup.Text>Dividir para</InputGroup.Text>
                  <Form.Control type="number" value={splitCount} onChange={e => setSplitCount(Math.max(1, parseInt(e.target.value) || 1))} min="1"/>
                  <InputGroup.Text>pessoa(s)</InputGroup.Text>
                </InputGroup>
              </Col>
              <Col xs={5}><h5 className="text-end mb-0"><span className="text-warning">R$ {splitAmount.toFixed(2)}</span><small className="text-secondary d-block">por pessoa</small></h5></Col>
            </Row>
            <hr/>
            <Row className="align-items-end">
              <Col md={4}><Form.Label>Valor Pago (Dinheiro)</Form.Label><Form.Control type="number" value={amountPaid} onChange={e => setAmountPaid(e.target.value)} /></Col>
              <Col md={4}><h5 className="mb-2">Troco: <span className="text-info">R$ {changeDue > 0 ? changeDue.toFixed(2) : '0.00'}</span></h5></Col>
              <Col md={4} className="d-grid"><Button variant="secondary" onClick={() => handlePayment('cash')}>Confirmar Pagamento</Button></Col>
            </Row>
          </>
        )}
      </Modal.Body>
      <Modal.Footer className="justify-content-start">
        <Button variant="primary" onClick={() => handlePayment('pix')}>Pagar com PIX</Button>
        <Button variant="info" onClick={() => handlePayment('card')}>Pagar com Cartão</Button>
      </Modal.Footer>
      
      <FeedbackModal show={feedback.show} message={feedback.message} isError={feedback.isError} onClose={() => setFeedback({ show: false, message: '', isError: false })} />
    </Modal>
  );
}

// -----------------------------------------------------------------------------
// COMPONENTE PRINCIPAL DA PÁGINA
// -----------------------------------------------------------------------------
function OrdersView() {
  const [activeOrders, setActiveOrders] = useState([]);
  const [selectedOrderId, setSelectedOrderId] = useState(null);
  const [feedbackModal, setFeedbackModal] = useState({ show: false, message: '', isError: false });

  const fetchActiveOrders = () => {
    api.get('/orders?status=open').then(response => {
      setActiveOrders(response.data);
    }).catch(err => console.error("Falha ao buscar comandas abertas:", err));
  };

  useEffect(() => {
    fetchActiveOrders();
    const handleDataUpdate = () => fetchActiveOrders();
    eventService.on('dataUpdated', handleDataUpdate);
    return () => eventService.remove('dataUpdated', handleDataUpdate);
  }, []);

  const handlePaymentSuccess = (message) => {
    setSelectedOrderId(null); // Fecha o modal
    setFeedbackModal({ show: true, message, isError: false });
    fetchActiveOrders(); // Atualiza a lista de comandas
    eventService.dispatch('dataUpdated'); // Notifica outros componentes
  }
    
  const handleCancelOrder = async (orderId) => {
    if (window.confirm("Tem certeza que deseja cancelar esta comanda? O estoque será devolvido.")) {
      try {
        await api.delete(`/orders/${orderId}/cancel`);
        setFeedbackModal({ show: true, message: 'Comanda cancelada com sucesso!', isError: false });
        fetchActiveOrders();
        eventService.dispatch('dataUpdated');
      } catch (err) {
        setFeedbackModal({ show: true, message: `Erro ao cancelar: ${err.response?.data?.details || err.message}`, isError: true });
      }
    }
  };

  const csvHeaders = [ { label: 'Mesa', key: 'table_number' }, { label: 'Total (R$)', key: 'total' }, { label: 'Data de Abertura', key: 'created_at' }, ];
  const csvData = activeOrders.map(order => ({ ...order, created_at: new Date(order.created_at).toLocaleString('pt-BR') }));

  return (
    <div>
      <div className="d-flex justify-content-between align-items-center mb-4">
        <h1 className="h2">Comandas Abertas</h1>
        {activeOrders.length > 0 && (
            <CSVLink data={csvData} headers={csvHeaders} filename={"comandas_abertas.csv"} className="btn btn-success">
            Exportar para CSV
            </CSVLink>
        )}
      </div>

      <ListGroup>
        {activeOrders.length > 0 ? activeOrders.map(order => (
          <ListGroup.Item key={order.id} action>
            <div className="d-flex w-100 justify-content-between">
              <h5 className="mb-1">{order.table_number}</h5>
              <small className="text-muted">Aberta há: {Math.round((new Date() - new Date(order.created_at)) / 60000)} min</small>
            </div>
            <p className="mb-1">Total Parcial: <strong className="text-success">R$ {parseFloat(order.total).toFixed(2)}</strong></p>
            <Button size="sm" variant="outline-info" className="mt-2 me-2" onClick={() => setSelectedOrderId(order.id)}>Ver / Pagar</Button>
            <Button size="sm" variant="outline-danger" className="mt-2" onClick={() => handleCancelOrder(order.id)}>Cancelar Comanda</Button>
          </ListGroup.Item>
        )) : <p className="text-muted">Nenhuma comanda aberta no momento.</p>}
      </ListGroup>
      
      <OrderDetailsModal show={!!selectedOrderId} orderId={selectedOrderId} onClose={() => setSelectedOrderId(null)} onPaymentSuccess={handlePaymentSuccess} />
      
      <FeedbackModal show={feedbackModal.show} message={feedbackModal.message} isError={feedbackModal.isError} onClose={() => setFeedbackModal({ show: false, message: '', isError: false })} />
    </div>
  );
}

export default OrdersView;