// Minimal bridge for the site: Kastel only learns that it runs in the desktop app (and which version),
// to hide "Get the app". No system function is exposed to the page.
const { contextBridge, ipcRenderer } = require('electron');
let info = { version: '', platform: '' };
try { info = ipcRenderer.sendSync('kd:info') || info; } catch (e) {}
contextBridge.exposeInMainWorld('kastelDesktop', Object.freeze({ version: String(info.version), platform: String(info.platform) }));
