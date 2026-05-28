const fs = require('fs');
const path = require('path');

const CONFIG_PATH = path.join(__dirname, '..', 'config.json');
const DEFAULT_APPS = ['Telegram', 'OUTLOOK', 'thunderbird', 'slack', 'discord', 'WhatsApp'];

let apps = [];
let distractionSet = new Set();

function loadConfig() {
  try {
    const raw = fs.readFileSync(CONFIG_PATH, 'utf8');
    const config = JSON.parse(raw);
    apps = Array.isArray(config.distractionApps) ? config.distractionApps : [...DEFAULT_APPS];
    distractionSet = new Set(apps.map(a => a.toLowerCase()));
  } catch {
    apps = [...DEFAULT_APPS];
    distractionSet = new Set(apps.map(a => a.toLowerCase()));
    if (!fs.existsSync(CONFIG_PATH)) {
      fs.writeFileSync(CONFIG_PATH, JSON.stringify({ distractionApps: apps }, null, 2));
    }
  }
}

function watchConfig() {
  loadConfig();
  try {
    fs.watch(CONFIG_PATH, { persistent: false }, () => {
      setTimeout(loadConfig, 150);
    });
  } catch {}
}

function isDistraction(processName) {
  return distractionSet.has(processName.toLowerCase());
}

function getApps() {
  return [...apps];
}

function saveApps(newApps) {
  apps = newApps;
  distractionSet = new Set(apps.map(a => a.toLowerCase()));
  fs.writeFileSync(CONFIG_PATH, JSON.stringify({ distractionApps: apps }, null, 2));
}

function getConfigPath() {
  return CONFIG_PATH;
}

module.exports = { watchConfig, isDistraction, getApps, saveApps, getConfigPath };
