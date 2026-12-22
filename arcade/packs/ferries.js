(function (root) {
  'use strict';
  // Odd rows sit half a step right of even rows. The two coasts race
  // on the same hex grid. Paired harbors add one long edge.
  const charts = [
    ['First tide', 4, []],
    ['Plover', 4, [[4, 10]]],
    [
      'The narrows',
      4,
      [
        [2, 8],
        [7, 13],
      ],
    ],
    ['Greenwater', 5, [[6, 18]]],
    [
      'Shipwright',
      5,
      [
        [1, 16],
        [8, 23],
      ],
    ],
    [
      'Bell island',
      5,
      [
        [5, 13],
        [11, 19],
      ],
    ],
    [
      'Lark Bay',
      5,
      [
        [7, 16],
        [6, 17],
        [3, 21],
      ],
    ],
    [
      'Offshore',
      6,
      [
        [8, 27],
        [10, 25],
      ],
    ],
    [
      'Inland sea',
      6,
      [
        [6, 22],
        [13, 29],
        [4, 31],
      ],
    ],
    [
      'Twin harbors',
      6,
      [
        [1, 26],
        [12, 21],
        [14, 23],
        [9, 34],
      ],
    ],
  ].map(([name, n, ferries], k) => {
    const tiles = Array.from({ length: n * n }, (_, i) => i),
      x = (i) => i % n,
      y = (i) => Math.floor(i / n);
    const links = tiles.map((i) =>
      tiles.filter((j) => {
        const dx = x(j) + 0.5 * (y(j) % 2) - x(i) - 0.5 * (y(i) % 2);
        return (
          (Math.abs(dx) === 1 && y(i) === y(j)) || (Math.abs(dx) === 0.5 && Math.abs(y(i) - y(j)) === 1)
        );
      }),
    );
    for (const [a, b] of ferries) {
      links[a].push(b);
      links[b].push(a);
    }
    const ends = Array.from({ length: 2 }, (_, side) => tiles.filter((i) => (side ? y(i) : x(i)) === 0));
    const far = Array.from({ length: 2 }, (_, side) => tiles.map((i) => (side ? y(i) : x(i)) === n - 1));
    return { name, k, n, tiles, links, ferries, ends, far };
  });
  const start = (f) => ({ board: f.tiles.map(() => 0), turn: 1, winner: 0, ply: 0 });
  // Entering a friendly tile costs zero, an empty tile costs one.
  // Return a real route so the preview and winning trace use the same rules.
  function path(f, board, who) {
    const d = f.tiles.map(() => 99),
      from = f.tiles.map(() => -1),
      q = [];
    for (const i of f.ends[who - 1])
      if (board[i] !== 3 - who) {
        d[i] = board[i] ? 0 : 1;
        if (board[i]) q.unshift(i);
        else q.push(i);
      }
    while (q.length) {
      const a = q.shift();
      if (f.far[who - 1][a]) {
        let route = [];
        for (let i = a; i !== -1; i = from[i]) route.push(i);
        return { need: d[a], route: route.reverse() };
      }
      for (const j of f.links[a]) {
        if (board[j] === 3 - who) continue;
        const value = d[a] + (board[j] ? 0 : 1);
        if (d[j] <= value) continue;
        from[j] = a;
        d[j] = value;
        if (board[j]) q.unshift(j);
        else q.push(j);
      }
    }
    return { need: 99, route: [] };
  }
  function play(f, r, i) {
    if (r.winner || r.board[i] !== 0 || !Number.isInteger(i)) return null;
    const board = r.board.slice();
    board[i] = r.turn;
    return {
      board,
      turn: 3 - r.turn,
      ply: r.ply + 1,
      winner: path(f, board, r.turn).need === 0 ? r.turn : 0,
    };
  }
  function replay(f, log) {
    let r = start(f);
    for (const c of log) {
      const a = play(f, r, c);
      if (!a) break;
      r = a;
    }
    return r;
  }
  function rate(f, r, side) {
    if (r.winner) return r.winner === side ? 1000 - r.ply : r.ply - 1000;
    const mine = path(f, r.board, side),
      theirs = path(f, r.board, 3 - side);
    let touch = 0;
    for (const i of f.tiles)
      if (r.board[i] === side) {
        touch += f.links[i].filter((j) => !r.board[j]).length * 0.06;
      }
    return 4 * Math.min(theirs.need, 10) - 4.3 * Math.min(mine.need, 10) + touch;
  }
  function ranked(f, r) {
    const choices = [];
    if (!r.winner)
      for (const i of f.tiles) {
        const n = play(f, r, i);
        if (!n) continue;
        const stop = play(f, { ...r, turn: n.turn }, i).winner;
        const value = rate(f, n, r.turn) + (stop ? 120 : 0);
        choices.push({ i, n, value });
      }
    return choices.sort((a, b) => b.value - a.value || a.i - b.i);
  }
  function choose(f, r, depth) {
    const candidates = ranked(f, r);
    if (!candidates.length) return null;
    const first = candidates[0];
    if (first.n.winner || depth === 0) return first.i;
    let best = -Infinity,
      pick = first.i;
    for (const { i, n, value } of candidates.slice(0, depth === 1 ? 8 : 10)) {
      let worst = Infinity;
      for (const reply of ranked(f, n).slice(0, depth === 1 ? 5 : 8)) {
        let score = rate(f, reply.n, r.turn);
        if (depth >= 2 && !reply.n.winner) {
          const back = ranked(f, reply.n)[0];
          if (back) score = rate(f, back.n, r.turn) * 0.85 + score * 0.15;
        }
        worst = Math.min(worst, score);
        if (worst + value * 0.03 < best) break;
      }
      const v = worst + value * 0.03;
      if (v > best) {
        best = v;
        pick = i;
      }
    }
    return pick;
  }
  function rival(f, r, level) {
    if (level === 0 && r.ply % 4 === 1) {
      const a = ranked(f, r);
      return a[0]?.n.winner ? a[0].i : (a[Math.min(a.length - 1, 3)]?.i ?? null);
    }
    return choose(f, r, level);
  }
  const level = (k) => (k < 4 ? 0 : k < 8 ? 1 : 2);
  function turn(f, r, i, local) {
    const next = play(f, r, i);
    if (!next) return null;
    if (local || next.winner) return { r: next, placed: [i] };
    const j = rival(f, next, level(f.k));
    return { r: play(f, next, j), placed: [i, j] };
  }
  function distance(n) {
    return n >= 99 ? 'Cut off' : n;
  }
  function ferries(u) {
    const { canvas, button, guide, say, score, s, hotkeys, metrics } = u;
    const { c, ctx, line, text, dot, rect, point } = canvas(
      'Ferry Flags. Blue connects left and right. Coral connects top and bottom. Select a hex and confirm.',
      660,
      620,
    );
    const ink = '#17263b',
      deep = '#0e2339',
      paper = '#fff5d5',
      gold = '#ffe178',
      colors = ['#295773', '#69d9fc', '#ff9582'];
    const pilots = ['Deckhand', 'Captain', 'Admiral'];
    let f,
      k,
      log,
      r,
      cursor,
      spacing,
      history = null,
      overlay = 0;
    const pos = (i) => [
      330 + ((i % f.n) - (f.n - 1) / 2 + ((Math.floor(i / f.n) % 2) * 0.5 - 0.25)) * spacing,
      296 + (Math.floor(i / f.n) - (f.n - 1) / 2) * spacing * 0.866,
    ];
    const coord = (i) => String.fromCharCode(65 + (i % f.n)) + (Math.floor(i / f.n) + 1);
    const ferry = (i) => f.ferries.findIndex((pair) => pair.includes(i));
    const winner = () => !!r.winner;
    function hex(x, y, radius, fill) {
      ctx.fillStyle = fill;
      ctx.beginPath();
      for (let i = 0; i < 6; i++) {
        const a = (Math.PI / 3) * i;
        ctx[i ? 'lineTo' : 'moveTo'](x + radius * Math.sin(a), y - radius * Math.cos(a));
      }
      ctx.closePath();
      ctx.fill();
    }
    function draw() {
      rect(0, 0, 660, 620, deep);
      for (let i = 0; i < 72; i++) {
        const x = (i * 103) % 660,
          y = ((i * 43) % 520) + 50;
        line(x, y, x + 9, y - 2, '#16334e', 3);
      }
      rect(0, 0, 660, 45, ink);
      text(f.name.toUpperCase(), 14, 23, 23, paper, 'left');
      text(
        history !== null
          ? 'MOVE ' + history + '/' + log.length
          : s.local
            ? 'TWO PLAYERS'
            : pilots[level(f.k)].toUpperCase(),
        645,
        23,
        22,
        gold,
        'right',
      );
      const chosen = history === null && !winner() && r.board[cursor] === 0;
      const side = r.winner || overlay;
      const route = side ? path(f, r.board, side).route : [];
      const prev = (history === null ? log.length : history) - 1;
      const a = spacing * 0.55;
      for (const i of f.tiles) {
        const [x, y] = pos(i),
          q = r.board[i],
          pier = ferry(i),
          pick = cursor === i && !winner() && history === null;
        if (i % f.n === 0 || i % f.n === f.n - 1) {
          const d = i % f.n === 0 ? -1 : 1;
          line(
            x + d * (spacing / 2 + 7),
            y - a * 0.48,
            x + d * (spacing / 2 + 7),
            y + a * 0.48,
            colors[1],
            7,
          );
        }
        if (i < f.n || i >= f.n * (f.n - 1)) {
          const dy = i < f.n ? -1 : 1;
          line(x - spacing * 0.28, y + dy * (a + 4), x + spacing * 0.28, y + dy * (a + 4), colors[2], 6);
        }
        hex(x, y, a, pick ? gold : route.includes(i) ? paper : ink);
        hex(x, y, a - (pick || route.includes(i) ? 6 : 2), colors[q]);
        if (q) {
          const dx = q === 1 ? 1 : 0,
            dy = q === 2 ? 1 : 0;
          line(x - dx * 13, y - dy * 13, x + dx * 13, y + dy * 13, ink, 6);
          for (let d of [-1, 1]) dot(x + dx * 13 * d, y + dy * 13 * d, 5, ink);
          if (i === log[prev]) dot(x, y, 4, paper);
        } else {
          text(
            coord(i),
            x,
            y + (pier < 0 ? 1 : 11),
            Math.min(24, spacing * 0.24),
            pick ? gold : '#bbd5e9',
          );
        }
        if (pier >= 0) {
          const cy = y - (q ? 25 : 17);
          dot(x, cy, 13, ink);
          text('ABCD'[pier], x, cy + 1, 19, gold);
        }
        if (!q && route.includes(i)) dot(x - 21, y, 4, paper);
      }
      if (winner()) {
        for (let j = 1; j < route.length; j++) line(...pos(route[j - 1]), ...pos(route[j]), paper, 5);
      }
      rect(0, 548, 660, 72, ink);
      if (history !== null)
        text('REVIEW   ·   ' + (history ? coord(log[history - 1]) : 'Start'), 330, 583, 24, paper);
      else if (winner())
        text(
          (r.winner === 1 ? 'BLUE' : 'CORAL') + ' CONNECTS   ·   ' + route.length + ' flags',
          330,
          583,
          24,
          colors[r.winner],
        );
      else {
        const estimate = chosen ? play(f, r, cursor) : null;
        const need = (side) => {
          const n = path(f, (estimate || r).board, side).need;
          return n === 99 ? '×' : n;
        };
        text(coord(cursor) + (chosen ? '  →' : ' taken'), 14, 582, 22, gold, 'left');
        text('↔ ' + need(1), 200, 582, 22, colors[1]);
        text('↕ ' + need(2), 353, 582, 22, colors[2]);
        rect(453, 558, 195, 51, chosen ? colors[r.turn] : '#5b6683');
        text('CLAIM', 550, 584, 23, ink);
      }
    }
    function refresh(msg = '', act = 0) {
      if (!s.local && history === null && r.winner === 1) s.wins[s.page] = 1;
      const wins = s.wins.reduce((a, b) => a + b);
      metrics(
        ['Chart', s.page + 1 + '/10'],
        ['Blue ↔', distance(path(f, r.board, 1).need)],
        ['Coral ↕', distance(path(f, r.board, 2).need)],
        ['Wins', wins + '/10'],
      );
      claim.disabled = history !== null || winner() || !!r.board[cursor];
      coach.disabled = history !== null || winner();
      trace.disabled = winner();
      trace.textContent = overlay === 0 ? 'Blue path' : overlay === 1 ? 'Coral path' : 'Hide path';
      back.disabled = !log.length || history !== null;
      review.disabled = !log.length;
      review.textContent = history === null ? 'Review' : 'Return';
      before.disabled = history === null || history === 0;
      after.disabled = history === null || history === log.length;
      mode.textContent = s.local ? 'Solo' : 'Two players';
      const title = r.turn === 1 ? 'Blue connects left to right.' : 'Coral connects top to bottom.';
      const pair = f.ferries[ferry(cursor)];
      say(
        msg ||
          (history !== null
            ? 'Browse one flag at a time. Return to resume.'
            : winner()
              ? (r.winner === 1 ? 'Blue' : 'Coral') +
                ' connected both shores! Review the route or play again.'
              : title +
                (pair
                  ? ' Ferry ' + coord(pair[0]) + ' to ' + coord(pair[1]) + '. Claim both to link them.'
                  : ' Select a hex and press Claim.')),
      );
      score(wins, act);
      draw();
    }
    function load() {
      f = charts[s.page];
      k = s.page + (s.local ? 10 : 0);
      log = s.logs[k];
      r = replay(f, log);
      log.length = r.ply;
      if (!s.local && r.turn === 2 && !winner()) {
        log.pop();
        r = replay(f, log);
      }
      history = null;
      overlay = 0;
      spacing = Math.min(112, Math.floor(517 / f.n));
      cursor = f.tiles.find((i) => !r.board[i]) ?? 0;
      refresh();
    }
    function select(i) {
      if (history !== null || winner() || !f.tiles.includes(i)) return;
      cursor = i;
      refresh();
    }
    function commit() {
      if (history !== null || winner()) return;
      const next = turn(f, r, cursor, s.local);
      if (!next) return;
      log.push(...next.placed);
      r = next.r;
      overlay = 0;
      cursor = f.tiles.find((i) => i > cursor && !r.board[i]) ?? f.tiles.find((i) => !r.board[i]) ?? 0;
      refresh(!winner() && !s.local ? 'Coral took ' + coord(log.at(-1)) + '. Blue to play.' : '', 1);
    }
    function undo() {
      if (history !== null || !log.length) return;
      let n = s.local || log.length % 2 ? 1 : 2;
      cursor = log[log.length - n];
      log.length -= n;
      r = replay(f, log);
      overlay = 0;
      refresh();
    }
    function suggest() {
      if (history !== null || winner()) return;
      cursor = choose(f, r, 2);
      const a = play(f, r, cursor),
        b = play(f, { ...r, turn: 3 - r.turn }, cursor);
      refresh(
        'Try ' +
          coord(cursor) +
          '. ' +
          (a.winner
            ? 'This connects your shores.'
            : b.winner
              ? 'Block an immediate crossing.'
              : 'This holds up well against the replies I checked.'),
      );
    }
    function browse(i) {
      history = i;
      r = replay(f, i === null ? log : log.slice(0, i));
      overlay = 0;
      refresh();
    }
    function walk(dx, dy) {
      if (history !== null) {
        browse(Math.min(log.length, Math.max(0, history + dx + dy)));
        return;
      }
      select(((Math.floor(cursor / f.n) + dy + f.n) % f.n) * f.n + (((cursor % f.n) + dx + f.n) % f.n));
    }
    function visit(d) {
      s.page = (s.page + d + charts.length) % charts.length;
      load();
    }
    const claim = button('Claim', commit),
      coach = button('Advice', suggest),
      trace = button('Blue path', () => {
        overlay = (overlay + 1) % 3;
        refresh(overlay ? 'The white outlines show a shortest possible crossing.' : '');
      });
    const back = button('Undo', undo),
      review = button('Review', () => browse(history === null ? 0 : null)),
      before = button('◀ Move', () => browse(history - 1)),
      after = button('Move ▶', () => browse(history + 1));
    const mode = button('Two players', () => {
      s.local = !s.local;
      load();
    });
    button('Rematch', () => {
      s.logs[k] = [];
      load();
    });
    button('Previous', () => visit(-1));
    button('Next chart', () => visit(1));
    c.onpointerdown = (e) => {
      const [x, y] = point(e);
      if (y >= 548 && x >= 453) {
        claim.click();
        return;
      }
      const closest = f.tiles
        .map((i) => {
          const [a, b] = pos(i);
          return [i, Math.hypot(x - a, y - b)];
        })
        .sort((a, b) => a[1] - b[1])[0];
      if (closest[1] < spacing * 0.55) select(closest[0]);
    };
    hotkeys({
      ArrowLeft: () => walk(-1, 0),
      ArrowRight: () => walk(1, 0),
      ArrowDown: () => walk(0, 1),
      ArrowUp: () => walk(0, -1),
      ' ': commit,
      c: commit,
      h: suggest,
      t: () => trace.click(),
      u: undo,
      v: () => review.click(),
      m: () => mode.click(),
      n: () => visit(1),
      p: () => visit(-1),
    });
    guide(
      'Blue joins the left and right bars. Coral joins top and bottom. Neighboring flags connect. Claim both ends of a matching letter ferry for a shortcut. Tap or move with arrows, then press C or Claim. The counters above show claims still needed. Below the map is a preview after placement. T cycles possible paths. H suggests a move. U undoes a turn. V reviews each move. Solo victories count once per chart. Local two-player matches save separately.',
    );
    load();
  }
  if (typeof module !== 'undefined')
    module.exports = { ferries, charts, start, path, play, replay, choose, ranked, rival, turn, level };
  else root.Cabinets.games.ferries = ferries;
})(globalThis);
