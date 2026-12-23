(function (root) {
  'use strict';
  const fields = [
    ['Meadow', 96, 42, 410, 270, []],
    ['Fir Lake', 114, 45, 492, 269, []],
    ['Crescent', 122, 46, 546, 230, [[3, 5, -2]]],
    ['Dory', 128, 47, 502, 270, [[4, 7, 2]]],
    ['Sunbank', 105, 42, 458, 252, [[6, 9, -2, 3]]],
    [
      'Quarry',
      121,
      46,
      486,
      252,
      [
        [2, 5, 2, -4],
        [8, 10, -2],
      ],
    ],
    [
      'West Pier',
      130,
      49,
      618,
      237,
      [
        [4, 8, -1, 4],
        [11, 13, 2],
      ],
    ],
    [
      'Glacier',
      119,
      47,
      525,
      320,
      [
        [3, 6, -2],
        [9, 11, 2],
      ],
      5,
    ],
    [
      'Traverse',
      145,
      47,
      603,
      239,
      [
        [3, 7, 2, 5],
        [9, 13, -2, -4],
      ],
    ],
    [
      'Gull Rock',
      134,
      49,
      537,
      256,
      [
        [5, 8, 2, -4],
        [10, 12, 2, 3],
      ],
    ],
    [
      'Sleet',
      112,
      43,
      516,
      291,
      [
        [3, 6, -2, 4],
        [7, 10, 2, -2],
      ],
      5,
    ],
    [
      'Outpost',
      151,
      50,
      641,
      235,
      [
        [2, 4, -2, 4],
        [6, 9, 2, -5],
        [12, 15, 1, 4],
      ],
    ],
  ].map(([name, h, v, strip, len, winds, grip = 7]) => ({ name, h, v, strip, len, winds, grip }));
  const clamp = (n, l, h) => Math.min(h, Math.max(l, n));
  const start = (f) => ({ x: 0, h: f.h, v: f.v, fall: 10, t: 0, stop: '', touch: null });
  function weather(f, t) {
    const w = f.winds.find(([a, b]) => t >= a && t <= b);
    return w ? [w[2], w[3] || 0] : [0, 0];
  }
  function tick(f, q, k) {
    const [down, wind] = weather(f, q.t + 1);
    const g = { ...q, t: q.t + 1 };
    if (q.h) {
      g.v = clamp(q.v + [1, 0, -2][k], 24, 56);
      g.fall = clamp(q.fall + [3, 0, -3][k] + down + (g.v < 32 ? 4 : 0), 2, 20);
      g.x += g.v + wind;
      g.h = Math.max(0, q.h - g.fall);
      if (!g.h) {
        g.x -= Math.round(((g.v + wind) * (g.fall - q.h)) / g.fall);
        g.touch = { x: g.x, fall: g.fall, v: g.v };
        if (g.x < f.strip) g.stop = 'Short of the runway';
        else if (g.fall > 6) g.stop = 'Hard landing';
        else if (g.v > 46) g.stop = 'Too fast';
      }
    } else {
      g.v = Math.max(0, q.v - k * f.grip);
      g.x += Math.round((q.v + g.v) / 2);
      if (!g.v) g.stop = 'Parked';
    }
    if (g.x > f.strip + f.len) g.stop = 'Overrun';
    return g;
  }
  function replay(f, r) {
    let q = start(f);
    for (const k of r) {
      if (q.stop) return null;
      q = tick(f, q, k);
    }
    return q;
  }
  function grade(f, q) {
    if (!q || q.stop !== 'Parked') return 0;
    const a = q.touch;
    return (
      1 +
      Number(a.x <= f.strip + 70 && a.fall <= 4) +
      Number(a.x <= f.strip + 45 && a.fall <= 3 && Math.abs(q.x - (f.strip + f.len - 42)) <= 18)
    );
  }
  const lessons = [
    '111111022220100112',
    '1111100222220000222',
    '120000102222201122',
    '1111112212220000222',
    '111110100222100122',
    '111112212111000222',
    '1110020022222200222',
    '200000221222200101222',
    '11111112222101000222',
    '11110222222122001022',
    '101001222222100010222',
    '11000022222222001122',
  ];
  function predict(f, q, k) {
    const trail = [];
    let z = tick(f, q, k);
    for (let i = 0; i < 80; i++) {
      trail.push(z);
      if (z.stop || (q.h && !z.h)) break;
      z = tick(f, z, q.h ? 1 : k);
    }
    return trail;
  }
  function shortstrip(u) {
    const { canvas, guide, button, hotkeys, say, score, metrics, s, loop } = u;
    const { c, ctx, rect, dot, text, line, point } = canvas('Short Final', 820, 518);
    const ink = '#192640',
      sky = '#87cbe5',
      white = '#fff5de',
      gold = '#ffcd61',
      green = '#64eac1',
      red = '#ff9383';
    const labels = [
      ['Dive', 'Hold', 'Flare'],
      ['Coast', 'Brake', 'Hard brake'],
    ];
    const log = () => s.logs[s.page],
      best = () => s.best[s.page];
    let f,
      q,
      auto = false,
      elapsed = 0,
      choice = 1,
      show = 0,
      note = '',
      demo = null;
    const series = () => (demo ? demo.slice(0, show) : log());
    const names = () => labels[q.h ? 0 : 1];
    const park = () => f.strip + f.len - 42;
    function draw() {
      const far = f.strip + f.len,
        scale = Math.min(1.52, 720 / (far - Math.max(0, q.x - 90))),
        offset = Math.max(0, q.x - 90),
        X = (x) => 50 + (x - offset) * scale,
        Y = (h) => 321 - h * 1.23;
      rect(0, 0, 820, 518, ink);
      rect(0, 66, 820, 256, sky);
      dot(670, 136, 42, '#ffecb4');
      for (let i = 0; i < 12; i++) {
        const x = i * 95 - ((q.x * 0.19) % 95),
          y = 92 + 40 * (i % 3);
        for (let k = 0; k < 3; k++) dot(x + 22 * k, y - (k % 2) * 6, 15 + k, '#f4f9edbc');
      }
      for (let i = 0; i < 35; i++) {
        let x = i * 29 - 30 - ((q.x * 0.32) % 29);
        dot(x, 327, 48 + Math.cos(i * 4) * 21, '#5a9e99');
      }
      rect(0, 322, 820, 48, '#549472');
      rect(X(f.strip), 322, scale * f.len, 48, '#48556c');
      for (let i = f.strip; i < far - 20; i += 38) rect(X(i), 343, 19 * scale, 4, white);
      rect(X(f.strip), 322, 45 * scale, 11, gold);
      rect(X(f.strip + 45), 322, 25 * scale, 11, white);
      rect(X(park() - 18), 322, 36 * scale, 45, green);
      text('P', X(park()), 345, 25, ink);
      rect(X(far), 322, 820, 48, '#8a4552');
      for (let i = 0; i < 5; i++) line(X(far) + 3 + i * 16, 355, X(far) + 12 + i * 16, 338, red, 5);
      const path = series(),
        hue = [red, white, green];
      if (!q.stop) {
        for (let k = 0; k < 3; k++) {
          if (!q.h && !k) continue;
          let trail = predict(f, q, k);
          if (s.guide)
            for (const z of trail) dot(X(z.x), q.h ? Y(z.h) : 307 - k * 8, k === choice ? 5 : 3, hue[k]);
        }
      }
      if (path.length) {
        let z = start(f);
        for (const d of path) {
          const v = tick(f, z, d);
          line(X(z.x), Y(z.h) - 13, X(v.x), Y(v.h) - 13, '#ffffffa6', 3);
          z = v;
        }
      }
      ctx.save();
      ctx.translate(X(q.x), Y(q.h) - 14);
      if (q.h) ctx.rotate(Math.atan2(q.fall - 7, q.v));
      for (let a of [-12, 13]) {
        line(a, 0, a, 10, ink, 4);
        dot(a, 10, 5, ink);
      }
      rect(-32, -7, 56, 13, white);
      dot(23, -1, 7, white);
      rect(-29, -21, 9, 17, '#f76542');
      rect(-32, 0, 55, 4, '#e65949');
      rect(12, -10, 10, 7, ink);
      rect(-11, -5, 15, 6, ink);
      rect(-18, -3, 23, 6, white);
      line(30, -12, 30, 10, ink, 3);
      ctx.restore();
      text(s.page + 1 + '/12  ' + f.name, 17, 32, 25, white, 'left');
      const [d, w] = weather(f, q.t + 1);
      text(
        q.stop
          ? grade(f, q)
            ? 'Parked!'
            : 'Retry'
          : q.h
            ? 'Next  ↓ ' + d + '  → ' + w
            : 'Brake  −' + f.grip + ' / −' + 2 * f.grip,
        800,
        33,
        24,
        gold,
        'right',
      );
      if (auto && !demo) rect(0, 60, (820 * elapsed) / 1.1, 6, gold);
      rect(0, 370, 820, 46, ink);
      text(
        q.h
          ? 'Gold +0 to +45   •   Aim ↓3  V≤46'
          : q.stop
            ? q.stop
            : 'P ±18   •   Centre ' + (park() - q.x) + ' away',
        410,
        395,
        24,
        white,
      );
      names().forEach((name, k) => {
        const x = 10 + 270 * k;
        rect(x, 416, 259, 90, choice === k && !q.stop ? '#40556d' : '#243955');
        text(name, x + 130, 440, 24, hue[k]);
        if (q.stop) {
          text(grade(f, q) > k ? '★' : '·', x + 130, 479, 34, gold);
          return;
        }
        const z = predict(f, q, k).at(-1),
          n = z.x - (q.h ? f.strip : park());
        text(
          !q.h && k === 0
            ? 'roll on'
            : q.h
              ? (n >= 0 ? '+' : '') + n + '  ↓' + z.fall + ' V' + z.v
              : (n > 0 ? '+' : '') + n + ' from P',
          x + 130,
          477,
          23,
          z.stop && z.stop !== 'Parked' ? red : white,
        );
      });
    }
    function update(n = 0) {
      q = replay(f, series());
      const stars = grade(f, q);
      if (q.stop) auto = false;
      if (stars && !demo && stars > grade(f, replay(f, best()))) s.best[s.page] = log().slice();
      const sum = s.best.reduce((a, r, i) => a + grade(fields[i], replay(fields[i], r)), 0);
      metrics(['Height', q.h], ['Sink', q.h ? q.fall : 0], ['Speed', q.v], ['Stars', sum + '/36']);
      keys.forEach((b, i) => {
        b.textContent = names()[i];
        b.disabled = !!(q.stop || demo);
      });
      play.textContent = demo ? 'Back to flight' : auto ? 'Pause' : 'Fly live';
      play.disabled = !!q.stop && !demo;
      undo.disabled = !!demo || !log().length;
      ghost.disabled = !best().length || !!demo;
      hint.disabled = !!demo || !!q.stop;
      dots.textContent = s.guide ? 'Hide paths' : 'Show paths';
      const status = demo
        ? q.stop
          ? 'Replay finished. Return to flight.'
          : 'Best flight · ' + show + '/' + demo.length
        : q.stop
          ? stars
            ? stars +
              ' of 3 stars. ' +
              (stars === 3
                ? 'Perfect. N for next strip.'
                : 'Try the gold zone at sink 3 or less and stop on P.')
            : q.stop + '. Undo or press R to retry.'
          : note ||
            (!q.h
              ? 'Stop within 18 of P. The panels predict continuous braking.'
              : q.v < 32
                ? 'Stalling! Dive for speed.'
                : auto
                  ? 'Select 1–3 for the next beat. Hold is the default.'
                  : 'Each panel shows distance past the runway start, sink ↓ and speed V if you then hold.');
      say(status);
      c.setAttribute(
        'aria-label',
        f.name +
          '. ' +
          status +
          ' Travelled ' +
          q.x +
          ', runway ' +
          f.strip +
          ' to ' +
          (f.strip + f.len) +
          ', parking ' +
          park() +
          '. ' +
          (q.h ? 'Next sink and wind ' + weather(f, q.t + 1).join(', ') : '') +
          ' ' +
          (q.stop
            ? ''
            : names()
                .map((label, i) => {
                  const z = predict(f, q, i).at(-1);
                  return label + ' projects ' + z.x + (q.h ? ' sink ' + z.fall + ' speed ' + z.v : '');
                })
                .join('. ')),
      );
      draw();
      score(sum, n);
    }
    function reset() {
      auto = false;
      demo = null;
      elapsed = show = 0;
      choice = 1;
      note = '';
    }
    function open(d) {
      reset();
      s.page = (s.page + d + 12) % 12;
      f = fields[s.page];
      update();
    }
    function step(k) {
      if (demo || q.stop) return;
      note = '';
      choice = 1;
      log().push(k);
      update(1);
    }
    function select(k) {
      if (auto) {
        choice = k;
        draw();
      } else step(k);
    }
    const keys = [0, 1, 2].map((i) => button('', () => select(i)));
    const play = button('Fly live', () => {
      if (demo) return open(0);
      auto = !auto;
      elapsed = 0;
      choice = 1;
      note = '';
      update();
    });
    const undo = button('Undo', () => {
      log().pop();
      open(0);
    });
    const hint = button('Instructor', () => {
      auto = false;
      const p = lessons[s.page],
        a = log().join('');
      if (p.startsWith(a)) {
        choice = Number(p[a.length]);
        note = 'Instructor · ' + names()[choice] + ' next. Follow the lesson or try your own route.';
      } else {
        let i = 0;
        while (a[i] === p[i]) i++;
        note = 'Your route differs from the lesson. Undo ' + (a.length - i) + ' to rejoin it.';
      }
      update();
    });
    const ghost = button('Best flight', () => {
      reset();
      demo = best();
      auto = true;
      update();
    });
    const dots = button('Hide paths', () => {
      s.guide = !s.guide;
      update();
    });
    const retry = button('Retry', () => {
      s.logs[s.page] = [];
      open(0);
    });
    button('Previous', () => open(-1));
    button('Next strip', () => open(1));
    hotkeys({
      1: () => keys[0].click(),
      2: () => keys[1].click(),
      3: () => keys[2].click(),
      ArrowDown: () => keys[0].click(),
      ArrowUp: () => keys[2].click(),
      Enter: () => keys[1].click(),
      l: () => play.click(),
      h: () => hint.click(),
      u: () => undo.click(),
      r: () => retry.click(),
      g: () => dots.click(),
      v: () => ghost.click(),
      j: () => open(-1),
      n: () => open(1),
    });
    c.onpointerdown = (e) => {
      const [x, y] = point(e);
      if (y >= 412) keys[clamp(Math.floor(x / 273), 0, 2)].click();
    };
    loop((dt) => {
      if (!auto) return;
      elapsed += dt;
      if (!demo) draw();
      if (elapsed >= (demo ? 0.37 : 1.1)) {
        elapsed = 0;
        if (demo) {
          choice = demo[show];
          show++;
          update();
        } else step(choice);
      }
    });
    guide(
      'Tap a panel or press 1–3. Dive gains speed and sink, Flare reduces both. Below speed 32 you stall. Predictions assume Hold after this step. Touch down past the runway start at sink ≤6 and speed ≤46. For two stars land within 70 at sink ≤4. For three hit gold (+0 to +45) at sink ≤3 and stop on P. Brake panels assume repeated braking. L flies live or pauses. H teaches a perfect route, U undoes, R retries, V replays, J/N change strips.',
    );
    fields.forEach((g, i) => {
      if (!replay(g, s.logs[i])) s.logs[i] = [];
      if (!grade(g, replay(g, s.best[i]))) s.best[i] = [];
    });
    open(0);
  }
  if (typeof module !== 'undefined')
    module.exports = { shortstrip, fields, tick, replay, grade, predict, start, lessons };
  else root.Cabinets.games.shortstrip = shortstrip;
})(globalThis);
