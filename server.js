const express = require('express');
const mysql = require('mysql2/promise');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const session = require('express-session');
const cors = require('cors');
require('dotenv').config();

const app = express();

// Configurações e Middlewares
app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, '/')));
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

app.use(session({
    secret: 'ecotec_angola_secret_key',
    resave: false,
    saveUninitialized: false,
    cookie: { secure: false, maxAge: 24 * 60 * 60 * 1000 }
}));

// Conexão com a Base de Dados
const pool = mysql.createPool({
    host: process.env.DB_HOST || 'localhost',
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'ecotec',
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0
});

// Configuração do Multer para Upload de Imagens
const storage = multer.diskStorage({
    destination: (req, file, cb) => cb(null, 'uploads/'),
    filename: (req, file, cb) => cb(null, Date.now() + path.extname(file.originalname))
});
const upload = multer({ storage });

// ============================================
// MIDDLEWARE DE VERIFICAÇÃO DE ADMIN
// ============================================
function isAdmin(req, res, next) {
    if (!req.session.user) {
        return res.status(401).json({ error: 'Não autenticado' });
    }
    if (req.session.user.tipo !== 'admin') {
        return res.status(403).json({ error: 'Acesso negado. Apenas administradores.' });
    }
    next();
}

// ============================================
// ROTAS DE AUTENTICAÇÃO
// ============================================
app.post('/api/auth/register', async (req, res) => {
    const { primeiro_nome, ultimo_nome, email, senha, telefone, bi } = req.body;
    try {
        const [exist] = await pool.query('SELECT id_usuario FROM usuario WHERE email = ?', [email]);
        if (exist.length > 0) return res.status(400).json({ success: false, error: 'Este email já está registado.' });

        const [result] = await pool.query(
            'INSERT INTO usuario (primeiro_nome, ultimo_nome, email, senha, telefone, bi, tipo, status) VALUES (?, ?, ?, ?, ?, ?, "cidadao", "ativo")',
            [primeiro_nome, ultimo_nome, email, senha, telefone, bi]
        );

        const user = { id_usuario: result.insertId, primeiro_nome, ultimo_nome, email, tipo: 'cidadao', status: 'ativo' };
        req.session.user = user;
        res.json({ success: true, user });
    } catch (err) {
        res.status(500).json({ success: false, error: 'Erro ao registar usuário.' });
    }
});

app.post('/api/auth/login', async (req, res) => {
    const { email, senha } = req.body;
    try {
        const [rows] = await pool.query('SELECT * FROM usuario WHERE email = ? AND senha = ?', [email, senha]);
        if (rows.length === 0) return res.status(401).json({ success: false, error: 'Credenciais inválidas.' });

        const u = rows[0];
        if (u.status === 'bloqueado') return res.status(403).json({ success: false, error: 'Esta conta encontra-se bloqueada pelo administrador.' });

        const user = { 
            id_usuario: u.id_usuario, 
            primeiro_nome: u.primeiro_nome, 
            ultimo_nome: u.ultimo_nome, 
            nome: `${u.primeiro_nome} ${u.ultimo_nome}`, 
            email: u.email, 
            tipo: u.tipo, 
            status: u.status 
        };
        req.session.user = user;
        res.json({ success: true, user });
    } catch (err) {
        res.status(500).json({ success: false, error: 'Erro ao fazer login.' });
    }
});

app.get('/api/auth/session', (req, res) => {
    if (req.session.user) res.json({ authenticated: true, user: req.session.user });
    else res.json({ authenticated: false });
});

app.post('/api/auth/logout', (req, res) => {
    req.session.destroy();
    res.json({ success: true });
});

// ============================================
// ROTAS DE LOCALIZAÇÃO E CATEGORIAS
// ============================================
app.get('/api/locations/provincias', async (req, res) => {
    const [rows] = await pool.query('SELECT * FROM provincia ORDER BY nome_provincia');
    res.json(rows);
});

app.get('/api/locations/municipios/:provinciaId', async (req, res) => {
    const [rows] = await pool.query('SELECT * FROM municipio WHERE id_provincia = ? ORDER BY nome_municipio', [req.params.provinciaId]);
    res.json(rows);
});

app.get('/api/locations/bairros/:municipioId', async (req, res) => {
    const [rows] = await pool.query('SELECT * FROM bairro WHERE id_municipio = ? ORDER BY nome_bairro', [req.params.municipioId]);
    res.json(rows);
});

app.get('/api/locations/categorias', async (req, res) => {
    const [rows] = await pool.query('SELECT * FROM categoria ORDER BY nome_categoria');
    res.json(rows);
});

// Upload de foto
app.post('/api/upload', upload.single('foto'), (req, res) => {
    if (!req.file) return res.status(400).json({ success: false, error: 'Nenhum ficheiro enviado.' });
    res.json({ success: true, foto_url: `/uploads/${req.file.filename}` });
});

// ============================================
// ROTAS DE DENÚNCIAS (CIDADÃO)
// ============================================
app.get('/api/denuncias', async (req, res) => {
    try {
        const query = `
            SELECT o.id_ocorrencia, o.titulo, o.descricao, o.foto_url, o.status, o.data_ocorrencia, o.id_usuario,
                   b.nome_bairro, m.nome_municipio, p.nome_provincia, c.nome_categoria,
                   CONCAT(u.primeiro_nome, ' ', u.ultimo_nome) AS autor_nome
            FROM ocorrencia o
            JOIN bairro b ON o.id_bairro = b.id_bairro
            JOIN municipio m ON o.id_municipio = m.id_municipio
            JOIN provincia p ON o.id_provincia = p.id_provincia
            JOIN categoria c ON o.id_categoria = c.id_categoria
            JOIN usuario u ON o.id_usuario = u.id_usuario
            ORDER BY o.data_ocorrencia DESC`;
        const [rows] = await pool.query(query);
        res.json(rows);
    } catch (err) { res.status(500).json({ error: err.message }); }
});

app.get('/api/denuncias/:id', async (req, res) => {
    try {
        const query = `
            SELECT o.*, b.nome_bairro, m.nome_municipio, p.nome_provincia, c.nome_categoria,
                   CONCAT(u.primeiro_nome, ' ', u.ultimo_nome) AS autor_nome
            FROM ocorrencia o
            JOIN bairro b ON o.id_bairro = b.id_bairro
            JOIN municipio m ON o.id_municipio = m.id_municipio
            JOIN provincia p ON o.id_provincia = p.id_provincia
            JOIN categoria c ON o.id_categoria = c.id_categoria
            JOIN usuario u ON o.id_usuario = u.id_usuario
            WHERE o.id_ocorrencia = ?`;
        const [rows] = await pool.query(query, [req.params.id]);
        if (rows.length === 0) return res.status(404).json({ error: 'Denúncia não encontrada' });
        res.json(rows[0]);
    } catch (err) { res.status(500).json({ error: err.message }); }
});

// CRIAR DENÚNCIA
app.post('/api/denuncias', async (req, res) => {
    if (!req.session.user) return res.status(401).json({ success: false, error: 'Inicie sessão primeiro.' });
    const { titulo, descricao, foto_url, id_categoria, id_provincia, id_municipio, id_bairro } = req.body;
    try {
        await pool.query(
            'INSERT INTO ocorrencia (titulo, descricao, foto_url, id_usuario, id_categoria, id_provincia, id_municipio, id_bairro, status) VALUES (?, ?, ?, ?, ?, ?, ?, ?, "pendente")',
            [titulo, descricao, foto_url, req.session.user.id_usuario, id_categoria, id_provincia, id_municipio, id_bairro]
        );
        res.json({ success: true });
    } catch (err) { res.status(500).json({ success: false, error: err.message }); }
});

// EDITAR DENÚNCIA (COM SUPORTE A IMAGEM)
app.put('/api/denuncias/:id', async (req, res) => {
    if (!req.session.user) return res.status(401).json({ success: false, error: 'Inicie sessão primeiro.' });
    const { titulo, descricao, foto_url, id_categoria, id_provincia, id_municipio, id_bairro } = req.body;
    try {
        const [verificar] = await pool.query('SELECT id_usuario, foto_url FROM ocorrencia WHERE id_ocorrencia = ?', [req.params.id]);
        if (verificar.length === 0) return res.status(404).json({ success: false, error: 'Denúncia não encontrada.' });
        
        if (verificar[0].id_usuario !== req.session.user.id_usuario && req.session.user.tipo !== 'admin') {
            return res.status(403).json({ success: false, error: 'Você só pode editar as suas próprias denúncias.' });
        }

        // Se a foto foi alterada, deleta a antiga do disco
        if (foto_url !== verificar[0].foto_url && verificar[0].foto_url) {
            const oldPhotoPath = path.join(__dirname, verificar[0].foto_url);
            if (fs.existsSync(oldPhotoPath)) {
                fs.unlinkSync(oldPhotoPath);
            }
        }

        await pool.query(
            'UPDATE ocorrencia SET titulo=?, descricao=?, foto_url=?, id_categoria=?, id_provincia=?, id_municipio=?, id_bairro=? WHERE id_ocorrencia=?',
            [titulo, descricao, foto_url, id_categoria, id_provincia, id_municipio, id_bairro, req.params.id]
        );
        res.json({ success: true });
    } catch (err) { res.status(500).json({ success: false, error: err.message }); }
});

// ELIMINAR DENÚNCIA
app.delete('/api/denuncias/:id', async (req, res) => {
    if (!req.session.user) return res.status(401).json({ success: false, error: 'Inicie sessão primeiro.' });
    try {
        const [verificar] = await pool.query('SELECT id_usuario, foto_url FROM ocorrencia WHERE id_ocorrencia = ?', [req.params.id]);
        if (verificar.length === 0) return res.status(404).json({ success: false, error: 'Denúncia não encontrada.' });
        
        if (verificar[0].id_usuario !== req.session.user.id_usuario && req.session.user.tipo !== 'admin') {
            return res.status(403).json({ success: false, error: 'Você só pode eliminar as suas próprias denúncias.' });
        }

        if (verificar[0].foto_url) {
            const photoPath = path.join(__dirname, verificar[0].foto_url);
            if (fs.existsSync(photoPath)) {
                fs.unlinkSync(photoPath);
            }
        }

        await pool.query('DELETE FROM ocorrencia WHERE id_ocorrencia = ?', [req.params.id]);
        res.json({ success: true });
    } catch (err) { res.status(500).json({ success: false, error: err.message }); }
});

// ============================================
// ROTAS DE ADMINISTRAÇÃO
// ============================================
app.get('/api/admin/stats', isAdmin, async (req, res) => {
    try {
        const [[{total}]] = await pool.query('SELECT COUNT(*) as total FROM ocorrencia');
        const [[{pendentes}]] = await pool.query('SELECT COUNT(*) as pendentes FROM ocorrencia WHERE status="pendente"');
        const [[{analise}]] = await pool.query('SELECT COUNT(*) as analise FROM ocorrencia WHERE status="em_analise"');
        const [[{resolvidos}]] = await pool.query('SELECT COUNT(*) as resolvidos FROM ocorrencia WHERE status="resolvido"');
        const [[{usuarios}]] = await pool.query('SELECT COUNT(*) as usuarios FROM usuario');
        res.json({ totalDenuncias: total, pendentes, emAnalise: analise, resolvidos, totalUsuarios: usuarios });
    } catch (err) { res.status(500).json({ error: err.message }); }
});

app.get('/api/admin/charts-data', isAdmin, async (req, res) => {
    try {
        const [municipios] = await pool.query(`
            SELECT m.nome_municipio, COUNT(o.id_ocorrencia) as total
            FROM municipio m
            LEFT JOIN ocorrencia o ON m.id_municipio = o.id_municipio
            GROUP BY m.id_municipio
            ORDER BY total DESC
            LIMIT 10
        `);
        res.json({ municipios });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.get('/api/admin/denuncias', isAdmin, async (req, res) => {
    const query = `
        SELECT o.id_ocorrencia, o.titulo, o.status, o.data_ocorrencia, o.descricao, o.id_categoria, o.id_provincia, o.id_municipio, o.id_bairro, o.id_usuario,
               c.nome_categoria,
               CONCAT(u.primeiro_nome, ' ', u.ultimo_nome) AS autor_nome,
               b.nome_bairro, m.nome_municipio, p.nome_provincia
        FROM ocorrencia o
        JOIN categoria c ON o.id_categoria = c.id_categoria
        JOIN usuario u ON o.id_usuario = u.id_usuario
        LEFT JOIN bairro b ON o.id_bairro = b.id_bairro
        LEFT JOIN municipio m ON o.id_municipio = m.id_municipio
        LEFT JOIN provincia p ON o.id_provincia = p.id_provincia
        ORDER BY o.data_ocorrencia DESC`;
    const [rows] = await pool.query(query);
    res.json(rows);
});

app.put('/api/admin/denuncias/:id/status', isAdmin, async (req, res) => {
    const { status } = req.body;
    await pool.query('UPDATE ocorrencia SET status = ? WHERE id_ocorrencia = ?', [status, req.params.id]);
    res.json({ success: true });
});

app.get('/api/admin/usuarios', isAdmin, async (req, res) => {
    const [rows] = await pool.query('SELECT id_usuario, primeiro_nome, ultimo_nome, email, telefone, bi, status, tipo, data_registro FROM usuario ORDER BY data_registro DESC');
    res.json(rows);
});

app.delete('/api/admin/usuarios/:id', isAdmin, async (req, res) => {
    try {
        await pool.query('DELETE FROM usuario WHERE id_usuario = ?', [req.params.id]);
        res.json({ success: true });
    } catch (err) {
        res.status(500).json({ success: false, error: err.message });
    }
});

app.put('/api/admin/usuarios/:id/status', isAdmin, async (req, res) => {
    const { status } = req.body;
    await pool.query('UPDATE usuario SET status = ? WHERE id_usuario = ?', [status, req.params.id]);
    res.json({ success: true });
});

app.get('/api/denuncia/:id/detalhes', isAdmin, async (req, res) => {
    try {
        const query = `
            SELECT o.*, 
                   CONCAT(u.primeiro_nome, ' ', u.ultimo_nome) AS autor_nome,
                   u.email AS autor_email,
                   u.telefone AS autor_telefone,
                   c.nome_categoria,
                   b.nome_bairro,
                   m.nome_municipio,
                   p.nome_provincia
            FROM ocorrencia o
            JOIN usuario u ON o.id_usuario = u.id_usuario
            JOIN categoria c ON o.id_categoria = c.id_categoria
            LEFT JOIN bairro b ON o.id_bairro = b.id_bairro
            LEFT JOIN municipio m ON o.id_municipio = m.id_municipio
            LEFT JOIN provincia p ON o.id_provincia = p.id_provincia
            WHERE o.id_ocorrencia = ?
        `;
        const [rows] = await pool.query(query, [req.params.id]);
        if (rows.length === 0) return res.status(404).json({ error: 'Denúncia não encontrada' });
        res.json(rows[0]);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`Servidor EcoTec a rodar na porta ${PORT}`));