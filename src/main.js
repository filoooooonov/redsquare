const { app, BrowserWindow, screen, ipcMain } = require('electron');
const path = require('path');
const { watchConfig, isDistraction, getApps, saveApps } = require('./config');
const monitor = require('./monitor');
const { setupTray } = require('./tray');
const state = require('./state');
const { getInstalledApps } = require('./apps');

if (!app.requestSingleInstanceLock()) {
  app.quit();
  process.exit(0);
}

app.on('second-instance', () => {
  if (controlWin) {
    if (controlWin.isMinimized()) controlWin.restore();
    controlWin.show();
    controlWin.focus();
  }
});

app.setAppUserModelId('com.redsquare.app');

let overlayWin = null;
let controlWin = null;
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
      preload: path.join(__dirname, 'overlay', 'preload.js'),
      nodeIntegration: false,
      contextIsolation: true,
    }
  });

  overlayWin.setAlwaysOnTop(true, 'screen-saver');
  overlayWin.setIgnoreMouseEvents(true);
  overlayWin.loadFile(path.join(__dirname, 'overlay', 'overlay.html'));

  // Show once after load — stays on screen permanently (border is invisible by default)
  overlayWin.webContents.once('did-finish-load', () => overlayWin.showInactive());

  overlayWin.on('closed', () => {
    overlayWin = null;
    if (!app.isQuiting) createOverlay();
  });
}

function createControlWindow() {
  controlWin = new BrowserWindow({
    width: 300,
    height: 380,
    resizable: false,
    title: 'RedSquare',
    webPreferences: {
      preload: path.join(__dirname, 'control', 'preload.js'),
      nodeIntegration: false,
      contextIsolation: true,
    }
  });

  controlWin.loadFile(path.join(__dirname, 'control', 'control.html'));
  controlWin.removeMenu();

  // Push fresh state whenever the panel is focused (e.g. after tray toggle)
  controlWin.on('focus', pushState);

  controlWin.on('close', (e) => {
    if (!app.isQuiting) {
      e.preventDefault();
      controlWin.hide();
    }
  });
}

function pushState() {
  if (controlWin && !controlWin.isDestroyed()) {
    controlWin.webContents.send('state-changed', {
      paused: state.getPaused(),
      apps: getApps(),
    });
  }
}

function applyPaused(v) {
  state.setPaused(v);
  if (v && overlayWin) overlayWin.webContents.send('hide-border');
  trayHandle?.refreshMenu();
  pushState();
}

ipcMain.handle('get-state', () => ({
  paused: state.getPaused(),
  apps: getApps(),
}));

ipcMain.handle('set-paused', (_, v) => {
  applyPaused(v);
});

ipcMain.handle('get-installed-apps', () => getInstalledApps());

ipcMain.handle('set-apps', (_, newApps) => {
  saveApps(newApps);
  pushState();
});

app.whenReady().then(() => {
  createOverlay();
  createControlWindow();
  watchConfig();

  trayHandle = setupTray(
    overlayWin,
    () => { controlWin.show(); controlWin.focus(); },
    applyPaused
  );

  monitor.start();
  monitor.on('foreground', (processName) => {
    if (!overlayWin || state.getPaused()) return;
    if (isDistraction(processName)) {
      overlayWin.webContents.send('show-border');
    } else {
      overlayWin.webContents.send('hide-border');
    }
  });
});

app.on('window-all-closed', () => {});

app.on('before-quit', () => {
  app.isQuiting = true;
  monitor.stop();
});
