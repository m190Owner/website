(function (root) {
  'use strict';
  // Distances are in 1/30-second ticks. Vertical coordinates run from 0 to 240.
  // A brake arrests the vertical motion for eight ticks. Land to recharge it.
  const strips = [
    ['Platform one', 48, 'b t b t t b'],
    ['Tunnel lights', 44, 't t b b t b t b'],
    ['Late train', 42, 'b m t m b t b m t'],
    ['Arc lamps', 40, 't m b m t t m b m b'],
    ['Low bridge', 39, 'b l t h b t l b h t'],
    ['Crossing', 38, 'h b l t m b t h b l t'],
    ['Push and pull', 37, 't u b d t l t b u t b'],
    ['Blue district', 36, 'b d t u b h t l b u t d'],
    ['Switch room', 35, 'l t u b d t h b u b d t l'],
    ['Rush hour', 34, 't l b h t d b u t m b h b t'],
    ['Red signal', 33, 'h b u t d b t l b m t h b d t'],
    ['First light', 32, 'u b h t d b m t l b d t h b u t b'],
  ].map(([name, pace, sequence], k) => {
    let at = 0;
    const gates = sequence.split(' ').map((kind, i) => {
      at += pace + (k >= 4 ? [0, -3, 5, 0, 3, -4][(i + k) % 6] : 0);
      const y = { b: 220, t: 20, h: 73, l: 167, m: 120, u: 120, d: 120 }[kind];
      const half = kind === 'b' || kind === 't' ? 66 - k * 2 : 54 - Math.floor(k * 1.2);
      return { at, y, half, kind, drift: kind === 'u' ? -1 : kind === 'd' ? 1 : 0 };
    });
    return { name, pace, gates, end: at + 18 };
  });
  function center(g, t) {
    return g.y + g.drift * Math.min(64, Math.max(-64, (t - g.at) * 2.5));
  }
  function start() {
    return {
      tick: 0,
      y: 228,
      v: 0,
      gravity: 1,
      ready: true,
      brake: 0,
      cleared: 0,
      rings: 0,
      status: '',
    };
  }
  function move(f, r, command) {
    if (r.status || !Number.isInteger(command) || command < 0 || command > 2) return null;
    if (command === 2 && (!r.ready || r.y === 12 || r.y === 228)) return null;
    const a = { ...r, tick: r.tick + 1 };
    if (command === 1) {
      a.gravity *= -1;
      a.brake = 0;
    }
    if (command === 2) {
      a.brake = 8;
      a.ready = false;
      a.v = 0;
    }
    if (a.brake) a.brake--;
    else {
      a.v = Math.max(-16, Math.min(16, a.v + 2 * a.gravity));
      a.y += a.v;
      if (a.y <= 12 || a.y >= 228) {
        a.y = Math.max(12, Math.min(228, a.y));
        a.v = 0;
        a.ready = true;
      }
    }
    // Keep checking for two ticks on either side of the center of the gate.
    const gate = f.gates[r.cleared];
    if (gate && Math.abs(a.tick - gate.at) <= 2) {
      const delta = Math.abs(a.y - center(gate, a.tick));
      if (delta + 12 > gate.half) {
        a.status = 'Hit';
        return a;
      }
      if (a.tick === gate.at && delta <= 23) a.rings++;
      if (a.tick === gate.at + 2) a.cleared++;
    }
    if (a.tick === f.end) a.status = 'Home';
    return a;
  }
  function replay(f, log) {
    let r = start();
    for (const c of log) {
      const n = move(f, r, c);
      if (!n) break;
      r = n;
    }
    return r;
  }
  function stars(f, r) {
    return r.status !== 'Home'
      ? 0
      : r.rings === f.gates.length
        ? 3
        : r.rings >= Math.ceil(f.gates.length * 0.65)
          ? 2
          : 1;
  }
  // Compare coasting and one reversal, with optional braking, to the next exit.
  // Return the safest line that takes the ring, preferring fewer controls on ties.
  function forecast(f, r, commands = []) {
    const g = f.gates[r.cleared],
      end = g ? g.at + 2 : f.end;
    let a = r,
      trail = [];
    for (let t = r.tick + 1; t <= end; t++) {
      const c = commands.find(([tick]) => tick === t);
      a = move(f, a, c ? c[1] : 0);
      if (!a) break;
      trail.push(a);
      if (a.status) break;
    }
    return { r: a, trail };
  }
  function coach(f, r) {
    const g = f.gates[r.cleared];
    if (!g || r.status) return null;
    const limit = g.at + 2;
    let best = null;
    for (let flip = limit; flip >= r.tick; flip--) {
      const path = flip === r.tick ? [] : [[flip, 1]];
      for (let stop = limit; stop >= flip; stop--) {
        const cmds = stop === flip ? path : path.concat([[stop, 2]]);
        const { r: a, trail } = forecast(f, r, cmds);
        if (!a || a.status === 'Hit') continue;
        const margin = Math.min(
          ...trail
            .filter((n) => Math.abs(n.tick - g.at) <= 2)
            .map((n) => g.half - 12 - Math.abs(n.y - center(g, n.tick))),
        );
        const score = 1000 * a.rings + Math.min(margin, 19) - 7 * cmds.length + (a.ready ? 10 : 0);
        if (!best || score > best.score) best = { cmds, score, trail };
      }
    }
    return best;
  }
  function railflip(u) {
    const { s, canvas, metrics, button, guide, say, hotkeys, score, loop } = u;
    const { rect, line, text, dot, c, point, ctx } = canvas(
      'Railflip. Tap the left control to reverse gravity or the right one to brake.',
      760,
      496,
    );
    const ink = '#151b31',
      blue = '#64e0ff',
      green = '#8ff5c3',
      red = '#ff769b',
      sun = '#ffdb78',
      cream = '#fff7e0';
    let f,
      k,
      r,
      log,
      clock = 0,
      running = false,
      watch = false,
      route = null,
      echo = false;
    const x = (t) => 118 + (t - r.tick) * 7;
    const y = (h) => h + 78;
    function vehicle(px, py, a, color, alpha = 1) {
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.translate(px, py);
      ctx.scale(1, a.gravity);
      rect(-18, -10, 33, 18, ink);
      rect(-16, -9, 28, 15, color);
      rect(1, -6, 14, 8, ink);
      rect(6, -5, 5, 5, cream);
      for (let b of [-10, 8]) {
        dot(b, 8, 5, ink);
        dot(b, 8, 3, color);
      }
      if (a.brake) {
        line(-20, -12, -20, 12, sun, 4);
        line(-26, -9, -26, 9, sun, 3);
      } else {
        line(-32, 0, -18, 0, color, 4);
        line(-42, -5, -23, -5, cream, 2);
      }
      ctx.restore();
    }
    function draw() {
      rect(0, 0, 760, 496, ink);
      rect(0, 78, 760, 240, '#282450');
      for (let j = 0; j < 19; j++) {
        const px = ((j * 50 + 950 - r.tick) % 950) - 45,
          h = 38 + ((j * 97) % 110);
        rect(px, 318 - h, 42, h, '#373267');
        for (let i = 0; i < 4; i++) rect(px + 5 + i * 9, 329 - h, 5, 8, i % 2 ? '#9676c4' : '#5f5899');
        dot((193 * j + 7700 - r.tick * 2) % 770, 99 + ((j * 57) % 97), 2, '#b1b3dc');
      }
      for (const cy of [78, 318]) {
        line(0, cy, 760, cy, blue, 5);
        for (let i = 0; i < 26; i++)
          rect(i * 32 - ((r.tick * 7) % 32), cy + (cy === 78 ? -9 : 3), 12, 6, '#446f90');
      }
      text(f.name.toUpperCase(), 16, 24, 24, cream, 'left');
      text(
        watch ? 'BEST RUN' : s.practice ? 'LAB   ×0.5' : 'LIVE   ×1',
        740,
        24,
        22,
        s.practice ? sun : blue,
        'right',
      );
      rect(16, 48, 728, 7, '#534575');
      rect(16, 48, (728 * r.tick) / f.end, 7, green);
      for (const [j, g] of f.gates.entries()) {
        const px = x(g.at);
        if (px < -20 || px > 780) continue;
        const cy = y(center(g, r.tick)),
          a = cy - g.half,
          b = cy + g.half;
        for (const [lo, hi] of [
          [78, a],
          [b, 318],
        ])
          if (hi > lo) {
            rect(px - 8, lo, 16, hi - lo, '#7a355f');
            rect(px - 8, lo, 5, hi - lo, red);
            for (let i = lo + 4; i < hi - 4; i += 16) line(px - 4, i, px + 7, i + 4, red, 3);
          }
        if (j >= r.cleared && g.at >= r.tick) {
          dot(px, cy, 14, sun);
          dot(px, cy, 9, '#302446');
          if (g.drift) text(g.drift > 0 ? '↓' : '↑', px, cy + 1, 17, sun);
        }
      }
      const finish = x(f.end);
      if (finish <= 760)
        for (let j = 0; j < 20; j++)
          for (let i = 0; i < 2; i++)
            rect(finish + 12 * i, 78 + 12 * j, 12, 12, (j + i) % 2 ? ink : cream);
      if (echo && !watch && grades[s.page]) {
        const a = replay(f, s.best[s.page].slice(0, r.tick));
        vehicle(118, y(a.y), a, blue, 0.55);
      }
      if (route) {
        for (const a of route.trail) {
          const cmd = route.cmds.find(([tick]) => a.tick === tick);
          dot(x(a.tick), y(a.y), cmd ? 10 : 3, cmd ? sun : green);
          if (cmd) text(cmd[1] === 1 ? 'F' : 'B', x(a.tick), y(a.y), 16, ink);
        }
      }
      vehicle(118, y(r.y), r, r.status === 'Hit' ? red : green);
      const g = f.gates[r.cleared];
      const hint = route?.cmds.find(([t]) => t > r.tick);
      const label = hint
        ? (hint[1] === 1 ? 'Flip' : 'Brake') + ' in ' + (hint[0] - r.tick) + ' ticks'
        : r.status === 'Hit'
          ? 'HIT   ·   Gate ' + (r.cleared + 1)
          : r.status
            ? 'HOME   ·   ' + r.rings + ' rings'
            : watch
              ? 'REPLAY'
              : g
                ? 'Gate ' + (r.cleared + 1) + ' in ' + Math.max(0, g.at - r.tick) + ' ticks'
                : 'Clear to finish';
      text(label, 18, 351, 22, r.status === 'Hit' ? red : cream, 'left');
      text(
        (r.gravity > 0 ? '↓ Floor' : '↑ Ceiling') +
          '   ·   ' +
          (r.brake
            ? 'Hold ' + r.brake
            : !r.ready
              ? 'Land to recharge'
              : r.y === 12 || r.y === 228
                ? 'Brake in air'
                : 'Brake ready'),
        742,
        351,
        21,
        r.ready ? green : sun,
        'right',
      );
      for (const [i, label] of [
        watch ? '' : r.status ? 'RETRY' : 'FLIP',
        watch ? 'STOP' : running ? 'PAUSE' : 'RUN',
        watch ? '' : r.status ? 'REWIND' : 'BRAKE',
      ].entries()) {
        const a = 12 + i * 248;
        if (!label) continue;
        rect(
          a,
          378,
          236,
          102,
          i === 0 ? green : i === 1 ? blue : !brake.disabled || r.status ? sun : '#846b88',
        );
        text(label, a + 118, 414, 26, ink);
        text(
          i === 0 ? (r.status ? 'R' : 'F') : i === 1 ? 'Space' : r.status ? 'U' : 'B',
          a + 118,
          450,
          20,
          ink,
        );
      }
    }
    const grades = strips.map((f, i) => stars(f, replay(f, s.best[i])));
    const total = () => grades.reduce((a, b) => a + b);
    function update(msg = '', act = 0) {
      metrics(
        ['Tunnel', s.page + 1 + '/12'],
        ['Gates', r.cleared + '/' + f.gates.length],
        ['Rings', r.rings + '/' + f.gates.length],
        ['Stars', total() + '/36'],
      );
      toggle.textContent = watch ? 'Stop replay' : running ? 'Pause' : r.status ? 'Run again' : 'Run';
      flip.disabled = !!(watch || r.status);
      brake.disabled = !!(watch || r.status || !r.ready || r.y === 12 || r.y === 228);
      rewind.disabled = !!watch || !log.length;
      practice.textContent = s.practice ? 'Live mode' : 'Practice';
      tip.disabled = step.disabled = !s.practice || !!(watch || running || r.status);
      record.disabled = !grades[s.page] || watch;
      ghost.disabled = record.disabled;
      ghost.textContent = echo ? 'Hide ghost' : 'Show ghost';
      say(
        msg ||
          (watch
            ? 'Your best live run. Stop replay to return.'
            : r.status === 'Hit'
              ? 'Caught the barrier. Rewind to the previous gate.'
              : r.status === 'Home'
                ? s.practice
                  ? 'Practice complete. Switch to live for stars.'
                  : stars(f, r) + '/3 stars. Pick up every ring for gold.'
                : s.practice
                  ? 'Step one tick, or use Flip and Brake while paused. Coach draws the next gate.'
                  : running
                    ? 'Aim for the gold rings. A brake freezes your height for eight ticks.'
                    : 'Press Run. Flip gravity to dodge pink barriers.'),
      );
      if (!watch) score(total(), act);
      draw();
    }
    function load() {
      f = strips[s.page];
      k = s.page + (s.practice ? 12 : 0);
      log = s.logs[k];
      r = replay(f, log);
      log.length = r.tick;
      clock = 0;
      running = watch = false;
      route = null;
      update();
    }
    function tick(cmd) {
      const a = move(f, r, cmd);
      if (!a) return;
      const onRail = r.y === 12 || r.y === 228;
      if (!watch) log.push(cmd);
      r = a;
      if (route) {
        route.trail.shift();
        const expected = route.cmds.find(([tick]) => tick === r.tick)?.[1] || 0;
        if (r.cleared !== route.gate || cmd !== expected) route = null;
      }
      if (r.status) {
        running = false;
        if (!watch && !s.practice && r.status === 'Home') {
          const prev = replay(f, s.best[k]);
          if (prev.status !== 'Home' || prev.rings < r.rings) {
            s.best[k] = log.slice();
            grades[k] = stars(f, r);
          }
        }
      }
      if (
        r.status ||
        cmd ||
        !running ||
        onRail !== (r.y === 12 || r.y === 228) ||
        r.tick % 10 === 0 ||
        f.gates.some((g) => g.at === r.tick || g.at + 2 === r.tick)
      )
        update('', r.status || cmd ? 1 : 0);
      else draw();
    }
    function control(cmd) {
      if (watch || r.status) return;
      if (!move(f, r, cmd)) return;
      if (!running && !s.practice) running = true;
      tick(cmd);
    }
    function reset() {
      s.logs[k] = [];
      load();
    }
    function run() {
      if (watch) {
        load();
        return;
      }
      if (r.status) reset();
      running = !running;
      clock = 0;
      update();
    }
    function back() {
      const prev = f.gates.filter((g) => g.at + 2 < r.tick).at(-1);
      log.length = prev ? prev.at + 2 : 0;
      load();
    }
    function visit(d) {
      s.page = (s.page + d + 12) % 12;
      load();
    }
    function advise() {
      const plan = coach(f, r);
      if (!plan) {
        update(
          f.gates[r.cleared]
            ? 'No simple line from here. Rewind and try earlier.'
            : 'Coast to the finish.',
        );
        return;
      }
      route = { ...plan, gate: r.cleared };
      const actions = plan.cmds.map(
        ([t, c]) => (c === 1 ? 'flip' : 'brake') + ' on tick ' + (t - r.tick),
      );
      update(
        actions.length
          ? 'From now, ' + actions.join(' and ') + '. The green dots show the route.'
          : 'Coast through this gate.',
      );
    }
    function watchBest() {
      if (!grades[s.page]) return;
      r = start();
      clock = 0;
      running = watch = true;
      route = null;
      update();
    }
    const toggle = button('Run', run),
      flip = button('Flip', () => control(1)),
      brake = button('Brake', () => control(2)),
      rewind = button('Rewind', back);
    const practice = button('Practice', () => {
        s.practice = !s.practice;
        load();
      }),
      step = button('Step', () => tick(0)),
      tip = button('Coach', advise),
      record = button('Replay best', watchBest),
      ghost = button('Show ghost', () => {
        echo = !echo;
        update();
      });
    button('Retry', reset);
    button('Previous', () => visit(-1));
    button('Next tunnel', () => visit(1));
    c.onpointerdown = (e) => {
      const [a, b] = point(e);
      if (b < 375) return;
      if (a < 253) {
        if (r.status && !watch) reset();
        else flip.click();
      } else if (a < 504) run();
      else if (r.status && !watch) back();
      else control(2);
    };
    hotkeys({
      f: () => flip.click(),
      ArrowUp: () => flip.click(),
      b: () => control(2),
      ArrowDown: () => control(2),
      ' ': run,
      p: run,
      u: () => rewind.click(),
      s: () => step.click(),
      h: () => tip.click(),
      r: reset,
      n: () => visit(1),
      m: () => practice.click(),
    });
    guide(
      'Ride the floor or ceiling. Press Space to run or pause and F to reverse gravity. B stops vertical motion for eight ticks. Flip to release early. Land on either rail to recharge. Pass every gate, collecting gold rings for extra stars. Arrow rings move. U rewinds to the last cleared gate. In Practice, use S to step and H for a route suggestion. Practice saves separately. Your best live run becomes a blue ghost.',
    );
    load();
    loop((dt) => {
      if (!running) return;
      clock += dt * (s.practice && !watch ? 15 : 30);
      while (clock >= 1 && running) {
        clock--;
        const cmd = watch ? s.best[s.page][r.tick] : 0;
        if (watch && (cmd === undefined || !move(f, r, cmd))) {
          load();
          break;
        }
        tick(cmd);
      }
    });
  }
  if (typeof module !== 'undefined')
    module.exports = { railflip, strips, start, center, move, replay, stars, forecast, coach };
  else root.Cabinets.games.railflip = railflip;
})(globalThis);
