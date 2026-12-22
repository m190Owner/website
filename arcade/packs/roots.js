(function (root) {
  'use strict';
  const W = 6,
    H = 6;
  // A pair of roots grow from each end of the bed. Tips only advance
  // toward the opposite end. Each new cell stays occupied for the rest of the match.
  const boards = [
    ['First rain', ['......', '..1...', '.3..2.', '.2..3.', '...1..', '......']],
    ['Slate', ['......', '..#2..', '.3..1.', '.1..3.', '..2#..', '......']],
    ['Hollow', ['......', '.1..1.', '3.##.2', '2.##.3', '.1..1.', '......']],
    ['Spring', ['......', '...+..', '1.#.3.', '.3.#.1', '..+...', '......']],
    ['Basin', ['......', '.+..#.', '3.21.1', '1.12.3', '.#..+.', '......']],
    ['Frost', ['......', '1.#.2.', '.+.3#.', '.#3.+.', '.2.#.1', '......']],
    ['Dry spell', ['......', '.+.1..', '.32#..', '..#23.', '..1.+.', '......']],
    ['Clay', ['......', '2..#+.', '.#13..', '..31#.', '.+#..2', '......']],
    ['Wild mint', ['......', '1.3.#.', '.+.21#', '#12.+.', '.#.3.1', '......']],
    ['Cloudburst', ['......', '.#.+.2', '2.13+.', '.+31.2', '2.+.#.', '......']],
  ].map(([name, map], i) => ({ name, cells: map.join(''), level: i < 3 ? 1 : i < 7 ? 2 : 3 }));
  const bit = (p) => 1n << BigInt(p);
  const start = () => ({
    tips: [31, 34, 1, 4],
    taken: bit(1) | bit(4) | bit(31) | bit(34),
    scores: [0, 0],
    turn: 0,
    bonus: false,
    ply: 0,
  });
  const value = (c) => (c === '+' ? 1 : /[123]/.test(c) ? Number(c) + 1 : 1);
  function options(f, r, turn = r.turn) {
    if (turn < 0) return [];
    const out = [];
    for (let i = turn * 2; i < turn * 2 + 2; i++) {
      const p = r.tips[i];
      for (let dx = -1; dx <= 1; dx++) {
        const q = p + (turn ? W : -W) + dx;
        if (
          (p % W) + dx < 0 ||
          (p % W) + dx >= W ||
          q < 0 ||
          q >= W * H ||
          f.cells[q] === '#' ||
          r.taken & bit(q)
        )
          continue;
        out.push({
          i,
          p,
          q,
          points: value(f.cells[q]) + ((turn ? q >= 30 : q < 6) ? 3 : 0),
          spring: f.cells[q] === '+',
          code: i * 3 + dx + 1,
        });
      }
    }
    return out;
  }
  function play(f, r, m) {
    const tips = r.tips.slice(),
      scores = r.scores.slice();
    tips[m.i] = m.q;
    scores[r.turn] += m.points;
    const bonus = m.spring && !r.bonus;
    const next = {
      tips,
      scores,
      taken: r.taken | bit(m.q),
      turn: bonus ? r.turn : 1 - r.turn,
      ply: r.ply + 1,
      bonus,
    };
    if (!options(f, next).length) {
      next.turn = 1 - next.turn;
      next.bonus = false;
      if (!options(f, next).length) next.turn = -1;
    }
    return next;
  }
  function replay(f, log) {
    let r = start(),
      history = [];
    for (const code of log) {
      if (r.turn < 0) break;
      const m = options(f, r).find((a) => a.code === code);
      if (!m) break;
      history.push(m);
      r = play(f, r, m);
    }
    return { r, history };
  }
  function evaluate(f, r) {
    const lead = r.scores[0] - r.scores[1];
    if (r.turn < 0) return lead * 100;
    function potential(side) {
      const moves = options(f, r, side);
      let count = 0;
      for (const i of [side * 2, side * 2 + 1]) {
        const best = moves.filter((m) => m.i === i);
        if (!best.length) continue;
        const distance = side ? 5 - Math.floor(r.tips[i] / 6) : Math.floor(r.tips[i] / 6);
        count +=
          Math.max(...best.map((m) => m.points + (m.spring ? 2 : 0))) +
          distance * 1.2 +
          (distance > 1 ? 2 : 0) +
          best.length * 0.15;
      }
      return count;
    }
    return lead * 10 + 7 * (potential(0) - potential(1)) + (r.turn ? -6 : 6);
  }
  function ranked(f, r, depth) {
    if (r.turn < 0) return [];
    function search(state, d, lo, hi) {
      if (!d || state.turn < 0) return evaluate(f, state);
      const high = state.turn === 0;
      let result = high ? -Infinity : Infinity;
      const moves = options(f, state).sort((a, b) => b.points - a.points);
      for (const m of moves) {
        const val = search(play(f, state, m), d - 1, lo, hi);
        if (high) {
          result = Math.max(result, val);
          lo = Math.max(lo, result);
        } else {
          result = Math.min(result, val);
          hi = Math.min(hi, result);
        }
        if (lo >= hi) break;
      }
      return result;
    }
    return options(f, r)
      .map((m) => ({ ...m, score: search(play(f, r, m), depth - 1, -Infinity, Infinity) }))
      .sort((a, b) => (r.turn ? 1 : -1) * (a.score - b.score) || b.points - a.points || a.code - b.code);
  }
  function rival(f, r) {
    const a = ranked(f, r, [0, 1, 2, 4][f.level]);
    return a.length > 1 && f.level === 1 && r.ply % 4 === 3 ? a[1] : a[0];
  }

  function respond(f, log) {
    let { r, history } = replay(f, log);
    log.length = history.length;
    while (r.turn === 1) {
      const m = rival(f, r);
      log.push(m.code);
      history.push(m);
      r = play(f, r, m);
    }
    return { r, history };
  }
  const lines = [
    '3541102043',
    '4424001143',
    '4541022414',
    '2033350420',
    '4231205514',
    '1021043353',
    '4013511143',
    '1340115154',
    '3254542000',
    '2135451411',
  ];
  function hint(f, r, history, local) {
    const path = history
      .filter((a) => a.i < 2)
      .map((a) => a.code)
      .join('');
    const line = lines[boards.indexOf(f)];
    if (!local && line.startsWith(path)) {
      const m = options(f, r).find((a) => a.code === Number(line[path.length]));
      if (m) return { ...m, book: true };
    }
    return ranked(f, r, 5)[0];
  }
  function roots(u) {
    const { s, canvas, button, stage, el, metrics, say, guide, score, hotkeys } = u;
    const { c, point, bg, text, rect, dot, line } = canvas(
      'Six by six root garden. Tap a root tip and then a highlighted square.',
      600,
      560,
    );
    const green = '#92ffc6',
      plum = '#ffa7d2',
      cream = '#fff7df',
      gold = '#ffda85',
      ink = '#1b1c34',
      blue = '#83dfff';
    const color = [green, plum],
      names = ['Mint', 'Rose'],
      difficulty = ['', 'Seedling', 'Sapling', 'Old oak'];
    const X = (p) => 100 + 80 * (p % 6),
      Y = (p) => 79 + 80 * Math.floor(p / 6);
    const coord = (p) => 'ABCDEF'[p % 6] + (Math.floor(p / 6) + 1);
    const slot = () => s.page + (s.local ? 10 : 0),
      log = () => s.logs[slot()];
    let f,
      r,
      history,
      pick = -1,
      which = -1,
      review = -1,
      preview = true;
    const tray = el('div', stage);
    tray.style.cssText =
      'display:flex;max-width:650px;flex-wrap:wrap;gap:6px;justify-content:center;padding:7px;margin:auto';
    const info = el('div', stage);
    info.style.cssText =
      'font-size:14px;text-align:center;padding:5px 10px 10px;line-height:1.5;color:#feeac7';
    const number = (m) => (m.code % 6) + 1;
    function draw() {
      bg(ink);
      text(s.page + 1 + ' · ' + f.name, 10, 19, 23, cream, 'left');
      text(
        review >= 0
          ? 'Review ' + review + '/' + log().length
          : s.local
            ? 'Two players'
            : difficulty[f.level],
        588,
        19,
        22,
        gold,
        'right',
      );
      const opts = options(f, r);
      const m = opts.find((o) => o.code === pick);
      const seen = m && preview ? play(f, r, m) : null;
      const replies = new Set(
        seen && seen.turn >= 0 && seen.turn !== r.turn ? options(f, seen).map((o) => o.q) : [],
      );
      for (let j = 0; j < 6; j++) {
        text('ABCDEF'[j], X(j), 537, 22, cream);
        text(j + 1, 28, Y(6 * j), 22, cream);
      }
      for (let p = 0; p < 36; p++) {
        const x = X(p),
          y = Y(p),
          tile = f.cells[p];
        const open = opts.some((a) => a.q === p && (which === -1 || which === a.i)) && review < 0;
        rect(
          x - 39,
          y - 39,
          78,
          78,
          open ? color[r.turn] : (p + Math.floor(p / 6)) % 2 ? '#3b344b' : '#3f3a55',
        );
        if (open) rect(x - 35, y - 35, 70, 70, m?.q === p ? '#635c39' : '#254555');
        if (r.taken & bit(p)) continue;
        if (tile === '#') {
          dot(x, y + 6, 28, '#282643');
          dot(x + 5, y, 21, '#64647b');
          dot(x - 11, y + 3, 15, '#817f98');
          line(x - 11, y - 6, x - 1, y - 11, cream, 3);
        } else if (tile === '+') {
          dot(x, y, 27, '#326fa1');
          text('+', x, y, 38, blue);
        } else if (tile !== '.') {
          dot(x, y, 23, '#744836');
          dot(x, y, 19, gold);
          text(tile, x, y, 24, ink);
        } else dot(x, y, open ? 8 : 4, open ? color[r.turn] : '#807290');
        if (replies.has(p)) dot(x + 25, y - 25, 7, color[seen.turn]);
      }
      for (const a of history) {
        const col = color[a.i >> 1];
        line(X(a.p), Y(a.p), X(a.q), Y(a.q), ink, 20);
        line(X(a.p), Y(a.p), X(a.q), Y(a.q), col, 11);
        dot(X(a.p), Y(a.p), 11, col);
      }
      if (m) {
        for (let i = 1; i < 9; i++)
          dot(X(m.p) + ((X(m.q) - X(m.p)) * i) / 8, Y(m.p) + ((Y(m.q) - Y(m.p)) * i) / 8, 5, cream);
        dot(X(m.q), Y(m.q), 30, gold);
        text('+' + m.points, X(m.q), Y(m.q), 25, ink);
      }
      r.tips.forEach((p, j) => {
        const x = X(p),
          y = Y(p),
          side = j >> 1,
          col = color[side];
        if (j === which) dot(x, y, 36, gold);
        dot(x, y, 29, ink);
        dot(x, y, 24, col);
        text(j % 2 ? 'B' : 'A', x, y, 26, ink);
        const d = side ? -1 : 1;
        for (const k of [-1, 1]) line(x, y + 22 * d, x + k * 14, y + 32 * d, col, 7);
      });
    }
    function show(msg = '', actions = 0) {
      const done = r.turn < 0,
        watch = review >= 0;
      const opts = options(f, r);
      const m = opts.find((o) => o.code === pick);
      const wins = s.wins.reduce((a, b) => a + b, 0);
      metrics(
        ['Mint ↑', r.scores[0]],
        ['Rose ↓', r.scores[1]],
        ['Turn', done ? 'End' : names[r.turn] + (r.bonus ? ' +' : '')],
        ['Wins', wins + '/10'],
      );
      tray.replaceChildren();
      if (!done && !watch) {
        for (const a of opts) {
          const b = button(
            number(a) +
              ' · ' +
              (a.i % 2 ? 'B' : 'A') +
              ' → ' +
              coord(a.q) +
              ' +' +
              a.points +
              (a.spring && !r.bonus ? ' ↻' : ''),
            () => choose(a),
            tray,
          );
          b.style.cssText =
            'padding:9px 8px;font-size:14px;min-height:41px;' +
            (pick === a.code ? 'background:' + gold + ';color:' + ink : 'color:' + color[r.turn]);
        }
      }
      let status = history.length
        ? history
            .slice(-2)
            .map((a) => names[a.i >> 1] + ' ' + coord(a.q) + ' +' + a.points)
            .join('  ·  ')
        : 'Mint climbs ↑   ·   Rose grows ↓';
      if (m) {
        const next = play(f, r, m);
        status =
          coord(m.q) +
          ' · +' +
          m.points +
          ' points · ' +
          (next.turn < 0
            ? 'Last move'
            : next.turn === r.turn
              ? 'Move again'
              : options(f, next).length + ' replies');
      }
      info.textContent = status;
      confirm.disabled = !m || watch;
      tip.disabled = done || watch;
      undo.disabled = !log().length || watch;
      reset.disabled = !log().length || watch;
      inspect.disabled = !log().length;
      inspect.textContent = watch ? 'Back to match' : 'Review';
      forward.hidden = !watch;
      forward.disabled = !watch || review === log().length;
      back.hidden = !watch;
      back.disabled = !watch || review === 0;
      mode.textContent = s.local ? 'Solo' : 'Two players';
      scan.setAttribute('aria-pressed', preview);
      const outcome =
        r.scores[0] === r.scores[1] ? 'Draw.' : names[Number(r.scores[1] > r.scores[0])] + ' wins!';
      say(
        msg ||
          (watch
            ? 'Step through the match. Return to pick up where you left off.'
            : done
              ? outcome + ' Start a rematch or try the next garden.'
              : m
                ? 'Press Grow to commit.' +
                  (preview ? ' Small dots mark the rival’s possible replies.' : '')
                : r.bonus
                  ? 'Spring! Grow again. A second spring cannot extend this turn.'
                  : names[r.turn] + ' · Choose a lit square or a numbered move.'),
      );
      draw();
      score(wins, actions);
    }
    function load(actions = 0) {
      f = boards[s.page];
      const state = s.local ? replay(f, log()) : respond(f, log());
      r = state.r;
      history = state.history;
      log().length = history.length;
      review = which = pick = -1;
      if (!s.local && r.turn < 0 && r.scores[0] > r.scores[1]) s.wins[s.page] = 1;
      show('', actions);
    }
    function choose(m, msg = '') {
      if (!m || review >= 0) return;
      pick = m.code;
      which = m.i;
      show(msg);
    }
    function grow() {
      if (review >= 0 || !options(f, r).some((m) => m.code === pick)) return;
      log().push(pick);
      load(1);
    }
    function advice() {
      if (review >= 0 || r.turn < 0) return;
      const m = hint(f, r, history, s.local);
      choose(
        m,
        m.book
          ? 'Winning line · Try ' + coord(m.q) + ' with root ' + (m.i % 2 ? 'B' : 'A') + '.'
          : 'Five moves ahead · Try ' + coord(m.q) + ' with root ' + (m.i % 2 ? 'B' : 'A') + '.',
      );
    }
    function visit(d) {
      s.page = (s.page + d + 10) % 10;
      load();
    }
    function frame(n) {
      review = n;
      pick = which = -1;
      ({ r, history } = replay(f, log().slice(0, n)));
      show();
    }
    const confirm = button('Grow', grow);
    const scan = button('Replies', () => {
      preview = !preview;
      show();
    });
    const tip = button('Hint', advice);
    const undo = button('Undo', () => {
      if (!s.local) while (log().at(-1) >= 6) log().pop();
      log().pop();
      load();
    });
    const reset = button('Rematch', () => {
      log().length = 0;
      load();
    });
    const inspect = button('Review', () => (review < 0 ? frame(0) : load()));
    const back = button('Back', () => frame(review - 1)),
      forward = button('Step', () => frame(review + 1));
    const mode = button('Two players', () => {
      s.local = !s.local;
      load();
    });
    button('Previous', () => visit(-1));
    button('Next garden', () => visit(1));
    const keys = {
      g: grow,
      ' ': grow,
      h: advice,
      u: () => undo.click(),
      v: () => inspect.click(),
      m: () => mode.click(),
      r: () => reset.click(),
      p: () => visit(-1),
      n: () => visit(1),
      ArrowLeft: () => back.click(),
      ArrowRight: () => forward.click(),
      Escape: () => {
        pick = which = -1;
        show();
      },
    };
    for (let j = 1; j <= 6; j++) keys[j] = () => choose(options(f, r).find((a) => number(a) === j));
    hotkeys(keys);
    c.onpointerdown = (e) => {
      if (r.turn < 0 || review >= 0) return;
      const [x, y] = point(e),
        p = Array.from({ length: 36 }, (_, i) => i).find(
          (v) => Math.abs(x - X(v)) < 40 && Math.abs(y - Y(v)) < 40,
        );
      const i = r.tips.indexOf(p);
      if (i >= 0 && i >> 1 === r.turn) {
        which = which === i ? -1 : i;
        pick = -1;
        show(
          options(f, r).some((m) => m.i === i)
            ? 'Choose a highlighted destination.'
            : 'This tip cannot advance. Choose the other root.',
        );
        return;
      }
      const matches = options(f, r).filter((m) => m.q === p);
      if (matches.length === 1) choose(matches[0]);
      else if (matches.length) {
        const match = matches.find((m) => m.i === which);
        if (match) choose(match);
        else show('Both roots can reach this square. Pick A or B first.');
      }
    };
    guide(
      'Mint grows up, Rose grows down. Each root can grow one square straight or diagonally forward. Its trail blocks both players. Choose a move (1–6) then Grow (G). Earn 1 per square plus any gold number. Reach the far row for 3 extra. A blue spring gives a second move, once per turn. A blocked player passes. When neither can grow, higher score wins. H advises. U undoes. V reviews with left and right arrows. M switches to a separate local duel. Only solo wins count. N/P change gardens.',
    );
    load();
  }
  if (typeof module !== 'undefined')
    module.exports = { roots, boards, start, options, play, replay, rival, ranked, respond, hint };
  else root.Cabinets.games.roots = roots;
})(globalThis);
