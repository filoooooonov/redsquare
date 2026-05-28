const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('api', {
  getState:          ()       => ipcRenderer.invoke('get-state'),
  setPaused:         (v)      => ipcRenderer.invoke('set-paused', v),
  setApps:           (apps)   => ipcRenderer.invoke('set-apps', apps),
  getInstalledApps:  ()       => ipcRenderer.invoke('get-installed-apps'),
  onStateChanged:    (cb)     => ipcRenderer.on('state-changed', (_, data) => cb(data)),
});
