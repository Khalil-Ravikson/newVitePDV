import React from 'react'; // <-- CORREÇÃO ADICIONADA AQUI
import { Outlet, NavLink } from 'react-router-dom';

function Layout() {
  return (
    <div className="app-container">
      <nav className="navbar navbar-expand-lg navbar-dark">
        <div className="container-fluid">
          <a className="navbar-brand" href="#"><i className="bi bi-cup-hot-fill me-2"></i>SysResto PDV</a>
        </div>
      </nav>
      
      <div className="main-layout">
        <aside className="sidebar">
          <ul className="nav flex-column sticky-top">
            {/* Usamos NavLink para que ele adicione a classe 'active' automaticamente */}
            <li className="nav-item"><NavLink className="nav-link" to="/" end><i className="bi bi-speedometer2 me-2"></i>Dashboard</NavLink></li>
            <li className="nav-item"><NavLink className="nav-link" to="/salon"><i className="bi bi-grid-3x3-gap-fill me-2"></i>Visão do Salão</NavLink></li>
            <li className="nav-item"><NavLink className="nav-link" to="/orders"><i className="bi bi-receipt me-2"></i>Comandas</NavLink></li>
            <li className="nav-item"><NavLink className="nav-link" to="/reports"><i className="bi bi-graph-up me-2"></i>Relatórios</NavLink></li>
            <li className="nav-item"><NavLink className="nav-link" to="/stock"><i className="bi bi-box-seam me-2"></i>Estoque</NavLink></li>
            <li className="nav-item"><NavLink className="nav-link" to="/quick-sale"><i className="bi bi-cart-check-fill me-2"></i>Venda Rápida</NavLink></li>
            <li className="nav-item"><NavLink className="nav-link" to="/settings"><i className="bi bi-gear-fill me-2"></i>Configurações</NavLink></li>
          </ul>
        </aside>
        
        <main className="main-content">
          <Outlet /> {/* A página ativa será renderizada aqui */}
        </main>
      </div>
    </div>
  );
}

export default Layout;