require('dotenv').config();
const express = require('express');
const session = require('express-session');
const cors = require('cors');
const path = require('path');
const multer = require('multer');
const fs = require('fs');
const mysql = require('mysql2');

const app = express();
const PORT = process.env.PORT || 3000;

// ==================== CONEXÃO COM BANCO ====================
const pool = mysql.createPool({
    host: process.env.DB_HOST || 'localhost',
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'ecotec',
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0
});

const db = pool.promise();

// ==================== MIDDLEWARES ====================
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static(__dirname));

// Sessão
app.use(session({
    secret: process.env.SESSION_SECRET || 'ecotec_secret_key_2026',
    resave: false,
    saveUninitialized: false,
    cookie: { maxAge: 24 * 60 * 60 * 1000 }
}));

// ==================== UPLOAD DE FOTOS ====================
const uploadDir = path.join(__dirname, 'uploads');
if (!fs.existsSync(uploadDir)) {
    fs.mkdirSync(uploadDir, { recursive: true });
}

const storage = multer.diskStorage({
    destination: (req, file, cb) => cb(null, uploadDir),
    filename: (req, file, cb) => {
        const uniqueName = Date.now() + '-' + Math.round(Math.random() * 1E9) + path.extname(file.originalname);
        cb(null, uniqueName);
    }
});

const upload = multer({
    storage: storage,
    limits: { fileSize: 10 * 1024 * 1024 },
    fileFilter: (req, file, cb) => {
        const allowed = ['image/jpeg', 'image/png', 'image/jpg'];
        if (allowed.includes(file.mimetype)) cb(null, true);
        else cb(new Error('Formato não suportado'));
    }
});

// ==================== MIDDLEWARE DE AUTENTICAÇÃO ====================
const isAuthenticated = (req, res, next) => {
    if (req.session && req.session.userId) next();
    else res.status(401).json({ error: 'Não autenticado' });
};

const isAdmin = async (req, res, next) => {
    if (!req.session || !req.session.userId) return res.status(401).json({ error: 'Não autenticado' });
    try {
        const [rows] = await db.query('SELECT tipo FROM usuario WHERE id_usuario = ?', [req.session.userId]);
        if (rows.length > 0 && rows[0].tipo === 'admin') next();
        else res.status(403).json({ error: 'Acesso negado. Apenas administradores.' });
    } catch (error) {
        res.status(500).json({ error: 'Erro ao verificar permissões' });
    }
};

// ==================== ROTAS DE AUTENTICAÇÃO ====================
// LOGIN - COMPARAÇÃO DIRETA SEM CRIPTOGRAFIA
app.post('/api/auth/login', async (req, res) => {
    const { email, senha } = req.body;
    
    console.log('🔐 Tentativa de login:', { email });
    
    if (!email || !senha) {
        return res.status(400).json({ error: 'Preencha email e senha' });
    }
    
    try {
        const [rows] = await db.query('SELECT * FROM usuario WHERE email = ?', [email]);
        
        if (rows.length === 0) {
            console.log('❌ Usuário não encontrado:', email);
            return res.status(401).json({ error: 'Email ou senha incorretos' });
        }
        
        const user = rows[0];
        console.log('✅ Usuário encontrado:', { 
            id: user.id_usuario, 
            email: user.email, 
            tipo: user.tipo, 
            status: user.status,
            senha_no_banco: user.senha,
            senha_digitada: senha
        });
        
        if (user.status === 'bloqueado') {
            return res.status(401).json({ error: 'Conta bloqueada. Contacte o administrador.' });
        }
        
        // COMPARAÇÃO DIRETA SEM CRIPTOGRAFIA
        const senhaValida = (senha === user.senha);
        console.log('🔑 Senha válida (comparação direta):', senhaValida);
        
        if (!senhaValida) {
            return res.status(401).json({ error: 'Email ou senha incorretos' });
        }
        
        req.session.userId = user.id_usuario;
        req.session.userTipo = user.tipo;
        req.session.userNome = user.primeiro_nome + ' ' + user.ultimo_nome;
        
        console.log('🎉 Login bem sucedido!');
        
        res.json({
            success: true,
            user: {
                id: user.id_usuario,
                nome: user.primeiro_nome + ' ' + user.ultimo_nome,
                email: user.email,
                tipo: user.tipo
            }
        });
    } catch (error) {
        console.error('Erro no login:', error);
        res.status(500).json({ error: 'Erro ao fazer login' });
    }
});

// REGISTRO - SEM CRIPTOGRAFIA
app.post('/api/auth/register', async (req, res) => {
    const { primeiro_nome, ultimo_nome, email, senha, telefone, bi } = req.body;
    
    console.log('📝 Tentativa de registro:', { primeiro_nome, ultimo_nome, email });
    
    if (!primeiro_nome || !ultimo_nome || !email || !senha || !bi) {
        return res.status(400).json({ error: 'Preencha todos os campos obrigatórios (*)' });
    }
    
    if (senha.length < 6) {
        return res.status(400).json({ error: 'A senha deve ter pelo menos 6 caracteres' });
    }
    
    if (!email.includes('@')) {
        return res.status(400).json({ error: 'Digite um email válido' });
    }
    
    try {
        const [existing] = await db.query('SELECT id_usuario FROM usuario WHERE email = ? OR bi = ?', [email, bi]);
        if (existing.length > 0) {
            return res.status(400).json({ error: 'Email ou BI já cadastrado' });
        }
        
        // Salva a senha em texto plano (sem criptografia)
        const [result] = await db.query(
            'INSERT INTO usuario (primeiro_nome, ultimo_nome, email, senha, telefone, bi, tipo, status) VALUES (?, ?, ?, ?, ?, ?, "cidadao", "ativo")',
            [primeiro_nome, ultimo_nome, email, senha, telefone || null, bi]
        );
        
        console.log('✅ Usuário registrado com sucesso:', result.insertId);
        
        req.session.userId = result.insertId;
        req.session.userTipo = 'cidadao';
        req.session.userNome = primeiro_nome + ' ' + ultimo_nome;
        
        res.json({
            success: true,
            user: {
                id: result.insertId,
                nome: primeiro_nome + ' ' + ultimo_nome,
                email: email,
                tipo: 'cidadao'
            }
        });
    } catch (error) {
        console.error('Erro no registro:', error);
        res.status(500).json({ error: 'Erro ao registrar usuário' });
    }
});

app.post('/api/auth/logout', (req, res) => {
    req.session.destroy();
    res.json({ success: true });
});

app.get('/api/auth/session', async (req, res) => {
    if (!req.session || !req.session.userId) {
        return res.json({ authenticated: false });
    }
    
    try {
        const [rows] = await db.query(
            'SELECT id_usuario, primeiro_nome, ultimo_nome, email, tipo FROM usuario WHERE id_usuario = ?',
            [req.session.userId]
        );
        
        if (rows.length === 0) {
            req.session.destroy();
            return res.json({ authenticated: false });
        }
        
        res.json({
            authenticated: true,
            user: {
                id: rows[0].id_usuario,
                nome: rows[0].primeiro_nome + ' ' + rows[0].ultimo_nome,
                email: rows[0].email,
                tipo: rows[0].tipo
            }
        });
    } catch (error) {
        console.error('Erro ao verificar sessão:', error);
        res.status(500).json({ error: 'Erro ao verificar sessão' });
    }
});

// ==================== ROTAS DE LOCALIZAÇÕES ====================
app.get('/api/locations/provincias', async (req, res) => {
    try {
        const [rows] = await db.query('SELECT id_provincia, nome_provincia FROM provincia');
        res.json(rows);
    } catch (error) {
        res.status(500).json({ error: 'Erro ao buscar províncias' });
    }
});

app.get('/api/locations/municipios/:id_provincia', async (req, res) => {
    try {
        const [rows] = await db.query('SELECT id_municipio, nome_municipio FROM municipio WHERE id_provincia = ?', [req.params.id_provincia]);
        res.json(rows);
    } catch (error) {
        res.status(500).json({ error: 'Erro ao buscar municípios' });
    }
});

app.get('/api/locations/bairros/:id_municipio', async (req, res) => {
    try {
        const [rows] = await db.query('SELECT id_bairro, nome_bairro FROM bairro WHERE id_municipio = ?', [req.params.id_municipio]);
        res.json(rows);
    } catch (error) {
        res.status(500).json({ error: 'Erro ao buscar bairros' });
    }
});

app.get('/api/locations/categorias', async (req, res) => {
    try {
        const [rows] = await db.query('SELECT id_categoria, nome_categoria FROM categoria');
        res.json(rows);
    } catch (error) {
        res.status(500).json({ error: 'Erro ao buscar categorias' });
    }
});

// ==================== ROTAS DE DENÚNCIAS ====================
app.post('/api/denuncias', isAuthenticated, async (req, res) => {
    const { titulo, descricao, foto_url, id_categoria, id_provincia, id_municipio, id_bairro } = req.body;
    
    if (!titulo || !descricao || !id_categoria || !id_provincia || !id_municipio || !id_bairro) {
        return res.status(400).json({ error: 'Preencha todos os campos obrigatórios' });
    }
    
    try {
        const [result] = await db.query(
            `INSERT INTO ocorrencia (titulo, descricao, foto_url, id_usuario, id_categoria, id_provincia, id_municipio, id_bairro, status) 
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'pendente')`,
            [titulo, descricao, foto_url || null, req.session.userId, id_categoria, id_provincia, id_municipio, id_bairro]
        );
        res.json({ success: true, id_ocorrencia: result.insertId });
    } catch (error) {
        console.error('Erro ao registrar denúncia:', error);
        res.status(500).json({ error: 'Erro ao registrar denúncia' });
    }
});

app.get('/api/denuncias', async (req, res) => {
    try {
        const [rows] = await db.query(`
            SELECT o.*, c.nome_categoria, p.nome_provincia, m.nome_municipio, b.nome_bairro,
                   CONCAT(u.primeiro_nome, ' ', u.ultimo_nome) as autor_nome
            FROM ocorrencia o
            JOIN categoria c ON o.id_categoria = c.id_categoria
            JOIN provincia p ON o.id_provincia = p.id_provincia
            JOIN municipio m ON o.id_municipio = m.id_municipio
            JOIN bairro b ON o.id_bairro = b.id_bairro
            JOIN usuario u ON o.id_usuario = u.id_usuario
            ORDER BY o.data_ocorrencia DESC
        `);
        res.json(rows);
    } catch (error) {
        console.error('Erro ao buscar denúncias:', error);
        res.status(500).json({ error: 'Erro ao buscar denúncias' });
    }
});

app.get('/api/denuncias/:id', async (req, res) => {
    try {
        const [rows] = await db.query(`
            SELECT o.*, c.nome_categoria, p.nome_provincia, m.nome_municipio, b.nome_bairro,
                   CONCAT(u.primeiro_nome, ' ', u.ultimo_nome) as autor_nome
            FROM ocorrencia o
            JOIN categoria c ON o.id_categoria = c.id_categoria
            JOIN provincia p ON o.id_provincia = p.id_provincia
            JOIN municipio m ON o.id_municipio = m.id_municipio
            JOIN bairro b ON o.id_bairro = b.id_bairro
            JOIN usuario u ON o.id_usuario = u.id_usuario
            WHERE o.id_ocorrencia = ?
        `, [req.params.id]);
        
        if (rows.length === 0) return res.status(404).json({ error: 'Denúncia não encontrada' });
        res.json(rows[0]);
    } catch (error) {
        res.status(500).json({ error: 'Erro ao buscar denúncia' });
    }
});

// ==================== ROTAS DE ADMIN ====================
app.get('/api/admin/stats', isAdmin, async (req, res) => {
    try {
        const [totalDenuncias] = await db.query('SELECT COUNT(*) as total FROM ocorrencia');
        const [pendentes] = await db.query('SELECT COUNT(*) as total FROM ocorrencia WHERE status = "pendente"');
        const [emAnalise] = await db.query('SELECT COUNT(*) as total FROM ocorrencia WHERE status = "em_analise"');
        const [resolvidos] = await db.query('SELECT COUNT(*) as total FROM ocorrencia WHERE status = "resolvido"');
        const [totalUsuarios] = await db.query('SELECT COUNT(*) as total FROM usuario WHERE tipo = "cidadao"');
        
        res.json({
            totalDenuncias: totalDenuncias[0].total,
            pendentes: pendentes[0].total,
            emAnalise: emAnalise[0].total,
            resolvidos: resolvidos[0].total,
            totalUsuarios: totalUsuarios[0].total
        });
    } catch (error) {
        res.status(500).json({ error: 'Erro ao buscar estatísticas' });
    }
});

app.get('/api/admin/denuncias', isAdmin, async (req, res) => {
    try {
        const [rows] = await db.query(`
            SELECT o.*, c.nome_categoria, CONCAT(u.primeiro_nome, ' ', u.ultimo_nome) as autor_nome, u.email as autor_email
            FROM ocorrencia o
            JOIN categoria c ON o.id_categoria = c.id_categoria
            JOIN usuario u ON o.id_usuario = u.id_usuario
            ORDER BY o.data_ocorrencia DESC
        `);
        res.json(rows);
    } catch (error) {
        res.status(500).json({ error: 'Erro ao buscar denúncias' });
    }
});

app.put('/api/admin/denuncias/:id/status', isAdmin, async (req, res) => {
    const { status } = req.body;
    if (!['pendente', 'em_analise', 'resolvido'].includes(status)) {
        return res.status(400).json({ error: 'Status inválido' });
    }
    try {
        await db.query('UPDATE ocorrencia SET status = ? WHERE id_ocorrencia = ?', [status, req.params.id]);
        res.json({ success: true });
    } catch (error) {
        res.status(500).json({ error: 'Erro ao atualizar status' });
    }
});

app.get('/api/admin/usuarios', isAdmin, async (req, res) => {
    try {
        const [rows] = await db.query(`
            SELECT id_usuario, primeiro_nome, ultimo_nome, email, telefone, bi, tipo, status, data_registro 
            FROM usuario 
            ORDER BY data_registro DESC
        `);
        res.json(rows);
    } catch (error) {
        res.status(500).json({ error: 'Erro ao buscar usuários' });
    }
});

app.put('/api/admin/usuarios/:id/status', isAdmin, async (req, res) => {
    const { status } = req.body;
    if (!['ativo', 'bloqueado'].includes(status)) {
        return res.status(400).json({ error: 'Status inválido' });
    }
    try {
        await db.query('UPDATE usuario SET status = ? WHERE id_usuario = ?', [status, req.params.id]);
        res.json({ success: true });
    } catch (error) {
        res.status(500).json({ error: 'Erro ao atualizar usuário' });
    }
});

// ==================== UPLOAD ====================
app.post('/api/upload', upload.single('foto'), (req, res) => {
    if (!req.file) return res.status(400).json({ error: 'Nenhum arquivo enviado' });
    res.json({ success: true, foto_url: '/uploads/' + req.file.filename });
});

// ==================== INICIAR SERVIDOR ====================
app.listen(PORT, () => {
    console.log(`\n🚀 EcoTec rodando em http://localhost:${PORT}`);
    console.log(`📊 Dashboard: http://localhost:${PORT}/dashboard.html`);
    console.log(`\n🔑 CREDENCIAIS DE ACESSO (SENHA EM TEXTO PLANO):`);
    console.log(`   Admin: admin@ecotec.ao | Senha: Admin123@`);
    console.log(`   Teste: teste@email.com | Senha: teste123`);
    console.log(`\n⚠️  Certifique-se que o banco de dados está rodando!\n`);
});