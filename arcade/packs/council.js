(function (root) {
  'use strict';
  // Hall i sits between sconces i and i+1. Signed heights identify the two players.
  const houses = [
    ['Wren', '23542713', 1],
    ['Juno', '25364781', 1],
    ['Rye', '78214126', 2],
    ['Fenn', '65124653', 2],
    ['Ember', '91752364', 3],
    ['Aster', '53375424', 3],
    ['Nox', '46362551', 4],
    ['Vesper', '68237451', 4],
    ['Peregrine', '15743862', 5],
    ['Sol', '96315847', 5],
  ].map(([name, weights, depth]) => ({ name, weights: [...weights].map(Number), depth }));
  const start = () => ({ lit: Array(8).fill(0), left: [15, 15], turn: 0 });
  function moves(q) {
    const m = [];
    for (let h = 3; h >= 0; h--)
      if (q.left[q.turn] & (1 << h)) for (let i = 0; i < 8; i++) if (!q.lit[i]) m.push(h * 8 + i);
    return m;
  }
  function put(q, k) {
    const h = k >> 3,
      x = k % 8,
      t = q.turn;
    if (!Number.isInteger(k) || k < 0 || k >= 32 || q.lit[x] || !(q.left[t] & (1 << h))) return null;
    const lit = q.lit.slice(),
      left = q.left.slice();
    lit[x] = (t ? -1 : 1) * (h + 1);
    left[t] ^= 1 << h;
    return { lit, left, turn: 1 - t };
  }
  function replay(log) {
    let q = start();
    for (const k of log) {
      q = put(q, k);
      if (!q) return null;
    }
    return q;
  }
  function owner(q, i) {
    const a = q.lit[i],
      b = q.lit[(i + 1) % 8];
    return a && b ? Math.sign(a + b) : null;
  }
  function count(f, q) {
    const points = [0, 0];
    for (let i = 0; i < 8; i++) {
      const v = owner(q, i);
      if (v) points[v === 1 ? 0 : 1] += f.weights[i];
    }
    return points;
  }
  function estimate(f, q) {
    let total = 0;
    for (let i = 0; i < 8; i++) {
      const v = owner(q, i),
        a = q.lit[i] || q.lit[(i + 1) % 8];
      total += f.weights[i] * (v === null ? a * 0.18 : v);
    }
    return total;
  }
  function position(i) {
    const a = ((i - 2) * Math.PI) / 4;
    return [374 + 246 * Math.cos(a), 292 + 210 * Math.sin(a)];
  }
  function search(f, q, depth, alpha = -Infinity, beta = Infinity) {
    if (!depth || !q.left[q.turn]) return { v: estimate(f, q) };
    const sign = q.turn ? -1 : 1;
    let best = { v: -sign * Infinity };
    for (const k of moves(q)) {
      const v = search(f, put(q, k), depth - 1, alpha, beta).v;
      if (sign * v > sign * best.v) best = { k, v };
      if (sign === 1) alpha = Math.max(alpha, v);
      else beta = Math.min(beta, v);
      if (alpha >= beta) break;
    }
    return best;
  }
  function council(u) {
    const { s, canvas, button, guide, hotkeys, say, score, metrics } = u;
    const { c, rect, dot, line, text, point } = canvas('Candle Council', 748, 688);
    const ink = '#18142b',
      violet = '#30244b',
      gold = '#ffdb77',
      cream = '#fff4d8',
      dim = '#a597ba',
      colors = ['#62ead8', '#ff92af'];
    let f,
      q,
      h = 0,
      seat = -1,
      info = '';
    const log = () => (s.duo ? s.local : s.logs)[s.page];
    const side = (t) => (s.duo ? 'Player ' + (t + 1) : t ? f.name : 'You');
    const over = () => log().length === 8;
    const active = (i) => !!(q.left[q.turn] & (1 << i));
    function candle(x, y, v, lit) {
      const tint = colors[Number(v < 0)],
        height = Math.abs(v) * 9 + 16;
      if (lit) {
        dot(x, y - height, 19, '#ffbf5625');
        dot(x, y - height, 10, gold);
        dot(x, y - height + 3, 6, cream);
        line(x, y - height + 5, x, y - height + 14, ink, 3);
      }
      rect(x - 19, y - height + 12, 38, height, tint);
      rect(x - 14, y - height + 14, 5, height - 4, cream);
      text(Math.abs(v), x + 3, y - height * 0.5 + 13, 23, ink);
      rect(x - 23, y + 12, 46, 5, gold);
    }
    function draw() {
      rect(0, 0, 748, 688, ink);
      text(s.page + 1 + '/10   ' + (s.duo ? 'LOCAL' : f.name.toUpperCase()), 20, 25, 24, cream, 'left');
      text(!s.duo && s.wins[s.page] ? '★ WON' : 'COUNCIL', 728, 25, 22, gold, 'right');
      const probe = seat === -1 ? null : put(q, h * 8 + seat);
      const current = probe || q;
      for (let i = 0; i < 8; i++) {
        const a = position(i),
          b = position(i + 1),
          v = owner(current, i),
          x = (a[0] + b[0]) / 2,
          y = (a[1] + b[1]) / 2;
        const color = v ? colors[Number(v < 0)] : v === 0 ? dim : gold;
        line(...a, ...b, v !== null ? color : '#57446b', 8);
        dot(x, y, 34, ink);
        dot(x, y, 30, color);
        dot(x, y, 26, v ? color : violet);
        text(v === 0 ? '×' : f.weights[i], x, y, 29, v ? ink : color);
        if (probe && owner(q, i) === null && v !== null) dot(x, y - 34, 5, cream);
      }
      for (let i = 0; i < 8; i++) {
        const [x, y] = position(i),
          v = current.lit[i];
        dot(x, y, 49, seat === i ? gold : q.lit[i] ? colors[Number(v < 0)] : dim);
        dot(x, y, 45, seat === i ? '#534254' : ink);
        if (v) candle(x, y + 9, v, true);
        else text(i + 1, x, y, 35, cream);
        if (log().length && i === log().at(-1) % 8) rect(x - 12, y + 33, 24, 5, cream);
      }
      text(over() ? 'FINAL' : side(q.turn).toUpperCase(), 374, 214, 25, over() ? cream : colors[q.turn]);
      if (over()) {
        const [a, b] = count(f, q);
        text(
          a === b ? 'TIE' : side(a > b ? 0 : 1).toUpperCase() + ' WIN' + (a > b && !s.duo ? '' : 'S'),
          374,
          280,
          28,
          gold,
        );
        text('Rematch?', 374, 342, 23, cream);
      } else {
        text(
          seat === -1 ? 'Pick a seat' : 'Seat ' + (seat + 1) + '  ·  ' + (h + 1),
          374,
          259,
          26,
          cream,
        );
        const [a, b] = count(f, current);
        text((probe ? 'Preview  ' : 'Score  ') + a + ' – ' + b, 374, 302, 23, gold);
        text('Rival has', 374, 347, 21, dim);
        text(
          [1, 2, 3, 4].filter((k) => q.left[1 - q.turn] & (1 << (k - 1))).join('  ') || 'None',
          374,
          377,
          24,
          colors[1 - q.turn],
        );
      }
      for (let j = 0; j < 4; j++) {
        const x = 35 + j * 173;
        rect(x, 566, 159, 109, j === h && !over() ? gold : violet);
        rect(x + 5, 571, 149, 99, ink);
        if (active(j)) candle(x + 50, 636, (j + 1) * (q.turn ? -1 : 1), false);
        text(['Q', 'W', 'E', 'R'][j], x + 113, 623, 30, active(j) ? cream : '#64517b');
      }
    }
    function update(action = 0) {
      const [a, b] = count(f, q);
      const won = over() && a > b;
      if (won && !s.duo) s.wins[s.page] = 1;
      const n = s.wins.reduce((a, b) => a + b, 0);
      metrics(
        [s.duo ? side(0) : 'Mint', a],
        [side(1), b],
        ['Placed', log().length + '/8'],
        ['Wins', n + '/10'],
      );
      const msg = over()
        ? (a === b ? 'A tie.' : (a > b ? side(0) : side(1)) + (won && !s.duo ? ' win.' : ' wins.')) +
          ' Both sides of every candle have been counted.'
        : info ||
          (seat === -1
            ? 'Select a candle below, then an empty seat. The two nearby halls are at stake.'
            : 'Previewing candle ' + (h + 1) + ' in seat ' + (seat + 1) + '. Press Light to commit.');
      say(msg);
      c.setAttribute(
        'aria-label',
        f.name +
          '. ' +
          msg +
          ' ' +
          (over() ? 'Final score ' + a + ' to ' + b : side(q.turn) + ' selected ' + (h + 1)) +
          '. ' +
          q.lit
            .map(
              (v, i) =>
                'Seat ' +
                (i + 1) +
                ' ' +
                (v ? side(Number(v < 0)) + ' ' + Math.abs(v) : 'free') +
                ', next hall ' +
                f.weights[i],
            )
            .join('. '),
      );
      light.disabled = seat < 0 || over();
      tip.disabled = s.duo || over();
      undo.disabled = again.disabled = log().length === 0;
      local.textContent = s.duo ? 'Solo' : 'Two players';
      draw();
      score(n, action);
    }
    function place(k) {
      q = put(q, k);
      log().push(k);
    }
    function ready(action = 0) {
      seat = -1;
      info = '';
      if (!s.duo && q.turn) {
        const k = search(f, q, f.depth).k;
        place(k);
        info = f.name + ' lit ' + ((k >> 3) + 1) + ' in seat ' + (1 + (k % 8)) + '. Choose your reply.';
      }
      h = [3, 2, 1, 0].find(active) ?? 0;
      update(action);
    }
    function open(d) {
      s.page = (s.page + 10 + d) % 10;
      f = houses[s.page];
      q = replay(log());
      ready();
    }
    function pick(i) {
      if (over() || q.lit[i]) return;
      seat = i;
      info = '';
      update();
    }
    function select(i) {
      if (active(i)) {
        h = i;
        info = '';
        update();
      }
    }
    const light = button('Light', () => {
      if (seat < 0 || !put(q, h * 8 + seat)) return;
      place(h * 8 + seat);
      ready(1);
    });
    const tip = button('Advice', () => {
      const k = search(f, q, 5).k;
      h = k >> 3;
      seat = k % 8;
      info =
        'Consider candle ' +
        (h + 1) +
        ' at ' +
        (seat + 1) +
        '. Its halls are worth ' +
        f.weights[(seat + 7) % 8] +
        ' and ' +
        f.weights[seat] +
        '.';
      update();
    });
    const undo = button('Undo', () => {
      log().splice(Math.max(0, log().length - (s.duo ? 1 : 2)));
      open(0);
    });
    const again = button('Rematch', () => {
      log().length = 0;
      open(0);
    });
    const local = button('Two players', () => {
      s.duo = !s.duo;
      open(0);
    });
    button('Previous', () => open(-1));
    button('Next hall', () => open(1));
    hotkeys({
      ...Object.fromEntries(Array.from({ length: 8 }, (_, i) => [i + 1, () => pick(i)])),
      q: () => select(0),
      w: () => select(1),
      e: () => select(2),
      r: () => select(3),
      Enter: () => light.click(),
      h: () => tip.click(),
      u: () => undo.click(),
      m: () => local.click(),
      n: () => open(1),
      j: () => open(-1),
    });
    c.onpointerdown = (e) => {
      const [x, y] = point(e);
      if (y >= 566 && y <= 675 && x >= 35 && x < 727) {
        select(Math.floor((x - 35) / 173));
        return;
      }
      for (let i = 0; i < 8; i++) {
        const [a, b] = position(i);
        if (Math.hypot(x - a, y - b) < 58) pick(i);
      }
    };
    guide(
      'Each player has four candles, heights 1 to 4. Choose one (Q/W/E/R), tap a numbered seat (1–8), then Light (Enter). Each gold hall scores when both adjacent seats fill. A taller candle wins the hall, matching heights on opposite sides cancel, and two candles of the same color always claim it. Highest total wins. H suggests a move, U undoes, J/N switch boards and M opens a separate two-player match.',
    );
    for (const rows of [s.local, s.logs])
      rows.forEach((r, i) => {
        if (!replay(r)) rows[i] = [];
      });
    open(0);
  }
  if (typeof module !== 'undefined')
    module.exports = { council, houses, position, count, moves, put, replay, owner, start, search };
  else root.Cabinets.games.council = council;
})(globalThis);
