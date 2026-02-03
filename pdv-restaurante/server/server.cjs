// server/server.cjs
const express = require('express');
const cors = require('cors');
const path = require('path');



require('dotenv').config({ path: path.resolve(__dirname, './.env') });
const isProduction = !process.env.DB_HOST;

const { initializeDatabase } = require('./database/db.cjs');

const app = express();
const PORT = process.env.PORT || 3003;

const startServer = async () => {
  await initializeDatabase();

  app.use(cors());
  app.use(express.json());

  // Rotas da API (permanecem no topo)
  const tableRoutes = require('./routes/tables.cjs');
  const productRoutes = require('./routes/products.cjs');
  const orderRoutes = require('./routes/orders.cjs');
  const dashboardRoutes = require('./routes/dashboard.cjs');
  const reportRoutes = require('./routes/reports.cjs');
  const quickSaleRoutes = require('./routes/quickSale.cjs');
  const cashierRoutes = require('./routes/cashier.cjs');
  const settingsRoutes = require('./routes/settings.cjs');

  app.use('/api/tables', tableRoutes);
  app.use('/api/products', productRoutes);
  app.use('/api/orders', orderRoutes);
  app.use('/api/dashboard', dashboardRoutes);
  app.use('/api/reports', reportRoutes);
  app.use('/api/quick-sale', quickSaleRoutes);
  app.use('/api/cashier', cashierRoutes);
  app.use('/api/reports', reportRoutes);
  app.use('/api/settings', settingsRoutes);

  // Se estivermos em produção, sirva o frontend
  if (isProduction) {
    const buildPath = path.join(__dirname, '..', 'dist');
    console.log(`Servindo arquivos estáticos de: ${buildPath}`);
    app.use(express.static(buildPath));

    // ✅ CORREÇÃO FINAL: Usamos uma Expressão Regular para capturar todas as rotas.
    // Isso é mais robusto e evita o bug do parser do Express.
    // Esta rota DEVE ser a ÚLTIMA a ser declarada.
    app.get(/.*/, (req, res) => {
      res.sendFile(path.join(buildPath, 'index.html'));
    });
  }

  app.listen(PORT, () => {
    console.log(`🚀 Servidor PDV rodando na porta ${PORT}`);
  });
};

startServer();