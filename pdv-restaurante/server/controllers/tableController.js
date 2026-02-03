// server/controllers/tableController.js
const { pool } = require('../database/db.cjs');

// ✅ FUNÇÃO CORRIGIDA E FINALIZADA
exports.getAllTables = async (req, res) => {
    try {
        // Esta query agora junta a tabela 'tables' com a tabela 'orders'.
        // LEFT JOIN: Garante que TODAS as mesas apareçam, mesmo as que não têm comanda.
        // o.status = 'open': Pega apenas o ID da comanda que ainda está aberta.
        const query = `
            SELECT 
                t.id, 
                t.number, 
                t.status, 
                t.capacity,
                o.id AS active_order_id 
            FROM 
                tables t
            LEFT JOIN 
                orders o ON t.id = o.table_id AND o.status = 'open'
            ORDER BY 
                t.id;
        `;
        const result = await pool.query(query);
        res.json(result.rows);
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Erro ao buscar mesas.' });
    }
};

// As outras funções que você já corrigiu estão mantidas.
exports.createTable = async (req, res) => {
    const { number, capacity } = req.body;
    if (!number || capacity === undefined) {
        return res.status(400).json({ error: 'Número e capacidade da mesa são obrigatórios.' });
    }
    try {
        const result = await pool.query(
            "INSERT INTO tables (number, capacity) VALUES ($1, $2) RETURNING *",
            [number, capacity]
        );
        res.status(201).json(result.rows[0]);

    } catch (err) {
        if (err.code === '23505') {
            return res.status(409).json({ error: `O nome/número de mesa '${number}' já existe.` });
        }
        console.error(err);
        res.status(500).json({ error: 'Erro ao criar mesa.' });
    }
};

exports.deleteTable = async (req, res) => {
    const { id } = req.params;
    try {
        const tableResult = await pool.query("SELECT status FROM tables WHERE id = $1", [id]);
        if (tableResult.rows.length === 0) {
            return res.status(404).json({ error: 'Mesa não encontrada.' });
        }
        if (tableResult.rows[0].status === 'occupied') {
            return res.status(400).json({ error: 'Não é possível remover uma mesa que está ocupada.' });
        }
        
        await pool.query("DELETE FROM tables WHERE id = $1", [id]);
        res.json({ message: 'Mesa removida com sucesso.' });

    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Erro ao remover mesa.' });
    }
};

exports.updateTable = async (req, res) => {
    const { id } = req.params;
    const { number, capacity, status } = req.body;
    if (!number || !capacity || !status) {
        return res.status(400).json({ error: 'Número, capacidade e status da mesa são obrigatórios.' });
    }
    const allowedStatus = ['available', 'occupied', 'reserved', 'unavailable'];
    if (!allowedStatus.includes(status)) {
        return res.status(400).json({ error: 'Status inválido.' });
    }
    try {
        const result = await pool.query(
            "UPDATE tables SET number = $1, capacity = $2, status = $3 WHERE id = $4 RETURNING *",
            [number, parseInt(capacity), status, id]
        );

        if (result.rowCount === 0) {
            return res.status(404).json({ error: 'Mesa não encontrada.' });
        }
        res.json(result.rows[0]);
        
    } catch (err) {
        if (err.code === '23505') {
            return res.status(409).json({ error: `O nome/número de mesa '${number}' já existe.` });
        }
        console.error(err);
        res.status(500).json({ error: 'Erro ao atualizar mesa.' });
    }
};