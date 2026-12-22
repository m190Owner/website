(function (root) {
  'use strict';
  // 5 by 5 needle grid. A visible stitch must follow an unfinished printed line.
  // Hidden stitches can reach a hole within two columns and two rows.
  const patterns = [
    ['Sail', 6, [6, 18, 16, 6]],
    ['Parcel', 6, [6, 8, 18, 16, 6]],
    ['Arrow', 10, [10, 14, 8, 18, 14]],
    ['Crown', 5, [5, 11, 2, 13, 9, 19, 15, 5]],
    ['Pine', 22, [22, 12, 16, 2, 18, 12]],
    ['Kite', 2, [2, 9, 17, 5, 2, 17, 23]],
    ['Cabin', 15, [15, 5, 2, 9, 19, 15, 9, 5, 19]],
    ['Whale', 0, [0, 6, 8, 14, 18, 16, 10, 6, 5, 0]],
    ['Fox', 5, [5, 7, 9, 14, 22, 10, 5, 11, 13, 9]],
    ['Hourglass', 0, [0, 2, 4, 12, 20, 22, 24, 12, 0, 10, 20]],
    ['Heart', 10, [10, 5, 1, 7, 3, 9, 14, 22, 10, 12, 14]],
    ['Orchid', 2, [2, 8, 12, 6, 2, 12, 16, 22, 18, 12, 22]],
    ['Crane', 20, [20, 11, 6, 12, 3, 9, 13, 17, 11, 12, 17, 23]],
    ['Lantern', 2, [2, 5, 15, 22, 19, 9, 2, 7, 17, 22, 15, 17, 19]],
  ];
  function gap(a, b) {
    return Math.max(Math.abs((a % 5) - (b % 5)), Math.abs(Math.floor(a / 5) - Math.floor(b / 5)));
  }
  function pattern(k) {
    const [name, start, path] = patterns[k],
      edges = [];
    for (let i = 1; i < path.length; i++) {
      const a = path[i - 1],
        b = path[i];
      if (!edges.some((p) => p.includes(a) && p.includes(b))) edges.push([a, b]);
    }
    return { name, start, edges };
  }
  function initial(l) {
    return { at: l.start, mask: 0, back: false, cost: 0 };
  }
  function step(l, t, to) {
    if (t.at === to || to < 0 || to > 24 || t.mask === (1 << l.edges.length) - 1) return null;
    const i = l.edges.findIndex((e) => e.includes(t.at) && e.includes(to));
    if (t.back) {
      if (gap(t.at, to) > 2 || !l.edges.some((e, j) => !((t.mask >> j) & 1) && e.includes(to)))
        return null;
    } else if (i < 0 || (t.mask >> i) & 1) return null;
    return {
      at: to,
      mask: t.back ? t.mask : t.mask | (1 << i),
      back: !t.back,
      cost:
        t.cost +
        (t.back
          ? Math.abs((t.at % 5) - (to % 5)) + Math.abs(Math.floor(t.at / 5) - Math.floor(to / 5))
          : 1),
    };
  }
  function replay(l, log) {
    let t = initial(l);
    for (const to of log) t = step(l, t, to) || t;
    return t;
  }
  function solve(l, t = initial(l), memo = new Map()) {
    if (t.mask === (1 << l.edges.length) - 1) return { cost: 0, path: [] };
    const key = t.mask * 50 + Number(t.back) * 25 + t.at;
    if (memo.has(key)) return memo.get(key);
    let best;
    const targets = new Set();
    l.edges.forEach(([a, b], j) => {
      if ((t.mask >> j) & 1) return;
      if (t.back || t.at === b) targets.add(a);
      if (t.back || t.at === a) targets.add(b);
    });
    for (const to of targets) {
      const v = step(l, t, to);
      if (!v) continue;
      const p = solve(l, v, memo);
      if (p && (!best || p.cost + v.cost - t.cost < best.cost))
        best = { cost: p.cost + v.cost - t.cost, path: [to, ...p.path] };
    }
    memo.set(key, best);
    return best;
  }
  function stitch(u) {
    const { s, metrics, button, say, score, hotkeys, canvas, guide } = u;
    const { rect, text, dot, line, point, c, bg } = canvas(
      'Embroidery sampler. Use arrows to choose a ring and X to stitch.',
      710,
      500,
    );
    const palettes = [
      ['#872a3c', '#cc3655', '#ff96a3'],
      ['#104359', '#087c8c', '#78f0df'],
      ['#432461', '#8c42ab', '#edacff'],
      ['#8c4517', '#d57610', '#ffdc64'],
    ];
    const log = () => s.logs[s.page],
      col = (i) => i % 5,
      row = (i) => Math.floor(i / 5);
    const coord = (i) => 'ABCDE'[col(i)] + (row(i) + 1);
    let l, t, par, memo, options, cursor;
    function done() {
      return t.mask === (1 << l.edges.length) - 1;
    }
    function draw() {
      const [dark, mid, pale] = palettes[s.hue],
        gold = '#ffcf71',
        cream = '#ffeac8',
        ink = '#282139';
      bg('#22203a');
      const back = t.back && !done();
      function cloth(x, y, d, small) {
        const side = d * 4,
          edge = small ? 18 : 38;
        rect(x - edge - 6, y - edge - 6, side + 2 * edge + 12, side + 2 * edge + 12, '#b97952');
        rect(x - edge, y - edge, side + 2 * edge, side + 2 * edge, small ? cream : '#ffedcf');
        for (let j = -edge; j < side + edge; j += 6) {
          line(x + j, y - edge, x + j, y + side + edge, '#7f51151a', 2);
          line(x - edge, y + j, x + side + edge, y + j, '#fff7df77', 2);
        }
        const pt = (i) => [x + d * col(i), y + d * row(i)];
        function yarn(a, b, under) {
          const [ax, ay] = pt(a),
            [bx, by] = pt(b),
            mag = Math.hypot(ax - bx, ay - by);
          const tx = (bx - ax) / mag,
            ty = (by - ay) / mag;
          if (small) {
            line(ax, ay, bx, by, under ? dark : mid, 4);
            return;
          }
          if (under !== back) {
            line(ax, ay, bx, by, under ? '#5a4d6822' : dark + '66', 6);
            return;
          }
          line(ax, ay + 3, bx, by + 3, '#3a212844', 13);
          line(ax, ay, bx, by, dark, 13);
          line(ax, ay, bx, by, mid, 9);
          for (let j = 5; j < mag - 2; j += 8) {
            const px = ax + tx * j,
              py = ay + ty * j;
            line(
              px - 2 * tx + 4 * ty,
              py - 2 * ty - 4 * tx,
              px + 2 * tx - 3 * ty,
              py + 2 * ty + 3 * tx,
              pale,
              2,
            );
          }
        }
        for (const [i, [a, b]] of l.edges.entries()) {
          if ((t.mask >> i) & 1) continue;
          const [ax, ay] = pt(a),
            [bx, by] = pt(b);
          if (small) {
            if (back) line(ax, ay, bx, by, '#967568', 2);
            continue;
          }
          const n = Math.round(Math.hypot(ax - bx, ay - by) / 16);
          for (let j = 0; j < n; j++)
            line(
              ax + ((bx - ax) * j) / n,
              ay + ((by - ay) * j) / n,
              ax + ((bx - ax) * (j + 0.6)) / n,
              ay + ((by - ay) * (j + 0.6)) / n,
              back ? '#94745688' : '#70556b',
              4,
            );
        }
        for (const under of [!back, back]) {
          if (small && back === under) continue;
          if (under) {
            for (let j = 1; j < log().length; j += 2) yarn(log()[j - 1], log()[j], true);
          } else
            l.edges.forEach(([a, b], j) => {
              if ((t.mask >> j) & 1) yarn(a, b, false);
            });
        }
        for (let i = 0; i < 25; i++) {
          const [px, py] = pt(i);
          if (!l.edges.some((e) => e.includes(i))) continue;
          if (small) {
            dot(px, py, 3, ink);
            continue;
          }
          dot(px, py, 9, '#b58770');
          dot(px, py, 6, ink);
          if (done()) continue;
          if (t.at === i) {
            dot(px, py, 20, ink);
            dot(px, py, 16, gold);
            dot(px, py, 8, ink);
            line(px, py, px + 24, py - 32, ink, 7);
            line(px, py, px + 24, py - 32, '#ffffff', 3);
          } else if (options.includes(i)) {
            if (cursor === i) {
              dot(px, py, 32, ink);
              dot(px, py, 29, gold);
            }
            dot(px, py, 23, ink);
            dot(px, py, 19, '#81efd1');
            text('' + (step(l, t, i).cost - t.cost), px, py, 25, ink);
          }
        }
      }
      cloth(58, 75, 88, false);
      cloth(509, 97, 38, true);
      text(l.name.toUpperCase(), 234, 18, 22, cream);
      text(back ? 'FRONT' : 'BACK', 585, 40, 22, cream);
      text(done() ? 'FINISHED' : back ? 'BACK SIDE' : 'FRONT SIDE', 585, 311, 27, gold);
      text(
        done() ? (t.cost === par ? 'Perfect!' : 'Complete') : back ? 'Move needle' : 'Sew a line',
        585,
        346,
        23,
        '#90f5dd',
      );
      text(
        done()
          ? 'Best ' + s.best[s.page]
          : options.length
            ? coord(t.at) + ' > ' + coord(cursor)
            : 'No reach',
        585,
        389,
        26,
        cream,
      );
      rect(542, 426, 86, 46, dark);
      rect(542, 428, 86, 39, mid);
      for (let i = 0; i < 9; i++) line(543 + i * 9, 428, 552 + i * 9, 467, pale, 2);
      for (const x of [532, 628]) rect(x, 419, 10, 59, '#ecac77');
      text(
        done() ? 'Design complete' : back ? 'Move up to 2 each way' : 'Trace a dashed line',
        235,
        483,
        21,
        cream,
      );
    }
    function render(msg, act = 0) {
      const count = l.edges.filter((_, j) => (t.mask >> j) & 1).length;
      const best = s.best[s.page];
      metrics(
        ['Design', s.page + 1 + '/14'],
        ['Stitches', count + '/' + l.edges.length],
        ['Thread / par', t.cost + ' / ' + par],
        ['Best', best || '—'],
      );
      undo.disabled = !log().length;
      hint.disabled = done();
      sew.disabled = !options.length;
      const plan = solve(l, t, memo);
      say(
        msg ||
          (done()
            ? t.cost === par
              ? 'Perfect! You used the least possible thread.'
              : 'Design complete. Try saving ' + (t.cost - par) + ' thread to reach par.'
            : !plan
              ? 'This route cannot finish. Undo until you can reach the remaining lines.'
              : t.back
                ? 'Back of the cloth. Choose a green hole. Each row or column costs one thread.'
                : 'Front of the cloth. From the gold needle, tap a green hole to sew the dashed line for one thread.'),
      );
      draw();
      score(s.best.filter(Boolean).length, act);
    }
    function rebuild(act = 0) {
      t = replay(l, log());
      if (done()) s.best[s.page] = Math.min(s.best[s.page] || Infinity, t.cost);
      options = Array.from({ length: 25 }, (_, i) => i).filter((i) => step(l, t, i));
      cursor = options[0];
      render('', act);
    }
    function load() {
      l = pattern(s.page);
      memo = new Map();
      par = solve(l, initial(l), memo).cost;
      // Only keep reachable moves when restoring a partially damaged record.
      let v = initial(l);
      s.logs[s.page] = log().filter((to) => {
        const next = step(l, v, to);
        if (!next) return false;
        v = next;
        return true;
      });
      rebuild();
    }
    function pick(i) {
      if (options.includes(i)) {
        log().push(i);
        rebuild(1);
      }
    }
    function advise() {
      if (done()) return;
      const plan = solve(l, t, memo);
      if (!plan) return render();
      cursor = plan.path[0];
      render(
        'Try ' +
          coord(cursor) +
          ' with X. Best finish from here uses ' +
          (t.cost + plan.cost) +
          ' thread.',
      );
    }
    const cycle = (d) => () => {
      if (options.length) {
        cursor = options[(options.indexOf(cursor) + d + options.length) % options.length];
        render(
          'Selected ' +
            coord(cursor) +
            '. Press X to stitch for ' +
            (step(l, t, cursor).cost - t.cost) +
            ' thread.',
        );
      }
    };
    const page = (d) => () => {
      s.page = (s.page + d + 14) % 14;
      load();
    };
    const pop = () => {
      if (log().length) {
        log().pop();
        rebuild();
      }
    };
    const sew = button('Stitch', () => pick(cursor)),
      undo = button('Undo', pop),
      hint = button('Hint', advise);
    button('Thread color', () => {
      s.hue = (s.hue + 1) % 4;
      render();
    });
    button('Clear design', () => {
      s.logs[s.page] = [];
      rebuild();
    });
    button('Previous', page(-1));
    button('Next design', page(1));
    c.onpointerdown = (e) => {
      const [x, y] = point(e);
      for (const i of options)
        if (Math.hypot(x - 58 - 88 * col(i), y - 75 - 88 * row(i)) <= 42) return pick(i);
    };
    hotkeys({
      x: () => pick(cursor),
      z: pop,
      h: advise,
      ArrowRight: cycle(1),
      ArrowDown: cycle(1),
      ArrowLeft: cycle(-1),
      ArrowUp: cycle(-1),
      n: page(1),
      p: page(-1),
    });
    guide(
      'Sew every dashed line once. The needle alternates sides. On the back, move to a different hole with unfinished work within two rows and two columns. The number in each ring is its cost. Aim for par. Arrows select, X stitches, Z undoes, H suggests a move and N/P change designs. Each design saves separately.',
    );
    load();
  }
  if (typeof module !== 'undefined') module.exports = { stitch, pattern, solve, step, replay, initial };
  else root.Cabinets.games.stitch = stitch;
})(globalThis);
