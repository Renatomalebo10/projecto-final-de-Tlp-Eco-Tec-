let currentUser = null;

async function verificarSessao() {
    try {
        const response = await fetch('/api/auth/session');
        const data = await response.json();
        if (!data.authenticated || data.user.tipo !== 'admin') {
            window.location.href = 'index.html';
            return;
        }
        currentUser = data.user;
    } catch (error) {
        window.location.href = 'index.html';
    }
}

async function logout() {
    await fetch('/api/auth/logout', { method: 'POST' });
    window.location.href = 'index.html';
}

async function carregarStats() {
    try {
        const response = await fetch('/api/admin/stats');
        const stats = await response.json();
        document.getElementById('totalDenuncias').textContent = stats.totalDenuncias;
        document.getElementById('pendentes').textContent = stats.pendentes;
        document.getElementById('emAnalise').textContent = stats.emAnalise;
        document.getElementById('resolvidos').textContent = stats.resolvidos;
        document.getElementById('totalUsuarios').textContent = stats.totalUsuarios;
    } catch (error) {
        console.error('Erro ao carregar stats:', error);
    }
}

async function carregarDenuncias() {
    try {
        const response = await fetch('/api/admin/denuncias');
        const denuncias = await response.json();
        const tbody = document.getElementById('denunciasTableBody');
        
        if (denuncias.length === 0) {
            tbody.innerHTML = '<tr><td colspan="7" class="no-data">Nenhuma denúncia encontrada</td></tr>';
            return;
        }
        
        tbody.innerHTML = denuncias.map(d => `
            <tr>
                <td>${d.id_ocorrencia}</td>
                <td style="max-width: 200px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;" title="${escapeHtml(d.titulo)}">${escapeHtml(d.titulo)}</td>
                <td>${escapeHtml(d.autor_nome)}</td>
                <td>${escapeHtml(d.nome_categoria)}</td>
                <td>
                    <select class="status-select ${d.status}" onchange="atualizarStatus(${d.id_ocorrencia}, this.value)">
                        <option value="pendente" ${d.status === 'pendente' ? 'selected' : ''}>Pendente</option>
                        <option value="em_analise" ${d.status === 'em_analise' ? 'selected' : ''}>Em Análise</option>
                        <option value="resolvido" ${d.status === 'resolvido' ? 'selected' : ''}>Resolvido</option>
                    </select>
                </td>
                <td>${new Date(d.data_ocorrencia).toLocaleDateString('pt-AO')}</td>
                <td>
                    <button class="btn-action view" onclick="window.open('index.html#ocorrencias', '_blank')" title="Ver">
                        <i class="fas fa-eye"></i>
                    </button>
                </td>
            </tr>
        `).join('');
    } catch (error) {
        console.error('Erro ao carregar denúncias:', error);
    }
}

async function atualizarStatus(id, status) {
    try {
        const response = await fetch(`/api/admin/denuncias/${id}/status`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ status })
        });
        const data = await response.json();
        if (data.success) {
            showToast('Status atualizado com sucesso!');
            carregarStats();
            carregarDenuncias();
        }
    } catch (error) {
        showToast('Erro ao atualizar status', 'error');
    }
}

async function carregarUsuarios() {
    try {
        const response = await fetch('/api/admin/usuarios');
        const usuarios = await response.json();
        const tbody = document.getElementById('usuariosTableBody');
        
        if (usuarios.length === 0) {
            tbody.innerHTML = '<tr><td colspan="8" class="no-data">Nenhum usuário encontrado</td></tr>';
            return;
        }
        
        tbody.innerHTML = usuarios.map(u => {
            // Regra de segurança: Verifica se é a própria conta do Admin
            const ehOProprioAdmin = currentUser && u.id_usuario === currentUser.id_usuario;
            // Regra de negócio: Só permite bloquear se o tipo for estritamente 'cidadao'
            const podeBloquear = u.tipo === 'cidadao' && !ehOProprioAdmin;
            
            return `
                <tr>
                    <td>${u.id_usuario}</td>
                    <td>${escapeHtml(u.primeiro_nome + ' ' + u.ultimo_nome)}</td>
                    <td>${escapeHtml(u.email)}</td>
                    <td>${u.telefone || '-'}</td>
                    <td>${escapeHtml(u.bi)}</td>
                    <td>
                        <span class="user-status-badge ${u.status}">${u.status === 'ativo' ? 'Ativo' : 'Bloqueado'}</span>
                    </td>
                    <td>${new Date(u.data_registro).toLocaleDateString('pt-AO')}</td>
                    <td>
                        ${podeBloquear ? `
                            <button class="btn-action ${u.status === 'ativo' ? 'reject' : 'approve'}" 
                                    onclick="toggleUsuarioStatus(${u.id_usuario}, '${u.status === 'ativo' ? 'bloqueado' : 'ativo'}')"
                                    title="${u.status === 'ativo' ? 'Bloquear Usuário' : 'Ativar Usuário'}">
                                <i class="fas ${u.status === 'ativo' ? 'fa-ban' : 'fa-check-circle'}"></i>
                            </button>
                        ` : `
                            <button class="btn-action reject" style="opacity: 0.4; cursor: not-allowed; background-color: #6c757d;" 
                                    title="${ehOProprioAdmin ? 'Você não pode bloquear a sua própria conta' : 'Apenas usuários cidadãos podem ser bloqueados'}" disabled>
                                <i class="fas fa-user-shield"></i>
                            </button>
                        `}
                    </td>
                </tr>
            `;
        }).join('');
    } catch (error) {
        console.error('Erro ao carregar usuários:', error);
    }
}

async function toggleUsuarioStatus(id, novoStatus) {
    try {
        const response = await fetch(`/api/admin/usuarios/${id}/status`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ status: novoStatus })
        });
        const data = await response.json();
        if (data.success) {
            showToast(`Usuário ${novoStatus === 'ativo' ? 'ativado' : 'bloqueado'} com sucesso!`);
            carregarUsuarios();
            carregarStats();
        }
    } catch (error) {
        showToast('Erro ao alterar status', 'error');
    }
}

function switchTab(tab) {
    const denunciasTab = document.getElementById('denunciasTab');
    const usuariosTab = document.getElementById('usuariosTab');
    const btns = document.querySelectorAll('.tab-btn');
    
    btns.forEach(btn => btn.classList.remove('active'));
    
    if (tab === 'denuncias') {
        denunciasTab.style.display = 'block';
        usuariosTab.style.display = 'none';
        btns[0].classList.add('active');
        carregarDenuncias();
    } else {
        denunciasTab.style.display = 'none';
        usuariosTab.style.display = 'block';
        btns[1].classList.add('active');
        carregarUsuarios();
    }
}

function showToast(msg, type = 'success') {
    const toast = document.createElement('div');
    toast.innerHTML = `<i class="fas ${type === 'success' ? 'fa-check-circle' : 'fa-exclamation-circle'}\"></i> ${msg}`;
    toast.style.cssText = `
        position: fixed;
        bottom: 30px;
        left: 50%;
        transform: translateX(-50%);
        background: ${type === 'success' ? '#1a5c2a' : '#dc3545'};
        color: white;
        padding: 12px 24px;
        border-radius: 50px;
        font-weight: 600;
        z-index: 9999;
        display: flex;
        align-items: center;
        gap: 10px;
        box-shadow: 0 4px 12px rgba(0,0,0,0.2);
    `;
    document.body.appendChild(toast);
    setTimeout(() => toast.remove(), 3000);
}

function escapeHtml(text) {
    if (!text) return '';
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

document.addEventListener('DOMContentLoaded', async () => {
    await verificarSessao();
    await carregarStats();
    await carregarDenuncias();
});