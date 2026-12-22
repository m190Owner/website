(function (root) {
  'use strict';
  const tables = [
    ['Night school', 4, '..b.b../.ob.bo./..b.b../..*.*../.b...b./...o...'],
    ['Bell tower', 4, '..b.b../.o.*.o./b..b..b/.b.*.b./..o.o../.b.o.b.'],
    ['Fork', 4, '..***../.b...b./.o.s.o./..b.b../b..*..b/o.bob.o'],
    ['Rain gauge', 5, '...s.../.o.b.o./.x.b.x./..obo../.*...*./o.b*b.o'],
    ['Two rivers', 4, '.bb.bb./o.x.x.o/.b.o.b./.o.x.o./..s.s../*o...o*'],
    ['Hearth', 5, '...*.../..*o*../.bo.ob./.x.s.x./o.b*b.o/.ox.xo.'],
    ['Asteroid', 5, '..o.o../*x...x*/.b*s*b./.o...o./*.obo.*/o..x..o'],
    ['Glass harp', 4, '.o.s.o./..x.x../.b.o.b./o*.*.*o/.xs.sx./o.obo.o'],
    ['Snow line', 4, '..***../.o.x.o./*..o..*/.oxsxo./o..b..o/.o.*.o.'],
    ['Blackout', 5, '.o***o./o.xsx.o/.bo.ob./o*.x.*o/.xosox./o..*..o'],
    ['Sun flare', 6, 'o..*..o/.o.x.o./o.o.o.o/.x*s*x./oo.o.oo/o.xox.o'],
    ['Storm vault', 6, 'oo.*.oo/.xosox./o.*o*.o/.o.x.o./o.o*o.o/oxosoxo'],
  ].map(([name, shots, map]) => {
    const pins = [];
    map.split('/').forEach((row, j) =>
      [...row].forEach((kind, i) => {
        if (kind !== '.')
          pins.push({
            kind,
            x: 68 + i * 84,
            y: 103 + 62 * j,
            r: kind === '*' ? 24 : kind === 'o' ? 17 : 14,
          });
      }),
    );
    return { name, shots, pins };
  });
  function start(page) {
    const { pins, shots } = tables[page];
    return { pins, shots, lit: [], left: pins.filter((p) => p.kind === 'o').length, points: 0, turn: 0 };
  }
  const par = [2, 2, 2, 3, 3, 3, 2, 3, 3, 4, 5, 4];
  const rad = 10,
    tick = 1 / 120;
  function launch(state, angle) {
    const t = (angle * Math.PI) / 180;
    return {
      ...state,
      lit: state.lit.slice(),
      shots: state.shots - 1,
      turn: state.turn + 1,
      balls: [
        {
          x: 320,
          y: 35,
          vx: Math.round(470000 * Math.sin(t)) / 1000,
          vy: Math.round(470000 * Math.cos(t)) / 1000,
        },
      ],
      age: 0,
      chain: 0,
      events: [],
    };
  }
  function strike(f, k) {
    const { pins, lit } = f;
    const p = pins[k];
    if (lit.includes(k)) return;
    lit.push(k);
    f.chain++;
    if (p.kind === 'o') f.left--;
    f.points += (p.kind === 'o' ? 100 : 20) * Math.min(6, f.chain);
    if (p.kind === 'b')
      pins.forEach((q, i) => {
        if (lit.includes(i) || !['o', 'b'].includes(q.kind) || Math.hypot(p.x - q.x, p.y - q.y) > 94)
          return;
        f.events.push({ from: p, to: q, t: f.age });
        strike(f, i);
      });
  }
  function advance(f) {
    f.age++;
    const born = [];
    for (const b of f.balls) {
      b.vy += 610 * tick;
      b.x += b.vx * tick;
      b.y += b.vy * tick;
      if (b.x < 22 || b.x > 618) {
        b.x = Math.max(22, Math.min(618, b.x));
        b.vx *= -0.91;
      }
      if (b.y < 19) {
        b.y = 19;
        b.vy = Math.abs(b.vy) * 0.8;
      }
      for (let k = 0; k < f.pins.length; k++) {
        const p = f.pins[k];
        if (f.lit.includes(k)) continue;
        const dx = b.x - p.x,
          dy = b.y - p.y,
          d = Math.sqrt(dx * dx + dy * dy);
        if (d >= rad + p.r) continue;
        const nx = dx / d,
          ny = dy / d,
          impact = nx * b.vx + ny * b.vy;
        b.x = p.x + nx * (rad + p.r);
        b.y = p.y + ny * (rad + p.r);
        if (impact >= 0) continue;
        f.events.push({ from: p, t: f.age });
        if (p.kind === 'x') {
          b.dead = true;
          break;
        }
        if (p.kind !== '*') strike(f, k);
        const bounce = p.kind === '*' ? 1.14 : 0.81;
        b.vx -= nx * (1 + bounce) * impact;
        b.vy -= ny * (1 + bounce) * impact;
        // Kick a vertical rebound sideways so the ball cannot sit on a bumper.
        if (p.kind === '*' && Math.abs(b.vx) < 24) b.vx = b.x <= 320 ? 85 : -85;
        const speed = Math.sqrt(b.vx * b.vx + b.vy * b.vy);
        if (speed > 770) {
          b.vx *= 770 / speed;
          b.vy *= 770 / speed;
        }
        if (p.kind === 's') {
          born.push({ x: b.x, y: b.y, vx: 340, vy: 160 }, { x: b.x, y: b.y, vx: -340, vy: 160 });
        }
      }
    }
    f.balls = f.balls.filter((b) => !b.dead && b.y < 512).concat(born);
    return !!f.balls.length && f.age < 840 && !!f.left;
  }
  function finish(f) {
    return { pins: f.pins, lit: f.lit, shots: f.shots, left: f.left, points: f.points, turn: f.turn };
  }
  function simulate(state, angle) {
    const f = launch(state, angle);
    while (advance(f)) {}
    return finish(f);
  }
  function replay(page, log) {
    let v = start(page);
    for (const angle of log) {
      if (!v.shots || !v.left) break;
      v = simulate(v, angle);
    }
    return v;
  }
  function spark({ s, canvas, score, say, metrics, guide, button, hotkeys, loop }) {
    const { c, point, dot, line, text, bg, rect, ctx } = canvas(
      'Storm table. Aim from the top and charge all orange lanterns.',
      640,
      518,
    );
    const sun = '#ffc069',
      blue = '#69eaff',
      mint = '#8affb4',
      red = '#ff6c89',
      purple = '#b793ff',
      dark = '#101129',
      white = '#fffbea';
    let state,
      f = null,
      marks = [],
      debt = 0,
      film = null,
      angle,
      time = 0,
      tail = [],
      paused = false;
    const fireBtn = button('Fire', fire),
      minus = button('−1°', () => aim(angle - 1)),
      plus = button('+1°', () => aim(angle + 1)),
      pauseBtn = button('Pause', pause),
      traceBtn = button('Trace', trace),
      retry = button('Retry', reset),
      watch = button('Best run', show);
    button('‹ Table', () => load(-1));
    button('Table ›', () => load(1));
    function ring(x, y, r, col, width) {
      ctx.beginPath();
      ctx.strokeStyle = col;
      ctx.lineWidth = width;
      ctx.arc(x, y, r, 0, 2 * Math.PI);
      ctx.stroke();
    }
    function draw() {
      const v = f || state;
      bg('#14132f');
      for (let x = 4; x < 640; x += 42) line(x, 0, x, 480, '#66669922', 1);
      for (let y = 0; y < 480; y += 31) line(0, y, 640, y, '#66669922', 1);
      for (const x of [8, 632]) {
        line(x, 8, x, 475, '#514e9a', 9);
        line(x, 8, x, 475, blue, 2);
      }
      const remain = v.pins.filter((p, i) => !v.lit.includes(i));
      for (const p of remain)
        if (p.kind === 'b')
          for (const q of remain)
            if (
              (q.kind === 'o' || (q.kind === 'b' && q.x + q.y > p.x + p.y)) &&
              Math.hypot(p.x - q.x, p.y - q.y) <= 94
            )
              line(p.x, p.y, q.x, q.y, '#57dfff7d', 3);
      for (const { x, y, r, kind } of remain) {
        const col = { o: sun, b: blue, s: mint, x: red, '*': purple }[kind];
        dot(x, y, r + 5, col + '23');
        dot(x, y, r, dark);
        ring(x, y, r, col, 3);
        if (kind === 'o') {
          dot(x, y, 11, sun);
          dot(x - 3, y - 4, 4, white);
        } else if (kind === '*') {
          ring(x, y, 15, col, 4);
          dot(x, y, 6, white);
        } else if (kind === 'b') {
          line(x + 5, y - 9, x - 4, y + 1, blue, 4);
          line(x - 4, y, x + 5, y, blue, 4);
          line(x + 4, y - 1, x - 4, y + 9, blue, 4);
        } else text(kind === 'x' ? '×' : '3', x, y, 23, col);
      }
      if (!f && state.left && state.shots) for (const [x, y] of marks) dot(x, y, 3, '#ffffffe0');
      const t = (angle * Math.PI) / 180;
      line(320, 35, 320 + Math.sin(t) * 34, 35 + Math.cos(t) * 34, blue, 15);
      dot(320, 35, 21, '#55578f');
      dot(320, 35, 13, white);
      text(angle + '°', 30, 36, 25, white, 'left');
      text(film ? 'REPLAY' : 'PAR ' + par[s.page], 610, 36, 24, sun, 'right');
      if (f) {
        for (const { from: p, to: q, t } of f.events) {
          const dt = f.age - t;
          if (dt >= 42) continue;
          if (q && dt < 24) {
            const x = (p.x + q.x) / 2 + Math.sin(dt) * 7,
              y = (p.y + q.y) / 2 + Math.cos(dt) * 7;
            line(p.x, p.y, x, y, white, 4);
            line(x, y, q.x, q.y, blue, 4);
          }
          ring(p.x, p.y, p.r + dt * 0.75, p.kind === 'o' ? sun : blue, Math.max(0.2, 4 - dt / 11));
        }
        tail.forEach((set, i) => set.forEach(([x, y]) => dot(x, y, 1 + i * 0.65, '#8afaff65')));
        for (const b of f.balls) {
          dot(b.x, b.y, 15, '#88eaff50');
          dot(b.x, b.y, rad, white);
        }
      }
      rect(0, 478, 640, 40, '#0d1024');
      text('● Lamp', 75, 499, 21, sun);
      text('ϟ Link', 199, 499, 21, blue);
      text('◎ Kick', 320, 499, 21, purple);
      text('3 Split', 447, 499, 21, mint);
      text('× Drain', 572, 499, 21, red);
      if (paused || (!f && (!v.shots || !v.left))) {
        rect(90, 177, 460, 125, '#0d1024f5');
        text(
          paused
            ? 'PAUSED'
            : v.left
              ? 'OUT OF SPARKS'
              : v.turn <= par[s.page]
                ? '★ GOLD CIRCUIT'
                : 'POWER RESTORED',
          320,
          217,
          32,
          v.left ? white : sun,
        );
        text(
          paused
            ? 'Resume when ready'
            : v.left
              ? v.left + ' left · Retry'
              : 'Table › for the next storm',
          320,
          267,
          23,
          mint,
        );
      }
    }
    function preview() {
      marks = [];
      if (!state.left || !state.shots) return;
      const sim = launch(state, angle);
      for (let i = 0; i < (s.trace ? 135 : 51); i++) {
        if (!advance(sim)) break;
        if (i % 4 === 0) for (const b of sim.balls) marks.push([b.x, b.y]);
      }
    }
    function display() {
      const v = f || state,
        j = s.page,
        total = s.records.filter((r) => r.length).length;
      metrics(
        ['Table', j + 1 + ' · ' + tables[j].name],
        ['Lamps left', v.left],
        ['Shots', v.shots],
        ['Charge', v.points + (f ? ' ×' + Math.min(6, Math.max(1, f.chain)) : '')],
      );
      fireBtn.disabled = minus.disabled = plus.disabled = !!f || !v.left || !v.shots;
      pauseBtn.disabled = !f;
      pauseBtn.textContent = paused ? 'Resume' : 'Pause';
      watch.disabled = !s.records[j].length || !!f;
      traceBtn.textContent = s.trace ? 'Long trace' : 'Short trace';
      retry.textContent = film ? 'Exit replay' : 'Retry';
      const run = s.records[j];
      say(
        film
          ? 'Best run replay. Exit replay returns to your table.'
          : !v.left
            ? 'Grid lit in ' +
              v.turn +
              (v.turn === 1 ? ' shot. ' : ' shots. ') +
              total +
              '/12 clear · ' +
              s.records.filter((r, i) => r.length && r.length <= par[i]).length +
              ' gold.'
            : f
              ? 'Each hit increases the multiplier. Blue pegs discharge along their links.'
              : !v.shots
                ? 'Try another angle. Aim for linked blue pegs or a green splitter.'
                : 'Tap or drag to aim, then Fire. Clear every orange lamp.' +
                  (run.length
                    ? ' Best ' +
                      run.length +
                      (run.length === 1 ? ' shot · ' : ' shots · ') +
                      replay(j, run).points +
                      ' charge.'
                    : ''),
      );
      draw();
    }
    function save(action = 0) {
      score(s.records.filter((r) => r.length).length, action);
    }
    function aim(v) {
      if (f || !state.shots || !state.left) return;
      angle = Math.max(-65, Math.min(65, Math.round(v)));
      s.angles[s.page] = angle;
      preview();
      draw();
      save();
    }
    function trace() {
      s.trace = !s.trace;
      preview();
      display();
      save();
    }
    function load(d) {
      s.page = (s.page + 12 + d) % 12;
      paused = false;
      film = null;
      f = null;
      tail = [];
      debt = 0;
      angle = s.angles[s.page];
      state = replay(s.page, s.logs[s.page]);
      preview();
      display();
      save();
    }
    function reset() {
      if (!film) s.logs[s.page] = [];
      load(0);
    }
    function pause() {
      if (f) {
        paused = !paused;
        display();
      }
    }
    function fire() {
      if (f || !state.shots || !state.left) return;
      tail = [];
      debt = 0;
      f = launch(state, angle);
      display();
    }
    function show() {
      if (f || !s.records[s.page].length) return;
      film = s.records[s.page].slice();
      state = start(s.page);
      angle = film.shift();
      fire();
    }
    function landed() {
      state = finish(f);
      f = null;
      if (film) {
        if (film.length && state.left && state.shots) {
          angle = film.shift();
          fire();
          return;
        }
        load(0);
        say('Replay finished. Your own run is back on the table.');
        return;
      }
      const j = s.page,
        log = s.logs[j],
        best = s.records[j];
      log.push(angle);
      if (
        !state.left &&
        (!best.length ||
          log.length < best.length ||
          (log.length === best.length && state.points > replay(j, best).points))
      )
        s.records[j] = log.slice();
      save(1);
      preview();
      display();
    }
    for (const [j, record] of s.records.entries()) {
      if (!record.length) continue;
      const outcome = replay(j, record);
      if (outcome.left || outcome.turn !== record.length) s.records[j] = [];
    }
    loop((dt) => {
      if (!f || paused) return;
      debt += dt;
      time += dt;
      while (f && debt >= tick) {
        debt -= tick;
        if (!advance(f)) {
          landed();
          return;
        }
        if (f.age % 2 === 0) {
          tail.push(f.balls.map((b) => [b.x, b.y]));
          if (tail.length > 11) tail.shift();
        }
      }
      if (time > 0.08) {
        display();
        time = 0;
      } else draw();
    });
    function target(e) {
      const [x, y] = point(e);
      aim((Math.atan2(x - 320, Math.max(1, y - 35)) * 180) / Math.PI);
    }
    c.onpointerdown = (e) => {
      c.setPointerCapture?.(e.pointerId);
      target(e);
    };
    c.onpointermove = (e) => {
      if (e.buttons === 1) target(e);
    };
    hotkeys({
      ArrowLeft: () => aim(angle - 1),
      ArrowRight: () => aim(angle + 1),
      a: () => aim(angle - 5),
      d: () => aim(angle + 5),
      x: fire,
      ' ': fire,
      r: reset,
      p: pause,
      t: trace,
      b: show,
      n: () => load(1),
    });
    guide(
      'Aim by touching the table, or use A and D for 5° and arrows for 1°. X fires. Charge the orange lamps in as few shots as possible. Blue links cascade, purple rings bounce harder, green 3 pegs split a spark into three and red drains swallow it. T switches the forecast length, P pauses. Meet par for gold. Ties favor higher charge. B replays your record. Shots save on landing. A spark lasts up to seven seconds.',
    );
    load(0);
  }
  if (typeof module !== 'undefined')
    module.exports = { spark, start, par, launch, advance, simulate, replay, tables };
  else root.Cabinets.games.spark = spark;
})(globalThis);
