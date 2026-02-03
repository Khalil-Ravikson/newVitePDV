import React from 'react'; // <-- CORREÇÃO ADICIONADA AQUI
import { Routes, Route } from 'react-router-dom';
import Layout from './components/Layout';
import SalonView from './pages/SalonView';
import OrdersView from './pages/OrdersView';
import ReportsView from './pages/ReportsView';
import StockView from './pages/StockView';
import './App.css';
import QuickSaleView from './pages/QuickSaleView';
import DashboardView from './pages/DashboardView';
import SettingsView from './pages/SettingsView';
// ...

function App() {
  return (
    <Routes>
      <Route path="/" element={<Layout />}>
        <Route index element={<DashboardView />} /> {/* Dashboard como página inicial */}
        <Route path="salon" element={<SalonView />} /> {/* Salão em /salon */}
        <Route path="orders" element={<OrdersView />} />
        <Route path="reports" element={<ReportsView />} />
        <Route path="stock" element={<StockView />} />
        <Route path="quick-sale" element={<QuickSaleView />} />
        <Route path="settings" element={<SettingsView />} /> {/* ✅ Adicione esta linha */}
      </Route>
    </Routes>
  );
}

export default App;