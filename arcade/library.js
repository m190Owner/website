(() => {
  'use strict';
  const A = Arcade,
    $ = (id) => document.getElementById(id);
  let filter = 'All',
    pass;
  const pages = { pages: 0, recordPages: 0 };
  const ordered = [...A.games.filter((g) => g.pack).reverse(), ...A.games.filter((g) => !g.pack)];
  $('count').textContent =
    A.games.length.toLocaleString('en-US') + ' games including two secrets. One more go.';
  function slice(list, id, draw) {
    const size = 24,
      last = Math.max(0, Math.ceil(list.length / size) - 1);
    const current = (pages[id] = Math.min(last, pages[id]));
    const bar = $(id);
    bar.replaceChildren();
    if (last) {
      function jump(n) {
        pages[id] = n;
        draw();
        $(id === 'pages' ? 'filters' : 'findRecord').scrollIntoView({ block: 'start' });
      }
      const back = node(bar, 'button', '← Previous');
      back.disabled = !current;
      back.onclick = () => jump(current - 1);
      node(bar, 'span', current + 1 + ' / ' + (last + 1) + ' · ' + list.length + ' games');
      const next = node(bar, 'button', 'Next →');
      next.disabled = current === last;
      next.onclick = () => jump(current + 1);
    }
    return list.slice(current * size, (current + 1) * size);
  }
  const fmt = (n) => n.toLocaleString('en-US');
  const time = (ms) => (ms < 60000 ? Math.floor(ms / 1000) + 's' : Math.floor(ms / 60000) + 'm');
  const hint = (id) => (id === 'echo' ? 'Play three different games' : 'Earn three game badges');
  const title = (g) => (A.unlocked(pass, g.id) ? g.name : 'Secret ' + (g.id === 'echo' ? '01' : '02'));
  function node(parent, tag, text, cls) {
    const el = document.createElement(tag);
    if (text != null) el.textContent = text;
    if (cls) el.className = cls;
    parent.append(el);
    return el;
  }
  function cards() {
    $('grid').replaceChildren();
    const q = $('search').value.trim().toLowerCase();
    const matches = ordered.filter(
      (g) =>
        (filter === 'All' ||
          filter === g.type ||
          (filter === 'Played' && A.record(pass, g.id).played)) &&
        (title(g) + ' ' + g.type + ' ' + g.num).toLowerCase().includes(q),
    );
    for (const g of slice(matches, 'pages', cards)) {
      const unlocked = A.unlocked(pass, g.id),
        r = A.record(pass, g.id);
      const link = node($('grid'), unlocked ? 'a' : 'article', null, 'tile');
      if (unlocked) link.href = g.url;
      link.style.setProperty('--accent', g.color);
      const canvas = node(link, 'canvas');
      canvas.setAttribute('aria-hidden', 'true');
      cover(canvas, unlocked ? g.id : 'locked', g.color);
      const copy = node(link, 'div', null, 'copy');
      node(copy, 'small', g.num + '   /   ' + g.type);
      node(copy, 'span', r.won ? '★' : unlocked ? '↗' : '◇', 'arrow');
      node(copy, 'h2', title(g));
      node(copy, 'p', unlocked ? g.info : hint(g.id) + ' to unlock.');
      if (r.played) {
        const meter = node(link, 'progress');
        meter.max = 100;
        meter.value = A.percent(pass, g);
        meter.setAttribute('aria-label', 'Badge progress');
      }
    }
    $('empty').hidden = !!$('grid').children.length;
    for (const b of $('filters').children) b.setAttribute('aria-pressed', filter === b.textContent);
  }
  function profile() {
    const xp = A.xp(pass);
    $('summary').replaceChildren();
    for (const [label, value] of [
      ['Level', 1 + Math.floor(xp / 250)],
      ['XP', fmt(xp)],
      ['Playtime', time(Object.values(pass.records).reduce((a, r) => a + r.ms, 0))],
      ['Badges', A.badges(pass) + ' / ' + A.games.length],
      ['Dailies', pass.days],
    ]) {
      const d = node($('summary'), 'div');
      node(d, 'small', label);
      node(d, 'b', value);
    }
    $('records').replaceChildren();
    const q = $('findRecord').value.trim().toLowerCase();
    const matches = ordered.filter((g) => title(g).toLowerCase().includes(q));
    if (!matches.length) node($('records'), 'p', 'No matching records.');
    for (const g of slice(matches, 'recordPages', profile)) {
      const unlocked = A.unlocked(pass, g.id),
        r = A.record(pass, g.id);
      const row = node($('records'), 'div', null, 'record');
      row.style.setProperty('--accent', g.color);
      const name = node(row, 'div');
      const link = node(name, unlocked ? 'a' : 'b', title(g));
      if (unlocked) link.href = g.url;
      node(name, 'small', unlocked ? (r.won ? '★ ' : '☆ ') + g.badge : hint(g.id));
      if (!unlocked) continue;
      const result = node(row, 'div');
      node(result, 'span', fmt(r.best) + ' ' + g.unit + ' · ' + time(r.ms));
      node(result, 'small', g.id === 'chess' ? 'Win by checkmate' : 'Target ' + fmt(g.target));
      const pct = A.percent(pass, g);
      node(row, 'b', pct + '%');
      const pin = node(row, 'button', pass.installed.includes(g.id) ? 'Uninstall' : 'Install');
      pin.setAttribute('aria-label', pin.textContent + ' ' + g.name);
      pin.onclick = () => {
        pass = A.read();
        pass.installed = pass.installed.includes(g.id)
          ? pass.installed.filter((id) => id !== g.id)
          : [...pass.installed, g.id];
        A.write(pass);
        profile();
      };
    }
  }
  function refresh() {
    pass = A.read();
    const open = location.hash === '#pass',
      xp = A.xp(pass);
    $('library').hidden = open;
    $('profile').hidden = !open;
    $('level').textContent = open ? '← All games' : '★  Arcade Pass   ·   ' + xp + ' XP';
    $('level').href = open ? '#library' : '#pass';
    if (open) {
      profile();
      return;
    }
    const task = A.daily(),
      g = A.get(task.id),
      n = pass.day === task.d ? pass.count : 0;
    $('task').textContent = task.label;
    $('goal').textContent = n + ' / ' + task.count + (n === task.count ? ' · Complete ✓' : ' · +75 XP');
    $('dailyLink').href = g.url;
    $('dailyLink').textContent = g.name + ' ↗';
    cards();
  }
  cover($('horizon'), 'hero');
  for (const cat of ['All', 'Action', 'Puzzle', 'Sim', 'Idle', 'Strategy', 'Secret', 'Played']) {
    const b = node($('filters'), 'button', cat);
    b.onclick = () => {
      filter = cat;
      pages.pages = 0;
      cards();
    };
  }
  $('shuffle').onclick = (e) => {
    e.preventDefault();
    const options = A.games.filter((g) => A.unlocked(pass, g.id));
    location.assign(options[Math.floor(Math.random() * options.length)].url);
  };
  $('search').oninput = () => {
    pages.pages = 0;
    cards();
  };
  $('findRecord').oninput = () => {
    pages.recordPages = 0;
    profile();
  };
  $('export').onclick = () => {
    try {
      const data = Backups.collect(localStorage);
      const a = document.createElement('a');
      a.download = 'm190-arcade-' + new Date().toISOString().slice(0, 10) + '.json';
      a.href = URL.createObjectURL(new Blob([data], { type: 'application/json' }));
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 10000);
      $('notice').textContent = 'Save file prepared.';
    } catch {
      $('notice').textContent = 'Cannot export. Check browser storage and saved games.';
    }
  };
  $('import').onclick = () => $('file').click();
  $('file').onchange = async () => {
    const file = $('file').files[0];
    if (!file) return;
    $('file').value = '';
    try {
      if (file.size > 5000000) throw Error();
      const raw = await file.text();
      const saves = Backups.parse(raw);
      if (
        !confirm(
          'Replace all arcade saves and your pass with this backup of ' +
            A.xp(saves[A.key]) +
            ' XP? This clears any games missing from the file.',
        )
      )
        return;
      Backups.restore(localStorage, raw);
      refresh();
      $('notice').textContent = 'Arcade saves imported.';
    } catch {
      $('notice').textContent = 'Import failed. Check the file and available browser storage.';
    }
  };
  window.addEventListener('hashchange', () => {
    refresh();
    window.scrollTo(0, 0);
  });
  window.addEventListener('pageshow', refresh);
  window.addEventListener('storage', (e) => {
    if (e.key === A.key) refresh();
  });
  let day = A.day();
  setInterval(() => {
    if (day !== A.day()) {
      day = A.day();
      refresh();
    }
  }, 30000);
  refresh();
})();
