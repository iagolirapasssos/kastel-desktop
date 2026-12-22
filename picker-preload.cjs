// Seletor de tela/janela: só pede a lista e devolve a escolha.
const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('picker', Object.freeze({
  sources: () => ipcRenderer.invoke('kd:sources'),
  choose: (id, audio) => ipcRenderer.send('kd:pick', id ? { id: String(id), audio: !!audio } : null)
}));
