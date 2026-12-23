(function (root) {
  'use strict';
  function ruin(seed, w, depth) {
    let a = seed;
    const pick = (k) => {
      a = (a * 16807) % 2147483647;
      return a % k;
    };
    const tiles = Array.from({ length: w * w }, (_, i) => ({ value: 1 + pick(8), pace: 1 + pick(3) }));
    return { w, tiles, depth };
  }
  function start(f) {
    const pos = Math.floor(f.tiles.length / 2);
    return { pos, pace: 1, turn: 0, taken: 1 << pos, loot: [0, 0], boots: 3, history: [], done: false };
  }
  function options(f, r) {
    if (r.done) return [];
    const out = [],
      x = r.pos % f.w,
      y = Math.floor(r.pos / f.w);
    for (const [a, b] of [
      [1, 0],
      [0, 1],
      [-1, 0],
      [0, -1],
      [1, 1],
      [-1, 1],
      [-1, -1],
      [1, -1],
    ]) {
      const leap = !!(a * b);
      if (leap && !(r.boots & (1 << r.turn))) break;
      for (let i = 1; i <= r.pace; i++) {
        let X = x + a * i,
          Y = y + b * i,
          j = X + Y * f.w;
        if (Math.min(X, Y) < 0 || Math.max(X, Y) >= f.w) break;
        if (!(r.taken & (1 << j))) out.push({ j, leap, ...f.tiles[j] });
      }
    }
    return out;
  }
  function step(f, r, m) {
    const loot = r.loot.slice();
    loot[r.turn] += m.value;
    const a = {
      pos: m.j,
      turn: r.turn ^ 1,
      pace: m.pace,
      taken: r.taken | (1 << m.j),
      loot,
      boots: m.leap ? r.boots & ~(1 << r.turn) : r.boots,
      history: r.history.concat(m.j),
      done: false,
    };
    if (!options(f, a).length) {
      a.done = true;
      loot[r.turn] += 3;
    }
    return a;
  }
  function replay(f, path) {
    let r = start(f);
    for (const j of path) {
      const m = options(f, r).find((m) => m.j === j);
      if (!m) break;
      r = step(f, r, m);
    }
    return r;
  }
  function evaluate(f, r, d, alpha = -Infinity, beta = Infinity) {
    const diff = r.loot[r.turn] - r.loot[1 - r.turn];
    if (r.done) return { value: diff };
    if (!d)
      return {
        value:
          diff + 0.5 * (Number(!!(r.boots & (1 << r.turn))) - Number(!!(r.boots & (1 << (1 - r.turn))))),
      };
    let best = { value: -Infinity };
    for (const m of options(f, r).sort((a, b) => b.value - a.value)) {
      const v = -evaluate(f, step(f, r, m), d - 1, -beta, -alpha).value;
      if (v > best.value) best = { value: v, j: m.j };
      alpha = Math.max(alpha, v);
      if (alpha >= beta) break;
    }
    return best;
  }
  function medals(r) {
    return r.done && r.loot[0] > r.loot[1]
      ? 1 + Number(r.loot[0] - r.loot[1] >= 4) + Number(r.loot[0] - r.loot[1] >= 8)
      : 0;
  }
  const ruins = [
    [18, 4, 1],
    [177, 4, 1],
    [331, 4, 1],
    [489, 5, 2],
    [648, 5, 2],
    [806, 5, 2],
    [959, 5, 3],
    [1116, 5, 3],
    [1273, 5, 3],
    [1430, 5, 4],
    [1588, 5, 4],
    [1746, 5, 4],
  ].map((data, i) => ({
    ...ruin(...data),
    title: [
      'Outer stair',
      'Sand garden',
      'The eye',
      'Mirror hall',
      'The urns',
      'Floodway',
      'Oracle',
      'Sun court',
      'Red gate',
      'Catacombs',
      'Fallen sky',
      'The vault',
    ][i],
  }));
  function jackal(u) {
    const { s, canvas, button, guide, metrics, score, hotkeys, say } = u;
    const { c, point, rect, text, line, dot } = canvas('Jackal Steps', 740, 520);
    const gold = '#ffdb84',
      mint = '#82ffe5',
      pink = '#ff96ac',
      ink = '#17192f',
      colors = [mint, pink];
    let f,
      r,
      cursor,
      size,
      review = -1;
    const log = () => (s.duo ? s.local : s.logs)[s.page],
      record = () => s.best[s.page];
    const loc = (i) => 'ABCDE'[i % f.w] + (1 + Math.floor(i / f.w));
    const place = (i) => [40 + ((i % f.w) + 0.5) * size, 44 + (Math.floor(i / f.w) + 0.5) * size];
    function draw() {
      rect(0, 0, 740, 520, ink);
      text(s.page + 1 + '/12  ' + f.title, 16, 22, 24, gold, 'left');
      const moves = options(f, r),
        m = moves.find((v) => v.j === cursor);
      const future = m ? options(f, step(f, r, m)) : [];
      for (let i = 0; i < f.w; i++) {
        text('ABCDE'[i], place(i)[0], 501, 20);
        text(i + 1, 20, place(i * f.w)[1], 20);
      }
      f.tiles.forEach(({ value, pace }, i) => {
        const [x, y] = place(i),
          h = size / 2 - 3;
        const target = moves.find((v) => v.j === i),
          used = r.taken & (1 << i),
          marked = cursor === i;
        const col = target ? (target.leap ? gold : colors[r.turn]) : '#566078';
        rect(x - h, y - h, 2 * h, 2 * h, marked ? '#ffffff' : used ? '#262940' : col);
        const inset = marked ? 7 : 3;
        rect(
          x - h + inset,
          y - h + inset,
          2 * h - 2 * inset,
          2 * h - 2 * inset,
          used ? '#262940' : target ? '#394668' : '#252844',
        );
        if (used) {
          if (i === r.pos) {
            dot(x, y, 29, gold);
            dot(x, y, 25, ink);
            for (const d of [-1, 1]) {
              line(x + d * 16, y + 1, x + d * 13, y - 17, gold, 6);
              line(x + d * 13, y - 17, x + d * 5, y - 4, gold, 6);
              line(x + d * 16, y, x, y + 16, gold, 8);
              dot(x + 7 * d, y + 2, 3, mint);
            }
          } else {
            let n = r.history.indexOf(i);
            text(n < 0 ? '·' : n + 1, x, y, 20, n < 0 ? gold : colors[n % 2]);
          }
        } else {
          text(value, x, y - 8, 36, target ? '#fff' : '#bfcae5');
          for (let n = 0; n < pace; n++) dot(x + (n - (pace - 1) / 2) * 15, y + 17, 5, gold);
          if (future.some((v) => v.j === i)) dot(x + h - 13, y - h + 13, 7, colors[1 - r.turn]);
          if (target?.leap) text('↗', x - h + 16, y - h + 16, 22, gold);
        }
      });
      text(s.duo ? 'TWO PLAYERS' : 'RIVAL  ' + f.depth + '/4', 608, 28, 22, gold);
      for (let v = 0; v < 2; v++) {
        const y = 56 + 93 * v;
        rect(494, y, 230, 85, r.turn === v && !r.done ? '#384764' : '#262943');
        text(v ? (s.duo ? 'Rose' : 'Jackal') : 'Mint', 510, y + 27, 25, colors[v], 'left');
        text(r.loot[v], 709, y + 27, 30, '#fff', 'right');
        text(r.boots & (1 << v) ? '↗ READY' : '↗ SPENT', 510, y + 61, 21, colors[v], 'left');
      }
      text(r.done ? 'SEALED' : 'RANGE  ' + r.pace, 610, 271, 27, gold);
      if (r.done) {
        const diff = r.loot[0] - r.loot[1];
        text(
          diff === 0 ? 'Draw' : diff > 0 ? 'Mint wins' : s.duo ? 'Rose wins' : 'Jackal wins',
          610,
          336,
          25,
        );
        text(s.duo ? 'Rematch?' : medals(r) + '/3 stars', 610, 397, 26, gold);
      } else if (m) {
        text(loc(cursor) + '   +' + m.value, 608, 321, 28);
        text(m.leap ? 'Spend leap' : 'Straight', 608, 357, 21, m.leap ? gold : mint);
        text('Give range ' + m.pace, 608, 401, 22);
        text(future.length ? future.length + ' replies' : 'Trap +3', 608, 441, 24, colors[1 - r.turn]);
      }
      text(review < 0 ? 'Move ' + r.history.length : 'Replay ' + review, 608, 495, 21, gold);
    }
    function update(a = 0) {
      const view = review >= 0,
        lock = view || r.done;
      const opts = options(f, r),
        m = opts.find((v) => v.j === cursor);
      const stars = medals(replay(f, record()));
      metrics(
        ['Board', s.page + 1 + '/12'],
        ['Mint', r.loot[0]],
        [s.duo ? 'Rose' : 'Jackal', r.loot[1]],
        ['Best', stars + '/3'],
      );
      go.disabled = lock || !m;
      prev.disabled = next.disabled = lock;
      undo.disabled = view || !log().length;
      reset.disabled = view;
      hint.disabled = lock || s.duo;
      duo.textContent = s.duo ? 'Solo' : 'Two players';
      film.textContent = view ? 'Return' : 'Best game';
      film.disabled = !record().length || s.duo;
      forward.disabled = !view || review >= record().length;
      forward.hidden = !view;
      const msg = view
        ? 'Best game · ' + review + ' of ' + record().length + '. Step to see each move.'
        : r.done
          ? 'Last move earns 3 extra. ' +
            (r.loot[0] === r.loot[1]
              ? 'Draw.'
              : r.loot[0] > r.loot[1]
                ? 'Mint wins!'
                : s.duo
                  ? 'Rose wins!'
                  : 'Jackal wins!')
          : (r.turn ? 'Rose' : 'Mint') +
            ' to move. ' +
            (m
              ? loc(cursor) +
                ' earns ' +
                m.value +
                ', gives range ' +
                m.pace +
                (m.leap ? ' and uses your leap.' : '.')
              : 'Select a lit tile.') +
            (s.duo || !log().length ? '' : ' Jackal took ' + loc(r.pos) + '.');
      say(msg);
      c.setAttribute(
        'aria-label',
        msg +
          ' Legal tiles ' +
          opts
            .map(
              (v) => loc(v.j) + ' worth ' + v.value + ' giving ' + v.pace + (v.leap ? ' diagonal' : ''),
            )
            .join(', '),
      );
      draw();
      score(
        s.best.reduce((n, row, i) => n + medals(replay(ruins[i], row)), 0),
        a,
      );
    }
    function refresh(a = 0) {
      if (!s.duo && !r.done && r.turn) {
        const j = evaluate(f, r, f.depth).j;
        r = step(
          f,
          r,
          options(f, r).find((v) => v.j === j),
        );
      }
      if (review < 0) {
        log().splice(0, log().length, ...r.history);
        const old = replay(f, record());
        if (!s.duo && medals(r) && r.loot[0] - r.loot[1] > old.loot[0] - old.loot[1])
          s.best[s.page] = r.history.slice();
      }
      cursor = options(f, r)[0]?.j ?? r.pos;
      update(a);
    }
    function open(d) {
      s.page = (s.page + 12 + d) % 12;
      f = ruins[s.page];
      size = 440 / f.w;
      review = -1;
      r = replay(f, log());
      refresh();
    }
    function pick(d) {
      const opts = options(f, r),
        i = opts.findIndex((m) => m.j === cursor);
      cursor = opts[(i + opts.length + d) % opts.length].j;
      update();
    }
    const prev = button('Tile −', () => pick(-1)),
      next = button('Tile +', () => pick(1));
    const go = button('Take', () => {
      r = step(
        f,
        r,
        options(f, r).find((v) => v.j === cursor),
      );
      refresh(1);
    });
    const undo = button('Undo', () => {
      log().length -= s.duo || r.turn ? 1 : 2;
      open(0);
    });
    const reset = button('Rematch', () => {
      log().length = 0;
      open(0);
    });
    const hint = button('Suggest', () => {
      cursor = evaluate(f, r, 5).j;
      update();
    });
    const duo = button('Two players', () => {
      s.duo = !s.duo;
      open(0);
    });
    function play(n) {
      review = n;
      r = replay(f, record().slice(0, n));
      cursor = record()[n] ?? r.pos;
      update();
    }
    const film = button('Best game', () => (review < 0 ? play(0) : open(0)));
    const forward = button('Step', () => play(review + 1));
    button('Previous', () => open(-1));
    button('Next ruin', () => open(1));
    hotkeys({
      ArrowLeft: () => prev.click(),
      ArrowRight: () => next.click(),
      Enter: () => (review < 0 ? go.click() : forward.click()),
      u: () => undo.click(),
      r: () => reset.click(),
      h: () => hint.click(),
      d: () => duo.click(),
      v: () => film.click(),
      j: () => open(-1),
      n: () => open(1),
    });
    c.onpointerdown = (e) => {
      if (review >= 0 || r.done) return;
      const [x, y] = point(e),
        a = Math.floor((x - 40) / size),
        b = Math.floor((y - 44) / size),
        j = a + b * f.w;
      if (Math.min(a, b) < 0 || Math.max(a, b) >= f.w || !options(f, r).some((v) => v.j === j)) return;
      cursor = j;
      update();
    };
    guide(
      'Move one shared jackal up to its range in a straight line. Cross spent tiles freely. Each side gets one diagonal leap in gold. Tap a lit tile or cycle with left/right, then Take or Enter. The number scores loot and gold dots give the next range. Corner dots preview replies. Leave no moves for +3. Win by 1, 4 or 8 for stars in solo. H suggests, U undoes, R retries, D switches games, V reviews with Enter and J/N change ruins.',
    );
    s.best.forEach((a, i) => {
      const b = replay(ruins[i], a);
      if (!medals(b) || a.length !== b.history.length) s.best[i] = [];
    });
    open(0);
  }
  if (typeof module !== 'undefined')
    module.exports = { jackal, ruins, start, options, step, replay, medals, evaluate };
  else root.Cabinets.games.jackal = jackal;
})(globalThis);
