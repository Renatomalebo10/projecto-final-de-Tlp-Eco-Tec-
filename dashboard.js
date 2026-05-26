
    let currentUser = null;
    let chartMuni = null;
    let chartStatus = null;
    let chartEvolucao = null;
    let chartCategorias = null;

    // Data atual
    document.getElementById('currentDate').textContent = new Date().toLocaleDateString('pt-AO', { day: '2-digit', month: 'long', year: 'numeric' });

    // Verificar sessão
    async function verificarSessao() {
        try {
            const response = await fetch('/api/auth/session');
            const data = await response.json();
            if (!data.authenticated || data.user.tipo !== 'admin') {
                window.location.replace('index.html');
                return;
            }
            currentUser = data.user;
            document.getElementById('adminName').textContent = currentUser.primeiro_nome || 'Administrador';
            document.getElementById('adminAvatar').textContent = (currentUser.primeiro_nome || 'A').charAt(0).toUpperCase();
        } catch (error) {
            window.location.replace('index.html');
        }
    }

    async function logout() {
        await fetch('/api/auth/logout', { method: 'POST' });
        window.location.replace('index.html');
    }

    // Navegação por abas
    function switchContent(content) {
        // Esconder todos
        document.getElementById('contentDashboard').style.display = 'none';
        document.getElementById('contentDenuncias').style.display = 'none';
        document.getElementById('contentUsuarios').style.display = 'none';
        document.getElementById('contentRelatorios').style.display = 'none';
        document.getElementById('contentEstatisticas').style.display = 'none';
        document.getElementById('contentConfiguracoes').style.display = 'none';

        // Mostrar selecionado
        document.getElementById(`content${content.charAt(0).toUpperCase() + content.slice(1)}`).style.display = 'block';

        // Atualizar título
        const titles = {
            dashboard: { title: 'Dashboard', subtitle: 'Visão geral do sistema EcoTec Angola' },
            denuncias: { title: 'Denúncias', subtitle: 'Gerencie todas as denúncias ambientais' },
            usuarios: { title: 'Usuários', subtitle: 'Gerencie os usuários da plataforma' },
            relatorios: { title: 'Relatórios', subtitle: 'Relatórios de ocorrências resolvidas' },
            estatisticas: { title: 'Estatísticas', subtitle: 'Análise detalhada dos dados' },
            configuracoes: { title: 'Configurações', subtitle: 'Configurações do sistema' }
        };
        document.getElementById('pageTitle').textContent = titles[content].title;
        document.getElementById('pageSubtitle').textContent = titles[content].subtitle;

        // Atualizar menu ativo
        document.querySelectorAll('.menu-item').forEach(item => item.classList.remove('active'));
        event.target.classList.add('active');

        // Carregar dados específicos
        if (content === 'dashboard') {
            carregarStats();
            carregarUltimasDenuncias();
        } else if (content === 'denuncias') {
            carregarTodasDenuncias();
        } else if (content === 'usuarios') {
            carregarTodosUsuarios();
        } else if (content === 'relatorios') {
            carregarRelatorios();
        } else if (content === 'estatisticas') {
            carregarEstatisticas();
        }
    }

    async function carregarStats() {
        try {
            const response = await fetch('/api/admin/stats');
            const stats = await response.json();
            document.getElementById('totalDenuncias').textContent = stats.totalDenuncias || 0;
            document.getElementById('pendentes').textContent = stats.pendentes || 0;
            document.getElementById('emAnalise').textContent = stats.emAnalise || 0;
            document.getElementById('resolvidos').textContent = stats.resolvidos || 0;
            document.getElementById('totalUsuarios').textContent = stats.totalUsuarios || 0;

            // Gráficos
            const chartData = await fetch('/api/admin/charts-data');
            const chartJson = await chartData.json();
            
            if (chartMuni) chartMuni.destroy();
            const ctxMuni = document.getElementById('chartMunicipios').getContext('2d');
            chartMuni = new Chart(ctxMuni, {
                type: 'doughnut',
                data: {
                    labels: chartJson.municipios?.map(m => m.nome_municipio) || ['Sem dados'],
                    datasets: [{
                        data: chartJson.municipios?.map(m => m.total) || [1],
                        backgroundColor: ['#1a5c2a', '#2d8a45', '#4caf50', '#81c784', '#a5d6a7', '#c8e6c9']
                    }]
                },
                options: { responsive: true, maintainAspectRatio: false }
            });

            if (chartStatus) chartStatus.destroy();
            const ctxStatus = document.getElementById('chartStatus').getContext('2d');
            chartStatus = new Chart(ctxStatus, {
                type: 'bar',
                data: {
                    labels: ['Pendentes', 'Em Análise', 'Resolvidos'],
                    datasets: [{
                        label: 'Quantidade',
                        data: [stats.pendentes, stats.emAnalise, stats.resolvidos],
                        backgroundColor: ['#d97706', '#4f46e5', '#1a5c2a'],
                        borderRadius: 8
                    }]
                },
                options: { responsive: true, maintainAspectRatio: false, scales: { y: { beginAtZero: true } } }
            });
        } catch (error) {
            console.error(error);
        }
    }

    async function carregarUltimasDenuncias() {
        try {
            const response = await fetch('/api/admin/denuncias');
            const denuncias = await response.json();
            const tbody = document.getElementById('ultimasDenuncias');
            const ultimas = denuncias.slice(0, 5);
            
            tbody.innerHTML = ultimas.map(d => `
                <tr>
                    <td>#${d.id_ocorrencia}</td>
                    <td><strong>${escapeHtml(d.titulo)}</strong></td>
                    <td><span class="status-badge status-${d.status === 'em_analise' ? 'em_analise' : d.status}">${d.status === 'em_analise' ? 'Em Análise' : d.status.charAt(0).toUpperCase() + d.status.slice(1)}</span></td>
                    <td>${new Date(d.data_ocorrencia).toLocaleDateString('pt-AO')}</td>
                    <td><button class="action-btn print" onclick="verDetalhesRelatorio(${d.id_ocorrencia})"><i class="fas fa-eye"></i></button></td>
                </tr>
            `).join('');
        } catch (error) {
            console.error(error);
        }
    }

    async function carregarTodasDenuncias() {
        try {
            const response = await fetch('/api/admin/denuncias');
            const denuncias = await response.json();
            const tbody = document.getElementById('todasDenuncias');
            
            tbody.innerHTML = denuncias.map(d => `
                <tr>
                    <td>#${d.id_ocorrencia}</td>
                    <td><strong>${escapeHtml(d.titulo)}</strong></td>
                    <td>${escapeHtml(d.autor_nome || 'Anónimo')}</td>
                    <td>${escapeHtml(d.nome_categoria)}</td>
                    <td>
                        <select class="status-select" onchange="atualizarStatus(${d.id_ocorrencia}, this.value)" style="background: ${d.status === 'pendente' ? '#fef3c7' : d.status === 'em_analise' ? '#e0e7ff' : '#dcfce7'};">
                            <option value="pendente" ${d.status === 'pendente' ? 'selected' : ''}>Pendente</option>
                            <option value="em_analise" ${d.status === 'em_analise' ? 'selected' : ''}>Em Análise</option>
                            <option value="resolvido" ${d.status === 'resolvido' ? 'selected' : ''}>Resolvido</option>
                        </select>
                    </td>
                    <td>${new Date(d.data_ocorrencia).toLocaleDateString('pt-AO')}</td>
                    <td class="action-buttons">
                        ${d.status === 'resolvido' ? `<button class="action-btn print" onclick="imprimirRelatorio(${d.id_ocorrencia})"><i class="fas fa-print"></i></button>` : ''}
                        <button class="action-btn delete" onclick="eliminarOcorrencia(${d.id_ocorrencia})"><i class="fas fa-trash"></i></button>
                    </td>
                </tr>
            `).join('');
        } catch (error) {
            console.error(error);
        }
    }

    async function atualizarStatus(id, novoStatus) {
        try {
            await fetch(`/api/admin/denuncias/${id}/status`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ status: novoStatus })
            });
            carregarStats();
            carregarTodasDenuncias();
            carregarUltimasDenuncias();
        } catch (error) {
            console.error(error);
        }
    }

    async function eliminarOcorrencia(id) {
        if (!confirm('Tem certeza que deseja excluir esta ocorrência?')) return;
        try {
            await fetch(`/api/denuncias/${id}`, { method: 'DELETE' });
            carregarStats();
            carregarTodasDenuncias();
            carregarUltimasDenuncias();
            alert('Ocorrência eliminada!');
        } catch (error) {
            alert('Erro ao eliminar');
        }
    }

    async function carregarTodosUsuarios() {
        try {
            const response = await fetch('/api/admin/usuarios');
            const usuarios = await response.json();
            const tbody = document.getElementById('todosUsuarios');
            
            tbody.innerHTML = usuarios.map(u => `
                <tr>
                    <td>#${u.id_usuario}</td>
                    <td>${escapeHtml(u.primeiro_nome)} ${escapeHtml(u.ultimo_nome)}</td>
                    <td>${escapeHtml(u.email)}</td>
                    <td>${u.telefone || '-'}</td>
                    <td>${escapeHtml(u.bi)}</td>
                    <td>
                        <span class="status-badge" style="background: ${u.status === 'ativo' ? '#dcfce7' : '#fee2e2'}; color: ${u.status === 'ativo' ? '#1a5c2a' : '#dc2626'}">
                            ${u.status === 'ativo' ? 'Ativo' : 'Bloqueado'}
                        </span>
                    </td>
                    <td>${new Date(u.data_registro).toLocaleDateString('pt-AO')}</td>
                    <td class="action-buttons">
                        ${u.status === 'ativo' 
                            ? `<button class="action-btn block" onclick="bloquearUsuario(${u.id_usuario})"><i class="fas fa-ban"></i></button>`
                            : `<button class="action-btn unblock" onclick="desbloquearUsuario(${u.id_usuario})"><i class="fas fa-check-circle"></i></button>`
                        }
                        <button class="action-btn delete" onclick="eliminarUsuario(${u.id_usuario})"><i class="fas fa-trash"></i></button>
                    </td>
                </tr>
            `).join('');
        } catch (error) {
            console.error(error);
        }
    }

    async function bloquearUsuario(id) {
        if (!confirm('Bloquear este usuário?')) return;
        await fetch(`/api/admin/usuarios/${id}/status`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ status: 'bloqueado' })
        });
        carregarTodosUsuarios();
        carregarStats();
    }

    async function desbloquearUsuario(id) {
        await fetch(`/api/admin/usuarios/${id}/status`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ status: 'ativo' })
        });
        carregarTodosUsuarios();
        carregarStats();
    }

    async function eliminarUsuario(id) {
        if (!confirm('Eliminar este usuário permanentemente?')) return;
        await fetch(`/api/admin/usuarios/${id}`, { method: 'DELETE' });
        carregarTodosUsuarios();
        carregarStats();
    }

    async function carregarRelatorios() {
        try {
            const response = await fetch('/api/admin/denuncias');
            const denuncias = await response.json();
            const resolvidos = denuncias.filter(d => d.status === 'resolvido');
            const tbody = document.getElementById('relatoriosLista');
            
            tbody.innerHTML = resolvidos.map(d => `
                <tr>
                    <td>#${d.id_ocorrencia}</td>
                    <td>${escapeHtml(d.titulo)}</td>
                    <td>${new Date(d.data_ocorrencia).toLocaleDateString('pt-AO')}</td>
                    <td><button class="action-btn print" onclick="imprimirRelatorio(${d.id_ocorrencia})"><i class="fas fa-print"></i> Imprimir</button></td>
                </tr>
            `).join('');
            if (resolvidos.length === 0) {
                tbody.innerHTML = '<tr><td colspan="4" class="no-data">Nenhuma ocorrência resolvida ainda</td></tr>';
            }
        } catch (error) {
            console.error(error);
        }
    }

    async function carregarEstatisticas() {
        try {
            const response = await fetch('/api/admin/denuncias');
            const denuncias = await response.json();
            
            // Contagem por categoria
            const categorias = {};
            denuncias.forEach(d => {
                categorias[d.nome_categoria] = (categorias[d.nome_categoria] || 0) + 1;
            });
            
            if (chartCategorias) chartCategorias.destroy();
            const ctxCat = document.getElementById('chartCategorias').getContext('2d');
            chartCategorias = new Chart(ctxCat, {
                type: 'pie',
                data: {
                    labels: Object.keys(categorias),
                    datasets: [{
                        data: Object.values(categorias),
                        backgroundColor: ['#1a5c2a', '#2d8a45', '#4caf50', '#81c784', '#a5d6a7', '#c8e6c9']
                    }]
                },
                options: { responsive: true, maintainAspectRatio: false }
            });

            // Evolução mensal (simulada com dados reais)
            const meses = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'];
            const porMes = new Array(12).fill(0);
            denuncias.forEach(d => {
                const mes = new Date(d.data_ocorrencia).getMonth();
                porMes[mes]++;
            });
            
            if (chartEvolucao) chartEvolucao.destroy();
            const ctxEvo = document.getElementById('chartEvolucao').getContext('2d');
            chartEvolucao = new Chart(ctxEvo, {
                type: 'line',
                data: {
                    labels: meses,
                    datasets: [{
                        label: 'Denúncias',
                        data: porMes,
                        borderColor: '#1a5c2a',
                        backgroundColor: 'rgba(26,92,42,0.1)',
                        fill: true,
                        tension: 0.3
                    }]
                },
                options: { responsive: true, maintainAspectRatio: false }
            });
        } catch (error) {
            console.error(error);
        }
    }

    async function imprimirRelatorio(id) {
        try {
            const response = await fetch(`/api/denuncia/${id}/detalhes`);
            const dados = await response.json();
            
            const dataAtual = new Date().toLocaleString('pt-AO');
            const statusText = dados.status === 'pendente' ? 'Pendente' : dados.status === 'em_analise' ? 'Em Análise' : 'Resolvido';
            
            const html = `
                <div class="report-header">
                    <h1>ECOTEC ANGOLA</h1>
                    <p>Sistema de Denúncias Ambientais</p>
                    <p><strong>RELATÓRIO DE OCORRÊNCIA</strong></p>
                    <small>Emitido em: ${dataAtual}</small>
                </div>
                <div class="report-row"><div class="report-label">Nº Ocorrência:</div><div class="report-value"><strong>#${dados.id_ocorrencia}</strong></div></div>
                <div class="report-row"><div class="report-label">Título:</div><div class="report-value">${escapeHtml(dados.titulo)}</div></div>
                <div class="report-row"><div class="report-label">Descrição:</div><div class="report-value">${escapeHtml(dados.descricao)}</div></div>
                <div class="report-row"><div class="report-label">Categoria:</div><div class="report-value">${escapeHtml(dados.nome_categoria)}</div></div>
                <div class="report-row"><div class="report-label">Localização:</div><div class="report-value">${escapeHtml(dados.nome_provincia || '—')} > ${escapeHtml(dados.nome_municipio || '—')} > ${escapeHtml(dados.nome_bairro || '—')}</div></div>
                <div class="report-row"><div class="report-label">Status:</div><div class="report-value"><span class="status-badge status-${dados.status}">${statusText}</span></div></div>
                <div class="report-row"><div class="report-label">Data Ocorrência:</div><div class="report-value">${new Date(dados.data_ocorrencia).toLocaleString('pt-AO')}</div></div>
                <div class="report-row"><div class="report-label">Denunciante:</div><div class="report-value">${escapeHtml(dados.autor_nome)} (${escapeHtml(dados.autor_email)})</div></div>
                <hr style="margin: 20px 0;">
                <div style="text-align: center; font-size: 0.8rem; color: #64748b;">Documento oficial gerado pelo EcoTec Angola</div>
            `;
            
            document.getElementById('reportContent').innerHTML = html;
            document.getElementById('reportModal').classList.add('open');
        } catch (error) {
            alert('Erro ao gerar relatório');
        }
    }

    function verDetalhesRelatorio(id) {
        imprimirRelatorio(id);
    }

    function closeReportModal() {
        document.getElementById('reportModal').classList.remove('open');
    }

    function escapeHtml(text) {
        if (!text) return '';
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }

    // Inicialização
    document.addEventListener('DOMContentLoaded', async () => {
        await verificarSessao();
        await carregarStats();
        await carregarUltimasDenuncias();
    });
