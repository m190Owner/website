(function (root) {
  'use strict';
  // A fleet exerts pressure along the three squares ahead. Opposing ships in crossfire sink together.
  const x = (p) => p % 5,
    y = (p) => Math.floor(p / 5);
  const shift = (p, d) => (p + d >= 0 && p + d < 30 && Math.abs(x(p + d) - x(p)) <= 1 ? p + d : -1);
  const start = (f) => ({
    boats: [f.blue.slice(), f.red.slice()],
    points: [0, 0],
    turn: 0,
    ash: [],
    bonus: f.bonus.slice(),
  });
  function aim(q, t) {
    let a = Array(30).fill(0);
    for (const p of q.boats[t])
      for (const d of [-1, 0, 1]) {
        const u = shift(p, (t ? 5 : -5) + d);
        if (u >= 0) a[u]++;
      }
    return a;
  }

  const fields = [
    ['Gull', [20, 22, 24], [5, 7, 9], [12, 16, 18], []],
    ['Minnow', [21, 22, 23], [5, 7, 9], [11, 13, 17], [15, 19]],
    ['Scout', [20, 21, 24], [5, 8, 9], [10, 14, 17], [12]],
    ['Crab', [21, 22, 24], [5, 6, 8], [10, 13, 18], [16]],
    ['Oyster', [20, 21, 23, 24], [5, 6, 8, 9], [11, 13, 17], [10, 19]],
    ['Gannet', [20, 22, 23, 24], [5, 6, 7, 9], [12, 15, 19], [14, 16]],
    ['Manta', [20, 21, 22, 23], [6, 7, 8, 9], [10, 12, 18], [14, 17]],
    ['Orca', [20, 21, 23, 24], [5, 7, 8, 9], [11, 15, 19], [10, 18]],
    ['Corsair', [21, 22, 23, 24], [5, 6, 7, 8], [10, 12, 13, 15, 17], [16, 19]],
    ['Admiral', [20, 21, 23, 24], [5, 6, 8, 9], [11, 13, 15, 19, 17], [12]],
  ].map(([name, blue, red, bonus, rocks], i) => ({
    name,
    blue,
    red,
    bonus,
    rocks,
    depth: [1, 1, 2, 2, 2, 3, 3, 3, 4, 4][i],
  }));
  function moves(f, q, t = q.turn) {
    let result = [];
    for (const p of q.boats[t])
      for (let i = 0; i < 3; i++) {
        const k = shift(p, (t ? 5 : -5) + i - 1);
        if (k >= 0 && !f.rocks.includes(k) && !q.boats[0].includes(k) && !q.boats[1].includes(k))
          result.push(3 * p + i);
      }
    return result;
  }
  function sail(f, q, d) {
    const p = Math.floor(d / 3),
      t = q.turn,
      k = shift(p, (t ? 5 : -5) + (d % 3) - 1);
    const v = {
      turn: 1 - t,
      boats: q.boats.map((r) => r.slice()),
      points: q.points.slice(),
      bonus: q.bonus.filter((b) => b !== k),
      ash: [],
      from: p,
      to: k,
    };
    if (q.bonus.includes(k)) v.points[t]++;
    if (y(k) === (t ? 5 : 0)) {
      v.boats[t] = v.boats[t].filter((b) => b !== p);
      v.points[t] += 3;
    } else v.boats[t][v.boats[t].indexOf(p)] = k;
    const fire = [aim(v, 0), aim(v, 1)];
    for (let j = 0; j < 2; j++) {
      v.boats[j] = v.boats[j].filter((b) => {
        if (fire[1 - j][b] < 2) return true;
        v.ash.push(b);
        v.points[1 - j] += 2;
        return false;
      });
    }
    if (!moves(f, v).length) v.turn = t;
    return v;
  }
  function replay(f, log) {
    let q = start(f);
    for (let d of log) {
      if (!moves(f, q).includes(d)) return null;
      q = sail(f, q, d);
    }
    return q;
  }
  function value(f, q, side, depth, a = -Infinity, b = Infinity) {
    const margin = q.points[side] - q.points[1 - side],
      opts = moves(f, q);
    if (!opts.length) return margin * 100;
    if (!depth) {
      const worth = (t) => q.boats[t].reduce((n, p) => n + 210 + (t ? y(p) : 5 - y(p)) * 11, 0);
      return margin * 100 + worth(side) - worth(1 - side);
    }
    const max = q.turn === side;
    let z = max ? -Infinity : Infinity;
    for (let d of opts) {
      const u = value(f, sail(f, q, d), side, depth - 1, a, b);
      z = max ? Math.max(z, u) : Math.min(z, u);
      if (max) a = Math.max(a, z);
      else b = Math.min(b, z);
      if (a >= b) break;
    }
    return z;
  }
  function choose(f, q, depth = f.depth) {
    let best = -Infinity,
      out;
    for (const d of moves(f, q)) {
      const n = value(f, sail(f, q, d), q.turn, depth - 1, best);
      if (n > best) {
        best = n;
        out = d;
      }
    }
    return out;
  }
  function twinwake(u) {
    const { canvas, s, hotkeys, metrics, button, say, guide, score } = u;
    const { c, ctx, line, dot, text, rect, point } = canvas('Twin Wake', 560, 610);
    const sea = '#0d233c',
      colors = ['#67eaff', '#ff937d'],
      gold = '#ffdb73',
      paper = '#f5f2df';
    const xy = (p) => [84 + 98 * x(p), 95 + 85 * y(p)],
      pos = (p) => 'ABCDE'[x(p)] + (y(p) + 1);
    const log = () => (s.duo ? s.local : s.logs)[s.page],
      side = (t) => (t ? 'Coral' : 'Blue');
    let f,
      q,
      opts,
      sel = -1,
      note = '',
      mark = -1;
    const dest = (d) => shift(Math.floor(d / 3), (q.turn ? 5 : -5) + (d % 3) - 1);
    function boat(p, t, n) {
      const [a, b] = xy(p);
      ctx.save();
      ctx.translate(a, b);
      ctx.rotate(t * Math.PI);
      ctx.beginPath();
      for (const [i, j] of [
        [0, -31],
        [24, -4],
        [19, 25],
        [-19, 25],
        [-24, -4],
      ])
        ctx.lineTo(i, j);
      ctx.closePath();
      ctx.fillStyle = colors[t];
      ctx.fill();
      rect(-12, -7, 24, 25, sea);
      dot(0, -15, 4, sea);
      ctx.restore();
      text(n + 1, a, b + (t ? -6 : 6), 23, paper);
    }
    function draw() {
      rect(0, 0, 560, 610, sea);
      text(s.page + 1 + '/10  ' + f.name, 22, 25, 24, paper, 'left');
      text(opts.length ? side(q.turn) + ' to sail' : 'Final', 540, 25, 24, colors[q.turn], 'right');
      const fire = [aim(q, 0), aim(q, 1)];
      for (let i = 0; i < 5; i++) text('ABCDE'[i], xy(i)[0], 580, 21, paper);
      for (let p = 0; p < 30; p++) {
        const [a, b] = xy(p);
        if (!x(p)) text(y(p) + 1, 16, b, 20, paper);
        rect(
          a - 48,
          b - 41,
          96,
          82,
          p === sel ? '#826135' : q.to === p ? '#405473' : p % 2 ? '#194764' : '#173e5b',
        );
        if (y(p) === 0 || y(p) === 5) rect(a - 47, b + (y(p) ? 34 : -41), 94, 7, colors[y(p) ? 1 : 0]);
        if (f.rocks.includes(p)) {
          for (let z = -1; z <= 1; z++) dot(a + z * 19, b + (z ? 10 : -5), z ? 14 : 21, '#869aaa');
          continue;
        }
        if (q.bonus.includes(p)) {
          dot(a, b, 20, gold);
          dot(a, b, 14, '#9d6727');
          text('+1', a, b, 19, gold);
        }
        if (q.ash.includes(p)) text('×', a, b, 50, paper);
        for (let t = 0; t < 2; t++) {
          const n = q.boats[t].indexOf(p);
          if (n >= 0) boat(p, t, n);
          if (s.sight || fire[t][p] >= 2)
            for (let i = 0; i < fire[t][p]; i++) dot(a + (t ? 37 : -37), b + 12 * i - 10, 5, colors[t]);
        }
      }
      if (q.from !== undefined) line(...xy(q.from), ...xy(q.to), '#fff7cf76', 5);
      for (const d of opts) {
        if (Math.floor(d / 3) !== sel) continue;
        const [a, b] = xy(dest(d)),
          v = sail(f, q, d),
          loss = v.ash.includes(dest(d));
        dot(a, b, 29, mark === d ? gold : loss ? colors[1 - q.turn] : paper);
        dot(a, b, 23, sea);
        text((q.turn ? '↙↓↘' : '↖↑↗')[d % 3], a, b, 32, loss ? colors[1 - q.turn] : paper);
        if (q.bonus.includes(dest(d))) text('+1', a + 24, b - 26, 20, gold);
      }
    }
    function update(n = 0) {
      q = replay(f, log());
      opts = moves(f, q);
      const [a, b] = q.points,
        turn = q.turn;
      if (!opts.length && !s.duo && a > b) s.wins[s.page] = 1;
      const wins = s.wins.reduce((a, b) => a + b, 0);
      metrics(['Blue', a], ['Coral', b], ['Moves', log().length], ['Wins', wins + '/10']);
      mode.textContent = s.duo ? 'Solo tour' : 'Two players';
      sight.textContent = s.sight ? 'Less detail' : 'Show aim';
      picks.forEach((b, i) => {
        b.disabled = !opts.some((d) => Math.floor(d / 3) === q.boats[turn][i]);
        b.textContent = (q.boats[turn][i] === sel ? '✓ ' : '') + 'Ship ' + (i + 1);
      });
      dirs.forEach((b, i) => {
        const k = sel * 3 + i;
        b.disabled = !opts.includes(k);
        b.textContent =
          (turn ? '↙↓↘' : '↖↑↗')[i] +
          (b.disabled ? '' : ' ' + pos(dest(k)) + (sail(f, q, k).ash.includes(dest(k)) ? ' !' : ''));
      });
      undo.disabled = !log().length;
      help.disabled = !opts.length;
      const msg = !opts.length
        ? (a === b ? 'Draw.' : (a > b ? 'Blue' : 'Coral') + ' wins!') +
          ' ' +
          a +
          ' to ' +
          b +
          '. R for a rematch or N for next.'
        : note ||
          side(turn) +
            ' sails ' +
            (turn ? 'down' : 'up') +
            '. ' +
            (sel < 0
              ? 'Pick a ship. Two enemy dots mean danger.'
              : 'Choose a landing. A ! marks a ship lost to crossfire.');
      say(msg);
      const fleet = q.boats
        .map((r, t) => side(t) + ' ' + r.map((p, j) => j + 1 + ' at ' + pos(p)).join(', '))
        .join('. ');
      c.setAttribute(
        'aria-label',
        f.name +
          '. ' +
          msg +
          ' ' +
          fleet +
          '. Coins ' +
          q.bonus.map(pos).join(' ') +
          '. Rocks ' +
          f.rocks.map(pos).join(' '),
      );
      draw();
      score(wins, n);
    }
    function clear() {
      note = '';
      sel = mark = -1;
    }
    function reply() {
      let result = [];
      while (!s.duo && q.turn && moves(f, q).length) {
        const d = choose(f, q);
        log().push(d);
        q = sail(f, q, d);
        result.push(
          pos(q.from) +
            ' to ' +
            pos(q.to) +
            (q.ash.length ? ' (sunk ' + q.ash.map(pos).join(', ') + ')' : ''),
        );
      }
      return result;
    }
    function open(d) {
      clear();
      s.page = (s.page + d + 10) % 10;
      f = fields[s.page];
      q = replay(f, log());
      reply();
      update();
    }
    function pick(i) {
      const p = q.boats[q.turn][i];
      if (!opts.some((d) => Math.floor(d / 3) === p)) return;
      clear();
      sel = p;
      update();
    }
    function play(d) {
      if (!opts.includes(d)) return;
      clear();
      log().push(d);
      q = sail(f, q, d);
      const sunk = q.ash.length ? 'Sunk at ' + q.ash.map(pos).join(', ') + '. ' : '';
      const back = reply();
      note =
        sunk +
        (back.length ? 'Coral sailed ' + back.join(', ') + '. ' : '') +
        side(q.turn) +
        ' to sail.';
      update(1);
    }
    const picks = [0, 1, 2, 3].map((i) => button('Ship', () => pick(i)));
    const dirs = [0, 1, 2].map((i) => button('Sail', () => play(3 * sel + i)));
    const help = button('Hint', () => {
      clear();
      mark = choose(f, q, 4);
      sel = Math.floor(mark / 3);
      note =
        'Try ' +
        pos(sel) +
        ' to ' +
        pos(dest(mark)) +
        '. Look for pairs of ships that cover the same square.';
      update();
    });
    const undo = button('Undo', () => {
      do {
        log().pop();
      } while (!s.duo && replay(f, log()).turn);
      open(0);
    });
    const sight = button('Show aim', () => {
      s.sight = !s.sight;
      update();
    });
    const mode = button('Two players', () => {
      s.duo = !s.duo;
      open(0);
    });
    const reset = button('Rematch', () => {
      log().length = 0;
      open(0);
    });
    button('Previous', () => open(-1));
    button('Next sea', () => open(1));
    hotkeys({
      1: () => pick(0),
      2: () => pick(1),
      3: () => pick(2),
      4: () => pick(3),
      ArrowLeft: () => dirs[0].click(),
      ArrowRight: () => dirs[2].click(),
      ArrowUp: () => dirs[1].click(),
      ArrowDown: () => dirs[1].click(),
      h: () => help.click(),
      a: () => sight.click(),
      m: () => mode.click(),
      u: () => undo.click(),
      r: () => reset.click(),
      j: () => open(-1),
      n: () => open(1),
    });
    c.onpointerdown = (e) => {
      const [a, b] = point(e);
      if (a < 35 || a >= 525 || b < 52.5 || b >= 562.5) return;
      const p = Math.floor((a - 35) / 98) + 5 * Math.floor((b - 52.5) / 85);
      const d = opts.find((d) => Math.floor(d / 3) === sel && dest(d) === p);
      if (d === undefined) pick(q.boats[q.turn].indexOf(p));
      else play(d);
    };
    guide(
      'Select a ship (1–4) then move one row forward, straight (up or down) or diagonally (left or right). Blue sails up, Coral down. Ships cover all three squares ahead. Two enemies covering a ship sink it for 2 points. Both sides fire together. Collect coins for 1 and exit at the far shore for 3. Blocked fleets skip. Highest score wins when neither can sail. A shows aim dots. H hints, U undoes, R rematches, J/N change seas. M switches to a separate two-player match.',
    );
    for (const rows of [s.logs, s.local])
      fields.forEach((g, i) => {
        if (!replay(g, rows[i])) rows[i] = [];
      });
    open(0);
  }
  if (typeof module !== 'undefined')
    module.exports = { twinwake, fields, start, moves, sail, choose, replay, aim };
  else root.Cabinets.games.twinwake = twinwake;
})(globalThis);
