(function (root) {
  'use strict';
  const species = ['Kelp', 'Shell', 'Crab', 'Anemone'];
  // A tile is a list of offsets and species. Each shape has one pivot.
  const forms = [
    [
      [0, 0],
      [1, 0],
    ],
    [
      [0, 0],
      [0, 1],
      [1, 0],
    ],
    [
      [0, 0],
      [1, 0],
      [2, 0],
    ],
    [
      [0, 0],
      [1, 0],
      [1, 1],
      [2, 1],
    ],
    [
      [0, 0],
      [1, 0],
      [1, 1],
      [0, 1],
    ],
    [
      [0, 0],
      [1, 0],
      [2, 0],
      [1, 1],
    ],
  ];
  function lagoon(seed, rocks, focus) {
    let z = seed;
    function choose(n) {
      z = (Math.imul(z, 1664525) + 1013904223) >>> 0;
      return (z >>> 8) % n;
    }
    const market = Array.from({ length: 9 }, (_, j) =>
      Array.from({ length: 2 }, (_, i) => {
        const shape = choose(j < 2 ? 3 : 6);
        return forms[shape].map(([x, y]) => [x, y, choose(4)]);
      }),
    );
    const board = Array(36).fill(-1);
    for (const k of rocks) board[k] = -2;
    return { market, board, focus };
  }
  const sites = [
    ['Nursery', 715, [7, 28], 0],
    ['Blue cove', 345, [0, 5, 30, 35], 1],
    ['Crab walk', 436, [2, 8, 27, 33], 2],
    ['Spindrift', 184, [14, 15, 20, 21], 3],
    ['Needles', 918, [1, 8, 15, 22, 29], 0],
    ['Inlet', 982, [6, 7, 10, 11, 26, 27], 1],
    ['Coral gate', 833, [3, 9, 12, 17, 26, 32], 2],
    ['Horseshoe', 661, [7, 10, 13, 16, 19, 20, 21, 22], 3],
    ['Sundial', 119, [2, 9, 16, 23, 24, 31, 14], 0],
    ['Crown', 789, [6, 11, 13, 16, 20, 21, 32, 33], 1],
  ];
  function tide(j, seed) {
    if (j === 10) return lagoon(seed, [7, 10, 25, 28], seed % 4);
    const [, n, r, f] = sites[j];
    return lagoon(n, r, f);
  }
  function turn(shape, r) {
    let result = shape;
    while (r-- > 0) result = result.map(([x, y, id]) => [-y, x, id]);
    return result;
  }
  function place(board, shape, k) {
    const m = board.slice();
    for (const [x, y, id] of shape) {
      const c = (k % 6) + x,
        r = Math.floor(k / 6) + y;
      if (c < 0 || c >= 6 || r < 0 || r >= 6 || m[r * 6 + c] !== -1) return null;
      m[r * 6 + c] = id;
    }
    return m;
  }
  const near = Array.from({ length: 36 }, (_, k) =>
    [k - 6, k + 6, k - 1, k + 1].filter((i) => i >= 0 && i < 36 && Math.abs((k % 6) - (i % 6)) <= 1),
  );
  function grade(board, focus) {
    const detail = board.map((v, i) => {
      if (v < 0) return 0;
      const adj = near[i].map((k) => board[k]);
      const base =
        v === 0
          ? adj.filter((a) => a === 0).length
          : v === 1
            ? adj.includes(1)
              ? 0
              : 3
            : v === 2
              ? adj.includes(1)
                ? 4
                : 0
              : adj.includes(-1) || adj.length < 4
                ? 2
                : 0;
      return 1 + base + (v === focus ? 1 : 0);
    });
    return { detail, total: detail.reduce((a, b) => a + b, 0) };
  }
  function move(v, m) {
    if (v.turn >= 9) return false;
    if (m !== 288) {
      const shape = turn(v.map.market[v.turn][Math.floor(m / 144)], Math.floor(m / 36) % 4);
      const next = place(v.board, shape, m % 36);
      if (!next) return false;
      v.board = next;
    }
    v.turn++;
    return true;
  }
  function replay(page, seed, log) {
    const map = tide(page, seed),
      v = { map, board: map.board.slice(), turn: 0 };
    for (const m of log) if (!move(v, m)) break;
    return v;
  }
  function legal(v) {
    const arr = [];
    if (v.turn >= 9) return arr;
    v.map.market[v.turn].forEach((shape, index) => {
      for (let r = 0; r < 4; r++) {
        const tile = turn(shape, r);
        for (let k = 0; k < 36; k++) {
          const board = place(v.board, tile, k);
          if (board)
            arr.push({ board, m: index * 144 + r * 36 + k, points: grade(board, v.map.focus).total });
        }
      }
    });
    return arr;
  }
  const targets = [54, 72, 65, 73, 66, 69, 75, 71, 73, 55, 60],
    gold = [86, 107, 92, 98, 89, 93, 96, 89, 88, 66, 84];
  function reef({ s, metrics, canvas, button, guide, hotkeys, say, score }) {
    const { c, point, dot, line, text, rect, bg } = canvas(
      'A six by six tide pool. Pick a tray, rotate and tap a square to preview.',
      676,
      508,
    );
    const ink = '#101b35',
      foam = '#afffeb',
      white = '#fff8d6',
      amber = '#ffce6b',
      red = '#fd8997';
    const colors = ['#88efa2', '#ffe6bb', '#ff896b', '#e997ff'];
    let choices = [],
      v,
      j,
      k,
      slot,
      r,
      overlay = false,
      plan = false;
    const log = () => s.logs[j],
      pick = button('Tray B', swap),
      rot = button('Turn', rotate),
      accept = button('Plant', commit),
      skip = button('Pass', pass),
      back = button('Undo', undo),
      details = button('Values', values);
    const look = button('Forecast', future);
    button('Retry', reset);
    button('‹ Pool', () => load(-1));
    button('Pool ›', () => load(1));
    const mix = button('Wild pool', shuffle);
    const shape = () => turn(v.map.market[v.turn][slot], r);
    function creature(id, x, y, scale = 1) {
      const col = colors[id];
      function stroke(a, b, u, w, n = 4) {
        line(x + a * scale, y + b * scale, x + u * scale, y + w * scale, col, n * scale);
      }
      function circle(a, b, r, color = col) {
        dot(x + a * scale, y + b * scale, r * scale, color);
      }
      if (id === 0) {
        for (let i = -1; i <= 1; i++) {
          stroke(0, 18, i * 13, -8, 5);
          circle(i * 13, -10, 6);
          circle(i * 10 - 3, -5, 5);
        }
        stroke(-10, 18, 11, 18);
      } else if (id === 1) {
        for (let i = -2; i <= 2; i++) {
          stroke(0, 15, i * 8, -9 + i * i, 9);
          circle(i * 8, -10 + i * i, 5);
        }
        for (let i = -1; i <= 1; i++)
          line(x, y + 12 * scale, x + i * 10 * scale, y - 9 * scale, '#a67361', 2 * scale);
      } else if (id === 2) {
        for (const a of [-1, 1]) {
          stroke(a * 7, 3, a * 19, -8);
          circle(a * 18, -11, 6);
          stroke(a * 8, 6, a * 16, 12);
          stroke(a * 8, 1, a * 19, 3);
        }
        circle(0, 2, 11);
        for (const a of [-1, 1]) circle(a * 5, -2, 2.6, ink);
      } else {
        for (let n = 0; n < 8; n++) {
          const t = (n * Math.PI) / 4;
          circle(14 * Math.sin(t), 14 * Math.cos(t), 6);
        }
        circle(0, 0, 10);
        circle(0, 0, 6, ink);
      }
    }
    function tray(i, row, x, y) {
      const raw = v.map.market[row][i],
        tile = !plan && i === slot ? turn(raw, r) : raw,
        size = 30;
      const w = Math.max(...tile.map(([x]) => x)),
        h = Math.max(...tile.map(([, y]) => y));
      for (const [a, b, id] of tile) {
        const u = x + (a - (w + Math.min(...tile.map((t) => t[0]))) / 2) * size,
          z = y + (b - (h + Math.min(...tile.map((t) => t[1]))) / 2) * size;
        rect(u - 15, z - 15, 30, 30, '#2b5169');
        creature(id, u, z, 0.61);
        if (!(a || b)) dot(u - 11, z - 11, 4, amber);
      }
    }
    function draw(act = 0) {
      const focus = v.map.focus,
        done = v.turn === 9,
        base = grade(v.board, focus),
        total = base.total;
      if (done) s.best[j] = Math.max(s.best[j], total);
      const count = s.best.filter((n, i) => i < 10 && n >= targets[i]).length;
      score(count, act);
      const next = done ? null : place(v.board, shape(), k),
        gradeNext = next ? grade(next, focus) : base;
      const gain = gradeNext.total - total;
      metrics(
        ['Pool', j === 10 ? 'Wild' : j + 1 + ' · ' + sites[j][0]],
        ['Points', total + ' / ' + targets[j]],
        ['Best', s.best[j] || '–'],
        ['Gold', gold[j]],
      );
      pick.textContent = slot ? 'Tray A' : 'Tray B';
      pick.disabled = rot.disabled = skip.disabled = done || plan;
      accept.disabled = !next || plan;
      accept.textContent = next ? 'Plant ' + (gain >= 0 ? '+' : '') + gain : 'Plant';
      back.disabled = !v.turn;
      details.textContent = overlay ? 'Animals' : 'Values';
      look.textContent = plan ? 'Board' : 'Forecast';
      mix.textContent = j === 10 ? 'Reseed' : 'Wild pool';
      bg('#0e2337');
      if (plan) {
        for (let n = 0; n < 9; n++) {
          const x = 116 + (n % 3) * 221,
            y = 90 + Math.floor(n / 3) * 154;
          rect(x - 105, y - 71, 210, 142, n === v.turn ? foam : '#305471');
          rect(x - 102, y - 68, 204, 136, ink);
          text(
            n + 1 + (n < v.turn ? ' · Used' : n === v.turn ? ' · Next' : ''),
            x,
            y - 46,
            21,
            n === v.turn ? foam : white,
          );
          tray(0, n, x - 50, y + 9);
          tray(1, n, x + 50, y + 9);
          text('or', x, y + 54, 18, white);
        }
        text('Tap to return', 338, 483, 22, foam);
        say('Each tide brings two trays. Leave space for later shapes.');
        return;
      }
      const preview = done ? [] : shape().map(([dx, dy]) => [(k % 6) + dx, Math.floor(k / 6) + dy]);
      for (let i = 0; i < 36; i++) {
        const x = 47 + (i % 6) * 73,
          y = 53 + Math.floor(i / 6) * 73;
        const here = preview.some(([a, b]) => i % 6 === a && Math.floor(i / 6) === b),
          id = (next || v.board)[i];
        rect(x - 35, y - 35, 70, 70, here ? (next ? foam : red) : i === k && !done ? red : '#285571');
        rect(x - 31, y - 31, 62, 62, here ? (next ? '#235552' : '#623042') : '#183e57');
        if (id === -2) {
          dot(x, y, 24, '#405263');
          dot(x - 5, y - 5, 18, '#6e8291');
          dot(x - 10, y - 10, 6, '#9eaeb6');
        }
        if (id >= 0) {
          if (overlay) text(gradeNext.detail[i], x, y, 32, colors[id]);
          else creature(id, x, y);
          if (!here && next && gradeNext.detail[i] !== base.detail[i])
            text(
              gradeNext.detail[i] > base.detail[i] ? '+' : '−',
              x + 20,
              y - 20,
              24,
              gradeNext.detail[i] > base.detail[i] ? foam : red,
            );
        }
        if (i === k && !done) dot(x - 23, y - 23, 5, amber);
      }
      text(species[focus] + ' +1 each', 229, 481, 23, colors[focus]);
      text(done ? 'FINAL' : 'TIDE ' + (v.turn + 1) + ' / 9', 558, 36, 24, white);
      if (!done) {
        for (let i = 0; i < 2; i++) {
          const y = 121 + i * 131;
          rect(461, y - 59, 196, 118, i === slot ? foam : '#3a5972');
          rect(465, y - 55, 188, 110, ink);
          text(i ? 'B' : 'A', 492, y, 23, i === slot ? foam : white);
          tray(i, v.turn, 578, y);
        }
      } else {
        text(
          total >= gold[j] ? '★ GOLD' : total >= targets[j] ? 'THRIVING' : 'TRY AGAIN',
          558,
          132,
          27,
          total >= targets[j] ? amber : white,
        );
        text(total + ' pts', 558, 195, 28, foam);
        text(count + '/10 clear', 558, 254, 22, white);
      }
      for (let i = 0; i < 4; i++) {
        const y = 339 + 42 * i;
        creature(i, 479, y, 0.68);
        text(
          ['+1 per kelp', '+3 if solo', '+4 by shell', '+2 by water'][i],
          507,
          y,
          21,
          colors[i],
          'left',
        );
      }
      say(
        done
          ? total >= targets[j]
            ? 'Pool complete. Gold pools · ' +
              s.best.filter((n, i) => i < 10 && n >= gold[i]).length +
              '/10'
            : 'Short by ' + (targets[j] - total) + '. Undo to try a different arrangement.'
          : !next
            ? !choices.length
              ? 'Neither tray fits. Pass this tide or undo the last placement.'
              : !choices.some((q) => Math.floor(q.m / 144) === slot)
                ? 'No room for this tray. Switch trays or undo.'
                : 'Occupied or out of bounds. Tap an open square or turn the tray.'
            : 'Plant for ' +
              (gain >= 0 ? '+' : '') +
              gain +
              ' points. ' +
              (j === 10 ? 'Wild pools are unranked.' : 'Touch a square to move the preview.'),
      );
    }
    function focusTray() {
      r = 0;
      k = 14;
      const good = choices.find((q) => Math.floor(q.m / 144) === slot);
      if (!good) return;
      if (!place(v.board, shape(), k)) {
        r = Math.floor(good.m / 36) % 4;
        k = good.m % 36;
      }
    }
    function restore(act = 0) {
      v = replay(j, s.seed, log());
      log().length = v.turn;
      plan = false;
      slot = 0;
      if (v.turn < 9) {
        choices = legal(v);
        if (!choices.some((q) => q.m < 144)) slot = 1;
        focusTray();
      }
      draw(act);
    }
    function load(d) {
      j = s.page = (s.page + d + 11) % 11;
      overlay = false;
      restore();
    }
    function swap() {
      if (v.turn === 9 || plan) return;
      slot = 1 - slot;
      focusTray();
      draw();
    }
    function rotate() {
      if (v.turn === 9 || plan) return;
      r = (r + 1) % 4;
      draw();
    }
    function add(m) {
      if (plan || !move(v, m)) return;
      log().push(m);
      restore(1);
    }
    function commit() {
      add(slot * 144 + r * 36 + k);
    }
    function pass() {
      add(288);
    }
    function undo() {
      log().pop();
      restore();
    }
    function reset() {
      s.logs[j] = [];
      restore();
    }
    function shuffle() {
      if (j === 10) {
        s.seed = (Math.imul(s.seed, 1664525) + 1013904223) >>> 0;
        s.logs[10] = [];
        s.best[10] = 0;
      }
      s.page = 10;
      load(0);
    }
    function future() {
      plan = !plan;
      draw();
    }
    function values() {
      plan = false;
      overlay = !overlay;
      draw();
    }
    function shift(x, y) {
      if (v.turn === 9 || plan) return;
      k = ((6 + (k % 6) + x) % 6) + 6 * ((Math.floor(k / 6) + y + 6) % 6);
      draw();
    }
    c.onpointerdown = (e) => {
      if (plan) return future();
      if (v.turn === 9) return;
      const [x, y] = point(e);
      if (x >= 461 && y >= 60 && y <= 311) {
        if ((y > 185 ? 1 : 0) !== slot) swap();
        else rotate();
        return;
      }
      const col = Math.floor((x - 10) / 73),
        row = Math.floor((y - 16) / 73);
      if (row >= 0 && row < 6 && col >= 0 && col < 6) {
        k = col + row * 6;
        draw();
      }
    };
    hotkeys({
      ArrowLeft: () => shift(-1, 0),
      ArrowRight: () => shift(1, 0),
      ArrowUp: () => shift(0, -1),
      ArrowDown: () => shift(0, 1),
      x: commit,
      t: rotate,
      a: swap,
      p: pass,
      u: undo,
      v: values,
      f: future,
      r: reset,
      n: () => load(1),
      b: () => load(-1),
    });
    guide(
      'Pick one tray each tide. Tap the board or use arrows to put the gold pivot on a square. A swaps trays, T rotates, X plants. P passes, U undoes, V shows point values, F previews future trays. Each animal or plant scores 1. Only side neighbors count. Kelp gets 1 per kelp neighbor. Shells get 3 with no adjacent shell. Crabs get 4 beside any shell. Anemones get 2 by open water or the rim. Your featured species earns 1 extra.',
    );
    load(0);
  }
  if (typeof module !== 'undefined')
    module.exports = { reef, tide, turn, place, grade, move, replay, legal, sites, targets, gold };
  else root.Cabinets.games.reef = reef;
})(globalThis);
