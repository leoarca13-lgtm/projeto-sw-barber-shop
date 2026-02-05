// --- CONFIGURAÇÃO SUPABASE ---
const SUPABASE_URL = 'https://zivgkqstkhrhwervoonr.supabase.co';
const SUPABASE_KEY = 'sb_publishable_f16_Ks1PfjrHz-TE1EnVJA_CmJzGhEM';
const _supabase = supabase.createClient(SUPABASE_URL, SUPABASE_KEY);

// --- FUNÇÕES DE INTERFACE (INDEX.HTML) ---
function toggleAuth(mode) {
    const login = document.getElementById('login-container');
    const register = document.getElementById('register-container');
    const title = document.getElementById('auth-title');
    
    if (login && register) {
        if (mode === 'register') {
            login.style.display = 'none'; 
            register.style.display = 'block'; 
            title.innerText = 'Cadastro';
        } else {
            login.style.display = 'block'; 
            register.style.display = 'none'; 
            title.innerText = 'Canhota';
        }
        if (window.lucide) lucide.createIcons();
    }
}

// --- LÓGICA DE CADASTRO ---
const regForm = document.getElementById('register-form');
if (regForm) {
    regForm.onsubmit = async (e) => {
        e.preventDefault();
        const name = document.getElementById('reg-name').value;
        const phone = document.getElementById('reg-phone').value;
        const email = document.getElementById('reg-email').value;
        const pass = document.getElementById('reg-pass').value;
        
        if (pass !== document.getElementById('reg-confirm').value) return alert("Senhas diferentes!");

        const { data, error } = await _supabase.auth.signUp({ email, password: pass });
        if (error) return alert(error.message);

        // Salva no perfil (Profiles) definindo a role padrão como 'cliente'
        await _supabase.from('profiles').insert([{ 
            id: data.user.id, 
            full_name: name, 
            whatsapp: phone, 
            email, 
            role: 'cliente' 
        }]);
        
        alert("Perfil criado com sucesso!");
        toggleAuth('login');
    };
}

// --- LÓGICA DE LOGIN (REDIRECIONAMENTO POR ROLE + "EM CONSTRUÇÃO") ---
const loginForm = document.getElementById('login-form');
if (loginForm) {
    loginForm.onsubmit = async (e) => {
        e.preventDefault();
        
        const email = document.getElementById('login-email').value;
        const password = document.getElementById('login-password').value;

        // 1. Autenticação
        const { data: authData, error: authError } = await _supabase.auth.signInWithPassword({
            email,
            password
        });

        if (authError) return alert("Erro no login: " + authError.message);

        // 2. Busca o perfil para verificar a role
        const { data: profile, error: profileError } = await _supabase
            .from('profiles')
            .select('role')
            .eq('id', authData.user.id)
            .single();

        if (profileError || !profile) {
            console.error("Erro ao buscar perfil:", profileError);
            return alert("Erro ao validar permissões de acesso.");
        }

        // 3. Direcionamento Baseado na Role
        if (profile.role === 'admin') {
            // Admin tem acesso total
            window.location.href = 'modules/admin/dashboard/dashboard-admin.html';
        } else if (profile.role === 'barbeiro' || profile.role === 'cliente') {
            // Barbeiro e Cliente veem a mensagem de bloqueio
            alert("🚧 Acesso em Construção!\nOlá! O portal para clientes e barbeiros está sendo finalizado. Por enquanto, apenas o acesso administrativo está liberado.");
            
            // Opcional: Desloga o usuário para ele não ficar preso em uma sessão sem página
            await _supabase.auth.signOut();
            window.location.reload();
        } else {
            alert("Perfil de acesso não identificado.");
        }
    };
}

// --- LÓGICA DE ESQUECEU A SENHA (SOLICITAÇÃO) ---
async function resetPassword() {
    const email = prompt("Digite seu e-mail cadastrado:");
    if (!email) return;

    const { error } = await _supabase.auth.resetPasswordForEmail(email, {
        redirectTo: window.location.origin + '/reset-password.html',
    });

    if (error) alert("Erro: " + error.message);
    else alert("Link enviado! Verifique seu e-mail.");
}

// --- LÓGICA DE NOVA SENHA (RESET-PASSWORD.HTML) ---
const newPassForm = document.getElementById('new-password-form');
if (newPassForm) {
    const btn = document.getElementById('btn-update-pass');

    const liberarBotao = () => {
        if (btn) {
            btn.disabled = false;
            btn.innerHTML = 'Atualizar Senha <i data-lucide="save"></i>';
            if (window.lucide) lucide.createIcons();
        }
    };

    _supabase.auth.onAuthStateChange(async (event, session) => {
        if (event === "PASSWORD_RECOVERY" || session) {
            liberarBotao();
        }
    });

    if (window.location.hash.includes('access_token')) {
        setTimeout(liberarBotao, 1000);
    }

    newPassForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const newPassword = document.getElementById('reset-new-pass').value;
        const confirmPassword = document.getElementById('reset-confirm-pass').value;

        if (newPassword !== confirmPassword) {
            alert("As senhas não coincidem!");
            return;
        }

        btn.disabled = true;
        btn.innerText = "Gravando nova senha...";

        const { error } = await _supabase.auth.updateUser({ password: newPassword });

        if (error) {
            alert("Erro: " + error.message);
            liberarBotao();
        } else {
            alert("Senha alterada com sucesso!");
            await _supabase.auth.signOut();
            window.location.href = 'index.html';
        }
    });
}

// --- LOGIN SOCIAL ---
async function loginGoogle() {
    // Nota: O redirecionamento social costuma cair em uma página genérica. 
    // Para funcionar a lógica de role, você precisaria de uma página intermediária.
    await _supabase.auth.signInWithOAuth({ 
        provider: 'google', 
        options: { redirectTo: window.location.origin + '/index.html' } 
    });
}