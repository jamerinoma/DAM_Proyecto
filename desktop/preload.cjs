const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('taskflowDesktop', {
  request: options => ipcRenderer.invoke('taskflow:request', options)
});
