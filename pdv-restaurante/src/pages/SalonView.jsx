import React from 'react';
import { useState, useEffect } from 'react';
import { Modal, Button, Form, Row, Col } from 'react-bootstrap';
import api from '../services/api';
import eventService from '../services/eventService';
// Assumindo que você tem um FeedbackModal em '../components/FeedbackModal'
import FeedbackModal from '../components/FeedbackModal'; 

// -----------------------------------------------------------------------------
// MODAL 1: OrderModal (Comanda)
// -----------------------------------------------------------------------------

function OrderModal({ show, table, products, onClose, onOrderSubmit }) {
  if (!table) {
    return null;
  }

  const [currentOrder, setCurrentOrder] = useState([]);
  const [activeCategory, setActiveCategory] = useState('all');

  useEffect(() => {
    if (show) {
      setCurrentOrder([]);
      setActiveCategory('all');
    }
  }, [show]);
  
  // ✅ CORREÇÃO IPC: Garante que o foco da janela nativa seja restaurado ao abrir/fechar o modal.
  useEffect(() => {
    if (window.electronAPI && window.electronAPI.focusWindow) {
      if (show) {
        // Modal ABRINDO: Força o foco após um pequeno atraso.
        setTimeout(() => window.electronAPI.focusWindow(), 50);
      } else {
        // Modal FECHANDO: Garante que o foco retorne.
        window.electronAPI.focusWindow();
      }
    }
  }, [show]);

  const addToOrder = (product) => {
    setCurrentOrder(prevOrder => {
      const existingItem = prevOrder.find(item => item.product_id === product.id);
      if (existingItem) {
        return prevOrder.map(item =>
          item.product_id === product.id ? { ...item, quantity: item.quantity + 1 } : item
        );
      }
      return [...prevOrder, { product_id: product.id, name: product.name, price: parseFloat(product.price), quantity: 1 }];
    });
  };

  const calculateTotal = () => {
    return currentOrder.reduce((total, item) => total + item.price * item.quantity, 0);
  };

  const handleFinishOrder = () => {
    if (currentOrder.length === 0) {
      // ✅ SUBSTITUIÇÃO DE ALERT: Delega a mensagem de erro para o componente pai.
      // O componente pai (SalonView) irá acionar o FeedbackModal.
      onOrderSubmit(null, 'Adicione itens ao pedido antes de finalizar!'); 
      return;
    }
    const orderData = {
      table_id: table.id,
      items: currentOrder.map(({ product_id, quantity, price }) => ({ product_id, quantity, price }))
    };
    onOrderSubmit(orderData);
  };
  
  const productCategories = ['all', ...new Set(products.map(p => p.category))];
  const filteredProducts = activeCategory === 'all'
    ? products
    : products.filter(p => p.category === activeCategory);

  return (
    // ✅ CORREÇÃO FOCO: enforceFocus={false} resolve o conflito de foco do teclado.
    <Modal show={show} onHide={onClose} size="xl" backdrop="static" enforceFocus={false}>
      <Modal.Header closeButton>
        <Modal.Title>Comanda - {table.number}</Modal.Title>
      </Modal.Header>
      <Modal.Body>
        <Row>
          <Col md={8}>
            <div className="btn-group flex-wrap gap-2 mb-3">
              {productCategories.map(cat => (
                <button key={cat}
                  className={`btn btn-outline-info category-btn ${activeCategory === cat ? 'active' : ''}`}
                  onClick={() => setActiveCategory(cat)}>
                  {cat.charAt(0).toUpperCase() + cat.slice(1)}
                </button>
              ))}
            </div>
            <div id="productsGrid" className="row" style={{maxHeight: '50vh', overflowY: 'auto'}}>
              {filteredProducts.map(product => (
                <div key={product.id} className="col-sm-6 col-md-4 mb-3" onClick={() => addToOrder(product)}>
                  <div className="card product-card text-white">
                    <div className="card-body">
                      <h6 className="card-title">{product.name}</h6>
                      <p className="card-text text-success">R$ {parseFloat(product.price).toFixed(2)}</p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </Col>
          <Col md={4} className="order-summary">
            <h6>Itens do Pedido</h6>
            <hr/>
            <div id="orderItems" style={{minHeight: '250px', maxHeight: '300px', overflowY: 'auto'}}>
              {currentOrder.length === 0 ? <p className="text-secondary">Nenhum item adicionado.</p> : 
                currentOrder.map(item => (
                  <div key={item.product_id} className="order-item mb-2 p-2"><div className="d-flex justify-content-between"><span>{item.name} x{item.quantity}</span><span className="fw-bold">R$ {(item.price * item.quantity).toFixed(2)}</span></div></div>
                ))
              }
            </div>
            <hr/>
            <div className="mt-3"><h5 className="d-flex justify-content-between"><span>Total:</span><span className="text-success">R$ {calculateTotal().toFixed(2)}</span></h5></div>
            <div className="d-grid gap-2 mt-3">
              <Button variant="danger" onClick={onClose}>Cancelar</Button>
              <Button variant="primary" onClick={handleFinishOrder}>Finalizar Pedido</Button>
            </div>
          </Col>
        </Row>
      </Modal.Body>
    </Modal>
  );
}

// -----------------------------------------------------------------------------
// MODAL 2: EditTableModal (Editar Mesa)
// -----------------------------------------------------------------------------

function EditTableModal({ show, table, onClose, onTableUpdated, setFeedbackModal }) {
  if (!table) {
    return null;
  }

  // ✅ CORREÇÃO IPC: Garante que o foco nativo seja restaurado.
  useEffect(() => {
    if (window.electronAPI && window.electronAPI.focusWindow) {
      if (show) {
        setTimeout(() => window.electronAPI.focusWindow(), 50);
      } else {
        window.electronAPI.focusWindow();
      }
    }
  }, [show]);

  const [number, setNumber] = useState('');
  const [capacity, setCapacity] = useState('');
  const [status, setStatus] = useState('');

  useEffect(() => {
    if (table) {
        setNumber(table.number);
        setCapacity(table.capacity);
        setStatus(table.status);
    }
  }, [table]);

  const handleUpdate = async (e) => {
    e.preventDefault();
    try {
      await api.put(`/tables/${table.id}`, { number, capacity: parseInt(capacity), status });
      // ✅ SUBSTITUIÇÃO DE ALERT
      setFeedbackModal({ show: true, message: 'Mesa atualizada com sucesso!', isError: false });
      onTableUpdated();
      onClose();
    } catch (error) {
      console.error(error);
      // ✅ SUBSTITUIÇÃO DE ALERT
      setFeedbackModal({ show: true, message: `Erro ao atualizar mesa: ${error.response?.data?.error || error.message}`, isError: true });
    }
  };

  const handleDelete = async () => {
    // ✅ SUBSTITUIÇÃO DE WINDOW.CONFIRM: Usamos o nativo e forçamos o foco de volta para evitar travamento.
    if (window.confirm(`Tem certeza que deseja remover a ${table.number}?`)) {
        if (window.electronAPI && window.electronAPI.focusWindow) {
            window.electronAPI.focusWindow(); // Foca de novo
        }
        try {
            await api.delete(`/tables/${table.id}`);
            // ✅ SUBSTITUIÇÃO DE ALERT
            setFeedbackModal({ show: true, message: 'Mesa removida com sucesso!', isError: false });
            onTableUpdated();
            onClose();
        } catch (error) {
            console.error(error);
            // ✅ SUBSTITUIÇÃO DE ALERT
            setFeedbackModal({ show: true, message: `Erro ao remover mesa: ${error.response?.data?.error || error.message}`, isError: true });
        }
    } else {
        if (window.electronAPI && window.electronAPI.focusWindow) {
            window.electronAPI.focusWindow(); // Foca de novo se o usuário cancelar
        }
    }
  };
  
  const isTableOccupied = table.status === 'occupied';

  return (
    // ✅ CORREÇÃO FOCO: Adicionado enforceFocus={false}
    <Modal show={show} onHide={onClose} backdrop="static" enforceFocus={false}>
      <Form onSubmit={handleUpdate}>
        <Modal.Header closeButton><Modal.Title>Editar {table.number}</Modal.Title></Modal.Header>
        <Modal.Body>
          <Form.Group className="mb-3"><Form.Label>Nome/Número</Form.Label><Form.Control type="text" value={number} onChange={e => setNumber(e.target.value)} required /></Form.Group>
          <Form.Group className="mb-3"><Form.Label>Capacidade</Form.Label><Form.Control type="number" value={capacity} onChange={e => setCapacity(e.target.value)} required /></Form.Group>
          <Form.Group className="mb-3">
            <Form.Label>Status</Form.Label>
            <Form.Select value={status} onChange={e => setStatus(e.target.value)}>
                <option value="available">Disponível</option>
                <option value="occupied">Ocupada</option>
                <option value="reserved">Reservada</option>
            </Form.Select>
          </Form.Group>
        </Modal.Body>
        <Modal.Footer className="justify-content-between">
            <Button variant="danger" onClick={handleDelete} disabled={isTableOccupied} title={isTableOccupied ? "Não é possível remover uma mesa ocupada" : ""}>Remover Mesa</Button>
            <div>
                <Button variant="secondary" className="me-2" onClick={onClose}>Cancelar</Button>
                <Button variant="primary" type="submit">Salvar Alterações</Button>
            </div>
        </Modal.Footer>
      </Form>
    </Modal>
  );
}

// -----------------------------------------------------------------------------
// MODAL 3: AddTableModal (Adicionar Mesa)
// -----------------------------------------------------------------------------

function AddTableModal({ show, onClose, onTableAdded, setFeedbackModal }) {
  const [number, setNumber] = useState('');
  const [capacity, setCapacity] = useState('');

  // ✅ CORREÇÃO IPC: Garante que o foco nativo seja restaurado.
  useEffect(() => {
    if (window.electronAPI && window.electronAPI.focusWindow) {
      if (show) {
        setTimeout(() => window.electronAPI.focusWindow(), 50);
      } else {
        window.electronAPI.focusWindow();
      }
    }
  }, [show]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!number || !capacity) {
      // ✅ SUBSTITUIÇÃO DE ALERT
      setFeedbackModal({ show: true, message: "Preencha todos os campos!", isError: true });
      return;
    }
    try {
      await api.post('/tables', { number, capacity: parseInt(capacity) });
      // ✅ SUBSTITUIÇÃO DE ALERT
      setFeedbackModal({ show: true, message: 'Mesa adicionada com sucesso!', isError: false });
      onTableAdded();
      onClose();
    } catch (error) {
      console.error(error);
      // ✅ SUBSTITUIÇÃO DE ALERT
      setFeedbackModal({ show: true, message: 'Erro ao adicionar mesa. Verifique se o nome já existe.', isError: true });
    }
  };

  return (
    // ✅ CORREÇÃO FOCO: Adicionado enforceFocus={false}
    <Modal show={show} onHide={onClose} backdrop="static" enforceFocus={false}>
      <Form onSubmit={handleSubmit}>
        <Modal.Header closeButton><Modal.Title>Adicionar Nova Mesa</Modal.Title></Modal.Header>
        <Modal.Body>
          <Form.Group className="mb-3"><Form.Label>Nome/Número da Mesa</Form.Label><Form.Control type="text" value={number} onChange={e => setNumber(e.target.value)} required /></Form.Group>
          <Form.Group className="mb-3"><Form.Label>Capacidade</Form.Label><Form.Control type="number" value={capacity} onChange={e => setCapacity(e.target.value)} required /></Form.Group>
        </Modal.Body>
        <Modal.Footer>
          <Button variant="secondary" onClick={onClose}>Cancelar</Button>
          <Button variant="primary" type="submit">Salvar Mesa</Button>
        </Modal.Footer>
      </Form>
    </Modal>
  );
}

// -----------------------------------------------------------------------------
// COMPONENTE PRINCIPAL --- SalonView
// -----------------------------------------------------------------------------

function SalonView() {
  const [tables, setTables] = useState([]);
  const [products, setProducts] = useState([]);
  const [selectedTable, setSelectedTable] = useState(null);
  const [isAddTableModalOpen, setAddTableModalOpen] = useState(false);
  const [editingTable, setEditingTable] = useState(null);
  // ✅ NOVO STATE: Para o modal de feedback
  const [feedbackModal, setFeedbackModal] = useState({ show: false, message: '', isError: false });
  const handleCloseFeedback = () => setFeedbackModal({ show: false, message: '', isError: false });


  const fetchData = async () => {
    try {
      const [tablesResponse, productsResponse] = await Promise.all([
        api.get('/tables'), api.get('/products')
      ]);
      setTables(tablesResponse.data);
      setProducts(productsResponse.data);
    } catch (error) {
      console.error("Erro ao buscar dados da API:", error);
    }
  };
    
  useEffect(() => { 
    fetchData(); 
    // Garante que o foco volte ao carregar a página
    if (window.electronAPI && window.electronAPI.focusWindow) {
        window.electronAPI.focusWindow(); 
    }
  }, []);

  const handleCloseOrderModal = () => { setSelectedTable(null); };
  const handleDataUpdate = () => { fetchData(); eventService.dispatch('dataUpdated'); };
  
  const handleOrderSubmit = async (orderData, errorMessage = null) => {
    // Se o OrderModal delegou uma mensagem de erro (currentOrder.length === 0)
    if (errorMessage) {
      setFeedbackModal({ show: true, message: errorMessage, isError: true });
      return;
    }
    
    try {
      await api.post('/orders', orderData);
      // ✅ SUBSTITUIÇÃO DE ALERT
      setFeedbackModal({ show: true, message: `Pedido para a ${selectedTable.number} enviado com sucesso!`, isError: false });
      handleCloseOrderModal();
      handleDataUpdate();
    } catch (error) {
      console.error("Erro ao finalizar pedido:", error);
      // ✅ SUBSTITUIÇÃO DE ALERT
      setFeedbackModal({ show: true, message: `Falha ao enviar o pedido: ${error.response?.data?.details || error.message}`, isError: true });
    }
  };

  const getStatusText = (status) => {
    const statusMap = { 'available': 'Disponível', 'occupied': 'Ocupada', 'reserved': 'Reservada' };
    return statusMap[status] || status;
  };

  return (
    <>
      <div className="d-flex justify-content-between align-items-center pb-2 mb-3 border-bottom">
        <h1 className="h2">Visão do Salão</h1>
        <Button variant="success" onClick={() => setAddTableModalOpen(true)}>
          <i className="bi bi-plus-circle-fill me-2"></i>Adicionar Mesa
        </Button>
      </div>
      
      <div id="tablesGrid">
        {tables.map(table => (
          <div key={table.id}
               className={`card table-card table-${table.status}`}
               onClick={() => setSelectedTable(table)}>
            <div className="card-body text-center">
              <span className="position-absolute top-0 end-0 p-2" onClick={(e) => { e.stopPropagation(); setEditingTable(table); }}>
                <i className="bi bi-gear-fill"></i>
              </span>
              <h5 className="card-title fw-bold">{table.number}</h5>
              <p className="card-text mb-1"><i className="bi bi-people-fill me-1"></i> {table.capacity}</p>
              <span className="badge bg-light bg-opacity-25">{getStatusText(table.status)}</span>
            </div>
          </div>
        ))}
      </div>

      <OrderModal 
        show={!!selectedTable} 
        table={selectedTable} 
        products={products}
        onClose={handleCloseOrderModal}
        onOrderSubmit={handleOrderSubmit}
      />
      <AddTableModal 
        show={isAddTableModalOpen}
        onClose={() => setAddTableModalOpen(false)}
        onTableAdded={handleDataUpdate}
        setFeedbackModal={setFeedbackModal} // Passa o setter do feedback
      />
      <EditTableModal
        show={!!editingTable}
        table={editingTable}
        onClose={() => setEditingTable(null)}
        onTableUpdated={handleDataUpdate}
        setFeedbackModal={setFeedbackModal} // Passa o setter do feedback
      />
      
      {/* ✅ Renderiza o modal de feedback */}
      <FeedbackModal
        show={feedbackModal.show}
        message={feedbackModal.message}
        isError={feedbackModal.isError}
        onClose={handleCloseFeedback}
      />
    </>
  );
}

export default SalonView;