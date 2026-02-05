// EXPOSIÇÃO GLOBAL
window.abrirModal = () => { document.getElementById('modal-equipe').classList.add('active'); };
window.fecharModal = () => {
    document.getElementById('modal-equipe').classList.remove('active');
    document.getElementById('form-equipe').reset();
    document.getElementById('photo-preview').src = "https://via.placeholder.com/100";
    document.getElementById('membro-id').value = "";
    document.getElementById('label-pass').innerText = "Senha de Acesso";
};
window.toggleSidebar = () => document.getElementById('sidebar').classList.toggle('active');
window.handleLogout = async () => { await _supabase.auth.signOut(); window.location.href = "../../../index.html"; };

// PREVIEW DA FOTO
document.getElementById('foto_file')?.addEventListener('change', function(e) {
    const file = e.target.files[0];
    if (file) {
        const reader = new FileReader();
        reader.onload = (event) => document.getElementById('photo-preview').src = event.target.result;
        reader.readAsDataURL(file);
    }
});

// UPLOAD CORRIGIDO PARA O BUCKET "avatars"
async function subirFoto(file, userId) {
    const fileExt = file.name.split('.').pop();
    const fileName = `${userId}-${Date.now()}.${fileExt}`;
    const filePath = `${fileName}`; // Caminho direto no bucket

    const { error: uploadError } = await _supabase.storage
        .from('avatars') // NOME DO BUCKET VOLTOU PARA AVATARS
        .upload(filePath, file);

    if (uploadError) throw new Error("Erro no Storage: " + uploadError.message);

    const { data } = _supabase.storage.from('avatars').getPublicUrl(filePath);
    return data.publicUrl;
}

window.deletarMembro = async (id) => {
    if(!confirm("Remover este barbeiro permanentemente?")) return;
    try {
        const { error } = await _supabase.from('profiles').delete().eq('id', id);
        if (error) throw error;
        await carregarDadosPagina();
    } catch (err) { alert("Erro ao deletar: " + err.message); }
};

window.prepararEdicao = (id, nome, whats, email, avatar) => {
    document.getElementById('modal-title').innerText = "Editar Barbeiro";
    document.getElementById('membro-id').value = id;
    document.getElementById('full_name').value = nome;
    document.getElementById('whatsapp').value = whats;
    document.getElementById('email').value = email;
    document.getElementById('photo-preview').src = avatar || "https://via.placeholder.com/100";
    document.getElementById('label-pass').innerText = "Nova Senha (Opcional)";
    window.abrirModal();
};

document.addEventListener('DOMContentLoaded', async () => {
    if (window.lucide) lucide.createIcons();
    await carregarDadosPagina();
});

async function carregarDadosPagina() {
    try {
        const hoje = new Date().toISOString().split('T')[0];
        const { data: barbeiros } = await _supabase.from('profiles').select('*').eq('role', 'barbeiro');
        const { data: agendamentos } = await _supabase.from('agendamentos').select('profissional_id').eq('data', hoje);

        document.getElementById('total-equipe').innerText = barbeiros?.length || 0;
        document.getElementById('atendimentos-hoje').innerText = agendamentos?.length || 0;

        const container = document.getElementById('equipe-list');
        container.innerHTML = barbeiros?.map(b => {
            const count = agendamentos?.filter(a => a.profissional_id === b.id).length || 0;
            const avatar = b.avatar_url || 'https://via.placeholder.com/100';
            return `
                <div class="membro-row">
                    <div style="display:flex; align-items:center; gap:15px;">
                        <img src="${avatar}" class="avatar-equipe" onerror="this.src='https://via.placeholder.com/100'">
                        <div>
                            <strong style="display:block; font-size:1.1rem; color:#fff;">${b.full_name}</strong>
                            <small style="color:#94a3b8">${b.whatsapp}</small>
                            <div style="color:var(--primary-blue); font-size:0.75rem; font-weight:700; margin-top:4px;">${count} ATENDIMENTOS HOJE</div>
                        </div>
                    </div>
                    <div class="actions">
                        <button class="btn-edit" onclick="prepararEdicao('${b.id}', '${b.full_name}', '${b.whatsapp}', '${b.email}', '${b.avatar_url}')">
                            <i data-lucide="edit-3" style="width:18px"></i>
                        </button>
                        <button class="btn-delete" onclick="deletarMembro('${b.id}')">
                            <i data-lucide="trash-2" style="width:18px"></i>
                        </button>
                    </div>
                </div>`;
        }).join('') || '<p style="padding:20px; color:#94a3b8">Nenhum barbeiro cadastrado.</p>';
        
        lucide.createIcons();
    } catch (e) { console.error(e); }
}

document.getElementById('form-equipe').onsubmit = async (e) => {
    e.preventDefault();
    const btn = document.getElementById('btn-submit');
    const idExistente = document.getElementById('membro-id').value;
    const email = document.getElementById('email').value;
    const senha = document.getElementById('password').value;
    const file = document.getElementById('foto_file').files[0];
    
    btn.disabled = true; btn.innerText = "Salvando...";

    try {
        let userId = idExistente;

        // Se for NOVO, cria no Auth primeiro
        if (!idExistente) {
            const { data: authData, error: authError } = await _supabase.auth.signUp({ email, password: senha });
            if (authError) throw authError;
            userId = authData.user.id;
        }

        const dadosPerfil = {
            id: userId,
            full_name: document.getElementById('full_name').value,
            whatsapp: document.getElementById('whatsapp').value,
            email: email,
            role: 'barbeiro'
        };

        // Upload para o bucket "avatars"
        if (file) {
            dadosPerfil.avatar_url = await subirFoto(file, userId);
        }

        const { error: profileError } = await _supabase.from('profiles').upsert(dadosPerfil);
        if (profileError) throw profileError;

        window.fecharModal();
        await carregarDadosPagina();
    } catch (err) { 
        alert("Erro ao salvar: " + err.message); 
    } finally { 
        btn.disabled = false; 
        btn.innerText = "Salvar Barbeiro"; 
    }
};