const { Pool } = require('pg');
const path = require('path');

// ====================================================================
// 1. CARREGAR VARIÁVEIS DE AMBIENTE PRIMEIRO
// ====================================================================
// Esta linha procura por um arquivo chamado '.env' DENTRO da pasta 'server'
require('dotenv').config({ path: path.resolve(__dirname, '../.env') });

// ====================================================================
// 2. DECIDIR QUAL AMBIENTE ESTAMOS USANDO
// ====================================================================
// Se a variável DB_HOST foi carregada do .env, NÃO estamos em produção.
const isProduction = !process.env.DB_HOST;
let pool;

if (isProduction) {
  // --- AMBIENTE DE PRODUÇÃO (APP EMPACOTADO) ---
  // Neste modo, não há .env, então as credenciais são fixas no código.
  console.log('✅ Modo de Produção detectado. Conectando ao PostgreSQL local...');
  pool = new Pool({
    host: 'localhost',
    port: 5432,
    user: 'meu_pdv_admin',
    password: 'senhaSuperSecreta123',
    database: 'pdv_local_db',
  });
} else {
  // --- AMBIENTE DE DESENVOLVIMENTO (COM DOCKER) ---
  // Neste modo, usamos as variáveis que foram carregadas do arquivo server/.env
  console.log('✅ Modo de Desenvolvimento detectado. Conectando ao PostgreSQL do Docker...');
  pool = new Pool({
    host: process.env.DB_HOST,       // <-- Vem do .env
    port: process.env.DB_PORT,       // <-- Vem do .env
    user: process.env.DB_USER,       // <-- Vem do .env
    password: process.env.DB_PASSWORD, // <-- Vem do .env
    database: process.env.DB_DATABASE, // <-- Vem do .env
  });
}

// ====================================================================
// 3. INICIALIZAR O BANCO DE DADOS
// ====================================================================
const initializeDatabase = async () => {
  let client;
  try {
    client = await pool.connect();
    console.log('✅ Conexão com o banco de dados PostgreSQL estabelecida!');

    // Criação do Schema
    await client.query(`
      CREATE TABLE IF NOT EXISTS tables ( id SERIAL PRIMARY KEY, number VARCHAR(255) NOT NULL UNIQUE, status VARCHAR(50) DEFAULT 'available', capacity INTEGER, created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP );
      CREATE TABLE IF NOT EXISTS products ( id SERIAL PRIMARY KEY, name TEXT NOT NULL, category VARCHAR(255) NOT NULL, price DECIMAL(10, 2) NOT NULL, quantity INTEGER DEFAULT 0, min_stock INTEGER DEFAULT 10, created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP );
      CREATE TABLE IF NOT EXISTS orders ( id SERIAL PRIMARY KEY, table_id INTEGER, status VARCHAR(50) DEFAULT 'open', total DECIMAL(10, 2) DEFAULT 0, payment_method VARCHAR(255), payment_status VARCHAR(50) DEFAULT 'pending', created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP, updated_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP, FOREIGN KEY (table_id) REFERENCES tables (id) );
      CREATE TABLE IF NOT EXISTS order_items ( id SERIAL PRIMARY KEY, order_id INTEGER, product_id INTEGER, quantity INTEGER DEFAULT 1, price DECIMAL(10, 2) NOT NULL, FOREIGN KEY (order_id) REFERENCES orders (id), FOREIGN KEY (product_id) REFERENCES products (id) );
      CREATE TABLE IF NOT EXISTS payments ( id SERIAL PRIMARY KEY, order_id INTEGER, amount DECIMAL(10, 2) NOT NULL, payment_method VARCHAR(255), status VARCHAR(50), transaction_id TEXT, processed_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP, FOREIGN KEY (order_id) REFERENCES orders (id) );
      CREATE TABLE IF NOT EXISTS system_settings ( key VARCHAR(255) PRIMARY KEY NOT NULL, value TEXT );
      CREATE TABLE IF NOT EXISTS daily_reports ( date DATE PRIMARY KEY, report_data JSONB, created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP );
    `);

    // Auto-Correção da tabela 'daily_reports'
    const columnCheck = await client.query(`SELECT 1 FROM information_schema.columns WHERE table_name='daily_reports' AND column_name='report_data'`);
    if (columnCheck.rows.length === 0) {
      console.log('⚠️ Coluna "report_data" não encontrada. Adicionando...');
      await client.query('ALTER TABLE daily_reports ADD COLUMN report_data JSONB;');
      console.log('✅ Coluna "report_data" adicionada com sucesso!');
    }

    // "Seed" de dados iniciais (só executa se a tabela de produtos estiver vazia)
    const res = await client.query('SELECT COUNT(*) FROM products');
    if (res.rows[0].count === 0) {
      console.log('Banco de dados vazio, populando com dados iniciais...');
      await client.query(`INSERT INTO system_settings (key, value) VALUES ('cashier_status', '{"status":"closed"}') ON CONFLICT (key) DO NOTHING`);
      await client.query(`INSERT INTO tables (number, status, capacity) VALUES ('Balcão', 'available', 99) ON CONFLICT (number) DO NOTHING`);
      // ... (código para popular produtos e mesas)
      const sampleProducts = [ ["Pão de Alho", "entradas", 12.90, 50], ["Bolinho de Bacalhau", "entradas", 18.50, 30], ["Filé Mignon", "principais", 42.90, 25], ["Risoto de Camarão", "principais", 36.50, 20], ["Água Mineral", "bebidas", 5.00, 100], ["Refrigerante", "bebidas", 7.50, 100], ["Suco Natural", "bebidas", 8.90, 80], ["Cerveja Skol", "bebidas", 15.90, 1000], ["Pudim", "sobremesas", 10.90, 40], ["Mousse de Chocolate", "sobremesas", 12.50, 35] ];
      for (const p of sampleProducts) {
        await client.query(`INSERT INTO products (name, category, price, quantity) VALUES ($1, $2, $3, $4) ON CONFLICT DO NOTHING`, p);
      }
      console.log('✅ Dados básicos populados.');
    } else {
      console.log('Banco de dados já contém dados.');
    }

  } catch (err) {
    console.error('❌ Erro ao inicializar o banco de dados:', err);
    process.exit(1);
  } finally {
    if (client) {
      client.release();
    }
  }
};

module.exports = {
  pool,
  initializeDatabase
};