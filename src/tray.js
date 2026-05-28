const { Tray, Menu, nativeImage, shell, app } = require('electron');
const { getConfigPath } = require('./config');
const state = require('./state');

function createRedIcon() {
  const size = 16;
  const buffer = Buffer.alloc(size * size * 4);
  for (let i = 0; i < size * size; i++) {
    buffer[i * 4 + 0] = 0;
    buffer[i * 4 + 1] = 0;
    buffer[i * 4 + 2] = 200;
    buffer[i * 4 + 3] = 255;
  }
  return nativeImage.createFromBitmap(buffer, { width: size, height: size });
}

function setupTray(overlayWin, onShowControl, onPausedChange) {
  const tray = new Tray(createRedIcon());

  function updateMenu() {
    const paused = state.getPaused();
    const menu = Menu.buildFromTemplate([
      {
        label: paused ? '▶  Resume' : '⏸  Pause',
        click() {
          onPausedChange(!state.getPaused());
          updateMenu();
        }
      },
      {
        label: 'Open panel',
        click() { onShowControl(); }
      },
      {
        label: 'Edit config...',
        click() { shell.openPath(getConfigPath()); }
      },
      { type: 'separator' },
      { label: 'Quit', click() { app.quit(); } }
    ]);
    tray.setContextMenu(menu);
    tray.setToolTip(paused ? 'RedSquare — Paused' : 'RedSquare — Focus mode active');
  }

  tray.on('click', () => onShowControl());

  updateMenu();

  return { tray, refreshMenu: updateMenu };
}

module.exports = { setupTray };
