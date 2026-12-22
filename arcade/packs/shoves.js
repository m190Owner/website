(function (root) {
  'use strict';
  const dirs = [
    [1, 0],
    [0, 1],
    [-1, 1],
    [-1, 0],
    [0, -1],
    [1, -1],
  ];
  const hex = [];
  for (let y = -2; y <= 2; y++) for (let x = -2; x <= 2; x++) if (Math.abs(x + y) <= 2) hex.push([x, y]);
  const adjacent = hex.map(([x, y]) =>
    dirs.map(([dx, dy]) => hex.findIndex(([a, b]) => a === x + dx && b === y + dy)),
  );
  const depth = hex.map(([x, y]) => 2 - Math.max(Math.abs(x), Math.abs(y), Math.abs(x + y)));
  const rings = [
    ['First bout', [12, 13, 14, 15], [3, 4, 5, 6], []],
    ['Riverside', [8, 13, 14, 18], [0, 4, 5, 10], [9]],
    ['Open palm', [8, 12, 14, 17], [1, 4, 6, 10], [7, 11]],
    ['Twin peaks', [7, 8, 14, 17], [1, 4, 10, 11], [5, 13]],
    ['Reeds', [10, 12, 13, 18], [0, 5, 6, 8], [2, 16]],
    ['Basin', [7, 10, 13, 17], [1, 5, 8, 11], [0, 18]],
    ['Rush', [3, 13, 14, 15], [4, 5, 6, 12], [8, 10]],
    ['Champions', [7, 13, 14, 18], [0, 4, 5, 11], [1, 17]],
  ];
  function start(k) {
    const [, a, b, holes] = rings[k],
      board = hex.map(() => 0);
    for (const i of a) board[i] = 1;
    for (const i of b) board[i] = 2;
    for (const i of holes) board[i] = -1;
    return { board, turn: 1, ply: 0, score: [0, 0], winner: 0 };
  }
  // Move a line of one to three stones. It can shove a strictly shorter enemy line.
  function move(t, m, probe = false) {
    if (t.winner || !Number.isInteger(m) || m < 0 || m >= 114) return;
    const a = Math.floor(m / 6),
      dir = m % 6,
      own = t.turn,
      other = 3 - own;
    if (t.board[a] !== own) return;
    const path = [];
    let b = a;
    while (t.board[b] === own) {
      path.push(b);
      b = adjacent[b][dir];
    }
    const power = path.length;
    if (power > 3) return;
    while (t.board[b] === other) {
      path.push(b);
      b = adjacent[b][dir];
    }
    const pushed = path.length - power,
      drop = b < 0 || t.board[b] === -1;
    if (pushed >= power || (drop && !pushed) || (!drop && t.board[b] !== 0)) return;
    const board = t.board.slice(),
      score = t.score.slice();
    if (drop) score[own - 1]++;
    else path.push(b);
    for (let j = path.length - 1; j > 0; j--) board[path[j]] = t.board[path[j - 1]];
    board[a] = 0;
    const ply = t.ply + 1,
      winner =
        score[own - 1] === 2
          ? own
          : ply === 40
            ? score[0] === score[1]
              ? 3
              : score[0] > score[1]
                ? 1
                : 2
            : 0;
    const next = { board, turn: other, ply, score, winner, path, drop, m, pushed };
    if (!probe && !winner && !hasMove(next)) next.winner = own;
    return next;
  }
  function hasMove(t) {
    for (let j = 0; j < 19; j++)
      if (t.board[j] === t.turn) for (let d = 0; d < 6; d++) if (move(t, j * 6 + d, true)) return true;
    return false;
  }
  function moves(t) {
    const result = [];
    for (let j = 0; j < 19; j++)
      if (t.board[j] === t.turn)
        for (let i = 0; i < 6; i++) {
          const v = move(t, j * 6 + i);
          if (v) result.push(v);
        }
    return result;
  }
  function replay(k, log) {
    let t = start(k);
    for (const m of log) t = move(t, m) || t;
    return t;
  }
  function value(t) {
    if (t.winner) return t.winner === 3 ? 0 : t.winner === 1 ? 1000 - t.ply : t.ply - 1000;
    let v = 100 * (t.score[0] - t.score[1]);
    t.board.forEach((p, j) => {
      if (p <= 0) return;
      const friends = adjacent[j].filter((i) => t.board[i] === p).length;
      v += (p === 1 ? 1 : -1) * (5 * depth[j] + friends * 2);
    });
    return v;
  }
  function best(t, d, alpha = -Infinity, beta = Infinity) {
    if (!d || t.winner) return { v: value(t) };
    const sign = t.turn === 1 ? 1 : -1;
    let result = { v: -sign * Infinity };
    for (const a of moves(t).sort((a, b) => Number(b.drop) - Number(a.drop) || b.pushed - a.pushed)) {
      const { v } = best(a, d - 1, alpha, beta);
      if ((v - result.v) * sign > 0) result = { v, m: a.m };
      if (sign === 1) alpha = Math.max(alpha, v);
      else beta = Math.min(beta, v);
      if (alpha >= beta) break;
    }
    return result;
  }
  function cpu(t, k) {
    const options = moves(t);
    if (k < 2) {
      const hits = options.filter((a) => a.drop);
      return hits[0]?.m ?? options[(k * 3 + t.ply * 7) % options.length]?.m;
    }
    return best(t, k < 5 ? 1 : 2).m;
  }
  function shoves(u) {
    const { s, canvas, metrics, score, button, hotkeys, guide, say, loop } = u;
    const { ctx, rect, dot, line, text, c, point } = canvas(
      'Hex ring. Select the rear stone, preview a direction and commit a push.',
      726,
      502,
    );
    const ink = '#17182b',
      gold = '#ffcb68',
      mint = '#86f0ca',
      snow = '#fff3d3',
      rose = '#ff7894';
    const names = ['', 'Gold', 'Jade', 'Draw'],
      colors = [ink, gold, mint],
      labels = ['E', 'SE', 'SW', 'W', 'NW', 'NE'];
    let t,
      tail,
      dir,
      preview,
      flash = 0,
      previous;
    const log = () => s.logs[s.page + (s.local ? 8 : 0)];
    const at = (j) => [222 + 84 * hex[j][0] + 42 * hex[j][1], 246 + 73 * hex[j][1]];
    const pad = (d) => [580 + 92 * Math.cos((d * Math.PI) / 3), 247 + 92 * Math.sin((d * Math.PI) / 3)];
    function tile(x, y, r, col) {
      ctx.beginPath();
      for (let i = 0; i < 6; i++) {
        const a = ((i + 0.5) * Math.PI) / 3;
        ctx[i ? 'lineTo' : 'moveTo'](x + r * Math.cos(a), y + r * Math.sin(a));
      }
      ctx.closePath();
      ctx.fillStyle = col;
      ctx.fill();
    }
    function draw() {
      rect(0, 0, 726, 502, ink);
      rect(445, 0, 281, 502, '#252744');
      text(rings[s.page][0], 16, 27, 25, snow, 'left');
      text(
        s.local
          ? 'Duel'
          : ['Rookie', 'Rookie', 'Fox', 'Fox', 'Fox', 'Master', 'Master', 'Master'][s.page],
        422,
        27,
        21,
        gold,
        'right',
      );
      t.board.forEach((p, j) => {
        const [x, y] = at(j);
        tile(
          x,
          y,
          46,
          p === -1
            ? '#4a2c49'
            : tail === j && !t.winner
              ? snow
              : preview?.path.includes(j)
                ? rose
                : '#4a516d',
        );
        tile(x, y, 41, p === -1 ? ink : '#292e48');
        if (p === -1) {
          text('×', x, y, 36, rose);
          return;
        }
        if (p) {
          const col = colors[p];
          dot(x, y + 3, 32, ink);
          dot(x, y, 29, col);
          dot(x, y, 23, p === 1 ? '#e59a45' : '#39aa99');
          dot(x, y - 2, 20, col);
          if (p === 1) dot(x, y, 8, ink);
          else {
            line(x - 8, y, x + 8, y, ink, 5);
            line(x, y - 8, x, y + 8, ink, 5);
          }
        } else dot(x, y, 5, '#707698');
      });
      if (preview) {
        const [a, b] = at(tail),
          ang = (dir * Math.PI) / 3,
          k = (preview.path.length - 1) * 84 + (preview.drop ? 35 : 0),
          x = a + Math.cos(ang) * k,
          y = b + Math.sin(ang) * k;
        line(a, b, x, y, ink, 9);
        line(a, b, x, y, snow, 4);
        for (const side of [-1, 1])
          line(
            x,
            y,
            x - 17 * Math.cos(ang + 0.65 * side),
            y - 17 * Math.sin(ang + 0.65 * side),
            snow,
            5,
          );
      }
      if (previous && flash > 0) {
        const path = previous.path;
        line(...at(path[0]), ...at(path.at(-1)), colors[3 - previous.turn] + '98', 7);
      }
      text(
        t.winner ? (t.winner === 3 ? 'Draw' : names[t.winner] + ' wins') : names[t.turn] + ' to move',
        583,
        45,
        26,
        colors[t.winner || t.turn] ?? snow,
      );
      text(t.winner ? 'Final score' : s.local ? 'Local match' : 'Computer rival', 583, 87, 22, snow);
      for (let d = 0; d < 6; d++) {
        const [x, y] = pad(d),
          next = move(t, tail * 6 + d);
        dot(x, y, 39, next ? (d === dir ? snow : next.drop ? rose : '#424d78') : ink);
        text(labels[d], x, y - 6, 24, next ? (d === dir ? ink : snow) : '#717398');
        text(d + 1, x, y + 17, 18, next ? (d === dir ? ink : gold) : '#73738f');
      }
      dot(580, 247, 31, colors[t.turn]);
      text(t.winner ? '•' : 'GO', 580, 247, 23, ink);
      text(
        t.winner
          ? t.score.join(' – ')
          : !preview
            ? 'Choose a move'
            : preview.drop
              ? 'Ring out!'
              : preview.pushed
                ? 'Push ' + preview.pushed
                : 'Slide',
        582,
        402,
        25,
        preview?.drop ? rose : gold,
      );
      text('Gold ' + t.score[0] + '  /  Jade ' + t.score[1], 222, 471, 22, snow);
      text('Two to win', 582, 465, 21, mint);
    }
    function show(msg, action = 0) {
      preview = move(t, tail * 6 + dir);
      if (!s.local && t.winner === 1)
        s.best[s.page] = Math.min(s.best[s.page] || Infinity, Math.ceil(t.ply / 2));
      metrics(
        ['Ring', s.page + 1 + '/8'],
        ['Move', t.ply + '/40'],
        ['Gold', t.score[0]],
        ['Jade', t.score[1]],
      );
      commit.disabled = !preview;
      tip.disabled = !!t.winner;
      mode.textContent = s.local ? 'Play computer' : 'Local duel';
      const win =
        t.winner === 3
          ? 'Draw at the bell.'
          : names[t.winner] +
            ' wins! ' +
            (s.local
              ? 'Swap sides and play again.'
              : t.winner === 1
                ? 'Best win in ' + s.best[s.page] + ' turns.'
                : 'Undo to try another line.');
      say(
        t.winner
          ? win
          : msg || 'Choose the rear stone, then a direction. The white arrow previews your move.',
      );
      score(s.best.filter(Boolean).length, action);
      draw();
    }
    function select(j) {
      if (t.winner || t.board[j] !== t.turn) return;
      tail = j;
      const list = moves(t).filter((v) => Math.floor(v.m / 6) === j);
      dir = (list.find((v) => v.drop)?.m ?? list[0]?.m ?? 0) % 6;
      show(
        list.length
          ? 'Lit directions are legal. GO commits the preview.'
          : 'Blocked stone. Pick another.',
      );
    }
    function choose(d) {
      if (t.winner) return;
      dir = d;
      show(
        move(t, tail * 6 + d)
          ? 'GO commits this direction.'
          : 'Blocked. Use a longer line than your opponent. Only rivals may go over the edge.',
      );
    }
    function load(msg, action = 0) {
      t = replay(s.page, log());
      const m = moves(t)[0]?.m ?? 0;
      tail = Math.floor(m / 6);
      dir = m % 6;
      flash = 0;
      show(msg, action);
    }
    function push() {
      if (!preview) return;
      const a = preview;
      log().push(a.m);
      if (!s.local && !a.winner) {
        const reply = cpu(a, s.page);
        log().push(reply);
        previous = move(a, reply);
        load(
          'Jade played ' +
            labels[reply % 6] +
            (previous.drop ? ' and scored.' : '.') +
            ' Choose your next line.',
          1,
        );
        flash = 1;
        draw();
      } else load('', 1);
    }
    function advice() {
      if (t.winner) return;
      const { m } = best(t, 3);
      tail = Math.floor(m / 6);
      dir = m % 6;
      show('Suggested ' + labels[dir] + ' move after looking three moves ahead. GO accepts it.');
    }
    function next() {
      const legal = moves(t)
        .map((v) => Math.floor(v.m / 6))
        .filter((j, i, a) => !i || j !== a[i - 1]);
      if (legal.length) select(legal[(legal.indexOf(tail) + 1) % legal.length]);
    }
    const page = (d) => () => {
      s.page = (s.page + d + 8) % 8;
      load();
    };
    const undo = () => {
        const a = log();
        a.splice(-(!s.local && a.length % 2 === 0 ? 2 : 1));
        load();
      },
      reset = () => {
        log().length = 0;
        load();
      },
      swap = () => {
        s.local = !s.local;
        load();
      };
    const commit = button('Push', push);
    button('Next stone', next);
    const tip = button('Hint', advice),
      mode = button('', swap);
    button('Undo', undo);
    button('Rematch', reset);
    button('Previous', page(-1));
    button('Next ring', page(1));
    hotkeys({
      1: () => choose(0),
      2: () => choose(1),
      3: () => choose(2),
      4: () => choose(3),
      5: () => choose(4),
      6: () => choose(5),
      s: next,
      x: push,
      h: advice,
      z: undo,
      m: swap,
      n: page(1),
      p: page(-1),
    });
    c.onpointerdown = (e) => {
      const [x, y] = point(e),
        dist = ([a, b]) => Math.hypot(x - a, y - b);
      const j = t.board.findIndex((v, i) => dist(at(i)) < 41);
      if (j >= 0) return select(j);
      const d = dirs.findIndex((_, i) => dist(pad(i)) < 43);
      if (d >= 0) return choose(d);
      if (dist([580, 247]) < 38) push();
    };
    loop((dt) => {
      if (flash > 0) {
        flash = Math.max(0, flash - dt);
        draw();
      }
    });
    guide(
      'Move one to three stones one hex along a straight line. Two can push one rival, three can push two. Push rivals off the edge or into a pink pit. Two knockouts win, or lead after 40 moves. S cycles rear stones. Pick direction 1–6 and press X to commit. H suggests, Z undoes, M switches to local play. N/P change rings.',
    );
    load();
  }
  if (typeof module !== 'undefined')
    module.exports = { shoves, hex, adjacent, start, move, moves, best, cpu, replay };
  else root.Cabinets.games.shoves = shoves;
})(globalThis);
