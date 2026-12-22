// Seletor de tela ou janela do Kastel para computador. Nomes de janelas vêm de outros apps: só textContent.
(() => {
  const lang = (navigator.language || 'en').toLowerCase();
  const T = /^pt/.test(lang) ? { t: 'O que você quer capturar?', h: 'Escolha uma tela inteira ou uma janela. O Kastel só vê o que você escolher.', s: 'Tela inteira', w: 'Janela', a: 'Compartilhar o som do computador', ok: 'Compartilhar', c: 'Cancelar', none: 'Nada encontrado. No macOS, libere o Kastel em Ajustes do Sistema > Privacidade e Segurança > Gravação de Tela e abra o app de novo.', screen: n => 'Tela ' + n }
    : /^es/.test(lang) ? { t: '¿Qué quieres capturar?', h: 'Elige una pantalla completa o una ventana. Kastel solo ve lo que elijas.', s: 'Pantalla completa', w: 'Ventana', a: 'Compartir el sonido del equipo', ok: 'Compartir', c: 'Cancelar', none: 'No se encontró nada. En macOS, permite Kastel en Ajustes del Sistema > Privacidad y seguridad > Grabación de pantalla y vuelve a abrir la app.', screen: n => 'Pantalla ' + n }
    : { t: 'What do you want to capture?', h: 'Choose an entire screen or a window. Kastel only sees what you choose.', s: 'Entire screen', w: 'Window', a: 'Share computer audio', ok: 'Share', c: 'Cancel', none: 'Nothing found. On macOS, allow Kastel in System Settings > Privacy & Security > Screen Recording and reopen the app.', screen: n => 'Screen ' + n };
  document.documentElement.lang = /^pt/.test(lang) ? 'pt-BR' : /^es/.test(lang) ? 'es' : 'en';
  const $ = id => document.getElementById(id);
  $('t').textContent = T.t; $('h').textContent = T.h; $('tS').textContent = T.s; $('tW').textContent = T.w;
  $('aL').textContent = T.a; $('ok').textContent = T.ok; $('cancel').textContent = T.c;
  let all = [], kind = 'screen', sel = null, audioOk = false;
  function render() {
    const list = $('list'); list.textContent = '';
    const items = all.filter(s => (kind === 'screen') === s.screen);
    if (!items.length) { const p = document.createElement('div'); p.className = 'empty'; p.textContent = T.none; list.append(p); }
    items.forEach((s, i) => {
      const b = document.createElement('button'); b.type = 'button'; b.className = 'it'; b.dataset.id = s.id; b.setAttribute('aria-pressed', String(sel === s.id));
      const th = document.createElement('div'); th.className = 'th';
      if (/^data:image\/(png|jpeg);base64,/.test(s.thumb)) { const im = document.createElement('img'); im.alt = ''; im.src = s.thumb; th.append(im); }
      const nm = document.createElement('span'); nm.textContent = s.screen && /^(Entire screen|Screen \d+)?$/i.test(s.name) ? T.screen(i + 1) : s.name; nm.title = nm.textContent;
      b.append(th, nm);
      b.onclick = () => { sel = s.id; render(); };
      b.ondblclick = () => { sel = s.id; go(); };
      list.append(b);
    });
    $('ok').disabled = !sel;
    $('aw').hidden = !(audioOk && kind === 'screen');
  }
  function go() { if (sel) window.picker.choose(sel, audioOk && kind === 'screen' && $('audio').checked); }
  document.querySelectorAll('[data-k]').forEach(b => b.onclick = () => { kind = b.dataset.k; sel = null; document.querySelectorAll('[data-k]').forEach(x => x.setAttribute('aria-selected', String(x === b))); render(); });
  $('ok').onclick = go;
  $('cancel').onclick = () => window.picker.choose(null);
  document.addEventListener('keydown', e => { if (e.key === 'Escape') window.picker.choose(null); if (e.key === 'Enter' && sel) go(); });
  window.picker.sources().then(r => {
    if (!r) return;
    all = Array.isArray(r.list) ? r.list : []; audioOk = !!r.audio;
    if (!all.some(s => s.screen) && all.length) { kind = 'window'; document.querySelectorAll('[data-k]').forEach(x => x.setAttribute('aria-selected', String(x.dataset.k === 'window'))); }
    const screens = all.filter(s => s.screen); if (screens.length === 1 && kind === 'screen') sel = screens[0].id;
    render();
  });
})();
