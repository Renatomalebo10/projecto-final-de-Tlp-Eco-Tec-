let currentUser = null;
let instanceChartMuni = null;
let instanceChartStatus = null;

// Inicialização imediata ao carregar a dashboard
document.addEventListener('DOMContentLoaded', async () => {
    await verificarSessao();
    await carregarStatsEDesenhar();
    await carregarDenuncias();
});

async function verificarSessao() {
    try {
        const response = await fetch('/api/auth/session');
        const data = await response.json();
        if (!data.authenticated || data.user.tipo !== 'admin') {
            window.location.replace('index.html');
            return;
        }
        currentUser = data.user;
    } catch (error) {
        window.location.replace('index.html');
    }
}

async function logout() {
    await fetch('/api/auth/logout', { method: 'POST' });
    window.location.replace('index.html');
}

// ============================================================
// CARREGAMENTO DINÂMICO DOS GRÁFICOS DO MYSQL
// ============================================================
async function carregarStatsEDesenhar() {
    try {
        // Puxa os contadores das tuas rotas existentes
        const response = await fetch('/api/admin/stats');
        const stats = await response.json();
        
        const total = stats.totalDenuncias || 0;
        const p = stats.pendentes || 0;
        const a = stats.emAnalise || 0;
        const r = stats.resolvidos || 0;
        const u = stats.totalUsuarios || 0;

        // Altera o conteúdo na árvore DOM
        document.getElementById('totalDenuncias').textContent = total;
        document.getElementById('pendentes').textContent = p;
        document.getElementById('emAnalise').textContent = a;
        document.getElementById('resolvidos').textContent = r;
        document.getElementById('totalUsuarios').textContent = u;

        // Inicializa a construção dos gráficos dinâmicos
        construirGraficoMunicipios();
        construirGraficoStatus(p, a, r);

    } catch (error) {
        console.error('Erro ao carregar estatísticas:', error);
    }
}

async function construirGraficoMunicipios() {
    const canvas = document.getElementById('chartMunicipios');
    if (!canvas) return;

    if (instanceChartMuni) instanceChartMuni.destroy(); // Evita bugs de sobreposição de gráficos

    let labelsMuni = ['Cazenga', 'Viana', 'Belas', 'Maianga', 'Kilamba Kiaxi'];
    let dadosMuni = [0, 0, 0, 0, 0];

    try {
        const res = await fetch('/api/admin/charts-data');
        if (res.ok) {
            const apiData = await res.json();
            if (apiData.municipios && apiData.municipios.length > 0) {
                labelsMuni = apiData.municipios.map(m => m.nome_municipio);
                dadosMuni = apiData.municipios.map(m => m.total);
            }
        }
    } catch (err) {
        console.error(err);
    }

    instanceChartMuni = new Chart(canvas.getContext('2d'), {
        type: 'doughnut',
        data: {
            labels: labelsMuni,
            datasets: [{
                data: dadosMuni,
                backgroundColor: ['#1a5c2a', '#2d8a45', '#4caf50', '#81c784', '#a5d6a7'],
                borderWidth: 1
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false
        }
    });
}

function construirGraficoStatus(p, a, r) {
    const canvas = document.getElementById('chartStatus');
    if (!canvas) return;

    if (instanceChartStatus) instanceChartStatus.destroy();

    instanceChartStatus = new Chart(canvas.getContext('2d'), {
        type: 'bar',
        data: {
            labels: ['Pendentes', 'Em Análise', 'Resolvidos'],
            datasets: [{
                label: 'Casos',
                data: [p, a, r],
                backgroundColor: ['#f9a825', '#2563eb', '#1a5c2a']
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            scales: {
                y: { beginAtZero: true }
            }
        }
    });
}

async function carregarDenuncias() {
    try {
        const response = await fetch('/api/admin/denuncias');
        const denuncias = await response.json();
        const tbody = document.getElementById('denunciasTableBody');
        
        if (denuncias.length === 0) {
            tbody.innerHTML = '<tr><td colspan="7" class="no-data">Nenhuma denúncia registrada.</td></tr>';
            return;
        }
        
        tbody.innerHTML = denuncias.map(d => `
            <tr>
                <td>#${d.id_ocorrencia}</td>
                <td><strong>${escapeHtml(d.titulo)}</strong></td>
                <td>${escapeHtml(d.primeiro_nome || 'Anónimo')}</td>
                <td>${escapeHtml(d.nome_categoria)}</td>
                <td>
                    <select onchange="atualizarStatus(${d.id_ocorrencia}, this.value)" style="padding: 4px; border-radius:4px;">
                        <option value="pendente" ${d.status === 'pendente' ? 'selected' : ''}>Pendente</option>
                        <option value="em_analise" ${d.status === 'em_analise' ? 'selected' : ''}>Em Análise</option>
                        <option value="resolvido" ${d.status === 'resolvido' ? 'selected' : ''}>Resolvido</option>
                    </select>
                </td>
                <td>${new Date(d.data_ocorrencia).toLocaleDateString('pt-AO')}</td>
                <td>
                    <button onclick="eliminarOcorrencia(${d.id_ocorrencia})" style="color:red; background:none; border:none; cursor:pointer;"><i class="fas fa-trash"></i></button>
                </td>
            </tr>
        `).join('');
    } catch (error) {
        console.error(error);
    }
}

async function atualizarStatus(id, novoStatus) {
    try {
        const response = await fetch(`/api/admin/denuncias/${id}/status`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ status: novoStatus })
        });
        if (response.ok) {
            // Recarrega números e redesenha os gráficos em tempo real!
            await carregarStatsEDesenhar(); 
        }
    } catch (error) {
        console.error(error);
    }
}

async function eliminarOcorrencia(id) {
    if (!confirm('Excluir esta ocorrência permanentemente?')) return;
    try {
        const response = await fetch(`/api/denuncias/${id}`, { method: 'DELETE' });
        if (response.ok) {
            await carregarStatsEDesenhar();
            await carregarDenuncias();
        }
    } catch (error) {
        console.error(error);
    }
}

async function carregarUsuarios() {
    try {
        const response = await fetch('/api/admin/usuarios');
        const usuarios = await response.json();
        const tbody = document.getElementById('usuariosTableBody');
        
        tbody.innerHTML = usuarios.map(u => `
            <tr>
                <td>#${u.id_usuario}</td>
                <td>${escapeHtml(u.primeiro_nome)} ${escapeHtml(u.ultimo_nome)}</td>
                <td>${escapeHtml(u.email)}</td>
                <td>${u.telefone || '-'}</td>
                <td>${escapeHtml(u.bi)}</td>
                <td>${u.tipo}</td>
                <td>${new Date(u.data_registro).toLocaleDateString('pt-AO')}</td>
                <td><i class="fas fa-shield-alt"></i></td>
            </tr>
        `).join('');
    } catch (error) {
        console.error(error);
    }
}

function switchTab(tab) {
    const denunciasTab = document.getElementById('denunciasTab');
    const usuariosTab = document.getElementById('usuariosTab');
    const btns = document.querySelectorAll('.dashboard-tabs .tab-btn');
    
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

function escapeHtml(text) {
    if (!text) return '';
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}