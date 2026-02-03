// server/controllers/productController.js
const { pool } = require('../database/db.cjs');

exports.getAllProducts = async (req, res) => {
    const { category } = req.query;
    try {
        let query = "SELECT * FROM products";
        const params = [];

        if (category && category !== 'all') {
            query += " WHERE category = $1";
            params.push(category);
        }
        query += " ORDER BY name";

        const result = await pool.query(query, params);
        res.json(result.rows);
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Erro ao buscar produtos.' });
    }
};

exports.createProduct = async (req, res) => {
    const { name, category, price, quantity, min_stock } = req.body;
    if (!name || !category || !price) {
        return res.status(400).json({ error: 'Nome, categoria e preço são obrigatórios' });
    }

    try {
        // ✅ CORRIGIDO: Usamos "RETURNING *" para obter o objeto completo do produto criado.
        const query = `
            INSERT INTO products (name, category, price, quantity, min_stock) 
            VALUES ($1, $2, $3, $4, $5) RETURNING *
        `;
        const params = [name, category, price, quantity || 0, min_stock || 10];
        const result = await pool.query(query, params);
        
        // ✅ Em vez de uma mensagem, retornamos o objeto do novo produto.
        res.status(201).json(result.rows[0]);
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Erro ao criar produto.' });
    }
};

exports.updateProduct = async (req, res) => {
    const { id } = req.params;
    const { name, category, price, quantity, min_stock } = req.body;

    if (!name || !category || !price || quantity === undefined || min_stock === undefined) {
        return res.status(400).json({ error: 'Todos os campos do produto são obrigatórios.' });
    }

    try {
        // ✅ CORRIGIDO: Adicionamos "RETURNING *" para obter o objeto atualizado.
        const query = `
            UPDATE products 
            SET name = $1, category = $2, price = $3, quantity = $4, min_stock = $5 
            WHERE id = $6 RETURNING *
        `;
        const params = [name, category, price, parseInt(quantity), parseInt(min_stock), id];
        const result = await pool.query(query, params);

        if (result.rowCount === 0) {
            return res.status(404).json({ error: 'Produto não encontrado.' });
        }
        
        // ✅ Retornamos o objeto do produto atualizado.
        res.json(result.rows[0]);
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Erro ao atualizar produto.' });
    }
};

exports.deleteProduct = async (req, res) => {
    const { id } = req.params;
    try {
        const result = await pool.query("DELETE FROM products WHERE id = $1", [id]);
        if (result.rowCount === 0) {
            return res.status(404).json({ error: 'Produto não encontrado' });
        }
        // Para DELETE, retornar uma mensagem de sucesso é a prática padrão e está correto.
        res.json({ message: 'Produto deletado com sucesso' });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Erro ao deletar produto.' });
    }
};