const { ipcRenderer } = require('electron');

window.addEventListener('DOMContentLoaded', () => {
  const el = document.getElementById('border');

  ipcRenderer.on('show-border', () => {
    el.classList.remove('active');
    void el.offsetHeight; // force reflow so the animation restarts from opacity 0
    el.classList.add('active');
  });

  ipcRenderer.on('hide-border', () => {
    el.classList.remove('active');
  });
});
