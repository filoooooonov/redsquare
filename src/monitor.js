const { spawn } = require('child_process');
const path = require('path');
const { EventEmitter } = require('events');
const { app } = require('electron');

class WindowMonitor extends EventEmitter {
  constructor() {
    super();
    this.proc = null;
    this.running = false;
  }

  start() {
    this.running = true;
    this._spawn();
  }

  stop() {
    this.running = false;
    if (this.proc) {
      this.proc.kill();
      this.proc = null;
    }
  }

  _spawn() {
    if (!this.running) return;

    const scriptPath = path.join(app.getAppPath(), 'scripts', 'monitor.ps1');

    this.proc = spawn('powershell.exe', [
      '-ExecutionPolicy', 'Bypass',
      '-NonInteractive',
      '-File', scriptPath
    ], { windowsHide: true });

    let buffer = '';
    this.proc.stdout.setEncoding('utf8');
    this.proc.stdout.on('data', (data) => {
      buffer += data;
      const lines = buffer.split('\n');
      buffer = lines.pop(); // keep incomplete last line
      for (const line of lines) {
        const name = line.trim();
        if (name) this.emit('foreground', name);
      }
    });

    this.proc.on('exit', () => {
      this.proc = null;
      if (this.running) {
        setTimeout(() => this._spawn(), 1000);
      }
    });
  }
}

module.exports = new WindowMonitor();
