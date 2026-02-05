let listaClientes = [];

document.addEventListener('DOMContentLoaded', async () => {
    if (window.lucide) lucide.createIcons();
    await carregarClientes();
});

async function carregarClientes() {
    try {
        const { data, error } = await _supabase
            .from('profiles')
            .select('*')
            .eq('role', 'cliente');

        if (error) throw error;
        listaClientes = data || [];
        document.getElementById('total-clientes').innerText = listaClientes.length;
        renderizarLista(listaClientes);
    } catch (err) {
        console.error("Erro:", err);
    }
}

function renderizarLista(dados) {
    const container = document.getElementById('clients-list');
    if (!container) return;
    
    container.innerHTML = dados.length === 0 
        ? '<p style="text-align:center; color:#94a3b8; padding: 20px;">Nenhum cliente.</p>'
        : dados.map(c => {
            const whatsLimpo = c.whatsapp ? c.whatsapp.replace(/\D/g, '') : '';
            const linkWhats = whatsLimpo ? `https://api.whatsapp.com/send?phone=55${whatsLimpo}` : '#';
            const ultimoCorte = c.last_appointment ? new Date(c.last_appointment).toLocaleDateString() : 'Sem registros';
            
            return `
                <div class="client-card">
                    <div class="client-info">
                        <h4>${c.full_name || 'Sem nome'}</h4>
                        <p>${c.email}</p>
                        <span class="last-cut-info"><i data-lucide="calendar" style="width:12px; vertical-align:middle"></i> Último corte: ${ultimoCorte}</span>
                    </div>
                    <div class="client-actions">
                        <button class="btn-circle btn-history" title="Histórico" onclick="verHistorico('${c.id}', '${c.full_name}')">
                            <i data-lucide="history"></i>
                        </button>
                        ${whatsLimpo ? `<a href="${linkWhats}" target="_blank" class="btn-circle btn-wa"><i data-lucide="message-circle"></i></a>` : ''}
                        <button class="btn-circle" onclick="prepararEdicao('${c.id}', '${c.full_name}', '${c.email}', '${c.whatsapp}')"><i data-lucide="edit-3"></i></button>
                        <button class="btn-circle btn-del" onclick="removerCliente('${c.id}')"><i data-lucide="trash-2"></i></button>
                    </div>
                </div>
            `;
        }).join('');
    lucide.createIcons();
}

window.verHistorico = async (clienteId, nome) => {
    try {
        const { data, error } = await _supabase
            .from('agendamentos')
            .select('data, servico')
            .eq('client_id', clienteId)
            .order('data', { ascending: false });

        if (error) throw error;
        if (data.length === 0) {
            alert(`Histórico de ${nome}: Nenhuma informação encontrada.`);
        } else {
            const registros = data.map(a => `- ${new Date(a.data).toLocaleDateString()}: ${a.servico}`).join('\n');
            alert(`Histórico de ${nome}:\n${registros}`);
        }
    } catch (err) {
        alert("Erro ao carregar histórico: " + err.message);
    }
};

window.handleLogout = async () => {
    const { error } = await _supabase.auth.signOut();
    if (error) alert("Erro ao sair: " + error.message);
    else window.location.href = "../../index.html"; 
};

window.filtrarClientes = () => {
    const termo = document.getElementById('search-input').value.toLowerCase();
    const filtrados = listaClientes.filter(c => 
        (c.full_name || "").toLowerCase().includes(termo) || 
        (c.email || "").toLowerCase().includes(termo)
    );
    renderizarLista(filtrados);
};

document.getElementById('form-cliente').onsubmit = async (e) => {
    e.preventDefault();
    const btn = e.target.querySelector('button[type="submit"]');
    const idExistente = document.getElementById('cliente-id').value;
    const email = document.getElementById('email_input').value;
    const senha = document.getElementById('senha_input').value;

    btn.disabled = true;
    btn.innerText = "Processando...";

    try {
        let userId = idExistente;
        if (!idExistente) {
            const { data, error: authError } = await _supabase.auth.signUp({ email, password: senha });
            if (authError) throw authError;
            userId = data.user.id;
        }

        const { error: pError } = await _supabase.from('profiles').upsert({
            id: userId,
            full_name: document.getElementById('full_name_input').value,
            whatsapp: document.getElementById('whatsapp_input').value,
            email: email,
            role: 'cliente'
        });

        if (pError) throw pError;
        fecharModal();
        await carregarClientes();
    } catch (err) {
        alert("Erro: " + err.message);
    } finally {
        btn.disabled = false;
        btn.innerText = "Salvar Cliente";
    }
};

window.prepararEdicao = (id, nome, email, whatsapp) => {
    document.getElementById('modal-title').innerText = "Editar Cliente";
    document.getElementById('cliente-id').value = id;
    document.getElementById('full_name_input').value = nome;
    document.getElementById('email_input').value = email;
    document.getElementById('whatsapp_input').value = whatsapp;
    document.getElementById('senha-group').style.display = 'none';
    window.abrirModal();
};

window.abrirModal = () => document.getElementById('modal-cliente').classList.add('active');

window.fecharModal = () => {
    document.getElementById('modal-cliente').classList.remove('active');
    document.getElementById('form-cliente').reset();
    document.getElementById('cliente-id').value = "";
    document.getElementById('senha-group').style.display = 'block';
    document.getElementById('modal-title').innerText = "Novo Cliente";
};

window.removerCliente = async (id) => {
    if (!confirm("Excluir cliente e login permanentemente?")) return;
    await _supabase.from('profiles').delete().eq('id', id);
    await carregarClientes();
};

window.toggleSearch = () => document.getElementById('search-wrapper').classList.toggle('active');
window.toggleSidebar = (e) => {
    e.stopPropagation();
    document.getElementById('sidebar').classList.toggle('active');
};