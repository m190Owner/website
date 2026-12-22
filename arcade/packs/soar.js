(function (root) {
  'use strict';
  // Course length, launch altitude, moving air [centre, radius, lift], gates [distance, altitude, half opening].
  const hills = [
    ['Meadow', 900, 230, [[350, 125, 14]], [[620, 205, 90]]],
    [
      'Osprey',
      1160,
      155,
      [
        [265, 110, 22],
        [860, 130, 12],
      ],
      [
        [620, 245, 72],
        [1010, 205, 80],
      ],
    ],
    [
      'Estuary',
      1400,
      325,
      [
        [460, 115, 22],
        [850, 124, 21],
      ],
      [
        [255, 175, 70],
        [1100, 300, 60],
      ],
    ],
    [
      'Chinook',
      1520,
      165,
      [
        [200, 105, 27],
        [715, 150, -16],
        [965, 110, 30],
      ],
      [
        [440, 300, 59],
        [825, 150, 60],
        [1325, 265, 60],
      ],
    ],
    [
      'Cloud cap',
      1780,
      310,
      [
        [400, 175, -14],
        [720, 145, 25],
        [1300, 140, 27],
      ],
      [
        [600, 110, 58],
        [1000, 275, 54],
        [1520, 310, 62],
      ],
    ],
    [
      'Fireweed',
      1900,
      140,
      [
        [221, 100, 32],
        [631, 100, 22],
        [1160, 180, -13],
        [1470, 120, 33],
      ],
      [
        [475, 315, 50],
        [960, 300, 55],
        [1330, 105, 45],
        [1720, 250, 60],
      ],
    ],
    [
      'Blue hour',
      2050,
      300,
      [
        [310, 100, -22],
        [580, 90, 32],
        [1000, 140, 22],
        [1420, 155, 25],
        [1730, 135, -14],
      ],
      [
        [445, 115, 50],
        [835, 285, 45],
        [1290, 180, 48],
        [1650, 330, 54],
        [1920, 130, 61],
      ],
    ],
    [
      'Iron peak',
      2250,
      150,
      [
        [190, 110, 25],
        [600, 130, -12],
        [780, 100, 33],
        [1300, 140, -17],
        [1610, 140, 28],
        [1980, 110, 24],
      ],
      [
        [400, 270, 50],
        [720, 115, 45],
        [1110, 315, 43],
        [1470, 115, 48],
        [1850, 295, 58],
        [2120, 230, 43],
      ],
    ],
    [
      'Rain shadow',
      2470,
      320,
      [
        [350, 117, -17],
        [575, 92, 35],
        [1080, 135, 24],
        [1360, 115, -22],
        [1570, 85, 40],
        [2040, 158, 23],
      ],
      [
        [440, 130, 44],
        [895, 285, 44],
        [1240, 285, 45],
        [1480, 95, 44],
        [1835, 285, 46],
        [2250, 195, 47],
      ],
    ],
    [
      'Condor',
      2700,
      145,
      [
        [180, 82, 34],
        [500, 130, -14],
        [780, 85, 39],
        [1200, 130, -14],
        [1430, 90, 34],
        [1780, 152, 23],
        [2140, 135, -22],
        [2330, 104, 36],
      ],
      [
        [390, 300, 42],
        [650, 130, 40],
        [990, 325, 48],
        [1350, 120, 45],
        [1660, 320, 45],
        [2020, 255, 45],
        [2270, 110, 40],
        [2550, 290, 50],
      ],
    ],
  ];
  // Each command lasts half a second. The model blends true airspeed and sink toward the selected trim.
  const trims = [
    [38, 5],
    [62, 25],
    [19, 2.5],
    [4, 3],
  ];
  function launch(k) {
    return { x: 0, y: hills[k][2], vx: 38, sink: 5, gate: 0, ticks: 0, status: '' };
  }
  function air(k, x) {
    let a = 0;
    for (const [c, r, l] of hills[k][3]) {
      const d = (x - c) / r;
      if (Math.abs(d) < 1) a += l * (1 - d * d);
    }
    return a;
  }
  function tick(k, state, m) {
    const [name, end, , , gates] = hills[k],
      t = { ...state };
    if (t.status) return t;
    const [v, s] = trims[m];
    t.ticks++;
    for (let j = 0; j < 5; j++) {
      t.vx += (v - t.vx) * 0.33;
      t.sink += (s - t.sink) * 0.33;
      t.x += t.vx * 0.1;
      t.y += (air(k, t.x) * (m === 3 ? 1.25 : 1) - t.sink) * 0.1;
      const gate = gates[t.gate];
      if (t.y <= 0) t.status = 'Landed short';
      else if (t.y >= 400) t.status = 'In the clouds';
      else if (gate && t.x >= gate[0]) {
        if (Math.abs(t.y - gate[1]) > gate[2]) t.status = t.y > gate[1] ? 'Above gate' : 'Below gate';
        else t.gate++;
      }
      if (t.status) break;
      if (t.x >= end) {
        t.status = 'Home';
        break;
      }
    }
    if (!t.status && t.ticks === 300) t.status = 'Time limit';
    return t;
  }
  function replay(k, log) {
    let t = launch(k);
    for (const m of log) t = tick(k, t, +m);
    return t;
  }
  const limits = [40, 64, 68, 88, 94, 100, 102, 124, 116, 146];
  function soar(u) {
    const { s, metrics, say, score, button, loop, guide, hotkeys, canvas } = u;
    const { rect, text, line, dot, c, point, ctx } = canvas(
      'Thermal Run. Choose cruise, dive, float or circle. Dots predict the next six seconds.',
      740,
      520,
    );
    const ink = '#162640',
      cream = '#fff7dc',
      gold = '#ffcb58',
      rise = '#95ffbb',
      fall = '#ffac9c';
    const modes = ['Cruise', 'Dive', 'Float', 'Circle'],
      seconds = (v) => (v / 2).toFixed(1) + 's';
    let t,
      mode,
      active = false,
      interpolate = false,
      elapsed = 0,
      record = [],
      trace = [],
      phase = 0;
    const log = () => s.logs[s.page],
      route = () => hills[s.page];
    function path(log) {
      const p = [launch(s.page)];
      for (const m of log) p.push(tick(s.page, p.at(-1), +m));
      return p;
    }
    function draw() {
      const [name, end, , wind, gates] = route();
      const prev = trace.at(-2) || t,
        blend = active && interpolate ? Math.min(1, elapsed * 2) : 1;
      const px = prev.x + (t.x - prev.x) * blend,
        py = prev.y + (t.y - prev.y) * blend;
      const x = (v) => 130 + v - px,
        y = (v) => 446 - v;
      const sky = ctx.createLinearGradient(0, 46, 0, 450);
      sky.addColorStop(0, ['#58529b', '#2d6d99', '#744f8a'][s.page % 3]);
      sky.addColorStop(1, ['#ed9d7e', '#9cd8d2', '#ffc16e'][s.page % 3]);
      rect(0, 0, 740, 520, sky);
      dot(546, 176, 55, '#ffdea0');
      for (let j = 0; j < 2; j++)
        for (let a = 0; a < 740; a += 5) {
          const b = a + px * (0.14 + j * 0.18);
          const h = 312 + j * 80 - 56 * Math.sin(b / 72) - 12 * Math.cos(b / 23) - 6 * Math.sin(b / 8);
          rect(a, h, 5, 462 - h, ['#6a668e', '#404770'][j]);
        }
      for (const [center, r, l] of wind) {
        const a = x(center);
        if (a + r < 0 || a - r > 740) continue;
        const up = l > 0,
          col = up ? rise : fall;
        rect(a - r, 46, r * 2, 400, up ? '#30df7e50' : '#ef425558');
        for (let j = 0; j < 18; j++) {
          const b = a + 0.78 * r * Math.sin(j * 11),
            h = 46 + ((j * 41 + 400 + (phase % 400) * (up ? -1 : 1)) % 400);
          for (let d of [-1, 1]) line(b, h, b + d * 8, h + (up ? 8 : -8), col, 4);
        }
        rect(a - 31, 56, 62, 32, ink);
        text((up ? '+' : '') + l, a, 72, 22, col);
      }
      for (let j = 0; j < 4; j++) line(0, y(100 * j), 740, y(100 * j), '#ffffff35');
      gates.forEach(([at, h, r], i) => {
        const a = x(at),
          col = i < t.gate ? rise : gold;
        if (a < -10 || a > 755) return;
        for (const dir of [-1, 1]) {
          const b = y(h + r * dir);
          line(a, dir === 1 ? 46 : 446, a, b, ink, 12);
          line(a, dir === 1 ? 46 : 446, a, b, col, 6);
          dot(a, b, 13, ink);
          dot(a, b, 9, col);
        }
        line(a - 5, y(h), a + 5, y(h), col, 4);
      });
      const finish = x(end);
      if (finish < 740)
        for (let i = 0; i < 20; i++)
          for (let j = 0; j < 2; j++)
            rect(finish + j * 16, 46 + i * 20, 16, 20, (i + j) % 2 ? cream : ink);
      if (s.ghost && record.length) {
        for (let i = 1; i < record.length; i++) {
          const a = record[i - 1],
            b = record[i];
          line(x(a.x), y(a.y), x(b.x), y(b.y), '#9cf6ff9c', 4);
        }
        const g = record[Math.min(t.ticks, record.length - 1)];
        dot(x(g.x), y(g.y), 9, '#93f0ff');
      }
      for (const a of trace.slice(-20, -1)) dot(x(a.x), y(a.y), 3, cream);
      let a = t;
      if (active) line(130, y(py), x(t.x), y(t.y), '#ffffff66', 2);
      for (let i = 0; i < 12 && !a.status; i++) {
        a = tick(s.page, a, mode);
        dot(x(a.x), y(a.y), a.status ? 9 : 4, a.status && a.status !== 'Home' ? '#ff4265' : ink);
        if (!a.status) dot(x(a.x), y(a.y), 2, cream);
      }
      ctx.save();
      ctx.translate(130, y(py));
      ctx.rotate(
        mode === 3 ? 0.16 * Math.sin(phase / 12) : Math.atan2(t.sink - air(s.page, t.x), t.vx) * 0.62,
      );
      ctx.scale(mode === 3 ? Math.cos(phase / 17) : 1, 1);
      line(-34, -16, -24, 0, ink, 10);
      line(-34, -16, -24, 0, gold, 6);
      line(-31, 0, 33, 0, ink, 14);
      line(-31, 0, 33, 0, cream, 8);
      dot(16, -5, 9, ink);
      dot(17, -6, 5, '#7adff9');
      line(3, 0, -21, 21, ink, 13);
      line(3, 0, -21, 21, gold, 8);
      line(-3, -3, -17, -21, cream, 6);
      ctx.restore();
      rect(0, 0, 740, 46, ink);
      text(name, 13, 22, 24, cream, 'left');
      text(
        t.status || (active ? 'FLYING' : 'PAUSED'),
        354,
        22,
        23,
        t.status && t.status !== 'Home' ? fall : gold,
      );
      text('Gold ' + seconds(limits[s.page]), 727, 22, 22, gold, 'right');
      rect(0, 446, 740, 74, ink);
      line(0, 449, 740 * Math.min(1, t.x / end), 449, gold, 6);
      gates.forEach(([at], j) => dot((740 * at) / end, 449, 6, j < t.gate ? rise : cream));
      modes.forEach((m, i) => {
        rect(5 + i * 185, 464, 175, 47, i === mode ? gold : '#314261');
        text(i + 1 + ' ' + m, 92 + i * 185, 488, 23, i === mode ? ink : cream);
      });
    }
    function refresh(actions = 0) {
      const [name, end, , , gates] = route(),
        best = s.records[s.page];
      metrics(
        ['Leg', s.page + 1 + '/10'],
        ['Height', Math.round(t.y) + 'm'],
        ['Time', seconds(t.ticks)],
        ['Record', best ? seconds(best.length) : '—'],
      );
      play.textContent = active ? 'Pause' : 'Fly';
      play.disabled = step.disabled = !!t.status;
      ghost.textContent = s.ghost ? 'Hide ghost' : 'Show ghost';
      const gate = gates[t.gate];
      let msg = gate
        ? 'Gate ' +
          (t.gate + 1) +
          ' in ' +
          Math.ceil(gate[0] - t.x) +
          'm. Cross at ' +
          (gate[1] - gate[2]) +
          '–' +
          (gate[1] + gate[2]) +
          'm.'
        : 'Finish in ' + Math.ceil(end - t.x) + 'm. Stay above the ground.';
      if (!t.ticks && !s.page)
        msg = 'Fly in Cruise for your first finish. Dive after the gate to race the clock.';
      if (t.status)
        msg =
          t.status === 'Home'
            ? (t.ticks <= limits[s.page] ? 'Gold flight! ' : 'Home! ') +
              'Race the blue ghost to improve your time.'
            : t.status + '. Rewind five seconds and try another line.';
      say(msg);
      score(s.records.filter(Boolean).length, actions);
      draw();
    }
    function start() {
      active = false;
      elapsed = 0;
      trace = path(log());
      t = trace.at(-1);
      mode = Number(log().at(-1) || 0);
      record = s.records[s.page] ? path(s.records[s.page]) : [];
      refresh();
    }
    function move() {
      if (t.status) return;
      t = tick(s.page, t, mode);
      trace.push(t);
      s.logs[s.page] += mode;
      if (t.status) {
        active = false;
        if (t.status === 'Home' && (!record.length || t.ticks < record.length - 1)) {
          s.records[s.page] = log();
          record = trace.slice();
        }
      }
      refresh(t.ticks === 1 ? 1 : 0);
    }
    function choose(i) {
      if (!t.status) {
        mode = i;
        draw();
      }
    }
    function toggle() {
      if (!t.status) {
        interpolate = false;
        active = !active;
        elapsed = 0;
        refresh();
      }
    }
    function single() {
      active = false;
      elapsed = 0;
      move();
    }
    function back() {
      s.logs[s.page] = log().slice(0, -10);
      start();
    }
    function restart() {
      s.logs[s.page] = '';
      start();
    }
    const page = (d) => () => {
      s.page = (s.page + d + 10) % 10;
      start();
    };
    const play = button('Fly', toggle),
      step = button('Step ½s', single);
    button('Rewind 5s', back);
    button('Restart leg', restart);
    const ghost = button('Hide ghost', () => {
      s.ghost = !s.ghost;
      refresh();
    });
    button('Previous', page(-1));
    button('Next leg', page(1));
    hotkeys({
      1: () => choose(0),
      2: () => choose(1),
      3: () => choose(2),
      4: () => choose(3),
      f: toggle,
      ' ': toggle,
      x: single,
      z: back,
      r: restart,
      n: page(1),
      p: page(-1),
    });
    c.onpointerdown = (e) => {
      const [x, y] = point(e);
      if (y >= 450) choose(Math.min(3, Math.floor(x / 185)));
      else toggle();
    };
    document.addEventListener('visibilitychange', () => {
      if (document.hidden && active) toggle();
    });
    loop((dt) => {
      if (!active) return;
      phase += dt * 54;
      elapsed += dt;
      if (elapsed >= 0.5) {
        elapsed -= 0.5;
        interpolate = true;
        move();
      } else draw();
    });
    guide(
      'Pass between every pair of gold lights. Tap the sky or F to fly or pause. Tap a trim or press 1–4. Cruise glides, Dive trades height for speed, Float slows your descent, Circle climbs in green air. Avoid red sinks and the cloud ceiling at 400m. Dots forecast six seconds. X steps half a second, Z rewinds. N and P change legs.',
    );
    start();
  }
  if (typeof module !== 'undefined') module.exports = { soar, hills, launch, air, tick, replay, limits };
  else root.Cabinets.games.soar = soar;
})(globalThis);
