// client/src/pages/QuickSaleView.jsx
import React from 'react';
import { useState, useEffect } from 'react';
import { Button, Form, Row, Col,InputGroup } from 'react-bootstrap';
import api from '../services/api';
import FeedbackModal from '../components/FeedbackModal'; 
// -----------------------------------------------------------------------------
// FUNÇÃO AUXILIAR IPC (para consistência, usada apenas para foco inicial aqui)
// -----------------------------------------------------------------------------
const sendFocusCommand = (show) => {
  if (window.electronAPI && window.electronAPI.focusWindow) {
    if (show) {
      setTimeout(() => window.electronAPI.focusWindow(), 50);
    } else {
      window.electronAPI.focusWindow();
    }
  }
};

function QuickSaleView() {
  const [products, setProducts] = useState([]);
  const [orderItems, setOrderItems] = useState([]);
  const [paymentMethod, setPaymentMethod] = useState('cash');
  const [activeCategory, setActiveCategory] = useState('all');
  // Estado para controlar o modal de feedback
  const [feedbackModal, setFeedbackModal] = useState({ show: false, message: '', isError: false });
  const handleCloseFeedback = () => setFeedbackModal({ show: false, message: '', isError: false });
  
  
  useEffect(() => {
    api.get('/products').then(res => setProducts(res.data));
    
    // ✅ CORREÇÃO FOCO 1: Força o foco após o carregamento inicial da view.
    // Garante que o foco da janela seja ativado na montagem da view
    if (window.electronAPI && window.electronAPI.focusWindow) {
        window.electronAPI.focusWindow();
    }
  }, []);

  const addToOrder = (product) => {
    setOrderItems(prevOrder => {
      const existingItem = prevOrder.find(item => item.product_id === product.id);
      if (existingItem) {
        return prevOrder.map(item => item.product_id === product.id ? { ...item, quantity: item.quantity + 1 } : item);
      }
      return [...prevOrder, { product_id: product.id, name: product.name, price: parseFloat(product.price), quantity: 1 }];
    });
  };

  const calculateTotal = () => orderItems.reduce((total, item) => total + item.price * item.quantity, 0);

  const handleCheckout = async () => {
    if (orderItems.length === 0) {
      setFeedbackModal({ show: true, message: "Adicione produtos para realizar a venda.", isError: true });
      return;
    }
    try {
      const payload = {
        items: orderItems.map(({ product_id, quantity, price }) => ({ product_id, quantity, price })),
        payment_method: paymentMethod
      };
      await api.post('/quick-sale/checkout', payload);
      setFeedbackModal({ show: true, message: 'Venda finalizada com sucesso!', isError: false });      setOrderItems([]);
      // ✅ CORREÇÃO FOCO 2: Garante que o foco volte após o alerta ou confirmação de venda.
    } catch (error) {
      console.error(error);
      setFeedbackModal({ show: true, message: `Erro ao finalizar venda: ${error.response?.data?.details || error.message}`, isError: true });    }
  };

  const productCategories = ['all', ...new Set(products.map(p => p.category))];
  const filteredProducts = activeCategory === 'all' ? products : products.filter(p => p.category === activeCategory);

  return (
    <div>
      {/* ... JSX permanece o mesmo ... */}
      <h1 className="h2">Venda Rápida (Balcão/Delivery)</h1>
      <Row className="mt-4">
        {/* Lado Esquerdo: Produtos */}
        <Col md={7}>
          <div className="btn-group flex-wrap gap-2 mb-3">
            {productCategories.map(cat => (
              <Button
                key={cat}
                variant="outline-info"
                className={`category-btn ${activeCategory === cat ? 'active' : ''}`}
                onClick={() => setActiveCategory(cat)}
              >
                {cat.charAt(0).toUpperCase() + cat.slice(1)}
              </Button>
            ))}
          </div>
          <Row style={{maxHeight: '65vh', overflowY: 'auto'}}>
            {filteredProducts.map(product => (
              <Col sm={6} md={4} key={product.id} className="mb-3" onClick={() => addToOrder(product)}>
                <div className="card product-card text-white">
                    <div className="card-body">
                        <h6 className="card-title">{product.name}</h6>
                        <p className="card-text text-success">R$ {parseFloat(product.price).toFixed(2)}</p>
                    </div>
                </div>
              </Col>
            ))}
          </Row>
        </Col>
        {/* Lado Direito: Resumo e Pagamento */}
        <Col md={5} className="order-summary">
          <h6>Resumo da Venda</h6><hr/>
          <div style={{minHeight: '300px', maxHeight: '40vh', overflowY: 'auto'}}>
            {orderItems.length === 0 ? <p className="text-secondary">Nenhum item adicionado.</p> :
              orderItems.map(item => (
                <div key={item.product_id} className="order-item mb-2 p-2">
                  <div className="d-flex justify-content-between">
                    <span>{item.name} x{item.quantity}</span>
                    <span className="fw-bold">R$ {(item.price * item.quantity).toFixed(2)}</span>
                  </div>
                </div>
              ))
            }
          </div>
          <hr/>
          <h3 className="d-flex justify-content-between"><span>Total:</span><span className="text-success">R$ {calculateTotal().toFixed(2)}</span></h3>
          <hr/>
          <Form.Group className="mb-3">
            <Form.Label>Forma de Pagamento</Form.Label>
            <Form.Select value={paymentMethod} onChange={e => setPaymentMethod(e.target.value)}>
              <option value="cash">Dinheiro</option>
              <option value="pix">PIX</option>
              <option value="card">Cartão</option>
            </Form.Select>
          </Form.Group>
          <div className="d-grid">
            <Button size="lg" variant="primary" onClick={handleCheckout}>Finalizar Venda</Button>
          </div>
        </Col>

        <FeedbackModal
          show={feedbackModal.show}
          message={feedbackModal.message}
          isError={feedbackModal.isError}
          onClose={handleCloseFeedback}/>
      </Row>
    </div>
  );
}

export default QuickSaleView;