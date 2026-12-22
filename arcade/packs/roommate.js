(function (root) {
  'use strict';
  const files = ['Moon', 'Tea', 'Key', 'Wing', 'Seed', 'Bell', 'Rain', 'Star'];
  const chapters = [
    ['hello.dir', 'I found a warm spot under the clock.', [0, 1, 2, 3]],
    ['lost.dir', 'My house got packed into the recycle bin.', [2, 4, 5, 1]],
    ['roots.dir', 'I planted a backup. Do you hear it growing?', [6, 3, 4, 0]],
    ['radio.dir', 'Someone else is knocking from inside the fan.', [5, 6, 7, 2]],
    ['two.dir', 'That signal was me. From a different save.', [7, 0, 1, 5]],
    ['home.dir', 'When the last light turns off, where do we go?', [3, 2, 4, 7]],
  ];
  const clues = [
    [
      [0, 0, 0],
      [1, 2, 1],
      [1, 3, 2],
    ],
    [
      [2, 0, 3],
      [1, 1, 0],
      [3, 1, 3],
    ],
    [
      [3, 0, 2],
      [1, 2, 1],
      [4, 0, 3],
    ],
    [
      [2, 0, 3],
      [4, 1, 3],
      [3, 1, 0],
    ],
    [
      [5, 1, 2],
      [4, 0, 2],
      [1, 3, 2],
    ],
    [
      [4, 1, 3],
      [5, 0, 1],
      [3, 2, 0],
      [4, 0, 1],
      [4, 0, 2],
    ],
  ];
  function fits([op, a, b], order) {
    const i = order.indexOf(a),
      j = order.indexOf(b);
    return [
      i === b,
      i === j + 1,
      Math.abs(i - j) === 3,
      Math.abs(i - j) === 2,
      i < j,
      Math.abs(i - j) === 1,
    ][op];
  }
  function perms(xs) {
    return !xs.length ? [[]] : xs.flatMap((x) => perms(xs.filter((y) => y !== x)).map((t) => [x, ...t]));
  }
  const all = perms([0, 1, 2, 3]);

  const kinds = ['Tender', 'Curious', 'Restless', 'Kindred'];
  const titles = ['Hearth', 'Star map', 'Runaway', 'The other you'];
  const endings = [
    'A tiny table appears under the clock. Two cups. One is always warm.',
    'The fan hums a route through the stars. A new world opens on the back of every window.',
    'A yellow trail crosses the wallpaper and vanishes. Every so often a postcard drops behind the clock.',
    'Both copies choose the same name. Open the folder and a second pair of eyes looks back.',
  ];
  const hues = ['#ffafab', '#a5e5ff', '#ffdc81', '#c3ee9c'];
  function nature(choices) {
    const counts = [0, 1, 2].map((i) => choices.split(String(i)).length - 1);
    const top = Math.max(...counts);
    return counts.filter((v) => v === top).length > 1 ? 3 : counts.indexOf(top);
  }
  function design(round, n) {
    const [label, story, group] = chapters[n];
    const filesHere = all[(round * 7 + n * 11 + 3) % 24].map((i) => files[group[i]]);
    const rules = clues[(round + n) % 6];
    const expected = all.find((o) => rules.every((c) => fits(c, o)));
    const start = all[(round * 11 + n * 5 + 14) % 24];
    return {
      label,
      story,
      filesHere,
      rules,
      initial: start.join('') === expected.join('') ? start.slice().reverse() : start.slice(),
    };
  }
  function describe(rule, names) {
    const [op, a, b] = rule,
      x = names[a],
      y = names[b];
    return [
      x + ' goes in slot ' + (b + 1),
      x + ' immediately follows ' + y,
      x + ' and ' + y + ' take the ends',
      x + ' and ' + y + ' have one file between',
      x + ' comes before ' + y,
      x + ' touches ' + y,
    ][op];
  }
  const key = 'm190.roommate.favorites.v1',
    apps = ['zoom', 'bench', 'network', 'city', 'terminal', 'arcade', 'projects'];
  const appNames = [
    'Infinite Zoom',
    'Benchmark',
    'Network',
    'GitHub City',
    'Terminal',
    'Micro Arcade',
    'Projects',
  ];
  function counts() {
    try {
      const raw = JSON.parse(localStorage.getItem(key));
      if (
        Array.isArray(raw) &&
        raw.length === apps.length &&
        raw.every((n) => Number.isInteger(n) && n >= 0 && n <= 9999)
      )
        return raw;
    } catch {}
    return null;
  }
  function favorite() {
    const values = counts();
    if (!values) return 'Memory off';
    if (!Math.max(...values)) return 'No apps yet';
    return 'Favorite · ' + appNames[values.indexOf(Math.max(...values))];
  }
  function secret() {
    const visits = counts();
    if (!visits || !Math.max(...visits)) return '';
    return [
      'I hid a moon inside a pixel.',
      'The warmest corner is near the fan.',
      'I can hear the dots talking.',
      'I saw my face in a glass tower.',
      'I left paw prints on the command line.',
      'I keep spare lives under the floor.',
      'I bookmarked your blueprints.',
    ][visits.indexOf(Math.max(...visits))];
  }
  function remember(id) {
    const values = counts();
    if (!values || id === 'roommate') return;
    const idx = apps.indexOf(id),
      i = idx < 0 ? 5 : idx;
    values[i] = Math.min(9999, values[i] + 1);
    try {
      localStorage.setItem(key, JSON.stringify(values));
    } catch {}
  }
  function face(r, a, b, k, hue, t, kind) {
    const rows = [
      ' ##     ## ',
      ' ###   ### ',
      ' ######### ',
      '###########',
      '##  ###  ##',
      '##  ###  ##',
      '###########',
      ' ######### ',
      '  ##   ##  ',
    ];
    const bob = Math.floor(Math.sin(t * 0.004) * k * 0.45);
    for (let y = 0; y < rows.length; y++)
      for (let x = 0; x < 11; x++)
        if (rows[y][x] === '#') r(a + (x - 5.5) * k, b + (y - 4.5) * k + bob, k, k, hue);
    for (let dx of [-2.5, 2.5]) {
      r(a + dx * k - k, b - 0.5 * k + bob, k * 2, k * 2, '#18152d');
      if (t % 3800 > 145) r(a + dx * k - 0.5 * k, b - 0.5 * k + bob, k, k, '#fffff2');
      else r(a + dx * k - k, b - 0.5 * k + bob, k * 2, k, hue);
    }
    if (kind === 0) for (const dx of [-4.5, 3.5]) r(a + dx * k, b + 1.5 * k + bob, k, k, '#eb5c77');
    if (kind === 1) r(a - 4.5 * k, b - 0.6 * k + bob, 9 * k, 0.45 * k, '#e7d796');
    if (kind === 2) r(a - 5.5 * k, b - 2 * k + bob, 11 * k, k, '#de5e55');
  }
  function desktop(btn, folder, open) {
    const c = btn.querySelector('canvas'),
      ctx = c.getContext('2d');
    const saveKey = root.Arcade.file('roommate');
    const fill = (x, y, w, h, col) => {
      ctx.fillStyle = col;
      ctx.fillRect(x, y, w, h);
    };
    if (!ctx) return;
    let kind = 3,
      visible = true;
    function refresh() {
      let s;
      try {
        s = JSON.parse(localStorage.getItem(saveKey));
      } catch {}
      const active = typeof s?.choices === 'string' && /^[012]{0,6}$/.test(s.choices);
      kind = active ? nature(s.choices) : 3;
      const n = active ? s.choices.length : 0;
      folder.hidden = !active || !n;
      folder.textContent = chapters[n]?.[0] || 'postcard.dir';
      folder.title = 'A virtual folder left by your visitor';
      btn.title = active ? 'A ' + kinds[kind].toLowerCase() + ' visitor' : 'Something moved…';
      btn.style.bottom = (n % 2 ? 18 : 6) + '%';
    }
    function animate(t) {
      if (!document.hidden && visible) {
        ctx.clearRect(0, 0, c.width, c.height);
        face(fill, 32, 29, 5, hues[kind], t, kind);
      }
      setTimeout(() => requestAnimationFrame(animate), 110);
    }
    function peek(id) {
      remember(id);
      if (id !== 'roommate') {
        visible = true;
        btn.hidden = false;
        refresh();
      }
    }
    btn.hidden = false;
    btn.onclick = folder.onclick = open;
    window.addEventListener('storage', (e) => {
      if (e.key === saveKey || e.key === null) refresh();
    });
    refresh();
    setInterval(() => {
      if (btn.matches(':focus, :hover')) return;
      visible = !visible;
      btn.hidden = !visible;
    }, 15500);
    requestAnimationFrame(animate);
    return peek;
  }
  function roommate(u) {
    const { s, metrics, canvas, button, hotkeys, loop, say, guide, score } = u;
    const {
      c,
      point,
      rect: r,
      text,
      dot,
    } = canvas(
      'The visitor’s virtual folder. Read its clues and swap files to restore their order.',
      800,
      444,
    );
    let selected = -1,
      msg = '',
      fav = favorite();
    const n = () => s.choices.length,
      done = () => n() === 6;
    let current = design(s.round, Math.min(5, n()));
    const folder = () => current;
    const order = () => (s.order ? [...s.order].map(Number) : folder().initial.slice());
    const solved = () => folder().rules.every((rule) => fits(rule, order()));
    const matches = () => folder().rules.map((rule) => fits(rule, order()));
    const pages = ['Offer tea', 'Ask why', 'Chase it'];
    const slots = [0, 1, 2, 3].map((i) => button('', () => pick(i)));
    const replies = pages.map((label, i) => button(label, () => answer(i)));
    const tip = button('Hint', () => {
      if (done() || solved()) return;
      const f = folder();
      const target = all.find((a) => f.rules.every((r) => fits(r, a))),
        i = order().findIndex((v, j) => v !== target[j]);
      msg = 'Try moving ' + f.filesHere[target[i]] + ' to slot ' + (i + 1) + '.';
      update();
    });
    const reset = button('Shuffle back', () => {
      if (done()) return;
      selected = -1;
      s.order = '';
      msg = '';
      update();
    });
    const anew = button('Another visit', () => {
      if (!done()) return;
      s.round = (s.round + 1) % 24;
      s.order = '';
      s.choices = '';
      selected = -1;
      msg = '';
      update();
    });
    const memory = button('', () => {
      try {
        if (counts()) localStorage.removeItem(key);
        else localStorage.setItem(key, JSON.stringify(apps.map(() => 0)));
        msg = counts()
          ? 'Only m190 OS app launch counts are remembered on this device.'
          : 'Virtual app counts forgotten.';
      } catch {
        msg = 'This browser blocked app memory.';
      }
      update();
    });
    function pick(i) {
      if (done() || solved() || i < 0 || i > 3) return;
      msg = '';
      if (selected === -1) selected = i;
      else {
        const a = order();
        [a[i], a[selected]] = [a[selected], a[i]];
        s.order = a.join('');
        selected = -1;
      }
      update();
    }
    function answer(i) {
      if (done() || !solved()) return;
      s.choices += i;
      s.order = '';
      selected = -1;
      msg = '';
      if (done()) s.endings |= 1 << nature(s.choices);
      update();
    }
    function update() {
      current = design(s.round, Math.min(5, n()));
      fav = favorite();
      const f = folder(),
        kind = nature(s.choices),
        ok = solved(),
        earned = titles.filter((_, i) => s.endings & (1 << i)).length;
      metrics(
        ['Folder', Math.min(6, n() + 1) + ' / 6'],
        ['Mood', kinds[kind]],
        ['Clues', done() ? '✓' : matches().filter(Boolean).length + ' / ' + f.rules.length],
        ['Endings', earned + ' / 4'],
      );
      slots.forEach((b, i) => {
        b.hidden = done() || ok;
        b.textContent = i + 1 + ' · ' + f.filesHere[order()[i]];
        b.setAttribute('aria-pressed', i === selected);
      });
      replies.forEach((b) => (b.hidden = done() || !ok));
      anew.hidden = !done();
      tip.hidden = reset.hidden = done() || ok;
      memory.textContent = counts() ? 'Forget app counts' : 'Remember OS apps';
      say(
        msg ||
          (done()
            ? endings[kind]
            : ok
              ? 'The folder opens. ' + f.story + ' ' + secret() + ' How do you respond?'
              : selected < 0
                ? 'Pick two files to swap them. Every clue must turn green.'
                : 'Swap ' + f.filesHere[order()[selected]] + ' with another file.'),
      );
      score(earned);
    }
    hotkeys(
      Object.fromEntries(
        [0, 1, 2, 3].map((i) => [
          String(i + 1),
          () => {
            if (solved()) {
              if (i < 3) answer(i);
            } else pick(i);
          },
        ]),
      ),
    );
    c.onpointerdown = (e) => {
      const [x, y] = point(e);
      if (y >= 326 && y < 435) pick(Math.floor(x / 200));
    };
    window.addEventListener('storage', (e) => {
      if (e.key === key) update();
    });
    guide(
      'Your visitor leaves six fictional folders behind m190 OS windows. Restore each file order by swapping pairs (1–4), then respond (1–3). Its personality follows your most frequent response. A tie gives a fourth ending. You can play here or find the creature in m190 OS. Remember OS apps optionally stores virtual app launch counts locally. Forget app counts turns it off and clears them.',
    );
    const ink = '#19192e',
      cream = '#fff8df',
      gold = '#ffda8a',
      mint = '#aef2bc';
    function draw(dt, t) {
      const f = folder(),
        kind = nature(s.choices),
        ok = solved();
      r(0, 0, 800, 444, ink);
      r(0, 0, 800, 52, '#3a355a');
      for (let j = 0; j < 3; j++) dot(26 + j * 23, 26, 6, [gold, mint, '#ff9890'][j]);
      text(done() ? 'postcard.dir' : f.label, 104, 27, 23, cream, 'left');
      text(fav, 780, 27, 18, gold, 'right');
      r(14, 67, 218, 244, '#292646');
      for (let j = 0; j < 28; j++) r(24 + ((j * 103) % 192), 79 + ((j * 47) % 184), 3, 3, '#ffffff55');
      face(r, 124, 171, 13, hues[kind], t, kind);
      if (done() && kind === 3) face(r, 199, 221, 5, cream, t + 850, kind);
      text(kinds[kind], 123, 276, 23, hues[kind]);
      if (done()) {
        text('END 0' + (kind + 1) + '   /   ' + titles[kind], 260, 102, 26, gold, 'left');
        titles.forEach((name, i) =>
          text(
            s.endings & (1 << i) ? '★  ' + name : '◇  ???',
            260,
            153 + 39 * i,
            22,
            s.endings & (1 << i) ? mint : cream,
            'left',
          ),
        );
        text('A new visit brings different files and clues.', 400, 378, 24, cream);
        return;
      }
      if (ok) {
        text('FOLDER RESTORED', 265, 105, 24, mint, 'left');
        const words = f.story.split(' ');
        let line = '',
          y = 165;
        for (const word of words) {
          if ((line + word).length > 31) {
            text(line, 265, y, 24, cream, 'left');
            line = '';
            y += 35;
          }
          line += word + ' ';
        }
        text(line, 265, y, 24, cream, 'left');
      } else {
        const results = matches();
        f.rules.forEach((rule, i) => {
          const y = 89 + i * 46;
          r(246, y - 17, 535, 39, results[i] ? '#214844' : '#302e4e');
          text(
            (results[i] ? '✓ ' : '· ') + describe(rule, f.filesHere),
            257,
            y + 3,
            20,
            results[i] ? mint : cream,
            'left',
          );
        });
      }
      order().forEach((file, i) => {
        const x = i * 200 + 12,
          color = i === selected ? gold : ok ? mint : '#c4c0fa';
        r(x + 7, 326, 84, 18, color);
        r(x, 337, 176, 88, color);
        r(x + 7, 346, 162, 70, '#2a2947');
        text(String(i + 1), x + 23, 364, 19, color);
        text(f.filesHere[file], x + 88, 384, 28, cream);
      });
    }
    update();
    loop(draw);
  }
  if (typeof module !== 'undefined')
    module.exports = { roommate, design, all, describe, fits, nature, counts, remember, favorite };
  else {
    root.Roommate = { desktop };
    if (root.Cabinets) root.Cabinets.games.roommate = roommate;
  }
})(globalThis);
