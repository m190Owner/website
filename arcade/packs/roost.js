(function (root) {
  'use strict';
  // Positive towers belong to Sky. A move lifts the entire tower and
  // lands it on any other stack exactly its height away. Four or more
  // birds fly away together and score for the player on top.
  const rivals = [
    ['Pip', 1, 'ABAB/BABA/ABAB/BABA', []],
    ['Wren', 1, 'AABB/BAAB/ABBA/BBAA', [5, 10]],
    ['Kite', 2, 'ABBA/ABBA/BAAB/BAAB', [0, 3, 12, 15]],
    ['Finch', 2, 'AABA/BBBA/ABBB/ABAA', [1, 7, 8, 14]],
    ['Martin', 2, 'ABBBA/BAAAB/AB.BA/BAAAB/ABBBA', [6, 8, 16, 18]],
    ['Osprey', 3, 'ABABA/BABAB/AB.BA/BABAB/ABABA', [2, 10, 14, 22]],
    ['Heron', 3, 'AABBB/BBAAA/AB.AB/AAABB/BBBAA', [0, 4, 6, 18, 20, 24]],
    ['Harrier', 3, 'BABBA/AA.BB/AA.AB/BB.AA/ABBAB', [5, 9, 10, 14, 15, 19]],
    ['Condor', 4, 'ABBAA/BAABB/BA.AB/ABBAA/BAABB', [1, 3, 7, 10, 14, 17, 21, 23]],
    ['Merlin', 4, 'ABBAB/BAABA/AB.BA/BAABA/ABBAB', [0, 2, 4, 6, 8, 16, 18, 20, 22, 24]],
  ].map(([name, depth, rows, stars]) => ({
    name,
    depth,
    stars,
    n: rows.indexOf('/'),
    board: [...rows.replaceAll('/', '')].map((k) => (k === '.' ? 0 : k === 'A' ? 1 : -1)),
  }));
  const dirs = [
    [1, 0],
    [0, 1],
    [-1, 0],
    [0, -1],
    [1, 1],
    [1, -1],
    [-1, 1],
    [-1, -1],
  ];
  function moves(f, r, p = r.player) {
    const a = [];
    for (let i = 0; i < r.board.length; i++) {
      const d = p * r.board[i];
      if (d <= 0) continue;
      const diag = f.stars.includes(i);
      for (let k = 0; k < (diag ? 8 : 4); k++) {
        const x = (i % f.n) + dirs[k][0] * d,
          y = Math.floor(i / f.n) + dirs[k][1] * d,
          j = y * f.n + x;
        if (x >= 0 && x < f.n && y >= 0 && y < f.n && r.board[j]) a.push(25 * i + j);
      }
    }
    return a;
  }
  function start(f) {
    return { board: f.board.slice(), player: 1, score: [0, 0], pass: 0 };
  }
  function apply(f, r, move) {
    const i = Math.floor(move / 25),
      j = move % 25,
      board = r.board.slice(),
      score = r.score.slice(),
      p = r.player;
    const h = Math.abs(board[i]) + Math.abs(board[j]);
    board[i] = 0;
    if (h >= 4) {
      score[p === 1 ? 0 : 1] += h;
      board[j] = 0;
    } else board[j] = p * h;
    const a = { board, score, player: -p, pass: 0 };
    if (!moves(f, a).length) {
      a.pass = -p;
      a.player = moves(f, a, p).length ? p : 0;
    }
    return a;
  }
  function replay(f, log) {
    let r = start(f);
    const states = [r];
    for (const move of log) {
      if (!moves(f, r).includes(move)) break;
      r = apply(f, r, move);
      states.push(r);
    }
    return { r, states };
  }
  const margin = (r) => r.score[0] - r.score[1];
  function choose(f, r, depth = f.depth) {
    function rate(a) {
      if (!a.player) return 100 * margin(a);
      let v = 100 * margin(a);
      for (const p of [1, -1]) {
        const m = moves(f, a, p),
          threat = m.reduce(
            (t, n) => Math.max(t, Math.abs(a.board[Math.floor(n / 25)]) + Math.abs(a.board[n % 25])),
            0,
          );
        v += p * (1.5 * m.length + (threat >= 4 ? (a.player === p ? 63 : 17) * threat : 4 * threat));
      }
      return v;
    }
    function search(a, d, lo, hi) {
      if (!a.player || !d) return rate(a);
      const max = a.player === 1;
      let best = max ? -Infinity : Infinity;
      for (const m of moves(f, a)) {
        const v = search(apply(f, a, m), d - 1, lo, hi);
        if (max) {
          best = Math.max(v, best);
          lo = Math.max(lo, v);
        } else {
          best = Math.min(v, best);
          hi = Math.min(hi, v);
        }
        if (lo >= hi) break;
      }
      return best;
    }
    let best = -Infinity,
      pick = null;
    const count = r.board.filter(Boolean).length;
    const horizon = count < 8 && depth >= 3 ? count : depth;
    for (const m of moves(f, r)) {
      const child = apply(f, r, m);
      let v;
      if (depth === 1) {
        const h = Math.abs(r.board[Math.floor(m / 25)]) + Math.abs(r.board[m % 25]);
        v = h >= 4 ? 10 + h : h + (r.board[m % 25] * r.player < 0 ? 0.1 : 0);
      } else
        v =
          r.player *
          search(
            child,
            horizon - 1,
            r.player === 1 ? best : -Infinity,
            r.player === 1 ? Infinity : -best,
          );
      if (v > best) {
        best = v;
        pick = m;
      }
    }
    return pick;
  }
  function roost(u) {
    const { s, canvas, button, metrics, guide, hotkeys, score, say } = u;
    const { c, rect, dot, text, line, point } = canvas(
      'Jump a tower of birds from one perch to another',
      820,
      512,
    );
    const sky = '#8ceaff',
      sun = '#ffa179',
      mint = '#86f5c0',
      cream = '#fff1cd',
      gold = '#ffce69',
      ink = '#111b36',
      night = '#25365a';
    const slot = () => s.page + 10 * s.local,
      log = () => s.logs[slot()],
      best = () => s.best[s.page];
    let f,
      r,
      states,
      legal,
      pick = -1,
      focus = 0,
      tip = -1,
      review = -1,
      col = -1,
      info = '';
    const name = (p) => (p === 1 ? (s.local ? 'Sky' : 'You') : s.local ? 'Ember' : f.name);
    const label = (i) => 'ABCDE'[i % f.n] + (Math.floor(i / f.n) + 1);
    const side = () => 450 / f.n;
    const xy = (i) => [44 + side() * ((i % f.n) + 0.5), 44 + side() * (Math.floor(i / f.n) + 0.5)];
    function bird(x, y, p) {
      const a = Math.sign(p);
      rect(x - 24, y - 9, 48, 17, ink);
      dot(x, y - 5, 22, ink);
      dot(x, y - 5, 18, a === 1 ? sky : sun);
      line(x + 14 * a, y - 8, x + 28 * a, y - 5, gold, 7);
      dot(x + 8 * a, y - 12, 6, cream);
      dot(x + 9 * a, y - 12, 3, ink);
      line(x - 5 * a, y - 17, x - 16 * a, y - 24, a === 1 ? sky : sun, 5);
    }
    function draw() {
      rect(0, 0, 820, 512, ink);
      for (let j = 0; j < f.n; j++) {
        text('ABCDE'[j], xy(j)[0], 24, 22, j === col ? gold : cream);
        text(j + 1, 23, xy(j * f.n)[1], 22, cream);
      }
      for (const [i, p] of r.board.entries()) {
        const [x, y] = xy(i),
          a = side() / 2,
          star = f.stars.includes(i),
          from = legal.some((m) => Math.floor(m / 25) === i),
          to = pick >= 0 && legal.includes(25 * pick + i);
        const edge =
          pick === i || tip === i
            ? gold
            : to
              ? mint
              : focus === i
                ? cream
                : from
                  ? '#567faf'
                  : '#273253';
        rect(x - a + 2, y - a + 2, 2 * a - 4, 2 * a - 4, edge);
        rect(x - a + 6, y - a + 6, 2 * a - 12, 2 * a - 12, star ? '#56436b' : night);
        if (from && pick < 0) rect(x - 16, y + a - 12, 32, 5, r.player === 1 ? sky : sun);
        if (star) text('✦', x - a + 17, y - a + 18, 24, gold);
        if (p) {
          const h = Math.abs(p);
          for (let j = 0; j < h; j++) {
            const py = y + 18 - j * 12;
            rect(x - 28, py - 2, 56, 12, ink);
            rect(x - 25, py, 50, 8, p > 0 ? sky : sun);
          }
          bird(x, y + 7 - (h - 1) * 12, p);
          dot(x + 22, y + 18, 14, ink);
          text(h, x + 22, y + 19, 22, cream);
          if (to) {
            const sum = h + Math.abs(r.board[pick]);
            dot(x + a - 15, y - a + 17, 14, mint);
            text(sum >= 4 ? '+' + sum : sum, x + a - 15, y - a + 17, sum >= 4 ? 16 : 20, ink);
          }
        } else dot(x, y, 6, '#526388');
        if (focus === i) line(x - a + 12, y + a - 8, x + a - 12, y + a - 8, cream, 4);
      }
      rect(511, 44, 293, 450, night);
      text(s.local ? 'Local match' : 'vs ' + f.name, 658, 79, 29, cream);
      for (let i = 0; i < 2; i++) {
        const p = i ? -1 : 1,
          y = 108 + 76 * i,
          tint = i ? sun : sky;
        rect(526, y, 262, 66, r.player === p ? tint : ink);
        rect(530, y + 4, 254, 58, ink);
        bird(562, y + 36, p);
        text(name(p), 596, y + 34, 24, tint, 'left');
        text(r.score[i], 770, y + 34, 32, cream, 'right');
      }
      const moves = review >= 0 ? best().slice(0, review) : log();
      text('LAST FLIGHTS', 658, 284, 21, gold);
      moves.slice(-4).forEach((n, k, list) => {
        const index = moves.length - list.length + k,
          a = states[index],
          b = states[index + 1],
          v = Math.abs(margin(a) - margin(b));
        text(
          label(Math.floor(n / 25)) + ' → ' + label(n % 25) + (v ? '  +' + v : '    '),
          658,
          317 + 30 * k,
          23,
          a.player === 1 ? sky : sun,
        );
      });
      text(
        !r.player
          ? 'FINAL'
          : review >= 0
            ? 'REPLAY'
            : pick < 0
              ? 'Choose a flock'
              : label(pick) + ' · jump ' + Math.abs(r.board[pick]),
        658,
        459,
        25,
        mint,
      );
    }
    function show(actions = 0) {
      const hist = replay(f, review < 0 ? log() : best().slice(0, review));
      r = hist.r;
      states = hist.states;
      legal = moves(f, r);
      const done = !r.player,
        watch = review >= 0,
        diff = margin(r);
      if (
        done &&
        !watch &&
        !s.local &&
        diff > 0 &&
        (!best().length || diff > margin(replay(f, best()).r))
      )
        s.best[s.page] = log().slice();
      const wins = s.best.filter((a) => a.length).length;
      metrics(
        ['Board', s.page + 1 + '/10'],
        ['Turn', states.length - 1],
        [name(1), r.score[0]],
        [name(-1), r.score[1]],
      );
      action.disabled = done || watch;
      action.textContent = tip >= 0 ? 'Play tip' : 'Select';
      hint.disabled = done || watch || !!s.local;
      undo.disabled = reset.disabled = watch || !log().length;
      film.disabled = !!s.local || !best().length;
      film.textContent = watch ? 'Return' : 'Best win';
      mode.textContent = s.local ? 'Play solo' : 'Two players';
      cancel.disabled = pick < 0;
      step.hidden = back.hidden = !watch;
      step.disabled = !watch || review >= best().length;
      back.disabled = review <= 0;
      const opts = legal.filter((m) => Math.floor(m / 25) === pick).map((m) => label(m % 25));
      const from = [...new Set(legal.map((m) => label(Math.floor(m / 25))))].join(', ');
      let msg = done
        ? diff === 0
          ? 'Draw. No jumps left.'
          : name(Math.sign(diff)) +
            (diff > 0 && !s.local ? ' win' : ' wins') +
            ' by ' +
            Math.abs(diff) +
            '.'
        : pick < 0
          ? name(r.player) + ' to move. Pick an underlined stack.'
          : label(pick) + ' can reach ' + opts.join(', ') + '.';
      if (!done && r.pass) msg = name(r.pass) + ' cannot jump. ' + msg;
      if (watch) msg = 'Replay · ' + msg;
      else if (!done && info) msg = info + ' ' + msg;
      say(msg);
      c.setAttribute(
        'aria-label',
        msg +
          (from ? ' Movable stacks ' + from + '. ' : ' ') +
          r.board
            .map((p, i) => (p ? label(i) + ' ' + name(Math.sign(p)) + ' ' + Math.abs(p) : ''))
            .filter(Boolean)
            .join('. '),
      );
      draw();
      score(wins, actions);
    }
    function clear() {
      col = tip = pick = -1;
      info = '';
    }
    function select(i) {
      if (!r.player || review >= 0 || i < 0 || i >= f.n * f.n) return;
      focus = i;
      col = -1;
      info = '';
      if (pick === i) clear();
      else if (pick >= 0 && legal.includes(pick * 25 + i)) {
        log().push(pick * 25 + i);
        let a = apply(f, r, pick * 25 + i);
        clear();
        while (!s.local && a.player === -1) {
          const m = choose(f, a);
          log().push(m);
          a = apply(f, a, m);
        }
        show(1);
        return;
      } else if (legal.some((m) => Math.floor(m / 25) === i)) {
        pick = i;
        tip = -1;
      } else info = 'That perch is unavailable.';
      show();
    }
    const action = button('Select', () => select(tip >= 0 ? tip : focus));
    const cancel = button('Deselect', () => {
      clear();
      show();
    });
    const undo = button('Undo', () => {
      do {
        log().pop();
      } while (!s.local && log().length && states[log().length].player !== 1);
      clear();
      show();
    });
    const reset = button('Rematch', () => {
      log().length = 0;
      open(0);
    });
    const hint = button('Suggest', () => {
      clear();
      const m = choose(f, r, 3);
      focus = tip = m % 25;
      pick = Math.floor(m / 25);
      info = 'Try ' + label(pick) + ' to ' + label(tip) + '.';
      show();
    });
    const mode = button('Two players', () => {
      s.local = 1 - s.local;
      open(0);
    });
    const film = button('Best win', () => {
      review = review < 0 ? 0 : -1;
      clear();
      show();
    });
    const back = button('Back', () => {
        review--;
        show();
      }),
      step = button('Step', () => {
        review++;
        show();
      });
    button('Previous', () => open(-1));
    button('Next board', () => open(1));
    function open(d) {
      s.page = (s.page + d + 10) % 10;
      f = rivals[s.page];
      review = -1;
      clear();
      const a = replay(f, log());
      log().length = a.states.length - 1;
      while (!s.local && log().length && a.states[log().length].player === -1) log().pop();
      focus = Math.floor(moves(f, replay(f, log()).r)[0] / 25) || 0;
      show();
    }
    function cursor(dx, dy) {
      if (review >= 0) {
        if (dx) (dx < 0 ? back : step).click();
        return;
      }
      focus = (((focus % f.n) + dx + f.n) % f.n) + f.n * ((Math.floor(focus / f.n) + dy + f.n) % f.n);
      col = tip = -1;
      info = '';
      show();
    }
    const keys = {
      ArrowUp: () => cursor(0, -1),
      ArrowDown: () => cursor(0, 1),
      ArrowLeft: () => cursor(-1, 0),
      ArrowRight: () => cursor(1, 0),
      g: () => select(focus),
      Escape: () => cancel.click(),
      h: () => hint.click(),
      u: () => undo.click(),
      r: () => reset.click(),
      m: () => mode.click(),
      v: () => film.click(),
      n: () => open(1),
      j: () => open(-1),
    };
    for (let i = 0; i < 5; i++) {
      keys['abcde'[i]] = () => {
        if (i < f.n) {
          col = i;
          draw();
        }
      };
      keys[i + 1] = () => {
        if (i < f.n && col >= 0) select(col + i * f.n);
      };
    }
    hotkeys(keys);
    c.onpointerdown = (e) => {
      const [x, y] = point(e);
      if (x >= 44 && x < 494 && y >= 44 && y < 494)
        select(Math.floor((x - 44) / side()) + f.n * Math.floor((y - 44) / side()));
    };
    guide(
      'Jump your entire stack exactly its height in a straight line onto ANY occupied perch. Starred perches also allow diagonals. Your bird takes control. At four or more, the flock flies away and scores its full height. A player with no moves passes. Most points when both stop wins. Tap two perches, type coordinates like A1 B1 or move with arrows and G. H suggests, U undoes, R rematches, V replays, M toggles local play, N/J change boards.',
    );
    s.best.forEach((path, i) => {
      const a = replay(rivals[i], path);
      if (a.r.player || margin(a.r) <= 0 || a.states.length !== path.length + 1) s.best[i] = [];
    });
    open(0);
  }
  if (typeof module !== 'undefined')
    module.exports = { roost, rivals, moves, start, apply, replay, margin, choose };
  else root.Cabinets.games.roost = roost;
})(globalThis);
