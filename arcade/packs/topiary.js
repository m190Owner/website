(function (root) {
  'use strict';
  const plots = [
    [
      'Tent',
      [
        [300, 65],
        [480, 425],
        [120, 425],
      ],
    ],
    [
      'Jewel',
      [
        [300, 50],
        [510, 240],
        [300, 440],
        [90, 240],
      ],
    ],
    [
      'Lean',
      [
        [220, 70],
        [520, 70],
        [390, 415],
        [90, 415],
      ],
    ],
    [
      'Sail',
      [
        [400, 55],
        [515, 375],
        [95, 420],
      ],
    ],
    [
      'House',
      [
        [130, 180],
        [290, 55],
        [470, 180],
        [470, 405],
        [130, 405],
      ],
    ],
    [
      'Pear',
      [
        [260, 60],
        [340, 60],
        [485, 335],
        [390, 430],
        [175, 400],
        [110, 310],
      ],
    ],
    [
      'Shard',
      [
        [420, 50],
        [490, 225],
        [245, 435],
        [115, 365],
        [165, 220],
      ],
    ],
    [
      'Crown',
      [
        [105, 185],
        [205, 80],
        [410, 100],
        [510, 185],
        [380, 405],
        [215, 405],
      ],
    ],
    [
      'Kite',
      [
        [340, 50],
        [510, 150],
        [370, 355],
        [275, 435],
        [90, 205],
      ],
    ],
    [
      'Pearl',
      [
        [205, 80],
        [380, 70],
        [495, 160],
        [490, 315],
        [365, 425],
        [185, 405],
        [90, 290],
        [100, 165],
      ],
    ],
    [
      'Gust',
      [
        [90, 320],
        [150, 185],
        [295, 75],
        [510, 70],
        [480, 230],
        [380, 360],
        [215, 410],
      ],
    ],
    [
      'Solstice',
      [
        [140, 150],
        [230, 60],
        [355, 50],
        [460, 125],
        [515, 260],
        [450, 385],
        [315, 435],
        [145, 380],
        [85, 265],
      ],
    ],
  ].map(([name, shape]) => ({ name, shape }));
  const trunk = [300, 245],
    initial = [
      [55, 35],
      [545, 35],
      [545, 455],
      [55, 455],
    ];
  function side([x, y], [u, v], [a, b]) {
    return (u - x) * (b - y) - (v - y) * (a - x);
  }
  function clip(poly, p, q, sign = 1) {
    let out = [];
    poly.forEach((a, i) => {
      let b = poly[(i + 1) % poly.length],
        x = sign * side(p, q, a),
        y = sign * side(p, q, b);
      if (x >= 0) out.push(a);
      if ((x < 0 && y > 0) || (x > 0 && y < 0))
        out.push(a.map((v, k) => v + ((b[k] - v) * x) / (x - y)));
    });
    return out;
  }
  function area(poly) {
    return Math.abs(poly.reduce((v, p, i) => v + side([0, 0], p, poly[(i + 1) % poly.length]), 0)) / 2;
  }
  function cut(poly, p, q) {
    const v = side(p, q, trunk);
    if (!v || Math.hypot(p[0] - q[0], p[1] - q[1]) < 18) return null;
    const out = clip(poly, p, q, Math.sign(v));
    return area(poly) - area(out) > 0.01 ? out : null;
  }
  function measure(f, poly) {
    let common = poly;
    f.shape.forEach((p, i) => {
      common = clip(common, p, f.shape[(i + 1) % f.shape.length]);
    });
    const hit = area(common),
      extra = Math.max(0, area(poly) - hit),
      lost = Math.max(0, area(f.shape) - hit);
    return { extra, lost, fit: Math.floor((1000 * hit) / (hit + extra + lost) + 1e-6) / 10 };
  }
  const encode = ([x, y]) => x + 601 * y,
    decode = (v) => [v % 601, Math.floor(v / 601)];
  function replay(f, log) {
    let poly = initial,
      count = 0;
    for (let i = 0; i + 1 < log.length; i += 2) {
      const a = decode(log[i]),
        b = decode(log[i + 1]);
      if (a[1] > 490 || b[1] > 490) break;
      const v = cut(poly, a, b);
      if (!v) break;
      poly = v;
      count++;
    }
    return { poly, count, ...measure(f, poly) };
  }
  function stars(f, r) {
    return r.fit >= 97 && r.count <= f.shape.length ? 3 : r.fit >= 93 ? 2 : r.fit >= 85 ? 1 : 0;
  }
  function topiary(u) {
    const { s, canvas, button, guide, metrics, score, say, hotkeys } = u;
    const { c, ctx, point, rect, text, line, dot } = canvas('Topiary Club', 796, 500);
    let f,
      r,
      p,
      q,
      handle = 0,
      drag = null,
      review = -1;
    const log = () => s.logs[s.page],
      best = () => s.best[s.page];
    const ink = '#102937',
      mint = '#92ffbd',
      gold = '#ffdb74',
      red = '#ff8472',
      white = '#fff3cb';
    function polygon(a, col) {
      if (!a.length) return;
      ctx.beginPath();
      ctx.moveTo(...a[0]);
      for (const v of a.slice(1)) ctx.lineTo(...v);
      ctx.closePath();
      ctx.fillStyle = col;
      ctx.fill();
    }
    function outline(poly, col, w) {
      poly.forEach((v, i) => line(...v, ...poly[(i + 1) % poly.length], col, w));
    }
    function draw(next) {
      rect(0, 0, 796, 500, ink);
      rect(0, 0, 600, 500, '#183e46');
      for (let i = 0; i < 12; i++) line(i * 50, 0, i * 50, 500, '#ffffff0b');
      for (let i = 0; i < 10; i++) line(0, i * 50, 600, i * 50, '#ffffff0b');
      rect(283, 238, 34, 248, '#996644');
      rect(245, 470, 110, 30, '#cd734e');
      rect(235, 463, 130, 14, '#ffc398');
      polygon(f.shape, '#cd5958');
      polygon(r.poly, next ? '#ad574c' : '#267858');
      const kept = next || r.poly;
      polygon(kept, '#25815d');
      for (let i = 0; i < 470; i++) {
        const x = 64 + ((i * 101) % 471),
          y = 44 + ((i * 173) % 402);
        if (kept.every((a, j) => side(a, kept[(j + 1) % kept.length], [x, y]) > 900))
          dot(x, y, 4 + (i % 5), ['#338c5b', '#48aa72', '#1b7250'][i % 3]);
      }
      outline(r.poly, '#73ae72', 3);
      outline(f.shape, gold, 4);
      dot(...trunk, 10, ink);
      dot(...trunk, 5, white);
      if (p && q) {
        const d = Math.hypot(p[0] - q[0], p[1] - q[1]) || 1;
        const x = ((q[0] - p[0]) * 850) / d,
          y = ((q[1] - p[1]) * 850) / d;
        line(p[0] - x, p[1] - y, q[0] + x, q[1] + y, next ? white : red, 3);
      }
      for (const [i, v] of [p, q].entries())
        if (v) {
          dot(...v, 14, i === handle ? mint : white);
          dot(...v, 9, ink);
          text(i ? 'B' : 'A', v[0], v[1], 15, white);
        }
      rect(600, 0, 196, 500, ink);
      text(s.page + 1 + '/12', 698, 33, 23, mint);
      text(f.name, 698, 72, 28, white);
      text('MATCH', 698, 122, 22, gold);
      text(r.fit.toFixed(1) + '%', 698, 161, 33, white);
      text('CUTS', 698, 211, 22, gold);
      text(r.count + ' / ' + f.shape.length, 698, 247, 30, white);
      text(review >= 0 ? 'REPLAY' : 'PREVIEW', 698, 304, 22, gold);
      text(
        next
          ? measure(f, next).fit.toFixed(1) + '%'
          : review >= 0
            ? review + '/' + best().length / 2
            : '—',
        698,
        341,
        29,
        mint,
      );
      rect(614, 390, 168, 86, review >= 0 ? '#4a4760' : next ? mint : '#345363');
      text(review >= 0 ? 'STEP' : 'SNIP', 698, 433, 29, next ? ink : white);
    }
    function better(a, b) {
      return (
        stars(f, a) > stars(f, b) ||
        (stars(f, a) === stars(f, b) && (a.fit > b.fit || (a.fit === b.fit && a.count < b.count)))
      );
    }
    function show(a = 0) {
      let past = review >= 0,
        v = stars(f, r),
        record = replay(f, best());
      if (!past && v && better(r, record)) {
        s.best[s.page] = log().slice();
        record = r;
      }
      const next = p && q ? cut(r.poly, p, q) : null;
      go.disabled = past || !next || r.count >= 18;
      flip.disabled = past || !p || !q;
      for (const control of nudges) control.hidden = !p || past;
      undo.disabled = past || (!p && !log().length);
      reset.disabled = past;
      film.disabled = !best().length;
      film.textContent = past ? 'Return' : 'Best hedge';
      step.hidden = !past;
      step.disabled = !past || review >= best().length / 2;
      metrics(
        ['Match', r.fit + '%'],
        ['Cuts', r.count + '/' + f.shape.length],
        ['Best', record.count ? record.fit + '%' : '—'],
        ['Stars', stars(f, record) + '/3'],
      );
      const msg = past
        ? 'Best hedge · Enter to step.'
        : r.count >= 18
          ? 'Cut limit. Undo or retry.'
          : p && q
            ? next
              ? 'Red falls away. Press Snip to commit.'
              : 'Line must trim leaves and miss the trunk.'
            : p
              ? 'Place the second end of the shears.'
              : v
                ? 'Saved ' + v + '/3 stars. Refine, undo or press N.'
                : 'Drag a cut along a gold edge. The side with the white dot stays.';
      say(msg);
      c.setAttribute(
        'aria-label',
        msg +
          ' Target corners ' +
          f.shape.map((v) => v.join(',')).join(' / ') +
          '. ' +
          (p ? 'A ' + p.join(',') : '') +
          (q ? ' B ' + q.join(',') : ''),
      );
      draw(next);
      score(
        s.best.reduce((n, row, i) => n + stars(plots[i], replay(plots[i], row)), 0),
        a,
      );
    }
    function clear() {
      p = q = drag = null;
      handle = 0;
    }
    function open(d) {
      s.page = (s.page + d + 12) % 12;
      f = plots[s.page];
      clear();
      review = -1;
      r = replay(f, log());
      log().length = 2 * r.count;
      show();
    }
    const go = button('Snip', () => {
      log().push(encode(p), encode(q));
      r = replay(f, log());
      clear();
      show(1);
    });
    const flip = button('Switch end', () => {
      handle = 1 - handle;
      show();
    });
    const undo = button('Undo', () => {
      if (!p) log().splice(-2);
      open(0);
    });
    const reset = button('Regrow', () => {
      log().length = 0;
      open(0);
    });
    function view(n) {
      review = n;
      clear();
      r = replay(f, best().slice(0, 2 * n));
      show();
    }
    const film = button('Best hedge', () => (review < 0 ? view(0) : open(0))),
      step = button('Step', () => view(review + 1));
    button('Previous', () => open(-1));
    button('Next hedge', () => open(1));
    const clamp = (x, y) => [
      Math.max(0, Math.min(600, Math.round(x))),
      Math.max(0, Math.min(490, Math.round(y))),
    ];
    function set(v) {
      if (handle) q = v;
      else p = v;
      show();
    }
    function nudge(x, y) {
      if (review >= 0) return;
      if (!p) {
        p = [160, 70];
        q = [440, 70];
      }
      const [a, b] = handle ? q : p;
      set(clamp(a + x, b + y));
    }
    function enter() {
      if (review >= 0) step.click();
      else go.click();
    }
    const nudges = [
      button('←', () => nudge(-5, 0)),
      button('↑', () => nudge(0, -5)),
      button('↓', () => nudge(0, 5)),
      button('→', () => nudge(5, 0)),
    ];
    hotkeys({
      Enter: enter,
      e: () => flip.click(),
      ArrowLeft: () => nudge(-5, 0),
      ArrowRight: () => nudge(5, 0),
      ArrowUp: () => nudge(0, -5),
      ArrowDown: () => nudge(0, 5),
      u: () => undo.click(),
      r: () => reset.click(),
      v: () => film.click(),
      n: () => open(1),
      j: () => open(-1),
    });
    c.style.touchAction = 'none';
    c.onpointerdown = (e) => {
      const [x, y] = point(e);
      if (x > 600) {
        if (y >= 390) enter();
        return;
      }
      if (review >= 0) return;
      c.setPointerCapture?.(e.pointerId);
      const v = clamp(x, y);
      if (!p) {
        handle = 0;
        drag = 'start';
      } else {
        drag = 'move';
        handle = !q || Math.hypot(q[0] - x, q[1] - y) < Math.hypot(p[0] - x, p[1] - y) ? 1 : 0;
      }
      set(v);
    };
    c.onpointermove = (e) => {
      if (!drag) return;
      const v = clamp(...point(e));
      if (drag === 'start') {
        if (Math.hypot(v[0] - p[0], v[1] - p[1]) < 18) return;
        drag = 'move';
        handle = 1;
      }
      set(v);
    };
    c.onpointerup =
      c.onpointercancel =
      c.onlostpointercapture =
        () => {
          drag = null;
        };
    guide(
      'Match the gold silhouette. Drag a line or tap two ends, then adjust either end and press Snip or Enter. Each cut extends across the hedge. Keep the white trunk. Red shows removed or missing leaves. Arrows start or nudge a line. E swaps ends. U cancels a line or undoes a cut, R regrows. Match 85% for one star, 93% for two or 97% within the cut target for three. V reviews your best with Enter. J/N change hedges.',
    );
    s.best.forEach((v, i) => {
      const a = replay(plots[i], v);
      if (!stars(plots[i], a) || a.count * 2 !== v.length) s.best[i] = [];
    });
    open(0);
  }
  if (typeof module !== 'undefined')
    module.exports = { topiary, plots, stars, replay, encode, decode, cut, measure, initial };
  else root.Cabinets.games.topiary = topiary;
})(globalThis);
