(function (root) {
  'use strict';
  // Name, starting position and drift, landing pad, wind, fuel budget, intervening peaks.
  const routes = [
    ['Dust Bay', 360, 104, 0, 360, 365, 0, 105, []],
    ['The Shelf', 205, 120, 18, 420, 340, 0, 116, []],
    ['East Rim', 520, 72, -8, 266, 364, 0, 126, [[380, 268]]],
    ['Low Ceiling', 144, 236, 15, 555, 295, 0, 145, [[348, 205]]],
    ['Sunward', 496, 92, 0, 245, 332, 10, 134, [[410, 280]]],
    ['Needle Peak', 131, 130, -5, 538, 363, -8, 150, [[330, 177]]],
    [
      'Long Shadow',
      567,
      182,
      -20,
      167,
      310,
      -11,
      145,
      [
        [344, 195],
        [466, 263],
      ],
    ],
    [
      'Aster Gorge',
      340,
      101,
      42,
      330,
      392,
      13,
      132,
      [
        [236, 205],
        [430, 227],
      ],
    ],
    [
      'Icefall',
      117,
      216,
      12,
      598,
      315,
      -14,
      175,
      [
        [251, 182],
        [399, 120],
      ],
    ],
    [
      'Rendezvous',
      623,
      184,
      -14,
      98,
      252,
      11,
      185,
      [
        [525, 221],
        [304, 125],
        [208, 158],
      ],
    ],
  ];
  const dt = 1 / 60,
    padWidth = 42;
  const modes = ['Coast', 'Lift', 'Left', 'Right', 'Lift left', 'Lift right'];
  function stageFor(i) {
    const [name, x, y, vx, pad, alt, wind, fuel, peaks] = routes[i];
    const ground = [
      [0, 302],
      [pad - padWidth - 45, Math.min(414, alt + 48)],
      [pad - padWidth, alt],
      [pad + padWidth, alt],
      [pad + padWidth + 45, Math.min(414, alt + 48)],
      [720, 315],
      ...peaks,
    ].sort((a, b) => a[0] - b[0]);
    return {
      name,
      pad,
      alt,
      wind,
      fuel,
      ground,
      start: { x, y, vx, vy: 0, fuel, tick: 0, status: 'flight' },
    };
  }
  function floor(t, x) {
    for (let j = 1; j < t.ground.length; j++) {
      const [x1, y1] = t.ground[j - 1],
        [x2, y2] = t.ground[j];
      if (x <= x2) return y1 + ((x - x1) * (y2 - y1)) / (x2 - x1);
    }
    return 420;
  }
  function thrust(key) {
    return [key === 2 || key === 4 ? -1 : key === 3 || key === 5 ? 1 : 0, key === 1 || key >= 4 ? 1 : 0];
  }
  function surface(t, x) {
    let h = Math.min(floor(t, x - 12), floor(t, x + 12));
    for (const [u, v] of t.ground) if (Math.abs(u - x) <= 12) h = Math.min(h, v);
    return h;
  }
  function advance(t, a, key) {
    if (a.status !== 'flight') return a;
    const [dir, lift] = thrust(key),
      cost = dir ? (lift ? 37 : 13) : lift ? 24 : 0;
    const power = cost ? Math.min(1, a.fuel / (cost * dt)) : 1;
    const vx = a.vx + (t.wind + dir * power * 70) * dt;
    const vy = a.vy + (32 - lift * power * 78) * dt;
    const x = a.x + vx * dt,
      y = a.y + vy * dt;
    const b = {
      x,
      y,
      vx,
      vy,
      fuel: Math.max(0, a.fuel - cost * dt),
      tick: a.tick + 1,
      status: 'flight',
    };
    if (x < 13 || x > 707 || y < 53) b.status = 'boundary';
    else if (y + 13 >= surface(t, x)) {
      if (Math.abs(x - t.pad) > padWidth - 12) b.status = 'rock';
      else if (Math.abs(vx) > 17) b.status = 'drift';
      else if (vy > 28) b.status = 'impact';
      else b.status = 'landed';
    } else if (b.tick >= 1800) b.status = 'timeout';
    return b;
  }
  function burn(t, a, key) {
    for (let i = 0; i < 15 && a.status === 'flight'; i++) a = advance(t, a, key);
    return a;
  }
  function replay(t, log) {
    const path = [t.start];
    for (const k of log) {
      const a = path.at(-1);
      if (a.status !== 'flight') break;
      path.push(burn(t, a, +k));
    }
    return path;
  }
  const gold = [55, 32, 25, 37, 40, 24, 27, 39, 35, 40];
  const reserve = (a) => Math.floor(a.fuel + 1e-6);
  function project(t, a, k, duration) {
    const path = [a];
    let b = a;
    for (let i = 0; i < duration + 12 && b.status === 'flight'; i++) {
      b = burn(t, b, i < duration ? k : 0);
      path.push(b);
    }
    return path;
  }
  function crater(u) {
    const { s, canvas, button, stage, keys, el, metrics, guide, say, score, hotkeys, loop } = u;
    const { rect, dot, line, text, bg } = canvas(
      'Lunar terrain and lander. Amber shows the next burn, blue shows the coast that follows.',
      720,
      444,
    );
    const ink = '#15142c',
      white = '#fff4d7',
      cyan = '#7ddaee',
      mint = '#95efb4',
      red = '#ff8f83',
      golden = '#ffce76';
    const panel = el('div', stage);
    Object.assign(panel.style, {
      background: '#292940',
      padding: '10px',
      textAlign: 'center',
      fontSize: '14px',
      color: white,
    });
    const power = modes.map((name, i) => button(name, () => choose(i)));
    const length = button('Duration', span),
      execute = button('Burn', go, keys, 'primary'),
      undo = button('Undo', back),
      again = button('Retry', reset),
      watch = button('Replay', review),
      prev = button('‹ Site', () => page(-1)),
      next = button('Site ›', () => page(1));
    let t,
      a,
      path,
      k = 0,
      run = null,
      mode = 'plan',
      offset = 0,
      plan = [],
      trace = [];
    const log = () => s.logs[s.page];
    function open() {
      t = stageFor(s.page);
      path = replay(t, log());
      a = path.at(-1);
      s.logs[s.page] = log().slice(0, path.length - 1);
      k = 0;
      mode = 'plan';
      run = null;
      offset = 0;
      display();
    }
    function page(d) {
      if (s.page + d < 0 || s.page + d >= 10) return;
      s.page += d;
      open();
    }
    function choose(i) {
      if (mode !== 'plan' || a.status !== 'flight') return;
      k = i;
      display();
    }
    function span() {
      if (mode !== 'plan' || a.status !== 'flight') return;
      s.length = s.length === 1 ? 2 : s.length === 2 ? 4 : 1;
      display();
    }
    function go() {
      if (mode !== 'plan' || a.status !== 'flight') return;
      for (let i = 0; i < s.length && a.status === 'flight'; i++) {
        a = burn(t, a, k);
        path.push(a);
        s.logs[s.page] += k;
      }
      if (a.status === 'landed') s.best[s.page] = Math.max(s.best[s.page], 1 + reserve(a));
      display(1);
    }
    function back() {
      if (mode !== 'plan' || !log()) return;
      k = Number(log().at(-1));
      s.logs[s.page] = log().slice(0, -1);
      path.pop();
      a = path.at(-1);
      display();
    }
    function reset() {
      if (mode === 'review') return;
      s.logs[s.page] = '';
      open();
    }
    function review() {
      if (mode === 'plan') {
        if (!log()) return;
        mode = 'review';
        run = t.start;
        offset = 0;
        trace = [run];
      } else mode = 'plan';
      display();
    }
    function status(b) {
      return {
        boundary: 'Out of the flight zone. Leave room above the capsule.',
        rock: 'Missed the pad. Both feet need to land on the striped platform.',
        drift: 'Sideways skid. Brake against your horizontal drift before landing.',
        impact: 'Hard landing. Start lifting earlier to slow your fall.',
        timeout: 'Thirty seconds elapsed. Try a more direct flight.',
        landed:
          (reserve(b) >= gold[s.page] ? 'Gold delivery! ' : 'Cargo safe! ') +
          reserve(b) +
          ' fuel left. ' +
          s.best.filter(Boolean).length +
          ' / 10 sites served.',
      }[b.status];
    }
    // Keep speeds just beyond a touchdown limit visibly outside the safe range.
    const speed = (n, max) =>
      Math.abs(n) > max ? Math.sign(n) * Math.ceil(Math.abs(n)-1e-8) : Math.round(n);
    function gauges(b) {
      metrics(
        ['Site', s.page + 1 + '/10'],
        ['Fuel', reserve(b)],
        ['Drift', speed(b.vx, 17)],
        ['Fall', speed(b.vy, 28)],
      );
    }
    function display(action = 0) {
      const flying = a.status === 'flight',
        busy = mode === 'review';
      gauges(busy ? run : a);
      plan = project(t, a, k, s.length);
      const b = plan[Math.min(s.length, plan.length - 1)],
        end = plan.at(-1);
      power.forEach((p, i) => {
        p.setAttribute('aria-pressed', i === k);
        p.disabled = busy || !flying;
      });
      length.textContent = (s.length / 4).toFixed(2) + ' s';
      length.disabled = execute.disabled = busy || !flying;
      execute.textContent = k ? 'Burn' : 'Glide';
      undo.disabled = busy || !log();
      again.disabled = busy || !log();
      watch.disabled = !log();
      watch.textContent = busy ? 'Exit replay' : 'Replay';
      prev.disabled = !s.page;
      next.disabled = s.page === 9;
      next.className = a.status === 'landed' ? 'primary' : '';
      panel.textContent = busy
        ? 'Flight recording · ' + (a.tick * dt).toFixed(2) + ' s'
        : !flying
          ? status(a)
          : modes[k] +
            ' → drift ' +
            speed(b.vx, 17) +
            ' · fall ' +
            speed(b.vy, 28) +
            ' · fuel ' +
            reserve(b) +
            ' / ' +
            t.fuel;
      const risk =
        end.status === 'flight'
          ? ''
          : end.status === 'landed'
            ? 'Glide reaches the pad safely.'
            : end.status === 'impact'
              ? 'A continued glide hits too fast.'
              : end.status === 'drift'
                ? 'A continued glide skids.'
                : 'A continued glide misses the pad.';
      say(
        busy
          ? 'Watching your flight. Exit replay to return to the exact same plan.'
          : !flying
            ? a.status === 'landed'
              ? 'Replay the flight, improve your fuel reserve or try another site.'
              : 'Undo the last quarter second or retry.'
            : b.status !== 'flight'
              ? b.status === 'landed'
                ? 'Ready for touchdown. Commit this move to deliver.'
                : 'This move will crash. Shorten it or change thrust.'
              : risk ||
                (!s.page && a.tick < 180
                  ? 'Glide until the clock reads 3 seconds, then try Lift to brake.'
                  : 'Amber forecasts the move. Blue dots predict three more seconds of coasting.'),
      );
      score(s.best.filter(Boolean).length, action);
      draw();
    }
    function linePath(nodes, color) {
      for (let j = 1; j < nodes.length; j++)
        line(nodes[j - 1].x, nodes[j - 1].y, nodes[j].x, nodes[j].y, color, 2);
    }
    function ship(b, engine) {
      const x = b.x,
        y = b.y,
        [side, lift] = thrust(engine);
      if (b.fuel > 0 && b.status === 'flight') {
        if (lift) {
          line(x, y + 5, x, y + 24, golden, 8);
          line(x, y + 6, x, y + 18, white, 4);
        }
        if (side) line(x - side * 8, y, x - side * 24, y, golden, 5);
      }
      for (const i of [-1, 1]) {
        line(x + i * 6, y + 2, x + i * 11, y + 12, white, 3);
        rect(x + i * 11 - 4, y + 11, 8, 3, golden);
      }
      rect(x - 12, y - 3, 24, 10, white);
      rect(x - 8, y - 12, 16, 12, golden);
      rect(x - 5, y - 10, 10, 7, ink);
      rect(x - 4, y - 9, 5, 3, cyan);
      rect(x - 5, y + 5, 10, 4, '#935671');
    }
    function draw() {
      const watching = mode === 'review',
        b = watching ? run : a;
      bg(['#111935', '#211730', '#122738'][s.page % 3]);
      const planet = 610 - (s.page % 4) * 94;
      dot(planet, 121, 52, '#87b3e41a');
      dot(planet, 121, 42, '#727ec6');
      dot(planet - 8, 115, 36, '#465088');
      line(planet - 64, 143, planet + 64, 101, '#eed8dba1', 5);
      for (let x = 0; x < 720; x += 4) {
        const h = 309 + 22 * Math.sin(x / 53) + Math.sin(x / 12) * 7 + 28 * Math.cos(x / 111);
        rect(x, h, 5, 450 - h, '#313252');
      }
      const rock = ['#664267', '#77444e', '#365075'][s.page % 3];
      for (let x = 0; x < 720; x += 3) {
        const y = floor(t, x);
        rect(x, y, 3, 444 - y, rock);
        rect(x, y, 3, 9, '#c88783');
        if (x % 21 === 0) rect(x, y + 19 + (x % 31), 10, 4, '#16152855');
      }
      for (let j = 0; j < 16; j++) rect(t.pad - 42 + j * 5.25, t.alt, 5.5, 10, j % 2 ? ink : mint);
      line(t.pad - 42, t.alt, t.pad + 42, t.alt, mint, 3);
      for (const i of [-1, 1]) {
        line(t.pad + i * 42, t.alt, t.pad + i * 42, t.alt - 18, white, 2);
        dot(t.pad + i * 42, t.alt - 18, 4, mint);
      }
      linePath(watching ? trace : path, '#fff1c274');
      if (!watching && a.status === 'flight') {
        for (let j = 1; j < plan.length; j++) {
          const p = plan[j],
            col =
              p.status === 'flight'
                ? j <= s.length
                  ? golden
                  : cyan
                : p.status === 'landed'
                  ? mint
                  : red;
          if (j <= s.length) line(plan[j - 1].x, plan[j - 1].y, p.x, p.y, col, 2);
          dot(p.x, p.y, j === s.length || p.status !== 'flight' ? 6 : 3, col);
        }
      }
      ship(b, watching ? +log()[Math.floor(b.tick / 15)] || 0 : 0);
      rect(0, 0, 720, 38, ink);
      text(t.name.toUpperCase(), 13, 19, 21, white, 'left');
      text(t.wind ? 'Wind ' + (t.wind > 0 ? '→ ' : '← ') + Math.abs(t.wind) : 'Calm', 375, 19, 18, cyan);
      text(
        'Gold ' + gold[s.page] + ' · Best ' + (s.best[s.page] ? s.best[s.page] - 1 : '—'),
        707,
        19,
        18,
        golden,
        'right',
      );
      rect(0, 410, 720, 34, ink);
      text((b.tick * dt).toFixed(2) + ' s', 14, 427, 18, white, 'left');
      text('Drift ≤ 17', 223, 427, 18, Math.abs(b.vx) > 17 ? red : mint);
      text('Fall ≤ 28', 399, 427, 18, b.vy > 28 ? red : mint);
      text(
        'Pad ' + Math.round(t.pad - b.x) + ' / ' + Math.round(t.alt - 13 - b.y),
        703,
        427,
        17,
        white,
        'right',
      );
      if (b.status !== 'flight') {
        rect(206, 159, 308, 58, ink);
        text(
          b.status === 'landed' ? 'CARGO DELIVERED' : 'SIGNAL LOST',
          360,
          188,
          27,
          b.status === 'landed' ? mint : red,
        );
      }
    }

    hotkeys({
      1: () => choose(0),
      2: () => choose(1),
      3: () => choose(2),
      4: () => choose(3),
      5: () => choose(4),
      6: () => choose(5),
      ArrowUp: () => choose(1),
      ArrowLeft: () => choose(2),
      ArrowRight: () => choose(3),
      ArrowDown: () => choose(0),
      x: go,
      ' ': go,
      z: back,
      t: span,
      n: () => page(1),
      b: () => page(-1),
      r: reset,
      v: review,
    });
    guide(
      'Land both feet on the striped pad with sideways speed no higher than 17 and downward speed no higher than 28. Negative fall means climbing. Pick a thrust (1–6), set its duration (T), then Glide or Burn (X). Amber shows the move. Blue dots show the following three seconds with engines off. Red means a crash. Wind accelerates you sideways. The bottom right shows distance to the pad, right then down. Undo (Z) steps back 0.25 s. V replays your flight, R retries. Keep the gold fuel reserve for a medal. Each course saves separately.',
    );
    open();
    loop((dtFrame) => {
      if (mode !== 'review') return;
      offset += dtFrame;
      while (offset >= dt && run.tick < a.tick) {
        run = advance(t, run, +log()[Math.floor(run.tick / 15)]);
        offset -= dt;
        if (run.tick % 5 === 0) trace.push(run);
      }
      gauges(run);
      draw();
      if (run.tick >= a.tick) {
        mode = 'plan';
        display();
      }
    });
  }
  if (typeof module !== 'undefined')
    module.exports = { crater, advance, stageFor, replay, project, burn, gold, reserve, thrust };
  else root.Cabinets.games.crater = crater;
})(globalThis);
