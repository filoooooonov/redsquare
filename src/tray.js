const { Tray, Menu, nativeImage, shell, app } = require('electron');
const { getConfigPath } = require('./config');

function createRedIcon() {
  const size = 16;
  // Raw BGRA pixel data for a solid red 16x16 square
  const buffer = Buffer.alloc(size * size * 4);
  for (let i = 0; i < size * size; i++) {
    buffer[i * 4 + 0] = 0;    // B
    buffer[i * 4 + 1] = 0;    // G
    buffer[i * 4 + 2] = 200;  // R
    buffer[i * 4 + 3] = 255;  // A
  }
  return nativeImage.createFromBitmap(buffer, { width: size, height: size });
}

function setupTray(overlayWin) {
  const icon = createRedIcon();
  const tray = new Tray(icon);
  tray.setToolTip('RedSquare — Focus mode active');

  let paused = false;

  function updateMenu() {
    const menu = Menu.buildFromTemplate([
      {
        label: paused ? '▶  Resume' : '⏸  Pause',
        click() {
          paused = !paused;
          if (paused) {
            overlayWin.hide();
            tray.setToolTip('RedSquare — Paused');
          } else {
            tray.setToolTip('RedSquare — Focus mode active');
          }
          updateMenu();
        }
      },
      {
        label: 'Edit config...',
        click() {
          shell.openPath(getConfigPath());
        }
      },
      { type: 'separator' },
      {
        label: 'Quit',
        click() {
          app.quit();
        }
      }
    ]);
    tray.setContextMenu(menu);
  }

  updateMenu();

  return {
    tray,
    isPaused: () => paused
  };
}

module.exports = { setupTray };
