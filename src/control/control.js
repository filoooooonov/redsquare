let apps = [];
let installedApps = [];
let selectedIndex = -1;

// ── State ────────────────────────────────────────────────────────────────────

async function refresh(state) {
  const s = state || (await window.api.getState());
  apps = s.apps;
  document.getElementById('toggle-input').checked = !s.paused;
  renderApps();
}

function renderApps() {
  const list = document.getElementById('apps-list');
  list.innerHTML = '';

  if (apps.length === 0) {
    const li = document.createElement('li');
    li.className = 'empty';
    const span = document.createElement('span');
    span.className = 'empty-label';
    span.textContent = 'No apps added yet';
    li.appendChild(span);
    list.appendChild(li);
    return;
  }

  apps.forEach((name, i) => {
    const li   = document.createElement('li');
    const span = document.createElement('span');
    span.className   = 'app-name';
    span.textContent = name;
    const btn = document.createElement('button');
    btn.className    = 'remove-btn';
    btn.textContent  = '×';
    btn.dataset.index = i;
    li.append(span, btn);
    list.appendChild(li);
  });
}

// ── Toggle ───────────────────────────────────────────────────────────────────

document.getElementById('toggle-input').addEventListener('change', (e) => {
  window.api.setPaused(!e.target.checked);
});

// ── Remove app ───────────────────────────────────────────────────────────────

document.getElementById('apps-list').addEventListener('click', async (e) => {
  const btn = e.target.closest('.remove-btn');
  if (!btn) return;
  apps.splice(parseInt(btn.dataset.index, 10), 1);
  await window.api.setApps(apps);
  renderApps();
});

// ── Search / autocomplete ────────────────────────────────────────────────────

const input   = document.getElementById('new-app');
const suggest = document.getElementById('suggestions');

async function loadInstalledApps() {
  installedApps = await window.api.getInstalledApps();
  input.placeholder = 'Search installed apps…';
  input.disabled = false;
}

function getSuggestions(q) {
  const lower = q.toLowerCase();
  return installedApps
    .filter(a =>
      a.name.toLowerCase().includes(lower) ||
      a.processName.toLowerCase().includes(lower)
    )
    .slice(0, 8);
}

function showSuggestions(matches) {
  suggest.innerHTML = '';
  selectedIndex = -1;

  matches.forEach((app) => {
    const li   = document.createElement('li');
    const name = document.createElement('span');
    name.className   = 'sugg-name';
    name.textContent = app.name;
    const proc = document.createElement('span');
    proc.className   = 'sugg-proc';
    proc.textContent = app.processName;
    li.append(name, proc);
    li.dataset.proc = app.processName;
    li.addEventListener('mousedown', (e) => {
      e.preventDefault(); // keep input focus
      addApp(app.processName);
    });
    suggest.appendChild(li);
  });

  suggest.classList.add('visible');
}

function hideSuggestions() {
  suggest.classList.remove('visible');
  suggest.innerHTML = '';
  selectedIndex = -1;
}

function updateActiveItem() {
  const items = suggest.querySelectorAll('li');
  items.forEach((li, i) => li.classList.toggle('active', i === selectedIndex));
}

async function addApp(processName) {
  const duplicate = apps.some(a => a.toLowerCase() === processName.toLowerCase());
  if (!duplicate && processName) {
    apps.push(processName);
    await window.api.setApps(apps);
    renderApps();
  }
  input.value = '';
  hideSuggestions();
  input.focus();
}

input.addEventListener('input', () => {
  const q = input.value.trim();
  if (!q) { hideSuggestions(); return; }
  const matches = getSuggestions(q);
  if (matches.length) showSuggestions(matches);
  else hideSuggestions();
});

input.addEventListener('keydown', (e) => {
  const items = suggest.querySelectorAll('li');

  if (e.key === 'ArrowDown') {
    e.preventDefault();
    selectedIndex = Math.min(selectedIndex + 1, items.length - 1);
    updateActiveItem();
  } else if (e.key === 'ArrowUp') {
    e.preventDefault();
    selectedIndex = Math.max(selectedIndex - 1, -1);
    updateActiveItem();
  } else if (e.key === 'Enter') {
    e.preventDefault();
    if (selectedIndex >= 0 && items[selectedIndex]) {
      addApp(items[selectedIndex].dataset.proc);
    } else {
      addApp(input.value.trim());
    }
  } else if (e.key === 'Escape') {
    hideSuggestions();
  }
});

input.addEventListener('blur', () => setTimeout(hideSuggestions, 150));

document.getElementById('add-btn').addEventListener('click', () => {
  const items = suggest.querySelectorAll('li');
  if (selectedIndex >= 0 && items[selectedIndex]) {
    addApp(items[selectedIndex].dataset.proc);
  } else {
    addApp(input.value.trim());
  }
});

// ── Init ─────────────────────────────────────────────────────────────────────

window.api.onStateChanged(refresh);
refresh();
loadInstalledApps();
