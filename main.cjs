// Kastel for desktop (Electron).
// Opens the published Kastel (https://kastel.web.app) in its own window, working exactly like the website.
// The app adds what a browser gives for free and a bare app window doesn't: a screen/window picker for
// capture, permissions for Kastel only, reload/zoom/fullscreen shortcuts and a new-version notice.
const { app, BrowserWindow, Menu, shell, session, desktopCapturer, ipcMain, dialog, systemPreferences, net } = require('electron');
const path = require('node:path');

const START = 'https://kastel.web.app/';
const REPO = 'iagolirapasssos/kastel-desktop';
// Kastel's own pages (open inside the app).
const KASTEL_HOSTS = new Set(['kastel.web.app', 'kastel.firebaseapp.com']);
// Google sign-in through Firebase, used by older versions of the site (opens in a small app window, like the browser pop-up).
const AUTH_HOSTS = new Set(['apps-educacionais.firebaseapp.com', 'apps-educacionais.web.app', 'accounts.google.com', 'accounts.youtube.com']);
const isAuthHost = h => AUTH_HOSTS.has(h) || /(^|\.)google\.com(\.[a-z]{2})?$/.test(h) || /(^|\.)gstatic\.com$/.test(h);
const PERMS = new Set(['media', 'display-capture', 'fullscreen', 'clipboard-sanitized-write', 'fileSystem', 'speaker-selection', 'window-management']);
const SMOKE = !!process.env.KASTEL_SMOKE;

const parse = u => { try { return new URL(u); } catch (e) { return null; } };
const isKastel = u => { const x = parse(u); return !!x && x.protocol === 'https:' && KASTEL_HOSTS.has(x.hostname); };
const isAuth = u => { const x = parse(u); return !!x && x.protocol === 'https:' && isAuthHost(x.hostname); };
const openOutside = u => { const x = parse(u); if (x && (x.protocol === 'https:' || x.protocol === 'mailto:')) shell.openExternal(x.href); };

// Google refuses sign-in in "embedded" browsers that announce themselves as Electron. The app presents
// the standard Chrome user agent of the same version, without the Electron name.
function chromeUA() {
  const major = (process.versions.chrome || '140').split('.')[0];
  const plat = process.platform === 'win32' ? 'Windows NT 10.0; Win64; x64'
    : process.platform === 'darwin' ? 'Macintosh; Intel Mac OS X 10_15_7' : 'X11; Linux x86_64';
  return `Mozilla/5.0 (${plat}) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/${major}.0.0.0 Safari/537.36`;
}
app.userAgentFallback = chromeUA();

const L = (() => {
  const lang = process.env.LANG || Intl.DateTimeFormat().resolvedOptions().locale || 'en';
  const pick = (pt, en, es) => (/^pt/i.test(lang) ? pt : /^es/i.test(lang) ? es : en);
  return {
    update: v => pick(`A versão ${v} do Kastel para computador está disponível.`, `Kastel for desktop ${v} is available.`, `La versión ${v} de Kastel para escritorio está disponible.`),
    updateD: pick('Você pode baixar agora pela página de versões no GitHub.', 'You can download it now from the releases page on GitHub.', 'Puedes descargarla ahora desde la página de versiones en GitHub.'),
    download: pick('Baixar', 'Download', 'Descargar'), later: pick('Depois', 'Later', 'Después'),
    about: pick('Sobre o Kastel', 'About Kastel', 'Acerca de Kastel'),
    aboutD: v => pick(`Kastel para computador ${v}\nEstúdio de gravação e transmissão de tela.\n${START}`, `Kastel for desktop ${v}\nScreen recording and streaming studio.\n${START}`, `Kastel para escritorio ${v}\nEstudio de grabación y transmisión de pantalla.\n${START}`),
    home: pick('Página inicial', 'Home', 'Inicio'), studio: pick('Estúdio', 'Studio', 'Estudio'),
    reload: pick('Recarregar', 'Reload', 'Recargar'), web: pick('Kastel na web', 'Kastel on the web', 'Kastel en la web'),
    releases: pick('Versões para baixar', 'Downloads', 'Descargas'), check: pick('Procurar versão nova', 'Check for updates', 'Buscar actualizaciones'),
    upToDate: pick('Você já tem a versão mais nova.', 'You have the latest version.', 'Ya tienes la versión más reciente.'),
    noCheck: pick('Não foi possível verificar agora. Tente mais tarde.', "Couldn't check right now. Try again later.", 'No se pudo verificar ahora. Inténtalo más tarde.'),
    help: pick('Ajuda', 'Help', 'Ayuda')
  };
})();

let main = null;

function createWindow() {
  main = new BrowserWindow({
    width: 1440, height: 900, minWidth: 900, minHeight: 600,
    backgroundColor: '#0e1012', title: 'Kastel', show: false,
    icon: path.join(__dirname, 'build', 'icon.png'),
    autoHideMenuBar: true,
    webPreferences: { preload: path.join(__dirname, 'preload.cjs'), contextIsolation: true, nodeIntegration: false, sandbox: true, spellcheck: true, backgroundThrottling: false }
  });
  main.once('ready-to-show', () => main.show());
  main.loadURL(START);
  // No internet: local page with "Try again".
  main.webContents.on('did-fail-load', (e, code, desc, url, isMain) => {
    if (!isMain || code === -3) return; // -3: navigation cancelled (normal during redirects)
    main.loadFile(path.join(__dirname, 'offline.html'), { query: { u: isKastel(url) ? url : START } });
  });
  main.on('closed', () => { main = null; });
  if (SMOKE) smoke();
}

/* ---------- navigation safety: only Kastel and Google sign-in open inside the app ---------- */
app.on('web-contents-created', (e, wc) => {
  wc.on('will-navigate', (ev, url) => {
    if (isKastel(url) || isAuth(url) || url.startsWith('file://')) return;
    ev.preventDefault(); openOutside(url);
  });
  wc.on('will-redirect', (ev, url) => {
    if (isKastel(url) || isAuth(url)) return;
    ev.preventDefault(); openOutside(url);
  });
  wc.on('will-attach-webview', ev => ev.preventDefault());
  wc.setWindowOpenHandler(({ url, frameName }) => {
    // Teleprompter window (Kastel opens it blank and draws into it).
    if ((url === 'about:blank' || url === '') && isKastel(wc.getURL())) {
      return { action: 'allow', overrideBrowserWindowOptions: { width: 900, height: 520, title: 'Kastel Teleprompter', backgroundColor: '#0b0c0e', autoHideMenuBar: true, icon: path.join(__dirname, 'build', 'icon.png'), webPreferences: { sandbox: true, contextIsolation: true } } };
    }
    // Google sign-in (Firebase pop-up).
    if (isAuth(url)) {
      return { action: 'allow', overrideBrowserWindowOptions: { width: 520, height: 680, autoHideMenuBar: true, backgroundColor: '#ffffff', webPreferences: { sandbox: true, contextIsolation: true } } };
    }
    // Policies, terms and any other link: in the default browser.
    openOutside(url);
    return { action: 'deny' };
  });
});

/* ---------- permissions: camera, microphone and screen capture for Kastel only ---------- */
function setupPermissions() {
  const ses = session.defaultSession;
  ses.setPermissionRequestHandler(async (wc, permission, callback, details) => {
    const url = (details && (details.requestingUrl || details.securityOrigin)) || wc.getURL();
    if (!isKastel(url) || !PERMS.has(permission)) return callback(false);
    if (permission === 'media' && process.platform === 'darwin') {
      const types = (details && details.mediaTypes) || [];
      try {
        if (types.includes('video')) await systemPreferences.askForMediaAccess('camera');
        if (types.includes('audio')) await systemPreferences.askForMediaAccess('microphone');
      } catch (e) {}
    }
    callback(true);
  });
  ses.setPermissionCheckHandler((wc, permission, origin) => isKastel(origin) && PERMS.has(permission));
  // Screen, window or tab picker for Kastel's getDisplayMedia. On macOS 15+ the system picker is used.
  ses.setDisplayMediaRequestHandler((request, callback) => {
    if (!isKastel(request.securityOrigin || (request.frame && request.frame.url) || '')) return callback({});
    openPicker(request, callback);
  }, { useSystemPicker: true });
}

let picker = null;
async function openPicker(request, callback) {
  let done = false;
  const finish = streams => { if (done) return; done = true; try { callback(streams); } catch (e) {} };
  if (picker) { picker.focus(); return finish({}); }
  let sources = [];
  try {
    sources = await desktopCapturer.getSources({ types: ['screen', 'window'], thumbnailSize: { width: 320, height: 180 }, fetchWindowIcons: false });
  } catch (e) { sources = []; }
  const own = new Set(BrowserWindow.getAllWindows().map(w => w.getMediaSourceId && w.getMediaSourceId()));
  sources = sources.filter(s => !own.has(s.id));
  const list = sources.map(s => ({ id: s.id, name: s.name, screen: s.id.startsWith('screen:'), thumb: s.thumbnail && !s.thumbnail.isEmpty() ? s.thumbnail.toDataURL() : '' }));
  const parent = main;
  picker = new BrowserWindow({
    parent, modal: process.platform !== 'linux', width: 760, height: 560, minWidth: 480, minHeight: 360,
    title: 'Kastel', backgroundColor: '#16191c', autoHideMenuBar: true, show: false,
    icon: path.join(__dirname, 'build', 'icon.png'),
    webPreferences: { preload: path.join(__dirname, 'picker-preload.cjs'), contextIsolation: true, nodeIntegration: false, sandbox: true }
  });
  const onPick = (ev, choice) => {
    if (!picker || ev.sender !== picker.webContents) return;
    const src = choice && sources.find(s => s.id === choice.id);
    if (src) {
      const streams = { video: src };
      // Computer audio: Windows delivers the system audio together with the entire screen.
      if (request.audioRequested && choice.audio && process.platform === 'win32' && src.id.startsWith('screen:')) streams.audio = 'loopback';
      finish(streams);
    } else finish({});
    const p = picker; picker = null; p && p.close();
  };
  const onList = ev => (picker && ev.sender === picker.webContents ? { list, audio: !!request.audioRequested && process.platform === 'win32', platform: process.platform } : null);
  ipcMain.on('kd:pick', onPick);
  ipcMain.handle('kd:sources', onList);
  picker.on('closed', () => { ipcMain.removeListener('kd:pick', onPick); ipcMain.removeHandler('kd:sources'); picker = null; finish({}); });
  picker.once('ready-to-show', () => picker && picker.show());
  picker.loadFile(path.join(__dirname, 'picker.html'));
  return picker;
}

/* ---------- information for the site (Kastel hides "Get the app" when it runs here) ---------- */
ipcMain.on('kd:info', ev => { ev.returnValue = { version: app.getVersion(), platform: process.platform }; });

/* ---------- menu and shortcuts ---------- */
function setupMenu() {
  const go = p => main && main.loadURL(new URL(p, START).href);
  const help = { label: L.help, submenu: [
    { label: L.web, click: () => shell.openExternal(START) },
    { label: L.releases, click: () => shell.openExternal(`https://github.com/${REPO}/releases/latest`) },
    { label: L.check, click: () => checkUpdate(true) },
    { type: 'separator' },
    { label: L.about, click: () => dialog.showMessageBox(main, { type: 'info', title: L.about, message: 'Kastel', detail: L.aboutD(app.getVersion()), icon: path.join(__dirname, 'build', 'icon.png') }) }
  ] };
  if (process.platform === 'darwin') {
    // On the Mac the menu sits at the top of the screen and doesn't get in the way of Kastel's Alt (Option) shortcuts.
    Menu.setApplicationMenu(Menu.buildFromTemplate([
      { role: 'appMenu' }, { role: 'editMenu' },
      { label: 'Kastel', submenu: [{ label: L.home, click: () => go('/home') }, { label: L.studio, click: () => go('/studio') }, { type: 'separator' }, { role: 'reload', label: L.reload }, { role: 'resetZoom' }, { role: 'zoomIn' }, { role: 'zoomOut' }, { type: 'separator' }, { role: 'togglefullscreen' }] },
      { role: 'windowMenu' }, help
    ]));
  } else {
    // Windows and Linux: no menu bar, because Kastel uses Alt+letter (Alt+R records) and Alt would open the menu.
    Menu.setApplicationMenu(null);
  }
}
// Shortcuts a browser would have: F5/Ctrl+R reload, F11 fullscreen, Ctrl + = − 0 zoom, F1 app help.
function shortcuts(wc) {
  wc.on('before-input-event', (ev, i) => {
    if (i.type !== 'keyDown' || process.platform === 'darwin') return;
    const ctrl = i.control || i.meta, k = i.key;
    if (k === 'F5' || (ctrl && !i.shift && !i.alt && (k === 'r' || k === 'R'))) { ev.preventDefault(); wc.reload(); }
    else if (k === 'F11') { ev.preventDefault(); const w = BrowserWindow.fromWebContents(wc); w && w.setFullScreen(!w.isFullScreen()); }
    else if (ctrl && (k === '=' || k === '+')) { ev.preventDefault(); wc.setZoomLevel(Math.min(5, wc.getZoomLevel() + 0.5)); }
    else if (ctrl && k === '-') { ev.preventDefault(); wc.setZoomLevel(Math.max(-3, wc.getZoomLevel() - 0.5)); }
    else if (ctrl && k === '0') { ev.preventDefault(); wc.setZoomLevel(0); }
    else if (k === 'F1') { ev.preventDefault(); helpMenu(wc); }
  });
}
function helpMenu(wc) {
  const w = BrowserWindow.fromWebContents(wc) || main;
  Menu.buildFromTemplate([
    { label: L.home, click: () => main && main.loadURL(new URL('/home', START).href) },
    { label: L.studio, click: () => main && main.loadURL(new URL('/studio', START).href) },
    { type: 'separator' },
    { label: L.web, click: () => shell.openExternal(START) },
    { label: L.releases, click: () => shell.openExternal(`https://github.com/${REPO}/releases/latest`) },
    { label: L.check, click: () => checkUpdate(true) },
    { label: L.about, click: () => dialog.showMessageBox(w, { type: 'info', title: L.about, message: 'Kastel', detail: L.aboutD(app.getVersion()) }) }
  ]).popup({ window: w });
}
app.on('web-contents-created', (e, wc) => shortcuts(wc));

/* ---------- new version ---------- */
const newer = (a, b) => { const x = a.split('.').map(Number), y = b.split('.').map(Number); for (let i = 0; i < 3; i++) { if ((x[i] || 0) !== (y[i] || 0)) return (x[i] || 0) > (y[i] || 0); } return false; };
async function checkUpdate(manual) {
  try {
    const r = await net.fetch(`https://api.github.com/repos/${REPO}/releases/latest`, { headers: { Accept: 'application/vnd.github+json' } });
    if (!r.ok) throw new Error(String(r.status));
    const j = await r.json();
    const v = String(j.tag_name || '').replace(/^v/, '');
    if (/^\d+\.\d+\.\d+$/.test(v) && newer(v, app.getVersion())) {
      const { response } = await dialog.showMessageBox(main, { type: 'info', buttons: [L.download, L.later], defaultId: 0, cancelId: 1, message: L.update(v), detail: L.updateD });
      if (response === 0) shell.openExternal(`https://github.com/${REPO}/releases/latest`);
    } else if (manual) dialog.showMessageBox(main, { type: 'info', message: L.upToDate });
  } catch (e) {
    if (manual) dialog.showMessageBox(main, { type: 'warning', message: L.noCheck });
  }
}

/* ---------- automatic test (CI): KASTEL_SMOKE=1 ---------- */
function smoke() {
  const fail = m => { console.error('smoke FAIL:', m); app.exit(1); };
  const timer = setTimeout(() => fail('timeout'), 60000);
  main.webContents.once('did-finish-load', async () => {
    try {
      await new Promise(r => setTimeout(r, 2500));
      const info = await main.webContents.executeJavaScript('({ host: location.hostname, desk: !!(window.kastelDesktop && window.kastelDesktop.version), ua: navigator.userAgent, title: document.title })');
      console.log('smoke page:', JSON.stringify(info));
      if (!KASTEL_HOSTS.has(info.host)) return fail('not on Kastel: ' + info.host);
      if (!info.desk) return fail('kastelDesktop bridge missing');
      if (/Electron/i.test(info.ua)) return fail('user agent still says Electron');
      // Google sign-in (only on versions of the site that still have it): the Firebase pop-up must reach Google's
      // email page, without the "this browser or app may not be secure" refusal.
      const hasSignIn = await main.webContents.executeJavaScript('!!document.getElementById("gIn")');
      console.log('smoke sign-in button:', hasSignIn);
      if (hasSignIn) {
      const popup = new Promise(res => app.once('browser-window-created', (ev, w) => res(w)));
      await main.webContents.executeJavaScript('document.getElementById("gIn") && document.getElementById("gIn").click()', true);
      const pw = await Promise.race([popup, new Promise(r => setTimeout(() => r(null), 15000))]);
      if (!pw) return fail('login pop-up did not open');
      let g = null;
      for (let i = 0; i < 40 && !g; i++) {
        await new Promise(r => setTimeout(r, 750));
        if (pw.isDestroyed()) break;
        const u = pw.webContents.getURL();
        if (i % 4 === 0) console.log('smoke popup at:', u.split('?')[0], pw.webContents.isLoading() ? '(loading)' : '');
        if (/^https:\/\/accounts\.google\.com\//.test(u) && !pw.webContents.isLoading()) {
          g = await pw.webContents.executeJavaScript('({ url: location.href.split("?")[0], email: !!document.querySelector("#identifierId, input[name=identifier], input[type=email], input[autocomplete=username]"), text: document.body.innerText.slice(0, 300) })').catch(() => null);
          if (g && !g.email && !/rejected|disallowed/.test(g.url)) { if (i % 4 === 0) console.log('smoke google page:', JSON.stringify({ url: g.url, text: g.text.slice(0, 120) })); g = null; } // still loading
        }
      }
      console.log('smoke google:', JSON.stringify(g && { url: g.url, email: g.email, text: g.text.slice(0, 80) }));
      if (!g) return fail('Google sign-in page did not load');
      if (/rejected|disallowed/.test(g.url) || /not be secure|não seja seguro|no sea seguro|disallowed_useragent/i.test(g.text)) return fail('Google refused sign-in in the app');
      if (!g.email) return fail('Google e-mail field missing');
      if (!pw.isDestroyed()) pw.close();
      }
      // Screen picker with fake sources: opens, lists them and returns the chosen one.
      const fake = { securityOrigin: START, audioRequested: true, frame: null };
      const got = await new Promise(res => {
        const orig = desktopCapturer.getSources;
        desktopCapturer.getSources = async () => [
          { id: 'screen:1:0', name: 'Screen 1', thumbnail: null },
          { id: 'window:42:0', name: 'Janela <b>teste</b>', thumbnail: null }
        ];
        openPicker(fake, s => { desktopCapturer.getSources = orig; res(s); }).then(async w => {
          await new Promise(r => w.webContents.once('did-finish-load', r));
          await new Promise(r => setTimeout(r, 500));
          const screens = await w.webContents.executeJavaScript('document.querySelectorAll("[data-id]").length');
          const audioShown = await w.webContents.executeJavaScript('!document.getElementById("aw").hidden');
          await w.webContents.executeJavaScript('document.getElementById("tW").click()');
          const wins = await w.webContents.executeJavaScript('document.querySelectorAll("[data-id]").length');
          const name = await w.webContents.executeJavaScript('document.querySelector(".it span").textContent');
          const tags = await w.webContents.executeJavaScript('document.querySelectorAll(".it b").length');
          console.log('smoke picker:', JSON.stringify({ screens, wins, name, tags, audioShown }));
          if (screens !== 1 || wins !== 1 || tags !== 0 || name !== 'Janela <b>teste</b>') return fail('picker list wrong');
          await w.webContents.executeJavaScript('document.querySelector(".it").click(); document.getElementById("ok").click()');
        });
      });
      console.log('smoke picker result:', got && got.video && got.video.id);
      if (!got || !got.video || got.video.id !== 'window:42:0') return fail('picker did not return the choice');
      clearTimeout(timer);
      console.log('smoke OK');
      app.exit(0);
    } catch (e) { fail(e && e.stack || e); }
  });
}

/* ---------- start ---------- */
if (!app.requestSingleInstanceLock()) app.quit();
else {
  app.on('second-instance', () => { if (main) { if (main.isMinimized()) main.restore(); main.focus(); } });
  if (SMOKE) app.commandLine.appendSwitch('enable-unsafe-swiftshader');
  app.whenReady().then(() => {
    setupPermissions();
    setupMenu();
    createWindow();
    if (!SMOKE) setTimeout(() => checkUpdate(false), 8000);
    app.on('activate', () => { if (!BrowserWindow.getAllWindows().length) createWindow(); });
  });
  app.on('window-all-closed', () => { if (process.platform !== 'darwin') app.quit(); });
}
