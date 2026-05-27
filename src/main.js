const { app, BrowserWindow, screen } = require('electron');
const path = require('path');
const { watchConfig, isDistraction } = require('./config');
const monitor = require('./monitor');
const { setupTray } = require('./tray');

// Prevent multiple instances
if (!app.requestSingleInstanceLock()) {
  app.quit();
  process.exit(0);
}

app.setAppUserModelId('com.redsquare.app');

let overlayWin = null;
let trayHandle = null;

function createOverlay() {
  const { bounds } = screen.getPrimaryDisplay();

  overlayWin = new BrowserWindow({
    x: bounds.x,
    y: bounds.y,
    width: bounds.width,
    height: bounds.height,
    transparent: true,
    frame: false,
    alwaysOnTop: true,
    skipTaskbar: true,
    focusable: false,
    resizable: false,
    movable: false,
    minimizable: false,
    maximizable: false,
    closable: false,
    hasShadow: false,
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
    }
  });

  overlayWin.setAlwaysOnTop(true, 'screen-saver');
  overlayWin.setIgnoreMouseEvents(true);
  overlayWin.loadFile(path.join(__dirname, 'overlay', 'overlay.html'));
  overlayWin.hide();

  // Recreate if somehow destroyed
  overlayWin.on('closed', () => {
    overlayWin = null;
    if (!app.isQuiting) createOverlay();
  });
}

app.whenReady().then(() => {
  createOverlay();
  watchConfig();

  trayHandle = setupTray(overlayWin);

  monitor.start();
  monitor.on('foreground', (processName) => {
    if (!overlayWin || trayHandle.isPaused()) return;

    if (isDistraction(processName)) {
      overlayWin.showInactive();
    } else {
      overlayWin.hide();
    }
  });
});

// Keep running in tray when all windows are closed/hidden
app.on('window-all-closed', () => {});

app.on('before-quit', () => {
  app.isQuiting = true;
  monitor.stop();
});
