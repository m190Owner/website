(function (root) {
  'use strict';
  // Three independent place settings, with a single moving cloth.
  // On bare wood each piece keeps sliding until its speed falls to zero.
  const speeds = [1, 2, 4, 7];
  function start(f) {
    return { edge: 0, plates: f.items.map(([x]) => ({ x, v: 0 })), count: 0, fail: false, done: false };
  }
  const clamp = (a, b, c) => Math.max(b, Math.min(a, c));
  function tug(f, r, d, frames) {
    if (r.fail || r.done || !Number.isInteger(d) || d < 0 || d > 3) return null;
    const speed = speeds[d],
      a = { ...r, count: r.count + 1, plates: r.plates.map((p) => ({ ...p })) };
    function frame(v) {
      a.edge += v / 10;
      for (let j = 0; j < a.plates.length; j++) {
        const p = a.plates[j],
          grip = f.items[j][1];
        const friction = p.x >= a.edge ? grip : 2.4;
        p.v += clamp((p.x >= a.edge ? v : 0) - p.v, -friction / 10, friction / 10);
        p.x += p.v / 10;
        if (p.x > 23.6) a.fail = true;
      }
      if (frames) frames.push({ edge: a.edge, plates: a.plates.map((p) => ({ ...p })) });
    }
    for (let k = 0; k < 10; k++) frame(speed);
    a.edge = r.edge + speed;
    if (a.edge >= 24 && !a.fail) {
      for (let k = 0; k < 35 && a.plates.some((p) => p.v > 0); k++) frame(0);
      a.done = !a.fail;
    }
    return a;
  }
  function replay(f, row) {
    let a = start(f);
    for (const d of row) {
      const b = tug(f, a, d);
      if (!b) break;
      a = b;
    }
    return a;
  }
  const miss = (f, r, i) => Math.abs(f.items[i][2] - r.plates[i].x);
  function grade(f, r) {
    if (!r.done) return 0;
    const error = Math.max(...r.plates.map((_, i) => miss(f, r, i)));
    return error <= 0.48 ? 3 : error <= 1 ? 2 : error <= 1.8 ? 1 : 0;
  }
  const settings = [
    [
      'Silverware',
      [
        [4, 0.55, 4.1],
        [10, 1, 11.8],
      ],
      [3, 3, 3, 3],
    ],
    [
      'Cocoa',
      [
        [3, 0.68, 4.7],
        [8, 1.3, 21.6],
      ],
      [1, 0, 3, 2, 2, 3],
    ],
    [
      'High tea',
      [
        [4, 1.4, 5.6],
        [10, 0.44, 11.5],
        [14, 0.89, 22.4],
      ],
      [2, 2, 3, 3, 0, 1],
    ],
    [
      'The terrace',
      [
        [2, 0.85, 3.6],
        [6, 0.5, 8],
        [10, 1.2, 21.2],
      ],
      [1, 0, 3, 2, 3, 3],
    ],
    [
      'Bistro',
      [
        [5, 0.45, 7.2],
        [8, 1.45, 13],
        [14, 0.88, 21.8],
      ],
      [2, 0, 0, 3, 3, 2],
    ],
    [
      'After hours',
      [
        [3, 1.6, 4.8],
        [6, 0.68, 7.4],
        [12, 1.1, 22.2],
      ],
      [0, 3, 1, 0, 3, 2, 3],
    ],
    [
      'Picnic',
      [
        [2, 1.2, 3.8],
        [5, 0.82, 15.4],
        [13, 0.39, 22.3],
      ],
      [0, 2, 1, 0, 1, 1, 3, 3],
    ],
    [
      'Brunch',
      [
        [4, 1, 5.4],
        [9, 0.5, 12.6],
        [11, 1.25, 22.7],
      ],
      [1, 3, 0, 0, 2, 1, 0, 3],
    ],
    [
      'Jubilee',
      [
        [3, 1.75, 5.6],
        [8, 0.55, 12.3],
        [13, 0.96, 21.5],
      ],
      [1, 3, 0, 0, 0, 3, 2, 3],
    ],
    [
      'Banquet',
      [
        [5, 1.5, 8],
        [9, 1.2, 21.8],
        [14, 0.5, 21.9],
      ],
      [0, 3, 1, 2, 0, 3, 0, 3],
    ],
    [
      'Ballroom',
      [
        [2, 0.94, 3.8],
        [7, 1.45, 19.7],
        [12, 0.65, 22.6],
      ],
      [1, 0, 2, 0, 2, 0, 1, 3, 3],
    ],
    [
      'Final bow',
      [
        [5, 1.65, 7.4],
        [8, 0.89, 9.8],
        [11, 1.31, 22.7],
      ],
      [2, 3, 1, 0, 0, 2, 0, 2],
    ],
  ].map(([name, items, demo]) => ({ name, items, demo }));
  function error(f, a) {
    return Math.max(...a.plates.map((_, i) => miss(f, a, i)));
  }
  function suggest(f, log) {
    const r = replay(f, log);
    let best = null;
    // Fast reference route plus a local search for alternatives from this position.
    function search(a, path) {
      if (a.fail || best?.grade === 3) return;
      if (a.done) {
        const result = { path, grade: grade(f, a), error: error(f, a) };
        if (!best || result.error < best.error) best = result;
        return;
      }
      if (path.length >= 6) return;
      for (const d of [3, 2, 1, 0]) search(tug(f, a, d), path.concat(d));
    }
    if (log.length < f.demo.length && log.every((v, i) => v === f.demo[i]))
      return { path: f.demo.slice(log.length), grade: 3 };
    search(r, []);
    return best;
  }
  function clothpull(u) {
    const { s, canvas, metrics, button, guide, hotkeys, say, loop, score } = u;
    const { c, point, dot, line, rect, text, ctx } = canvas('Slide the tablecloth away', 840, 464);
    const ink = '#231932',
      cream = '#fff7dc',
      gold = '#ffcd64',
      mint = '#77f5c6',
      rose = '#ff7a91',
      blue = '#8cd4ff';
    const log = () => s.logs[s.page],
      best = () => s.best[s.page];
    const X = (x) => 53 + 29 * x,
      Y = (i) => 104 + i * 102;
    const names = ['Creep', 'Slide', 'Pull', 'Yank'];
    let f,
      r,
      mode,
      review = -1,
      frames = [],
      t = 0,
      note = '';
    function dish(i, x, y) {
      dot(x + 4, y + 6, 30, '#2c142571');
      dot(x, y, 31, ink);
      dot(x, y, 28, cream);
      dot(x, y, 24, [blue, rose, mint][i]);
      dot(x, y, 21, cream);
      if (i === 0) {
        dot(x + 22, y, 9, ink);
        dot(x + 22, y, 6, cream);
        dot(x, y, 18, ink);
        dot(x, y, 15, '#8f4826');
        dot(x - 4, y - 6, 5, '#c37f44');
      }
      if (i === 1)
        for (let j = 0; j < 3; j++) {
          dot(x + (j - 1) * 10, y + (j % 2 ? -7 : 5), 8, rose);
          dot(x + (j - 1) * 10 - 3, y + (j % 2 ? -10 : 2), 3, cream);
        }
      if (i === 2) {
        dot(x, y, 18, gold);
        for (let j = 0; j < 5; j++)
          dot(x + Math.sin(1.26 * j) * 11, y + Math.cos(1.26 * j) * 11, 4, '#75352d');
      }
    }
    function draw() {
      const z = frames.length ? frames[Math.min(frames.length - 1, Math.floor(t * frames.length))] : r;
      rect(0, 0, 840, 464, ink);
      rect(22, 54, 756, 306, '#81483e');
      for (let j = 0; j < 15; j++) line(22, 61 + j * 20, 777, 61 + j * 20, '#b879534d', 3);
      const edge = z.edge >= 24 ? 778 : Math.min(778, X(z.edge) - 31);
      rect(edge, 54, 778 - edge, 306, '#356681');
      for (let x = edge; x < 778; x += 34) rect(x, 54, Math.min(10, 778 - x), 306, '#4988a0');
      for (let y = 54; y < 360; y += 34) rect(edge, y, 778 - edge, 10, '#a4dfe238');
      if (edge < 778) rect(edge, 54, 5, 306, cream);
      for (let i = 0; i <= 24; i += 2) {
        line(X(i), 55, X(i), 61, cream, 2);
        text(i, X(i), 41, 16, cream);
      }
      text(f.name, 24, 16, 21, cream, 'left');
      text(
        review >= 0 ? 'BEST RUN' : r.fail ? 'SPILL' : r.done ? 'SET' : 'CLOTH →',
        775,
        16,
        20,
        gold,
        'right',
      );
      const b = !r.done && !r.fail && review < 0 ? tug(f, r, mode) : null;
      f.items.forEach((item, i) => {
        const y = Y(i),
          p = z.plates[i],
          x = X(item[2]);
        rect(22, y + 49, 756, 3, ink);
        dot(x, y, 38, ink);
        dot(x, y, 34, gold);
        dot(x, y, 29, '#715146');
        for (const d of [-1, 1]) line(x - 10, y + d * 40, x + 10, y + d * 40, gold, 4);
        if (b && s.guide && !frames.length) {
          const q = Math.min(790, X(b.plates[i].x));
          line(X(p.x), y + 37, q, y + 37, mint, 4);
          dot(q, y + 37, 6, mint);
        }
        dish(i, Math.min(X(p.x), 812), y);
        text('×' + item[1].toFixed(2), 32, y - 32, 17, cream, 'left');
        const gap = item[2] - p.x;
        text(
          Math.abs(gap) <= 0.48 ? '✓' : (gap > 0 ? '+' : '') + gap.toFixed(1),
          807,
          y,
          19,
          Math.abs(gap) <= 0.48 ? mint : gap < 0 ? rose : cream,
        );
      });
      if (f.items.length === 2) text('Aim for the gold coasters', 397, 306, 25, cream);
      for (let i = 0; i < 4; i++) {
        const x = 15 + i * 205;
        rect(x, 375, 192, 77, mode === i ? gold : '#493752');
        text(i + 1 + ' ' + names[i], x + 96, 400, 25, mode === i ? ink : cream);
        text('+' + speeds[i], x + 96, 432, 24, mode === i ? ink : mint);
      }
    }
    function show(actions = 0) {
      const past = review >= 0,
        done = r.done || r.fail,
        stars = grade(f, r),
        prev = replay(f, best());
      if (!past && stars && (!best().length || error(f, r) < error(f, prev)))
        s.best[s.page] = log().slice();
      const lock = done || past;
      buttons.forEach((b, i) => {
        b.textContent = i + 1 + ' ' + names[i] + (i === mode ? ' ✓' : '');
        b.disabled = lock;
      });
      go.disabled = hint.disabled = lock;
      go.textContent = lock ? 'Tug' : 'Tug +' + speeds[mode];
      undo.disabled = reset.disabled = past || !log().length;
      film.disabled = !best().length;
      film.textContent = past ? 'Return' : 'Best run';
      guideBtn.textContent = s.guide ? 'Guide on' : 'Guide off';
      metrics(
        ['Table', s.page + 1 + '/12'],
        ['Cloth left', Math.max(0, 24 - r.edge)],
        ['Tugs', r.count],
        ['Best', grade(f, replay(f, best())) + '/3'],
      );
      const b = lock ? null : tug(f, r, mode);
      const msg = past
        ? 'Best run · ' + review + ' of ' + best().length + '. Return to play.'
        : r.fail
          ? 'Off the table! Undo a tug or retry.'
          : r.done
            ? (stars
                ? 'Served! ' + stars + '/3 stars. N for next.'
                : 'Outside the coasters. Undo or retry.') +
              ' Largest miss ' +
              error(f, r).toFixed(2) +
              '.'
            : note ||
              (!s.page && !log().length
                ? 'Start with a yank. Try four quick yanks on this table.'
                : s.guide
                  ? b.fail
                    ? 'This pull spills a dish.'
                    : names[mode] +
                      ' → ' +
                      b.plates.map((p, i) => p.x.toFixed(1) + ' / ' + f.items[i][2]).join(' · ')
                  : 'Select a speed, then tug.');
      say(msg);
      c.setAttribute(
        'aria-label',
        msg +
          ' ' +
          r.plates
            .map(
              (p, i) =>
                ['Coffee', 'Berries', 'Biscuit'][i] +
                ' at ' +
                p.x.toFixed(1) +
                ', target ' +
                f.items[i][2] +
                ', grip ' +
                f.items[i][1],
            )
            .join('. '),
      );
      draw();
      score(
        s.best.reduce((sum, row, i) => sum + grade(settings[i], replay(settings[i], row)), 0),
        actions,
      );
    }
    function choose(i) {
      if (review >= 0 || r.done || r.fail) return;
      mode = i;
      frames = [];
      note = '';
      show();
    }
    function pull() {
      frames = [];
      t = 0;
      note = '';
      if (review >= 0) mode = best()[review++];
      else log().push(mode);
      r = tug(f, r, mode, frames);
      show(review < 0 ? 1 : 0);
    }
    const buttons = names.map((v, i) => button(v, () => choose(i)));
    const go = button('Tug', pull);
    const undo = button('Undo', () => {
      const v = log().pop();
      open(0);
      choose(v);
    });
    const reset = button('Retry', () => {
      log().length = 0;
      open(0);
    });
    const hint = button('Hint', () => {
      const b = suggest(f, log());
      if (b?.grade) {
        choose(b.path[0]);
        note = 'Try ' + names[mode] + '. A ' + b.grade + '-star finish is possible.';
      } else note = 'No finish found within six more tugs. Undo or retry.';
      show();
    });
    const guideBtn = button('Guide', () => {
      s.guide = !s.guide;
      note = '';
      show();
    });
    const film = button('Best run', () => {
      if (review >= 0) return open(0);
      review = 0;
      r = start(f);
      t = 0;
      frames = [];
      pull();
    });
    button('Previous', () => open(-1));
    button('Next table', () => open(1));
    function open(d) {
      s.page = (s.page + d + 12) % 12;
      f = settings[s.page];
      r = replay(f, log());
      log().length = r.count;
      review = -1;
      frames = [];
      note = '';
      t = 0;
      mode = 3;
      show();
    }
    hotkeys({
      1: () => choose(0),
      2: () => choose(1),
      3: () => choose(2),
      4: () => choose(3),
      Enter: () => go.click(),
      ArrowLeft: () => choose((mode + 3) % 4),
      ArrowRight: () => choose((mode + 1) % 4),
      u: () => undo.click(),
      r: () => reset.click(),
      g: () => guideBtn.click(),
      v: () => film.click(),
      h: () => hint.click(),
      j: () => open(-1),
      n: () => open(1),
    });
    c.onpointerdown = (e) => {
      const [x, y] = point(e);
      if (y > 365) choose(clamp(Math.floor((x - 15) / 205), 0, 3));
      else go.click();
    };
    loop((dt) => {
      if (!frames.length) return;
      t += dt * (review >= 0 ? 1.4 : 2.6);
      if (t >= 1) {
        frames = [];
        if (review >= 0 && review < best().length) pull();
      }
      draw();
    });
    guide(
      'Clear 24 units of cloth. Land each dish on its gold coaster. Choose 1–4 then press Enter or tap the table. Slow pulls carry dishes along. Fast pulls slip beneath them. Higher grip means more acceleration. On bare wood dishes coast to a stop. The numbers at right show distance left. G toggles the next-position preview. Keep every miss within 1.8 for one star, 1 for two or 0.48 for three. U undoes, H hints, V replays, R retries and N/J change tables.',
    );
    s.best.forEach((row, i) => {
      const a = replay(settings[i], row);
      if (!grade(settings[i], a) || a.count !== row.length) s.best[i] = [];
    });
    open(0);
  }
  if (typeof module !== 'undefined')
    module.exports = { clothpull, settings, start, tug, replay, grade, suggest };
  else root.Cabinets.games.clothpull = clothpull;
})(globalThis);
