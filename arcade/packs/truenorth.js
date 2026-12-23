(function (root) {
  'use strict';
  const directions = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
  const x = (p) => p % 8,
    y = (p) => Math.floor(p / 8),
    pos = (p) => 'ABCDEFGH'[x(p)] + (y(p % 64) + 1);
  function bearing(a, b) {
    return (8 + Math.round((Math.atan2(x(b) - x(a), y(a) - y(b)) * 4) / Math.PI)) % 8;
  }
  const range = (a, b) => Math.round(Math.hypot(x(b) - x(a), y(b) - y(a)));
  const sites = ['Peak', 'Pine', 'Fort', 'Mill', 'Pool'];
  function read(f, p) {
    const [spot, face] = [p % 64, Math.floor(p / 64)];
    return f.logs.map(([a, mode]) => {
      const n = f.sites[a];
      return mode === 0
        ? (bearing(spot, n) - face + 8) % 8
        : mode === 1
          ? range(spot, n)
          : mode === 2
            ? bearing(n, spot)
            : (bearing(spot, n) - bearing(spot, f.sites[mode - 3]) + 8) % 8;
    });
  }
  function test(f, p) {
    const obs = read(f, p);
    return obs.map((v, i) => v === f.logs[i][2]);
  }
  function candidates(f, skip = -1) {
    let out = [];
    for (let p = 0; p < (f.lost ? 512 : 64); p++) {
      if (!f.sites.includes(p % 64) && test(f, p).every((v, i) => v || i === skip)) out.push(p);
    }
    return out;
  }

  const maps = [
    [
      false,
      [35, 22, 59, 5, 47],
      [
        [0, 0, 5],
        [1, 0, 1],
        [2, 0, 4],
      ],
    ],
    [
      false,
      [39, 33, 3, 50, 55],
      [
        [0, 1, 3],
        [1, 1, 6],
        [2, 0, 7],
      ],
    ],
    [
      false,
      [37, 6, 26, 61, 1],
      [
        [0, 1, 1],
        [1, 0, 0],
        [2, 0, 7],
        [3, 0, 4],
      ],
    ],
    [
      false,
      [42, 27, 5, 39, 7],
      [
        [0, 1, 4],
        [1, 1, 4],
        [2, 1, 7],
      ],
    ],
    [
      false,
      [11, 44, 7, 13, 25],
      [
        [0, 6, 7],
        [1, 1, 2],
        [2, 0, 1],
        [3, 0, 0],
      ],
    ],
    [
      false,
      [61, 2, 6, 20, 55],
      [
        [0, 7, 1],
        [1, 2, 4],
        [2, 1, 7],
        [3, 0, 1],
      ],
    ],
    [
      false,
      [2, 55, 26, 30, 7],
      [
        [0, 5, 2],
        [1, 7, 2],
        [2, 0, 5],
        [3, 1, 3],
      ],
    ],
    [
      false,
      [28, 44, 16, 41, 30],
      [
        [0, 5, 7],
        [1, 6, 7],
        [2, 4, 1],
        [3, 1, 6],
      ],
    ],
    [
      true,
      [32, 10, 31, 14, 54],
      [
        [0, 0, 5],
        [1, 0, 7],
        [2, 2, 6],
        [3, 1, 5],
      ],
    ],
    [
      true,
      [62, 8, 2, 24, 31],
      [
        [0, 0, 1],
        [1, 0, 3],
        [2, 0, 4],
        [3, 2, 1],
      ],
    ],
    [
      true,
      [0, 29, 48, 13, 54],
      [
        [0, 0, 5],
        [1, 1, 2],
        [2, 0, 3],
        [3, 0, 5],
      ],
    ],
    [
      true,
      [52, 42, 38, 10, 28],
      [
        [0, 1, 4],
        [1, 0, 2],
        [2, 0, 2],
        [3, 0, 1],
        [4, 0, 2],
      ],
    ],
    [
      true,
      [60, 49, 38, 25, 11],
      [
        [0, 6, 7],
        [1, 0, 0],
        [2, 0, 7],
        [3, 0, 1],
        [4, 2, 2],
      ],
    ],
    [
      true,
      [63, 57, 10, 14, 20],
      [
        [0, 2, 7],
        [1, 1, 5],
        [2, 2, 3],
        [3, 0, 6],
        [4, 0, 6],
      ],
    ],
    [
      true,
      [9, 34, 60, 15, 31],
      [
        [0, 4, 1],
        [1, 5, 1],
        [2, 0, 3],
        [3, 0, 2],
        [4, 0, 2],
      ],
    ],
    [
      true,
      [2, 25, 29, 12, 8],
      [
        [0, 0, 3],
        [1, 0, 3],
        [2, 6, 1],
        [3, 2, 5],
        [4, 0, 3],
      ],
    ],
  ].map(([lost, sites, logs]) => ({ lost, sites, logs }));
  const notes = [
    'Found Mara’s survey flag. The date on it is tomorrow.',
    'Her boot prints cross the lake. The water froze just long enough.',
    'A fire still burns here. Someone left a second mug for me.',
    'Her logbook ends with a drawing of two north stars.',
    'A compass hangs from a pine. Its needle points toward the ground.',
    'There is a trail under the moss. It matches the path I took yesterday.',
    'Mara left a mirror in the fort. I saw her wave from the other side.',
    'A gust tore the north arrow off every chart in the tent.',
    'The scout’s bearings now depend on where she was facing.',
    'Two trails turn into one. For the first time I can hear her boots.',
    'The old mill turns backward. The river is carrying snow uphill.',
    'A scrap of paper says “Stop following me. Find where I began.”',
    'My old campsite. Her name is sewn into my pack.',
    'The two stars merge as the morning fog lifts.',
    'I hear someone calling my name from tomorrow’s campsite.',
    'Mara is here. She hands me the survey flag and asks me to plant it yesterday.',
  ];
  const match = (f, p) =>
    !f.sites.includes(p % 64) && p < (f.lost ? 512 : 64) && test(f, p).every(Boolean);
  const clock = ['ahead', 'front R', 'right', 'back R', 'behind', 'back L', 'left', 'front L'];
  function clue(f, [a, m, v]) {
    const b = sites[a];
    if (!m) return b + ' ' + (f.lost ? clock[v] : directions[v]);
    if (m === 1) return b + ' ' + v + ' km';
    if (m === 2) return directions[v] + ' of ' + b;
    return sites[m - 3] + '→' + b + ' +' + v;
  }
  function truenorth(u) {
    const { s, canvas, metrics, button, hotkeys, guide, score, say } = u;
    const { c, ctx, rect, text, dot, line, point } = canvas('Two North Stars', 820, 562);
    const dark = '#193e42',
      ink = '#132f37',
      cream = '#f6e5bc',
      gold = '#ffd175',
      mint = '#9df0cd',
      rust = '#bd4937';
    let f,
      filter = -1,
      msg = '',
      checked = false;
    const fix = () => s.fixes[s.page],
      spot = () => fix() % 64,
      face = () => Math.floor(fix() / 64),
      done = () => !!s.solved[s.page];
    const xy = (p) => [60 + x(p) * 60, 83 + y(p) * 60];
    function icon(k, a, b) {
      dot(a, b, 24, ink);
      if (k === 0) {
        for (let i = 0; i < 8; i++)
          rect(a - 2 - i * 2, b - 15 + i * 4, 4 + i * 4, 4, i < 3 ? cream : gold);
      } else if (k === 1) {
        rect(a - 3, b - 3, 6, 21, cream);
        for (let i = 0; i < 3; i++) rect(a - 7 - i * 4, b - 15 + i * 7, 14 + i * 8, 8, mint);
      } else if (k === 2) {
        rect(a - 14, b - 6, 28, 21, cream);
        for (let i = -1; i <= 1; i++) rect(a - 4 + 10 * i, b - 12, 8, 8, cream);
        rect(a - 4, b + 4, 8, 12, ink);
      } else if (k === 3) {
        line(a, b, a, b + 19, cream, 5);
        for (let i of [-1, 1]) line(a - 12, b - 12 * i, a + 12, b + 12 * i, gold, 6);
        dot(a, b, 6, cream);
      } else {
        for (let i = -1; i <= 1; i++) line(a - 14, b + i * 9, a + 14, b + i * 9, '#82d9f6', 5);
      }
    }
    function draw() {
      rect(0, 0, 820, 562, ink);
      text(s.page + 1 + '/16   ' + pos(spot()), 20, 26, 25, cream, 'left');
      text('Facing ' + directions[face()], 500, 26, 24, gold, 'right');
      for (let p = 0; p < 64; p++) {
        const [a, b] = xy(p),
          k = f.sites.indexOf(p);
        const on = filter >= 0 && test(f, p + face() * 64)[filter] && k < 0;
        rect(a - 29, b - 29, 59, 59, on ? mint : p % 3 === 0 ? '#dcca9f' : '#ecdcb9');
        if (!x(p)) text(1 + y(p), 14, b, 20, cream);
        if (y(p) === 7) text(pos(p)[0], a, 547, 20, cream);
        if (k >= 0) icon(k, a, b);
        if (on) dot(a, b, 6, dark);
        if (p === spot()) {
          if (k >= 0) {
            rect(a - 29, b - 29, 58, 6, rust);
            rect(a - 29, b + 23, 58, 6, rust);
          } else {
            dot(a, b, 23, done() ? dark : rust);
            ctx.save();
            ctx.translate(a, b);
            ctx.rotate((face() * Math.PI) / 4);
            line(0, -14, 0, 14, cream, 5);
            line(0, -14, -10, -2, cream, 5);
            line(0, -14, 10, -2, cream, 5);
            ctx.restore();
          }
        }
      }
      text('FIELD LOG', 661, 26, 25, cream);
      for (let i = 0; i < 5; i++) {
        const y = 55 + i * 65;
        rect(526, y, 280, 58, filter === i ? mint : dark);
        const a = f.logs[i];
        if (!a) continue;
        const ok = done() || checked;
        text(i + 1, 545, y + 29, 20, filter === i ? ink : gold);
        text(clue(f, a), 563, y + 29, 23, filter === i ? ink : cream, 'left');
        if (ok) text(test(f, fix())[i] ? '✓' : '×', 785, y + 29, 28, filter === i ? ink : gold);
      }
      sites.forEach((v, k) => {
        const a = 558 + 140 * (k % 2),
          b = 410 + 55 * Math.floor(k / 2);
        icon(k, a, b);
        text(v, a + 28, b, 21, cream, 'left');
      });
      text('N ↑', 732, 523, 24, gold);
    }
    function update(n = 0) {
      const p = fix(),
        count = s.stamps.reduce((a, b) => a + b, 0);
      metrics(
        ['Camp', pos(p)],
        ['Heading', directions[face()]],
        ['Tries', s.errors[s.page]],
        ['Stars', count + '/48'],
      );
      rotate.disabled = back.disabled = done() || !f.lost;
      submit.disabled = done() || f.sites.includes(spot());
      retry.disabled = !done() || s.stamps[s.page] === 3;
      for (let i = 0; i < 5; i++) {
        const b = buttons[i];
        b.hidden = i >= f.logs.length;
        b.disabled = b.hidden;
        b.textContent = (filter === i ? 'Hide ' : 'Plot ') + (i + 1);
      }
      const message = done()
        ? notes[s.page] + '  ★' + s.stamps[s.page]
        : msg ||
          (filter >= 0
            ? 'Green squares fit ' + clue(f, f.logs[filter]) + ' at this heading.'
            : f.sites.includes(spot())
              ? 'The camp cannot be on a landmark.'
              : f.lost
                ? 'Find both camp and heading. Q/E turn 45°. Plot a clue to see where it fits.'
                : 'Where is Mara? Tap a square, then confirm. Plot a clue to see its possible camps.');
      say(message);
      c.setAttribute(
        'aria-label',
        'Survey ' +
          (s.page + 1) +
          '. ' +
          message +
          ' ' +
          pos(p) +
          ' facing ' +
          directions[face()] +
          '. ' +
          sites.map((a, i) => a + ' ' + pos(f.sites[i])).join(', ') +
          '. ' +
          f.logs
            .map((v, i) => i + 1 + ' ' + clue(f, v) + (checked ? (test(f, p)[i] ? ' yes' : ' no') : ''))
            .join('. '),
      );
      draw();
      score(count, n);
    }
    function open(d) {
      s.page = (s.page + 16 + d) % 16;
      f = maps[s.page];
      filter = -1;
      msg = '';
      checked = false;
      update();
    }
    function place(p) {
      if (done()) return;
      s.fixes[s.page] = p;
      msg = '';
      checked = false;
      update();
    }
    function turn(d) {
      if (f.lost) place(spot() + 64 * ((face() + 8 + d) % 8));
    }
    function step(dx, dy) {
      place(((x(spot()) + dx + 8) % 8) + 8 * ((y(spot()) + dy + 8) % 8) + 64 * face());
    }
    function plot(i) {
      if (!f.logs[i]) return;
      filter = filter === i ? -1 : i;
      msg = '';
      checked = false;
      update();
    }
    const submit = button('Confirm', () => {
      if (match(f, fix())) {
        s.solved[s.page] = 1;
        s.stamps[s.page] = Math.max(s.stamps[s.page], 3 - s.errors[s.page]);
        filter = -1;
      } else {
        s.errors[s.page] = Math.min(2, s.errors[s.page] + 1);
        checked = true;
        const bad = test(f, fix())
          .map((v, i) => (v ? 0 : i + 1))
          .filter(Boolean);
        msg =
          'Check ' +
          bad.join(', ') +
          '. ' +
          (f.lost ? 'Turn your heading or move camp.' : 'Move camp and try again.');
      }
      update(1);
    });
    const back = button('↶ 45°', () => turn(-1)),
      rotate = button('↷ 45°', () => turn(1));
    const map = {},
      buttons = sites.map((_, i) => {
        map[i + 1] = () => plot(i);
        return button('', map[i + 1]);
      });
    const retry = button('Retry for stars', () => {
      s.solved[s.page] = s.errors[s.page] = 0;
      s.fixes[s.page] = 0;
      open(0);
    });
    button('Previous', () => open(-1));
    button('Next map', () => open(1));
    hotkeys({
      ...map,
      ArrowRight: () => step(1, 0),
      ArrowLeft: () => step(-1, 0),
      ArrowUp: () => step(0, -1),
      ArrowDown: () => step(0, 1),
      q: () => turn(-1),
      e: () => turn(1),
      Enter: () => submit.click(),
      r: () => retry.click(),
      j: () => open(-1),
      n: () => open(1),
    });
    c.onpointerdown = (e) => {
      const [a, b] = point(e);
      if (a >= 30 && a < 510 && b >= 53 && b < 533)
        place(Math.floor((a - 30) / 60) + 8 * Math.floor((b - 53) / 60) + 64 * face());
      if (a >= 526 && b >= 55 && b < 380) plot(Math.floor((b - 55) / 65));
    };
    guide(
      'Tap a camp or use arrows. Enter confirms. Each incorrect fix costs a star, down to one. Tap a clue (1–5) to plot its region for free. Peak SW means the peak is southwest of you. SW of Peak means you are southwest of it. Distances round to the nearest km. Pine→Mill +2 means turn clockwise two 45° steps from the direction of the pine to face the mill. In maps 9–16, front and back depend on your heading (Q/E). North stays up. J/N change maps, R retries for stars.',
    );
    maps.forEach((g, i) => {
      if (!g.lost) s.fixes[i] %= 64;
      if (!s.stamps[i] || !match(g, s.fixes[i])) s.solved[i] = 0;
    });
    open(0);
  }
  if (typeof module !== 'undefined')
    module.exports = { truenorth, maps, bearing, range, match, read, candidates, test };
  else root.Cabinets.games.truenorth = truenorth;
})(globalThis);
