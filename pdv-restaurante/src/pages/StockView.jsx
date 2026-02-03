// client/src/pages/StockView.jsx
import React from 'react';
import { useState, useEffect } from 'react';
import { Button, Modal, Form, Row, Col, Table, InputGroup } from 'react-bootstrap';
import api from '../services/api';
import FeedbackModal from '../components/FeedbackModal'; // ✅ Importa o modal de feedback

// -----------------------------------------------------------------------------
// COMPONENTE: CreateProductModal (Com Ajuste de Foco)
// -----------------------------------------------------------------------------
const CreateProductModal = ({ show, handleClose, handleSubmit, formData, handleChange }) => {
  
  // ✅ CORREÇÃO IPC: Garante que o foco nativo seja restaurado ao abrir/fechar o modal.
  useEffect(() => {
    if (window.electronAPI && window.electronAPI.focusWindow) {
      if (show) {
        // Modal ABRINDO: Força o foco da janela nativa após um pequeno atraso.
        setTimeout(() => window.electronAPI.focusWindow(), 50);
      } else {
        // Modal FECHANDO: Garante que o foco retorne.
        window.electronAPI.focusWindow();
      }
    }
  }, [show]);

  return (
    // ✅ CORREÇÃO FOCO: Adicionado enforceFocus={false}
    <Modal
      show={show}
      onHide={handleClose}
      backdrop="static"
      keyboard={false}
      enforceFocus={false} 
    >
      <Form onSubmit={handleSubmit}>
        <Modal.Header closeButton>
          <Modal.Title>Cadastrar Novo Produto</Modal.Title>
        </Modal.Header>
        <Modal.Body>
          <Form.Group className="mb-3"><Form.Label>Nome do Produto</Form.Label><Form.Control type="text" name="name" value={formData.name} onChange={handleChange} required placeholder="Ex: Coca-Cola 2L" /></Form.Group>
          <Row><Col><Form.Group className="mb-3"><Form.Label>Categoria</Form.Label><Form.Control type="text" name="category" value={formData.category} onChange={handleChange} required placeholder="Ex: Bebidas" /></Form.Group></Col><Col><Form.Group className="mb-3"><Form.Label>Preço (R$)</Form.Label><Form.Control type="number" name="price" step="0.01" value={formData.price} onChange={handleChange} required placeholder="Ex: 8.50" /></Form.Group></Col></Row>
          <Row><Col><Form.Group className="mb-3"><Form.Label>Estoque Atual</Form.Label><Form.Control type="number" name="quantity" value={formData.quantity} onChange={handleChange} placeholder="Ex: 50" /></Form.Group></Col><Col><Form.Group className="mb-3"><Form.Label>Estoque Mínimo</Form.Label><Form.Control type="number" name="min_stock" value={formData.min_stock} onChange={handleChange} placeholder="Ex: 10" /></Form.Group></Col></Row>
        </Modal.Body>
        <Modal.Footer><Button variant="secondary" onClick={handleClose}>Cancelar</Button><Button variant="primary" type="submit">Salvar Produto</Button></Modal.Footer>
      </Form>
    </Modal>
  );
};

// -----------------------------------------------------------------------------
// COMPONENTE: StockView (Com Lógica IPC e FeedbackModal)
// -----------------------------------------------------------------------------
function StockView() {
  const [products, setProducts] = useState([]);
  const [editing, setEditing] = useState({ id: null, quantity: '' });
  const [showModal, setShowModal] = useState(false);
  const [formData, setFormData] = useState({
    name: '', category: '', price: '', quantity: '', min_stock: ''
  });
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');
  
  // ✅ NOVO STATE: Para o modal de feedback
  const [feedbackModal, setFeedbackModal] = useState({ show: false, message: '', isError: false });
  const handleCloseFeedback = () => setFeedbackModal({ show: false, message: '', isError: false });


  const fetchProducts = async () => {
    try {
      const response = await api.get('/products');
      setProducts(response.data.sort((a, b) => a.name.localeCompare(b.name)));
    } catch (error) {
      console.error("Erro ao buscar produtos:", error);
    }
  };

  useEffect(() => { 
    fetchProducts(); 
    // Garante o foco inicial na montagem da view
    if (window.electronAPI && window.electronAPI.focusWindow) {
        window.electronAPI.focusWindow(); 
    }
  }, []);

  const handleEditClick = (product) => setEditing({ id: product.id, quantity: product.quantity });
  const handleCancel = () => setEditing({ id: null, quantity: '' });

  const handleUpdateStock = async (product) => {
    if (editing.quantity === '' || isNaN(parseInt(editing.quantity))) {
      // ✅ SUBSTITUIÇÃO DE ALERT
      setFeedbackModal({ show: true, message: "Por favor, insira uma quantidade válida.", isError: true });
      return;
    }
    try {
      const updatedProduct = { ...product, price: parseFloat(product.price), quantity: parseInt(editing.quantity) };
      await api.put(`/products/${product.id}`, updatedProduct);
      
      // ✅ SUBSTITUIÇÃO DE ALERT
      setFeedbackModal({ show: true, message: 'Estoque atualizado com sucesso!', isError: false });
      handleCancel();
      fetchProducts();
    } catch (error) {
      console.error("Erro ao atualizar estoque:", error);
      // ✅ SUBSTITUIÇÃO DE ALERT
      setFeedbackModal({ show: true, message: 'Falha ao atualizar o estoque.', isError: true });
    }
  };

  const handleCloseModal = () => setShowModal(false);
  const handleShowModal = () => {
    setFormData({ name: '', category: '', price: '', quantity: '', min_stock: '' });
    setShowModal(true);
  };
  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prevState => ({ ...prevState, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.name || !formData.category || !formData.price) {
      // ✅ SUBSTITUIÇÃO DE ALERT
      setFeedbackModal({ show: true, message: "Nome, Categoria e Preço são obrigatórios.", isError: true });
      return;
    }
    const productData = {
      ...formData,
      price: parseFloat(formData.price),
      quantity: parseInt(formData.quantity) || 0,
      min_stock: parseInt(formData.min_stock) || 10
    };
    try {
      await api.post('/products', productData);
      
      // ✅ SUBSTITUIÇÃO DE ALERT
      setFeedbackModal({ show: true, message: 'Produto criado com sucesso!', isError: false });
      handleCloseModal();
      fetchProducts();
    } catch (error) {
      console.error("Erro ao criar produto:", error);
      // ✅ SUBSTITUIÇÃO DE ALERT
      setFeedbackModal({ show: true, message: 'Falha ao criar o produto.', isError: true });
    }
  };

  const handleDeleteProduct = async (id) => {
    // ✅ SUBSTITUIÇÃO DE WINDOW.CONFIRM: Usamos o nativo temporariamente, mas garantimos o foco.
    if (!window.confirm("Tem certeza que deseja deletar este produto?")) {
        if (window.electronAPI && window.electronAPI.focusWindow) {
            window.electronAPI.focusWindow(); // Foco de volta
        }
        return;
    }
    if (window.electronAPI && window.electronAPI.focusWindow) {
        window.electronAPI.focusWindow(); // Focar de novo antes da operação
    }
    
    try {
      await api.delete(`/products/${id}`);
      
      // ✅ SUBSTITUIÇÃO DE ALERT
      setFeedbackModal({ show: true, message: 'Produto deletado com sucesso!', isError: false });
      fetchProducts();
    } catch (error) {
      console.error("Erro ao deletar produto:", error);
      // ✅ SUBSTITUIÇÃO DE ALERT
      setFeedbackModal({ show: true, message: 'Falha ao deletar o produto.', isError: true });
    }
  };

  const productCategories = ['all', ...new Set(products.map(p => p.category))];

  const filteredProducts = products.filter(product => {
    const matchesCategory = selectedCategory === 'all' || product.category === selectedCategory;
    const matchesSearchTerm = product.name.toLowerCase().includes(searchTerm.toLowerCase());
    return matchesCategory && matchesSearchTerm;
  });

  return (
    <div>
      <div className="d-flex justify-content-between align-items-center mb-3">
        <h1 className="h2">Gerenciamento de Estoque</h1>
        <Button variant="primary" onClick={handleShowModal}>
          Criar Novo Produto
        </Button>
      </div>

      <Row className="mb-3">
        <Col md={7}>
          <InputGroup>
            <InputGroup.Text><i className="bi bi-search"></i></InputGroup.Text>
            <Form.Control
              placeholder="Buscar produto por nome..."
              value={searchTerm}
              onChange={e => setSearchTerm(e.target.value)}
            />
          </InputGroup>
        </Col>
        <Col md={5}>
          <InputGroup>
            <InputGroup.Text><i className="bi bi-tags-fill"></i></InputGroup.Text>
            <Form.Select value={selectedCategory} onChange={e => setSelectedCategory(e.target.value)}>
              <option value="all">Todas as Categorias</option>
              {productCategories.filter(c => c !== 'all').map(cat => (
                <option key={cat} value={cat}>{cat}</option>
              ))}
            </Form.Select>
          </InputGroup>
        </Col>
      </Row>

      <CreateProductModal
        show={showModal}
        handleClose={handleCloseModal}
        handleSubmit={handleSubmit}
        formData={formData}
        handleChange={handleChange}
      />
      
      <Table striped bordered hover responsive variant="dark" className="align-middle">
        <thead>
          <tr>
            <th>Produto</th>
            <th>Estoque Atual</th>
            <th style={{width: '200px'}}>Ações</th>
          </tr>
        </thead>
        <tbody>
          {/* ✅ CORREÇÃO: Usando a lista filtrada aqui! */}
          {filteredProducts.map(p => (
            <tr key={p.id} className={p.quantity <= p.min_stock ? 'table-danger' : ''}>
              <td>
                {p.name}<br/>
                <small className="text-secondary">Mínimo: {p.min_stock}</small>
              </td>
              <td>
                {editing.id === p.id ? (
                  <input
                    type="number"
                    className="form-control form-control-sm"
                    value={editing.quantity}
                    onChange={(e) => setEditing({...editing, quantity: e.target.value})}
                    autoFocus
                  />
                ) : (
                  <strong style={{ fontSize: '1.2rem' }}>{p.quantity}</strong>
                )}
              </td>
              <td>
                {editing.id === p.id ? (
                  <>
                    <Button size="sm" variant="success" className="me-2" onClick={() => handleUpdateStock(p)}>Salvar</Button>
                    <Button size="sm" variant="secondary" onClick={handleCancel}>Cancelar</Button>
                  </>
                ) : (
                  <>
                    <Button size="sm" variant="outline-info" onClick={() => handleEditClick(p)}>Editar</Button>
                    <Button size="sm" variant="outline-danger" className="ms-2" onClick={() => handleDeleteProduct(p.id)}>Deletar</Button>
                  </> 
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </Table>
      
      {/* ✅ Renderiza o modal de feedback */}
      <FeedbackModal
        show={feedbackModal.show}
        message={feedbackModal.message}
        isError={feedbackModal.isError}
        onClose={handleCloseFeedback}
      />
    </div>
  );
}

export default StockView;