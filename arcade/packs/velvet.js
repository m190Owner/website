(function (root) {
  'use strict';
  // Patrol strings name the stops along an out-and-back path. A camera sweeps clockwise.
  const plans = [
    [
      'Opening night',
      0,
      ['.......#E', '..###..#.', '....#....', 'S......D.', '....#....', '..###..#.', '..C....#.'],
      ['62636465'],
      [],
    ],
    [
      'The rotunda',
      0,
      ['D....#..E', '.###...#.', '...#.#.#.', '.#...#...', '.###.#.#.', '...#...#.', 'S..#.#..C'],
      ['233343', '656463626160'],
      [[2, 5, 2]],
    ],
    [
      'Power cut',
      1,
      ['S...#...D', '.##.#.##.', '..#...#..', '.....=...', '..#####..', '.C..#....', '....#...E'],
      ['82838485'],
      [[3, 3, 0]],
    ],
    [
      'After hours',
      1,
      ['E.#...#.C', '..#.#.#..', '....#....', '###.=.###', '....#....', '.#..#..#.', 'D.#.S.#..'],
      ['707172', '546474'],
      [
        [0, 2, 3],
        [8, 4, 0],
      ],
    ],
    [
      'Crystal hall',
      1,
      ['....E....', '.##...##.', '...#.#...', 'D..=.=..C', '...#.#...', '.##...##.', '....S....'],
      ['021222', '86766656', '4041424344'],
      [
        [2, 3, 1],
        [6, 3, 3],
      ],
    ],
    [
      'The big cat',
      2,
      ['..C..#..D', '.###.#.#.', '...#.=...', '.#...#...', '.#.#.###.', '...#.=...', 'S#..E#.#.'],
      ['848586', '607080', '02030405'],
      [
        [0, 0, 3],
        [7, 3, 1],
        [7, 5, 2],
      ],
    ],
    [
      'Back entrance',
      1,
      ['..#..D#..', '.=#.#.#=.', '..#.#.#..', 'E...#...S', '.#..=..#.', '...###...', '.#..C..#.'],
      ['10111213', '70717273'],
      [
        [0, 5, 0],
        [8, 5, 2],
      ],
    ],
    [
      'The vault',
      2,
      ['..=..#..S', '.###...#.', '...#.###.', '#C...=..D', '..##.#.##', '.#...#...', 'E..#.=...'],
      ['736353', '4142434445', '203040'],
      [
        [1, 2, 0],
        [6, 1, 3],
        [7, 6, 2],
      ],
    ],
    [
      'Red carpet',
      2,
      ['C..#.#..D', '.#.=.=.#.', '...#.#...', '#.##.##.#', '...#.#...', '.#.=.=.#.', 'E..#S#...'],
      ['867666', '455565'],
      [
        [0, 2, 0],
        [8, 2, 3],
        [0, 4, 2],
        [6, 4, 1],
      ],
    ],
    [
      'One last job',
      2,
      ['....#...E', '.##...##.', '.C#.#.#..', '#.=.#.=.#', '..#.#.#.D', '.##...##.', 'S...#....'],
      ['807060', '515253', '303132', '343536'],
      [
        [0, 1, 1],
        [8, 5, 2],
        [1, 0, 0],
        [7, 6, 3],
      ],
    ],
  ];
  const dirs = [-9, 1, 9, -1, 0],
    names = ['Up', 'Right', 'Down', 'Left', 'Wait'],
    key = 'urdlwURDLW';
  function neighbour(q, d) {
    const x = q % 9;
    return (d === 1 && x === 8) || (d === 3 && !x) ? -1 : q + dirs[d];
  }
  function build([title, charges, rows, tracks, cameras]) {
    const board = rows.join(''),
      routes = tracks.map((str) => {
        const points = str.match(/../g).map(([x, y]) => +x + y * 9);
        return [...points, ...points.slice(1, -1).reverse()];
      });
    const walls = new Set(cameras.map(([x, y]) => x + y * 9));
    const floor = (q) => q >= 0 && q < 63 && board[q] !== '#' && !walls.has(q);
    const cache = [];
    function scan(t) {
      if (cache[t]) return cache[t];
      const watch = new Set(),
        rays = [],
        patrol = routes.map((r) => r[t % r.length]),
        look = [];
      function shine(q, d, n) {
        const start = q;
        for (let i = 0; i < n; i++) {
          const p = neighbour(q, d);
          if (!floor(p)) break;
          watch.add(p);
          q = p;
        }
        if (q !== start) rays.push([start, q]);
      }
      routes.forEach((r, i) => {
        const d = dirs.indexOf(r[(t + 1) % r.length] - patrol[i]);
        look.push(d);
        shine(patrol[i], d, 3);
      });
      cameras.forEach(([x, y, d]) => shine(x + y * 9, (d + t) % 4, 9));
      for (let i = 0; i < 63; i++) if (board[i] === '=' && t % 2) watch.add(i);
      return (cache[t] = { watch, rays, patrol, look });
    }
    return {
      title,
      charges,
      board,
      routes,
      cameras,
      floor,
      scan,
      start: board.indexOf('S'),
      exit: board.indexOf('E'),
    };
  }
  const halls = plans.map(build);
  function start(h) {
    return { q: h.start, t: 0, power: h.charges, bag: 0, status: '' };
  }
  function move(h, a, c) {
    const k = key.indexOf(c),
      cut = k >= 5,
      q = neighbour(a.q, k % 5);
    if (a.status || k < 0 || !h.floor(q) || (cut && !a.power)) return;
    const next = h.scan(a.t + 1),
      now = h.scan(a.t);
    const caught = next.patrol.some((p, j) => p === q || (p === a.q && now.patrol[j] === q));
    const bag = a.bag | (h.board[q] === 'D' ? 1 : h.board[q] === 'C' ? 2 : 0);
    const status = caught
      ? 'guard'
      : !cut && next.watch.has(q)
        ? 'light'
        : q === h.exit && bag & 1
          ? 'out'
          : a.t >= 79
            ? 'late'
            : '';
    return { q, t: a.t + 1, power: a.power - Number(cut), bag, status };
  }
  function replay(h, log) {
    let a = start(h);
    for (const c of log) {
      const b = move(h, a, c);
      if (!b) break;
      a = b;
    }
    return a;
  }
  // Shortest route from the player's actual position. Spent flash charges are part of the search state.
  function solve(h, a, crown) {
    const queue = [[a, '']],
      seen = new Set();
    for (let j = 0; j < queue.length; j++) {
      const [b, path] = queue[j];
      if (b.status === 'out' && (!crown || b.bag === 3)) return path;
      if (b.status) continue;
      const id = ((b.t * 63 + b.q) * 4 + b.bag) * 3 + b.power;
      if (seen.has(id)) continue;
      seen.add(id);
      for (const c of 'wurdlWURDL') {
        const m = move(h, b, c);
        if (
          m &&
          (!m.status || m.status === 'out') &&
          (c === c.toLowerCase() || h.scan(m.t).watch.has(m.q))
        )
          queue.push([m, path + c]);
      }
    }
    return null;
  }
  function velvet(u) {
    const { s, canvas, button, metrics, score, hotkeys, say, guide } = u;
    const { rect, dot, line, text, c, point, bg } = canvas(
      'Museum floor. Tap a neighbouring tile to step or tap the masked thief to wait.',
      600,
      538,
    );
    const ink = '#14132c',
      white = '#fff1d0',
      mint = '#87f6d0',
      red = '#ff758a',
      gold = '#ffd16f',
      violet = '#c2a1ff';
    let h,
      a,
      cut = false,
      forecast = true,
      confirm = false;
    const log = () => s.logs[s.page];
    const controls = [3, 0, 2, 1, 4].map((i) => [
      i,
      button(['↑ Up', '→ Right', '↓ Down', '← Left', 'Wait'][i], () => step(i)),
    ]);
    const lights = button('Blackout', () => {
        if (!a.status && a.power) {
          cut = !cut;
          forecast = true;
          update();
        }
      }),
      view = button('View now', () => {
        forecast = !forecast;
        update();
      }),
      undo = button('Undo', back),
      help = button('Hint', () => advice(false)),
      bonus = button('Crown hint', () => advice(true)),
      retry = button('Retry', restart),
      prev = button('‹ Hall', () => page(-1)),
      next = button('Hall ›', () => page(1));
    function load() {
      h = halls[s.page];
      a = replay(h, log());
      if (a.t !== log().length) s.logs[s.page] = log().slice(0, a.t);
      cut = false;
      forecast = true;
      update();
    }
    function page(d) {
      if (halls[s.page + d]) {
        s.page += d;
        load();
      }
    }
    function back() {
      if (!log()) return;
      s.logs[s.page] = log().slice(0, -1);
      load();
    }
    function restart() {
      if (!log()) return;
      if (!a.status && !confirm) {
        update('Retry again to start this hall over. Your records stay.', 0, true);
        return;
      }
      s.logs[s.page] = '';
      load();
    }
    function advice(all) {
      if (a.status) return;
      const path = solve(h, a, all);
      if (!path) {
        update('No route from here. Undo a step or retry the hall.');
        return;
      }
      const k = key.indexOf(path[0]);
      cut = k >= 5;
      forecast = true;
      update(
        (all ? 'Crown run' : 'Escape') +
          ' · ' +
          path.length +
          ' turns left. ' +
          (cut ? 'Blackout armed. ' : '') +
          names[k % 5] +
          ' next.',
      );
    }
    function step(d) {
      if (a.status) return;
      const ch = key[d + (cut ? 5 : 0)],
        b = move(h, a, ch);
      if (!b) {
        update('Solid wall or camera. No turn spent.');
        return;
      }
      s.logs[s.page] += ch;
      const loot = b.bag ^ a.bag;
      a = b;
      cut = false;
      forecast = true;
      if (a.status === 'out') {
        s.best[s.page] = Math.min(s.best[s.page] || 81, a.t);
        if (a.bag === 3) s.crown[s.page] = Math.min(s.crown[s.page] || 81, a.t);
      }
      update(
        a.status
          ? ''
          : loot === 1
            ? 'Diamond secured. The green exit is open.'
            : loot === 2
              ? 'Crown packed. ' + (a.bag & 1 ? 'Head for the exit.' : 'Now steal the diamond.')
              : a.q === h.exit
                ? 'The exit needs the diamond.'
                : '',
        1,
      );
    }
    function update(msg = '', action = 0, ask = false) {
      confirm = ask;
      const over = !!a.status;
      for (const [d, b] of controls) b.disabled = over || !h.floor(neighbour(a.q, d));
      lights.disabled = over || !a.power;
      lights.textContent = cut ? 'Cancel blackout' : 'Blackout';
      lights.className = cut ? 'primary' : '';
      view.textContent = forecast ? 'View now' : 'View next';
      view.disabled = over || cut;
      undo.disabled = retry.disabled = !a.t;
      retry.textContent = confirm ? 'Confirm retry' : 'Retry';
      prev.disabled = !s.page;
      next.disabled = s.page === 9;
      next.className = a.status === 'out' ? 'primary' : '';
      help.disabled = bonus.disabled = over;
      metrics(
        ['Hall', s.page + 1 + '/10'],
        ['Turn', a.t + '/80'],
        ['Blackouts', a.power],
        ['Crowns', s.crown.filter(Boolean).length + '/10'],
      );
      const results = {
        guard: 'You crossed a guard. Blackouts only stop light. Undo to try again.',
        light: 'Caught in the light. Undo and look at the red tiles before moving.',
        late: 'The museum opened. Retry or undo to shorten the route.',
        out:
          (a.bag === 3 ? 'Crown and diamond! ' : 'Diamond delivered! ') +
          a.t +
          ' turns. ' +
          (s.page === 9 ? 'Check earlier halls for missing crowns.' : 'Choose Hall › to continue.'),
      };
      say(
        msg ||
          results[a.status] ||
          (cut
            ? 'Blackout armed for one turn. Guards still move.'
            : !forecast
              ? 'Current positions. View next to see danger after your move.'
              : !a.t && s.page === 0
                ? 'You’re the masked thief. Move to a green dot. Take the blue diamond to the exit.'
                : !a.t && s.page === 2
                  ? 'Try a blackout before crossing a beam. Striped tiles flash every other turn.'
                  : 'Avoid red light and guard crossings. Tap your thief to wait one turn.'),
      );
      score(s.best.filter(Boolean).length, action);
      draw();
    }
    function draw() {
      bg(ink);
      const x = (q) => 44 + 64 * (q % 9),
        y = (q) => 75 + 64 * Math.floor(q / 9);
      const future = forecast && !a.status,
        t = a.t + Number(future),
        v = h.scan(t),
        now = h.scan(a.t);
      text(h.title.toUpperCase(), 13, 21, 21, white, 'left');
      text(
        a.status
          ? a.status === 'out'
            ? 'ESCAPED'
            : 'ALARM'
          : !future
            ? 'CURRENT TURN'
            : cut
              ? 'BLACKOUT'
              : 'DANGER NEXT',
        586,
        21,
        20,
        cut ? mint : red,
        'right',
      );
      function diamond(X, Y) {
        for (let j = 0; j < 10; j++) rect(X - 14 + j * 1.4, Y - 5 + j * 2, 28 - j * 2.8, 2, '#5bb8fa');
        rect(X - 11, Y - 11, 22, 7, '#92eaff');
        rect(X - 6, Y - 10, 6, 6, white);
        line(X - 14, Y - 4, X + 14, Y - 4, white, 2);
      }
      function crown(X, Y) {
        rect(X - 14, Y, 28, 10, gold);
        rect(X - 14, Y + 6, 28, 2, '#b7623d');
        for (let i = -1; i <= 1; i++) {
          rect(X + i * 11 - 3, Y - 8, 6, 10, gold);
          dot(X + i * 11, Y - 8, 4, white);
        }
      }
      function arrow(X, Y, d, col) {
        const u = [0, 1, 0, -1][d],
          v = [-1, 0, 1, 0][d];
        for (const n of [-1, 1])
          line(X + u * 7, Y + v * 7, X - u * 3 + n * v * 6, Y - v * 3 + n * u * 6, col, 4);
      }
      for (let q = 0; q < 63; q++) {
        const X = x(q),
          Y = y(q),
          tile = h.board[q];
        const wall = tile === '#',
          lit = !cut && v.watch.has(q);
        rect(X - 31, Y - 31, 62, 62, wall ? '#16152c' : lit ? '#77344f' : q % 2 ? '#302f53' : '#2d2a4a');
        if (wall) {
          rect(X - 30, Y - 30, 60, 51, '#4c486e');
          rect(X - 30, Y - 30, 60, 5, '#6d678b');
          rect(X - 26, Y - 20, 52, 34, '#413e61');
          continue;
        }
        if (lit)
          for (let i = -2; i <= 2; i++) line(X - 28, Y + i * 11, X + 28, Y + i * 11, '#9c445d', 2);
        if (tile === '=')
          for (let i = -2; i <= 2; i++)
            line(X + i * 10 - 4, Y + 25, X + i * 10 + 4, Y + 17, lit ? red : violet, 4);
        if (tile === 'E') {
          rect(X - 20, Y - 22, 40, 44, mint);
          rect(X - 15, Y - 17, 30, 39, ink);
          text('OUT', X, Y, 16, mint);
        }
        if (tile === 'D' && !(a.bag & 1)) diamond(X, Y);
        if (tile === 'C' && !(a.bag & 2)) crown(X, Y);
      }
      if (!cut) for (const [p, q] of v.rays) line(x(p), y(p), x(q), y(q), '#ff809866', 4);
      for (const [cx, cy, d] of h.cameras) {
        const q = cx + 9 * cy,
          X = x(q),
          Y = y(q);
        rect(X - 22, Y - 22, 44, 44, '#595582');
        dot(X, Y, 17, ink);
        arrow(X, Y, (d + t) % 4, cut ? '#676176' : violet);
      }
      if (future)
        now.patrol.forEach((p, j) => {
          const q = v.patrol[j];
          line(x(p), y(p), x(q), y(q), '#ffbb798a', 3);
          dot(x(p), y(p), 9, '#e49e76');
          dot(x(p), y(p), 6, ink);
        });
      v.patrol.forEach((q, j) => {
        const X = x(q),
          Y = y(q);
        dot(X, Y, 19, ink);
        dot(X, Y, 16, red);
        arrow(X, Y, v.look[j], ink);
        if (h.board[q] === 'D' && !(a.bag & 1)) diamond(X + 15, Y - 15);
        if (h.board[q] === 'E') text('OUT', X, Y - 22, 14, mint);
      });
      if (!a.status)
        for (let d = 0; d < 5; d++) {
          const b = move(h, a, key[d + (cut ? 5 : 0)]);
          if (!b) continue;
          const X = x(b.q),
            Y = y(b.q) + 21;
          if (d === 4 && v.patrol.includes(a.q)) continue;
          if (!b.status || b.status === 'out') {
            dot(X, Y, 6, ink);
            dot(X, Y, 4, mint);
          } else {
            line(X - 5, Y - 5, X + 5, Y + 5, red, 4);
            line(X + 5, Y - 5, X - 5, Y + 5, red, 4);
          }
        }
      const X = x(a.q),
        Y = y(a.q) - (v.patrol.includes(a.q) ? 10 : 0);
      dot(X, Y, 17, mint);
      rect(X - 18, Y - 9, 36, 13, ink);
      rect(X - 10, Y - 5, 6, 5, white);
      rect(X + 4, Y - 5, 6, 5, white);
      rect(X + 10, Y + 9, 11, 6, mint);
      if (v.patrol.includes(a.q)) {
        dot(X, Y + 26, 12, red);
        arrow(X, Y + 26, v.look[v.patrol.indexOf(a.q)], ink);
      }
      if (a.status && a.status !== 'out') text('!', X + 21, Y - 16, 26, red);
      diamond(30, 514);
      text(a.bag & 1 ? 'Taken' : 'Find', 55, 514, 19, white, 'left');
      crown(158, 514);
      text(a.bag & 2 ? 'Taken' : 'Bonus', 183, 514, 19, white, 'left');
      text(
        'BEST ' + (s.best[s.page] || '—') + '  CROWN ' + (s.crown[s.page] || '—'),
        587,
        514,
        19,
        gold,
        'right',
      );
    }
    c.onpointerdown = (e) => {
      const [x, y] = point(e),
        i = Math.floor((x - 12) / 64),
        j = Math.floor((y - 43) / 64);
      if (i < 0 || i > 8 || j < 0 || j > 6) return;
      const d = dirs.findIndex((_, k) => neighbour(a.q, k) === i + j * 9);
      if (d >= 0) step(d);
    };
    hotkeys({
      ArrowUp: () => step(0),
      ArrowRight: () => step(1),
      ArrowDown: () => step(2),
      ArrowLeft: () => step(3),
      w: () => step(4),
      x: () => lights.click(),
      v: () => view.click(),
      z: back,
      r: restart,
      h: () => advice(false),
      c: () => advice(true),
      b: () => page(-1),
      n: () => page(1),
    });
    guide(
      'Tap a neighbour or use arrows. Wait with W or tap yourself. Grab the diamond and reach OUT in 80 turns. Bring the optional crown for a second record. Green dots are safe moves, crosses trigger the alarm. The board previews next turn. Orange trails mark guard movement, red arrows face along their beams. Never swap places with a guard. Purple cameras rotate clockwise. Striped lasers pulse on odd turns. X cuts all light for your next move. V swaps views, Z undoes, H suggests an escape, C plans a crown run, B and N change halls. Each hall saves its own route.',
    );
    load();
  }
  if (typeof module !== 'undefined')
    module.exports = { velvet, halls, start, move, replay, solve, neighbour, key };
  else root.Cabinets.games.velvet = velvet;
})(globalThis);
