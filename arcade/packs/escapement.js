(function (root) {
  'use strict';
  // Each stage couples two pulleys. The right pulley shares its shaft
  // with the left pulley in the following stage.
  const levels = [
    { fixed: [], cross: [], goals: [-6, -18], b: [6, 6, 3, 2, 1, 0] },
    { fixed: [], cross: [0], goals: [-24, 24], b: [2, 2, 8, 4, 1, 1] },
    { fixed: [], cross: [1], goals: [32, 24], b: [6, 8, 3, 8, 0, 0] },
    { fixed: [0], cross: [0], goals: [24, -36], b: [8, 2, 4, 3, 1, 1] },
    { fixed: [5], cross: [0, 1, 2], goals: [-6, 9, -9], b: [6, 4, 2, 3, 4, 3, 1, 1, 0] },
    { fixed: [3], cross: [0, 1, 2], goals: [32, 0, -16], b: [4, 8, 2, 4, 4, 3, 1, 0, 0] },
    { fixed: [1], cross: [0, 1, 2], goals: [0, -9, -3], b: [3, 4, 6, 2, 4, 4, 0, 1, 1] },
    { fixed: [5], cross: [0, 1, 2], goals: [-18, 0, -48], b: [4, 4, 2, 8, 3, 3, 1, 1, 0] },
    { fixed: [0, 3], cross: [0, 1, 2], goals: [0, -32, -48], b: [4, 3, 6, 2, 2, 8, 1, 1, 1] },
    { fixed: [2, 5], cross: [0, 1, 2], goals: [-6, 0, -24], b: [8, 6, 6, 2, 4, 2, 0, 0, 1] },
    {
      fixed: [3, 7],
      cross: [0, 2, 3],
      goals: [-32, 0, -24, 24],
      b: [3, 4, 8, 4, 2, 6, 3, 3, 1, 1, 1, 0],
    },
    { fixed: [3, 4], cross: [0, 2, 3], goals: [12, -12, 0, 9], b: [3, 4, 8, 8, 6, 2, 6, 2, 1, 1, 0, 0] },
    {
      fixed: [3, 6],
      cross: [0, 2, 3],
      goals: [0, 12, -48, 48],
      b: [2, 8, 2, 8, 2, 3, 3, 8, 0, 0, 0, 0],
    },
    {
      fixed: [2, 7],
      cross: [0, 2, 3],
      goals: [6, 0, -32, -32],
      b: [4, 4, 8, 3, 3, 8, 2, 3, 1, 0, 0, 1],
    },
  ];
  const names = [
    'Pocket',
    'Sundial',
    'Harbor',
    'Abbey',
    'Marble',
    'Station',
    'Copper',
    'Tower',
    'Cuckoo',
    'Astral',
    'Falcon',
    'Orbit',
    'Orrery',
    'Midnight',
  ];
  function calc(l, b) {
    let speed = 12;
    const rates = [],
      errors = [];
    for (let j = 0; j < l.goals.length; j++) {
      const a = b[2 * j],
        c = b[2 * j + 1];
      speed *= (a / c) * (b[2 * l.goals.length + j] ? -1 : 1);
      rates.push(speed);
      errors.push(!!l.goals[j] && Math.abs(l.goals[j] - speed) > 1e-6);
    }
    return { rates, errors, won: !errors.some(Boolean) };
  }
  function moves(l) {
    const n = l.goals.length,
      result = [];
    for (let i = 0; i < n * 2; i++)
      for (let j = i + 1; j < n * 2; j++)
        if (!l.fixed.includes(i) && !l.fixed.includes(j)) result.push(i * 10 + j);
    for (let i = 0; i < n; i++) if (l.cross.includes(i)) result.push(80 + i);
    return result;
  }
  function change(b, m) {
    const a = b.slice();
    if (m >= 80) a[(a.length * 2) / 3 + m - 80] ^= 1;
    else {
      const i = Math.floor(m / 10),
        j = m % 10;
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }
  function replay(l, log) {
    const legal = moves(l);
    return log.reduce((b, m) => (legal.includes(m) ? change(b, m) : b), l.b);
  }
  function solve(l, b = l.b) {
    const pool = moves(l),
      seen = new Set([b.join('')]),
      q = [{ v: b, path: [] }];
    for (let k = 0; k < q.length; k++) {
      const { v, path } = q[k];
      if (calc(l, v).won) return path;
      for (const m of pool) {
        const w = change(v, m),
          key = w.join('');
        if (seen.has(key)) continue;
        seen.add(key);
        q.push({ v: w, path: [...path, m] });
      }
    }
  }
  function escapement(u) {
    const { s, metrics, button, say, score, hotkeys, canvas, guide, loop } = u;
    const { rect, text, dot, line, point, c, ctx, bg } = canvas(
      'Pulley workshop. Tap two wheels to swap them or the middle of a belt to cross it.',
      760,
      548,
    );
    const ink = '#211d32',
      gold = '#ffd26e',
      mint = '#80f4c8',
      white = '#fff1d6',
      red = '#ff9683';
    let l,
      b,
      r,
      sel,
      par,
      tip,
      angles,
      display,
      elapsed = 0;
    const log = () => s.logs[s.page],
      n = () => l.goals.length,
      usable = (i) => i < n() * 2 && !l.fixed.includes(i);
    const x = (i) => [102, 346][(i % 2) ^ (Math.floor(i / 2) % 2)],
      y = (i) => 62 + Math.floor((462 / n()) * (Math.floor(i / 2) + 0.5));
    const label = (i) => String.fromCharCode(65 + i),
      rad = (v) => 18 + v * 2.6;
    function rate(v) {
      for (let d = 1; d <= 4096; d++) {
        const a = Math.round(v * d);
        if (Math.abs(v * d - a) < 1e-6) return (a > 0 ? '+' : '') + a + (d === 1 ? '' : '/' + d);
      }
      return v.toFixed(3);
    }
    function draw() {
      bg('#242237');
      rect(15, 11, 730, 45, '#41304b');
      text(names[s.page], 32, 34, 24, gold, 'left');
      text('IN +12', 311, 34, 23, white);
      text('RPM', 506, 34, 22, white);
      text('GOAL', 671, 34, 22, mint);
      for (let i = 2; i < n() * 2; i += 2) line(x(i), y(i - 1), x(i), y(i), '#ae8d7a', 9);
      for (let i = 0; i < n(); i++) {
        const a = i * 2,
          j = a + 1,
          cy = y(a),
          cross = b[2 * n() + i],
          free = l.cross.includes(i);
        const ax = x(a),
          bx = x(j),
          ra = rad(b[a]),
          rb = rad(b[j]);
        for (const side of [-1, 1]) {
          const sy = cy + side * ra,
            ey = cy + side * rb * (cross ? -1 : 1);
          line(ax, sy, bx, ey, ink, 13);
          line(ax, sy, bx, ey, free ? gold : '#887887', 5);
        }
        const rateText = display[i];
        const col = !l.goals[i] ? white : r.errors[i] ? red : mint;
        rect(419, cy - 41, 315, 82, '#161a2f');
        rect(422, cy - 38, 6, 76, col);
        text(rateText, 510, cy, Math.min(29, Math.floor(230 / rateText.length)), col);
        text(l.goals[i] ? rate(l.goals[i]) : 'Free', 673, cy, 28, l.goals[i] ? mint : '#cbbccd');
        if (!r.errors[i] && l.goals[i]) text('✓', 605, cy, 24, mint);
        rect(169, cy - 22, 110, 44, tip === 80 + i ? gold : ink);
        text(
          (free ? '' : '• ') + (cross ? 'Cross' : 'Open'),
          224,
          cy,
          22,
          tip === 80 + i ? ink : free ? gold : '#c7b9c9',
        );
        for (const k of [a, j]) {
          const cx = x(k),
            ry = rad(b[k]),
            fixed = !usable(k);
          const bright =
            sel === k || (tip !== null && tip < 80 && [Math.floor(tip / 10), tip % 10].includes(k));
          const col = bright ? mint : fixed ? '#a695ac' : gold;
          dot(cx, cy, ry + 9, ink);
          dot(cx, cy, ry + 5, col);
          dot(cx, cy, ry, '#834e45');
          for (let f = 0; f < 8; f++) {
            const p = angles[k] + (f * Math.PI) / 4;
            line(cx, cy, cx + Math.cos(p) * ry, cy + Math.sin(p) * ry, f === 0 ? white : '#b67d58', 5);
          }
          dot(cx, cy, 18, ink);
          text(b[k], cx, cy, 25, white);
          text(fixed ? '•' : label(k), cx === 102 ? 32 : 399, cy, 26, col);
        }
      }
      if (r.won) {
        rect(142, 242, 476, 63, ink);
        text(log().length === par ? 'PERFECT TIME' : 'CLOCK RESTORED', 380, 274, 30, mint);
      }
    }
    function view(msg, count = 0) {
      r = calc(l, b);
      display = r.rates.map(rate);
      if (r.won) s.best[s.page] = Math.min(s.best[s.page] || Infinity, log().length);
      metrics(
        ['Clock', s.page + 1 + '/14'],
        ['Moves', log().length],
        ['Par', par],
        ['Best', s.best[s.page] || '—'],
      );
      undo.disabled = !log().length;
      hint.disabled = r.won;
      pause.textContent = s.still ? 'Run clock' : 'Stop motion';
      belts.forEach((v, i) => {
        v.hidden = i >= n() || !l.cross.includes(i);
        v.disabled = r.won;
      });
      say(
        msg ||
          (r.won
            ? 'All hands on time. Try the next clock.'
            : log().length >= 150
              ? 'The workbench is full. Undo or reset.'
              : sel === null
                ? 'Swap wheels to match every goal. Each row feeds the next. Dots mark fixed parts.'
                : 'Wheel ' +
                  label(sel) +
                  ' selected. Choose a second wheel to swap or tap again to cancel.'),
      );
      score(s.best.filter(Boolean).length, count);
      draw();
    }
    function load() {
      l = levels[s.page];
      s.logs[s.page] = log().filter((m) => moves(l).includes(m));
      b = replay(l, log());
      par = solve(l).length;
      sel = tip = null;
      angles = Array(2 * n()).fill(0);
      view();
    }
    function apply(m) {
      if (r.won || log().length >= 150 || !moves(l).includes(m)) return;
      b = change(b, m);
      log().push(m);
      sel = tip = null;
      view('', 1);
    }
    function choose(i) {
      if (r.won || !usable(i)) return;
      tip = null;
      if (sel === null || i === sel) {
        sel = sel === null ? i : null;
        return view();
      }
      if (b[sel] === b[i]) {
        sel = i;
        return view('Those wheels are the same size. Choose another wheel.');
      }
      apply(10 * Math.min(i, sel) + Math.max(i, sel));
    }
    function advise() {
      if (r.won) return;
      const p = solve(l, b);
      tip = p[0];
      sel = null;
      view(
        (tip >= 80
          ? 'Flip belt ' + (tip - 79)
          : 'Swap ' + label(Math.floor(tip / 10)) + ' and ' + label(tip % 10)) +
          '. Shortest finish from here takes ' +
          p.length +
          ' move' +
          (p.length === 1 ? '' : 's') +
          '.',
      );
    }
    function back() {
      if (!log().length) return;
      b = change(b, log().pop());
      sel = tip = null;
      view();
    }
    const page = (i) => () => {
      s.page = (s.page + i + 14) % 14;
      load();
    };
    function toggle() {
      s.still = !s.still;
      view();
    }
    const undo = button('Undo', back),
      hint = button('Hint', advise),
      pause = button('', toggle);
    const belts = Array.from({ length: 4 }, (_, i) => button('Belt ' + (i + 1), () => apply(80 + i)));
    button('Reset clock', () => {
      s.logs[s.page] = [];
      load();
    });
    button('Previous', page(-1));
    button('Next clock', page(1));
    const keys = { z: back, q: advise, n: page(1), p: page(-1), m: toggle };
    for (let i = 0; i < 8; i++) keys[label(i).toLowerCase()] = () => choose(i);
    for (let i = 0; i < 4; i++) keys[i + 1] = () => apply(80 + i);
    hotkeys(keys);
    c.onpointerdown = (e) => {
      const [px, py] = point(e);
      for (let i = 0; i < 2 * n(); i++) if (Math.hypot(px - x(i), py - y(i)) <= 55) return choose(i);
      for (let j = 0; j < n(); j++)
        if (Math.abs(px - 224) < 64 && Math.abs(py - y(2 * j)) < 53) return apply(80 + j);
    };
    loop((dt) => {
      if (s.still) return;
      elapsed += dt;
      for (let i = 0; i < angles.length; i++)
        angles[i] += (dt * Math.PI * (i === 0 ? 12 : r.rates[Math.floor((i - 1) / 2)])) / 30;
      if (elapsed >= 1 / 30) {
        elapsed = 0;
        draw();
      }
    });
    guide(
      'Start at +12 RPM. Read each row in letter order, first A to B, then C to D. Multiply incoming speed by the first size and divide by the second. A crossed belt flips the sign. Free rows feed the next row with no goal of their own. Tap two wheels or press their letters to swap. Tap the belt label or 1–4 to flip it. Dots are locked. Q hints, Z undoes, M stops motion, N/P switch clocks.',
    );
    load();
  }
  if (typeof module !== 'undefined')
    module.exports = { escapement, levels, calc, change, moves, replay, solve };
  else root.Cabinets.games.escapement = escapement;
})(globalThis);
