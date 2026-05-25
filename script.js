let currentUser = null;
let fotoSelecionada = null;

// ============================================
// SISTEMA DE NOTIFICAÇÕES (TOAST)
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
// MODAL & MENUS
// ============================================
function toggleMenu() { document.getElementById('mobileMenu').classList.toggle('open'); }
function closeMenu() { document.getElementById('mobileMenu').classList.remove('open'); }
function openModal(tab) { document.getElementById('modalOverlay').classList.add('open'); switchTab(tab); }
function closeModal() { document.getElementById('modalOverlay').classList.remove('open'); }
function closeModalIfBG(e) { if (e.target === document.getElementById('modalOverlay')) closeModal(); }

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
// AUTENTICAÇÃO DA SESSÃO
// ============================================
async function login() {
    const email = document.getElementById('loginEmail').value.trim();
    const senha = document.getElementById('loginSenha').value;
    
    if (!email || !senha) return showToast('Preencha todos os campos', 'error');
    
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
            showToast(`Bem-vindo de volta!`);
            carregarOcorrencias();
        } else {
            showToast(data.error, 'error');
        }
    } catch (err) { showToast('Erro no login', 'error'); }
}

async function registrar() {
    const primeiro_nome = document.getElementById('cadNome').value.trim();
    const ultimo_nome = document.getElementById('cadSobrenome').value.trim();
    const email = document.getElementById('cadEmail').value.trim();
    const telefone = document.getElementById('cadTelefone').value.trim();
    const bi = document.getElementById('cadBi').value.trim();
    const senha = document.getElementById('cadSenha').value;
    
    if (!primeiro_nome || !email || !bi || !senha) return showToast('Preencha os campos obrigatórios', 'error');
    
    try {
        const response = await fetch('/api/auth/register', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ primeiro_nome, ultimo_nome, email, senha, telefone: telefone || null, bi })
        });
        const data = await response.json();
        
        if (data.success) {
            currentUser = data.user;
            atualizarInterface();
            closeModal();
            showToast('Conta registada com sucesso!');
            carregarOcorrencias();
        } else { showToast(data.error, 'error'); }
    } catch (err) { showToast('Erro ao criar conta', 'error'); }
}

async function logout() {
    await fetch('/api/auth/logout', { method: 'POST' });
    currentUser = null;
    atualizarInterface();
    showToast('Sessão encerrada.');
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
    } catch (err) { console.error(err); }
}

function atualizarInterface() {
    const navBtns = document.getElementById('navBtns');
    const userInfo = document.getElementById('userInfo');
    const userName = document.getElementById('userName');
    const btnDashboard = document.getElementById('btnDashboard');
    
    if (currentUser) {
        if(navBtns) navBtns.style.display = 'none';
        if(userInfo) userInfo.style.display = 'flex';
        if(userName) userName.textContent = `Olá, ${currentUser.nome.split(' ')[0]}`;
        if(btnDashboard) btnDashboard.style.display = currentUser.tipo === 'admin' ? 'block' : 'none';
    } else {
        if(navBtns) navBtns.style.display = 'flex';
        if(userInfo) userInfo.style.display = 'none';
        if(btnDashboard) btnDashboard.style.display = 'none';
    }
}

// ============================================
// COMPONENTES DE LOCALIZAÇÃO E CATEGORIAS
// ============================================
async function carregarProvincias() {
    try {
        const response = await fetch('/api/locations/provincias');
        const provincias = await response.json();
        const select = document.getElementById('provincia');
        if (!select) return;
        select.innerHTML = '<option value="">Selecione a província</option>';
        provincias.forEach(p => select.innerHTML += `<option value="${p.id_provincia}">${p.nome_provincia}</option>`);
        select.addEventListener('change', carregarMunicipios);
    } catch (err) { console.error(err); }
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
        municipios.forEach(m => selectMunicipio.innerHTML += `<option value="${m.id_municipio}">${m.nome_municipio}</option>`);
        selectMunicipio.addEventListener('change', carregarBairros);
    } catch (err) { console.error(err); }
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
        bairros.forEach(b => selectBairro.innerHTML += `<option value="${b.id_bairro}">${b.nome_bairro}</option>`);
    } catch (err) { console.error(err); }
}

async function carregarCategorias() {
    try {
        const response = await fetch('/api/locations/categorias');
        const categorias = await response.json();
        const select = document.getElementById('categoria');
        if(!select) return;
        select.innerHTML = '<option value="">Selecione a categoria</option>';
        categorias.forEach(c => select.innerHTML += `<option value="${c.id_categoria}">${c.nome_categoria}</option>`);
    } catch (err) { console.error(err); }
}

function setupFotoUpload() {
    const fotoInput = document.getElementById('fotoInput');
    const previewFoto = document.getElementById('previewFoto');
    const previewImg = document.getElementById('previewImg');
    if (!fotoInput) return;
    
    fotoInput.addEventListener('change', async (e) => {
        const file = e.target.files[0];
        if (!file) return;
        
        const reader = new FileReader();
        reader.onload = (e) => {
            previewImg.src = e.target.result;
            previewFoto.style.display = 'block';
        };
        reader.readAsDataURL(file);
        
        const formData = new FormData();
        formData.append('foto', file);
        
        try {
            const response = await fetch('/api/upload', { method: 'POST', body: formData });
            const data = await response.json();
            if (data.success) {
                fotoSelecionada = data.foto_url;
                showToast('Imagem carregada com sucesso!');
            }
        } catch (err) { showToast('Erro no upload da imagem', 'error'); }
    });
}

function removerFoto() {
    fotoSelecionada = null;
    if(document.getElementById('fotoInput')) document.getElementById('fotoInput').value = '';
    if(document.getElementById('previewFoto')) document.getElementById('previewFoto').style.display = 'none';
}

// ============================================
// CONTROLADOR DE SUBMISSÃO DA DENÚNCIA
// ============================================
async function enviarDenuncia(e) {
    e.preventDefault();
    if (!currentUser) {
        showToast('Inicie sessão para fazer uma denúncia', 'error');
        openModal('login');
        return;
    }
    
    const formulario = document.getElementById('denunciaForm');
    const idEdicao = formulario.dataset.modoEdicao;
    
    const denuncia = {
        titulo: document.getElementById('titulo').value.trim(),
        descricao: document.getElementById('descricao').value.trim(),
        foto_url: fotoSelecionada,
        id_categoria: parseInt(document.getElementById('categoria').value),
        id_provincia: parseInt(document.getElementById('provincia').value),
        id_municipio: parseInt(document.getElementById('municipio').value),
        id_bairro: parseInt(document.getElementById('bairro').value)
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
            showToast(idEdicao ? 'Alterações guardadas com sucesso!' : 'Denúncia enviada com sucesso!');
            formulario.reset();
            formulario.removeAttribute('data-modo-edicao');
            const subBtn = formulario.querySelector('button[type="submit"]');
            if(subBtn) subBtn.innerHTML = '<i class="fas fa-paper-plane"></i> Enviar Denúncia';
            removerFoto();
            carregarOcorrencias();
        } else {
            showToast(data.error, 'error');
        }
    } catch (err) { showToast('Erro na conexão com o servidor', 'error'); }
}

// ============================================
// CARREGAR E EXIBIR CARDS NA PÁGINA
// ============================================
async function carregarOcorrencias() {
    const grid = document.getElementById('ocorrenciasGrid');
    const loading = document.getElementById('loadingOcorrencias');
    if (!grid) return;
    
    if(loading) loading.style.display = 'block';
    grid.innerHTML = '';
    
    try {
        const response = await fetch('/api/denuncias');
        const ocorrencias = await response.json();
        if(loading) loading.style.display = 'none';
        
        if (ocorrencias.length === 0) {
            grid.innerHTML = '<p style="text-align:center; padding:20px; grid-column: 1/-1;">Nenhuma denúncia registada.</p>';
            return;
        }
        
        grid.innerHTML = ocorrencias.map(occ => criarCardOcorrencia(occ)).join('');
    } catch (err) {
        if(loading) loading.style.display = 'none';
        grid.innerHTML = '<p style="color:red; text-align:center; grid-column: 1/-1;">Erro ao carregar dados do servidor.</p>';
    }
}

function criarCardOcorrencia(occ) {
    const fotoUrl = occ.foto_url || 'https://via.placeholder.com/400x220?text=Sem+Imagem';
    
    // Agora o occ.id_usuario já não vem undefined do backend! A validação vai funcionar:
    const ehDono = currentUser && (Number(occ.id_usuario) === Number(currentUser.id_usuario));
    
    return `
        <div class="ocorrencia-card">
            <div class="ocorrencia-img">
                <img src="${fotoUrl}" alt="Imagem">
            </div>
            <div class="ocorrencia-info">
                <h3 class="ocorrencia-titulo">${escapeHtml(occ.titulo)}</h3>
                <div class="ocorrencia-meta">
                    <span><i class="fas fa-map-marker-alt"></i> ${escapeHtml(occ.nome_bairro)}</span>
                    <span><i class="fas fa-tag"></i> ${escapeHtml(occ.nome_categoria)}</span>
                </div>
                <div class="ocorrencia-meta">
                    <span><i class="far fa-calendar"></i> ${new Date(occ.data_ocorrencia).toLocaleDateString('pt-AO')}</span>
                    <span class="ocorrencia-status status-${occ.status}">${occ.status}</span>
                </div>
                <p class="ocorrencia-descricao">${escapeHtml(occ.descricao)}</p>
                
                <div class="ocorrencia-acoes" style="display: flex; gap: 8px; margin-top: 15px;">
                    <button class="btn-detalhes" onclick="abrirDetalhes(${occ.id_ocorrencia})" style="flex: 1; padding: 10px; cursor:pointer;">
                        <i class="fas fa-eye"></i> Ver Detalhes
                    </button>
                    ${ehDono ? `
                        <button onclick="prepararEdicao(${occ.id_ocorrencia})" title="Editar" style="background: #ffc107; color: #212529; border: none; padding: 0 14px; border-radius: 4px; cursor: pointer;">
                            <i class="fas fa-edit"></i>
                        </button>
                        <button onclick="eliminarOcorrencia(${occ.id_ocorrencia})" title="Eliminar" style="background: #dc3545; color: white; border: none; padding: 0 14px; border-radius: 4px; cursor: pointer;">
                            <i class="fas fa-trash-alt"></i>
                        </button>
                    ` : ''}
                </div>
            </div>
        </div>
    `;
}

// ============================================
// OPERAÇÕES DO UTILIZADOR
// ============================================
async function prepararEdicao(id) {
    try {
        const response = await fetch(`/api/denuncias/${id}`);
        const occ = await response.json();
        
        const formulario = document.getElementById('denunciaForm');
        document.getElementById('denuncia').scrollIntoView({ behavior: 'smooth' });
        
        document.getElementById('titulo').value = occ.titulo;
        document.getElementById('descricao').value = occ.descricao;
        document.getElementById('categoria').value = occ.id_categoria;
        
        const subBtn = formulario.querySelector('button[type="submit"]');
        if(subBtn) subBtn.innerHTML = '<i class="fas fa-save"></i> Gravar Alterações';
        
        formulario.dataset.modoEdicao = id;
        showToast('Modo de edição ativo! Modifique os campos acima.');
    } catch (err) { showToast('Erro ao obter os dados da ocorrência', 'error'); }
}

async function eliminarOcorrencia(id) {
    if (!confirm('Deseja eliminar esta denúncia permanentemente?')) return;
    try {
        const response = await fetch(`/api/denuncias/${id}`, { method: 'DELETE' });
        const data = await response.json();
        if (data.success) {
            showToast('Ocorrência eliminada.');
            carregarOcorrencias();
        } else {
            showToast(data.error, 'error');
        }
    } catch (err) { showToast('Erro ao ligar ao servidor', 'error'); }
}

// ============================================
// VER DETALHES NO MODAL
// ============================================
async function abrirDetalhes(id) {
    try {
        const response = await fetch(`/api/denuncias/${id}`);
        const occ = await response.json();
        const modal = document.getElementById('detalhesModal');
        const content = document.getElementById('detalhesContent');
        const fotoUrl = occ.foto_url || 'https://via.placeholder.com/600x400?text=Sem+Imagem';
        
        content.innerHTML = `
            <img src="${fotoUrl}" style="width:100%; max-height:300px; object-fit:cover; border-radius:8px; margin-bottom:15px;">
            <h2>${escapeHtml(occ.titulo)}</h2>
            <p style="margin: 10px 0; line-height:1.6;">${escapeHtml(occ.descricao)}</p>
            <hr style="border:0; border-top:1px solid #eee; margin:10px 0;">
            <p><strong><i class="fas fa-map-marker-alt"></i> Local:</strong> ${escapeHtml(occ.nome_bairro)} - ${escapeHtml(occ.nome_municipio)}</p>
            <p><strong><i class="fas fa-user"></i> Autor:</strong> ${escapeHtml(occ.autor_nome)}</p>
            <p><strong><i class="fas fa-info-circle"></i> Estado:</strong> <span class="ocorrencia-status status-${occ.status}">${occ.status}</span></p>
        `;
        modal.classList.add('open');
    } catch (err) { showToast('Erro ao carregar detalhes', 'error'); }
}

function closeDetalhesModal() { document.getElementById('detalhesModal').classList.remove('open'); }
function escapeHtml(text) { if(!text) return ''; const div = document.createElement('div'); div.textContent = text; return div.innerHTML; }

// INICIALIZAÇÃO AUTOMÁTICA
document.addEventListener('DOMContentLoaded', async () => {
    await verificarSessao();
    await carregarProvincias();
    await carregarCategorias();
    await carregarOcorrencias();
    setupFotoUpload();
    if(document.getElementById('denunciaForm')) document.getElementById('denunciaForm').addEventListener('submit', enviarDenuncia);
});