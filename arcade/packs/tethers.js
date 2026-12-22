(function (root) {
  'use strict';
  const xy = (i) => [i % 6, Math.floor(i / 6)];
  const cross = ([x, y], [a, b], [p, q]) => (a - x) * (q - y) - (b - y) * (p - x);
  function hull(pegs) {
    const sorted = pegs.slice().sort((a, b) => (a % 6) - (b % 6) || a - b);
    function chain(row) {
      const out = [];
      for (const p of row) {
        while (out.length >= 2 && cross(xy(out.at(-2)), xy(out.at(-1)), xy(p)) <= 0) out.pop();
        out.push(p);
      }
      return out.slice(0, -1);
    }
    return sorted.length < 3 ? sorted : chain(sorted).concat(chain(sorted.reverse()));
  }
  // Objects have a visible radius. Even touching a red spark breaks the band.
  const dist = (a, b) => {
    const [x, y] = xy(a),
      [p, q] = xy(b);
    return Math.hypot(x - p, y - q);
  };
  function loopInfo(f, pegs) {
    const rim = hull(pegs);
    const d = rim.reduce((v, a, i) => v + dist(a, rim[(i + 1) % rim.length]), 0);
    const length = Math.round(10 * d);
    function inside(p, pad) {
      return (
        rim.length >= 3 &&
        rim.every((a, i) => {
          const b = rim[(i + 1) % rim.length];
          return cross(xy(a), xy(b), p) >= pad * dist(a, b) - 1e-7;
        })
      );
    }
    let mask = 0,
      red = 0;
    for (const [i, p] of f.stars.entries()) if (inside(p, 0.13)) mask |= 1 << i;
    for (const [i, p] of f.sparks.entries()) if (inside(p, -0.13)) red |= 1 << i;
    return { rim, mask, red, length };
  }
  const count = (n) => (n === 0 ? 0 : 1 + count(n & (n - 1)));
  function judge(f, bands) {
    const loops = bands.map((b) => loopInfo(f, b)),
      length = loops.reduce((a, b) => a + b.length, 0);
    const mask = loops.reduce((m, b) => m | b.mask, 0),
      red = loops.reduce((m, b) => m | b.red, 0);
    const full =
      count(mask) === f.stars.length &&
      !red &&
      loops.every((p, i) => p.mask !== 0 && p.rim.length === bands[i].length) &&
      length <= f.limit;
    const stars = full ? (length <= f.par ? 3 : length <= Math.floor((f.par + f.limit) / 2) ? 2 : 1) : 0;
    return { loops, mask, red, length, full, stars };
  }
  function candidates(f) {
    const options = [];
    function extend(pegs, start) {
      if (pegs.length >= 3) {
        const r = loopInfo(f, pegs);
        if (r.rim.length === pegs.length && r.mask && !r.red && r.length <= f.limit)
          options.push({ ...r, pins: pegs.reduce((m, i) => m | (1 << f.pegs.indexOf(i)), 0) });
      }
      if (pegs.length < f.max)
        for (let i = start; i < f.pegs.length; i++) extend(pegs.concat(f.pegs[i]), i + 1);
    }
    extend([], 0);
    return options;
  }
  function plans(f, all = candidates(f)) {
    const solutions = [];
    const full = (1 << f.stars.length) - 1;
    if (f.bands === 1) {
      for (const a of all) if (a.mask === full) solutions.push({ length: a.length, bands: [a.rim] });
    } else {
      for (let i = 0; i < all.length; i++) {
        const a = all[i];
        for (let j = i + 1; j < all.length; j++) {
          const b = all[j];
          if ((a.mask | b.mask) === full && !(a.pins & b.pins) && a.length + b.length <= f.limit)
            solutions.push({ length: a.length + b.length, bands: [a.rim, b.rim] });
        }
      }
    }
    return solutions.sort((a, b) => a.length - b.length);
  }
  const pt = (n) => [(n % 5) + 0.5, Math.floor(n / 5) + 0.5];
  // The peg grid is six across, while stars and sparks sit in the five gaps.
  const sheets = [
    ['First light', [0, 1, 16, 18, 20, 21, 32, 34], 1, 3, [7, 10], [], 109, 116],
    ['Little dipper', [0, 4, 5, 7, 12, 22, 25, 30], 1, 3, [0, 5, 10], [8], 154, 171],
    ['Goldfinch', [4, 8, 10, 13, 21, 22, 23, 24, 28], 1, 4, [8, 14, 18], [15, 16], 104, 118],
    ['Sundial', [1, 10, 12, 15, 18, 23, 27, 31, 32], 1, 4, [1, 6, 8, 17], [3, 10], 122, 149],
    ['Half moon', [1, 4, 8, 12, 13, 16, 24, 26, 33, 34], 1, 5, [6, 10, 12, 17, 18], [0, 2, 4], 136, 156],
    ['Twin sails', [5, 9, 14, 18, 25, 28, 29, 31, 33, 35], 2, 3, [9, 14, 21, 22], [7, 16], 217, 241],
    ['The hare', [2, 4, 7, 11, 13, 19, 23, 25, 30, 33, 35], 2, 3, [8, 14, 16, 17, 20], [2, 5], 237, 267],
    [
      'Wishing well',
      [2, 8, 11, 13, 14, 15, 20, 22, 24, 33, 34],
      2,
      4,
      [2, 11, 15, 18, 23],
      [4, 14, 22],
      207,
      235,
    ],
    [
      'Harp strings',
      [0, 2, 5, 6, 7, 12, 14, 16, 17, 20, 28, 32],
      2,
      4,
      [0, 2, 9, 11, 13, 22],
      [1, 21, 24],
      241,
      253,
    ],
    [
      'Cat’s cradle',
      [0, 5, 8, 10, 13, 19, 20, 23, 26, 29, 32, 34],
      2,
      4,
      [4, 8, 9, 13, 17, 23],
      [0, 10, 15, 18],
      216,
      238,
    ],
    [
      'Rocking horse',
      [0, 8, 10, 12, 15, 16, 17, 18, 25, 29, 30, 31, 33],
      2,
      5,
      [0, 6, 10, 14, 19, 20],
      [8, 9, 17, 24],
      208,
      238,
    ],
    [
      'Fire and ice',
      [2, 4, 6, 8, 14, 16, 18, 20, 23, 30, 31, 32, 33],
      2,
      5,
      [2, 3, 8, 11, 15, 21, 22],
      [4, 6, 13, 24],
      168,
      198,
    ],
    [
      'Crescent bay',
      [0, 4, 10, 14, 16, 17, 20, 22, 25, 26, 28, 29, 34, 35],
      2,
      5,
      [0, 6, 9, 11, 12, 18, 24],
      [2, 4, 15, 16, 23],
      241,
      269,
    ],
    [
      'Northern crown',
      [1, 3, 8, 11, 12, 17, 18, 20, 25, 28, 31, 32, 33, 34],
      2,
      5,
      [1, 2, 3, 6, 11, 14, 18, 22],
      [0, 16, 20, 21, 23],
      226,
      256,
    ],
  ].map(([name, pegs, bands, max, stars, sparks, par, limit]) => ({
    name,
    pegs,
    bands,
    max,
    stars: stars.map(pt),
    sparks: sparks.map(pt),
    par,
    limit,
  }));
  const pack = (f, bands) =>
    bands.reduce(
      (n, b, i) => n + b.reduce((m, p) => m | (1 << f.pegs.indexOf(p)), 0) * 2 ** (14 * i),
      0,
    );
  const unpack = (f, n) =>
    Array.from({ length: f.bands }, (_, i) => f.pegs.filter((_, j) => n & (1 << (14 * i + j))));
  function legal(f, n) {
    const b = unpack(f, n),
      flat = b.flat();
    return (
      pack(f, b) === n && new Set(flat).size === flat.length && b.every((row) => row.length <= f.max)
    );
  }
  function adjust(f, bands, active, p, to = p) {
    if (!f.pegs.includes(p) || !f.pegs.includes(to)) return;
    const draft = bands.map((b) => b.slice()),
      which = draft.findIndex((b) => b.includes(p));
    if (to !== p) {
      if (which < 0 || draft.some((b) => b.includes(to))) return;
      draft[which][draft[which].indexOf(p)] = to;
    } else if (which >= 0) draft[which].splice(draft[which].indexOf(p), 1);
    else if (draft[active].length < f.max) draft[active].push(p);
    else return;
    return draft;
  }
  function suggest(f, bands, gold) {
    let goal,
      best = Infinity;
    for (const sol of plans(f)) {
      if (gold && sol.length > f.par) break;
      const targets = f.bands === 2 ? [sol.bands, sol.bands.slice().reverse()] : [sol.bands];
      for (const dest of targets) {
        const diff = dest.reduce(
          (n, b, i) => n + b.length + bands[i].length - 2 * b.filter((p) => bands[i].includes(p)).length,
          0,
        );
        if (diff < best) {
          goal = dest;
          best = diff;
        }
      }
    }
    for (let i = 0; i < f.bands; i++)
      for (const p of bands[i]) if (!goal[i].includes(p)) return { p, i, remove: true };
    for (let i = 0; i < f.bands; i++)
      for (const p of goal[i]) if (!bands[i].includes(p)) return { p, i, remove: false };
  }
  function tethers(u) {
    const { s, canvas, metrics, score, guide, button, say, hotkeys, stage, el } = u;
    const { c, ctx, point, line, rect, bg, dot, text } = canvas(
      'Star Tethers pegboard. Tap named pegs or drag an existing loop corner to a free peg.',
      600,
      590,
    );
    const cyan = '#79ecff',
      purple = '#de99ff',
      yellow = '#ffda72',
      red = '#ff6577',
      ink = '#15152e',
      white = '#fff6d7',
      mint = '#a2ffc5',
      col = [cyan, purple],
      names = ['Blue', 'Violet'];
    const pos = ([x, y]) => [85 + x * 86, 78 + y * 86],
      pin = (p) => pos(xy(p)),
      label = (i) => String.fromCharCode(65 + i),
      fmt = (n) => (n / 10).toFixed(1);
    const dock = el('div', stage);
    dock.style.cssText =
      'display:flex;flex-wrap:wrap;gap:5px;max-width:560px;margin:0 auto;justify-content:center;padding:7px';
    let f,
      bands,
      hint,
      mirror = false,
      from = -1,
      hover = -1,
      active = 0;
    const log = () => s.drafts[s.page],
      best = () => s.best[s.page];
    const total = () =>
      s.best.reduce((sum, n, i) => sum + (n ? judge(sheets[i], unpack(sheets[i], n)).stars : 0), 0);
    function polygon(rim, color) {
      if (rim.length < 2) return;
      ctx.beginPath();
      for (const [j, p] of rim.entries()) {
        const [a, b] = pin(p);
        if (!j) ctx.moveTo(a, b);
        else ctx.lineTo(a, b);
      }
      ctx.closePath();
      ctx.fillStyle = color + '32';
      ctx.fill();
      for (let i = 0; i < rim.length; i++) {
        const [a, b] = pin(rim[i]),
          [x, y] = pin(rim[(i + 1) % rim.length]);
        line(a, b, x, y, ink, 9);
        line(a, b, x, y, color, 5);
      }
    }
    function draw(shown = bands) {
      const r = judge(f, shown);
      bg('#161832');
      for (let i = 0; i < 6; i++) {
        line(85 + 86 * i, 78, 85 + 86 * i, 508, '#303453');
        line(85, 78 + 86 * i, 515, 78 + 86 * i, '#303453');
        for (let j = 0; j < 6; j++) dot(...pos([i, j]), 5, '#404667');
      }
      r.loops.forEach((o, i) => polygon(o.rim, col[i]));
      for (const [j, p] of f.stars.entries()) {
        const [a, b] = pos(p),
          ok = r.mask & (1 << j);
        dot(a, b, 21, ok ? '#236058' : ink);
        dot(a, b, 16, ok ? mint : yellow);
        text('★', a, b, 24, ink);
        if (ok) text('✓', a + 17, b - 16, 22, mint);
      }
      for (const [j, p] of f.sparks.entries()) {
        const [a, b] = pos(p);
        if (r.red & (1 << j)) dot(a, b, 24, '#bb3149');
        dot(a, b, 17, ink);
        for (let h = 0; h < 4; h++)
          line(
            a + Math.cos((h * Math.PI) / 4) * 15,
            b + Math.sin((h * Math.PI) / 4) * 15,
            a - Math.cos((h * Math.PI) / 4) * 15,
            b - Math.sin((h * Math.PI) / 4) * 15,
            red,
            6,
          );
        dot(a, b, 5, white);
      }
      for (const [j, p] of f.pegs.entries()) {
        const [a, b] = pin(p),
          owner = shown.findIndex((row) => row.includes(p)),
          loose = owner >= 0 && !r.loops[owner].rim.includes(p);
        const color = owner < 0 ? white : loose ? red : col[owner];
        if (hint?.p === p || p === hover) dot(a, b, 33, yellow);
        dot(a, b + 4, 26, ink);
        dot(a, b, 23, color);
        dot(a, b, 18, owner < 0 ? '#323654' : color);
        text(label(j), a, b, 24, owner < 0 ? white : ink);
      }
      text(s.page + 1 + ' · ' + f.name, 14, 23, 22, white, 'left');
      text('Gold ≤ ' + fmt(f.par), 584, 23, 22, yellow, 'right');
      rect(0, 545, 600, 45, ink);
      r.loops.forEach((o, i) => {
        text(
          (i === active ? '› ' : '') +
            names[i] +
            ' ' +
            shown[i].length +
            '/' +
            f.max +
            ' · ' +
            fmt(o.length),
          f.bands === 1 ? 300 : 150 + 300 * i,
          568,
          21,
          col[i],
        );
      });
    }
    function show(msg = '', action = 0) {
      const r = judge(f, bands);
      s.active[s.page] = active;
      metrics(
        ['Stars inside', count(r.mask) + '/' + f.stars.length],
        ['Length', fmt(r.length)],
        ['Limit', fmt(f.limit)],
        ['Medals', total() + '/42'],
      );
      toggle.disabled = f.bands < 2 || mirror;
      toggle.textContent = f.bands === 2 ? 'Use ' + names[1 - active] : 'Single band';
      undo.disabled = mirror || !log().length;
      clear.disabled = mirror || !log().length;
      review.disabled = !best();
      review.textContent = mirror ? 'Back to draft' : 'Best loops';
      tip.disabled = mirror || r.stars === 3;
      route.disabled = mirror || r.stars === 3;
      for (let j = 0; j < buttons.length; j++) {
        const b = buttons[j],
          i = bands.findIndex((row) => row.includes(f.pegs[j]));
        b.hidden = j >= f.pegs.length;
        b.disabled = mirror;
        b.style.cssText =
          'min-width:38px;padding:9px 8px;font:700 16px monospace;' +
          (i >= 0 ? 'color:' + ink + ';background:' + col[i] : '');
        b.setAttribute('aria-label', label(j) + (i < 0 ? ' free' : ' ' + names[i]));
      }
      let message = msg;
      if (!message) {
        if (mirror)
          message = 'Saved loops · ' + r.stars + ' of 3 medals. Back to draft keeps your work.';
        else if (r.full)
          message =
            r.stars === 3
              ? 'Perfect fit! You found the shortest loops.'
              : 'All stars safe! ' +
                r.stars +
                ' of 3 medals. Save ' +
                fmt(r.length - f.par) +
                ' more for gold.';
        else if (r.red) message = 'A red spark touches the band or lies inside. Move the loop clear.';
        else if (r.loops.some((o, i) => o.rim.length < bands[i].length))
          message = 'Remove the red peg. It sits inside a taut loop and cannot pull it inward.';
        else if (r.length > f.limit)
          message = 'Too much stretch. Shorten your loops by ' + fmt(r.length - f.limit) + ' or more.';
        else if (f.bands > 1 && bands[active].length === f.max && !bands[1 - active].length)
          message = 'Switch bands to wrap the remaining stars. Each loop needs its own pegs.';
        else if (f.bands > 1 && count(r.mask) === f.stars.length)
          message = 'Each band must enclose at least one star.';
        else
          message =
            names[active] +
            ' band · ' +
            (bands[active].length < 3
              ? 'Tap pegs to form a tight loop around gold stars.'
              : 'Stars must fit fully inside a loop. Drag a corner to move it.');
      }
      say(message);
      draw();
      score(total(), action);
    }
    function load() {
      f = sheets[s.page];
      active = f.bands === 1 ? 0 : s.active[s.page];
      from = hover = -1;
      mirror = false;
      hint = null;
      s.drafts[s.page] = log().filter((n) => legal(f, n));
      if (!legal(f, best()) || !judge(f, unpack(f, best())).full) s.best[s.page] = 0;
      bands = unpack(f, log().at(-1) || 0);
      show();
    }
    function commit(next) {
      const n = pack(f, next);
      const row = log();
      row.push(n);
      if (row.length > 128) row.shift();
      const r = judge(f, next);
      if (r.full && (!best() || r.length < judge(f, unpack(f, best())).length)) s.best[s.page] = n;
      bands = next;
      hint = null;
      show('', 1);
    }
    function select(p, to = p) {
      if (mirror || p === undefined) return;
      const next = adjust(f, bands, active, p, to);
      if (next) commit(next);
      else
        show(
          to !== p
            ? 'Drag a corner onto an unused peg.'
            : 'This band is full. Tap a used peg to release it.',
        );
    }
    function advice(gold) {
      hint = suggest(f, bands, gold);
      if (!hint) {
        show('Your loops already fit. Ask for a gold hint to tighten them.');
        return;
      }
      active = hint.i;
      show(
        (gold ? 'Gold · ' : '') +
          (hint.remove ? 'Release ' : 'Attach ') +
          label(f.pegs.indexOf(hint.p)) +
          ' on the ' +
          names[active] +
          ' band.',
      );
    }
    function visit(d) {
      s.page = (s.page + d + 14) % 14;
      load();
    }
    const keys = {};
    const buttons = Array.from({ length: 14 }, (_, j) => {
      const tap = () => select(f.pegs[j]);
      keys[label(j).toLowerCase()] = tap;
      return button(label(j), tap, dock);
    });
    const toggle = button('Use Violet', () => {
      active = 1 - active;
      hint = null;
      show();
    });
    const undo = button('Undo', () => {
      log().pop();
      bands = unpack(f, log().at(-1) || 0);
      hint = null;
      show();
    });
    const clear = button('Clear', () => {
      if (bands.flat().length) commit(unpack(f, 0));
    });
    const tip = button('Hint', () => advice(false)),
      route = button('Gold hint', () => advice(true));
    const review = button('Best loops', () => {
      mirror = !mirror;
      hint = null;
      bands = unpack(f, mirror ? best() : log().at(-1) || 0);
      show();
    });
    button('Previous', () => visit(-1));
    button('Next sky', () => visit(1));
    function locate(e) {
      const [x, y] = point(e);
      return (
        f.pegs.find((p) => {
          const [a, b] = pin(p);
          return Math.hypot(a - x, b - y) < 40;
        }) ?? -1
      );
    }
    c.onpointerdown = (e) => {
      if (!mirror) {
        from = locate(e);
        if (from >= 0) c.setPointerCapture?.(e.pointerId);
      }
    };
    c.onpointermove = (e) => {
      if (from < 0) return;
      hover = locate(e);
      draw(hover === from ? bands : adjust(f, bands, active, from, hover) || bands);
    };
    c.onpointerup = (e) => {
      const a = from,
        b = locate(e);
      hover = from = -1;
      if (a >= 0 && b >= 0) select(a, b);
      else draw();
    };
    c.onlostpointercapture = c.onpointercancel = () => {
      from = hover = -1;
      draw();
    };
    hotkeys({
      ...keys,
      ' ': () => toggle.click(),
      u: () => undo.click(),
      t: () => tip.click(),
      y: () => route.click(),
      v: () => review.click(),
      ArrowLeft: () => visit(-1),
      ArrowRight: () => visit(1),
    });
    guide(
      'Tap pegs or press their letters in any order. A rubber band pulls tight around the outside pegs. Tap again to release, or drag to a free peg. Each loop must hold a star. Keep red sparks outside, including the line itself. Later skies use two bands. They can cross but cannot share pegs. Space switches bands. U undoes, T hints, Y aims for gold and V shows your best loops. Use ← and → to change skies. Length rounds to tenths per loop.',
    );
    load();
  }
  if (typeof module !== 'undefined')
    module.exports = {
      tethers,
      sheets,
      hull,
      loopInfo,
      judge,
      plans,
      adjust,
      pack,
      unpack,
      legal,
      suggest,
    };
  else root.Cabinets.games.tethers = tethers;
})(globalThis);
