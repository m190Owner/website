(function (root) {
  'use strict';
  const origin = [380, 408],
    N = 180,
    reach = 38;
  const distance = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
  const limits = [
    [0, 12],
    [0, 12],
    [0, 8],
    [0, 8],
    [0, 8],
  ];
  const angle = (a) => -180 + 5 * a[0];
  const bend = (t) => 80 + t * 10;
  const length = (a) => 620 + 40 * a[1];
  function arc(f, a) {
    let [x, y] = origin,
      theta = (angle(a) * Math.PI) / 180;
    const points = [origin],
      step = length(a) / N;
    for (let i = 0; i < N; i++) {
      const delta = (bend(a[2 + Math.floor(i / 60)]) * Math.PI) / (180 * 60);
      const drift = Math.sin((i * Math.PI) / N);
      const gust = f.breeze[Math.floor(i / 60)];
      x += (f.left ? 1 : -1) * step * Math.cos(theta + delta / 2) + (gust[0] / 60) * drift;
      y += step * Math.sin(theta + delta / 2) + (gust[1] / 60) * drift;
      theta += delta;
      points.push([x, y]);
    }
    return points;
  }
  function judge(f, a) {
    const path = arc(f, a);
    const hits = f.rings.map(() => -1),
      miss = f.rings.map(() => Infinity);
    let end = N,
      reason = '';
    for (let i = 0; i <= N; i++) {
      const p = path[i],
        [x, y] = p;
      if (x < 12 || x > 748 || y < 22 || y > 456) reason = 'Out of bounds';
      if (f.rocks.some(([u, v, r]) => distance(p, [u, v]) <= r + 9)) reason = 'Hit a rock';
      if (reason) {
        end = i;
        break;
      }
      f.rings.forEach((ring, j) => {
        const d = distance(p, ring);
        miss[j] = Math.min(miss[j], d);
        if (d <= 24 && hits[j] < 0) hits[j] = i;
      });
    }
    const gap = distance(path[end], origin);
    const count = hits.filter((t) => t >= 0).length;
    if (!reason && gap > reach) reason = 'Out of reach';
    if (!reason && count < f.rings.length) reason = 'Missed a ring';
    const points = reason
      ? 0
      : Math.max(1, 100 - Math.round(gap * 0.7 + (miss.reduce((x, y) => x + y, 0) / miss.length) * 1.3));
    return { path, hits, miss, end, reason, gap, count, points };
  }
  const bays = [
    [
      'Half moon',
      [
        [0, 0],
        [0, 0],
        [0, 0],
      ],
      [
        [250, 268],
        [507, 246],
      ],
      [],
      [0, 5, 4, 4, 4],
    ],
    [
      'Rockpool',
      [
        [0, 0],
        [0, 0],
        [0, 0],
      ],
      [
        [475, 359],
        [456, 200],
        [268, 254],
      ],
      [[380, 286, 54]],
      [0, 3, 4, 4, 4],
    ],
    [
      'Horseshoe',
      [
        [0, 0],
        [0, 0],
        [0, 0],
      ],
      [
        [323, 335],
        [496, 189],
        [493, 414],
      ],
      [
        [420, 317, 39],
        [250, 257, 38],
      ],
      [6, 4, 4, 4, 4],
    ],
    [
      'Red sail',
      [
        [35, 0],
        [0, 0],
        [30, -45],
      ],
      [
        [495, 303],
        [381, 130],
        [198, 280],
      ],
      [
        [400, 240, 42],
        [555, 210, 33],
      ],
      [2, 8, 5, 3, 4],
    ],
    [
      'Crescent',
      [
        [-80, 0],
        [-70, 0],
        [0, 15],
      ],
      [
        [301, 280],
        [471, 164],
        [476, 408],
      ],
      [
        [425, 267, 54],
        [216, 263, 37],
      ],
      [6, 6, 4, 1, 6],
    ],
    [
      'Pine inlet',
      [
        [40, 40],
        [50, 45],
        [0, -35],
      ],
      [
        [470, 332],
        [376, 133],
        [244, 195],
        [224, 384],
      ],
      [
        [330, 271, 49],
        [548, 347, 31],
        [211, 114, 34],
      ],
      [4, 9, 4, 2, 7],
    ],
    [
      'Salt flats',
      [
        [-100, -40],
        [85, 0],
        [110, 10],
      ],
      [
        [215, 304],
        [259, 106],
        [455, 183],
        [454, 347],
      ],
      [
        [317, 217, 43],
        [115, 192, 29],
        [340, 335, 29],
      ],
      [1, 6, 1, 8, 1],
    ],
    [
      'Cobalt',
      [
        [-105, 20],
        [0, 75],
        [35, 80],
      ],
      [
        [502, 336],
        [490, 170],
        [347, 111],
        [217, 329],
      ],
      [
        [305, 208, 26],
        [440, 293, 38],
        [579, 232, 32],
      ],
      [1, 9, 2, 4, 8],
    ],
    [
      'Kelp beds',
      [
        [100, -20],
        [96, 15],
        [45, 0],
      ],
      [
        [298, 347],
        [355, 174],
        [622, 293],
        [491, 421],
      ],
      [
        [410, 315, 41],
        [604, 111, 39],
        [222, 269, 37],
      ],
      [2, 7, 5, 8, 0],
    ],
    [
      'Westward',
      [
        [100, -100],
        [-60, 80],
        [80, 0],
      ],
      [
        [490, 315],
        [432, 78],
        [196, 178],
        [195, 350],
      ],
      [
        [334, 242, 51],
        [104, 302, 31],
        [585, 297, 35],
      ],
      [3, 9, 4, 3, 6],
    ],
    [
      'Typhoon',
      [
        [-100, 60],
        [160, -70],
        [110, -40],
      ],
      [
        [314, 389],
        [251, 277],
        [488, 213],
        [602, 333],
        [519, 422],
      ],
      [
        [418, 296, 41],
        [526, 134, 39],
        [182, 334, 36],
      ],
      [0, 8, 8, 6, 0],
    ],
    [
      'Sea glass',
      [
        [90, 0],
        [-140, 120],
        [-52, -26],
      ],
      [
        [505, 290],
        [541, 143],
        [390, 113],
        [188, 290],
        [265, 423],
      ],
      [
        [444, 243, 44],
        [289, 301, 50],
        [610, 221, 40],
      ],
      [5, 8, 0, 8, 4],
    ],
  ].map(([name, breeze, rings, rocks, guide], i) => ({
    name,
    breeze,
    rings,
    rocks,
    guide,
    left: i % 2 === 0,
    open: i < 3 ? 2 : 5,
  }));
  const stars = (n) => (n >= 90 ? 3 : n >= 75 ? 2 : n ? 1 : 0);
  const initial = () => [0, 0, 4, 4, 4];
  const clamp = (i, n) => Math.max(0, Math.min(limits[i][1], Math.round(n)));
  const labels = ['Aim', 'Power', 'Out', 'Bank', 'Home'];
  function advice(f, a) {
    const i = a.findIndex((v, i) => v !== f.guide[i]);
    return i < 0
      ? 'Try the throw now.'
      : labels[i] + ' · Try ' + setting(i, f.guide[i]) + ' for a gold route.';
  }
  function setting(i, n) {
    return i === 0 ? 5 * n + '°' : i === 1 ? n + 1 : bend(n) + '°';
  }
  function boomerang(u) {
    const { s, stage, el, button, canvas, say, metrics, score, guide, hotkeys, loop } = u;
    const { c, point, bg, rect, dot, line, text } = canvas(
      'Boomerang from above. Thread every yellow ring and land inside the white catch circle. Drag across the water to aim.',
      760,
      510,
    );
    const ink = '#101f39',
      cream = '#fff4da',
      gold = '#ffcd60',
      red = '#ff7a96',
      mint = '#8bffd9',
      purple = '#d4a0ff',
      colors = [mint, purple, '#ffac78'];
    const rack = el('div', stage);
    rack.style.cssText = 'display:flex;justify-content:center;gap:5px;flex-wrap:wrap;padding:6px';
    const caption = el('div', stage);
    caption.style.cssText = 'text-align:center;padding:5px;font-size:14px;color:#eee7ff';
    const current = () => s.plans[s.page];
    let f,
      selected = 1,
      run = null,
      watch = false,
      clock = 0,
      started = 0,
      shot,
      done = false,
      drag = null,
      ghost = false;
    const dials = labels.map((name, i) => {
      const div = el('div', rack);
      div.style.cssText = 'display:grid;grid-template-columns:39px 39px;gap:3px';
      const select = button(
        name,
        () => {
          selected = i;
          show();
        },
        div,
      );
      select.style.cssText = 'grid-column:span 2;padding:7px 2px;min-height:39px;font-size:13px';
      const less = button('−', () => change(i, -1), div),
        more = button('+', () => change(i, 1), div);
      for (const b of [less, more]) {
        b.style.cssText = 'padding:3px;min-height:37px;font-size:20px;touch-action:manipulation';
        b.setAttribute('aria-label', (b === less ? 'Decrease ' : 'Increase ') + name);
      }
      return { div, select, less, more };
    });
    function draw(t) {
      bg('#124365');
      for (let i = 0; i < 85; i++) {
        const x = (i * 211) % 760,
          y = 49 + ((i * 131) % 401);
        line(x, y, x + 9, y - 2, '#61dec947', 2);
        line(x + 9, y - 2, x + 15, y, '#61dec947', 2);
      }
      for (const [x, y, r] of f.rocks) {
        dot(x, y, r + 4, '#5bc7c0');
        dot(x, y, r, '#222744');
        dot(x, y - 3, r * 0.86, '#776883');
        dot(x - r * 0.15, y - r * 0.3, r * 0.55, '#af95a1');
        line(x - r * 0.4, y - r * 0.44, x, y - r * 0.56, cream, 4);
      }
      const stop = run ? Math.min(shot.end, t) : shot.end;
      const [cx, cy] = origin;
      dot(cx, cy, reach + 2, cream);
      dot(cx, cy, reach, '#176579');
      line(cx - 16, cy, cx + 16, cy, cream, 3);
      line(cx, cy - 16, cx, cy + 16, cream, 3);
      function trace(r, end, past) {
        for (let i = 1; i <= end; i++) {
          const col = past ? '#d7e9f55c' : colors[Math.floor((i - 1) / 60)];
          const p = r.path[i];
          if (past || (!run && !done)) {
            if (i % 3 === 0) dot(...p, past ? 3 : 4, col);
          } else line(...r.path[i - 1], ...p, col, 4);
          if (!past && i % 60 === 0 && i < N) {
            dot(...p, 10, ink);
            dot(...p, 7, col);
          }
        }
      }
      if (ghost && s.best[s.page].length) trace(judge(f, s.best[s.page]), N, true);
      trace(shot, stop, false);
      f.rings.forEach(([x, y], j) => {
        const hit = shot.hits[j] >= 0 && shot.hits[j] <= stop;
        const col = hit ? mint : done ? red : gold;
        dot(x, y, 27, ink);
        dot(x, y, 24, col);
        dot(x, y, 18, ink);
        text(hit ? '✓' : j + 1, x, y, 24, col);
      });
      if (run || done) {
        const [x, y] = shot.path[stop];
        const a = stop * 0.33 * (f.left ? -1 : 1);
        for (const k of [-1, 1]) {
          const u = x + 24 * Math.cos(a + k * 0.97),
            v = y + 24 * Math.sin(a + k * 0.97);
          line(x, y, u, v, ink, 13);
          line(x, y, u, v, gold, 8);
          dot(u, v, 4, cream);
        }
      } else {
        const [x, y] = shot.path[shot.end];
        dot(x, y, 11, ink);
        dot(x, y, 7, shot.gap <= reach && !shot.reason ? mint : red);
      }
      rect(0, 0, 760, 40, ink);
      rect(0, 463, 760, 47, ink);
      text(s.page + 1 + ' · ' + f.name, 14, 20, 24, cream, 'left');
      text(
        (f.left ? '← Left' : 'Right →') +
          ' · ' +
          (watch ? 'Replay' : run ? 'In flight' : done ? shot.points + ' pts' : 'Preview'),
        744,
        20,
        22,
        cream,
        'right',
      );
      for (let i = 0; i < 3; i++) {
        const [x, y] = f.breeze[i],
          a = Math.atan2(y, x);
        const xx = 126 + 254 * i;
        const gust =
          x === 0 && y === 0
            ? 'calm'
            : ['→', '↘', '↓', '↙', '←', '↖', '↑', '↗'][(Math.round((a * 4) / Math.PI) + 8) % 8] +
              ' ' +
              Math.round(Math.hypot(x, y) / 10);
        text(labels[i + 2] + ' · ' + gust, xx, 487, 23, colors[i]);
      }
    }
    function display(frame) {
      const h = shot.hits.filter((n) => n >= 0 && n <= frame).length;
      const n = s.points.reduce((v, p) => v + stars(p), 0);
      const best = s.points[s.page];
      metrics(
        ['Rings', h + '/' + f.rings.length],
        ['Catch', frame < N ? '–' : Math.ceil(shot.gap) + ' / 38'],
        ['Best', best || '–'],
        ['Stars', n + '/36'],
      );
      draw(frame);
    }
    function show(msg = '', actions = 0) {
      const a = current();
      if (!run && !done) shot = judge(f, a);
      const lock = !!run;
      dials.forEach(({ div, select, less, more }, i) => {
        div.style.display = i >= f.open ? 'none' : 'grid';
        select.textContent = labels[i] + ' ' + setting(i, (run || a)[i]);
        select.style.borderColor = colors[i - 2] || cream;
        select.setAttribute('aria-pressed', selected === i);
        select.disabled = lock || i >= f.open;
        less.disabled = select.disabled || !a[i];
        more.disabled = select.disabled || a[i] === limits[i][1];
      });
      const saved = s.best[s.page].length;
      for (const b of [traceBest, playBest, copy]) b.disabled = lock || !saved;
      traceBest.setAttribute('aria-pressed', ghost);
      clear.disabled = tip.disabled = lock;
      cast.textContent = lock ? 'Finish now' : 'Throw';
      const gaps = shot.miss
        .map((d, i) => i + 1 + ' · ' + (d === Infinity ? '–' : Math.ceil(d)))
        .join('     ');
      caption.textContent = lock
        ? watch
          ? 'Playing your record'
          : 'Boomerang away!'
        : done
          ? 'Ring distances (24 max)   ' + gaps
          : (shot.reason || 'Clean return') +
            ' · ' +
            (shot.end < N
              ? 'Stopped on leg ' + Math.ceil(shot.end / 60)
              : 'Catch distance ' + Math.ceil(shot.gap) + ' of 38');
      say(
        msg ||
          (lock
            ? 'Press Finish now to skip the animation.'
            : done
              ? shot.reason
                ? shot.reason + '. Adjust your curve and throw again.'
                : shot.points +
                  ' points · ' +
                  ['', 'Bronze', 'Silver', 'Gold'][stars(shot.points)] +
                  '! Try another bay or improve your catch.'
              : f.open === 2
                ? 'Adjust Aim and Power until all rings light up, then throw.'
                : 'Adjust each colored bend. The arrows show wind on each part of the flight.'),
      );
      display(lock ? 0 : shot.end);
      score(
        s.points.reduce((v, p) => v + stars(p), 0),
        actions,
      );
    }
    function change(i, d) {
      if (run || i >= f.open) return;
      selected = i;
      done = watch = false;
      current()[i] = clamp(i, current()[i] + d);
      show();
    }
    function finish() {
      if (!run) return;
      run = null;
      if (watch) {
        watch = done = false;
        show('Replay complete · Your own settings are back. Load best to edit the record.');
        return;
      }
      done = true;
      if (shot.points > s.points[s.page]) {
        s.best[s.page] = current().slice();
        s.points[s.page] = shot.points;
      }
      show('', 1);
    }
    function launch(replay) {
      if (run) {
        finish();
        return;
      }
      watch = replay;
      done = false;
      clock = 0;
      started = performance.now();
      run = (watch ? s.best[s.page] : current()).slice();
      shot = judge(f, run);
      show();
    }
    const cast = button('Throw', () => launch(false));
    const tip = button('Tip', () => show(advice(f, current())));
    const traceBest = button('Best path', () => {
      ghost = !ghost;
      show();
    });
    const playBest = button('Replay', () => launch(true));
    const copy = button('Load best', () => {
      s.plans[s.page] = s.best[s.page].slice();
      done = watch = false;
      show();
    });
    const clear = button('Reset aim', () => {
      s.plans[s.page] = initial();
      done = watch = false;
      show();
    });
    function visit(d) {
      run = null;
      done = watch = ghost = false;
      drag = null;
      selected = 1;
      s.page = (s.page + bays.length + d) % bays.length;
      f = bays[s.page];
      show();
    }
    button('Previous', () => visit(-1));
    button('Next bay', () => visit(1));
    const keys = {
      g: () => cast.click(),
      ' ': () => cast.click(),
      ArrowLeft: () => change(selected, -1),
      ArrowRight: () => change(selected, 1),
      ArrowUp: () => change(selected, 1),
      ArrowDown: () => change(selected, -1),
      h: () => tip.click(),
      r: () => clear.click(),
      b: () => playBest.click(),
      l: () => copy.click(),
      v: () => traceBest.click(),
      p: () => visit(-1),
      n: () => visit(1),
    };
    dials.forEach(({ select }, i) => (keys[i + 1] = () => select.click()));
    hotkeys(keys);
    c.style.touchAction = 'none';
    function aim(e) {
      if (!drag || run) return;
      const [x, y] = point(e);
      const dx = (x - origin[0]) * (f.left ? -1 : 1),
        dy = origin[1] - y;
      current()[0] = clamp(0, (Math.atan2(Math.max(0, dy), Math.max(0, dx)) * 36) / Math.PI);
      current()[1] = clamp(1, (Math.hypot(dx, dy) - 96) / 22);
      done = watch = false;
      show();
    }
    c.onpointerdown = (e) => {
      if (run) return;
      drag = true;
      c.setPointerCapture?.(e.pointerId);
      aim(e);
    };
    c.onpointermove = aim;
    c.onpointerup = c.onpointercancel = () => {
      drag = null;
    };
    loop((dt, now) => {
      if (!run) return;
      // Low frame rates may skip frames but never change the computed flight.
      clock = Math.max(clock + dt * 108, (now - started) * 0.108 || 0);
      if (clock >= shot.end) finish();
      else display(Math.floor(clock));
    });
    guide(
      'Sweep every ring in one throw and return to the white circle. Drag from the cross toward the side shown, or select a dial with 1–5 and use arrows. More power makes a wider loop. From bay four, each third has its own turning angle and wind. G throws or finishes early. Precision earns silver at 75 and gold at 90. Aim for 24 stars. H suggests one setting. B replays your best, V traces it and L loads it. N/P switch bays.',
    );
    s.best.forEach((a, i) => {
      const result = a.length ? judge(bays[i], a).points : 0;
      s.points[i] = result;
      if (!result) s.best[i] = [];
    });
    visit(0);
  }
  if (typeof module !== 'undefined')
    module.exports = { boomerang, bays, arc, judge, stars, advice, initial, clamp };
  else root.Cabinets.games.boomerang = boomerang;
})(globalThis);
