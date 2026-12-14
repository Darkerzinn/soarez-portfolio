'use strict';

(() => {
  const DEFAULTS = Object.freeze({
    name: 'Soarez.dev',
    hero_title: 'Olá, eu sou Soarez.dev',
    hero_subtitle: 'Criador de conteúdo e tecnologia. Acompanhe meus projetos, ideias e novidades.',
    about: 'Sou criador de conteúdo apaixonado por tecnologia, inovação e pelo universo digital. Aqui compartilho meus projetos, experiências e o que estou aprendendo.',
    photo_url: '',
    instagram_url: 'https://www.instagram.com/soarez.dev/',
    whatsapp: '5583982290467',
    youtube_url: 'https://www.youtube.com/channel/UCfaI8TS0l1fJlHCnfNVcSCQ'
  });
  const FIELDS = Object.keys(DEFAULTS);
  const statusEl = document.getElementById('status');
  const loginForm = document.getElementById('login-form');
  const loginButton = document.getElementById('login-button');
  const loginPanel = document.getElementById('login-panel');
  const dashboard = document.getElementById('dashboard');
  const contentForm = document.getElementById('content-form');
  const saveButton = document.getElementById('save-button');
  const logoutButton = document.getElementById('logout-button');
  let supabase = null;
  let busy = false;

  function announce(message, kind) {
    statusEl.textContent = message;
    statusEl.dataset.kind = kind || 'info';
  }

  function setBusy(value) {
    busy = value;
    loginButton.disabled = value || !supabase;
    saveButton.disabled = value;
    logoutButton.disabled = value;
    for (const control of loginForm.elements) control.disabled = value || !supabase;
    for (const control of contentForm.elements) control.disabled = value;
  }

  function setSignedIn(isSignedIn) {
    loginPanel.hidden = isSignedIn;
    dashboard.hidden = !isSignedIn;
  }

  function setForm(data) {
    for (const key of FIELDS) {
      const input = document.getElementById(key);
      input.value = typeof data[key] === 'string' ? data[key] : DEFAULTS[key];
    }
  }

  function validHttpsUrl(value, optional) {
    if (optional && value === '') return true;
    try { return new URL(value).protocol === 'https:'; } catch (_) { return false; }
  }

  async function loadContent() {
    announce('Carregando conteúdo…');
    const { data, error } = await supabase.from('site_content').select('data').eq('id', 1).maybeSingle();
    if (error) {
      announce(`Não foi possível carregar o conteúdo: ${error.message}`, 'error');
      return;
    }
    setForm(Object.assign({}, DEFAULTS, data && data.data && typeof data.data === 'object' ? data.data : {}));
    if (!data) announce('Registro ainda não inicializado. Execute o SQL de configuração antes de editar.', 'error');
    else announce('Conteúdo carregado.', 'success');
  }

  async function init() {
    const config = window.SITE_CONFIG || {};
    if (!config.supabaseUrl || !config.supabaseAnonKey) {
      announce('Configuração pendente: informe a URL do projeto e a chave anon/publishable pública em config.js. O login está desabilitado.', 'error');
      loginButton.disabled = true;
      return;
    }
    if (!window.supabase || typeof window.supabase.createClient !== 'function') {
      announce('Não foi possível carregar o cliente Supabase. Verifique sua conexão e tente novamente.', 'error');
      loginButton.disabled = true;
      return;
    }
    try {
      supabase = window.supabase.createClient(config.supabaseUrl, config.supabaseAnonKey, {
        auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true }
      });
    } catch (_) {
      announce('A configuração do Supabase não é válida. Revise a URL e a chave pública em config.js.', 'error');
      return;
    }
    loginButton.disabled = false;
    const { data, error } = await supabase.auth.getSession();
    if (error) announce(`Não foi possível verificar a sessão: ${error.message}`, 'error');
    if (data && data.session) {
      setSignedIn(true);
      await loadContent();
    } else {
      setSignedIn(false);
      announce('Pronto para entrar. Use a conta administrativa criada no Supabase.', 'success');
    }
    supabase.auth.onAuthStateChange((_event, session) => {
      setSignedIn(Boolean(session));
      if (session) window.setTimeout(() => { if (!busy) loadContent(); }, 0);
    });
  }

  loginForm.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (!supabase || busy) return;
    setBusy(true);
    announce('Entrando…');
    const email = document.getElementById('email').value.trim();
    const password = document.getElementById('password').value;
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    document.getElementById('password').value = '';
    setBusy(false);
    if (error) {
      announce(`Falha no login: ${error.message}`, 'error');
      return;
    }
    setSignedIn(true);
    await loadContent();
  });

  logoutButton.addEventListener('click', async () => {
    if (!supabase || busy) return;
    setBusy(true);
    const { error } = await supabase.auth.signOut();
    setBusy(false);
    if (error) announce(`Não foi possível encerrar a sessão: ${error.message}`, 'error');
    else {
      setSignedIn(false);
      loginForm.reset();
      announce('Sessão encerrada.', 'success');
    }
  });

  contentForm.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (!supabase || busy) return;
    const payload = {};
    for (const key of FIELDS) payload[key] = document.getElementById(key).value.trim();
    if (!validHttpsUrl(payload.photo_url, true)) {
      announce('A foto precisa usar uma URL HTTPS válida.', 'error');
      document.getElementById('photo_url').focus();
      return;
    }
    for (const key of ['instagram_url', 'youtube_url']) {
      if (!validHttpsUrl(payload[key], false)) {
        announce('Instagram e YouTube precisam usar URLs HTTPS válidas.', 'error');
        document.getElementById(key).focus();
        return;
      }
    }
    if (!/^\d{8,15}$/.test(payload.whatsapp)) {
      announce('Informe o WhatsApp apenas com números, incluindo DDI (8 a 15 dígitos).', 'error');
      document.getElementById('whatsapp').focus();
      return;
    }
    setBusy(true);
    announce('Salvando…');
    const { data, error } = await supabase.from('site_content').update({ data: payload }).eq('id', 1).select('id');
    setBusy(false);
    if (error) {
      announce(`Falha ao salvar: ${error.message}`, 'error');
      return;
    }
    if (!data || data.length === 0) {
      announce('Nenhum registro foi atualizado. Inicialize public.site_content com a linha id=1 usando o SQL de configuração.', 'error');
      return;
    }
    announce('Alterações salvas com sucesso.', 'success');
  });

  init();
})();
