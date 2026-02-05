document.addEventListener('DOMContentLoaded', async () => {
    if (window.lucide) lucide.createIcons();
    await carregarServicos();
});

// --- LÓGICA DE CARREGAMENTO (READ) ---
async function carregarServicos() {
    const { data: servicos, error } = await _supabase
        .from('servicos')
        .select('*')
        .order('nome', { ascending: true });

    if (error) {
        console.error("Erro ao buscar serviços:", error);
        return;
    }

    // Atualiza o contador no card superior
    document.getElementById('total-servicos').innerText = servicos.length;

    const container = document.getElementById('services-list');
    
    if (servicos.length === 0) {
        container.innerHTML = '<p style="color: var(--text-muted); text-align: center; padding: 20px;">Nenhum serviço cadastrado ainda.</p>';
        return;
    }

    container.innerHTML = servicos.map(s => `
        <div class="service-item">
            <div class="service-info">
                <h4>${s.nome}</h4>
                <div class="service-details">
                    <span><i data-lucide="clock" style="width:14px; vertical-align:middle;"></i> ${s.duracao_minutos} min</span>
                    <span><i data-lucide="banknote" style="width:14px; vertical-align:middle;"></i> R$ ${s.preco.toFixed(2)}</span>
                </div>
            </div>
            <div class="service-actions">
                <button class="btn-action" onclick="abrirEdicao('${s.id}', '${s.nome}', ${s.duracao_minutos}, ${s.preco})">
                    <i data-lucide="edit-3" style="width:18px"></i>
                </button>
                <button class="btn-action delete" onclick="deletarServico('${s.id}')">
                    <i data-lucide="trash-2" style="width:18px"></i>
                </button>
            </div>
        </div>
    `).join('');
    
    lucide.createIcons();
}

// --- LÓGICA DE SALVAR/ATUALIZAR (CREATE/UPDATE) ---
document.getElementById('form-servico').onsubmit = async (e) => {
    e.preventDefault();
    
    const id = document.getElementById('servico-id').value;
    const dados = {
        nome: document.getElementById('nome').value,
        duracao_minutos: parseInt(document.getElementById('duracao_minutos').value),
        preco: parseFloat(document.getElementById('preco').value)
    };

    try {
        if (id) {
            // Se houver ID no campo oculto, realiza o UPDATE
            const { error } = await _supabase.from('servicos').update(dados).eq('id', id);
            if (error) throw error;
        } else {
            // Caso contrário, realiza o INSERT
            const { error } = await _supabase.from('servicos').insert([dados]);
            if (error) throw error;
        }
        
        fecharModal();
        await carregarServicos();
    } catch (err) {
        alert("Erro ao salvar o serviço. Verifique o console.");
        console.error(err);
    }
};

// --- LÓGICA DE EXCLUSÃO (DELETE) ---
async function deletarServico(id) {
    if (confirm("Tem certeza que deseja remover este serviço permanentemente?")) {
        const { error } = await _supabase.from('servicos').delete().eq('id', id);
        if (error) {
            alert("Erro ao excluir.");
        } else {
            await carregarServicos();
        }
    }
}

// --- FUNÇÕES DE INTERFACE ---
function abrirModal() {
    document.getElementById('modal-servico').classList.add('active');
}

function abrirEdicao(id, nome, duracao, preco) {
    document.getElementById('modal-title').innerText = "Editar Serviço";
    document.getElementById('servico-id').value = id;
    document.getElementById('nome').value = nome;
    document.getElementById('duracao_minutos').value = duracao;
    document.getElementById('preco').value = preco;
    abrirModal();
}

function fecharModal() {
    document.getElementById('modal-servico').classList.remove('active');
    document.getElementById('form-servico').reset();
    document.getElementById('servico-id').value = '';
    document.getElementById('modal-title').innerText = "Novo Serviço";
}

// Sidebar Toggle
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
        await _supabase.auth.signOut();
        window.location.href = "../../../index.html";
    }
}