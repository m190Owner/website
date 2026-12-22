(function (root) {
  'use strict';
  const names = ['Twinkle', 'Meadow', 'Halo', 'Ripple', 'Comet', 'Dawn', 'Glade', 'Moonrise'];
  const seeds = [37, 103, 237, 341, 423, 501, 619, 730];
  function start(k) {
    let z = seeds[k];
    function pick(n) {
      z = (Math.imul(z, 1664525) + 1013904223) >>> 0;
      return (z >>> 8) % n;
    }
    const board = Array.from({ length: 25 }, () => pick(4)),
      bugs = Array(25).fill(0);
    for (let j = 0; j < 3 + (k % 3); j++) {
      let a;
      do a = pick(12);
      while (a === 10 || bugs[a]);
      bugs[a] = bugs[24 - a] = j === 0 ? 2 : 1;
    }
    bugs[12] = 1;
    for (let i = 0; i < 12; i++) board[24 - i] = (board[i] + 2) % 4;
    return { board, bugs, score: [0, 0], turn: 0, lock: -1, winner: 0 };
  }
  function hop(i, dir) {
    const x = i % 5,
      y = Math.floor(i / 5);
    const bounce = [y === 0, x === 4, y === 4, x === 0][dir];
    return i + [-5, 1, 5, -1][(dir + (bounce ? 2 : 0)) % 4];
  }
  // Rotate one occupied vane. Every swarm follows the board simultaneously.
  // The last vane is locked for one turn unless no other swarm is left.
  function step(t, m) {
    const i = m >> 1;
    if (
      t.winner ||
      m < 0 ||
      m >= 50 ||
      !t.bugs[i] ||
      (i === t.lock && t.bugs.some((v, j) => j !== i && v))
    )
      return;
    const board = t.board.slice(),
      bugs = Array(25).fill(0),
      score = t.score.slice();
    board[i] = (board[i] + (m % 2 ? 1 : 3)) % 4;
    for (let a = 0; a < 25; a++) {
      const count = t.bugs[a];
      if (!count) continue;
      const b = hop(a, board[a]);
      if (b === 10 || b === 14) score[Number(b === 14)] += count;
      else bugs[b] += count;
    }
    const turn = t.turn + 1;
    const winner =
      turn === 16 || !bugs.some(Boolean) ? (score[0] === score[1] ? 3 : score[0] > score[1] ? 1 : 2) : 0;
    return { board, bugs, score, turn, winner, lock: i };
  }
  function replay(k, log) {
    let t = start(k);
    for (const m of log) t = step(t, m) || t;
    return t;
  }
  function evaluate(t) {
    if (t.winner)
      return t.winner === 3 ? 0 : (t.winner === 1 ? 1 : -1) * 10000 + 100 * (t.score[0] - t.score[1]);
    let value = 100 * (t.score[0] - t.score[1]);
    t.bugs.forEach((v, i) => {
      if (!v) return;
      const to = hop(i, t.board[i]);
      value += v * ((2 - (i % 5)) * 4 + (2 - (to % 5)) * 2 + (to === 10 ? 19 : to === 14 ? -19 : 0));
    });
    return value;
  }
  function best(t, depth, a = -Infinity, b = Infinity) {
    if (t.winner || depth <= 0) return { v: evaluate(t) };
    const sign = t.turn % 2 ? -1 : 1;
    let result = { v: -sign * Infinity };
    for (let i = 0; i < 25; i++) {
      if (!t.bugs[i]) continue;
      for (let j = 0; j < 2; j++) {
        const m = i * 2 + j,
          u = step(t, m);
        if (!u) continue;
        const { v } = best(u, depth - 1, a, b);
        if ((v - result.v) * sign > 0) result = { v, m };
        if (sign === 1) a = Math.max(a, v);
        else b = Math.min(b, v);
        if (a >= b) return result;
      }
    }
    return result;
  }
  function cpu(t, k) {
    return best(t, k < 3 ? 1 : k < 6 ? 2 : 3).m;
  }
  function firewind(u) {
    const { s, metrics, button, canvas, loop, score, hotkeys, say, guide } = u;
    const { c, point, dot, line, rect, text, bg } = canvas(
      'Firefly field. Tap a swarm, choose a rotation and send all swarms one step.',
      716,
      510,
    );
    const ink = '#161837',
      white = '#fff5e0',
      gold = '#ffdc72',
      aqua = '#6feaff',
      rose = '#ff839c',
      grey = '#7a8cab';
    const x = (i) => 58 + 98 * (i % 5),
      y = (i) => 59 + 98 * Math.floor(i / 5);
    const team = ['Blue', 'Rose'],
      dir = ['↑', '→', '↓', '←'];
    const slot = () => s.page + (s.local ? 8 : 0),
      log = () => s.logs[slot()];
    const tile = (i) => 'ABCDE'[i % 5] + (Math.floor(i / 5) + 1);
    let t,
      pick,
      right,
      queue = [],
      elapsed = 0;
    const planned = () => pick * 2 + Number(right);
    function draw() {
      bg('#151731');
      const anim = queue[0],
        a = anim?.before || t,
        after = anim?.after || step(t, planned());
      const active = anim ? anim.m >> 1 : pick,
        color = a.turn % 2 ? rose : aqua;
      const fraction = anim ? Math.min(1, elapsed / 0.48) : 0;
      for (let j = 0; j < 25; j++) {
        const px = x(j),
          py = y(j),
          hot = active === j && !a.winner;
        const goal = j === 10 || j === 14;
        rect(px - 47, py - 47, 94, 94, hot ? color : goal ? (j === 10 ? aqua : rose) : '#334564');
        rect(px - 42, py - 42, 84, 84, j % 2 ? '#19294a' : '#1c3252');
        if (goal) {
          const col = j === 10 ? aqua : rose;
          dot(px, py, 34, col + '55');
          dot(px, py, 26, col);
          rect(px - 20, py - 30, 40, 7, ink);
          rect(px - 19, py + 24, 38, 6, ink);
          text(a.score[j === 10 ? 0 : 1], px, py, 29, ink);
          continue;
        }
        const v = hot && after ? after.board[j] : a.board[j];
        text(dir[v], px, py, 42, a.bugs[j] ? white : grey);
        if (hot) text(dir[a.board[j]], px - 27, py - 27, 21, gold);
        if (j === a.lock && a.bugs[j] && !step(a, j * 2)) text('×', px + 27, py - 27, 25, rose);
      }
      if (!anim && !a.winner) {
        for (const [j, num] of a.bugs.entries()) {
          if (!num) continue;
          const target = hop(j, after.board[j]),
            dx = (x(target) - x(j)) / 98,
            dy = (y(target) - y(j)) / 98;
          const px = x(j) + dx * 35,
            py = y(j) + dy * 35;
          const col = active === j ? gold : '#a2ccda';
          line(px, py, px + dx * 26, py + dy * 26, col, 3);
          for (const h of [-1, 1])
            line(
              px + dx * 26,
              py + dy * 26,
              px + dx * 17 + h * dy * 6,
              py + dy * 17 + h * dx * 6,
              col,
              3,
            );
        }
      }
      for (const [j, num] of a.bugs.entries()) {
        if (!num) continue;
        const to = anim ? hop(j, after.board[j]) : j;
        const px = x(j) + 22 + (x(to) - x(j)) * fraction,
          py = y(j) + 22 + (y(to) - y(j)) * fraction - Math.sin(fraction * Math.PI) * 20;
        dot(px, py, 25, '#fff69b44');
        dot(px, py, 20, ink);
        dot(px, py, 16, gold);
        text(num, px, py, 23, ink);
      }
      text(names[s.page], 607, 40, 27, white);
      text(
        s.local ? 'Local duel' : ['Breeze', 'Gust', 'Gale'][s.page < 3 ? 0 : s.page < 6 ? 1 : 2],
        607,
        75,
        22,
        grey,
      );
      rect(509, 109, 194, 89, ink);
      text(a.winner ? 'FINAL' : team[a.turn % 2] + ' turn', 606, 132, 24, color);
      text(a.score[0] + ' : ' + a.score[1], 607, 174, 35, white);
      if (a.winner) {
        text(
          ['', 'Blue wins', 'Rose wins', 'Draw'][a.winner],
          607,
          276,
          28,
          a.winner === 1 ? aqua : a.winner === 2 ? rose : gold,
        );
        text('Rematch?', 606, 336, 24, white);
        return;
      }
      text(
        anim ? 'Moving' : tile(active) + '  ' + dir[a.board[active]] + ' › ' + dir[after.board[active]],
        607,
        231,
        26,
        gold,
      );
      for (let i = 0; i < 2; i++) {
        const px = 558 + i * 98;
        rect(px - 43, 265, 86, 75, !anim && i === Number(right) ? gold : '#3d496e');
        text(i ? '↷' : '↶', px, 300, 46, !anim && i === Number(right) ? ink : white);
      }
      text('Next ' + after.score[0] + ' : ' + after.score[1], 607, 379, 24, white);
      rect(511, 415, 190, 71, color);
      text(anim ? 'SKIP' : 'FLY', 606, 451, 28, ink);
    }
    function view(msg, n = 0) {
      metrics(
        ['Field', s.page + 1 + '/8'],
        ['Turn', Math.min(t.turn + 1, 16) + '/16'],
        ['Blue', t.score[0]],
        ['Rose', t.score[1]],
      );
      mode.textContent = s.local ? 'Solo' : 'Two players';
      go.textContent = t.winner ? 'Rematch' : 'Fly';
      prev.disabled = left.disabled = cw.disabled = coach.disabled = !!t.winner;
      undo.disabled = !log().length;
      say(
        msg ||
          (t.winner
            ? [
                '',
                'Blue wins the field!',
                'Rose wins. Undo a turn or try a rematch.',
                'Draw. Try another opening.',
              ][t.winner]
            : team[t.turn % 2] +
              ' moves. Tap a swarm and preview either turn. All fireflies follow their arrows when you fly.'),
      );
      draw();
      score(
        s.won.reduce((a, b) => a + b),
        n,
      );
    }
    function focus() {
      pick = t.bugs.findIndex((v, i) => v && step(t, 2 * i));
      right = false;
    }
    function load() {
      queue = [];
      t = start(s.page);
      const clean = [];
      for (const m of log()) {
        const v = step(t, m);
        if (!v) break;
        clean.push(m);
        t = v;
      }
      if (!s.local && !t.winner && t.turn % 2) {
        const m = cpu(t, s.page);
        clean.push(m);
        t = step(t, m);
      }
      s.logs[slot()] = clean;
      focus();
      view();
    }
    function reset() {
      s.logs[slot()] = [];
      load();
    }
    function send(m) {
      const v = step(t, m);
      queue.push({ before: t, after: v, m });
      log().push(m);
      t = v;
    }
    function fly() {
      queue = [];
      elapsed = 0;
      if (t.winner) return reset();
      send(planned());
      if (!s.local && !t.winner) send(cpu(t, s.page));
      if (!s.local && t.winner === 1) s.won[s.page] = 1;
      focus();
      view('', 1);
    }
    function choose(i) {
      if (t.winner || !t.bugs[i]) return;
      queue = [];
      if (!step(t, i * 2)) return view('That vane is locked for one turn. Choose a different swarm.');
      pick = i;
      view();
    }
    function cycle() {
      if (t.winner) return;
      for (let i = 1; i <= 25; i++) {
        const j = (pick + i) % 25;
        if (step(t, j * 2)) return choose(j);
      }
    }
    const rotate = (j) => () => {
      if (!t.winner) {
        queue = [];
        right = j;
        view();
      }
    };
    function advice() {
      if (t.winner) return;
      queue = [];
      const m = best(t, 4).m;
      pick = m >> 1;
      right = !!(m % 2);
      view(
        'Try ' +
          tile(pick) +
          ' ' +
          (right ? 'clockwise' : 'counterclockwise') +
          '. The guide looks four turns ahead.',
      );
    }
    function back() {
      if (!log().length) return;
      log().pop();
      if (!s.local && log().length % 2) log().pop();
      load();
    }
    const page = (j) => () => {
        s.page = (s.page + j + 8) % 8;
        load();
      },
      toggle = () => {
        s.local = !s.local;
        load();
      };
    const go = button('Fly', fly),
      prev = button('Next swarm', cycle),
      left = button('Turn left', rotate(false)),
      cw = button('Turn right', rotate(true));
    const coach = button('Advice', advice),
      undo = button('Undo', back),
      mode = button('', toggle);
    button('Restart field', reset);
    button('Previous', page(-1));
    button('Next field', page(1));
    hotkeys({
      x: fly,
      q: cycle,
      a: rotate(false),
      d: rotate(true),
      h: advice,
      z: back,
      n: page(1),
      p: page(-1),
      m: toggle,
    });
    c.onpointerdown = (e) => {
      const [px, py] = point(e);
      if (px >= 505 && py >= 410) {
        if (queue.length) {
          queue = [];
          return view();
        }
        return fly();
      }
      if (px >= 505 && py > 250 && py < 355) return rotate(px > 607)();
      for (let i = 0; i < 25; i++)
        if (Math.abs(px - x(i)) < 49 && Math.abs(py - y(i)) < 49) return choose(i);
    };
    loop((dt) => {
      if (!queue.length) return;
      elapsed += dt;
      if (elapsed >= 0.52) {
        elapsed = 0;
        queue.shift();
      }
      draw();
    });
    guide(
      'Guide more fireflies into your lantern by turn 16. Blue plays first and scores on the left. Rose scores on the right. Tap a swarm or Q to select. A/D preview a quarter turn of its arrow. X flies all swarms at once. Edges bounce inward and swarms merge. The last vane rests for a turn if other swarms can move. H advises, Z undoes, M switches to a separate local duel, N/P change fields.',
    );
    load();
  }
  if (typeof module !== 'undefined') module.exports = { firewind, start, hop, step, replay, cpu, best };
  else root.Cabinets.games.firewind = firewind;
})(globalThis);
