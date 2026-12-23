(function (root) {
  'use strict';
  const gems = ['Ruby', 'Jade', 'Opal'];
  const jobs = [
    [0, 1, 1],
    [0, 2, 4],
    [0, 3, 7],
    [0, 4, 10],
    [1, 1, 1],
    [1, 2, 4],
    [1, 3, 7],
    [1, 4, 10],
    [2, 1, 1],
    [2, 2, 4],
    [2, 3, 7],
    [2, 4, 10],
  ].map(([gem, time, points]) => ({ gem, time, points }));
  const shops = [
    ['Kit', 10, '10a625938b47', 1],
    ['Fern', 10, '9463158b02a7', 1],
    ['Cora', 11, '618395a072b4', 2],
    ['Ash', 12, '473b28519a06', 2],
    ['Rowan', 13, '5b6724801a93', 3],
    ['Hazel', 13, '27104b35a986', 3],
    ['Nell', 14, 'b7490a283516', 4],
    ['River', 14, '846132075a9b', 4],
    ['Mica', 15, '81427569ba03', 5],
    ['Flint', 15, '0479b213a586', 6],
  ].map(([name, hours, deck, depth]) => ({
    name,
    hours,
    depth,
    deck: [...deck].map((k) => parseInt(k, 16)),
  }));
  const start = (f) => ({
    turn: 0,
    h: [0, 0],
    bag: [0, 0],
    points: [0, 0],
    fast: [1, 1],
    cards: f.deck,
  });
  function moves(f, q) {
    const a = [],
      t = q.turn;
    if (!q.cards.length || q.h[t] >= f.hours) return a;
    for (let i = 0; i < Math.min(3, q.cards.length); i++) {
      const j = jobs[q.cards[i]];
      if (q.h[t] + j.time <= f.hours) a.push(i);
      if (q.fast[t] && j.time > 1 && q.h[t] + j.time <= f.hours + 1) a.push(i + 3);
    }
    if (!a.length) a.push(6);
    return a;
  }
  function work(f, q, k) {
    const t = q.turn,
      p = 1 - t,
      z = {
        h: q.h.slice(),
        points: q.points.slice(),
        bag: q.bag.slice(),
        fast: q.fast.slice(),
        cards: q.cards.slice(),
      };
    if (k === 6) z.h[t] = f.hours;
    else {
      const id = z.cards.splice(k % 3, 1)[0],
        j = jobs[id],
        rush = k >= 3;
      z.h[t] += j.time - Number(rush);
      if (rush) z.fast[t] = 0;
      z.points[t] += j.points - (rush ? 2 : 0);
      z.bag[t] |= 1 << j.gem;
      if (z.bag[t] === 7) {
        z.points[t] += 6;
        z.bag[t] = 0;
      }
      if (z.h[t] === f.hours) z.points[t] += 3;
    }
    z.turn = z.h[t] < z.h[p] ? t : p;

    return z;
  }
  function replay(f, r) {
    let q = start(f);
    for (const k of r) {
      if (!moves(f, q).includes(k)) return null;
      q = work(f, q, k);
    }
    return q;
  }
  function search(f, q, depth, a = -Infinity, b = Infinity) {
    const t = q.turn,
      opts = moves(f, q),
      max = t === 0;
    const margin = q.points[0] - q.points[1];
    if (!opts.length) return { v: margin };
    if (depth === 0) {
      const reserve = (i) =>
        2.3 * (f.hours - q.h[i]) +
        q.fast[i] * 0.45 +
        1.25 * [1, 2, 4].filter((n) => q.bag[i] & n).length;
      return { v: margin + reserve(0) - reserve(1) };
    }
    let best = { v: max ? -Infinity : Infinity };
    for (const k of opts) {
      const v = search(f, work(f, q, k), depth - 1, a, b).v;
      if (max ? v > best.v : v < best.v) best = { v, k };
      if (max) a = Math.max(a, v);
      else b = Math.min(b, v);
      if (a >= b) break;
    }
    return best;
  }
  function gemtime(u) {
    const { s, canvas, button, score, metrics, hotkeys, guide, say } = u;
    const { c, point, rect, dot, text, line, ctx } = canvas('Closing Time', 814, 540);
    const ink = '#182039',
      navy = '#283453',
      gold = '#ffdb89',
      white = '#fff5d9',
      gemsCol = ['#ff7e92', '#75e4ae', '#8abaff'];
    const log = () => (s.duo ? s.local : s.logs)[s.page];
    const side = (t) => (t ? (s.duo ? 'Player 2' : f.name) : s.duo ? 'Player 1' : 'You');
    let q,
      f,
      opts,
      note = '',
      hint = -1;
    function jewel(x, y, k, r, lit = true) {
      const fill = lit ? gemsCol[k] : '#475575';
      ctx.beginPath();
      for (const [a, b] of [
        [-0.65, -0.7],
        [0.65, -0.7],
        [1, -0.2],
        [0, 1],
        [-1, -0.2],
      ])
        ctx.lineTo(x + a * r, y + b * r);
      ctx.closePath();
      ctx.fillStyle = fill;
      ctx.fill();
      if (lit) {
        line(x - r, y - 0.2 * r, x + r, y - 0.2 * r, '#1a294a80', 2);
        line(x - r * 0.5, y - 0.2 * r, x, y + r, '#19253a77', 2);
        line(x - r * 0.5, y - 0.2 * r, x - r * 0.2, y - r * 0.6, white, 3);
      }
    }
    const calc = (k) => work(f, q, k);
    function desc(k) {
      if (k === 6) return 'Close';
      const j = jobs[q.cards[k % 3]];
      return (k >= 3 ? 'Rush ' : '') + gems[j.gem] + ' ' + (j.time - Number(k >= 3)) + 'h';
    }
    function draw() {
      rect(0, 0, 814, 540, ink);
      text(s.page + 1 + '/10  ' + (s.duo ? 'Local' : f.name), 18, 26, 25, white, 'left');
      text(!opts.length ? 'Closed' : side(q.turn) + ' · choose', 793, 26, 25, gold, 'right');
      for (let t = 0; t < 2; t++) {
        const y = 53 + 63 * t;
        rect(12, y, 790, 58, q.turn === t && opts.length ? '#404466' : navy);
        text(side(t), 24, y + 29, 22, white, 'left');
        for (let i = 0; i < f.hours; i++) {
          const w = 337 / f.hours;
          rect(159 + i * w, y + 18, w - 3, 22, i < q.h[t] ? (t ? '#e59ab1' : '#94dbff') : ink);
        }
        text(q.h[t] + '/' + f.hours, 545, y + 29, 22, white);
        for (let i = 0; i < 3; i++) jewel(622 + i * 40, y + 27, i, 17, !!(q.bag[t] & (1 << i)));
        text(q.fast[t] ? '⚡' : '—', 757, y + 28, 28, q.fast[t] ? gold : '#6d7191');
      }
      for (let i = 0; i < 3; i++) {
        const x = 14 + 264 * i,
          j = jobs[q.cards[i]];
        rect(x, 191, 256, 235, navy);
        if (!j) continue;
        jewel(x + 46, 236, j.gem, 30);
        text(gems[j.gem], x + 88, 235, 32, white, 'left');
        for (let k of [i, i + 3]) {
          const on = opts.includes(k),
            y = k < 3 ? 281 : 351;
          rect(x + 7, y, 242, 62, k === hint ? gold : on ? '#465677' : ink);
          const color = k === hint ? ink : on ? white : '#8b96b7';
          let v;
          if (on) v = calc(k);
          const val = on ? v.points[q.turn] - q.points[q.turn] : j.points - (k >= 3 ? 2 : 0);
          text(
            k +
              1 +
              ' ' +
              (k >= 3 ? '⚡' : '  ') +
              (k >= 3 && j.time === 1 ? '—' : j.time - Number(k >= 3) + 'h +' + val),
            x + 112,
            y + 31,
            25,
            color,
          );
          if (on && v.turn === q.turn && moves(f, v).length)
            text('↻', x + 216, y + 32, 29, k === hint ? ink : gold);
        }
      }
      text('Next', 19, 465, 21, white, 'left');
      q.cards.slice(3).forEach((id, i) => {
        const j = jobs[id],
          x = 117 + 78 * i;
        jewel(x, 459, j.gem, 15);
        text('RJO'[j.gem] + j.time, x, 494, 21, white);
      });
      text('Set +6      Exact close +3      ↻ Again', 407, 524, 20, gold);
    }
    function update(n = 0) {
      opts = moves(f, q);
      const [a, b] = q.points;
      if (!opts.length && !s.duo && a > b) s.wins[s.page] = 1;
      const tally = s.wins.reduce((a, b) => a + b, 0);
      metrics([side(0), a], [side(1), b], ['Jobs left', q.cards.length], ['Wins', tally + '/10']);
      keys.forEach((b, i) => {
        b.disabled = !opts.includes(i);
        b.textContent =
          i === 6
            ? 'Close shop'
            : i +
              1 +
              ' ' +
              (q.cards[i % 3] === undefined
                ? '—'
                : i < 3
                  ? gems[jobs[q.cards[i]].gem]
                  : 'Rush ' + (i - 2));
      });
      keys[6].hidden = !opts.includes(6);
      help.disabled = !opts.length;
      undo.disabled = !log().length;
      mode.textContent = s.duo ? 'Solo tour' : 'Two players';
      const status = opts.length
        ? opts[0] === 6
          ? 'No job fits. Close this bench with 7.'
          : note || 'A smaller job can earn another turn. Watch for ↻.'
        : (a === b ? 'Draw.' : side(Number(a < b)) + ' won!') +
          ' ' +
          a +
          ' to ' +
          b +
          '. R for rematch or N for next.';
      say(status);
      c.setAttribute(
        'aria-label',
        f.name +
          '. ' +
          status +
          ' Hours ' +
          q.h.join(' and ') +
          ' of ' +
          f.hours +
          '. ' +
          [0, 1]
            .map(
              (t) =>
                side(t) +
                (side(t) === 'You' ? ' hold ' : ' holds ') +
                (gems.filter((v, i) => q.bag[t] & (1 << i)).join(' ') || 'no gems') +
                (q.fast[t] ? ' with rush' : ''),
            )
            .join('. ') +
          '. ' +
          opts
            .map((k) => k + 1 + ' ' + desc(k) + ' earns ' + (calc(k).points[q.turn] - q.points[q.turn]))
            .join('. ') +
          '. Queue ' +
          q.cards
            .slice(3)
            .map((id) => gems[jobs[id].gem] + ' ' + jobs[id].time)
            .join(', '),
      );
      draw();
      score(tally, n);
    }
    function act(k) {
      const t = q.turn,
        description = desc(k),
        points = q.points[t];
      log().push(k);
      q = calc(k);
      return side(t) + ' · ' + description + ' +' + (q.points[t] - points);
    }
    function answer() {
      const replies = [];
      while (!s.duo && q.turn && moves(f, q).length) replies.push(act(search(f, q, f.depth).k));
      return replies;
    }
    function play(k) {
      if (!opts.includes(k)) return;
      hint = -1;
      const before = q.turn;
      const turn = act(k);
      const again = q.turn === before;
      note =
        [turn, ...answer()].join(' / ') + (again ? '. Go again.' : '. ' + side(q.turn) + ' to play.');
      update(1);
    }
    function open(d) {
      s.page = (s.page + 10 + d) % 10;
      f = shops[s.page];
      hint = -1;
      note = '';
      q = replay(f, log());
      answer();
      update();
    }
    const map = {};
    const keys = Array.from({ length: 7 }, (_, i) => {
      map[i + 1] = () => play(i);
      return button('', () => play(i));
    });
    const help = button('Hint', () => {
      hint = search(f, q, 7).k;
      const z = calc(hint);
      note =
        'Try ' +
        desc(hint) +
        '. ' +
        (z.turn === q.turn && moves(f, z).length
          ? 'You stay behind on the clock and move again.'
          : hint !== 6 && z.h[q.turn] === f.hours
            ? 'An exact finish pays 3 extra.'
            : 'Consider which job enters the queue next.');
      update();
    });
    const undo = button('Undo', () => {
      do {
        log().pop();
      } while (!s.duo && replay(f, log()).turn);
      open(0);
    });
    const mode = button('Two players', () => {
      s.duo = !s.duo;
      open(0);
    });
    const retry = button('Rematch', () => {
      log().length = 0;
      open(0);
    });
    button('Previous', () => open(-1));
    button('Next shop', () => open(1));
    hotkeys({
      ...map,
      u: () => undo.click(),
      r: () => retry.click(),
      h: () => help.click(),
      m: () => mode.click(),
      n: () => open(1),
      j: () => open(-1),
    });
    c.onpointerdown = (e) => {
      const [x, y] = point(e);
      if (x < 14 || x > 798 || y < 191 || y > 423) return;
      play(Math.floor((x - 14) / 264) + (y >= 347 ? 3 : 0));
    };
    guide(
      'Pick one of three jobs (1–3). Whoever has worked fewer hours plays next. Ties pass the turn. Jobs pay 1, 4, 7 or 10 points for 1–4 hours. Rush once (4–6) to save an hour for 2 points. Collect all three gems for 6 extra, then start a fresh set. Finishing exactly at closing pays 3. Cards show bonuses included. Highest score wins. U undoes, H suggests, M switches to a separate local game, J/N switch shops.',
    );
    for (const rows of [s.logs, s.local])
      shops.forEach((g, i) => {
        if (!replay(g, rows[i])) rows[i] = [];
      });
    open(0);
  }
  if (typeof module !== 'undefined')
    module.exports = { gemtime, shops, jobs, work, moves, start, search, replay };
  else root.Cabinets.games.gemtime = gemtime;
})(globalThis);
