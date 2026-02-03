// preload.cjs
const { contextBridge, ipcRenderer } = require('electron');

// Exponha apenas a função de foco de forma segura
contextBridge.exposeInMainWorld('electronAPI', {
  focusWindow: () => ipcRenderer.send('app:focus-window')
});

// Adicione aqui outras APIs que você precisar, como salvar arquivos, etc.
// Exemplo:
// contextBridge.exposeInMainWorld('fsAPI', {
//   saveFile: (data) => ipcRenderer.invoke('fs:save-file', data)
// });