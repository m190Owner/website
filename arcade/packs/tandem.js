(function (root) {
  'use strict';
  // Two divers share one tank. Moving a loaded diver costs more air,
  // and waiting underwater costs one unit for every partner move.
  const goals = [17, 21, 24, 18, 27, 25, 27, 32, 39, 34, 39, 46];
  const sites = [
    [
      'Glass bay',
      24,
      3,
      [
        [1, 3, 1],
        [2, 4, 1],
        [4, 10, 1],
        [5, 13, 1],
      ],
    ],
    [
      'Old jetty',
      33,
      3,
      [
        [1, 3, 1],
        [2, 5, 2],
        [3, 4, 1],
        [4, 9, 2],
        [6, 11, 2],
      ],
    ],
    [
      'Red buoy',
      35,
      4,
      [
        [1, 4, 2],
        [3, 5, 1],
        [4, 7, 1],
        [5, 8, 2],
        [7, 24, 1],
      ],
    ],
    [
      'Sail loft',
      34,
      2,
      [
        [1, 4, 1],
        [2, 5, 1],
        [3, 7, 2],
        [5, 8, 1],
        [6, 18, 1],
      ],
    ],
    [
      'Anchor bend',
      38,
      3,
      [
        [2, 6, 1],
        [3, 7, 2],
        [4, 6, 1],
        [5, 11, 2],
        [6, 8, 1],
        [7, 21, 1],
      ],
    ],
    [
      'Old ferry',
      44,
      4,
      [
        [1, 3, 1],
        [2, 7, 2],
        [4, 7, 1],
        [6, 8, 1],
        [7, 11, 2],
        [8, 14, 2],
      ],
    ],
    [
      'Blue wheel',
      43,
      3,
      [
        [1, 3, 1],
        [3, 7, 2],
        [4, 7, 1],
        [5, 10, 2],
        [6, 9, 1],
        [7, 10, 1],
        [8, 24, 1],
      ],
    ],
    [
      'Sunk fort',
      48,
      2,
      [
        [1, 5, 1],
        [2, 5, 1],
        [3, 9, 2],
        [4, 7, 1],
        [6, 12, 2],
        [7, 10, 1],
        [8, 27, 1],
      ],
    ],
    [
      'Cobalt drift',
      53,
      4,
      [
        [1, 4, 1],
        [2, 7, 1],
        [4, 9, 2],
        [6, 12, 2],
        [7, 11, 1],
        [8, 11, 1],
        [9, 18, 2],
      ],
    ],
    [
      'Copper reef',
      51,
      3,
      [
        [2, 6, 2],
        [3, 7, 1],
        [4, 7, 1],
        [5, 9, 2],
        [7, 12, 1],
        [8, 13, 2],
        [9, 30, 1],
      ],
    ],
    [
      'City gate',
      56,
      2,
      [
        [1, 5, 1],
        [2, 5, 1],
        [3, 10, 2],
        [5, 8, 1],
        [6, 11, 1],
        [7, 13, 2],
        [8, 12, 1],
        [9, 33, 1],
      ],
    ],
    [
      'Last light',
      53,
      3,
      [
        [1, 4, 1],
        [2, 6, 1],
        [3, 7, 1],
        [4, 9, 2],
        [5, 10, 1],
        [6, 10, 1],
        [7, 13, 2],
        [8, 12, 1],
        [9, 39, 1],
      ],
    ],
  ].map(([name, air, rope, cache], i) => ({
    target: goals[i],
    name,
    air,
    rope,
    cache,
    deep: cache.at(-1)[0],
  }));
  const start = (f) => ({ pos: [0, 0], loads: [0, 0], taken: 0, air: f.air, value: 0, done: false });
  const steps = [1, 2, -1, -2, 0];
  function swim(f, r, n, unlimited = false) {
    if (!Number.isInteger(n) || n < 0 || n > 10 || r.done) return null;
    if (n === 10) return r.taken && !r.pos.some(Boolean) ? { ...r, done: true } : null;
    const p = Math.floor(n / 5),
      d = steps[n % 5],
      z = r.pos[p] + d;
    if (z < 0 || z > f.deep || Math.abs(z - r.pos[1 - p]) > f.rope) return null;
    const a = { ...r, pos: r.pos.slice(), loads: r.loads.slice() };
    a.air -= 1 + Number(r.pos[1 - p] > 0);
    if (d) {
      a.air -= Math.abs(d) - 1 + (d < 0 ? r.loads[p] : 0);
      a.pos[p] = z;
    } else {
      const k = f.cache.findIndex((c) => c[0] === z);
      if (k < 0 || r.taken & (1 << k)) return null;
      const [, value, weight] = f.cache[k];
      if (a.loads[p] + weight > 3) return null;
      a.taken |= 1 << k;
      a.loads[p] += weight;
      a.value += value;
    }
    if (!z) a.loads[p] = 0;
    return !unlimited && a.air < 0 ? null : a;
  }
  function replay(f, log) {
    let r = start(f),
      count = 0;
    for (const n of log) {
      const a = swim(f, r, n);
      if (!a) break;
      r = a;
      count++;
    }
    return { ...r, count };
  }
  // Exact air reserve for the cheapest joint return. Going deeper
  // cannot shorten a return or release a load.
  function reserve(f, r, memo = new Map()) {
    if (!r.pos[0] && !r.pos[1]) return 0;
    const key = r.pos.join(',') + '/' + r.loads.join(',');
    if (memo.has(key)) return memo.get(key);
    let cost = Infinity;
    for (const n of [2, 3, 7, 8]) {
      const a = swim(f, r, n, true);
      if (a) cost = Math.min(cost, r.air - a.air + reserve(f, a, memo));
    }
    memo.set(key, cost);
    return cost;
  }
  function solve(f, r = start(f)) {
    const q = [{ a: r, path: [] }],
      seen = new Map(),
      memo = new Map();
    let best = null;
    for (let i = 0; i < q.length; i++) {
      const { a, path } = q[i];
      if (a.done) continue;
      if (
        a.taken &&
        !a.pos.some(Boolean) &&
        (!best || a.value > best.value || (a.value === best.value && a.air > best.air))
      ) {
        best = { path: path.concat(10), value: a.value, air: a.air };
      }
      for (let n = 0; n < 10; n++) {
        const b = swim(f, a, n);
        if (!b || b.air < reserve(f, b, memo)) continue;
        const key =
          b.taken * 10000 +
          Math.min(b.pos[0] * 4 + b.loads[0], b.pos[1] * 4 + b.loads[1]) * 100 +
          Math.max(b.pos[0] * 4 + b.loads[0], b.pos[1] * 4 + b.loads[1]);
        if ((seen.get(key) ?? -1) >= b.air) continue;
        seen.set(key, b.air);
        q.push({ a: b, path: path.concat(n) });
      }
    }
    return best;
  }
  const labels = ['Down 1', 'Down 2', 'Up 1', 'Up 2', 'Lift'];
  function stars(f, r) {
    return r.done ? 1 + Number(r.value >= Math.ceil(f.target * 0.75)) + Number(r.value >= f.target) : 0;
  }
  function tandem(u) {
    const { s, canvas, say, score, guide, metrics, button, hotkeys, loop } = u;
    const { c, ctx, rect, dot, line, text, point } = canvas(
      'Two divers connected by a depth tether',
      816,
      516,
    );
    const ink = '#0c1932',
      gold = '#ffcb65',
      mint = '#82e7ce',
      rose = '#ff856f',
      white = '#fff6d8',
      sea = '#76dfff',
      panel = '#25345a';
    const team = ['Blue', 'Gold'],
      colors = [sea, gold];
    const log = () => s.logs[s.page],
      record = () => s.best[s.page];
    const actions = 'qwertasdfgx';
    const names = (n) => (n === 10 ? 'Dock' : team[Math.floor(n / 5)] + ' ' + labels[n % 5]);
    let f,
      r,
      review = -1,
      tip = -1,
      msg = '',
      anim = null,
      legal;
    function diver(p, z) {
      const x = 131 + p * 171,
        y = 42 + z * 49,
        k = p ? -1 : 1,
        tint = colors[p];
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(k, 1);
      rect(-36, -8, 43, 19, ink);
      for (const j of [-1, 1]) line(-31, 0, -51, j * 10, tint, 7);
      rect(-26, -15, 30, 9, tint);
      dot(9, 0, 19, tint);
      dot(12, -1, 14, ink);
      dot(17, -5, 5, white);
      for (let i = 0; i < 3; i++) rect(-27 + i * 11, 8, 9, 9, r.loads[p] > i ? gold : '#42587b');
      ctx.restore();
    }
    function draw() {
      const bg = ctx.createLinearGradient(0, 0, 0, 516);
      bg.addColorStop(0, '#268da9');
      bg.addColorStop(1, '#101935');
      rect(0, 0, 816, 516, bg);
      rect(0, 0, 480, 64, '#5889a2');
      rect(0, 62, 472, 3, mint);
      for (let j = 0; j < 115; j++)
        dot((j * 137) % 466, 76 + ((j * 113) % 430), (j % 3) + 1, '#94e4ed35');
      for (let j = 0; j <= f.deep; j++) {
        const y = 42 + 49 * j;
        text(j || '▲', 25, y, 23, white);
        if (j) rect(46, y + 23, 418, 2, '#a2eeff26');
      }
      for (const [i, [z, v, w]] of f.cache.entries()) {
        const y = 42 + 49 * z,
          delivered = r.taken & (1 << i);
        rect(369, y - 19, 97, 38, delivered ? ink : '#674252');
        if (delivered) text('✓', 416, y, 25, mint);
        else {
          text('+' + v, 401, y + 1, 24, gold);
          for (let j = 0; j < w; j++) rect(435 + j * 13, y - 7, 9, 15, white);
        }
      }
      const depth = r.pos.map((z, i) => (anim ? z * anim.t + anim.pos[i] * (1 - anim.t) : z));
      const taut = Math.abs(r.pos[0] - r.pos[1]) === f.rope;
      line(131, 42 + depth[0] * 49, 302, 42 + depth[1] * 49, taut ? rose : mint, 5);
      depth.forEach((z, p) => diver(p, z));
      rect(480, 0, 336, 516, ink);
      text(f.name, 648, 26, 26, white);
      text('Rope ' + Math.abs(r.pos[0] - r.pos[1]) + '/' + f.rope, 648, 62, 23, taut ? rose : mint);
      for (let p = 0; p < 2; p++) {
        const x = 491 + p * 161;
        text(team[p] + ' ' + r.loads[p] + '/3', x + 76, 102, 21, colors[p]);
        for (let i = 0; i < 5; i++) {
          const n = p * 5 + i,
            y = 128 + i * 61,
            a = legal[n],
            tint = tip === n ? mint : a ? colors[p] : panel;
          rect(x, y, 151, 54, tint);
          text(actions[n].toUpperCase() + ' ' + labels[i], x + 75, y + 19, 22, a ? ink : '#8997b7');
          if (a) text('−' + (r.air - a.air) + ' air', x + 75, y + 40, 17, ink);
        }
      }
      rect(492, 443, 312, 60, legal[10] ? mint : panel);
      text(
        r.done ? '★'.repeat(stars(f, r)) : 'X   Dock',
        648,
        474,
        27,
        r.done ? gold : legal[10] ? ink : white,
      );
    }
    function show(actionsTaken = 0) {
      const past = review >= 0,
        path = past ? record().slice(0, review) : log();
      r = replay(f, path);
      if (!past && r.done) {
        const best = replay(f, record());
        if (!best.done || r.value > best.value || (r.value === best.value && r.air > best.air))
          s.best[s.page] = log().slice();
      }
      legal = Array.from({ length: 11 }, (_, i) => (past ? null : swim(f, r, i)));
      buttons.forEach((b, i) => {
        b.disabled = !legal[i];
      });
      undo.disabled = reset.disabled = past || !log().length;
      help.disabled = past || r.done;
      film.disabled = !record().length;
      film.textContent = past ? 'Return' : 'Best dive';
      back.hidden = step.hidden = !past;
      step.disabled = !past || review >= record().length;
      back.disabled = review <= 0;
      const need = reserve(f, r);
      metrics(
        ['Site', s.page + 1 + '/12'],
        ['Air', r.air],
        ['Return', need],
        ['Haul', r.value + ' / ' + f.target],
      );
      let note = r.done
        ? 'Docked! ' + stars(f, r) + '/3 stars. N changes sites.'
        : r.air < need
          ? 'Too little air to return. Undo a move.'
          : legal[10]
            ? 'Dock to score or dive again with the air left.'
            : 'Grab salvage and return both divers. White bars show weight.';
      if (past) note = 'Best dive · use arrows to review.';
      else if (msg) note = msg;
      say(note);
      c.setAttribute(
        'aria-label',
        note +
          ' Depths ' +
          r.pos.join(' and ') +
          '. Tether ' +
          f.rope +
          '. Remaining ' +
          f.cache
            .map(([z, v, w], i) =>
              r.taken & (1 << i) ? '' : 'depth ' + z + ' pays ' + v + ' weight ' + w,
            )
            .filter(Boolean)
            .join(', '),
      );
      draw();
      score(
        s.best.reduce((sum, path, i) => sum + stars(sites[i], replay(sites[i], path)), 0),
        actionsTaken,
      );
    }
    function commit(n) {
      if (!legal[n]) return;
      tip = -1;
      msg = '';
      anim = { t: 0, pos: r.pos };
      log().push(n);
      show(1);
    }
    const buttons = [...actions].map((k, n) => button(names(n), () => commit(n)));
    const undo = button('Undo', () => {
      log().pop();
      open(0);
    });
    const reset = button('Retry', () => {
      log().length = 0;
      open(0);
    });
    const help = button('Plan', () => {
      const a = solve(f, r);
      tip = a ? a.path[0] : -1;
      msg = a
        ? 'Try ' + names(tip) + '. Best possible haul from here is ' + a.value + '.'
        : 'Undo to restore a viable return trip.';
      show();
    });
    const film = button('Best dive', () => {
      review = review < 0 ? 0 : -1;
      anim = null;
      tip = -1;
      msg = '';
      show();
    });
    const back = button('Back', () => {
        review--;
        show();
      }),
      step = button('Step', () => {
        review++;
        show();
      });
    button('Previous', () => open(-1));
    button('Next site', () => open(1));
    function open(d) {
      s.page = (s.page + d + 12) % 12;
      f = sites[s.page];
      anim = null;
      tip = review = -1;
      msg = '';
      log().length = replay(f, log()).count;
      show();
    }
    const keys = {
      u: () => undo.click(),
      p: () => help.click(),
      v: () => film.click(),
      n: () => open(1),
      j: () => open(-1),
      z: () => reset.click(),
      ArrowLeft: () => back.click(),
      ArrowRight: () => step.click(),
    };
    for (const [i, key] of [...actions].entries()) keys[key] = () => buttons[i].click();
    hotkeys(keys);
    c.onpointerdown = (e) => {
      const [x, y] = point(e);
      if (x >= 491 && y >= 443) commit(10);
      else if (x >= 491 && y >= 128 && y < 433) commit((x >= 652 ? 5 : 0) + Math.floor((y - 128) / 61));
      else if (x >= 369 && x < 469) {
        const z = Math.round((y - 42) / 49),
          n = r.pos.findIndex((v, p) => v === z && legal[p * 5 + 4]);
        if (n >= 0) commit(n * 5 + 4);
      }
    };
    loop((dt) => {
      if (!anim) return;
      anim.t += dt * 4;
      if (anim.t >= 1) anim = null;
      draw();
    });
    guide(
      'Lift treasure at your depth. Each diver carries three weight units and unloads at the surface. The rope limits the gap in depth. Spend one air per level or lift, plus one if your partner is submerged. Each upward move also costs your load. Return shows minimum air to get both home. Dock for one star, bring 75% of the target for two or hit it for three. QWERT controls Blue, ASDFG controls Gold, X docks. P plans, U undoes, Z retries, V replays and N/J change sites.',
    );
    s.best.forEach((a, i) => {
      const z = replay(sites[i], a);
      if (!z.done || a.length !== z.count) s.best[i] = [];
    });
    open(0);
  }
  if (typeof module !== 'undefined')
    module.exports = { tandem, sites, start, swim, replay, reserve, solve, stars };
  else root.Cabinets.games.tandem = tandem;
})(globalThis);
