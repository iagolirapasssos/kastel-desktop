// Screen/window picker: only asks for the list and returns the choice.
const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('picker', Object.freeze({
  sources: () => ipcRenderer.invoke('kd:sources'),
  choose: (id, audio) => ipcRenderer.send('kd:pick', id ? { id: String(id), audio: !!audio } : null)
}));
