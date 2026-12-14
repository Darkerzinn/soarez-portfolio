(() => {
  'use strict';
  const defaults = {
    name: 'Carlos Eduardo',
    hero_title: 'Ideias digitais,\nfeitas para acontecer.',
    hero_subtitle: 'Sou Carlos Eduardo. Transformo boas ideias em experiências digitais com personalidade, automação e cuidado em cada detalhe.',
    about: 'Acredito que tecnologia e criatividade funcionam melhor juntas. Gosto de criar soluções digitais que simplificam tarefas, fortalecem comunidades e dão vida a novas ideias — sempre com atenção às pessoas por trás de cada projeto.',
    photo_url: '',
    instagram_url: 'https://www.instagram.com/soarez.dev/',
    whatsapp: '5583982290467',
    youtube_url: 'https://www.youtube.com/channel/UCfaI8TS0l1fJlHCnfNVcSCQ'
  };
  const safeHttpUrl = value => {
    if (typeof value !== 'string' || !value.trim()) return '';
    try {
      const url = new URL(value.trim());
      return ['http:', 'https:'].includes(url.protocol) ? url.href : '';
    } catch (_) { return ''; }
  };
  const safeDigits = value => typeof value === 'string' && /^\d+$/.test(value) ? value : '';
  const safeConfig = () => {
    const c = window.SITE_CONFIG || {};
    return { url: safeHttpUrl(c.supabaseUrl), key: typeof c.supabaseAnonKey === 'string' ? c.supabaseAnonKey.trim() : '' };
  };
  const normalizedData = raw => {
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {};
    const out = {};
    for (const key of ['name', 'hero_title', 'hero_subtitle', 'about']) {
      if (typeof raw[key] === 'string') out[key] = raw[key].slice(0, 5000);
    }
    if (typeof raw.photo_url === 'string') out.photo_url = safeHttpUrl(raw.photo_url);
    if (typeof raw.instagram_url === 'string') out.instagram_url = safeHttpUrl(raw.instagram_url);
    if (typeof raw.youtube_url === 'string') out.youtube_url = safeHttpUrl(raw.youtube_url);
    if (typeof raw.whatsapp === 'string') out.whatsapp = safeDigits(raw.whatsapp);
    return out;
  };
  const setText = (id, value) => {
    const element = document.getElementById(id);
    if (element) element.textContent = value;
  };
  function render(data) {
    const content = { ...defaults, ...normalizedData(data) };
    document.title = `Soarez.dev — ${content.name}`;
    setText('hero-title', content.hero_title);
    setText('hero-subtitle', content.hero_subtitle);
    setText('about-text', content.about);
    setText('about-name', content.name);
    const title = document.getElementById('hero-title');
    if (title) {
      const parts = content.hero_title.split('\n');
      title.replaceChildren();
      title.append(document.createTextNode(parts.shift() || ''));
      if (parts.length) {
        title.append(document.createElement('br'));
        const accent = document.createElement('span');
        accent.textContent = parts.join(' ');
        title.append(accent);
      }
    }
    const instagram = safeHttpUrl(content.instagram_url);
    const youtube = safeHttpUrl(content.youtube_url);
    const phone = safeDigits(content.whatsapp);
    const igLink = document.getElementById('instagram-link');
    const ytLink = document.getElementById('youtube-link');
    const waLink = document.getElementById('whatsapp-link');
    if (igLink) { igLink.href = instagram || defaults.instagram_url; }
    if (ytLink) { ytLink.href = youtube || defaults.youtube_url; }
    if (waLink) { waLink.href = `https://wa.me/${phone || defaults.whatsapp}`; }
    const photo = document.getElementById('profile-photo');
    const mark = document.getElementById('signature-mark');
    const photoUrl = safeHttpUrl(content.photo_url);
    if (photo && mark) {
      photo.hidden = true;
      mark.hidden = false;
      if (photoUrl && new URL(photoUrl).protocol === 'https:') {
        photo.onload = () => { photo.hidden = false; mark.hidden = true; };
        photo.onerror = () => { photo.hidden = true; mark.hidden = false; };
        photo.alt = `Foto de ${content.name}`;
        photo.src = photoUrl;
      } else {
        photo.removeAttribute('src');
      }
    }
    setText('year', String(new Date().getFullYear()));
  }
  async function load() {
    const config = safeConfig();
    if (!config.url || !config.key) { render(defaults); return; }
    try {
      const endpoint = `${config.url.replace(/\/$/, '')}/rest/v1/site_content?id=eq.1&select=data`;
      const response = await fetch(endpoint, { method: 'GET', headers: { apikey: config.key, Authorization: `Bearer ${config.key}`, Accept: 'application/json' } });
      if (!response.ok) throw new Error('Conteúdo remoto indisponível');
      const result = await response.json();
      render(Array.isArray(result) && result.length ? result[0].data : defaults);
    } catch (_) { render(defaults); }
  }
  document.addEventListener('DOMContentLoaded', () => {
    load();
    const toggle = document.querySelector('.menu-toggle');
    const nav = document.querySelector('.main-nav');
    if (toggle && nav) {
      toggle.addEventListener('click', () => {
        const open = nav.classList.toggle('open');
        toggle.setAttribute('aria-expanded', String(open));
        toggle.setAttribute('aria-label', open ? 'Fechar menu' : 'Abrir menu');
      });
      nav.addEventListener('click', event => {
        if (event.target.closest('a')) {
          nav.classList.remove('open');
          toggle.setAttribute('aria-expanded', 'false');
          toggle.setAttribute('aria-label', 'Abrir menu');
        }
      });
    }
  });
})();
