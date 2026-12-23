(function (root) {
  'use strict';
  // Distances are measured along a continuous wire. Only nearby segments can advance the ring.
  const circuits = [
    ['Soft bend', 27, '1 4 5 4 9 2 13 2 17 4'],
    ['Wave', 26, '1 6 4 2 7 6 10 2 13 6 17 2'],
    ['Bench', 24, '1 6 4 6 4 2 7 2 7 5 11 5 11 2 15 2 15 6 17 6'],
    ['Skyline', 23, '1 6 3 2 5 2 7 6 10 6 10 1 14 1 14 5 17 3'],
    ['Bottle', 22, '1 4 6 4 8 1 12 1 12 6 8 6 8 4 10 4'],
    ['Switchback', 22, '1 1 16 1 16 3 3 3 3 6 17 6'],
    ['Crown', 21, '1 5 3 1 5 5 7 1 9 5 11 1 13 5 15 1 17 5'],
    ['Pliers', 20, '1 6 6 1 10 5 13 2 17 2 17 6 14 6 14 4'],
    ['Bow tie', 21, '1 4 4 1 14 6 14 1 4 6 1 4 1 1'],
    ['Stairwell', 20, '1 6 4 6 4 4 7 4 7 2 10 2 10 1 16 1 16 6 11 6 11 4 13 4'],
    ['Hourglass', 19, '1 4 3 1 15 1 5 6 15 6 6 2 1 6'],
    ['Locksmith', 18, '1 1 6 1 6 5 3 5 3 3 11 3 11 1 16 1 16 6 9 6 9 4 14 4'],
  ].map(([name, width, raw], i) => {
    const a = raw.split(' ').map(Number),
      nodes = [],
      dist = [0];
    for (let j = 0; j < a.length; j += 2) {
      const p = [a[j] * 43 + 13, 45 + a[j + 1] * 52];
      if (j) dist.push(dist.at(-1) + gap(p, nodes.at(-1)));
      nodes.push(p);
    }
    const length = Math.ceil(dist.at(-1));
    dist[dist.length - 1] = length;
    return {
      name,
      width,
      nodes,
      dist,
      length,
      limit: Math.ceil(length / 105 + nodes.length * 0.35),
      pins: i < 2 ? [] : dist.slice(1, -1).filter((_, j) => j % 3 === 1),
    };
  });
  function gap(a, b) {
    return Math.hypot(a[0] - b[0], a[1] - b[1]);
  }
  function at(f, d) {
    const j = f.dist.findIndex((n) => n >= d);
    if (j <= 0) return f.nodes[j === 0 ? 0 : f.nodes.length - 1];
    const a = f.nodes[j - 1],
      b = f.nodes[j],
      t = (d - f.dist[j - 1]) / (f.dist[j] - f.dist[j - 1]);
    return [a[0] + t * (b[0] - a[0]), a[1] + t * (b[1] - a[1])];
  }
  function nearest(f, p, d) {
    let best = d,
      err = Infinity;
    for (let i = 1; i < f.nodes.length; i++) {
      const lo = f.dist[i - 1],
        hi = f.dist[i];
      if (lo > d + 32 || hi < d - 32) continue;
      const a = f.nodes[i - 1],
        b = f.nodes[i],
        u = b[0] - a[0],
        v = b[1] - a[1];
      const t = Math.max(0, Math.min(1, ((p[0] - a[0]) * u + (p[1] - a[1]) * v) / (u * u + v * v)));
      const n = lo + t * (hi - lo);
      if (Math.abs(n - d) > 32) continue;
      const e = Math.hypot(p[0] - a[0] - t * u, p[1] - a[1] - t * v);
      if (e < err) {
        err = e;
        best = n;
      }
    }
    return [best, err];
  }
  function start(f) {
    return { p: f.nodes[0], d: 0, peak: 0, hits: 0, time: 0, done: false };
  }
  function move(f, q, p, wide, ms = 0) {
    if (q.done) return q;
    let z = { ...q },
      steps = Math.ceil(gap(p, q.p) / 4);
    for (let j = 1; j <= steps; j++) {
      const pt = q.p.map((v, i) => v + ((p[i] - v) * j) / steps),
        [d, err] = nearest(f, pt, z.d);
      const r = f.width + (wide ? 15 : 0) - (f.pins.some((n) => Math.abs(n - d) < 18) ? 9 : 0);
      const len = gap(pt, z.p);
      z.time += Math.max(len * 3, ms / steps) + (wide ? len * 8 : 0);
      if (err > r) {
        const back = Math.max(0, z.peak - 44);
        return { ...z, p: at(f, back), d: back, hits: q.hits + 1 };
      }
      z.d = d;
      z.p = pt;
      z.peak = Math.max(z.peak, d);
      if (d >= f.length - 6 && gap(pt, f.nodes.at(-1)) <= 11)
        return { ...z, done: true, d: f.length, p: f.nodes.at(-1), peak: f.length };
    }
    return z;
  }
  const cost = (q) => Math.round(q.time + 3000 * q.hits);
  const stars = (f, q) => (!q.done ? 0 : !q.hits && cost(q) <= 1000 * f.limit ? 3 : q.hits <= 2 ? 2 : 1);

  function pack(q) {
    return [...q.p, q.d, q.peak]
      .map((v) => Math.round(v * 100))
      .concat(q.hits, Math.ceil(q.time), Number(q.done));
  }
  function unpack(f, row) {
    if (row.length !== 7) return start(f);
    const [x, y, d, m, hits, time, end] = row;
    const q = { p: [x / 100, y / 100], d: d / 100, peak: m / 100, hits, time, done: !!end };
    if (
      q.peak > f.length ||
      q.d > q.peak ||
      gap(at(f, q.d), q.p) > f.width + 16 ||
      end > 1 ||
      (q.done && q.d !== f.length) ||
      time < q.peak * 2 ||
      hits > 9999 ||
      x > 80000 ||
      y > 44000
    )
      return start(f);
    return q;
  }
  function wirewalk(u) {
    const { s, canvas, guide, metrics, score, hotkeys, button, say, loop } = u;
    const { c, ctx, point, rect, dot, line, text } = canvas('Wire Walk', 800, 476);
    const ink = '#121e33',
      gold = '#ffd46b',
      white = '#f1f6ff',
      rose = '#ff827e',
      mint = '#78f0c0',
      blue = '#7bcaff';
    let f,
      q,
      grip = null,
      flash = 0,
      msg = '',
      preview = false;
    const best = () => unpack(f, s.best[s.page]),
      radius = () => f.width + (s.wide ? 15 : 0);
    const sec = (t) => (t / 1000).toFixed(2) + 's';
    function ring(p, r, col, w) {
      ctx.beginPath();
      ctx.arc(...p, r, 0, Math.PI * 2);
      ctx.lineWidth = w;
      ctx.strokeStyle = col;
      ctx.stroke();
    }
    function draw() {
      rect(0, 0, 800, 476, ink);
      for (let i = 0; i < 25; i++)
        for (let j = 0; j < 12; j++) dot(i * 33 + 5, 69 + 30 * j, 1.8, '#314665');
      rect(0, 0, 800, 49, '#213452');
      text(s.page + 1 + '/12  ' + f.name, 18, 25, 25, white, 'left');
      text('Gold ' + f.limit + 's', 780, 25, 25, gold, 'right');
      const end = f.nodes.at(-1);
      for (let i = 1; i < f.nodes.length; i++) {
        const a = f.nodes[i - 1],
          b = f.nodes[i];
        line(...a, ...b, '#061526', 16);
        line(...a, ...b, blue, 8);
        if (f.dist[i - 1] < q.d) line(...a, ...at(f, Math.min(q.d, f.dist[i])), mint, 9);
      }
      for (let i = 0; i < f.nodes.length - 1; i++) {
        const p = f.nodes[i];
        dot(...p, 9, f.dist[i] <= q.d ? mint : blue);
        if (f.pins.includes(f.dist[i])) {
          dot(...p, 15, rose);
          dot(...p, 7, ink);
        }
      }
      dot(...end, 20, gold);
      dot(...end, 14, ink);
      text('✓', ...end, 24, gold);
      if (!q.done) {
        const j = f.dist.findIndex((n) => n > q.d + 4);
        if (j >= 0) ring(f.nodes[j], 22, '#ffdb7899', 3);
        const p = at(f, Math.min(f.length, q.d + 52)),
          v = at(f, Math.min(f.length, q.d + 55));
        ctx.save();
        ctx.translate(...p);
        ctx.rotate(Math.atan2(v[1] - p[1], v[0] - p[0]));
        line(-8, -10, 3, 0, white, 4);
        line(-8, 10, 3, 0, white, 4);
        ctx.restore();
      }
      if (preview)
        for (let i = 1; i < f.nodes.length; i++) {
          const [x, y] = f.nodes[i];
          text(i, x, y - 29, 22, white);
        }
      const [x, y] = q.p,
        col = flash ? rose : q.done ? mint : gold;
      line(x, y + radius(), x, y + radius() + 22, col, 8);
      ring(q.p, radius() + 4, ink, 12);
      ring(q.p, radius() + 4, col, 6);
      dot(x, y, 4, white);
      rect(0, 430, 800, 46, '#213452');
      rect(0, 426, (800 * q.d) / f.length, 5, mint);
      text(q.done ? 'Connected' : s.wide ? 'Wide ring' : 'Normal ring', 18, 452, 23, col, 'left');
      const r = best();
      text(r.done ? 'Best ' + sec(cost(r)) : 'Best —', 780, 452, 23, white, 'right');
    }
    function update(n = 0) {
      s.logs[s.page] = pack(q);
      let r = best();
      if (q.done && (stars(f, q) > stars(f, r) || (stars(f, q) === stars(f, r) && cost(q) < cost(r))))
        s.best[s.page] = pack(q);
      const sum = circuits.reduce((a, g, i) => a + stars(g, unpack(g, s.best[i])), 0),
        pct = Math.floor((100 * q.d) / f.length);
      metrics(['Wire', pct + '%'], ['Buzzes', q.hits], ['Time', sec(cost(q))], ['Stars', sum + '/36']);
      size.textContent = s.wide ? 'Narrow ring' : 'Widen ring';
      size.disabled = q.done;
      labels.textContent = preview ? 'Hide numbers' : 'Number bends';
      const note = q.done
        ? stars(f, q) +
          ' of 3 stars. ' +
          (stars(f, q) === 3 ? 'Perfect circuit!' : 'Try a faster, clean run.') +
          ' N for next wire.'
        : msg || 'Drag the ring or tap the next bend in order. Gold outlines your next target.';
      say(note);
      const p = f.nodes.find((_, i) => f.dist[i] > q.d + 4) || f.nodes.at(-1);
      c.setAttribute(
        'aria-label',
        f.name +
          '. ' +
          note +
          ' ' +
          pct +
          '% complete. Ring ' +
          q.p.map(Math.round).join(', ') +
          '. Next ' +
          p.join(', ') +
          '. ' +
          (s.wide ? 'Wide' : 'Normal') +
          ' ring. ' +
          q.hits +
          ' buzzes.',
      );
      score(sum, n);
      draw();
    }
    function open(d) {
      grip = null;
      flash = 0;
      msg = '';
      s.page = (s.page + d + 12) % 12;
      f = circuits[s.page];
      q = unpack(f, s.logs[s.page]);
      update();
    }
    function travel(p, ms) {
      if (q.done) return;
      const a = q;
      p = [Math.min(799, Math.max(0, p[0])), Math.min(423, Math.max(51, p[1]))];
      q = move(f, q, p, s.wide, ms);
      q.time = Math.min(1e9, q.time);
      q.hits = Math.min(9999, q.hits);
      msg = '';
      if (q.hits > a.hits) {
        grip = null;
        flash = 0.38;
        msg = 'Buzz! Back a short way. Follow the arrow. W widens your ring.';
      }
      if (q.done) grip = null;
      update(Number(q.done || q.hits > a.hits || Math.floor(q.peak / 100) > Math.floor(a.peak / 100)));
    }
    const size = button('Widen ring', () => {
      s.wide = !s.wide;
      msg = s.wide
        ? 'Extra clearance costs more time per inch.'
        : 'Normal clearance. Red joints are tighter.';
      update();
    });
    const labels = button('Number bends', () => {
      preview = !preview;
      update();
    });
    const retry = button('Retry', () => {
      s.logs[s.page] = [];
      open(0);
    });
    button('Previous', () => open(-1));
    button('Next wire', () => open(1));
    function step(dx, dy) {
      travel([q.p[0] + 10 * dx, q.p[1] + 10 * dy], 55);
    }
    hotkeys({
      ArrowRight: () => step(1, 0),
      ArrowLeft: () => step(-1, 0),
      ArrowDown: () => step(0, 1),
      ArrowUp: () => step(0, -1),
      w: () => size.click(),
      b: () => labels.click(),
      r: () => retry.click(),
      n: () => open(1),
      j: () => open(-1),
    });
    c.onpointerdown = (e) => {
      if (q.done) return;
      const p = point(e);
      // Allow a fingertip to cover the next small joint. Still test the full path to it.
      const target = f.nodes.find((_, i) => f.dist[i] > q.d + 4) || f.nodes.at(-1);
      if (gap(target, p) <= 24 && gap(target, q.p) > 3) {
        travel(target, 400);
        return;
      }
      if (gap(q.p, p) > radius() + 14) {
        travel(p, 400);
        return;
      }
      grip = { delta: q.p.map((x, i) => x - p[i]), t: e.timeStamp || 0 };
      c.setPointerCapture?.(e.pointerId);
    };
    c.onpointermove = (e) => {
      if (!grip) return;
      const t = e.timeStamp || 0,
        ms = Math.max(0, t - grip.t);
      grip.t = t;
      travel(
        point(e).map((x, i) => x + grip.delta[i]),
        ms,
      );
    };
    c.onpointerup = (e) => {
      if (
        grip &&
        e &&
        gap(
          q.p,
          point(e).map((x, i) => x + grip.delta[i]),
        ) > 1
      )
        c.onpointermove(e);
      grip = null;
    };
    c.onpointercancel = c.onlostpointercapture = () => {
      grip = null;
    };
    loop((dt) => {
      if (flash > 0) {
        flash = Math.max(0, flash - dt);
        if (!flash) draw();
      }
    });
    guide(
      'Trace the wire to the checkmark by dragging or tapping along straight sections. B numbers the bends. Arrows nudge the ring. Red joints reduce clearance. W widens the ring at a time cost. Time counts movement only, with a minimum charge for distance. Each buzz costs 3 seconds. Finish for one star, buzz at most twice for two or finish clean inside gold time for three. R retries, J/N switch wires.',
    );
    circuits.forEach((g, i) => {
      if (!unpack(g, s.best[i]).done) s.best[i] = [];
    });
    open(0);
  }
  if (typeof module !== 'undefined')
    module.exports = { wirewalk, circuits, start, move, at, pack, unpack, cost, stars };
  else root.Cabinets.games.wirewalk = wirewalk;
})(globalThis);
