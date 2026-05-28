const { execFile } = require('child_process');
const path = require('path');

const SCRIPT = path.join(__dirname, '..', 'scripts', 'get-apps.ps1');

let cache = null;

function getInstalledApps() {
  if (cache) return Promise.resolve(cache);

  return new Promise((resolve) => {
    execFile(
      'powershell.exe',
      ['-ExecutionPolicy', 'Bypass', '-NonInteractive', '-File', SCRIPT],
      { windowsHide: true, maxBuffer: 4 * 1024 * 1024 },
      (err, stdout) => {
        if (err) { resolve([]); return; }
        try {
          let apps = JSON.parse(stdout.trim());
          if (!Array.isArray(apps)) apps = apps ? [apps] : [];
          cache = apps;
          resolve(cache);
        } catch {
          resolve([]);
        }
      }
    );
  });
}

module.exports = { getInstalledApps };
