(function (root) {
  'use strict';
  // One tile is 256 units. Fixed steps keep replays identical on slower screens.
  const size = 256,
    radius = 73,
    hz = 30,
    limit = hz * 120;
  const trays = [
    [
      'First credit',
      12,
      [
        '..........*',
        '.S..*......',
        '...###.....',
        '...........',
        '......###..',
        '...*.....G.',
        '...........',
      ],
    ],
    [
      'Coin return',
      15,
      [
        '..*......#G',
        '.###.O...#.',
        '...#...*...',
        '...#..###..',
        '.O...O.....',
        '...#...#O..',
        'S..#..*#...',
      ],
    ],
    [
      'Under glass',
      16,
      [
        'S...#....*.',
        '..#.#.###..',
        '*.#...#..O.',
        '..#.O.#....',
        '..#...#.##.',
        'O.###.#....',
        '....*.#.G..',
      ],
    ],
    [
      'Red shift',
      15,
      [
        '...*....O.G',
        '..###..###.',
        '...........',
        '.O...O...O.',
        '..*.....*..',
        '..###..###.',
        'S..........',
      ],
      [[1, 2, 9, 2, 120]],
    ],
    [
      'Ticket booth',
      16,
      [
        '..*..#....S',
        '.##..#.##..',
        '.....#..O..',
        '.#..*....#.',
        '.#O.....O#.',
        '.###.#.###.',
        '....G#....*',
      ],
      [
        [3, 1, 3, 4, 96],
        [6, 4, 6, 2, 120],
      ],
    ],
    [
      'Lucky seven',
      17,
      [
        'G..O.......',
        '##...###.*.',
        '...#..O..##',
        '.*.#.....*.',
        '...###.....',
        '##..O..#.#.',
        '.......#..S',
      ],
      [
        [1, 2, 1, 4, 96],
        [4, 0, 10, 0, 106],
        [4, 6, 0, 6, 90],
      ],
    ],
    [
      'Spare change',
      19,
      [
        '...*..#S..*',
        '.####.#.#..',
        '....#...##.',
        '..O.#.O....',
        '.#....###..',
        '.#.##..O...',
        'G#.*.....#.',
      ],
      [
        [0, 2, 0, 0, 84],
        [3, 2, 3, 4, 66],
        [10, 1, 10, 6, 156],
      ],
    ],
    [
      'Twin rotors',
      16,
      [
        '..*..O.....',
        '.##.....##.',
        '....#.#...*',
        'S.O.#G#.O..',
        '....#.#....',
        '.##.....##.',
        '..*..O.....',
      ],
      [
        [3, 0, 3, 6, 130],
        [7, 6, 7, 0, 130],
        [5, 1, 5, 5, 138],
      ],
    ],
    [
      'Bonus round',
      20,
      [
        'S...O...*..',
        '.##...####.',
        '..*#O..O...',
        '...###...#.',
        '.O...#.#.#.',
        '.##....#*..',
        '....O..#..G',
      ],
      [
        [0, 0, 0, 5, 150, 30],
        [2, 4, 2, 2, 78],
        [5, 0, 10, 0, 112],
        [8, 5, 10, 5, 76],
      ],
    ],
    [
      'Cabinet 250',
      22,
      [
        '*...#G#....',
        '..#...#.##.',
        '....#...O.*',
        '...###.....',
        '.#...O...#.',
        '.##....###.',
        'S...#*....O',
      ],
      [
        [0, 1, 0, 3, 120],
        [3, 1, 3, 2, 96],
        [8, 0, 10, 0, 92],
        [10, 5, 10, 3, 138],
        [8, 4, 6, 4, 72],
      ],
    ],
  ].map(([name, par, rows, bars = []]) => {
    const grid = rows.join(''),
      loc = (i) => [(i % 11) * size + 128, Math.floor(i / 11) * size + 128];
    const all = (ch) => [...grid].flatMap((a, i) => (a === ch ? [loc(i)] : []));
    return {
      name,
      par,
      rows,
      bars,
      start: all('S')[0],
      exit: all('G')[0],
      holes: all('O'),
      stubs: all('*'),
      walls: all('#'),
    };
  });
  function start(f) {
    return { x: f.start[0], y: f.start[1], vx: 0, vy: 0, t: 0, mask: 0, end: '' };
  }
  function piston([x, y, u, v, period, delay = 0], t) {
    const a = Math.abs(1 - (2 * ((t + delay) % period)) / period);
    return [(x * a + u * (1 - a) + 0.5) * size, (y * a + v * (1 - a) + 0.5) * size];
  }
  function stick(x, y) {
    return 4 + Math.sign(x) + 3 * Math.sign(y);
  }
  function target(x, y) {
    return (
      9 +
      Math.max(0, Math.min(175, Math.floor(x / 16))) +
      176 * Math.max(0, Math.min(111, Math.floor(y / 16)))
    );
  }
  function aim(k) {
    return [((k - 9) % 176) * 16 + 8, Math.floor((k - 9) / 176) * 16 + 8];
  }
  function next(f, q, k) {
    if (q.end || !Number.isInteger(k) || k < 0 || k >= 9 + 176 * 112) return null;
    const r = { ...q, t: q.t + 1 };
    let [ax, ay] = k < 9 ? [(k % 3) - 1, Math.floor(k / 3) - 1] : aim(k);
    if (k >= 9) {
      ax = (ax - q.x) / 150;
      ay = (ay - q.y) / 150;
    }
    const m = Math.max(1, Math.hypot(ax, ay));
    r.vx = Math.round(0.75 * q.vx + (ax / m) * 11);
    r.vy = Math.round(0.75 * q.vy + (ay / m) * 11);
    if (!ax && Math.abs(r.vx) <= 2) r.vx = 0;
    if (!ay && Math.abs(r.vy) <= 2) r.vy = 0;
    for (const [a, b, bound] of [
      ['x', 'y', 11],
      ['y', 'x', 7],
    ]) {
      const v = 'v' + a;
      r[a] += r[v];
      let stop = Math.min(bound * size - radius, Math.max(radius, r[a]));
      for (const p of f.walls) {
        const gap = Math.max(0, Math.abs(r[b] - p[+(b === 'y')]) - 128);
        if (gap >= radius) continue;
        const center = p[+(a === 'y')],
          edge = 128 + Math.ceil(Math.sqrt(radius ** 2 - gap ** 2));
        if (Math.abs(stop - center) < edge) stop = center + Math.sign(q[a] - center) * edge;
      }
      if (stop !== r[a]) {
        r[a] = stop;
        r[v] = -Math.round(r[v] * 0.28);
      }
    }
    const near = ([x, y], d) => (r.x - x) ** 2 + (r.y - y) ** 2 <= d * d;
    if (f.holes.some((p) => near(p, 94))) r.end = 'Drain';
    else if (f.bars.some((b) => near(piston(b, r.t), 139))) r.end = 'Bumper';
    else {
      f.stubs.forEach((p, i) => {
        if (near(p, 135)) r.mask |= 1 << i;
      });
      if (near(f.exit, 112)) r.end = 'Paid';
      else if (r.t === limit) r.end = 'Time';
    }
    return r;
  }
  const tickets = (q) => [1, 2, 4].filter((n) => n & q.mask).length;
  const value = (f, q) => (q.end === 'Paid' ? 10 + 4 * tickets(q) + (q.t <= f.par * hz ? 3 : 0) : 0);
  function replay(f, r, trace) {
    let q = start(f);
    for (const k of r) {
      q = next(f, q, k);
      if (!q) return null;
      if (trace) trace.push(q);
    }
    return q;
  }
  function quarter(u) {
    const { s, canvas, button, score, say, metrics, hotkeys, guide, loop } = u;
    const { c, rect, line, dot, text, point, ctx } = canvas('The Lost Quarter', 760, 548);
    const ink = '#120f29',
      dark = '#231744',
      cyan = '#65ecff',
      gold = '#ffd55c',
      pink = '#ff638b',
      cream = '#fff9de',
      mint = '#8ffac8';
    const X = (n) => 28 + n / 4,
      Y = (n) => 62 + n / 4,
      sec = (t) => (t / hz).toFixed(2) + 's';
    let f,
      q,
      trace,
      log,
      running = false,
      film = false,
      clock = 0,
      cmd = 4,
      held = [],
      spark = 0;
    const grades = trays.map((g, i) => {
      const a = replay(g, s.best[i]);
      if (a?.end !== 'Paid') {
        s.best[i] = [];
        return 0;
      }
      return value(g, a);
    });
    const sum = () => grades.reduce((a, b) => a + b, 0);
    function coin(p, ghost = false) {
      const x = X(p.x),
        y = Y(p.y);
      if (ghost) {
        dot(x, y, 18, '#82fff94d');
        dot(x, y, 6, cyan);
        return;
      }
      dot(x, y + 4, 19, '#0c052099');
      dot(x, y + 2, 18, '#ca681f');
      dot(x, y, 18, '#ffed98');
      dot(x, y, 15, '#d47c28');
      dot(x, y, 13, gold);
      for (let i = 0; i < 6; i++) {
        const a = (p.x + p.y) / 74 + (i * Math.PI) / 3;
        dot(x + 16 * Math.cos(a), y + 16 * Math.sin(a), 1.7, cream);
      }
      text('25', x, y + 1, 18, '#793224');
    }
    function ticket(x, y) {
      rect(x - 21, y - 13, 42, 30, ink);
      rect(x - 20, y - 14, 40, 28, pink);
      rect(x - 18, y - 12, 36, 24, cream);
      rect(x - 16, y - 10, 32, 20, pink);
      for (let d of [-1, 1]) {
        dot(x + d * 20, y, 4, ink);
        for (let i = -1; i <= 1; i++) rect(x + d * 12, y + i * 7 - 2, 2, 4, cream);
      }
      text('★', x, y, 20, ink);
    }
    function draw() {
      const rail = [cyan, mint, '#ffa1eb', '#ffb669', '#c6a8ff'][s.page % 5];
      rect(0, 0, 760, 548, ink);
      rect(14, 48, 732, 476, rail);
      rect(18, 52, 724, 468, '#382465');
      rect(23, 57, 714, 458, ink);
      for (let i = 0; i < 10; i++) {
        rect(24 + i * 15, 20, 11, 12, grades[i] === 25 ? gold : grades[i] ? mint : '#4d3a6d');
      }
      rect(180, 8, 400, 32, ink);
      text(s.page + 1 + '/10  ' + f.name.toUpperCase(), 380, 26, 24, cream);
      text('★ ' + grades[s.page] + '/25', 710, 26, 23, gold, 'right');
      for (let j = 0; j < 7; j++)
        for (let i = 0; i < 11; i++) {
          const x = 28 + i * 64,
            y = 62 + j * 64;
          rect(x, y, 64, 64, (i + j) % 2 ? '#201c3d' : '#242147');
          rect(x + 30, y + 30, 4, 4, '#514275');
        }
      for (const [x0, y0] of f.walls) {
        const x = X(x0) - 32,
          y = Y(y0) - 32;
        rect(x + 1, y + 2, 62, 62, '#0f0d2c');
        rect(x + 2, y + 1, 60, 56, rail);
        rect(x + 5, y + 5, 54, 49, '#3e3374');
        rect(x + 5, y + 5, 54, 6, '#7364ae');
        rect(x + 10, y + 46, 44, 4, '#2a2155');
        for (let a of [14, 50]) {
          dot(x + a, y + 26, 5, ink);
          line(x + a - 2, y + 26, x + a + 2, y + 26, rail, 2);
        }
      }
      for (const [a, b] of f.holes) {
        const x = X(a),
          y = Y(b);
        dot(x, y, 28, '#8a365c');
        dot(x, y + 2, 24, '#07051a');
        line(x - 8, y - 8, x + 8, y + 8, pink, 4);
        line(x - 8, y + 8, x + 8, y - 8, pink, 4);
      }
      const x = X(f.exit[0]),
        y = Y(f.exit[1]);
      rect(x - 29, y - 30, 58, 60, ink);
      rect(x - 27, y - 28, 54, 56, mint);
      rect(x - 21, y + 4, 42, 13, ink);
      text('IN', x, y - 11, 23, ink);
      for (const b of f.bars) {
        const a = 28 + b[0] * 64 + 32,
          v = 62 + b[1] * 64 + 32,
          h = 28 + b[2] * 64 + 32,
          d = 62 + b[3] * 64 + 32;
        ctx.save();
        ctx.globalAlpha = 0.45;
        line(a, v, h, d, pink, 5);
        ctx.restore();
        for (const [x, y] of [
          [a, v],
          [h, d],
        ])
          dot(x, y, 6, pink);
      }
      f.stubs.forEach(([a, b], i) => {
        if (!(q.mask & (1 << i))) ticket(X(a), Y(b));
      });
      for (const b of f.bars) {
        const [u, v] = piston(b, q.t),
          x = X(u),
          y = Y(v);
        dot(x, y, 20, ink);
        dot(x, y, 17, pink);
        dot(x, y, 11, '#811448');
        text('!', x, y, 22, cream);
      }
      if (cmd >= 9 && !film && running) {
        const [a, b] = aim(cmd);
        const x = X(a),
          y = Y(b);
        line(x - 10, y, x + 10, y, cream, 3);
        line(x, y - 10, x, y + 10, cream, 3);
      }
      if (s.ghost && !film && trace[q.t - 1]) coin(trace[q.t - 1], true);
      coin(q);
      for (let i = 0; i < 35; i++)
        rect(30 + i * 20, 531, 16, 6, i < 35 * (1 - q.t / (f.par * hz)) ? gold : '#3c305a');
      if (q.end) {
        const paid = q.end === 'Paid';
        if (paid && spark > 0)
          for (let i = 0; i < 60; i++) {
            const t = 1.6 - spark,
              a = i * 2.4,
              length = (120 + (i % 9) * 27) * t;
            rect(
              x + length * Math.cos(a),
              y + length * Math.sin(a) - 150 * t + 154 * t * t,
              7,
              9,
              [gold, mint, pink, cyan][i % 4],
            );
          }
        const mid = q.y > size * 3.5 ? 197 : 375;
        rect(145, mid - 51, 470, 102, paid ? gold : pink);
        rect(150, mid - 46, 460, 92, ink);
        text(
          paid
            ? sum() === 250 && value(f, q) === 25
              ? '250 / 250   ★   PERFECT'
              : 'CREDIT  +' + value(f, q) + ' / 25'
            : { Bumper: 'BUMPED', Drain: 'DOWN THE DRAIN', Time: 'TIME UP' }[q.end],
          380,
          mid - 16,
          31,
          paid ? gold : pink,
        );
        text(
          paid
            ? tickets(q) +
                (tickets(q) === 1 ? ' ticket   ' : ' tickets   ') +
                sec(q.t) +
                '   ' +
                (q.t <= f.par * hz ? 'Speed +3' : 'Speed +0')
            : 'Rewind to save your quarter',
          380,
          mid + 21,
          23,
          cream,
        );
      }
    }
    function update(actions = 0) {
      const v = value(f, q);
      metrics(
        ['Tickets', tickets(q) + '/3'],
        ['Clock', sec(q.t)],
        ['Speed goal', f.par + 's'],
        ['Credits', sum() + '/250'],
      );
      pause.textContent = film
        ? 'Leave replay'
        : q.end
          ? 'Retry'
          : running
            ? 'Pause'
            : q.t
              ? 'Resume'
              : 'Roll';
      back.disabled = film || !q.t;
      watch.disabled = film || !grades[s.page];
      ghost.textContent = s.ghost ? 'Hide ghost' : 'Show ghost';
      ghost.disabled = film || !grades[s.page];
      slow.textContent = s.slow ? 'Normal speed' : 'Half speed';
      const status = film
        ? 'Best run · ' + sec(trace.length) + ' · press P to return.'
        : q.end === 'Paid'
          ? (v === 25
              ? sum() === 250
                ? 'All ten trays perfect. The arcade lights come back on!'
                : 'Perfect tray! Best time ' + sec(trace.length) + '.'
              : 'Scored ' +
                v +
                '. ' +
                (q.t > f.par * hz
                  ? 'Finish within ' + f.par + 's for 3 more.'
                  : 'Each missed ticket is worth 4.')) + ' N for next tray.'
          : q.end
            ? 'Rewind two seconds with U or start over with R.'
            : !running && q.t
              ? 'Paused. Tap a destination or tilt with arrows to resume.'
              : 'Roll to IN. ' +
                (s.page === 0
                  ? 'Tap a spot to steer there, or hold arrows. Pink tickets add 4.'
                  : s.page <= 2
                    ? 'Avoid the drains marked ×.'
                    : 'Keep clear of the red sliders and drains.');
      say(status);
      c.setAttribute(
        'aria-label',
        f.name +
          '. ' +
          status +
          ' Coin at ' +
          (q.x / size + 0.5).toFixed(1) +
          ', ' +
          (q.y / size + 0.5).toFixed(1) +
          '. ' +
          tickets(q) +
          (tickets(q) === 1 ? ' ticket. ' : ' tickets. ') +
          sec(q.t) +
          '. ' +
          (q.end || ''),
      );
      draw();
      if (!film || !running) score(sum(), film ? 0 : actions);
    }
    function stop() {
      running = false;
      held = [];
      cmd = 4;
      clock = 0;
      id = null;
    }
    function restore() {
      stop();
      film = false;
      spark = 0;
      f = trays[s.page];
      log = s.logs[s.page];
      q = replay(f, log);
      if (!q) {
        log = s.logs[s.page] = [];
        q = start(f);
      }
      trace = [];
      replay(f, s.best[s.page], trace);
      update();
    }
    function reset() {
      s.logs[s.page] = [];
      restore();
    }
    function change(d) {
      s.page = (s.page + d + 10) % 10;
      restore();
    }
    function toggle() {
      if (film) {
        restore();
        return;
      }
      if (q.end) {
        reset();
        return;
      }
      if (running) stop();
      else running = true;
      update();
    }
    function tick() {
      const old = q.mask;
      if (film) q = trace[q.t];
      else {
        q = next(f, q, cmd);
        log.push(cmd);
      }
      if (q.end) {
        stop();
        if (q.end === 'Paid') {
          spark = 1.6;
          if (
            !film &&
            (value(f, q) > grades[s.page] ||
              (value(f, q) === grades[s.page] && log.length < trace.length))
          ) {
            s.best[s.page] = log.slice();
            grades[s.page] = value(f, q);
            trace = [];
            replay(f, log, trace);
          }
        }
      }
      if (q.end || q.mask !== old || q.t % 3 === 0) update(Number(!!q.end || q.mask !== old));
      else draw();
    }
    function steer(k) {
      if (film || q.end) return;
      cmd = k;
      if (running) return;
      running = true;
      update();
    }
    const arrows = ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'];
    function direct() {
      const [l, r, u, d] = arrows.map((k) => Number(held.includes(k)));
      return stick(r - l, d - u);
    }
    const pause = button('Roll', toggle);
    const back = button('Rewind 2s', () => {
      log.splice(Math.max(0, log.length - 2 * hz));
      restore();
    });
    const slow = button('Half speed', () => {
      s.slow = !s.slow;
      update();
    });
    const watch = button('Watch best', () => {
      stop();
      film = running = true;
      q = start(f);
      update();
    });
    const ghost = button('Show ghost', () => {
      s.ghost = !s.ghost;
      update();
    });
    button('Reset tray', reset);
    button('Previous', () => change(-1));
    button('Next tray', () => change(1));
    hotkeys({
      ...Object.fromEntries(
        arrows.map((k) => [
          k,
          () => {
            if (q.end || film || held.includes(k)) return;
            held.push(k);
            steer(direct());
          },
        ]),
      ),
      p: toggle,
      ' ': toggle,
      r: reset,
      n: () => change(1),
      j: () => change(-1),
      u: () => back.click(),
      m: () => slow.click(),
      g: () => ghost.click(),
      v: () => watch.click(),
    });
    document.addEventListener('keyup', (e) => {
      if (!held.includes(e.key)) return;
      held = held.filter((k) => k !== e.key);
      cmd = direct();
    });
    function suspend() {
      if (running && !film) {
        stop();
        update();
      }
    }
    window.addEventListener('blur', suspend);
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) suspend();
    });
    window.addEventListener('pagehide', suspend);
    function tap(e) {
      const [x, y] = point(e);
      held = [];
      steer(target((x - 28) * 4, (y - 62) * 4));
    }
    let id = null;
    c.onpointerdown = (e) => {
      if (film || q.end) return;
      id = e.pointerId;
      c.setPointerCapture?.(id);
      tap(e);
    };
    c.onpointermove = (e) => {
      if (id !== null && id === e.pointerId && !film && !q.end) tap(e);
    };
    c.onpointerup =
      c.onpointercancel =
      c.onlostpointercapture =
        () => {
          id = null;
        };
    guide(
      'Tap a destination or drag to tilt toward your finger. Walls block the coin. Hold arrows to steer manually and release to brake. Drop into the green slot for 10 points, take three tickets for 4 each and finish within the gold time for 3 more. Each tray closes after two minutes. P pauses, M slows play without affecting scoring, U rewinds and R restarts this tray. V watches your best run, G races its ghost. J/N change trays. Reach 250 for the perfect arcade.',
    );
    restore();
    loop((dt) => {
      if (running) {
        clock += dt * hz * (s.slow ? 0.5 : 1);
        while (clock >= 1 && running) {
          clock--;
          tick();
        }
      } else if (spark > 0) {
        spark = Math.max(0, spark - dt);
        draw();
      }
    });
  }
  if (typeof module !== 'undefined')
    module.exports = { quarter, trays, next, start, replay, value, stick, target, aim, piston };
  else root.Cabinets.games.quarter = quarter;
})(globalThis);
