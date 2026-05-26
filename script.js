
let currentUser = null;
let fotoSelecionada = null;
let novaFotoEdicao = null;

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

function closeMenu() {
    const menu = document.getElementById('mobileMenu');
    if (menu) menu.classList.remove('open');
}

// ============================================
// MODAL LOGIN/CADASTRO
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

function closeModalIfBG(event) {
    if (event.target === document.getElementById('modalOverlay')) {
        closeModal();
    }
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

// ============================================
// AUTENTICAÇÃO
// ============================================
async function login() {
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

        if (response.ok && data.success) {
            showToast('Autenticação bem-sucedida!', 'success');
            
            if (data.user && data.user.tipo === 'admin') {
                window.location.replace('dashboard.html');
            } else {
                window.location.replace('index.html');
            }
        } else {
            showToast(data.error || 'Credenciais inválidas.', 'error');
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
            window.location.replace('index.html');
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
    window.location.replace('index.html');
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
    const btnDashboard = document.getElementById('btnDashboard');
    
    if (currentUser) {
        if (navBtns) navBtns.style.display = 'none';
        if (userInfo) userInfo.style.display = 'flex';
        if (userName) userName.textContent = `Olá, ${currentUser.primeiro_nome}`;
        
        if (btnDashboard && currentUser.tipo === 'admin') {
            btnDashboard.style.display = 'block';
        }
    } else {
        if (navBtns) navBtns.style.display = 'flex';
        if (userInfo) userInfo.style.display = 'none';
        if (btnDashboard) btnDashboard.style.display = 'none';
    }
}

// ============================================
// CARREGAMENTO DE LOCALIZAÇÕES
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
        if (select.onchange) {
            select.removeEventListener('change', carregarMunicipios);
        }
        select.addEventListener('change', carregarMunicipios);
    } catch (error) {
        console.error(error);
    }
}

async function carregarMunicipios() {
    const idProvincia = document.getElementById('provincia').value;
    const selectMunicipio = document.getElementById('municipio');
    const selectBairro = document.getElementById('bairro');
    
    if (!selectMunicipio) return;
    
    if (!idProvincia) {
        selectMunicipio.disabled = true;
        selectMunicipio.innerHTML = '<option value="">Selecione primeiro a província</option>';
        if (selectBairro) {
            selectBairro.disabled = true;
            selectBairro.innerHTML = '<option value="">Selecione primeiro o município</option>';
        }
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
        
        if (selectBairro) {
            selectBairro.disabled = true;
            selectBairro.innerHTML = '<option value="">Selecione primeiro o município</option>';
        }
        
        if (selectMunicipio.onchange) {
            selectMunicipio.removeEventListener('change', carregarBairros);
        }
        selectMunicipio.addEventListener('change', carregarBairros);
    } catch (error) {
        console.error(error);
    }
}

async function carregarBairros() {
    const idMunicipio = document.getElementById('municipio').value;
    const selectBairro = document.getElementById('bairro');
    
    if (!selectBairro) return;
    
    if (!idMunicipio) {
        selectBairro.disabled = true;
        selectBairro.innerHTML = '<option value="">Selecione primeiro o município</option>';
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

// ============================================
// UPLOAD DE FOTO (CRIAÇÃO)
// ============================================
function removerFoto() {
    fotoSelecionada = null;
    document.getElementById('fotoInput').value = '';
    document.getElementById('previewFoto').style.display = 'none';
    document.getElementById('previewImg').src = '';
}

document.getElementById('fotoInput')?.addEventListener('change', function(e) {
    if (e.target.files && e.target.files[0]) {
        fotoSelecionada = e.target.files[0];
        const reader = new FileReader();
        reader.onload = function(event) {
            document.getElementById('previewImg').src = event.target.result;
            document.getElementById('previewFoto').style.display = 'block';
        };
        reader.readAsDataURL(e.target.files[0]);
    }
});

// ============================================
// CRIAR DENÚNCIA
// ============================================
document.getElementById('denunciaForm')?.addEventListener('submit', async function(e) {
    e.preventDefault();
    
    if (!currentUser) {
        showToast('Faça login para enviar uma denúncia.', 'error');
        openModal('login');
        return;
    }
    
    const titulo = document.getElementById('titulo').value;
    const descricao = document.getElementById('descricao').value;
    const id_categoria = document.getElementById('categoria').value;
    const id_provincia = document.getElementById('provincia').value;
    const id_municipio = document.getElementById('municipio').value;
    const id_bairro = document.getElementById('bairro').value;
    
    if (!titulo || !descricao || !id_categoria || !id_provincia || !id_municipio || !id_bairro) {
        showToast('Preencha todos os campos obrigatórios.', 'error');
        return;
    }
    
    let foto_url = null;
    
    if (fotoSelecionada) {
        const formData = new FormData();
        formData.append('foto', fotoSelecionada);
        
        try {
            const uploadRes = await fetch('/api/upload', {
                method: 'POST',
                body: formData
            });
            const uploadData = await uploadRes.json();
            if (uploadData.success) {
                foto_url = uploadData.foto_url;
            }
        } catch (err) {
            console.error(err);
        }
    }
    
    try {
        const response = await fetch('/api/denuncias', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                titulo, descricao, foto_url,
                id_categoria, id_provincia, id_municipio, id_bairro
            })
        });
        
        const data = await response.json();
        
        if (data.success) {
            showToast('Denúncia enviada com sucesso!');
            this.reset();
            removerFoto();
            carregarOcorrencias();
            document.getElementById('provincia').value = '';
            document.getElementById('municipio').innerHTML = '<option value="">Selecione primeiro a província</option>';
            document.getElementById('bairro').innerHTML = '<option value="">Selecione primeiro o município</option>';
        } else {
            showToast(data.error || 'Erro ao enviar denúncia.', 'error');
        }
    } catch (error) {
        showToast('Erro ao conectar com o servidor.', 'error');
    }
});

// ============================================
// CARREGAR OCORRÊNCIAS
// ============================================
async function carregarOcorrencias() {
    const grid = document.getElementById('ocorrenciasGrid');
    const loading = document.getElementById('loadingOcorrencias');
    if (!grid) return;
    
    if (loading) loading.style.display = 'block';
    
    try {
        const response = await fetch('/api/denuncias');
        const ocorrencias = await response.json();
        
        if (loading) loading.style.display = 'none';
        
        if (ocorrencias.length === 0) {
            grid.innerHTML = '<div class="no-data">Nenhuma denúncia registrada ainda. Seja o primeiro a denunciar!</div>';
            return;
        }
        
        grid.innerHTML = ocorrencias.map(occ => {
            let statusClass = '';
            let statusText = '';
            if (occ.status === 'pendente') { statusClass = 'status-pendente'; statusText = 'Pendente'; }
            else if (occ.status === 'em_analise') { statusClass = 'status-em_analise'; statusText = 'Em Análise'; }
            else { statusClass = 'status-resolvido'; statusText = 'Resolvido'; }
            
            const isOwner = currentUser && occ.id_usuario === currentUser.id_usuario;
            
            return `
                <div class="ocorrencia-card">
                    <div class="ocorrencia-img">
                        ${occ.foto_url ? `<img src="${occ.foto_url}" alt="Foto da denúncia">` : '<i class="fas fa-image" style="font-size: 3rem; color: #a8d5b5;"></i>'}
                    </div>
                    <div class="ocorrencia-info">
                        <h3 class="ocorrencia-titulo">${escapeHtml(occ.titulo)}</h3>
                        <p class="ocorrencia-descricao">${escapeHtml(occ.descricao.substring(0, 120))}${occ.descricao.length > 120 ? '...' : ''}</p>
                        <div class="ocorrencia-meta">
                            <span><i class="fas fa-map-marker-alt"></i> ${escapeHtml(occ.nome_bairro || '—')}, ${escapeHtml(occ.nome_municipio || '—')}</span>
                            <span><i class="fas fa-user"></i> ${escapeHtml(occ.autor_nome || 'Anónimo')}</span>
                        </div>
                        <div class="ocorrencia-status ${statusClass}">${statusText}</div>
                        <div class="card-buttons">
                            <button class="btn-detalhes" onclick="verDetalhes(${occ.id_ocorrencia})">Ver Detalhes</button>
                            ${isOwner ? `<button class="btn-editar" onclick="abrirEditar(${occ.id_ocorrencia})"><i class="fas fa-edit"></i> Editar</button>` : ''}
                            ${isOwner ? `<button class="btn-eliminar-minha" onclick="eliminarMinhaOcorrencia(${occ.id_ocorrencia})"><i class="fas fa-trash"></i> Eliminar</button>` : ''}
                        </div>
                    </div>
                </div>
            `;
        }).join('');
    } catch (error) {
        if (loading) loading.style.display = 'none';
        grid.innerHTML = '<div class="no-data">Erro ao carregar denúncias.</div>';
        console.error(error);
    }
}

// ============================================
// VER DETALHES
// ============================================
async function verDetalhes(id) {
    try {
        const response = await fetch(`/api/denuncias/${id}`);
        const occ = await response.json();
        
        let statusClass = '';
        let statusText = '';
        if (occ.status === 'pendente') { statusClass = 'status-pendente'; statusText = 'Pendente'; }
        else if (occ.status === 'em_analise') { statusClass = 'status-em_analise'; statusText = 'Em Análise'; }
        else { statusClass = 'status-resolvido'; statusText = 'Resolvido'; }
        
        const modalContent = `
            <div style="max-height: 70vh; overflow-y: auto; padding-right: 10px;">
                ${occ.foto_url ? `<img src="${occ.foto_url}" alt="Foto" style="width:100%; max-height:300px; object-fit:cover; border-radius:12px; margin-bottom:20px;">` : ''}
                <h2 style="color: var(--verde-escuro); margin-bottom: 15px;">${escapeHtml(occ.titulo)}</h2>
                <div style="margin-bottom: 15px;">
                    <span class="${statusClass}" style="display: inline-block; padding: 5px 15px; border-radius: 20px; font-size: 0.8rem; font-weight:700;">${statusText}</span>
                </div>
                <p style="line-height: 1.6; margin-bottom: 20px;">${escapeHtml(occ.descricao)}</p>
                <div style="background: #f8fafc; padding: 15px; border-radius: 12px;">
                    <p><strong><i class="fas fa-map-marker-alt"></i> Localização:</strong> ${escapeHtml(occ.nome_bairro || '—')}, ${escapeHtml(occ.nome_municipio || '—')}, ${escapeHtml(occ.nome_provincia || '—')}</p>
                    <p><strong><i class="fas fa-tag"></i> Categoria:</strong> ${escapeHtml(occ.nome_categoria)}</p>
                    <p><strong><i class="fas fa-user"></i> Denunciante:</strong> ${escapeHtml(occ.autor_nome)}</p>
                    <p><strong><i class="fas fa-calendar"></i> Data:</strong> ${new Date(occ.data_ocorrencia).toLocaleString('pt-AO')}</p>
                </div>
            </div>
        `;
        
        const modal = document.getElementById('detalhesModal');
        const content = document.getElementById('detalhesContent');
        if (modal && content) {
            content.innerHTML = modalContent;
            modal.classList.add('open');
        }
    } catch (error) {
        console.error(error);
        showToast('Erro ao carregar detalhes', 'error');
    }
}

function closeDetalhesModal() {
    const modal = document.getElementById('detalhesModal');
    if (modal) modal.classList.remove('open');
}

function closeDetalhesModalIfBG(event) {
    if (event.target === document.getElementById('detalhesModal')) {
        closeDetalhesModal();
    }
}

// ============================================
// EDIÇÃO COM IMAGEM
// ============================================
async function abrirEditar(id) {
    try {
        const response = await fetch(`/api/denuncias/${id}`);
        const occ = await response.json();
        
        document.getElementById('editId').value = occ.id_ocorrencia;
        document.getElementById('editTitulo').value = occ.titulo;
        document.getElementById('editDescricao').value = occ.descricao;
        
        // Mostra a foto atual se existir
        const fotoAtualDiv = document.getElementById('fotoAtualDiv');
        const fotoAtualImg = document.getElementById('fotoAtualImg');
        if (occ.foto_url) {
            fotoAtualImg.src = occ.foto_url;
            fotoAtualDiv.style.display = 'block';
        } else {
            fotoAtualDiv.style.display = 'none';
        }
        
        // Limpa flags e previews
        novaFotoEdicao = null;
        document.getElementById('removerFotoFlag').value = '';
        document.getElementById('editFotoInput').value = '';
        document.getElementById('previewNovaFoto').style.display = 'none';
        
        await carregarCategoriasParaEditar(occ.id_categoria);
        await carregarProvinciasParaEditar(occ.id_provincia, occ.id_municipio, occ.id_bairro);
        
        document.getElementById('editarModal').classList.add('open');
    } catch (error) {
        showToast('Erro ao carregar dados para edição', 'error');
    }
}

async function carregarCategoriasParaEditar(categoriaAtual) {
    const response = await fetch('/api/locations/categorias');
    const categorias = await response.json();
    const select = document.getElementById('editCategoria');
    select.innerHTML = categorias.map(c => `<option value="${c.id_categoria}" ${c.id_categoria == categoriaAtual ? 'selected' : ''}>${c.nome_categoria}</option>`).join('');
}

async function carregarProvinciasParaEditar(provinciaAtual, municipioAtual, bairroAtual) {
    const response = await fetch('/api/locations/provincias');
    const provincias = await response.json();
    const selectProv = document.getElementById('editProvincia');
    selectProv.innerHTML = provincias.map(p => `<option value="${p.id_provincia}" ${p.id_provincia == provinciaAtual ? 'selected' : ''}>${p.nome_provincia}</option>`).join('');
    
    if (provinciaAtual) {
        const resMuni = await fetch(`/api/locations/municipios/${provinciaAtual}`);
        const municipios = await resMuni.json();
        const selectMuni = document.getElementById('editMunicipio');
        selectMuni.innerHTML = municipios.map(m => `<option value="${m.id_municipio}" ${m.id_municipio == municipioAtual ? 'selected' : ''}>${m.nome_municipio}</option>`).join('');
        
        if (municipioAtual) {
            const resBairro = await fetch(`/api/locations/bairros/${municipioAtual}`);
            const bairros = await resBairro.json();
            const selectBairro = document.getElementById('editBairro');
            selectBairro.innerHTML = bairros.map(b => `<option value="${b.id_bairro}" ${b.id_bairro == bairroAtual ? 'selected' : ''}>${b.nome_bairro}</option>`).join('');
        }
    }
    
    // Eventos para cascata na edição
    document.getElementById('editProvincia').onchange = async () => {
        const id = document.getElementById('editProvincia').value;
        const res = await fetch(`/api/locations/municipios/${id}`);
        const municipios = await res.json();
        const selectMuni = document.getElementById('editMunicipio');
        selectMuni.innerHTML = '<option value="">Selecione</option>' + municipios.map(m => `<option value="${m.id_municipio}">${m.nome_municipio}</option>`).join('');
        document.getElementById('editBairro').innerHTML = '<option value="">Selecione primeiro o município</option>';
    };
    
    document.getElementById('editMunicipio').onchange = async () => {
        const id = document.getElementById('editMunicipio').value;
        if (id) {
            const res = await fetch(`/api/locations/bairros/${id}`);
            const bairros = await res.json();
            const selectBairro = document.getElementById('editBairro');
            selectBairro.innerHTML = bairros.map(b => `<option value="${b.id_bairro}">${b.nome_bairro}</option>`).join('');
        }
    };
}

function removerFotoAtual() {
    if (!confirm('Deseja remover a foto atual?')) return;
    const fotoAtualDiv = document.getElementById('fotoAtualDiv');
    fotoAtualDiv.style.display = 'none';
    document.getElementById('removerFotoFlag').value = 'true';
}

// Preview da nova foto na edição
document.getElementById('editFotoInput')?.addEventListener('change', function(e) {
    if (e.target.files && e.target.files[0]) {
        novaFotoEdicao = e.target.files[0];
        const reader = new FileReader();
        reader.onload = function(event) {
            const preview = document.getElementById('previewNovaFoto');
            const previewImg = document.getElementById('previewNovaFotoImg');
            previewImg.src = event.target.result;
            preview.style.display = 'block';
            document.getElementById('fotoAtualDiv').style.display = 'none';
        };
        reader.readAsDataURL(e.target.files[0]);
    }
});

// Submeter edição com imagem
document.getElementById('editarForm')?.addEventListener('submit', async function(e) {
    e.preventDefault();
    
    const id = document.getElementById('editId').value;
    let foto_url = null;
    
    const removerFoto = document.getElementById('removerFotoFlag')?.value === 'true';
    
    if (novaFotoEdicao) {
        const formData = new FormData();
        formData.append('foto', novaFotoEdicao);
        
        try {
            const uploadRes = await fetch('/api/upload', {
                method: 'POST',
                body: formData
            });
            const uploadData = await uploadRes.json();
            if (uploadData.success) {
                foto_url = uploadData.foto_url;
            }
        } catch (err) {
            showToast('Erro ao fazer upload da imagem', 'error');
            return;
        }
    } else if (!removerFoto) {
        const response = await fetch(`/api/denuncias/${id}`);
        const occ = await response.json();
        foto_url = occ.foto_url;
    }
    
    const dados = {
        titulo: document.getElementById('editTitulo').value,
        descricao: document.getElementById('editDescricao').value,
        id_categoria: document.getElementById('editCategoria').value,
        id_provincia: document.getElementById('editProvincia').value,
        id_municipio: document.getElementById('editMunicipio').value,
        id_bairro: document.getElementById('editBairro').value,
        foto_url: foto_url
    };
    
    try {
        const response = await fetch(`/api/denuncias/${id}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(dados)
        });
        const data = await response.json();
        if (data.success) {
            showToast('Denúncia atualizada com sucesso!');
            closeEditarModal();
            carregarOcorrencias();
        } else {
            showToast(data.error, 'error');
        }
    } catch (error) {
        showToast('Erro ao atualizar', 'error');
    }
});

function closeEditarModal() {
    document.getElementById('editarModal').classList.remove('open');
}

function closeEditarModalIfBG(event) {
    if (event.target === document.getElementById('editarModal')) {
        closeEditarModal();
    }
}

// ============================================
// ELIMINAR PRÓPRIA DENÚNCIA
// ============================================
async function eliminarMinhaOcorrencia(id) {
    if (!confirm('Tem certeza que deseja eliminar a sua denúncia? Esta ação não pode ser desfeita.')) return;
    try {
        const response = await fetch(`/api/denuncias/${id}`, { method: 'DELETE' });
        const data = await response.json();
        if (data.success) {
            showToast('Denúncia eliminada com sucesso!');
            carregarOcorrencias();
        } else {
            showToast(data.error, 'error');
        }
    } catch (error) {
        showToast('Erro ao eliminar denúncia', 'error');
    }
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

window.addEventListener('scroll', function() {
    const scrollTop = document.getElementById('scrollTop');
    if (scrollTop) {
        if (window.scrollY > 300) {
            scrollTop.classList.add('visible');
        } else {
            scrollTop.classList.remove('visible');
        }
    }
});

// ============================================
// INICIALIZAÇÃO
// ============================================
document.addEventListener('DOMContentLoaded', async () => {
    await verificarSessao();
    await carregarProvincias();
    await carregarCategorias();
    await carregarOcorrencias();
});