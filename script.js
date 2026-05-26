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
    
    if (!toast || !toastMsg) return;
    
    if (type === 'error') {
        if (icon) icon.className = 'fas fa-exclamation-circle';
        toast.style.background = '#dc3545';
    } else {
        if (icon) icon.className = 'fas fa-check-circle';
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
    const menu = document.getElementById('mobileMenu');
    if (menu) menu.classList.toggle('open');
}

// ============================================
// MODAL
// ============================================
function openModal(tab) {
    const modal = document.getElementById('modalOverlay');
    if (modal) {
        modal.classList.add('open');
        switchTab(tab);
    }
}

function closeModal() {
    const modal = document.getElementById('modalOverlay');
    if (modal) modal.classList.remove('open');
}

function switchTab(tab) {
    const formLogin = document.getElementById('formLogin');
    const formCadastro = document.getElementById('formCadastro');
    const tabs = document.querySelectorAll('.modal-tab');
    
    if (tab === 'login') {
        if (formLogin) formLogin.style.display = 'block';
        if (formCadastro) formCadastro.style.display = 'none';
        if (tabs[0]) tabs[0].classList.add('active');
        if (tabs[1]) tabs[1].classList.remove('active');
    } else {
        if (formLogin) formLogin.style.display = 'none';
        if (formCadastro) formCadastro.style.display = 'block';
        if (tabs[0]) tabs[0].classList.remove('active');
        if (tabs[1]) tabs[1].classList.add('active');
    }
}

// ============================================================
// FUNÇÃO DE LOGIN - REDIRECIONAMENTO DIRETO E RETIFICADO
// ============================================================
async function fazerLogin() {
    const email = document.getElementById('loginEmail').value;
    const senha = document.getElementById('loginSenha').value;

    if (!email || !senha) {
        showToast('Por favor, preencha todos os campos.', 'error');
        return;
    }

    try {
        const response = await fetch('/api/auth/login', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email, senha })
        });

        const data = await response.json();

        if (response.ok && data.authenticated) {
            showToast('Autenticação bem-sucedida!', 'success');
            
            if (data.user && data.user.tipo === 'admin') {
                // ADMIN VAI DIRETO PARA A DASHBOARD SEM VER A INDEX DO CIDADÃO
                window.location.replace('dashboard.html');
            } else {
                window.location.replace('index.html');
            }
        } else {
            showToast(data.erro || 'Credenciais inválidas.', 'error');
        }
    } catch (error) {
        console.error('Erro no login:', error);
        showToast('Erro ao conectar com o servidor do EcoTec.', 'error');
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
    
    try {
        const response = await fetch('/api/auth/register', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ primeiro_nome, ultimo_nome, email, senha, telefone, bi })
        });
        
        const data = await response.json();
        
        if (data.success) {
            showToast('Conta criada com sucesso!');
            closeModal();
            await verificarSessao();
        } else {
            showToast(data.error, 'error');
        }
    } catch (error) {
        showToast('Erro ao registar utilizador', 'error');
    }
}

async function logout() {
    await fetch('/api/auth/logout', { method: 'POST' });
    currentUser = null;
    atualizarInterface();
    showToast('Sessão terminada');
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
        console.error(error);
    }
}

function atualizarInterface() {
    const navBtns = document.getElementById('navBtns');
    const userInfo = document.getElementById('userInfo');
    const userName = document.getElementById('userName');
    
    if (currentUser) {
        if (navBtns) navBtns.style.display = 'none';
        if (userInfo) userInfo.style.display = 'flex';
        if (userName) userName.textContent = `Olá, ${currentUser.primeiro_nome}`;
        
        if (currentUser.tipo === 'admin') {
            window.location.replace('dashboard.html');
        }
    } else {
        if (navBtns) navBtns.style.display = 'flex';
        if (userInfo) userInfo.style.display = 'none';
    }
}

// ============================================
// CARREGAMENTO DINÂMICO DE LOCALIZAÇÕES
// ============================================
async function carregarProvincias() {
    try {
        const response = await fetch('/api/locations/provincias');
        const provincias = await response.json();
        const select = document.getElementById('provincia');
        if (!select) return;
        
        select.innerHTML = '<option value="">Selecione a província</option>';
        provincias.forEach(p => {
            select.innerHTML += `<option value="${p.id_provincia}">${p.nome_provincia}</option>`;
        });
        select.addEventListener('change', carregarMunicipios);
    } catch (error) {
        console.error(error);
    }
}

async function carregarMunicipios() {
    const idProvincia = document.getElementById('provincia').value;
    const selectMunicipio = document.getElementById('municipio');
    if (!selectMunicipio) return;
    
    try {
        const response = await fetch(`/api/locations/municipios/${idProvincia}`);
        const municipios = await response.json();
        
        selectMunicipio.disabled = false;
        selectMunicipio.innerHTML = '<option value="">Selecione o município</option>';
        municipios.forEach(m => {
            selectMunicipio.innerHTML += `<option value="${m.id_municipio}">${m.nome_municipio}</option>`;
        });
    } catch (error) {
        console.error(error);
    }
}

async function carregarCategorias() {
    try {
        const response = await fetch('/api/locations/categorias');
        const categorias = await response.json();
        const select = document.getElementById('categoria');
        if (!select) return;
        
        select.innerHTML = '<option value="">Selecione a categoria</option>';
        categorias.forEach(c => {
            select.innerHTML += `<option value="${c.id_categoria}">${c.nome_categoria}</option>`;
        });
    } catch (error) {
        console.error(error);
    }
}

async function carregarOcorrencias() {
    const grid = document.getElementById('ocorrenciasGrid');
    if (!grid) return;
    try {
        const response = await fetch('/api/denuncias');
        const ocorrencias = await response.json();
        grid.innerHTML = ocorrencias.map(occ => `
            <div class="ocorrencia-card">
                <h3>${escapeHtml(occ.titulo)}</h3>
                <p>${escapeHtml(occ.descricao)}</p>
                <span class="status">${escapeHtml(occ.status)}</span>
            </div>
        `).join('');
    } catch (error) {
        console.error(error);
    }
}

function escapeHtml(text) {
    if (!text) return '';
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

document.addEventListener('DOMContentLoaded', async () => {
    await verificarSessao();
    await carregarProvincias();
    await carregarCategorias();
    await carregarOcorrencias();
});