// Ponte mínima para o site: o Kastel só fica sabendo que está no app de computador (e qual versão),
// para esconder o "Baixar app". Nenhuma função do sistema é exposta à página.
const { contextBridge, ipcRenderer } = require('electron');
let info = { version: '', platform: '' };
try { info = ipcRenderer.sendSync('kd:info') || info; } catch (e) {}
contextBridge.exposeInMainWorld('kastelDesktop', Object.freeze({ version: String(info.version), platform: String(info.platform) }));
