const fs = require('fs');
const path = require('path');

const CONFIG_PATH = path.join(__dirname, '..', 'config.json');

const DEFAULT_CONFIG = {
  distractionApps: ['Telegram', 'OUTLOOK', 'thunderbird', 'slack', 'discord', 'WhatsApp']
};

let distractionSet = new Set();

function loadConfig() {
  try {
    const raw = fs.readFileSync(CONFIG_PATH, 'utf8');
    const config = JSON.parse(raw);
    const apps = Array.isArray(config.distractionApps)
      ? config.distractionApps
      : DEFAULT_CONFIG.distractionApps;
    distractionSet = new Set(apps.map(a => a.toLowerCase()));
  } catch {
    distractionSet = new Set(DEFAULT_CONFIG.distractionApps.map(a => a.toLowerCase()));
    if (!fs.existsSync(CONFIG_PATH)) {
      fs.writeFileSync(CONFIG_PATH, JSON.stringify(DEFAULT_CONFIG, null, 2));
    }
  }
}

function watchConfig() {
  loadConfig();
  try {
    fs.watch(CONFIG_PATH, { persistent: false }, () => {
      // small delay to let the editor finish writing
      setTimeout(loadConfig, 150);
    });
  } catch {
    // if watch fails, config is still loaded from the initial read
  }
}

function isDistraction(processName) {
  return distractionSet.has(processName.toLowerCase());
}

function getConfigPath() {
  return CONFIG_PATH;
}

module.exports = { watchConfig, isDistraction, getConfigPath };
