(function (root) {
  'use strict';
  // Each ingredient has a distinct footprint. Offset zero is the first occupied square in reading order.
  const menu = [
    ['Rice', '#fff2cd', '11/11'],
    ['Bean', '#9ddd86', '111'],
    ['Egg', '#ffcf54', '11/1'],
    ['Fish', '#ff8d89', '111/01'],
    ['Plum', '#c093ee', '11'],
    ['Leek', '#70d6c6', '111/1'],
    ['Roe', '#ffa757', '11/011'],
    ['Roll', '#8cc4ff', '101/111'],
    ['Tofu', '#ffe6a2', '11/11/1'],
    ['Mint', '#84d593', '111/010/010'],
    ['Yam', '#dd9cab', '100/100/111'],
    ['Peas', '#d3e37a', '010/111/010'],
  ].map(([name, color, shape]) => {
    let cells = shape
      .split('/')
      .flatMap((row, y) => Array.from(row, (v, x) => (v === '1' ? [x, y] : null)).filter(Boolean));
    const forms = [];
    for (let i = 0; i < 8; i++) {
      if (i === 4) cells = cells.map(([x, y]) => [-x, y]);
      const ordered = cells.slice().sort(([x, y], [a, b]) => y - b || x - a);
      const [a, b] = ordered[0];
      forms.push(ordered.map(([x, y]) => [x - a, y - b]));
      cells = cells.map(([x, y]) => [-y, x]);
    }
    return { name, color, forms };
  });
  function recipe([name, w, h, ids, holes, stamps]) {
    const n = w * h;
    const form = ids.map((i) => menu[i]);
    const possible = form.map(({ forms }, p) => {
      const options = [],
        seen = new Set();
      forms.forEach((shape, r) => {
        for (let at = 0; at < n; at++) {
          const cells = shape.map(([dx, dy]) =>
            (at % w) + dx < 0 || (at % w) + dx >= w ? -1 : at + dy * w + dx,
          );
          if (cells.some((c) => c < 0 || c >= n || holes.includes(c))) continue;
          if (stamps.some(([q, c]) => cells.includes(c) !== (p === q))) continue;
          const mask = cells.reduce((m, c) => m | (1 << c), 0);
          if (!seen.has(mask)) {
            options.push({ p, r, at, mask, cells });
            seen.add(mask);
          }
        }
      });
      return options;
    });
    return { name, w, h, n, ids, holes, stamps, form, possible };
  }
  function solutions(f, fixed = [], limit = 2) {
    const out = [],
      placed = Array(f.ids.length).fill(null);
    let mask = 0;
    for (const o of fixed) {
      if (!o) continue;
      if (placed[o.p] || mask & o.mask) return [];
      mask |= o.mask;
      placed[o.p] = o;
    }
    function visit(taken) {
      let next = null;
      for (let p = 0; p < placed.length; p++) {
        if (placed[p]) continue;
        const opts = f.possible[p].filter((o) => !(o.mask & taken));
        if (!opts.length) return;
        if (!next || next.length > opts.length) next = opts;
      }
      if (!next) {
        out.push(placed.slice());
        return;
      }
      for (const o of next) {
        placed[o.p] = o;
        visit(taken | o.mask);
        placed[o.p] = null;
        if (out.length >= limit) return;
      }
    }
    visit(mask);
    return out;
  }
  const boxes = [
    [
      'Picnic',
      4,
      3,
      [0, 1, 2, 4],
      [],
      [
        [0, 6],
        [3, 4],
        [1, 9],
      ],
    ],
    [
      'Recess',
      4,
      4,
      [0, 3, 1, 2, 4],
      [],
      [
        [4, 4],
        [2, 11],
        [1, 13],
      ],
    ],
    [
      'Sunrise',
      4,
      4,
      [7, 2, 4, 5],
      [8, 12],
      [
        [2, 5],
        [3, 15],
      ],
    ],
    [
      'Riverside',
      5,
      4,
      [3, 6, 0, 1, 5],
      [15],
      [
        [3, 18],
        [1, 11],
        [4, 7],
      ],
    ],
    [
      'Pine grove',
      5,
      4,
      [7, 8, 5, 2, 4],
      [6],
      [
        [4, 12],
        [2, 1],
      ],
    ],
    [
      'Cloud tea',
      5,
      4,
      [9, 10, 2, 1, 4],
      [0, 19],
      [
        [2, 10],
        [1, 16],
      ],
    ],
    [
      'High noon',
      5,
      5,
      [11, 5, 7, 0, 3, 4],
      [0],
      [
        [5, 11],
        [1, 4],
        [2, 23],
      ],
    ],
    [
      'Peach day',
      5,
      5,
      [10, 6, 9, 1, 2, 5],
      [4],
      [
        [1, 16],
        [5, 6],
      ],
    ],
    ['Driftwood', 5, 5, [7, 8, 9, 10, 5], [1], [[1, 16]]],
    [
      'Dusk',
      6,
      5,
      [11, 8, 9, 5, 3, 6, 4],
      [5],
      [
        [1, 25],
        [3, 27],
        [4, 8],
      ],
    ],
    [
      'Red maple',
      6,
      5,
      [10, 5, 6, 7, 8, 1, 2],
      [10],
      [
        [3, 22],
        [2, 3],
      ],
    ],
    [
      'Last train',
      6,
      5,
      [3, 5, 7, 9, 10, 8, 4],
      [],
      [
        [0, 6],
        [5, 5],
        [6, 22],
      ],
    ],
  ].map(recipe);
  function placement(f, p, r, at) {
    if (!f.form[p] || !f.form[p].forms[r] || at < 0 || at >= f.n) return null;
    const cells = f.form[p].forms[r].map(([x, y]) =>
      (at % f.w) + x < 0 || (at % f.w) + x >= f.w ? -1 : at + y * f.w + x,
    );
    if (cells.some((c) => c < 0 || c >= f.n)) return null;
    return f.possible[p].find((o) => o.cells.every((c) => cells.includes(c))) || null;
  }
  const encode = (o) => o.p * 256 + o.r * 32 + o.at;
  // Each ingredient has 8 rotations/reflections and up to 30 anchor cells.
  // An anchor of 31 lifts an ingredient.
  function put(f, board, code) {
    const p = Math.floor(code / 256),
      at = code % 32;
    if (p < 0 || p >= f.ids.length || !Number.isInteger(code)) return null;
    const copy = board.slice();
    if (at === 31) {
      if (!board[p]) return null;
      copy[p] = null;
    } else {
      const o = placement(f, p, Math.floor(code / 32) % 8, at);
      if (!o || board.some((other, i) => other && p !== i && other.mask & o.mask)) return null;
      copy[p] = o;
    }
    return copy;
  }
  function replay(f, log) {
    let board = f.ids.map(() => null),
      moves = 0;
    for (const c of log) {
      const next = put(f, board, c);
      if (!next) break;
      board = next;
      moves++;
    }
    return { board, moves };
  }
  function advise(f, board) {
    const options = solutions(f, board, 1);
    if (options.length) return options[0].find((o) => !board[o.p]);
    const answer = solutions(f, [], 1)[0];
    const wrong = board.find((o) => o && answer[o.p].mask !== o.mask);
    return { p: wrong.p, at: 31, r: 0 };
  }
  function bento(u) {
    const { canvas, s, button, guide, metrics, hotkeys, say, score } = u;
    const { point, c, rect, text, dot, line, ctx } = canvas(
      'Bento Studio. Choose a portion by number and place its marked corner in the box.',
      620,
      614,
    );
    const ink = '#241d33',
      tray = '#693a3e',
      rim = '#d66e50',
      cream = '#fff2cf',
      gold = '#ffd069',
      mint = '#9bedbb',
      rose = '#ff8095';
    let f, board, log, p, r, at, cell, left, top, hover, tip;
    const pos = (i) => [left + ((i % f.w) + 0.5) * cell, top + (Math.floor(i / f.w) + 0.5) * cell];
    const width = () => Math.min(130, Math.floor(604 / f.ids.length));
    const slot = (i) => 310 + width() * (i - (f.ids.length - 1) / 2);
    const done = () => board.every(Boolean);
    function piece(x, y, v, size, id) {
      const z = size / 2;
      rect(x - z + 1, y - z + 2, size - 2, size - 3, v);
      if (size < 25) return;
      const seed = id % 4;
      if (seed === 0) {
        for (const [a, b] of [
          [-0.25, -0.22],
          [0.26, 0.14],
          [-0.42, 0.34],
        ])
          line(
            x + a * z,
            y + b * z,
            x + a * z + size * 0.07,
            y + b * z - size * 0.11,
            '#74423850',
            size * 0.055,
          );
      } else if (seed === 1) {
        for (const a of [-1, 0, 1])
          dot(x + a * z * 0.42, y + Math.abs(a) * z * 0.18, z * 0.18, '#17233344');
      } else if (seed === 2) {
        dot(x, y, z * 0.62, '#fff8ca90');
        dot(x, y, z * 0.4, v);
      } else
        for (const a of [-1, 0, 1])
          line(
            x + a * z * 0.38 - z * 0.16,
            y + z * 0.38,
            x + a * z * 0.38 + z * 0.16,
            y - z * 0.38,
            '#fff5cd88',
            z * 0.14,
          );
    }
    function stamp(x, y, i, rad) {
      dot(x, y, rad + 3, ink);
      dot(x, y, rad, f.form[i].color);
      text(i + 1, x, y + 1, Math.floor(1.5 * rad), ink);
    }
    function draw() {
      rect(0, 0, 620, 614, ink);
      rect(0, 0, 620, 49, '#3a2b40');
      text(f.name.toUpperCase(), 17, 25, 23, cream, 'left');
      text(
        done() ? 'SERVED  ' + '★'.repeat(s.best[s.page]) : p + 1 + '  ' + f.form[p].name.toUpperCase(),
        602,
        25,
        24,
        done() ? gold : f.form[p].color,
        'right',
      );
      rect(left - 13, top - 13, cell * f.w + 26, cell * f.h + 26, rim);
      rect(left - 8, top - 8, cell * f.w + 16, cell * f.h + 16, tray);
      ctx.lineCap = 'round';
      for (let i = 0; i < f.n; i++) {
        const [x, y] = pos(i),
          z = cell / 2;
        rect(x - z + 2, y - z + 2, cell - 4, cell - 4, '#914d47');
        if (f.holes.includes(i)) {
          dot(x, y, z * 0.8, cream);
          dot(x, y, z * 0.68, ink);
          dot(x - z * 0.26, y - z * 0.33, z * 0.13, '#e3b6a8');
        } else {
          const j = board.findIndex((o) => o && o.cells.includes(i));
          if (j >= 0) piece(x, y, f.form[j].color, cell, f.ids[j]);
          else dot(x, y, 3, '#d79271');
        }
      }
      for (const [j, i] of f.stamps) stamp(...pos(i), j, cell * 0.21);
      if (!done() && hover) {
        const o = placement(f, p, r, at),
          valid = o && !board.some((q) => q && q.mask & o.mask);
        const hue = valid ? mint : rose;
        for (const [dx, dy] of f.form[p].forms[r]) {
          const x0 = (at % f.w) + dx,
            y0 = Math.floor(at / f.w) + dy;
          if (x0 < 0 || x0 >= f.w || y0 < 0 || y0 >= f.h) continue;
          const [x, y] = pos(y0 * f.w + x0);
          rect(
            x - cell / 2 + 2,
            y - cell / 2 + 2,
            cell - 4,
            cell - 4,
            valid ? '#62eeac82' : '#ef39577a',
          );
          dot(x, y, dx || dy ? 5 : 10, ink);
          dot(x, y, dx || dy ? 3 : 7, hue);
        }
      }
      const w = width();
      for (let j = 0; j < f.ids.length; j++) {
        const x = slot(j),
          active = j === p && !done(),
          color = f.form[j].color;
        rect(x - w / 2 + 3, 463, w - 6, 141, active ? gold : '#493c59');
        rect(x - w / 2 + 6, 466, w - 12, 135, active ? '#634337' : '#322944');
        text(j + 1 + ' ' + f.form[j].name, x, 485, Math.min(20, Math.floor(w / 4.5)), color);
        if (board[j]) {
          text('✓', x, 537, 42, mint);
          text(done() ? 'Served' : 'Lift', x, 582, 18, cream);
          continue;
        }
        const shape = f.form[j].forms[active ? r : 0],
          minX = Math.min(...shape.map(([a]) => a)),
          maxX = Math.max(...shape.map(([a]) => a)),
          maxY = Math.max(...shape.map(([, b]) => b));
        const size = Math.min(25, (w - 20) / (maxX - minX + 1));
        for (const [dx, dy] of shape) {
          const a = x + (dx - (maxX + minX) / 2) * size,
            b = 546 + (dy - maxY / 2) * size;
          piece(a, b, color, size, f.ids[j]);
          if (!dx && !dy) {
            dot(a, b, 6, ink);
            dot(a, b, 3, cream);
          }
        }
      }
    }
    function update(msg = '', act = 0) {
      const k = s.page;
      if (done()) s.best[k] = Math.max(s.best[k], Math.max(1, 3 - s.hints[k]));
      const stars = s.best.reduce((a, b) => a + b);
      metrics(
        ['Box', k + 1 + '/12'],
        ['Packed', board.filter(Boolean).length + '/' + board.length],
        ['Hints', s.hints[k]],
        ['Stars', stars + '/36'],
      );
      for (const b of [rotate, flip, help, place]) b.disabled = done();
      undo.disabled = !log.length;
      say(
        done()
          ? 'Lunch served! ' +
              Math.max(1, 3 - s.hints[k]) +
              '/3 stars. ' +
              (s.best.every(Boolean) ? 'Every box is packed.' : 'Try the next order.')
          : msg ||
              'Match the numbers. Tap a square to place the marked corner of ' + f.form[p].name + '.',
      );
      score(stars, act);
      draw();
    }
    function select(i) {
      if (i >= f.ids.length || done()) return;
      if (board[i]) {
        change(i * 256 + 31);
        return;
      }
      p = i;
      r = 0;
      at = 0;
      hover = false;
      tip = false;
      update();
    }
    function load() {
      f = boxes[s.page];
      log = s.logs[s.page];
      const saved = replay(f, log);
      board = saved.board;
      log.length = saved.moves;
      p = Math.max(0, board.indexOf(null));
      r = 0;
      at = 0;
      hover = tip = false;
      cell = Math.min(100, Math.floor(560 / f.w), Math.floor(378 / f.h));
      left = 310 - (cell * f.w) / 2;
      top = 255 - (cell * f.h) / 2;
      update();
    }
    function change(code) {
      if (done()) return;
      const next = put(f, board, code);
      if (!next) return;
      if (log.length >= 150) {
        // Retain the latest 100 edits plus a compact snapshot of older work.
        const base = replay(f, log.splice(0, 50)).board;
        log.unshift(...base.filter(Boolean).map(encode));
      }
      log.push(code);
      board = next;
      const j = Math.floor(code / 256);
      p = code % 32 === 31 ? j : Math.max(0, board.indexOf(null));
      r = 0;
      at = 0;
      hover = tip = false;
      update('', 1);
    }
    function tryPlace() {
      if (done()) return;
      const existing = board.find((o) => o && o.cells.includes(at));
      if (existing) {
        select(existing.p);
        return;
      }
      const o = placement(f, p, r, at);
      hover = true;
      if (!o) {
        const own = f.stamps.find(([q]) => q === p);
        update(
          'Keep the shape inside, clear of sauce and other numbers.' +
            (own ? ' Cover stamp ' + (p + 1) + '.' : ''),
        );
      } else if (board.some((q) => q && q.mask & o.mask))
        update('That portion would overlap another one.');
      else change(encode(o));
    }
    function hint() {
      if (done()) return;
      const h = advise(f, board);
      if (!h) return;
      if (!tip) s.hints[s.page] = Math.min(99, s.hints[s.page] + 1);
      tip = true;
      if (h.at === 31) {
        change(encode(h));
        update('That portion blocked the only solution. Lifted ' + f.form[p].name + ' for you.');
      } else {
        p = h.p;
        r = h.r;
        at = h.at;
        hover = true;
        update('Place ' + f.form[p].name + ' on the green squares. Press Place to accept.');
      }
    }
    function turn(flip) {
      if (done()) return;
      r = flip
        ? (4 + ((4 - (r % 4)) % 4) + 4 * Math.floor(r / 4)) % 8
        : 4 * Math.floor(r / 4) + ((r + 1) % 4);
      hover = true;
      tip = false;
      update();
    }
    function visit(d) {
      s.page = (s.page + d + boxes.length) % boxes.length;
      load();
    }
    function retry() {
      s.logs[s.page] = [];
      s.hints[s.page] = 0;
      load();
    }
    function walk(x, y) {
      if (done()) return;
      at = ((Math.floor(at / f.w) + f.h + y) % f.h) * f.w + (((at % f.w) + f.w + x) % f.w);
      hover = true;
      tip = false;
      draw();
    }
    const rotate = button('Rotate', () => turn(false)),
      flip = button('Flip', () => turn(true)),
      place = button('Place', tryPlace),
      help = button('Hint', hint),
      undo = button('Undo', () => {
        log.pop();
        load();
      });
    button('Retry', retry);
    button('Previous', () => visit(-1));
    button('Next', () => visit(1));
    const bindings = {
      ArrowLeft: () => walk(-1, 0),
      ArrowRight: () => walk(1, 0),
      ArrowUp: () => walk(0, -1),
      ArrowDown: () => walk(0, 1),
      r: () => turn(false),
      f: () => turn(true),
      h: hint,
      u: () => undo.click(),
      n: () => visit(1),
      p: () => visit(-1),
      ' ': tryPlace,
    };
    for (let j = 0; j < 7; j++) bindings[j + 1] = () => select(j);
    hotkeys(bindings);
    function index(x, y) {
      const a = Math.floor((x - left) / cell),
        b = Math.floor((y - top) / cell);
      return a >= 0 && a < f.w && b >= 0 && b < f.h ? b * f.w + a : -1;
    }
    c.onpointermove = (e) => {
      if (done() || tip || e.pointerType === 'touch') return;
      const j = index(...point(e));
      if (j >= 0) {
        hover = true;
        at = j;
        draw();
      } else if (hover) {
        hover = false;
        draw();
      }
    };
    c.onpointerdown = (e) => {
      const [x, y] = point(e);
      if (y >= 463) {
        const i = f.ids.findIndex((_, j) => Math.abs(x - slot(j)) < width() / 2);
        if (i >= 0) select(i);
        return;
      }
      const j = index(x, y);
      if (j >= 0) {
        at = j;
        tryPlace();
      }
    };
    guide(
      'Fill the tray, leaving the round sauce cups uncovered. Each numbered stamp belongs to that portion. Pick a shape by number or tap its tile. The dotted square is the anchor. Tap its destination or aim with the arrows and press Space. R rotates, F flips and U undoes. Tap packed food to lift it. H suggests a placement or clears a blocking piece. Each hint costs one star down to one. Retry resets this box and keeps your record. P/N change orders.',
    );
    load();
  }
  if (typeof module !== 'undefined')
    module.exports = { bento, boxes, menu, placement, encode, put, replay, advise, solutions };
  else root.Cabinets.games.bento = bento;
})(globalThis);
