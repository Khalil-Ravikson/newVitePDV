import React from 'react';
import { useState, useEffect, useCallback } from 'react';
import api from '../services/api';
import EndOfDayReportModal from '../components/EndOfDayReportModal';
import eventService from '../services/eventService';

// Import dos gráficos (você pode movê-los para os componentes filhos depois)
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, Legend } from 'recharts';

// --- COMPONENTES MENORES PARA REUSO E ORGANIZAÇÃO ---

function StatCard({ title, value, icon, subtext, colorClass = 'text-success' }) {
    // ... (este componente já estava ótimo, sem alterações)
    return (
        <div className="col">
            <div className="card text-white bg-dark h-100">
                <div className="card-body d-flex flex-column justify-content-between">
                    <div>
                        <h6 className="card-subtitle mb-2 text-secondary">{title}</h6>
                        <h4 className={`card-title ${colorClass}`}>{value}</h4>
                    </div>
                    <div className="d-flex justify-content-between align-items-end">
                        {subtext && <small className="text-light">{subtext}</small>}
                        <i className={`bi ${icon} fs-1 text-secondary opacity-50`}></i>
                    </div>
                </div>
            </div>
        </div>
    );
}

// Estado inicial seguro (ótima prática que você já implementou)
const initialDashboardState = {
    today: { revenue: 0, orders: 0, customers: 0 },
    occupiedTables: 0,
    lowStock: [],
    topProducts: [],
    paymentMethods: [],
    cashierStatus: 'closed'
};

// --- COMPONENTE PRINCIPAL ---

function DashboardView() {
    const [dashboardData, setDashboardData] = useState(initialDashboardState);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [showEodReport, setShowEodReport] = useState(false);
    const [eodData, setEodData] = useState(null);
    
    // ✅ MELHORIA 1: Estado de carregamento para ações do usuário
    const [isActionLoading, setIsActionLoading] = useState(false);

    // ✅ MELHORIA 2: Refatorado para async/await para melhor legibilidade
    const fetchDashboardData = useCallback(async () => {
        setLoading(true);
        setError(null);
        try {
            const response = await api.get('/dashboard');
            setDashboardData(response.data);
        } catch (err) {
            console.error("Erro ao carregar dashboard", err);
            setError('Falha ao carregar os dados do dashboard.');
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        fetchDashboardData();
        const handleDataUpdate = () => fetchDashboardData();
        eventService.on('dataUpdated', handleDataUpdate);
        return () => eventService.remove('dataUpdated', handleDataUpdate);
    }, [fetchDashboardData]);

    const handleOpenDay = async () => {
        setIsActionLoading(true);
        try {
            await api.post('/cashier/open');
            fetchDashboardData();
        } catch (err) {
            console.error('Falha ao abrir o caixa.', err);
            setError('Falha ao abrir o caixa.');
        } finally {
            setIsActionLoading(false);
        }
    };

    const handleCloseDay = async () => {
        setIsActionLoading(true);
        try {
            const response = await api.post('/cashier/close');
            setEodData(response.data);
            setShowEodReport(true);
        } catch (err) {
            console.error('Falha ao gerar relatório de fechamento.', err);
            setError('Falha ao gerar relatório de fechamento.');
        } finally {
            setIsActionLoading(false);
        }
    };

    const onReportModalClose = () => {
        setShowEodReport(false);
        fetchDashboardData();
    };

    // --- LÓGICA DE RENDERIZAÇÃO ---

    if (loading) {
        return <h1 className="h2 text-secondary">Carregando Dashboard...</h1>;
    }

    if (error) {
        return (
            <div className="alert alert-danger">
                <h4>Erro de Conexão</h4>
                <p>{error}</p>
                <p>Verifique se o servidor está rodando e a rota <strong>/api/dashboard</strong> está acessível.</p>
                <button className="btn btn-primary" onClick={fetchDashboardData}>Tentar Novamente</button>
            </div>
        );
    }

    if (dashboardData.cashierStatus === 'closed') {
        return (
            <div className="d-flex flex-column justify-content-center align-items-center" style={{ height: '70vh' }}>
                <i className="bi bi-shop-window display-1 text-secondary mb-3"></i>
                <h1 className="h2 text-secondary">Caixa Fechado</h1>
                <button className="btn btn-lg btn-success mt-3" onClick={handleOpenDay} disabled={isActionLoading}>
                    {isActionLoading ? 'Abrindo...' : <><i className="bi bi-play-circle-fill me-2"></i>Abrir Caixa do Dia</>}
                </button>
                {showEodReport && <EndOfDayReportModal 
                                    show={showEodReport} 
                                        data={eodData} 
                                        onClose={onReportModalClose}/>}
            </div>
        );
    }

    const COLORS = ['#0088FE', '#00C49F', '#FFBB28', '#FF8042', '#E83E8C'];

    const pieChartData = dashboardData.paymentMethods.map(pm => ({
        ...pm,
        total: parseFloat(pm.total) // Converte a string 'total' para um número
    }));

    return (
        <div>
            <div className="d-flex justify-content-between align-items-center mb-4">
                <h1 className="h2">Dashboard</h1>
                <div>
                    <button className="btn btn-outline-info me-2" onClick={fetchDashboardData} disabled={loading || isActionLoading}>
                        <i className="bi bi-arrow-clockwise me-2"></i> Atualizar
                    </button>
                    <button className="btn btn-danger" onClick={handleCloseDay} disabled={isActionLoading}>
                        {isActionLoading ? 'Fechando...' : <><i className="bi bi-journal-check me-2"></i>Fechar Caixa do Dia</>}
                    </button>
                </div>
            </div>
            
            <div className="row row-cols-1 row-cols-md-4 g-4 mb-4">
                 <StatCard title="Faturamento (Hoje)" value={`R$ ${dashboardData.today.revenue.toFixed(2)}`} subtext={`${dashboardData.today.orders} pedidos pagos`} icon="bi-cash-coin" />
                 <StatCard title="Clientes Atendidos" value={dashboardData.today.customers} subtext="distintos no dia" icon="bi-people-fill" colorClass="text-primary" />
                 <StatCard title="Mesas Ocupadas" value={dashboardData.occupiedTables} icon="bi-person-check-fill" colorClass="text-info" />
                 <StatCard title="Estoque Baixo" value={dashboardData.lowStock.length} subtext="produtos precisando de atenção" icon="bi-box-seam" colorClass="text-warning" />
            </div>

            <div className="row g-4">
                <div className="col-md-6">
                    <div className="card text-white bg-dark h-100">
                        <div className="card-body">
                            <h5 className="card-title">Produtos Mais Vendidos (Hoje)</h5>
                            {dashboardData.topProducts.length > 0 ? (
                                <ResponsiveContainer width="100%" height={300}><BarChart data={dashboardData.topProducts} layout="vertical"><XAxis type="number" /><YAxis type="category" dataKey="name" /><Tooltip /><Bar dataKey="total_sold" fill="#00C49F" /></BarChart></ResponsiveContainer>
                            ) : <p className="text-secondary">Nenhuma venda registrada hoje.</p>}
                        </div>
                    </div>
                </div>
                <div className="col-md-6">
                    <div className="card text-white bg-dark h-100">
                        <div className="card-body">
                            <h5 className="card-title">Métodos de Pagamento (Hoje)</h5>
                            {pieChartData.length > 0 ? (
                                <ResponsiveContainer width="100%" height={300}>
                                    {/* ✅ CORREÇÃO: Usa os dados já convertidos */}
                                    <PieChart>
                                        <Pie data={pieChartData} dataKey="total" nameKey="payment_method" cx="50%" cy="50%" outerRadius={100} label fill="#8884d8">
                                            {pieChartData.map((entry, index) => <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />)}
                                        </Pie>
                                        <Tooltip wrapperStyle={{ color: 'black' }}/>
                                        <Legend />
                                    </PieChart>
                                </ResponsiveContainer>
                            ) : <p className="text-secondary">Nenhum pagamento registrado hoje.</p>}
                        </div>
                    </div>
                </div>
            </div>

            <div className="row g-4 mt-4">
                <div className="col-12">
                    <div className="card text-white bg-dark h-100">
                        <div className="card-body">
                            <h5 className="card-title">Produtos com Estoque Baixo</h5>
                            <ul className="list-group list-group-flush">
                                {dashboardData.lowStock.length > 0 ? (
                                    dashboardData.lowStock.map(p => (
                                        <li key={p.name} className="list-group-item bg-transparent text-white d-flex justify-content-between">
                                            {p.name}
                                            <span className="badge bg-danger rounded-pill">Restam: {p.quantity}</span>
                                        </li>
                                    ))
                                ) : <li className="list-group-item bg-transparent text-secondary">Nenhum produto com estoque baixo.</li>}
                            </ul>
                        </div>
                    </div>
                </div>
            </div>

            {showEodReport && <EndOfDayReportModal 
                                    show={showEodReport} 
                                    data={eodData} 
                                    onClose={onReportModalClose}/>}
        </div>
    );
}

export default DashboardView;