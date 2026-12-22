(function (root) {
  'use strict';
  // Track original coordinates for every layer on each axis. A punch
  // marks the Cartesian product of the two stacks under the tool.
  const sides = ['Left', 'Right', 'Top', 'Bottom'];
  function fold(axis, edge, n) {
    if (n < 1 || n * 2 > axis.length) return null;
    let row = edge ? axis.slice().reverse() : axis;
    const kept = row.slice(n);
    for (let k = 0; k < n; k++) kept[k] = kept[k].concat(row[n - 1 - k].slice().reverse());
    return edge ? kept.reverse() : kept;
  }
  const flat = (n) => Array.from({ length: n }, (_, i) => [i]);
  function fresh(r) {
    return { x: flat(r.w), y: flat(r.h), holes: new Set(), stack: [], cuts: 0, folds: 0 };
  }
  function footprint(r, a, col, row) {
    if (!a.x[col] || !a.y[row]) return [];
    return a.y[row].flatMap((y) => a.x[col].map((x) => x + y * r.w));
  }
  // Fold codes 0..15. 16 unfolds one flap. 17..80 punch the current grid.
  function apply(r, a, k) {
    if (!Number.isInteger(k) || k < 0) return null;
    if (k < 16) {
      if (a.folds >= r.folds) return null;
      const side = k >> 2,
        axis = side < 2 ? 'x' : 'y',
        next = fold(a[axis], side % 2, (k % 4) + 1);
      if (!next) return null;
      return { ...a, [axis]: next, stack: [...a.stack, { x: a.x, y: a.y, k }], folds: a.folds + 1 };
    }
    if (k === 16) {
      const old = a.stack.at(-1);
      return old ? { ...a, x: old.x, y: old.y, stack: a.stack.slice(0, -1) } : null;
    }
    if (a.cuts >= r.cuts) return null;
    const cells = footprint(r, a, (k - 17) % 8, Math.floor((k - 17) / 8));
    if (cells.every((i) => a.holes.has(i))) return null;
    return { ...a, holes: new Set([...a.holes, ...cells]), cuts: a.cuts + 1 };
  }
  function replay(r, history) {
    let a = fresh(r);
    for (const k of history) {
      a = apply(r, a, k);
      if (!a) return null;
    }
    return a;
  }
  function solved(r, a) {
    return a.holes.size === r.pattern.length && r.pattern.every((i) => a.holes.has(i));
  }
  const designs = [
    ['Twin lights', 4, 4, [1, 25]],
    ['Fireflies', 4, 4, [1, 9, 26]],
    ['Paper moon', 5, 5, [5, 9, 18, 25]],
    ['Marigold', 6, 6, [2, 10, 18, 25, 27]],
    ['Butterfly', 6, 6, [6, 9, 0, 17, 26]],
    ['Bridge', 6, 6, [10, 2, 8, 18, 25]],
    ['Meteor', 6, 6, [9, 2, 41, 16, 22]],
    ['Tea leaves', 7, 6, [6, 9, 5, 41, 16, 18]],
    ['Foxglove', 7, 7, [10, 4, 6, 9, 17, 26]],
    ['North star', 8, 8, [3, 11, 1, 9, 17, 26]],
    ['Twin koi', 8, 8, [1, 13, 4, 10, 19, 16, 58, 16, 18]],
    ['Solstice', 8, 8, [3, 11, 1, 9, 17, 16, 26, 16, 36]],
    ['Paper crane', 8, 8, [6, 10, 5, 8, 41, 18, 27]],
    ['Lighthouse', 8, 8, [10, 8, 3, 8, 8, 18, 28, 27]],
    ['Lotus', 8, 8, [3, 11, 0, 8, 17, 16, 26, 16, 35, 44]],
    ['Festival', 8, 8, [3, 11, 1, 9, 17, 16, 16, 19, 33, 44]],
  ].map(([name, w, h, route]) => {
    const folds = route.filter((k) => k < 16).length,
      cuts = route.filter((k) => k > 16).length;
    const pattern = [...replay({ w, h, folds, cuts }, route).holes];
    return { name, w, h, folds, cuts, pattern, route };
  });
  function lantern(u) {
    const { s, button, canvas, hotkeys, score, say, loop, metrics, keys, guide } = u;
    const { c, line, dot, text, rect, point } = canvas(
      'Lantern Press. Select a square on the left sheet. Dots on the right show its unfolded position.',
      736,
      450,
    );
    const ink = '#1c1830',
      cream = '#ffeccb',
      gold = '#ffd16c',
      red = '#ff756c',
      aqua = '#68edd8';
    let a,
      r,
      cx,
      cy,
      width = 1,
      time = 0,
      flash = 0,
      fx = null,
      preview = -1,
      large = false,
      gallery = false;
    const festival = button('Festival', () => {
      gallery = !gallery;
      update();
    });
    const punch = button('Punch', () => act(code()), keys, 'primary');
    const dec = button('−', () => change(-1)),
      size = button('Flap 1', () => change(width === 4 ? -3 : 1)),
      inc = button('+', () => change(1));
    const folds = sides.map((name, i) => button(name, () => act(i * 4 + width - 1)));
    folds.forEach((b, i) => {
      b.onpointerenter = () => (preview = i);
      b.onpointerleave = () => (preview = -1);
    });
    const unfold = button('Unfold', () => act(16)),
      undo = button('Undo', back),
      restart = button('Fresh sheet', () => load(s.page, true));
    const hint = button('Hint', help),
      zoom = button('Zoom', () => {
        large = !large;
        update();
      });
    const prev = button('‹ Design', () => load(s.page - 1)),
      next = button('Next design ›', () => load(s.page + 1), keys, 'primary');
    function code() {
      return 17 + cx + 8 * cy;
    }
    function count() {
      return s.best.filter(Boolean).length;
    }
    function load(i, reset = false) {
      gallery = false;
      if (i < 0 || i > count() || i >= designs.length) return;
      s.page = i;
      r = designs[i];
      if (reset) {
        s.log[i] = [];
        s.hints &= ~(1 << i);
      }
      a = replay(r, s.log[i]);
      if (!a) {
        s.log[i] = [];
        a = fresh(r);
      }
      width = i === 0 ? 2 : 1;
      cx = cy = 0;
      fx = null;
      preview = -1;
      update();
    }
    function change(n) {
      if (gallery) return;
      width = Math.min(4, Math.max(1, width + n));
      update();
    }
    function act(k) {
      if (gallery || solved(r, a)) return;
      const b = apply(r, a, k);
      if (!b) return;
      s.log[s.page].push(k);
      fx = k < 16 ? { a, k, p: 0 } : null;
      flash = k > 16 ? 1 : 0;
      a = b;
      if (k <= 16) {
        cx = cy = 0;
      }
      if (solved(r, a)) {
        const moves = a.folds + a.cuts;
        s.best[s.page] = Math.min(moves, s.best[s.page] || moves);
        if (!(s.hints & (1 << s.page))) s.gold |= 1 << s.page;
      }
      update();
    }
    function back() {
      if (gallery) return;
      s.log[s.page].pop();
      a = replay(r, s.log[s.page]);
      fx = null;
      flash = 0;
      update();
    }
    function update() {
      const done = solved(r, a);
      cx = Math.max(0, Math.min(a.x.length - 1, cx));
      cy = Math.max(0, Math.min(a.y.length - 1, cy));
      size.textContent = 'Flap ' + width;
      for (const b of [dec, inc, size, ...folds, punch, unfold, hint, zoom]) b.hidden = done;
      dec.disabled = width === 1;
      inc.disabled = width === 4;
      folds.forEach((b, i) => (b.disabled = !apply(r, a, i * 4 + width - 1)));
      punch.disabled = !apply(r, a, code());
      unfold.disabled = !a.stack.length;
      zoom.textContent = large ? 'Both grids' : 'Zoom';
      undo.disabled = !s.log[s.page].length;
      prev.disabled = !s.page;
      next.disabled = s.page === 15 || s.page === count();
      metrics(
        ['Design', s.page + 1 + ' / 16'],
        ['Folds left', r.folds - a.folds],
        ['Punches left', r.cuts - a.cuts],
        ['Lit', count() + ' / 16'],
      );
      festival.hidden = !count();
      festival.textContent = gallery ? 'Back to paper' : 'Festival';
      for (const b of [undo, restart, prev, next]) b.hidden = gallery;
      if (gallery) {
        for (const b of [dec, inc, size, ...folds, punch, unfold, hint, zoom]) b.hidden = true;
        say('Select a lit lantern to return to its design. Gold cords mark unassisted work.');
        return;
      }
      const projected = footprint(r, a, cx, cy).filter((i) => !a.holes.has(i));
      const extra = [...a.holes].some((i) => !r.pattern.includes(i));
      const correct = projected.filter((i) => r.pattern.includes(i)).length;
      say(
        done
          ? (s.gold & (1 << s.page) ? '★ ' : '') +
              r.name +
              ' lit! ' +
              (count() === 16
                ? 'The festival is open. ' +
                  (s.gold.toString(2).split('1').length - 1) +
                  ' gold lanterns.'
                : 'Open the next design or try another fold.')
          : extra
            ? 'A hole missed the pattern. Undo the stray punch.'
            : !punch.disabled && !s.page && !a.folds
              ? 'Start with Flap 2. Fold the left edge, then select the first square of the second row.'
              : !a.holes.size && !a.folds && s.page === 1
                ? 'Fold two from the left, then two from the top. Aim for all four corners.'
                : a.cuts === r.cuts
                  ? 'Out of punches. Undo or start a fresh sheet.'
                  : !projected.length
                    ? 'All layers here are already punched. Choose another square.'
                    : correct +
                      ' of ' +
                      projected.length +
                      ' new holes match the rings. ' +
                      (correct === projected.length
                        ? projected.length + a.holes.size === r.pattern.length
                          ? 'Ready to finish.'
                          : r.cuts - a.cuts === 1
                            ? 'Last punch. Cover all remaining rings.'
                            : 'Check your punch budget.'
                        : 'Try another square or change the fold.'),
      );
      score(count());
    }
    function help() {
      if (gallery || solved(r, a)) return;
      s.hints |= 1 << s.page;
      score(count());
      const path = s.log[s.page];
      if (path.some((n, i) => r.route[i] !== n)) {
        say(
          'This sheet differs from the example. Undo until the folds line up or try your own solution.',
        );
        return;
      }
      const k = r.route[path.length];
      if (k < 16) {
        width = (k % 4) + 1;
        update();
        say('Set to Flap ' + width + '. Fold the ' + sides[k >> 2].toLowerCase() + ' edge.');
      } else if (k === 16) say('Unfold one flap. The holes stay in the paper.');
      else {
        cx = (k - 17) % 8;
        cy = (k - 17) >> 3;
        update();
        say('Punch the selected square in row ' + (cy + 1) + ', column ' + (cx + 1) + '.');
      }
    }
    function move(dx, dy) {
      if (!gallery && !solved(r, a)) {
        cx += dx;
        cy += dy;
        update();
      }
    }
    hotkeys({
      ArrowLeft: () => move(-1, 0),
      ArrowRight: () => move(1, 0),
      ArrowUp: () => move(0, -1),
      ArrowDown: () => move(0, 1),
      x: () => act(code()),
      z: back,
      u: () => act(16),
      a: () => act(width - 1),
      d: () => act(4 + width - 1),
      w: () => act(8 + width - 1),
      s: () => act(12 + width - 1),
      '-': () => change(-1),
      '=': () => change(1),
      '+': () => change(1),
    });
    guide(
      'Fold from the named edge. Numbers on paper count uncut layers. Flap sets how many rows or columns flip over, up to half the sheet. Select a square on the paper and punch all layers at once. On the pattern, turquoise outlines show where the punch lands, gold holes are complete and red holes miss. Fill every ring. Unfold keeps the cuts and uses no extra folds. Earn gold without hints. Move with arrows, fold with WASD, punch with X, unfold with U and undo with Z. Each sheet saves separately.',
    );
    function layout(paper, w, h) {
      const span = large ? (paper ? 440 : 236) : 332;
      const x = large ? (paper ? 230 : 593) : paper ? 189 : 547;
      if (large && paper) {
        const k = Math.min(span / w, 430 / h, 132);
        return { x: 230 - (w * k) / 2, y: 225 - (h * k) / 2, k };
      }
      const k = Math.min(span / w, 336 / h, 84);
      return { x: x - (w * k) / 2, y: 224 - (h * k) / 2, k };
    }
    c.onclick = (e) => {
      if (gallery) {
        const [px, py] = point(e),
          i = Math.floor(px / 184) + Math.floor(py / 112.5) * 4;
        if (s.best[i]) load(i);
        return;
      }
      if (gallery || solved(r, a)) return;
      const [px, py] = point(e),
        { x, y, k } = layout(true, a.x.length, a.y.length);
      const i = Math.floor((px - x) / k),
        j = Math.floor((py - y) / k);
      if (i < 0 || i >= a.x.length || j < 0 || j >= a.y.length) return;
      cx = i;
      cy = j;
      update();
    };
    function paintSheet(state) {
      const { x, y, k } = layout(true, state.x.length, state.y.length);
      rect(x - 3, y - 3, k * state.x.length + 6, k * state.y.length + 6, '#ad684f');
      for (let i = 0; i < state.x.length; i++)
        for (let j = 0; j < state.y.length; j++) {
          const px = x + i * k,
            py = y + j * k,
            ids = footprint(r, state, i, j),
            left = ids.filter((v) => !state.holes.has(v)).length;
          rect(px, py, k - 1, k - 1, left ? '#fff1d0' : ink);
          if (left) {
            rect(px + 3, py + 3, k - 7, k - 7, left > 1 ? '#ffdb98' : '#ffecc3');
            if (left > 1) text(left, px + k / 2, py + k / 2, Math.min(25, k * 0.5), ink);
            else dot(px + k / 2, py + k / 2, 3, '#d69d70');
          } else dot(px + k / 2, py + k / 2, k * 0.24, gold);
          if (i === cx && j === cy) outline(px + 2, py + 2, k - 5, k - 5, '#066c73', 5);
        }
      const side = fx ? fx.k >> 2 : preview,
        n = fx ? (fx.k % 4) + 1 : width;
      if (side < 0 || (!fx && folds[side].disabled)) return;
      const vert = side < 2,
        extent = vert ? state.x.length : state.y.length;
      const crease = (side % 2 ? extent - n : n) * k;
      const d = n * k * (side % 2 ? 1 : -1) * Math.cos(Math.PI * (fx ? fx.p : 0));
      const xx = x + (vert ? crease : 0),
        yy = y + (vert ? 0 : crease);
      rect(xx, yy, vert ? d : k * state.x.length, vert ? k * state.y.length : d, '#ea665183');
      line(xx, yy, vert ? xx : xx + k * state.x.length, vert ? yy + k * state.y.length : yy, ink, 4);
    }
    function outline(x, y, w, h, col, l) {
      line(x, y, x + w, y, col, l);
      line(x + w, y, x + w, y + h, col, l);
      line(x + w, y + h, x, y + h, col, l);
      line(x, y + h, x, y, col, l);
    }
    function display() {
      for (let j = 0; j < 4; j++) {
        const y = j * 112.5;
        line(0, y + 10, 736, y + 10, '#895171', 2);
        for (let col = 0; col < 4; col++) {
          const i = j * 4 + col,
            cx = 92 + 184 * col,
            cy = y + 58 + 3 * Math.sin(i + time * 1.8),
            color = s.gold & (1 << i) ? gold : '#9e8499';
          line(cx, y + 10, cx, cy - 33, color, 3);
          if (!s.best[i]) {
            text(i + 1, cx, cy, 24, '#927b98');
            continue;
          }
          const d = designs[i],
            k = 68 / d.h,
            w = d.w * k;
          rect(cx - w / 2, cy - 34, w, 68, ['#b84245', '#94356f', '#184c70', '#27605e'][(i + j) % 4]);
          for (const n of [-1, 1]) rect(cx - w / 2 - 6, cy + n * 34 - 3, w + 12, 6, color);
          for (const cell of d.pattern)
            dot(
              cx - w / 2 + k * (0.5 + (cell % d.w)),
              cy - 34 + k * (0.5 + Math.floor(cell / d.w)),
              k * 0.37,
              cream,
            );
          for (let h = -1; h <= 1; h++)
            line(cx + 10 * h, cy + 37, cx + 10 * h + 3 * Math.sin(time * 3 + i), cy + 46, red, 3);
          text(i + 1, cx - w / 2 - 25, cy, 20, color);
        }
      }
    }
    function draw(dt) {
      time += dt;
      flash = Math.max(0, flash - dt * 3);
      if (fx && (fx.p += dt * 4) >= 1) fx = null;
      const done = solved(r, a),
        warm = ['#b84245', '#94356f', '#184c70', '#27605e'][s.page % 4];
      rect(0, 0, 736, 450, '#201931');
      if (gallery) return display();
      for (let i = 0; i < 38; i++) {
        const x = (i * 73 + time * 6) % 736,
          y = 450 - ((i * 97 + time * (12 + (i % 7))) % 450);
        dot(x, y, 1 + (i % 3), '#ffb76162');
      }
      if (!done) {
        if (!large) text('PAPER', 189, 27, 24, cream);
        text(r.name, large ? 593 : 547, 27, 24, gold);
        paintSheet(fx?.a || a);
      }
      const { x, y, k } = done
        ? { x: 368 - (150 * r.w) / r.h, y: 74, k: 300 / r.h }
        : layout(false, r.w, r.h);
      const w = r.w * k,
        h = r.h * k;
      if (done) {
        text(r.name, 368, 31, 30, gold);
        for (const j of [-1, 1]) {
          line(368 + j * 116, 0, 368 + j * 86, 71, gold, 3);
          rect(x - 14, 222 + j * 153 - 7, w + 28, 14, gold);
        }
        for (let j = 0; j < 5; j++)
          line(
            368 + 30 * j - 60,
            382,
            368 + 30 * j - 60 + 5 * Math.sin(time * 3 + j),
            428 - (j % 2) * 16,
            red,
            6,
          );
      }
      rect(x - 4, y - 4, w + 8, h + 8, warm);
      const ids = footprint(r, a, cx, cy);
      for (let i = 0; i < r.w * r.h; i++) {
        const xx = x + k * (0.5 + (i % r.w)),
          yy = y + k * (0.5 + Math.floor(i / r.w)),
          target = r.pattern.includes(i),
          cut = a.holes.has(i);
        rect(xx - k / 2 + 1, yy - k / 2 + 1, k - 2, k - 2, done ? '#ffaf441e' : ink);
        if (cut) {
          dot(xx, yy, k * (done ? 0.43 : 0.34) + (ids.includes(i) ? flash * 4 : 0), target ? gold : red);
          dot(xx, yy, k * 0.2, target ? cream : ink);
        } else if (target) {
          dot(xx, yy, k * 0.32, cream);
          dot(xx, yy, k * 0.23, ink);
        } else dot(xx, yy, 2, '#70556b');
        if (!done && ids.includes(i))
          outline(xx - k * 0.435, yy - k * 0.435, k * 0.87, k * 0.87, aqua, 3);
      }
      if (!done) {
        text(
          large ? '' : a.x.length + ' × ' + a.y.length + '  ·  ' + (a.stack.length ? 'Folded' : 'Flat'),
          large ? 230 : 189,
          422,
          22,
          cream,
        );
        text(
          r.pattern.filter((i) => a.holes.has(i)).length + ' / ' + r.pattern.length + ' holes',
          large ? 593 : 547,
          422,
          22,
          gold,
        );
      }
    }
    load(s.page);
    loop(draw);
  }
  if (typeof module !== 'undefined')
    module.exports = { lantern, designs, replay, fold, apply, fresh, solved, footprint };
  else root.Cabinets.games.lantern = lantern;
})(globalThis);
