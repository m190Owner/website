(function (root) {
  'use strict';
  // The grain of the timber determines which direction each saw can cut.
  // A brass nail may be taken alone once by each carpenter.
  const start = () => ({ mask: 0, turn: 0, saws: 3, score: [0, 0], count: 0 });
  function mill([name, map, nails, depth, par]) {
    const w = map[0].length,
      values = Array.from(map.join(''), Number);
    return { name, w, values, nails, depth, par };
  }
  function cuts(f, r, side = r.turn) {
    const choices = [];
    for (let i = 0; i < f.values.length; i++) {
      if (!f.values[i] || r.mask & (1 << i)) continue;
      const j = i + (side ? f.w : 1);
      if ((side || j % f.w !== 0) && f.values[j] && !(r.mask & (1 << j))) choices.push(i);
      if (r.saws & (1 << side) && f.nails.includes(i)) choices.push(i + 25);
    }
    return choices;
  }
  function tiles(f, side, m) {
    return m >= 25 ? [m - 25] : [m, m + (side ? f.w : 1)];
  }
  function cut(f, r, m) {
    if (movesEnded(f, r) || !cuts(f, r).includes(m)) return null;
    return apply(f, r, m);
  }
  function apply(f, r, m) {
    const b = { ...r, turn: 1 - r.turn, score: r.score.slice(), count: r.count + 1 };
    for (const i of tiles(f, r.turn, m)) {
      b.mask |= 1 << i;
      b.score[r.turn] += f.values[i];
    }
    if (m >= 25) b.saws &= ~(1 << r.turn);
    if (!cuts(f, b).length) b.turn = r.turn;
    return b;
  }
  const movesEnded = (f, r) => !cuts(f, r).length;
  function replay(f, log) {
    let a = start();
    for (const m of log) {
      const b = cut(f, a, m);
      if (!b) break;
      a = b;
    }
    return a;
  }
  // Cache future margins, excluding points already won. With no legal cut
  // the other carpenter may score multiple times in a row.
  function coach(f, depth = 25) {
    const memo = new Map();
    function search(r, d) {
      if (!d) return { v: 0, m: null };
      const key = (r.mask * 8 + r.saws * 2 + r.turn) * 26 + d;
      if (memo.has(key)) return memo.get(key);
      let out = null;
      for (const m of cuts(f, r)) {
        const a = apply(f, r, m),
          p = a.score[r.turn] - r.score[r.turn];
        const v = (r.turn ? -p : p) + search(a, d - 1).v;
        if (!out || (r.turn ? v < out.v : v > out.v)) out = { m, v };
      }
      if (!out) out = { m: null, v: 0 };
      memo.set(key, out);
      return out;
    }
    return (r) => search(r, depth);
  }
  const mills = [
    ['Pine', ['1522', '3311', '1212'], [], 1, 12],
    ['Oak', ['2431', '3512', '1243', '2221'], [], 1, 6],
    ['Maple', ['5232', '4023', '3151', '4432'], [], 2, 4],
    ['Cedar', ['1253', '3362', '4125', '4421'], [6, 13], 2, 13],
    ['Aspen', ['3552', '5012', '3243', '2445'], [0, 9, 14], 3, 9],
    ['Elm', ['23122', '33265', '16044', '52235'], [4, 11, 19], 3, 17],
    ['Hickory', ['32115', '40324', '55203', '62153'], [5, 7, 11, 17], 4, 16],
    ['Poplar', ['24141', '65153', '33225', '41416'], [7, 10, 15], 4, 23],
    ['Willow', ['20123', '53212', '10351', '52204', '22231'], [0, 6, 16], 5, 10],
    ['Walnut', ['02312', '66202', '40351', '52104', '32321'], [3, 14, 17], 7, 1],
    ['Rosewood', ['52512', '04324', '35203', '52053', '21124'], [3, 7, 10, 24], 10, 9],
    ['Ironwood', ['45426', '34203', '42056', '63105', '66555'], [7, 13, 21], 25, 7],
  ].map(mill);
  function stars(f, a) {
    if (!movesEnded(f, a)) return 0;
    const margin = a.score[0] - a.score[1];
    if (margin <= 0) return 0;
    return 1 + Number(margin >= Math.ceil(f.par * 0.6)) + Number(margin >= f.par);
  }
  function crossgrain(u) {
    const { s, button, hotkeys, say, metrics, guide, score, canvas, loop } = u;
    const { c, rect, dot, text, line, point } = canvas(
      'Two carpenters cutting a shared board',
      800,
      470,
    );
    const ink = '#271e2e',
      gold = '#ffd753',
      pink = '#ff8f8c',
      blue = '#8ce5f8',
      white = '#fff1ce',
      gray = '#58435a';
    const log = () => (s.duo ? s.local[s.page] : s.logs[s.page]),
      best = () => s.best[s.page];
    let f,
      a,
      choice,
      review = -1,
      hintText = '',
      bot,
      expert,
      pulse = 0;
    function center(i) {
      return [
        233 + ((i % f.w) - (f.w - 1) / 2) * 87,
        235 + (Math.floor(i / f.w) - (f.values.length / f.w - 1) / 2) * 87,
      ];
    }
    function paint() {
      rect(0, 0, 800, 470, ink);
      const path = review >= 0 ? best().slice(0, review) : log(),
        taken = new Map();
      let r = start();
      for (const [j, m] of path.entries()) {
        const cells = tiles(f, r.turn, m);
        for (const i of cells) taken.set(i, { side: r.turn, j, cells });
        r = apply(f, r, m);
      }
      rect(8, 9, 452, 451, '#674330');
      const done = movesEnded(f, a),
        active = review < 0 && !done ? tiles(f, a.turn, choice) : [];
      for (const [i, v] of f.values.entries()) {
        const [x, y] = center(i),
          t = taken.get(i),
          sel = active.includes(i),
          col = t ? (t.side ? pink : blue) : sel ? gold : white;
        if (!v) {
          dot(x, y, 27, ink);
          dot(x, y, 17, '#403039');
          continue;
        }
        rect(x - 41, y - 40, 82, 82, t ? ink : sel ? gold : '#ab6944');
        if (t) {
          rect(x - 35, y - 34, 70, 70, t.side ? '#653547' : '#305264');
          if (t.j === path.length - 1) rect(x - 34, y - 33, 68, 66, pulse > 0 ? white : col);
          text(v, x, y, 31, t.j === path.length - 1 ? ink : col);
          if (t.cells.length === 2 && t.cells[0] === i) {
            const [x2, y2] = center(t.cells[1]);
            line(
              x + Math.sign(x2 - x) * 25,
              y + Math.sign(y2 - y) * 25,
              x2 - Math.sign(x2 - x) * 25,
              y2 - Math.sign(y2 - y) * 25,
              col,
              5,
            );
          }
        } else {
          rect(x - 35, y - 34, 70, 70, sel ? '#f8be63' : '#dc9656');
          for (let j = 0; j < 5; j++)
            line(x - 33, y - 29 + j * 15, x + 33, y - 24 + j * 13, '#b4754b77', 3);
          text(v, x, y, 37, ink);
          if (f.nails.includes(i)) {
            dot(x + 23, y - 22, 11, ink);
            dot(x + 23, y - 22, 7, gold);
            line(x + 19, y - 22, x + 27, y - 22, ink, 3);
          }
        }
      }
      if (active.length === 2) {
        const [x, y] = center(active[0]),
          [x2, y2] = center(active[1]);
        dot((x + x2) / 2, (y + y2) / 2, 14, ink);
        text(a.turn ? '↓' : '→', (x + x2) / 2, (y + y2) / 2, 20, gold);
      }
      rect(471, 10, 319, 450, '#3c2b40');
      text(f.name, 630, 44, 29, white);
      for (let side = 0; side < 2; side++) {
        const x = 494,
          y = 81 + 99 * side,
          col = side ? pink : blue;
        rect(x, y, 273, 82, side === a.turn && !done ? col : gray);
        rect(x + 4, y + 4, 265, 74, ink);
        text(side ? 'Rose ↓' : 'Sky →', x + 18, y + 27, 25, col, 'left');
        text(a.score[side], x + 251, y + 41, 34, col, 'right');
        text(
          !f.nails.length ? 'Pairs' : a.saws & (1 << side) ? 'Nail ready' : 'Nail used',
          x + 18,
          y + 58,
          20,
          white,
          'left',
        );
      }
      text(
        done ? 'Final margin' : review >= 0 ? 'Replay' : choice >= 25 ? 'Nail cut' : 'Pair cut',
        631,
        302,
        24,
        white,
      );
      const points = active.reduce((n, i) => n + f.values[i], 0),
        margin = a.score[0] - a.score[1];
      text(
        done
          ? margin === 0
            ? 'Draw'
            : (margin > 0 ? 'Sky ' : 'Rose ') + '+' + Math.abs(margin)
          : review >= 0
            ? 'Move ' + review
            : '+' + points,
        631,
        354,
        36,
        gold,
      );
      text(
        s.duo ? 'Two players' : done ? '★'.repeat(stars(f, a)) || 'Retry' : 'Gold +' + f.par,
        631,
        417,
        26,
        '#98efba',
      );
    }

    const label = (i) => String.fromCharCode(65 + (i % f.w)) + (1 + Math.floor(i / f.w));
    function show(actions = 0) {
      const list = cuts(f, a),
        end = !list.length,
        past = review >= 0,
        locked = end || past;
      const diff = a.score[0] - a.score[1];
      if (!s.duo && !past && end && diff > 0) {
        const prev = replay(f, best());
        if (diff > prev.score[0] - prev.score[1]) s.best[s.page] = log().slice();
      }
      const value = locked ? 0 : tiles(f, a.turn, choice).reduce((sum, i) => sum + f.values[i], 0);
      prev.disabled = next.disabled = go.disabled = locked;
      go.textContent = locked ? 'Cut' : 'Cut +' + value;
      nail.hidden = !f.nails.length;
      nail.disabled = locked || !list.some((m) => m >= 25);
      undo.disabled = retry.disabled = past || !log().length;
      hint.disabled = locked || s.duo;
      hint.hidden = s.duo;
      film.hidden = s.duo;
      film.textContent = past ? 'Return' : 'Best game';
      film.disabled = !best().length;
      step.hidden = back.hidden = !past;
      step.disabled = !past || review >= best().length;
      back.disabled = review <= 0;
      local.textContent = s.duo ? 'Solo' : 'Two players';
      metrics(
        ['Mill', s.page + 1 + '/12'],
        ['Sky', a.score[0]],
        ['Rose', a.score[1]],
        ['Cuts', a.count],
      );
      const msg = past
        ? 'Best game. Use ← and → to step.'
        : end
          ? (diff === 0 ? 'Draw.' : (diff > 0 ? 'Sky' : 'Rose') + ' won by ' + Math.abs(diff) + '.') +
            (!s.duo && diff > 0 ? ' ' + stars(f, a) + '/3 stars.' : '') +
            ' N for next mill.'
          : hintText ||
            (a.turn ? 'Rose cuts down' : 'Sky cuts across') +
              ' · ' +
              tiles(f, a.turn, choice).map(label).join(' + ') +
              '. Enter to cut.';
      say(msg);
      c.setAttribute(
        'aria-label',
        msg +
          ' Wood left · ' +
          (f.values
            .map((v, i) =>
              v && !(a.mask & (1 << i))
                ? label(i) + ' value ' + v + (f.nails.includes(i) ? ' nail' : '')
                : '',
            )
            .filter(Boolean)
            .join(', ') || 'none'),
      );
      paint();
      score(
        s.best.reduce((total, row, i) => total + stars(mills[i], replay(mills[i], row)), 0),
        actions,
      );
    }
    function select(m) {
      choice = m;
      hintText = '';
      show();
    }
    function cycle(d, onlyNails = false) {
      let list = cuts(f, a);
      if (onlyNails) list = list.filter((v) => v >= 25);
      if (list.length) select(list[(list.indexOf(choice) + list.length + d) % list.length]);
    }
    function reply() {
      while (!s.duo && !movesEnded(f, a) && a.turn === 1) {
        const p = bot(a).m;
        a = apply(f, a, p);
        log().push(p);
      }
    }
    function play() {
      if (review >= 0 || !cuts(f, a).includes(choice)) return;
      a = apply(f, a, choice);
      log().push(choice);
      reply();
      choice = cuts(f, a)[0];
      hintText = '';
      pulse = 0.22;
      show(1);
    }
    const prev = button('← Pick', () => cycle(-1)),
      next = button('Pick →', () => cycle(1));
    const go = button('Cut', play),
      nail = button('Nail', () => cycle(1, true));
    const undo = button('Undo', () => {
      do {
        log().pop();
        a = replay(f, log());
      } while (!s.duo && a.turn && log().length);
      select(cuts(f, a)[0]);
    });
    const retry = button('Retry', () => {
      log().length = 0;
      open(0);
    });
    const hint = button('Coach', () => {
      const plan = expert(a);
      choice = plan.m;
      const lead = plan.v + a.score[0] - a.score[1];
      hintText =
        'Try ' +
        tiles(f, a.turn, choice).map(label).join(' + ') +
        '. Against perfect replies ' +
        (lead > 0 ? 'Sky +' + lead : lead === 0 ? 'draw' : 'Rose +' + -lead) +
        '.';
      show();
    });
    const local = button('Two players', () => {
      s.duo = !s.duo;
      open(0);
    });
    const film = button('Best game', () => {
      if (s.duo) return;
      if (review < 0) seek(0);
      else open(0);
    });
    const back = button('Back', () => seek(review - 1)),
      step = button('Step', () => seek(review + 1));
    button('Previous', () => open(-1));
    button('Next mill', () => open(1));
    function seek(i) {
      review = i;
      a = replay(f, best().slice(0, i));
      pulse = 0.2;
      show();
    }
    function open(d) {
      s.page = (s.page + d + 12) % 12;
      f = mills[s.page];
      expert = coach(f);
      bot = f.depth === 25 ? expert : coach(f, f.depth);
      review = -1;
      a = replay(f, log());
      log().length = a.count;
      reply();
      select(cuts(f, a)[0]);
    }
    c.onpointerdown = (e) => {
      if (review >= 0 || movesEnded(f, a)) return;
      const [x, y] = point(e);
      for (let i = 0; i < f.values.length; i++) {
        const [px, py] = center(i);
        if (Math.max(Math.abs(px - x), Math.abs(py - y)) > 42) continue;
        const list = cuts(f, a).filter((m) => tiles(f, a.turn, m).includes(i));
        if (list.length) select(list[(list.indexOf(choice) + 1) % list.length]);
        return;
      }
    };
    hotkeys({
      ArrowLeft: () => (review >= 0 ? back.click() : prev.click()),
      ArrowRight: () => (review >= 0 ? step.click() : next.click()),
      Enter: () => go.click(),
      b: () => nail.click(),
      u: () => undo.click(),
      r: () => retry.click(),
      h: () => hint.click(),
      t: () => local.click(),
      v: () => film.click(),
      j: () => open(-1),
      n: () => open(1),
    });
    loop((dt) => {
      if (pulse > 0) {
        pulse -= dt;
        paint();
      }
    });
    guide(
      'Sky takes two touching squares across. Rose takes two down. Score the numbers and leave your rival no good pairs. From mill 4 each player may take one nail square alone once. Tap a tile repeatedly or use ← → to cycle cuts, B for nails and Enter to cut. A player with no cut passes. Win for a star, reach 60% of the gold margin for two or meet it for three. H coaches, U undoes a turn, V replays, N/J change mills. T opens a separate two-player game.',
    );
    s.best.forEach((row, i) => {
      const b = replay(mills[i], row);
      if (b.count !== row.length || !stars(mills[i], b)) s.best[i] = [];
    });
    open(0);
  }
  if (typeof module !== 'undefined')
    module.exports = { crossgrain, mills, start, cut, cuts, replay, movesEnded, stars, coach, tiles };
  else root.Cabinets.games.crossgrain = crossgrain;
})(globalThis);
