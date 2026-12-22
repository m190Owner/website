(function (root) {
  'use strict';
  // Pegs occupy points on a 7 by 6 trellis. An edge tangling at a third knot
  // is a collision even when no pair of open segments crosses.

  function turn(a, b, c) {
    return Math.sign(
      ((b % 7) - (a % 7)) * (Math.floor(c / 7) - Math.floor(a / 7)) -
        ((c % 7) - (a % 7)) * (Math.floor(b / 7) - Math.floor(a / 7)),
    );
  }
  function on(a, b, c) {
    return turn(a, b, c) === 0 && Math.min(a, b) <= c && c <= Math.max(a, b);
  }
  function cross(a, b, c, d) {
    return turn(a, b, c) * turn(a, b, d) < 0 && turn(c, d, a) * turn(c, d, b) < 0;
  }
  function report(p, at) {
    const bad = new Set(),
      snags = [],
      edges = p.edges;
    edges.forEach(([i, j], k) => {
      const a = at[i],
        b = at[j];
      for (const [h, v] of at.entries())
        if (h !== i && h !== j && on(a, b, v)) {
          bad.add(k);
          snags.push([i, j, h]);
        }
      for (const v of p.thorns)
        if (on(a, b, v)) {
          bad.add(k);
          snags.push([i, j]);
        }
      for (let l = 0; l < k; l++) {
        const [u, v] = edges[l];
        if (cross(a, b, at[u], at[v])) {
          bad.add(k);
          bad.add(l);
          snags.push([i, j, u, v]);
        }
      }
    });
    return { bad, snags, won: !snags.length };
  }
  function apply(p, at, i, pos) {
    if (
      i < p.locked ||
      !Number.isInteger(i) ||
      i >= at.length ||
      !p.pegs.includes(pos) ||
      at[i] === pos ||
      at.slice(0, p.locked).includes(pos)
    )
      return null;
    const next = at.slice(),
      j = at.indexOf(pos);
    if (j >= 0) next[j] = at[i];
    next[i] = pos;
    return next;
  }

  const names = [
    'Laundry day',
    'Dewdrops',
    'Flagpole',
    'Honeysuckle',
    'The first thorn',
    'Wisteria',
    'Rain gutter',
    'Foxglove',
    'Old willow',
    'Glasshouse',
    'Wind chimes',
    'Garden gate',
  ];
  const levels = [
    [[30, 34, 32, 1, 15], 10, '34 13 12 01 14', 1, []],
    [[7, 10, 21, 24, 27], 37, '04 24 02 03 12', 1, []],
    [[10, 39, 7, 6, 41, 35], 37, '35 05 25 24 02 13', 1, []],
    [[12, 37, 33, 28, 3, 0], 17, '02 13 04 15 14 01 23', 2, []],
    [[6, 34, 1, 36, 22, 32], 20, '12 03 15 05 04 14 35', 2, [19]],
    [[35, 18, 37, 0, 33, 21, 16], 6, '16 03 02 26 24 36 45 46 15', 2, [17]],
    [[38, 3, 41, 27, 8, 21, 23], 18, '45 46 03 24 12 15 25 04 35', 2, [15]],
    [[35, 34, 39, 21, 30, 3, 20, 5], 8, '46 15 02 35 56 47 06 13 24 27 07', 2, [29, 9]],
    [[22, 38, 1, 6, 20, 33, 17, 4], 35, '25 13 45 56 47 26 06 12 07 15 35', 2, [32, 10]],
    [[29, 24, 2, 6, 4, 39, 34, 19], 7, '17 45 13 46 05 15 07 27 12 26 35 23', 3, [15, 18]],
    [[1, 41, 18, 3, 35, 20, 37, 5, 22], 32, '35 24 58 37 36 47 06 15 26 14 46 23 08', 3, [15, 23, 25]],
    [[5, 20, 23, 41, 25, 39, 0, 14, 3], 35, '56 45 35 14 28 06 38 25 78 01 04 34 37', 3, [10, 33, 31]],
  ];
  function level(i) {
    const [start, empty, links, locked, thorns] = levels[i];
    return {
      name: names[i],
      start,
      empty,
      pegs: start.concat(empty),
      edges: links.split(' ').map((x) => x.split('').map(Number)),
      locked,
      thorns,
    };
  }
  // Every move is a swap, including a swap with the empty peg. Run breadth-first
  // search backwards from every untangled layout. There are at most 7! layouts.
  function routes(p) {
    const { pegs, locked } = p,
      dist = new Map(),
      q = [];
    const a = pegs.slice(),
      key = (at) => String.fromCharCode(...at.slice(locked, p.start.length));
    function enumerate(i) {
      if (i === a.length) {
        const at = a.slice(0, -1);
        if (report(p, at).won) {
          dist.set(key(at), 0);
          q.push(a.slice());
        }
        return;
      }
      for (let j = i; j < a.length; j++) {
        [a[i], a[j]] = [a[j], a[i]];
        enumerate(i + 1);
        [a[i], a[j]] = [a[j], a[i]];
      }
    }
    enumerate(locked);
    for (let k = 0; k < q.length; k++) {
      const b = q[k],
        n = dist.get(key(b)) + 1;
      for (let i = locked; i < b.length - 1; i++)
        for (let j = i + 1; j < b.length; j++) {
          const v = b.slice();
          [v[i], v[j]] = [v[j], v[i]];
          if (dist.has(key(v))) continue;
          dist.set(key(v), n);
          q.push(v);
        }
    }
    const distance = (at) => dist.get(key(at));
    function hint(at) {
      let best,
        low = Infinity;
      for (let i = locked; i < at.length; i++)
        for (const v of pegs) {
          const b = apply(p, at, i, v);
          if (!b || distance(b) !== distance(at) - 1) continue;
          const n = report(p, b).snags.length;
          if (n < low) {
            low = n;
            best = [i, v];
          }
        }
      return best;
    }
    return { distance, hint, par: distance(p.start), size: dist.size };
  }
  function replay(p, log) {
    let at = p.start.slice(),
      n = 0;
    for (const ch of log) {
      const code = ch.charCodeAt(0) - 33,
        i = Math.floor(code / 10),
        pos = p.pegs[code % 10];
      if (report(p, at).won) break;
      const next = apply(p, at, i, pos);
      if (!next) break;
      at = next;
      n++;
    }
    return { at, n };
  }
  function silk(u) {
    const { s, button, stage, canvas, score, say, metrics, guide, hotkeys, loop, el } = u;
    const { c, point, rect, line, dot, text, bg } = canvas(
      'Moonlit trellis. Swap numbered knots to turn all red threads mint. Gold square posts stay fixed.',
      680,
      590,
    );
    const note = el('div', stage);
    Object.assign(note.style, {
      textAlign: 'center',
      padding: '8px',
      background: '#203848',
      color: '#fff3dc',
      fontSize: '14px',
    });
    const ink = '#101d32',
      mint = '#83f3d3',
      red = '#ff7384',
      gold = '#ffc97b',
      cream = '#fff3dc',
      sky = '#85b5ff';
    const X = (v) => 58 + (v % 7) * 94,
      Y = (v) => 92 + Math.floor(v / 7) * 86;
    let p,
      r,
      at,
      selected = -1,
      to = -1,
      drag,
      inspect = false,
      ask = false,
      time = 0;
    const log = () => s.logs[s.page],
      won = () => report(p, at).won;
    const undo = button('Undo', back),
      cancel = button('Deselect', clear),
      detail = button('Trace', trace),
      hint = button('Hint', help),
      reset = button('Retry', retry),
      prev = button('‹ Web', () => page(-1)),
      next = button('Web ›', () => page(1));
    const label = (v) => String((p.pegs.indexOf(v) + 1) % 10);
    function load() {
      p = level(s.page);
      r = routes(p);
      restore();
    }
    function restore() {
      const state = replay(p, log());
      at = state.at;
      s.logs[s.page] = log().slice(0, state.n);
      inspect = false;
      clear();
    }
    function clear() {
      selected = to = -1;
      drag = null;
      update();
    }
    function page(d) {
      if (levels[s.page + d]) {
        s.page += d;
        load();
      }
    }
    function trace() {
      inspect = !inspect;
      clear();
    }
    function back() {
      if (log()) {
        s.logs[s.page] = log().slice(0, -1);
        restore();
      }
    }
    function retry() {
      if (!log()) return;
      if (!ask && !won()) {
        update('Retry again to start this web over.', 0, true);
        return;
      }
      s.logs[s.page] = '';
      restore();
    }
    function help() {
      if (won()) return;
      inspect = false;
      drag = null;
      [selected, to] = r.hint(at);
      update(
        'Move ' + label(at[selected]) + ' to ' + label(to) + '. Tap the blue ring or press X to try it.',
      );
    }
    function pick(v) {
      if (!p.pegs.includes(v)) return;
      const i = at.indexOf(v);
      if (inspect) {
        selected = i;
        to = -1;
        update(
          i < 0
            ? 'Empty peg.'
            : 'Peg ' +
                label(v) +
                ' connects to ' +
                p.edges
                  .filter((e) => e.includes(i))
                  .map((e) => label(at[e[0] === i ? e[1] : e[0]]))
                  .join(', ') +
                '.',
        );
        return;
      }
      if (won()) return;
      if (i === selected && i !== -1) {
        clear();
        return;
      }
      if (i >= 0 && i < p.locked) {
        update('Square posts are fixed. Choose a round knot.');
        return;
      }
      if (selected === -1) {
        if (i < 0) {
          update('Pick a round knot first.');
          return;
        }
        selected = i;
        to = -1;
        update();
        return;
      }
      const b = apply(p, at, selected, v);
      if (!b) return;
      if (log().length >= 99) {
        update('Undo or retry to make room for more swaps.');
        return;
      }
      s.logs[s.page] += String.fromCharCode(33 + selected * 10 + p.pegs.indexOf(v));
      at = b;
      selected = to = -1;
      time = 0;
      if (won()) s.best[s.page] = Math.min(s.best[s.page] || 100, log().length);
      update('', 1);
    }
    function update(msg = '', action = 0, confirm = false) {
      ask = confirm;
      const { snags, won: done } = report(p, at);
      metrics(
        ['Web', s.page + 1 + '/12'],
        ['Snags', snags.length],
        ['Moves', log().length],
        ['Gold', r.par],
      );
      note.textContent = done
        ? (log().length === r.par ? 'Gold! ' : 'Web clear! ') +
          'Best ' +
          s.best[s.page] +
          ' · Gold in ' +
          r.par
        : inspect
          ? 'Trace mode · Tap a knot to isolate its threads.'
          : selected !== -1
            ? 'Peg ' + label(at[selected]) + ' selected · Choose a destination.'
            : 'Best ' +
              (s.best[s.page] || '—') +
              ' · ' +
              r.distance(at) +
              (r.distance(at) === 1 ? ' move left' : ' moves left on the shortest route');
      hint.disabled = done;
      undo.disabled = reset.disabled = !log();
      cancel.disabled = selected === -1;
      detail.textContent = inspect ? 'Move knots' : 'Trace';
      reset.textContent = confirm ? 'Confirm retry' : 'Retry';
      prev.disabled = !s.page;
      next.disabled = s.page === 11;
      next.className = done ? 'primary' : '';
      say(
        msg ||
          (done
            ? 'The fireflies are back. ' +
              (s.page === 11 ? 'Visit an earlier web to improve your score.' : 'Try the next web.')
            : inspect
              ? 'Select Move knots when you’re ready to swap.'
              : !s.page && !log()
                ? 'Swap round knots 2 and 3. Tap them in order or drag one onto the other.'
                : 'Clear the red threads. ' +
                  (p.thorns.length ? 'Keep silk off the thorn stars. ' : '') +
                  'Square posts stay fixed. You can also use the empty peg.'),
      );
      score(s.best.filter(Boolean).length, action);
      draw();
    }
    function draw() {
      const view = to !== -1 && selected !== -1 ? apply(p, at, selected, to) : null;
      const a = view || at,
        { bad, snags, won: done } = report(p, a);
      bg(ink);
      for (let i = 0; i < 18; i++) {
        const y = 60 + i * 29;
        for (const side of [0, 680]) {
          const x = side + (side ? 1 : -1) * Math.sin(i) * 8;
          dot(x, y, 18, '#234044');
          dot(x, y - 6, 10, '#2a5254');
        }
      }
      rect(0, 0, 680, 47, '#26354a');
      text(p.name.toUpperCase(), 17, 24, 24, cream, 'left');
      text(
        view
          ? 'PREVIEW · ' + snags.length
          : inspect
            ? 'TRACE'
            : done
              ? 'UNTANGLED'
              : snags.length + (snags.length === 1 ? ' SNAG' : ' SNAGS'),
        663,
        24,
        23,
        view ? sky : done ? mint : gold,
        'right',
      );
      for (const v of p.pegs) {
        dot(X(v), Y(v), 22, '#57738d');
        dot(X(v), Y(v), 17, ink);
      }
      for (const active of [false, true]) {
        p.edges.forEach(([i, j], k) => {
          const lit = selected !== -1 && (i === selected || j === selected);
          if (lit !== active) return;
          const x = X(a[i]),
            y = Y(a[i]),
            x2 = X(a[j]),
            y2 = Y(a[j]);
          const col = inspect && selected >= 0 && !lit ? '#39475c' : bad.has(k) ? red : mint;
          line(x, y, x2, y2, ink, lit ? 12 : 9);
          line(x, y, x2, y2, col, lit ? 7 : 4);
          if (lit) dot((x + x2) / 2, (y + y2) / 2, 6, cream);
          if (done && !view) {
            const f = (time * 0.28 + k * 0.38) % 1;
            dot(x + (x2 - x) * f, y + (y2 - y) * f, 6, gold);
          }
        });
      }
      for (const v of p.thorns) {
        const x = X(v),
          y = Y(v);
        for (let k = 0; k < 4; k++) {
          const dx = 17 * Math.cos((k * Math.PI) / 4),
            dy = 17 * Math.sin((k * Math.PI) / 4);
          line(x - dx, y - dy, x + dx, y + dy, red, 6);
        }
        dot(x, y, 10, ink);
        dot(x, y, 5, red);
      }
      for (const v of p.pegs) {
        const x = X(v),
          y = Y(v),
          i = a.indexOf(v),
          locked = i >= 0 && i < p.locked;
        if (v === to) dot(x, y, 37, sky);
        if (i === selected && i !== -1) dot(x, y, v === to ? 31 : 34, cream);
        if (locked) {
          rect(x - 25, y - 25, 50, 50, ink);
          rect(x - 21, y - 21, 42, 42, gold);
        } else if (i !== -1) {
          dot(x, y, 27, ink);
          dot(x, y, 22, done ? mint : '#b5d6ff');
        } else {
          dot(x, y, 20, '#435774');
          dot(x, y, 17, ink);
        }
        text(label(v), x, y + 1, 24, i === -1 ? cream : ink);
      }
      text('ROUND = MOVE     SQUARE = FIXED     RING = EMPTY', 340, 562, 21, cream);
    }
    function target(e) {
      const [x, y] = point(e);
      return p.pegs.find((v) => Math.hypot(X(v) - x, Y(v) - y) < 40);
    }
    c.onpointerdown = (e) => {
      const v = target(e);
      if (v === undefined) return;
      const i = at.indexOf(v);
      if (inspect || selected !== -1 || i < p.locked || won()) {
        pick(v);
        return;
      }
      pick(v);
      drag = e.pointerId;
      c.setPointerCapture?.(drag);
    };
    c.onpointermove = (e) => {
      if (drag == null || drag !== e.pointerId) return;
      const v = target(e);
      to = apply(p, at, selected, v) ? v : -1;
      draw();
    };
    c.onpointerup = (e) => {
      if (drag == null || drag !== e.pointerId) return;
      drag = null;
      const v = target(e);
      to = -1;
      if (apply(p, at, selected, v)) pick(v);
      else update();
    };
    c.onpointercancel = c.onlostpointercapture = () => {
      if (drag != null) {
        drag = null;
        to = -1;
        draw();
      }
    };
    hotkeys({
      ...Object.fromEntries(Array.from({ length: 10 }, (_, i) => [(i + 1) % 10, () => pick(p.pegs[i])])),
      Escape: clear,
      x: () => pick(to),
      i: trace,
      z: back,
      r: retry,
      h: help,
      n: () => page(1),
      b: () => page(-1),
    });
    guide(
      'Untangle every strand. Crossings, silk through another knot and thorns all count as snags. Drag a round knot to preview a swap or tap two peg numbers. Numbers stay with the pegs. The 0 key selects peg ten. Gold means a shortest solution. I traces connections. H previews a move, X accepts it, Escape deselects, Z undoes. B and N change webs.',
    );
    load();
    loop((dt) => {
      if (!s.best[s.page] || !won() || inspect) return;
      time += dt;
      draw();
    });
  }
  if (typeof module !== 'undefined')
    module.exports = { silk, report, level, routes, cross, on, apply, replay };
  else root.Cabinets.games.silk = silk;
})(globalThis);
