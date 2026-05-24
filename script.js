// ============================================
// VARIÁVEIS GLOBAIS
// ============================================
let currentUser = null;
let fotoSelecionada = null;

// ============================================
// TOAST
// ============================================
function showToast(msg, type = 'success') {
    const toast = document.getElementById('toast');
    const toastMsg = document.getElementById('toastMsg');
    const icon = toast.querySelector('i');
    
    if (type === 'error') {
        icon.className = 'fas fa-exclamation-circle';
        toast.style.background = '#dc3545';
    } else {
        icon.className = 'fas fa-check-circle';
        toast.style.background = '#1a5c2a';
    }
    
    toastMsg.textContent = msg;
    toast.classList.add('show');
    
    setTimeout(() => {
        toast.classList.remove('show');
    }, 3000);
}

// ============================================
// MENU MOBILE
// ============================================
function toggleMenu() {
    document.getElementById('mobileMenu').classList.toggle('open');
}

function closeMenu() {
    document.getElementById('mobileMenu').classList.remove('open');
}

// ============================================
// MODAL
// ============================================
function openModal(tab) {
    document.getElementById('modalOverlay').classList.add('open');
    switchTab(tab);
}

function closeModal() {
    document.getElementById('modalOverlay').classList.remove('open');
}

// ============================================
// SESSÕES E FLUXOS
// ============================================
function closeModalIfBG(e) {
    if (e.target === document.getElementById('modalOverlay')) closeModal();
}

function switchTab(tab) {
    const formLogin = document.getElementById('formLogin');
    const formCadastro = document.getElementById('formCadastro');
    const tabs = document.querySelectorAll('.modal-tab');
    
    if (tab === 'login') {
        formLogin.style.display = 'block';
        formCadastro.style.display = 'none';
        tabs[0].classList.add('active');
        tabs[1].classList.remove('active');
    } else {
        formLogin.style.display = 'none';
        formCadastro.style.display = 'block';
        tabs[0].classList.remove('active');
        tabs[1].classList.add('active');
    }
}

// ============================================
// AUTENTICAÇÃO
// ============================================
async function login() {
    const email = document.getElementById('loginEmail').value.trim();
    const senha = document.getElementById('loginSenha').value;
    
    if (!email || !senha) {
        showToast('Preencha email e senha', 'error');
        return;
    }
    
    try {
        const response = await fetch('/api/auth/login', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email, senha })
        });
        
        const data = await response.json();
        
        if (data.success) {
            currentUser = data.user;
            atualizarInterface();
            closeModal();
            showToast(`Bem-vindo, ${currentUser.nome.split(' ')[0]}!`);
            carregarOcorrencias();
            
            document.getElementById('loginEmail').value = '';
            document.getElementById('loginSenha').value = '';
        } else {
            showToast(data.error, 'error');
        }
    } catch (error) {
        showToast('Erro ao fazer login', 'error');
    }
}

async function registrar() {
    const primeiro_nome = document.getElementById('cadNome').value.trim();
    const ultimo_nome = document.getElementById('cadSobrenome').value.trim();
    const email = document.getElementById('cadEmail').value.trim();
    const telefone = document.getElementById('cadTelefone').value.trim();
    const bi = document.getElementById('cadBi').value.trim();
    const senha = document.getElementById('cadSenha').value;
    
    if (!primeiro_nome || !ultimo_nome || !email || !bi || !senha) {
        showToast('Preencha todos os campos obrigatórios (*)', 'error');
        return;
    }
    
    if (senha.length < 6) {
        showToast('A senha deve ter pelo menos 6 caracteres', 'error');
        return;
    }
    
    if (!email.includes('@')) {
        showToast('Digite um email válido', 'error');
        return;
    }
    
    try {
        const response = await fetch('/api/auth/register', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                primeiro_nome,
                ultimo_nome,
                email,
                senha,
                telefone: telefone || null,
                bi
            })
        });
        
        const data = await response.json();
        
        if (data.success) {
            currentUser = data.user;
            atualizarInterface();
            closeModal();
            showToast('Conta criada com sucesso! Bem-vindo(a)!');
            carregarOcorrencias();
            
            document.getElementById('cadNome').value = '';
            document.getElementById('cadSobrenome').value = '';
            document.getElementById('cadEmail').value = '';
            document.getElementById('cadTelefone').value = '';
            document.getElementById('cadBi').value = '';
            document.getElementById('cadSenha').value = '';
        } else {
            showToast(data.error, 'error');
        }
    } catch (error) {
        showToast('Erro ao registrar', 'error');
    }
}

async function logout() {
    await fetch('/api/auth/logout', { method: 'POST' });
    currentUser = null;
    atualizarInterface();
    showToast('Você saiu da sua conta');
    carregarOcorrencias();
}

async function verificarSessao() {
    try {
        const response = await fetch('/api/auth/session');
        const data = await response.json();
        
        if (data.authenticated) {
            currentUser = data.user;
            atualizarInterface();
        }
    } catch (error) {
        console.error('Erro ao verificar sessão:', error);
    }
}

function atualizarInterface() {
    const navBtns = document.getElementById('navBtns');
    const userInfo = document.getElementById('userInfo');
    const userName = document.getElementById('userName');
    const btnDashboard = document.getElementById('btnDashboard');
    const mobileAuthBtns = document.getElementById('mobileAuthBtns');
    
    if (currentUser) {
        navBtns.style.display = 'none';
        userInfo.style.display = 'flex';
        userName.textContent = `Olá, ${currentUser.nome.split(' ')[0]}`;
        
        if (currentUser.tipo === 'admin') {
            btnDashboard.style.display = 'block';
        } else {
            btnDashboard.style.display = 'none';
        }
        
        if (mobileAuthBtns) {
            mobileAuthBtns.innerHTML = `
                <div style="color: #fff; padding: 12px;">Olá, ${currentUser.nome}</div>
                <button class="btn-logout" onclick="logout();closeMenu();">Sair</button>
                ${currentUser.tipo === 'admin' ? '<button class="btn-dashboard" onclick="window.location.href=\'dashboard.html\'">Dashboard</button>' : ''}
            `;
        }
    } else {
        navBtns.style.display = 'flex';
        userInfo.style.display = 'none';
        
        if (mobileAuthBtns) {
            mobileAuthBtns.innerHTML = `
                <button class="btn-login" onclick="openModal('login');closeMenu()">Entrar</button>
                <button class="btn-cadastro" onclick="openModal('cadastro');closeMenu()">Cadastrar</button>
            `;
        }
    }
}

// ============================================
// LOCALIZAÇÕES
// ============================================
async function carregarProvincias() {
    try {
        const response = await fetch('/api/locations/provincias');
        const provincias = await response.json();
        const select = document.getElementById('provincia');
        
        select.innerHTML = '<option value="">Selecione a província</option>';
        provincias.forEach(p => {
            select.innerHTML += `<option value="${p.id_provincia}">${p.nome_provincia}</option>`;
        });
        
        select.addEventListener('change', carregarMunicipios);
    } catch (error) {
        console.error('Erro ao carregar províncias:', error);
    }
}

async function carregarMunicipios() {
    const idProvincia = document.getElementById('provincia').value;
    const selectMunicipio = document.getElementById('municipio');
    const selectBairro = document.getElementById('bairro');
    
    if (!idProvincia) {
        selectMunicipio.innerHTML = '<option value="">Selecione primeiro a província</option>';
        selectMunicipio.disabled = true;
        selectBairro.innerHTML = '<option value="">Selecione primeiro o município</option>';
        selectBairro.disabled = true;
        return;
    }
    
    try {
        const response = await fetch(`/api/locations/municipios/${idProvincia}`);
        const municipios = await response.json();
        
        selectMunicipio.disabled = false;
        selectMunicipio.innerHTML = '<option value="">Selecione o município</option>';
        municipios.forEach(m => {
            selectMunicipio.innerHTML += `<option value="${m.id_municipio}">${m.nome_municipio}</option>`;
        });
        
        selectMunicipio.addEventListener('change', carregarBairros);
    } catch (error) {
        console.error('Erro ao carregar municípios:', error);
    }
}

async function carregarBairros() {
    const idMunicipio = document.getElementById('municipio').value;
    const selectBairro = document.getElementById('bairro');
    
    if (!idMunicipio) {
        selectBairro.innerHTML = '<option value="">Selecione primeiro o município</option>';
        selectBairro.disabled = true;
        return;
    }
    
    try {
        const response = await fetch(`/api/locations/bairros/${idMunicipio}`);
        const bairros = await response.json();
        
        selectBairro.disabled = false;
        selectBairro.innerHTML = '<option value="">Selecione o bairro</option>';
        bairros.forEach(b => {
            selectBairro.innerHTML += `<option value="${b.id_bairro}">${b.nome_bairro}</option>`;
        });
    } catch (error) {
        console.error('Erro ao carregar bairros:', error);
    }
}

async function carregarCategorias() {
    try {
        const response = await fetch('/api/locations/categorias');
        const categorias = await response.json();
        const select = document.getElementById('categoria');
        
        select.innerHTML = '<option value="">Selecione a categoria</option>';
        categorias.forEach(c => {
            select.innerHTML += `<option value="${c.id_categoria}">${c.nome_categoria}</option>`;
        });
    } catch (error) {
        console.error('Erro ao carregar categorias:', error);
    }
}

// ============================================
// UPLOAD FOTO
// ============================================
function setupFotoUpload() {
    const fotoInput = document.getElementById('fotoInput');
    const previewFoto = document.getElementById('previewFoto');
    const previewImg = document.getElementById('previewImg');
    
    fotoInput.addEventListener('change', async (e) => {
        const file = e.target.files[0];
        if (!file) return;
        
        const tiposPermitidos = ['image/jpeg', 'image/png', 'image/jpg'];
        if (!tiposPermitidos.includes(file.type)) {
            showToast('Formato não suportado. Use JPG ou PNG', 'error');
            return;
        }
        
        if (file.size > 10 * 1024 * 1024) {
            showToast('A imagem deve ter no máximo 10MB', 'error');
            return;
        }
        
        const reader = new FileReader();
        reader.onload = function(e) {
            previewImg.src = e.target.result;
            previewFoto.style.display = 'block';
        };
        reader.readAsDataURL(file);
        
        const formData = new FormData();
        formData.append('foto', file);
        
        try {
            const response = await fetch('/api/upload', {
                method: 'POST',
                body: formData
            });
            
            const data = await response.json();
            if (data.success) {
                fotoSelecionada = data.foto_url;
                showToast('Foto enviada com sucesso!');
            } else {
                showToast('Erro ao enviar foto', 'error');
            }
        } catch (error) {
            showToast('Erro ao enviar foto', 'error');
        }
    });
}

function removerFoto() {
    fotoSelecionada = null;
    document.getElementById('fotoInput').value = '';
    document.getElementById('previewFoto').style.display = 'none';
    document.getElementById('previewImg').src = '';
}

// ============================================
// ENVIAR / ATUALIZAR DENÚNCIA
// ============================================
async function enviarDenuncia(e) {
    e.preventDefault();
    
    if (!currentUser) {
        showToast('Faça login para enviar uma denúncia', 'error');
        openModal('login');
        return;
    }
    
    const formulario = document.getElementById('denunciaForm');
    const idEdicao = formulario.dataset.modoEdicao; // Verifica se está editando
    
    const titulo = document.getElementById('titulo').value.trim();
    const descricao = document.getElementById('descricao').value.trim();
    const idCategoria = document.getElementById('categoria').value;
    const idProvincia = document.getElementById('provincia').value;
    const idMunicipio = document.getElementById('municipio').value;
    const idBairro = document.getElementById('bairro').value;
    
    if (!titulo || !descricao || !idCategoria || !idProvincia || !idMunicipio || !idBairro) {
        showToast('Preencha todos os campos obrigatórios', 'error');
        return;
    }
    
    const denuncia = {
        titulo,
        descricao,
        foto_url: fotoSelecionada,
        id_categoria: parseInt(idCategoria),
        id_provincia: parseInt(idProvincia),
        id_municipio: parseInt(idMunicipio),
        id_bairro: parseInt(idBairro)
    };
    
    try {
        const url = idEdicao ? `/api/denuncias/${idEdicao}` : '/api/denuncias';
        const metodo = idEdicao ? 'PUT' : 'POST';
        
        const response = await fetch(url, {
            method: metodo,
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(denuncia)
        });
        
        const data = await response.json();
        
        if (data.success) {
            showToast(idEdicao ? 'Denúncia editada com sucesso!' : 'Denúncia enviada com sucesso!');
            
            // Limpa o formulário e reseta o estado
            document.getElementById('titulo').value = '';
            document.getElementById('descricao').value = '';
            document.getElementById('provincia').value = '';
            document.getElementById('municipio').innerHTML = '<option value="">Selecione primeiro a província</option>';
            document.getElementById('municipio').disabled = true;
            document.getElementById('bairro').innerHTML = '<option value="">Selecione primeiro o município</option>';
            document.getElementById('bairro').disabled = true;
            document.getElementById('categoria').value = '';
            formulario.removeAttribute('data-modo-edicao');
            removerFoto();
            
            carregarOcorrencias();
            document.getElementById('ocorrencias').scrollIntoView({ behavior: 'smooth' });
        } else {
            showToast(data.error, 'error');
        }
    } catch (error) {
        showToast('Erro ao processar requisição', 'error');
    }
}

// ============================================
// CARREGAR OCORRÊNCIAS
// ============================================
async function carregarOcorrencias() {
    const grid = document.getElementById('ocorrenciasGrid');
    const loading = document.getElementById('loadingOcorrencias');
    
    loading.style.display = 'block';
    grid.innerHTML = '';
    
    try {
        const response = await fetch('/api/denuncias');
        const ocorrencias = await response.json();
        
        loading.style.display = 'none';
        
        if (ocorrencias.length === 0) {
            grid.innerHTML = `
                <div style="text-align: center; padding: 60px; background: var(--cinza-claro); border-radius: var(--radius);">
                    <i class="fas fa-leaf" style="font-size: 3rem; color: var(--verde-claro); margin-bottom: 16px;"></i>
                    <h3 style="margin-bottom: 10px;">Nenhuma denúncia ainda</h3>
                    <p>Seja o primeiro a fazer uma denúncia ambiental!</p>
                    <a href="#denuncia" class="btn-primary" style="margin-top: 16px; display: inline-flex;">Fazer Denúncia</a>
                </div>
            `;
            return;
        }
        
        grid.innerHTML = ocorrencias.map(occ => criarCardOcorrencia(occ)).join('');
        
        document.querySelectorAll('.btn-detalhes').forEach(btn => {
            btn.addEventListener('click', () => abrirDetalhes(btn.dataset.id));
        });
        
    } catch (error) {
        loading.style.display = 'none';
        grid.innerHTML = '<div style="text-align: center; color: red;">Erro ao carregar ocorrências</div>';
    }
}

function criarCardOcorrencia(occ) {
    const fotoUrl = occ.foto_url || 'https://via.placeholder.com/400x220?text=Sem+Imagem';
    const statusClass = `status-${occ.status}`;
    const statusText = {
        'pendente': 'Pendente',
        'em_analise': 'Em Análise',
        'resolvido': 'Resolvido'
    }[occ.status] || occ.status;
    
    // Condição lógica estruturada para validar a posse da publicação
    const ehDonoDaOcorrencia = currentUser && (occ.id_usuario === currentUser.id_usuario || occ.id_autor === currentUser.id_usuario);
    
    return `
        <div class="ocorrencia-card">
            <div class="ocorrencia-img">
                <img src="${fotoUrl}" alt="${escapeHtml(occ.titulo)}" onerror="this.src='https://via.placeholder.com/400x220?text=Sem+Imagem'">
            </div>
            <div class="ocorrencia-info">
                <h3 class="ocorrencia-titulo">${escapeHtml(occ.titulo)}</h3>
                <div class="ocorrencia-meta">
                    <span><i class="fas fa-map-marker-alt"></i> ${escapeHtml(occ.nome_bairro)}</span>
                    <span><i class="fas fa-tag"></i> ${escapeHtml(occ.nome_categoria)}</span>
                </div>
                <div class="ocorrencia-meta">
                    <span><i class="far fa-calendar"></i> ${new Date(occ.data_ocorrencia).toLocaleDateString('pt-AO')}</span>
                    <span class="ocorrencia-status ${statusClass}">${statusText}</span>
                </div>
                <p class="ocorrencia-descricao">${escapeHtml(occ.descricao.substring(0, 100))}${occ.descricao.length > 100 ? '...' : ''}</p>
                
                <div class="ocorrencia-acoes" style="display: flex; gap: 8px; margin-top: 15px;">
                    <button class="btn-detalhes" data-id="${occ.id_ocorrencia}" style="flex: 1;">
                        <i class="fas fa-eye"></i> Ver Detalhes
                    </button>
                    ${ehDonoDaOcorrencia ? `
                        <button class="btn-acao-user editar" onclick="prepararEdicao(${occ.id_ocorrencia})" title="Editar" style="background: #ffc107; color: #212529; border: none; padding: 0 14px; border-radius: 4px; cursor: pointer;">
                            <i class="fas fa-edit"></i>
                        </button>
                        <button class="btn-acao-user eliminar" onclick="eliminarOcorrencia(${occ.id_ocorrencia})" title="Eliminar" style="background: #dc3545; color: white; border: none; padding: 0 14px; border-radius: 4px; cursor: pointer;">
                            <i class="fas fa-trash-alt"></i>
                        </button>
                    ` : ''}
                </div>
            </div>
        </div>
    `;
}

// ============================================
// REQUISIÇÕES DE EDIÇÃO E REMOÇÃO DO USUÁRIO
// ============================================
async function prepararEdicao(id) {
    try {
        const response = await fetch(`/api/denuncias/${id}`);
        const occ = await response.json();
        
        document.getElementById('denuncia').scrollIntoView({ behavior: 'smooth' });
        
        document.getElementById('titulo').value = occ.titulo;
        document.getElementById('descricao').value = occ.descricao;
        document.getElementById('categoria').value = occ.id_categoria;
        
        document.getElementById('denunciaForm').dataset.modoEdicao = id;
        showToast('Modo de edição ativo! Modifique os dados acima.');
    } catch (error) {
        showToast('Erro ao capturar dados da denúncia', 'error');
    }
}

async function eliminarOcorrencia(id) {
    if (!confirm('Deseja realmente eliminar permanentemente esta ocorrência?')) return;
    
    try {
        const response = await fetch(`/api/denuncias/${id}`, {
            method: 'DELETE'
        });
        const data = await response.json();
        
        if (data.success) {
            showToast('Ocorrência removida com sucesso!');
            carregarOcorrencias();
        } else {
            showToast(data.error, 'error');
        }
    } catch (error) {
        showToast('Erro ao deletar ocorrência', 'error');
    }
}

// ============================================
// DETALHES
// ============================================
async function abrirDetalhes(id) {
    try {
        const response = await fetch(`/api/denuncias/${id}`);
        const occ = await response.json();
        
        const modal = document.getElementById('detalhesModal');
        const content = document.getElementById('detalhesContent');
        const fotoUrl = occ.foto_url || 'https://via.placeholder.com/600x400?text=Sem+Imagem';
        const statusClass = `status-${occ.status}`;
        const statusText = {
            'pendente': 'Pendente',
            'em_analise': 'Em Análise',
            'resolvido': 'Resolvido'
        }[occ.status] || occ.status;
        
        content.innerHTML = `
            <img src="${fotoUrl}" alt="${occ.titulo}" onerror="this.src='https://via.placeholder.com/600x400?text=Sem+Imagem'">
            <h2 style="color: var(--verde-escuro); margin: 15px 0 10px;">${escapeHtml(occ.titulo)}</h2>
            <div style="display: flex; gap: 12px; flex-wrap: wrap; margin-bottom: 15px;">
                <span class="ocorrencia-status ${statusClass}">${statusText}</span>
                <span><i class="fas fa-user"></i> ${escapeHtml(occ.autor_nome)}</span>
                <span><i class="far fa-calendar"></i> ${new Date(occ.data_ocorrencia).toLocaleDateString('pt-AO')}</span>
            </div>
            <div style="margin-bottom: 15px;">
                <strong><i class="fas fa-map-marker-alt"></i> Localização:</strong><br>
                ${escapeHtml(occ.nome_bairro)} - ${escapeHtml(occ.nome_municipio)} - ${escapeHtml(occ.nome_provincia)}
            </div>
            <div style="margin-bottom: 15px;">
                <strong><i class="fas fa-tag"></i> Categoria:</strong><br>
                ${escapeHtml(occ.nome_categoria)}
            </div>
            <div>
                <strong><i class="fas fa-align-left"></i> Descrição Completa:</strong><br>
                <p style="margin-top: 10px; line-height: 1.6;">${escapeHtml(occ.descricao)}</p>
            </div>
        `;
        
        modal.classList.add('open');
        
    } catch (error) {
        showToast('Erro ao carregar detalhes', 'error');
    }
}

function closeDetalhesModal() {
    document.getElementById('detalhesModal').classList.remove('open');
}

function closeDetalhesModalIfBG(e) {
    if (e.target === document.getElementById('detalhesModal')) closeDetalhesModal();
}

// ============================================
// UTILITÁRIOS
// ============================================
function escapeHtml(text) {
    if (!text) return '';
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

// ============================================
// SCROLL
// ============================================
window.addEventListener('scroll', () => {
    const scrollTop = document.getElementById('scrollTop');
    if (window.scrollY > 400) scrollTop.classList.add('visible');
    else scrollTop.classList.remove('visible');
    
    const sections = ['home', 'como', 'denuncia', 'ocorrencias', 'historia', 'devs'];
    let current = '';
    sections.forEach(id => {
        const el = document.getElementById(id);
        if (el && window.scrollY >= el.offsetTop - 150) current = id;
    });
    
    document.querySelectorAll('nav ul a').forEach(a => {
        a.classList.remove('active');
        if (a.getAttribute('href') === '#' + current) a.classList.add('active');
    });
});

window.addEventListener('load', () => {
    setTimeout(() => {
        const lb = document.querySelector('.loading-bar');
        if (lb) lb.style.opacity = '0';
    }, 500);
});

// ============================================
// INICIALIZAÇÃO
// ============================================
document.addEventListener('DOMContentLoaded', async () => {
    await verificarSessao();
    await carregarProvincias();
    await carregarCategorias();
    await carregarOcorrencias();
    setupFotoUpload();
    
    const denunciaForm = document.getElementById('denunciaForm');
    if (denunciaForm) {
        denunciaForm.addEventListener('submit', enviarDenuncia);
    }
});