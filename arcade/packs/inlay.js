(function (root) {
  'use strict';
  // The market has three visible pieces. Taking one reveals the next
  // piece in that slot, so each placement changes the rival's options.
  const tiles = [
    [
      [0, 0],
      [1, 0],
      [0, 1],
    ],
    [
      [0, 0],
      [1, 0],
      [2, 0],
    ],
    [
      [0, 0],
      [1, 0],
    ],
    [
      [0, 0],
      [1, 0],
      [2, 0],
      [1, 1],
    ],
    [
      [0, 0],
      [1, 0],
      [0, 1],
      [1, 1],
    ],
    [
      [0, 0],
      [1, 0],
      [1, 1],
      [2, 1],
    ],
    [
      [0, 0],
      [0, 1],
      [0, 2],
      [1, 2],
    ],
    [[0, 0]],
  ];
  const names = ['Quartz', 'Ribbon', 'Pair', 'Crown', 'Window', 'Step', 'Boot', 'Gem'];
  const colors = [
    '#84ecdc',
    '#fac76b',
    '#e99ac6',
    '#a99df4',
    '#96d4f4',
    '#f49772',
    '#c2e17b',
    '#faf1d8',
  ];
  const fairs = [
    ['Amber', [0, 4, 20, 24], [], 47],
    ['Atrium', [6, 8, 16, 18], [12], 93],
    ['Ripple', [2, 10, 14, 22], [0, 24], 213],
    ['Honey', [5, 9, 15, 19], [2, 22], 271],
    ['Iris', [1, 7, 13, 19, 20], [4, 16], 403],
    ['Cobalt', [4, 6, 12, 18, 20], [0, 24], 470],
    ['Orchid', [3, 5, 11, 19, 21], [7, 17], 511],
    ['Crystal', [0, 4, 12, 20, 24], [6, 8, 16, 18], 882],
  ];
  const bit = (i) => 1 << i;
  const mask = (a) => a.reduce((n, i) => n | bit(i), 0);
  const count = (n) => {
    let a = 0;
    while (n) {
      a++;
      n &= n - 1;
    }
    return a;
  };
  const rows = Array.from({ length: 5 }, (_, i) => 31 << (i * 5)),
    cols = Array.from({ length: 5 }, (_, i) => 1082401 << i);
  function rotate(tile, r) {
    let a = tiles[tile];
    for (let i = 0; i < r; i++) a = a.map(([x, y]) => [-y, x]);
    const dx = Math.min(...a.map((p) => p[0])),
      dy = Math.min(...a.map((p) => p[1]));
    return a.map(([x, y]) => [x - dx, y - dy]);
  }
  function footprint(tile, r, c) {
    const x = c % 5,
      y = Math.floor(c / 5),
      shape = rotate(tile, r);
    if (!shape.every(([a, b]) => a + x < 5 && b + y < 5)) return 0;
    return mask(shape.map(([a, b]) => a + 5 * b + c));
  }
  const spots = tiles.map((_, t) =>
    Array.from({ length: 100 }, (_, i) => footprint(t, Math.floor(i / 25), i % 25)),
  );
  function fair(k) {
    const [name, stones, holes, seed] = fairs[k],
      gems = mask(stones),
      blocked = mask(holes);
    let z = seed;
    const bag = [0, 0, 1, 1, 2, 2, 2, 2, 3, 3, 4, 5, 6, 6, 7, 7, 7];
    for (let i = bag.length - 1; i > 0; i--) {
      z = (Math.imul(1664525, z) + 1013904223) >>> 0;
      const j = (z >>> 12) % (i + 1);
      [bag[i], bag[j]] = [bag[j], bag[i]];
    }
    return { name, gems, blocked, bag, lines: [...rows, ...cols].map((n) => n & ~blocked) };
  }
  function start(l) {
    return { turn: 0, market: l.bag.slice(0, 3), boards: [0, 0], scraps: [0, 0] };
  }
  function points(l, t, i) {
    const b = t.boards[i];
    return (
      count(b) +
      2 * count(b & l.gems) +
      4 * l.lines.filter((v) => (v & b) === v).length -
      t.scraps[i] * 2
    );
  }
  function shape(t, m) {
    return spots[t.market[Math.floor(m / 100)]]?.[m % 100] || 0;
  }
  function moves(l, t) {
    if (t.turn >= 14) return [];
    const list = [],
      occupied = l.blocked | t.boards[t.turn % 2];
    for (let i = 0; i < 3; i++) {
      const seen = new Set();
      spots[t.market[i]].forEach((p, j) => {
        if (p && !(occupied & p) && !seen.has(p)) {
          list.push(i * 100 + j);
          seen.add(p);
        }
      });
    }
    return list.length ? list : [300, 301, 302];
  }
  function place(l, t, m) {
    if (t.turn >= 14 || m < 0 || m > 302) return;
    const market = t.market.slice(),
      boards = t.boards.slice(),
      scraps = t.scraps.slice(),
      i = t.turn % 2;
    if (m >= 300) {
      if (moves(l, t)[0] < 300) return;
      scraps[i]++;
    } else {
      const piece = shape(t, m);
      if (!piece || piece & (boards[i] | l.blocked)) return;
      boards[i] |= piece;
    }
    market[m >= 300 ? m - 300 : Math.floor(m / 100)] = l.bag[3 + t.turn];
    return { boards, market, scraps, turn: t.turn + 1 };
  }
  function replay(l, log, clean) {
    let t = start(l);
    for (const m of log) {
      const v = place(l, t, m);
      if (!v) break;
      clean?.push(m);
      t = v;
    }
    return t;
  }
  function utility(l, t, i) {
    const b = t.boards[i];
    return (
      points(l, t, i) +
      l.lines.reduce((s, line) => s + [0, 1.3, 0.48, 0.15, 0.04, 0][count(line & ~b)], 0)
    );
  }
  function options(l, t) {
    const who = t.turn % 2;
    return moves(l, t)
      .map((m) => {
        const next = place(l, t, m);
        return { m, next, value: utility(l, next, who) };
      })
      .sort((a, b) => b.value - a.value);
  }
  function think(l, t, level) {
    const a = options(l, t);
    if (!a.length) return;
    if (level === 0) return a[Math.min(a.length - 1, Math.floor(a.length * 0.23))].m;
    if (level === 1 || t.turn === 13) return a[0].m;
    // Only the slot taken affects the opposing board's best response.
    const candidates = a.filter(
      (v, i) =>
        a.findIndex((x) =>
          x.m >= 300 ? x.m === v.m : Math.floor(x.m / 100) === Math.floor(v.m / 100),
        ) === i,
    );
    let score = -Infinity,
      move;
    for (const { m, next, value } of candidates) {
      const reply = options(l, next)[0],
        gain = value - reply.value;
      if (gain > score) {
        move = m;
        score = gain;
      }
    }
    return move;
  }
  function inlay(u) {
    const { s, canvas, metrics, button, score, say, hotkeys, guide } = u;
    const { c, point, bg, text, rect, line, dot } = canvas(
      'Mosaic duel. Select a market tile and tap its top-left anchor on the active board. Confirm to place.',
      760,
      584,
    );
    const ink = '#17182e',
      white = '#fff2d7',
      gold = '#ffd571',
      rose = '#fc92ba',
      blue = '#8de8fa',
      green = '#a3f4b7';
    const seats = ['Blue', 'Rose'],
      rivals = ['Learner', 'Maker', 'Master', 'Local'];
    const slot = () => s.page + 8 * s.level,
      log = () => s.logs[slot()];
    let l,
      t,
      chosen = 0,
      rotation = 0,
      anchor = 0,
      layer,
      discard,
      tip = false;
    const code = () => (discard ? 300 + chosen : chosen * 100 + rotation * 25 + anchor);
    function restore() {
      layer = [Array(25).fill(-1), Array(25).fill(-1)];
      t = start(l);
      const clean = [];
      for (const m of log()) {
        const q = place(l, t, m);
        if (!q) break;
        if (m < 300)
          for (let j = 0; j < 25; j++)
            if (shape(t, m) & bit(j)) layer[t.turn % 2][j] = t.market[Math.floor(m / 100)];
        t = q;
        clean.push(m);
      }
      s.logs[slot()] = clean;
      if (s.level !== 3 && t.turn < 14 && t.turn % 2) {
        log().push(think(l, t, s.level));
        restore();
        return;
      }
      const list = moves(l, t);
      discard = list.length > 0 && list[0] >= 300;
      tip = false;
      if (list.length) decode(list[0]);
      else chosen = rotation = anchor = 0;
      view();
    }
    function decode(m) {
      chosen = m >= 300 ? m - 300 : Math.floor(m / 100);
      rotation = m >= 300 ? 0 : Math.floor((m % 100) / 25);
      anchor = m >= 300 ? 0 : m % 25;
    }
    function small(tile, r, x, y, size) {
      const a = rotate(tile, r),
        w = Math.max(...a.map((p) => p[0])) + 1,
        h = Math.max(...a.map((p) => p[1])) + 1;
      for (const [i, j] of a)
        rect(x + (i - w / 2) * size + 1, y + (j - h / 2) * size + 1, size - 2, size - 2, colors[tile]);
    }
    function draw(next) {
      bg('#282440');
      const who = t.turn % 2,
        done = t.turn === 14,
        foot = discard || done ? 0 : shape(t, code());
      for (let i = 0; i < 2; i++) {
        const x = 20 + 380 * i,
          y = 64,
          col = i ? rose : blue;
        rect(x - 6, y - 6, 352, 352, who === i && !done ? col : ink);
        text(seats[i] + '  ' + points(l, t, i), x + 8, 29, 25, col, 'left');
        const delta = next && i === who ? points(l, next, i) - points(l, t, i) : 0;
        if (delta)
          text((delta > 0 ? '+' : '') + delta, x + 326, 29, 25, delta > 0 ? green : rose, 'right');
        for (let j = 0; j < 25; j++) {
          const ax = x + (j % 5) * 68,
            ay = y + Math.floor(j / 5) * 68,
            b = bit(j),
            gem = l.gems & b,
            blocked = l.blocked & b;
          const fixed = layer[i][j],
            preview = who === i && !!(foot & b);
          const color = preview
            ? next
              ? colors[t.market[chosen]]
              : rose
            : fixed >= 0
              ? colors[fixed]
              : blocked
                ? ink
                : '#48435f';
          rect(ax, ay, 68, 68, ink);
          rect(ax + 2, ay + 2, 64, 64, color);
          if (preview || fixed >= 0) {
            line(ax + 8, ay + 9, ax + 60, ay + 9, '#ffffff85', 4);
            line(ax + 8, ay + 58, ax + 60, ay + 58, '#00000044', 5);
          }
          if (blocked) text('×', ax + 34, ay + 33, 36, '#706780');
          if (gem) text('★', ax + 34, ay + 33, 31, fixed >= 0 || preview ? ink : gold);
          if (preview) {
            dot(ax + 50, ay + 17, 6, ink);
            dot(ax + 50, ay + 17, 3, white);
          }
          if (i === who && !done && !discard && j === anchor) {
            const z = next ? white : rose;
            line(ax + 5, ay + 5, ax + 21, ay + 5, z, 5);
            line(ax + 5, ay + 5, ax + 5, ay + 21, z, 5);
          }
        }
      }
      if (done) {
        const d = points(l, t, 0) - points(l, t, 1);
        text(
          !d ? 'Tie game' : d > 0 ? 'Blue wins!' : 'Rose wins!',
          380,
          464,
          34,
          !d ? gold : d > 0 ? blue : rose,
        );
        text('Play again or choose another market.', 380, 523, 24, white);
        return;
      }
      for (let i = 0; i < 3; i++) {
        const tile = t.market[i],
          x = 14 + 193 * i;
        rect(x, 431, 181, 139, i === chosen ? gold : '#4e4b68');
        rect(x + 5, 436, 171, 129, ink);
        small(tile, i === chosen ? rotation : 0, x + 90, 485, 25);
        text(i + 1 + ' ' + names[tile], x + 90, 544, 22, white);
      }
      const future = l.bag[3 + t.turn];
      text('NEXT', 672, 451, 22, gold);
      small(future, 0, 672, 500, 22);
      text(names[future], 672, 549, 22, white);
    }
    function view(msg = '', n = 0) {
      const done = t.turn === 14,
        who = t.turn % 2,
        next = place(l, t, code());
      if (done && s.level !== 3 && points(l, t, 0) > points(l, t, 1))
        s.won[s.page] = Math.max(s.won[s.page], s.level + 1);
      const count = s.won.filter(Boolean).length;
      metrics(
        ['Market', l.name],
        ['Round', Math.min(7, 1 + Math.floor(t.turn / 2)) + '/7'],
        ['Turn', done ? 'Over' : seats[who]],
        ['Best', s.won[s.page] ? rivals[s.won[s.page] - 1] : '—'],
      );
      confirm.disabled = !next;
      confirm.textContent = discard ? 'Scrap' : 'Place';
      spin.disabled = discard || done;
      hint.disabled = done;
      undo.disabled = !log().length;
      market.forEach((b, i) => {
        b.disabled = done;
        b.setAttribute('aria-pressed', i === chosen);
      });
      level.textContent = 'Mode · ' + rivals[s.level];
      const row = Math.floor(anchor / 5) + 1;
      say(
        msg ||
          (done
            ? 'Final scores are above the boards. Replay for another chance or switch opponents.'
            : discard
              ? 'No pieces fit. Choose a tile to scrap for a two-point penalty.'
              : !next
                ? 'This shape overlaps an occupied square or goes over the edge. Rotate or choose another anchor.'
                : (tip ? 'Suggested move. ' : '') +
                  seats[who] +
                  ' · ' +
                  names[t.market[chosen]] +
                  ' at ' +
                  'ABCDE'[anchor % 5] +
                  row +
                  '. Dotted squares preview your placement. Confirm with Place.'),
      );
      draw(next);
      score(count, n);
    }
    function open() {
      l = fair(s.page);
      restore();
    }
    function choose(i) {
      if (t.turn >= 14) return;
      chosen = i;
      rotation = 0;
      tip = false;
      view();
    }
    function turn() {
      if (!spin.disabled) {
        rotation = (rotation + 1) % 4;
        tip = false;
        view();
      }
    }
    function suggest() {
      if (t.turn >= 14) return;
      decode(think(l, t, 2));
      tip = true;
      view();
    }
    function play() {
      const m = code(),
        v = place(l, t, m);
      if (!v) return;
      log().push(m);
      restore();
      score(s.won.filter(Boolean).length, 1);
    }
    function back() {
      if (!t.turn) return;
      log().splice(-1 - (s.level !== 3 ? 1 : 0));
      restore();
    }
    function mode() {
      s.level = (s.level + 1) % 4;
      open();
    }
    function step(dx, dy) {
      if (discard || t.turn >= 14) return;
      anchor = ((Math.floor(anchor / 5) + dy + 5) % 5) * 5 + (((anchor % 5) + dx + 5) % 5);
      tip = false;
      view();
    }
    const page = (d) => () => {
      s.page = (s.page + d + 8) % 8;
      open();
    };
    const market = [1, 2, 3].map((v, i) => button('Tile ' + v, () => choose(i))),
      spin = button('Rotate', turn),
      confirm = button('Place', play),
      hint = button('Advice', suggest),
      undo = button('Undo', back),
      level = button('', mode);
    button('Replay market', () => {
      s.logs[slot()] = [];
      restore();
    });
    button('Previous', page(-1));
    button('Next market', page(1));
    hotkeys({
      1: () => choose(0),
      2: () => choose(1),
      3: () => choose(2),
      r: turn,
      x: play,
      h: suggest,
      z: back,
      m: mode,
      n: page(1),
      p: page(-1),
      ArrowUp: () => step(0, -1),
      ArrowDown: () => step(0, 1),
      ArrowLeft: () => step(-1, 0),
      ArrowRight: () => step(1, 0),
    });
    c.onpointerdown = (e) => {
      const [x, y] = point(e);
      if (t.turn === 14) return;
      if (y >= 431 && x >= 14 && x < 593) return choose(Math.floor((x - 14) / 193));
      const a = Math.floor((x - 20 - 380 * (t.turn % 2)) / 68),
        b = Math.floor((y - 64) / 68);
      if (a < 0 || a > 4 || b < 0 || b > 4 || discard) return;
      anchor = a + 5 * b;
      tip = false;
      view();
    };
    guide(
      'Both players draft from one market for seven rounds. Choose 1–3, rotate with R, then tap your board or use arrows to position the top-left corner of the shape’s box. X places it. Each square earns one point, stars add two and full rows or columns add four. Crosses are holes and do not need filling. If nothing fits, scrap a piece for −2. Blue earns a badge after winning all eight markets. M cycles three rivals and local play. H advises, Z rewinds, N/P switch markets.',
    );
    open();
  }
  if (typeof module !== 'undefined')
    module.exports = {
      inlay,
      tiles,
      fairs,
      fair,
      start,
      points,
      shape,
      rotate,
      moves,
      place,
      replay,
      think,
    };
  else root.Cabinets.games.inlay = inlay;
})(globalThis);
