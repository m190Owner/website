(async () => {
  'use strict';
  const A = Arcade,
    M = Cabinets,
    $ = (id) => document.getElementById(id),
    p = A.read(),
    g = A.get(new URLSearchParams(location.search).get('game'));
  if (!g || !A.unlocked(p, g.id)) {
    location.replace('./');
    return;
  }
  if (['chess', 'reload', 'dunes'].includes(g.id)) {
    location.replace(g.url);
    return;
  }
  try {
    if (['island', 'tree', 'bottles', 'aquarium', 'tower'].includes(g.id))
      await import('./coast.js?v=2');
    if (g.id === 'museum') await import('./art.js?v=203');
    if (g.pack) {
      const version = ['aquarium', 'tower', 'walker', 'haul', 'fieldglass'].includes(g.id) ? 3 : 2;
      await import('./packs/' + g.pack + '.js?v=' + version);
    }
    if (!Object.hasOwn(M.games, g.id)) throw new Error('Missing game');
  } catch {
    $('name').textContent = g.name;
    $('message').textContent = 'Game files could not load. Refresh to try again.';
    $('reset').hidden = $('pin').hidden = true;
    return;
  }

  const { id, color } = g,
    key = A.file(id),
    report = A.track(id);
  document.title = g.name + ' · Micro Arcade';
  document.body.style.setProperty('--accent', color);
  $('name').textContent = g.name;
  $('tag').textContent = g.num + ' / ' + g.type;
  function stats() {
    const pass = A.read(),
      r = A.record(pass, id),
      d = A.daily(),
      pct = A.percent(pass, g);
    $('level').textContent = 'Arcade Pass · ' + A.xp(pass) + ' XP';
    $('badge').textContent = (r.won ? '★ ' : '☆ ') + g.badge;
    $('progress').value = pct;
    $('record').textContent =
      'Best ' +
      fmt(r.best) +
      ' / ' +
      fmt(g.target) +
      ' ' +
      g.unit +
      ' · ' +
      pct +
      '%' +
      (d.id === id
        ? ' · Daily goal · ' + d.label + ' (' + (pass.day === d.d ? pass.count : 0) + '/' + d.count + ')'
        : '');
    $('pin').textContent = pass.installed.includes(id)
      ? '✓ Installed on m190 OS'
      : '+ Install on m190 OS';
  }
  $('pin').onclick = () => {
    const pass = A.read();
    pass.installed = pass.installed.includes(id)
      ? pass.installed.filter((x) => x !== id)
      : [...pass.installed, id];
    A.write(pass);
    stats();
  };
  const fmt = (n) => Math.floor(n).toLocaleString('en-US');
  stats();
  const stage = $('stage'),
    keys = $('keys');
  function firstInput() {
    report.start();
    stats();
    $('screen').removeEventListener('pointerdown', firstInput);
    $('screen').removeEventListener('keydown', firstInput);
  }
  $('screen').addEventListener('pointerdown', firstInput);
  $('screen').addEventListener('keydown', firstInput);
  window.addEventListener('storage', (e) => {
    if (e.key === A.key) stats();
  });
  function el(tag, parent, txt, cls) {
    const node = document.createElement(tag);
    if (txt !== undefined) node.textContent = txt;
    if (cls) node.className = cls;
    parent.append(node);
    return node;
  }
  function button(label, fn, parent = keys, cls = '') {
    const b = el('button', parent, label, cls);
    b.onclick = fn;
    return b;
  }
  function metrics(...pairs) {
    const panel = $('metrics');
    if (panel.childElementCount !== pairs.length) {
      panel.replaceChildren();
      for (let i = 0; i < pairs.length; i++) {
        const div = el('div', panel);
        el('small', div);
        el('b', div);
      }
    }
    pairs.forEach(([label, value], i) => {
      const d = panel.children[i];
      if (d.firstChild.textContent !== label) d.firstChild.textContent = label;
      if (d.lastChild.textContent !== String(value)) d.lastChild.textContent = value;
    });
  }
  const say = (txt) => ($('message').textContent = txt);
  function canvas(label, w = 800, h = 380) {
    const c = el('canvas', stage);
    c.width = w;
    c.height = h;
    c.setAttribute('aria-label', label);
    const ctx = c.getContext('2d');
    ctx.imageSmoothingEnabled = false;
    function rect(x, y, a, b, col) {
      ctx.fillStyle = col;
      ctx.fillRect(x, y, a, b);
    }
    function dot(x, y, r, col) {
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }
    function line(x, y, u, v, col, t = 2) {
      ctx.beginPath();
      ctx.strokeStyle = col;
      ctx.lineWidth = t;
      ctx.moveTo(x, y);
      ctx.lineTo(u, v);
      ctx.stroke();
    }
    function text(str, x, y, size = 20, col = '#fff', align = 'center') {
      ctx.fillStyle = col;
      ctx.font = 'bold ' + size + 'px Consolas,monospace';
      ctx.textAlign = align;
      ctx.textBaseline = 'middle';
      ctx.fillText(str, x, y);
    }
    function bg(base = '#12142b') {
      rect(0, 0, w, h, base);
      for (let i = 0; i < 105; i++)
        rect((i * 401 + Math.sin(i) * 114) % w, (i * 97) % h, (i % 3) + 1, 2, '#ffffff36');
    }
    function point(e) {
      const b = c.getBoundingClientRect();
      return [((e.clientX - b.left) * w) / b.width, ((e.clientY - b.top) * h) / b.height];
    }
    return { c, ctx, rect, dot, line, text, bg, point };
  }
  let state = M.start[id]?.() || {},
    writable = true,
    previousSave = null;
  if (M.start[id])
    try {
      const raw = (previousSave = localStorage.getItem(key));
      if (raw) {
        const saved = JSON.parse(raw);
        if (!M.valid(id, saved)) throw Error();
        state = saved;
      }
    } catch {
      writable = false;
      A.fail();
    }
  let previous = -1;
  function score(best, actions = 0) {
    const n = Math.floor(best);
    if (n !== previous || actions) {
      previous = n;
      report(n, actions);
      stats();
    }
    if (M.start[id] && writable)
      try {
        const data = JSON.stringify(state);
        if (data === previousSave) return;
        if (localStorage.getItem(key) !== previousSave) {
          writable = false;
          $('saveNotice').textContent = 'Another tab changed this save. Reload to continue saving.';
          return;
        }
        localStorage.setItem(key, data);
        previousSave = data;
      } catch {
        writable = false;
        A.fail();
      }
  }
  $('reset').onclick = () => {
    if (!confirm('Restart ' + g.name + '? Your record and badges will stay.')) return;
    if (M.start[id])
      try {
        localStorage.removeItem(key);
      } catch {}
    location.reload();
  };
  if (!M.start[id]) $('saveNotice').textContent = 'Round scores and badges save in this browser.';
  function loop(fn) {
    let last = 0,
      visible = true;
    new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      last = 0;
    }).observe(stage);
    document.addEventListener('visibilitychange', () => (last = 0));
    function frame(t) {
      if (visible && !document.hidden) fn(last ? Math.min(0.08, (t - last) / 1000) : 0, t);
      last = t;
      requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  }
  function hotkeys(map) {
    document.addEventListener('keydown', (e) => {
      if (e.ctrlKey || e.altKey || e.metaKey || e.repeat || !Object.hasOwn(map, e.key)) return;
      if (e.key === ' ' && e.target.tagName === 'BUTTON') return;
      e.preventDefault();
      map[e.key]();
    });
  }
  function guide(txt) {
    $('guide').textContent = txt;
  }
  M.games[id]({
    g,
    id,
    color,
    s: state,
    el,
    button,
    stage,
    keys,
    metrics,
    say,
    canvas,
    score,
    fmt,
    loop,
    guide,
    hotkeys,
  });
})();
