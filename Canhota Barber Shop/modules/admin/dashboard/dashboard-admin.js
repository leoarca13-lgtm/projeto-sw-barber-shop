document.addEventListener('DOMContentLoaded', async () => {
    if (window.lucide) lucide.createIcons();
    await carregarDadosDashboard();
    renderizarGrafico();
});

async function carregarDadosDashboard() {
    try {
        // 1. Total de Clientes
        const { count: totalClientes } = await _supabase.from('profiles').select('*', { count: 'exact', head: true }).eq('role', 'cliente');
        document.getElementById('total-clientes').innerText = totalClientes || 0;

        // 2. Barbeiros Ativos
        const { count: totalBarbeiros } = await _supabase.from('profiles').select('*', { count: 'exact', head: true }).eq('role', 'barbeiro');
        document.getElementById('barbeiros-ativos').innerText = totalBarbeiros || 0;

        // 3. Ganho do Dia (Exemplo - ajuste conforme sua tabela de agendamentos)
        const hoje = new Date().toISOString().split('T')[0];
        const { data: servicosHoje } = await _supabase.from('agendamentos').select('preco').eq('data', hoje).eq('status', 'concluido');
        const totalGanho = servicosHoje?.reduce((acc, curr) => acc + curr.preco, 0) || 0;
        document.getElementById('ganho-dia').innerText = `R$ ${totalGanho.toFixed(2)}`;

    } catch (error) {
        console.error("Erro ao carregar dados:", error);
    }
}

function renderizarGrafico() {
    const ctx = document.getElementById('lucroChart').getContext('2d');
    new Chart(ctx, {
        type: 'line',
        data: {
            labels: ['01/02', '03/02', '05/02', '07/02', '09/02', '11/02', '13/02', '15/02'],
            datasets: [{
                label: 'Lucro (R$)',
                data: [450, 780, 520, 900, 1100, 850, 1200, 1500], // Dados fictícios para teste
                borderColor: '#0085ff',
                backgroundColor: 'rgba(0, 133, 255, 0.1)',
                borderWidth: 3,
                fill: true,
                tension: 0.4
            }]
        },
        options: {
            responsive: true,
            plugins: { legend: { display: false } },
            scales: {
                y: { grid: { color: 'rgba(255,255,255,0.05)' }, ticks: { color: '#94a3b8' } },
                x: { grid: { display: false }, ticks: { color: '#94a3b8' } }
            }
        }
    });
}

function toggleSidebar(event) {
    if (event) event.stopPropagation();
    const sidebar = document.getElementById('sidebar');
    const icon = document.getElementById('menu-icon');
    const isOpening = !sidebar.classList.contains('active');
    sidebar.classList.toggle('active');
    icon.setAttribute('data-lucide', isOpening ? 'x' : 'menu');
    lucide.createIcons();
}

async function handleLogout() {
    if (confirm("Deseja realmente sair?")) {
        const { error } = await _supabase.auth.signOut();
        if (!error) window.location.href = "../../../index.html";
    }
}