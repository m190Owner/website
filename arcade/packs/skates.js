(function (root) {
  'use strict';
  const W = 11,
    H = 7,
    dirs = [1, W, -1, -W];
  const fields = [
    [
      'Roll out',
      [6],
      0,
      [
        '...........',
        '.S...1...2.',
        '...#####...',
        '...#...#...',
        '...#####...',
        '.X...4...3.',
        '...........',
      ],
    ],
    [
      'Switchback',
      [4],
      0,
      [
        '...#...#...',
        '.S...2...X.',
        '##.#.#.#.##',
        '...#.1.#...',
        '.###...###.',
        '.3.......4.',
        '...#####...',
      ],
    ],
    [
      'Velvet rope',
      [4, 7],
      1,
      [
        '.....3.....',
        '.###...###.',
        '...#.#.#...',
        'X.2..S..1.4',
        '...#.#.#...',
        '.###...###.',
        '...........',
      ],
    ],
    [
      'Box seats',
      [4, 6],
      1,
      [
        '..1.....2..',
        '.#.#.##..#.',
        '.#.#..#.##.',
        'S..#.3#...X',
        '##.#..#..#.',
        '...##.#.##.',
        '.4.......5.',
      ],
    ],
    [
      'Battery park',
      [4, 7],
      0,
      [
        '.1.#...#.4.',
        '#..#.3.#..#',
        '...##.##...',
        'S.*...*...X',
        '...##.##...',
        '#..#.5.#..#',
        '.2.#...#.6.',
      ],
    ],
    [
      'Hourglass',
      [3, 6],
      1,
      [
        '..3.....4..',
        '.#.#####.#.',
        'S..#...#..X',
        '.#...1...#.',
        '...#.#.#...',
        '.#.#.2.#.#.',
        '..6..*..5..',
      ],
    ],
    [
      'Five points',
      [4, 7, 10],
      0,
      [
        '3....#....2',
        '.###.*.###.',
        '...#...#...',
        '.#...1...#.',
        '...#.#.#...',
        '.#.#.S.#.#.',
        '4..*...5..X',
      ],
    ],
    [
      'Dead end disco',
      [3, 5, 8],
      1,
      [
        '...#..2#.*5',
        '.#.#.#.#..#',
        '.#...*.....',
        'S..#1#.#..X',
        '.#.#...#.#.',
        '.#.###.#.#.',
        '3.*#4..#.*6',
      ],
    ],
    [
      'Crossfade',
      [4, 6, 9],
      0,
      [
        '1..#3..#..5',
        '.#.#.#.#.#.',
        '...*.#.*...',
        '##.#.S.#.##',
        '...*.#.*...',
        '.#.#.#.#.#.',
        '6..#..2#4.X',
      ],
    ],
    [
      'Closing time',
      [3, 4, 7, 10],
      1,
      [
        '4..#.1.#..3',
        '##.#.#.#.##',
        '...*...*...',
        'S.#.2*6.#.X',
        '...*...*...',
        '#..#.#.#..#',
        '5..#...#..7',
      ],
    ],
  ].map(([name, delays, charge, rows]) => {
    const cells = rows.join('');
    const goals = Array.from(cells.match(/[1-9]/g))
      .sort()
      .map((c) => cells.indexOf(c));
    goals.push(cells.indexOf('X'));
    return { name, delays, charge, cells, goals, start: cells.indexOf('S') };
  });
  const start = (f) => ({ trail: [f.start], hits: 0, charge: f.charge, used: [], end: '', spent: 0 });
  const at = (r, lag = 0) => r.trail[r.trail.length - 1 - lag];
  function dest(f, p, d) {
    const q = p + dirs[d];
    return q < 0 || q >= W * H || Math.abs((p % W) - (q % W)) > 1 || f.cells[q] === '#' ? p : q;
  }
  function step(f, r, cmd) {
    if (r.end) return r;
    const p = at(r),
      q = dest(f, p, cmd % 4),
      phase = cmd >= 4 && r.charge > 0;
    const caught =
      !phase &&
      f.delays.some((lag) => at(r, lag - 1) === q || (at(r, lag) === q && at(r, lag - 1) === p));
    const pickup = !caught && f.cells[q] === '*' && !r.used.includes(q);
    const hits = r.hits + Number(!caught && q === f.goals[r.hits]);
    const end = caught ? 'tag' : hits === f.goals.length ? 'win' : r.trail.length >= 120 ? 'time' : '';
    return {
      trail: [...r.trail, q],
      hits,
      charge: r.charge - Number(phase) + Number(pickup),
      used: pickup ? [...r.used, q] : r.used,
      end,
      spent: r.spent + Number(phase),
    };
  }
  function replay(f, log) {
    let r = start(f);
    for (const cmd of log) {
      r = step(f, r, cmd);
      if (r.end) break;
    }
    return r;
  }
  const par = [20, 36, 37, 48, 56, 48, 40, 66, 78, 70];
  function skates(u) {
    const { s, canvas, button, stage, el, metrics, say, guide, score, hotkeys, loop } = u;
    const { c, point, bg, text, rect, dot, line } = canvas(
      'Shadow rink. Tap a direction relative to the skater, or use the arrows. Collect numbers in order then X.',
      748,
      526,
    );
    const mint = '#69fff3',
      rose = '#ff708e',
      white = '#fff9ef',
      gold = '#ffdb75',
      ink = '#111326',
      blue = '#80b3ff',
      lilac = '#cfa1ff';
    const speeds = [0, 0.48, 0.26],
      labels = ['Plan', 'Cruise', 'Rush'],
      arrows = ['→', '↓', '←', '↑'];
    const X = (p) => 54 + (p % W) * 64,
      Y = (p) => 66 + 64 * Math.floor(p / W);
    let f,
      r,
      dir,
      timer,
      since,
      queue = [],
      playing = false,
      review = false,
      armed = false,
      elapsed = 0,
      bloom = 0,
      burst = -1,
      origin = null;
    const slot = () => s.page + 10 * s.speed,
      log = () => s.logs[slot()],
      record = () => s.best[slot() - 10];
    // Rebuild records from inputs. Partial or trailing moves cannot earn a rink.
    s.best.forEach((moves, i) => {
      if (!moves.length) return;
      const run = replay(fields[i % 10], moves);
      if (run.end !== 'win' || run.trail.length !== moves.length + 1) moves.length = 0;
    });
    function drawBeat() {
      const progress = elapsed / (review ? 0.29 : speeds[s.speed]);
      rect(22, 476, 704, 7, '#283556');
      rect(22, 476, 704 * progress, 7, progress > 0.75 ? gold : blue);
    }
    function draw() {
      bg(ink);
      text(s.page + 1 + ' · ' + f.name, 20, 17, 24, white, 'left');
      text(
        (review
          ? 'Replay'
          : r.end === 'win'
            ? 'Clear'
            : r.end
              ? r.end === 'tag'
                ? 'Tagged'
                : 'Time up'
              : playing
                ? 'Skating'
                : !s.speed
                  ? 'Practice'
                  : log().length
                    ? 'Paused'
                    : 'Ready') +
          ' · ' +
          labels[s.speed] +
          ' · ' +
          (r.trail.length - 1) +
          '/120',
        728,
        17,
        22,
        mint,
        'right',
      );
      for (let p = 0; p < W * H; p++) {
        const x = X(p),
          y = Y(p),
          ch = f.cells[p];
        if (ch === '#') {
          rect(x - 31, y - 31, 62, 62, '#614aa5');
          rect(x - 29, y - 28, 58, 46, '#a080da');
          rect(x - 25, y - 24, 50, 38, '#54478f');
          line(x - 19, y - 15, x - 10, y - 15, white, 4);
          continue;
        }
        rect(x - 31, y - 31, 62, 62, p % 2 ? '#283556' : '#233052');
        dot(x, y, 2, '#69799b');
        if (ch === '*' && !r.used.includes(p)) {
          dot(x, y, 20, '#0d5e77');
          for (let i = 0; i < 4; i++) {
            const a = (i * Math.PI) / 2;
            line(x, y, x + Math.cos(a) * 13, y + Math.sin(a) * 13, mint, 7);
          }
        }
      }
      const here = at(r);
      for (let j = 1; j <= Math.min(10, r.trail.length - 1); j++) {
        const a = at(r, j - 1),
          b = at(r, j);
        line(X(a), Y(a), X(b), Y(b), j > 4 ? '#6277ae' : '#86c4df', 5);
      }
      f.goals.forEach((p, i) => {
        const x = X(p),
          y = Y(p),
          live = i === r.hits;
        if (i < r.hits) {
          dot(x, y, 7, '#67c7c4');
          return;
        }
        dot(x, y, live ? 26 : 19, live ? gold : '#526187');
        if (live) dot(x, y, 22, '#6b4826');
        text(f.cells[p], x, y + 1, live ? 33 : 25, live ? gold : white);
      });
      function skate(p, col, look, shadow) {
        const x = X(p),
          y = Y(p);
        dot(x, y - 3, 21, ink);
        dot(x, y - 3, 18, col);
        rect(x - 14, y - 9, 28, 12, ink);
        for (const k of [-1, 1]) rect(x + k * 6 - 2, y - 7, 5, 8, white);
        rect(x - 15, y + 10, 30, 8, col);
        if (shadow) {
          for (const k of [-1, 0, 1]) dot(x + k * 11, y + 17, 5, col);
        } else {
          line(x - 19, y + 19, x + 19, y + 19, white, 5);
          for (const k of [-1, 1]) dot(x + k * 11, y + 24, 5, col);
          if (look >= 0) {
            const a = (look * Math.PI) / 2;
            dot(x + Math.cos(a) * 25, y + Math.sin(a) * 25, 8, white);
          }
        }
      }
      for (const delay of f.delays) {
        const p = at(r, delay),
          q = at(r, delay - 1);
        if (p !== undefined) skate(p, rose, -1, true);
        if (q !== undefined) {
          const x = X(q),
            y = Y(q);
          for (const k of [-1, 1])
            for (const j of [-1, 1]) {
              line(x + k * 28, y + j * 28, x + k * 15, y + j * 28, rose, 5);
              line(x + k * 28, y + j * 28, x + k * 28, y + j * 15, rose, 5);
            }
        }
      }
      if (armed || r.end === 'tag') dot(X(here), Y(here), 31, armed ? lilac : rose);
      skate(here, armed ? lilac : mint, queue[0] ?? dir, false);
      if (bloom > 0) {
        for (let i = 0; i < 10; i++) {
          const d = (1 - bloom) * 38 + 16,
            a = (i * Math.PI) / 5;
          dot(X(burst) + d * Math.cos(a), Y(burst) + d * Math.sin(a), bloom * 6, gold);
        }
      }
      const best = s.speed ? record().length : 0;
      text('Shadows +' + f.delays.join(' / +'), 20, 502, 21, rose, 'left');
      text('Gold ≤ ' + par[s.page], 427, 502, 21, gold);
      text('Best ' + (best || '–'), 726, 502, 21, white, 'right');
      if (playing || review) drawBeat();
    }
    function update(actions = 0) {
      const wins = fields.filter((_, i) => s.best[i].length || s.best[i + 10].length).length;
      const target = f.cells[f.goals[r.hits]] || '✓';
      metrics(
        ['Find', target],
        ['Phase', r.charge + (armed ? ' ON' : '')],
        ['Turns', queue.map((d) => arrows[d]).join(' ') || arrows[dir] || '–'],
        ['Cleared', wins + '/10'],
      );
      phase.disabled = review || !!r.end || !r.charge;
      phase.setAttribute('aria-pressed', armed);
      pause.disabled = !!r.end || !s.speed || dir < 0 || review;
      pause.hidden = !s.speed;
      pause.textContent = playing ? 'Pause' : 'Resume';
      speed.textContent = 'Pace · ' + labels[s.speed];
      watch.disabled = !s.speed || !record().length;
      watch.textContent = review ? 'Back to run' : 'Best replay';
      undo.disabled = !!s.speed || !log().length;
      undo.hidden = !!s.speed;
      retry.disabled = review || !log().length;
      for (const b of pad.children) if (b !== phase) b.disabled = review || !!r.end;
      say(
        review
          ? 'Your best ' + labels[s.speed] + ' run · ' + record().length + ' beats.'
          : r.end === 'win'
            ? s.speed
              ? (log().length <= par[s.page] ? 'Gold! ' : 'Rink clear! ') +
                log().length +
                ' beats. Try the next rink.'
              : 'Practice complete. Change pace to skate for credit.'
            : r.end === 'tag'
              ? 'Tagged! Avoid red corners and head-on swaps. Retry or study this rink in Plan.'
              : r.end
                ? 'Time is up. Finish in 120 beats.'
                : !s.speed
                  ? 'Plan · One move per tap. Undo freely. Practice has its own save.'
                  : !playing
                    ? 'Steer to skate. Take numbers in order, then X. Red corners show the next shadow step.'
                    : armed
                      ? 'Phase armed for the next beat.'
                      : dest(f, at(r), dir) === at(r) && !queue.length
                        ? 'Turn now! A wall stops you, but your shadows keep moving.'
                        : 'Next ' +
                          target +
                          ' · Dodge red corners and head-on swaps. Cyan + gives one phase.',
      );
      draw();
      score(wins, actions);
    }
    // A slow display can drop frames. Keep one timer per beat and never
    // catch up by charging several moves before the player can steer.
    function scheduleBeat() {
      window.clearTimeout?.(timer);
      since = performance.now();
      elapsed = 0;
      timer = window.setTimeout?.(advanceBeat, (review ? 0.29 : speeds[s.speed]) * 1000);
    }
    function stop() {
      window.clearTimeout?.(timer);
      playing = armed = false;
      queue = [];
      elapsed = 0;
    }
    function load() {
      stop();
      review = false;
      bloom = 0;
      f = fields[s.page];
      r = replay(f, log());
      log().length = r.trail.length - 1;
      dir = log().length ? log().at(-1) % 4 : -1;
      update();
    }
    function tick(actions = 0) {
      dir = queue.shift() ?? dir;
      if (dir < 0 || r.end) return;
      const cmd = dir + (armed ? 4 : 0);
      armed = false;
      const prev = r;
      r = step(f, r, cmd);
      log().push(cmd);
      if (r.hits > prev.hits || r.used.length > prev.used.length) {
        burst = at(r);
        bloom = 1;
      }
      if (r.end) {
        stop();
        if (r.end === 'win' && s.speed && (!record().length || record().length > log().length))
          s.best[slot() - 10] = log().slice();
      }
      update(actions);
    }
    function turn(d) {
      if (review || r.end) return;
      if (!s.speed) {
        dir = d;
        tick(1);
        return;
      }
      if (!playing) {
        dir = d;
        playing = true;
        scheduleBeat();
      } else if ((queue.at(-1) ?? dir) !== d && queue.length < 2) queue.push(d);
      update(1);
    }
    function hold() {
      if (!s.speed || review || r.end || dir < 0) return;
      if (playing) stop();
      else {
        playing = true;
        scheduleBeat();
      }
      update();
    }
    function suspend() {
      if (playing) {
        stop();
        update();
      } else if (review) load();
    }
    window.addEventListener('blur', suspend);
    if (typeof IntersectionObserver !== 'undefined') {
      new IntersectionObserver(([entry]) => {
        if (!entry.isIntersecting) suspend();
      }).observe(c);
    }
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) suspend();
    });
    const pad = el('div', stage);
    pad.style.cssText = 'display:flex;gap:7px;justify-content:center;flex-wrap:wrap;padding:5px';
    for (const d of [2, 3, 1, 0]) {
      const b = button(arrows[d], () => turn(d), pad);
      b.style.cssText =
        'font-size:23px;min-width:50px;min-height:44px;padding:6px 12px;touch-action:manipulation';
      b.setAttribute('aria-label', ['Right', 'Down', 'Left', 'Up'][d]);
    }
    const phase = button(
      'Phase',
      () => {
        armed = !armed;
        update();
      },
      pad,
    );
    const pause = button('Pause', hold);
    const retry = button('Retry', () => {
      log().length = 0;
      load();
    });
    const speed = button('Pace', () => {
      s.speed = (s.speed + 1) % 3;
      load();
    });
    const undo = button('Undo', () => {
      log().pop();
      load();
    });
    const watch = button('Best replay', () => {
      if (review) {
        load();
        return;
      }
      stop();
      review = true;
      scheduleBeat();
      r = start(f);
      dir = -1;
      bloom = 0;
      update();
    });
    function visit(d) {
      s.page = (s.page + d + 10) % 10;
      load();
    }
    button('Previous', () => visit(-1));
    button('Next rink', () => visit(1));
    hotkeys({
      ArrowRight: () => turn(0),
      ArrowDown: () => turn(1),
      ArrowLeft: () => turn(2),
      ArrowUp: () => turn(3),
      w: () => turn(3),
      a: () => turn(2),
      s: () => turn(1),
      d: () => turn(0),
      x: () => phase.click(),
      ' ': () => phase.click(),
      p: hold,
      r: () => retry.click(),
      t: () => speed.click(),
      u: () => undo.click(),
      b: () => watch.click(),
      n: () => visit(1),
      j: () => visit(-1),
    });
    c.style.touchAction = 'none';
    c.onpointerdown = (e) => {
      origin = point(e);
      c.setPointerCapture?.(e.pointerId);
    };
    c.onpointercancel = () => {
      origin = null;
    };
    c.onpointerup = (e) => {
      if (!origin) return;
      const [x, y] = point(e);
      let dx = x - origin[0],
        dy = y - origin[1];
      origin = null;
      if (Math.hypot(dx, dy) < 20) {
        dx = x - X(at(r));
        dy = y - Y(at(r));
        if (Math.hypot(dx, dy) < 30) {
          phase.click();
          return;
        }
      }
      turn(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 0 : 2) : dy > 0 ? 1 : 3);
    };
    loop((dt) => {
      if (bloom > 0) {
        bloom = Math.max(0, bloom - dt * 3);
        draw();
      }
      if (!playing && !review) return;
      elapsed = Math.min(review ? 0.29 : speeds[s.speed], (performance.now() - since) / 1000);
      drawBeat();
    });
    function advanceBeat() {
      if (!playing && !review) return;
      if (document.hidden) return suspend();
      scheduleBeat();
      if (review) {
        const cmd = record()[r.trail.length - 1];
        if (cmd === undefined || r.end) {
          load();
          return;
        }
        dir = cmd % 4;
        r = step(f, r, cmd);
        update();
      } else tick();
    }
    guide(
      'Steer with arrows, WASD, taps or swipes. You glide one tile per beat. Queue up to two turns. Take numbers in order, then X. Shadows repeat your moves after the shown delays. Avoid their next tiles and never swap places. Walls stall you. Tap your skater or press X to phase through shadows for one beat. Cyan + refills a charge. P pauses, R retries, B replays your best, N/J switch rinks. T cycles Cruise, Rush and untimed Plan with U to undo. Each pace saves separately. Clear every rink on either timed pace.',
    );
    load();
  }
  if (typeof module !== 'undefined')
    module.exports = { skates, fields, at, step, start, dest, replay, par };
  else root.Cabinets.games.skates = skates;
})(globalThis);
