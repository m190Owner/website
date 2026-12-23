const $ = (id) => document.getElementById(id);
const programs = {
  multiverse: [
    'Multiverse',
    '/multiverse/',
    '#ffcc78',
    '<circle cx="24" cy="24" r="13"/><ellipse cx="24" cy="24" rx="22" ry="7" transform="rotate(-30 24 24)"/><path d="M36 4v8m-4-4h8"/>',
  ],
  receiver: [
    'The Signal',
    '/multiverse/#radio',
    '#ffa082',
    '<rect x="5" y="14" width="38" height="26" rx="4"/><circle cx="31" cy="27" r="7"/><path d="M10 21h9m-9 6h9m-9 6h9m-2-19L36 4"/>',
  ],
  zoom: [
    'Infinite Zoom',
    '/zoom/',
    '#c49bff',
    '<circle cx="19" cy="19" r="12"/><circle cx="19" cy="19" r="7"/><path d="m28 28 11 11M19 15v8m-4-4h8"/>',
  ],
  bench: [
    'Hardware Benchmark',
    '/benchmark/',
    '#79f1c7',
    '<rect x="10" y="10" width="28" height="28"/><path d="M16 5v5m8-5v5m8-5v5M16 38v5m8-5v5m8-5v5M5 16h5m-5 8h5m-5 8h5M38 16h5m-5 8h5m-5 8h5M17 28v-5m7 5V18m7 10V14"/>',
  ],
  network: [
    'Network Visualizer',
    '/network/',
    '#72ddff',
    '<path d="M24 16v10m-13 6v-6h26v6"/><rect x="17" y="5" width="14" height="11"/><rect x="5" y="32" width="12" height="10"/><rect x="31" y="32" width="12" height="10"/>',
  ],
  city: [
    '3D GitHub City',
    '/city/',
    '#ffbd78',
    '<path d="M5 41h38M8 40V21h11v19m0 0V10h12v30m0-17h9v17M25 5v5m0 7v2m0 6v2M13 27v2m23 1v2"/>',
  ],
  terminal: [
    'Terminal',
    null,
    '#dedfea',
    '<rect x="4" y="8" width="40" height="32" rx="3"/><path d="m12 18 7 6-7 6m12 0h10"/>',
  ],
  arcade: [
    'Micro Arcade',
    '/arcade/',
    '#e0f581',
    '<path d="M13 13H35Q40 13 42 23L44 35Q43 42 36 36L30 30H18L12 36Q5 42 4 35L6 23Q8 13 13 13Z M14 18v8m-4-4h8m13 2h1m3-5h1"/>',
  ],
  dunes: [
    'Byte Dunes',
    '/arcade/dunes/',
    '#ffcc82',
    '<circle cx="31" cy="14" r="8"/><path d="M3 30Q13 16 26 30T45 31V41H3Z M5 39Q20 37 30 27T45 24"/>',
  ],
  projects: ['Projects', '/projects/', '#ffdc89', '<path d="M4 39V10h14l5 5h21v24Z M4 20h40"/>'],
};
const small = matchMedia('(max-width:800px), (max-height:500px)');
const running = new Map();
let active,
  palette = 'sunset';
try {
  const preferred = localStorage.getItem('m190.wallpaper');
  if (['night', 'dawn', 'sunset'].includes(preferred)) palette = preferred;
} catch {}
function wallpaper() {
  paintSky(palette);
  document
    .querySelectorAll('[data-palette]')
    .forEach((b) => b.setAttribute('aria-pressed', b.dataset.palette === palette));
}
wallpaper();
function menu(open) {
  $('menu').hidden = !open;
  $('start').setAttribute('aria-expanded', open);
}
$('start').onclick = () => menu($('menu').hidden);
document.addEventListener('pointerdown', (event) => {
  if (!event.target.closest('#menu,#start')) menu(false);
});
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    menu(false);
    $('start').focus();
  }
});
document.querySelectorAll('[data-palette]').forEach(
  (b) =>
    (b.onclick = () => {
      palette = b.dataset.palette;
      wallpaper();
      try {
        localStorage.setItem('m190.wallpaper', palette);
      } catch {}
    }),
);
function icon(id) {
  const [, , color, path] = programs[id];
  return `<svg aria-hidden="true" viewBox="0 0 48 48" stroke="${color}" stroke-linejoin="round" stroke-width="3" fill="#181d34">${path}</svg>`;
}
function shortcut(id) {
  const b = document.createElement('button');
  b.className = 'shortcut';
  b.innerHTML = icon(id) + '<span>' + programs[id][0] + '</span>';
  b.onclick = () => launch(id);
  return b;
}
function findGame() {
  const q = $('gameSearch').value.trim().toLowerCase();
  const panel = $('matches');
  panel.replaceChildren();
  $('apps').hidden = !!q;
  if (!q) return;
  const pass = Arcade.read();
  const list = Arcade.games.filter(
    (g) => Arcade.unlocked(pass, g.id) && (g.name + ' ' + g.num).toLowerCase().includes(q),
  );
  if (!list.length) panel.textContent = 'No unlocked games found.';
  for (const game of list.slice(0, 12)) {
    const b = document.createElement('button');
    b.className = 'shortcut';
    b.textContent = game.num + '  ·  ' + game.name;
    b.onclick = () => {
      programs[game.id] ??= [game.name, game.url, game.color, programs.arcade[3]];
      launch(game.id);
      $('gameSearch').value = '';
      findGame();
    };
    panel.append(b);
  }
}
$('gameSearch').oninput = findGame;
$('gameSearch').onkeydown = (e) => {
  if (e.key === 'Enter') $('matches').querySelector('button')?.click();
};
const builtins = Object.keys(programs).filter((id) => id !== 'dunes');
const duneShortcut = programs.dunes;
let installedIds;
function refreshApps() {
  const pass = Arcade.read();
  const pins = pass.installed.filter((id) => Arcade.unlocked(pass, id));
  if (installedIds === pins.join()) return;
  installedIds = pins.join();
  $('shortcuts').replaceChildren();
  $('apps').replaceChildren();
  for (const game of Arcade.games) {
    const { id, name, url, color } = game;
    if (!pins.includes(id)) continue;
    programs[id] = id === 'dunes' ? duneShortcut : [name, url, color, programs.arcade[3]];
  }
  for (const id of Object.keys(programs)) {
    if (!builtins.includes(id) && !pins.includes(id)) delete programs[id];
  }
  for (const id of [...builtins, ...pins]) {
    if (id !== 'projects') $('shortcuts').append(shortcut(id));
    $('apps').append(shortcut(id));
  }
}
refreshApps();
window.addEventListener('storage', (e) => {
  if (e.key === Arcade.key || e.key === null) refreshApps();
});
window.addEventListener('pageshow', refreshApps);
function terminal() {
  const form = document.createElement('form');
  form.className = 'terminal';
  form.innerHTML =
    '<pre aria-live="polite"></pre><label>guest@m190 ~$ <input aria-label="Terminal command" autocomplete="off" spellcheck="false"></label>';
  const log = form.querySelector('pre'),
    input = form.querySelector('input');
  const print = (message) => {
    log.textContent += message + '\n';
  };
  print('m190 OS   /   Guest terminal\nType help for commands.\n');
  form.onsubmit = (e) => {
    e.preventDefault();
    const line = input.value.trim(),
      [command, arg] = line.toLowerCase().split(/\s+/);
    print('$ ' + line);
    input.value = '';
    if (command === 'clear') log.textContent = '';
    else if (command === 'help')
      print(
        'ls         list apps\nopen NAME  launch an app\ndate       local time\nwhoami     current user\nclear      clear screen',
      );
    else if (command === 'whoami') print('guest • Logan Sandivar’s virtual desktop');
    else if (command === 'ls') print(Object.keys(programs).join('   '));
    else if (command === 'date') print(new Date().toString());
    else if (command === 'open' && Object.hasOwn(programs, arg)) launch(arg);
    else if (command) print('Unknown command or app. Try help or ls.');
    form.scrollTop = form.scrollHeight;
  };
  form.onclick = () => input.focus();
  return form;
}
function activate(app) {
  active = app;
  if (app) {
    app.win.hidden = false;
    if (!app.win.classList.contains('full')) position(app.win, app.win.offsetLeft, app.win.offsetTop);
    running.delete(app.id);
    running.set(app.id, app);
  }
  let z = 0;
  for (const item of running.values()) {
    item.win.style.zIndex = ++z;
    item.task.classList.toggle('active', item === app);
  }
}
function nextWindow() {
  activate([...running.values()].reverse().find((a) => !a.win.hidden));
}
function position(win, x, y) {
  win.style.left = Math.max(0, Math.min(x, $('desktop').clientWidth - win.offsetWidth)) + 'px';
  win.style.top = Math.max(0, Math.min(y, $('desktop').clientHeight - win.offsetHeight)) + 'px';
}
const greetVisitor = window.Roommate?.desktop($('visitor'), $('visitorFolder'), () => {
  const game = Arcade.get('roommate');
  programs.roommate ??= [game.name, game.url, game.color, programs.arcade[3]];
  launch('roommate');
});
function launch(id) {
  greetVisitor?.(id);
  menu(false);
  if (running.has(id)) {
    activate(running.get(id));
    return;
  }
  const [name, url] = programs[id],
    win = document.createElement('section'),
    task = shortcut(id);
  const app = { id, win, task };
  task.setAttribute('aria-label', name);
  task.title = name;
  win.className = 'window';
  win.setAttribute('aria-label', name);
  win.innerHTML = `<header class="title">${icon(id)}<span>${name}</span>
  ${url ? '<a href="' + url + '" target="_blank" rel="noopener" aria-label="Open in new tab" title="Open in new tab">↗</a>' : ''}
  <button aria-label="Minimize">−</button><button aria-label="Maximize">□</button><button aria-label="Close">×</button></header>`;
  const title = win.firstChild,
    [min, max, close] = title.querySelectorAll('button');
  if (url) {
    const frame = document.createElement('iframe');
    frame.title = name;
    frame.src = url;
    win.append(frame);
    frame.onload = () => {
      frame.contentDocument?.addEventListener(
        'pointerdown',
        () => {
          activate(app);
          menu(false);
        },
        true,
      );
    };
  } else win.append(terminal());
  const offset = (running.size % 4) * 22;
  win.style.width = Math.min(url ? 1080 : 620, innerWidth * 0.85) + 'px';
  win.style.height = Math.min(url ? 740 : 390, innerHeight * 0.8) + 'px';
  $('windows').append(win);
  $('tasks').append(task);
  position(
    win,
    (innerWidth - win.offsetWidth) / 2 + offset,
    ($('desktop').clientHeight - win.offsetHeight) / 2 + offset,
  );
  activate(app);
  if (!url) win.querySelector('input').focus();
  win.onpointerdown = () => activate(app);
  min.onclick = () => {
    win.hidden = true;
    nextWindow();
  };
  close.onclick = () => {
    win.remove();
    task.remove();
    running.delete(id);
    nextWindow();
  };
  task.onclick = () => (active === app ? min.click() : activate(app));
  function size(full) {
    win.classList.toggle('full', full);
    max.setAttribute('aria-label', full ? 'Restore' : 'Maximize');
    max.textContent = full ? '❐' : '□';
    if (!full) position(win, win.offsetLeft, win.offsetTop);
  }
  size(small.matches);
  app.size = size;
  max.onclick = () => size(!win.classList.contains('full'));
  title.ondblclick = (e) => {
    if (!e.target.closest('button,a')) max.click();
  };
  title.onpointerdown = (e) => {
    if (e.button !== 0 || e.target.closest('button,a') || win.classList.contains('full')) return;
    const dx = e.clientX - win.offsetLeft,
      dy = e.clientY - win.offsetTop;
    title.setPointerCapture(e.pointerId);
    title.onpointermove = (p) => position(win, p.clientX - dx, p.clientY - dy);
    title.onlostpointercapture = () => (title.onpointermove = null);
  };
}
$('show').onclick = () => {
  for (const a of running.values()) a.win.hidden = true;
  activate(null);
};
small.addEventListener('change', () => {
  if (small.matches) for (const app of running.values()) app.size(true);
});
window.addEventListener('resize', () => {
  wallpaper();
  for (const { win } of running.values()) {
    if (!win.hidden && !win.classList.contains('full')) position(win, win.offsetLeft, win.offsetTop);
  }
});
function tick() {
  const now = new Date();
  $('clock').textContent =
    now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) +
    '\n' +
    now.toLocaleDateString([], { day: 'numeric', month: 'short' });
}
tick();
setInterval(tick, 10000);
