(function (root) {
  'use strict';
  // Fixed 120 Hz physics. Flippers transfer their surface velocity only along the contact normal.
  const tables = [
    [
      'Sunroom',
      [
        [180, 130],
        [315, 183],
        [450, 130],
        [252, 265],
        [378, 265],
      ],
      750,
    ],
    [
      'Cathedral',
      [
        [315, 94],
        [204, 173],
        [426, 173],
        [166, 283],
        [464, 283],
        [335, 250],
      ],
      900,
    ],
    [
      'Orbits',
      [
        [122, 156],
        [258, 99],
        [413, 129],
        [490, 238],
        [318, 216],
        [206, 285],
      ],
      1100,
    ],
    [
      'Clockwork',
      [
        [179, 95],
        [451, 95],
        [118, 233],
        [512, 233],
        [257, 193],
        [373, 193],
        [315, 304],
      ],
      1300,
    ],
  ];
  const walls = [
    [44, 372, 44, 107],
    [44, 107, 113, 38],
    [113, 38, 517, 38],
    [517, 38, 586, 107],
    [586, 107, 586, 372],
    [44, 372, 167, 454],
    [586, 372, 463, 454],
    [96, 291, 158, 335],
    [158, 335, 158, 369],
    [158, 369, 96, 291],
    [534, 291, 472, 335],
    [472, 335, 472, 369],
    [472, 369, 534, 291],
  ];
  function start(k) {
    return {
      k,
      x: 548,
      y: 310,
      vx: 0,
      vy: 0,
      held: [0, 0],
      age: 0,
      angles: [0, 0],
      cool: tables[k][1].map(() => 0),
      lamps: 0,
      points: 0,
      combo: 0,
      lives: 3,
      tilts: 2,
      frame: 0,
      waiting: true,
      over: false,
    };
  }
  function launch(t, power) {
    if (!t.waiting || t.over) return;
    t.vx = -100 - 26 * power;
    t.vy = -690 - 42 * power;
    t.waiting = false;
  }
  function flipper(i, angle) {
    const sign = i ? -1 : 1,
      x = i ? 460 : 170;
    return [x, 451, x + sign * 116 * Math.cos(0.38 - angle), 451 + 116 * Math.sin(0.38 - angle)];
  }
  function reflect(t, [x, y, a, b], r, restitution, omega = 0) {
    const dx = a - x,
      dy = b - y;
    const f = Math.min(1, Math.max(0, ((t.x - x) * dx + (t.y - y) * dy) / (dx * dx + dy * dy || 1)));
    const q = t.x - x - f * dx,
      w = t.y - y - f * dy,
      d = Math.hypot(q, w);
    if (d >= r || d < 1e-8) return false;
    const nx = q / d,
      ny = w / d;
    t.x += nx * (r - d);
    t.y += ny * (r - d);
    const speed = (t.vx + omega * f * dy) * nx + (t.vy - omega * f * dx) * ny;
    if (speed >= 0) return false;
    t.vx -= nx * speed * (1 + restitution);
    t.vy -= ny * speed * (1 + restitution);
    return true;
  }
  function tick(t, mask) {
    if (t.over || t.waiting) return;
    const dt = 1 / 120;
    t.frame++;
    t.age++;
    t.vx *= 0.99935;
    t.vy = t.vy * 0.99935 + 735 * dt;
    t.x += t.vx * dt;
    t.y += t.vy * dt;
    for (const [i, w] of walls.entries())
      if (reflect(t, w, i < 7 ? 15 : 14, 0.86) && i >= 7) t.points += 2;
    for (let i = 0; i < 2; i++) {
      const old = t.angles[i],
        next = (mask >> i) & 1 ? Math.min(0.92, old + 0.095) : Math.max(0, old - 0.06);
      const omega = ((next - old) * (i ? 1 : -1)) / dt;
      if (reflect(t, flipper(i, next), 21, 0.72, omega) && omega) t.combo = 0;
      t.angles[i] = next;
    }
    tables[t.k][1].forEach(([x, y], i) => {
      if (t.cool[i]) t.cool[i]--;
      if (!reflect(t, [x, y, x, y], 38, 1.05) || t.cool[i]) return;
      t.cool[i] = 14;
      t.combo = Math.min(5, t.combo + 1);
      t.points += 10 * t.combo + ((t.lamps >> i) & 1 ? 0 : 25);
      t.lamps |= 1 << i;
      if (t.lamps === (1 << t.cool.length) - 1) {
        t.lamps = 0;
        t.points += 250;
        t.tilts = Math.min(4, t.tilts + 1);
      }
      const speed = Math.hypot(t.vx, t.vy) || 1;
      const boost = Math.max(1, 490 / speed);
      t.vx *= boost;
      t.vy *= boost;
    });
    const speed = Math.hypot(t.vx, t.vy);
    if (speed > 980) {
      t.vx *= 980 / speed;
      t.vy *= 980 / speed;
    }
    if (t.y > 547 || t.frame >= 7200) {
      t.lives--;
      t.over = !t.lives;
      t.waiting = true;
      t.x = 548;
      t.y = 310;
      t.vx = t.vy = t.frame = t.combo = 0;
      t.held = [0, 0];
      t.angles = [0, 0];
      t.cool.fill(0);
    }
  }
  function nudge(t, dir) {
    if (t.waiting || !t.tilts || t.over) return false;
    t.tilts--;
    t.vx += dir * 190;
    t.vy -= 180;
    return true;
  }
  // Store changes to controls, not a snapshot per animation frame.
  function action(t, m) {
    if (t.over) return false;
    if (t.waiting) {
      if (m < 1 || m > 5) return false;
      launch(t, m);
      return true;
    }
    if (m === 9 || m === 10) return nudge(t, m === 9 ? -1 : 1);
    if (m < 6 || m > 8) return false;
    let changed = false;
    for (let i = 0; i < 2; i++)
      if (((m - 5) >> i) & 1 && t.held[i] <= 6) {
        t.held[i] = 16;
        changed = true;
      }
    return changed;
  }
  function frame(t) {
    tick(t, Number(!!t.held[0]) + 2 * Number(!!t.held[1]));
    for (let i = 0; i < 2; i++) if (t.held[i]) t.held[i]--;
  }
  function replay(k, events, age) {
    const t = start(k);
    for (const event of events) {
      const at = Math.floor(event / 16);
      if (at > age || at < t.age) break;
      while (t.age < at && !t.waiting) frame(t);
      if (t.age !== at) break;
      action(t, event % 16);
    }
    while (t.age < age && !t.waiting) frame(t);
    return t;
  }
  function pinball(u) {
    const { s, metrics, button, canvas, loop, hotkeys, guide, score, say } = u;
    const { c, point, ctx, rect, line, dot, text, bg } = canvas(
      'Pinball. Tap the table halves to flip left or right. Tap the centre to flip both.',
      790,
      550,
    );
    const ink = '#111329',
      gold = '#ffd06a',
      red = '#ff6794',
      white = '#fff3dc',
      blue = '#83dcff',
      mint = '#89ffc9';
    const table = () => tables[s.page],
      idx = () => s.page + (s.slow ? 4 : 0),
      events = () => s.logs[idx()];
    let t, paused, carry, trails, watch, at, savedAt;
    function refresh(msg, act = 0) {
      const i = idx();
      if (!watch) {
        s.age[i] = t.age;
        savedAt = t.age;
        if (t.points > s.best[i]) {
          s.best[i] = t.points;
          s.record[i] = [t.age, events().slice()];
        }
      }
      metrics(
        ['Table', s.page + 1 + '/4'],
        ['Points', t.points],
        ['Goal', table()[2]],
        ['Best', s.best[i]],
      );
      play.textContent = watch
        ? 'Exit replay'
        : t.over
          ? 'New run'
          : t.waiting
            ? 'Launch'
            : paused
              ? 'Resume'
              : 'Pause';
      mode.textContent = s.slow ? 'Full speed' : 'Half speed';
      power.textContent = 'Power ' + s.power;
      replayBtn.disabled = !s.best[i] || watch;
      say(
        msg ||
          (watch
            ? 'Watching your best run. Exit replay to return to your ball.'
            : t.over
              ? t.points >= table()[2]
                ? 'Table cleared! Try the next machine.'
                : 'Out of balls. Try another launch power.'
              : t.waiting
                ? 'Launch when ready. Complete the lights for 250 bonus points and a nudge.'
                : paused
                  ? 'Paused. Resume when ready.'
                  : 'Keep the ball moving. Each bumper increases the combo until you flip.'),
      );
      score(tables.filter((v, j) => s.best[j] >= v[2] || s.best[j + 4] >= v[2]).length, act);
      draw();
    }
    function load() {
      const i = idx();
      t = replay(s.page, events(), s.age[i]);
      paused = true;
      carry = 0;
      watch = false;
      at = 0;
      trails = [];
      refresh();
    }
    function draw() {
      const [name, pins] = table(),
        col = [mint, red, blue, gold][s.page];
      bg(ink);
      rect(29, 21, 572, 372, '#202345');
      for (let i = 0; i < 14; i++) {
        const a = (i * 2 * Math.PI) / 14;
        line(315, 232, 315 + 229 * Math.cos(a), 232 + 169 * Math.sin(a), '#ffffff0c', 4);
      }
      for (const wall of walls) {
        line(...wall, '#434a73', 16);
        line(...wall, col, 5);
      }
      pins.forEach(([x, y], i) => {
        const lit = (t.lamps >> i) & 1,
          fill = t.cool[i] ? white : lit ? gold : col;
        dot(x, y, 35, fill + '38');
        dot(x, y, 26, fill);
        dot(x, y, 21, ink);
        if (lit) star(x, y, fill);
        else text(i + 1, x, y, 22, fill);
      });
      for (let i = 0; i < 2; i++) {
        const bar = flipper(i, t.angles[i]);
        line(...bar, red, 18);
        dot(bar[0], bar[1], 14, red);
        dot(bar[2], bar[3], 9, red);
        dot(bar[0], bar[1], 6, ink);
        line(...bar, white, 3);
      }
      trails.forEach(([x, y], i) => dot(x, y, 3 + i, blue + '59'));
      dot(t.x, t.y, 14, ink);
      dot(t.x, t.y, 12, '#94b6ea');
      dot(t.x - 3, t.y - 4, 7, white);
      rect(615, 0, 175, 550, '#292945');
      text(name, 703, 33, 24, col);
      text('Balls', 703, 85, 21, white);
      for (let j = 0; j < 3; j++) dot(668 + j * 35, 119, 12, j < t.lives ? white : ink);
      text('Combo', 703, 166, 22, white);
      text('×' + t.combo, 703, 201, 30, gold);
      text('Nudges', 703, 250, 22, white);
      text(t.tilts, 703, 283, 29, blue);
      text('Clock', 703, 332, 22, white);
      text(60 - Math.floor(t.frame / 120) + 's', 703, 368, 24, mint);
      text(t.points >= table()[2] ? 'CLEARED' : s.slow ? 'SLOW' : 'LIVE ×1', 703, 423, 23, gold);
      text(
        watch ? 'Replay' : t.over ? 'End' : t.waiting ? 'Ready' : paused ? 'Paused' : 'In play',
        703,
        485,
        21,
        white,
      );
      for (let i = 0; i < 3; i++) {
        rect(11 + i * 200, 504, 195, 42, '#303357');
        text(['L  FLIP', 'BOTH', 'FLIP  R'][i], 108 + i * 200, 525, 21, white);
      }
      if (t.waiting || (paused && !watch)) {
        rect(167, 344, 296, 54, ink);
        text(t.over ? 'Run complete' : t.waiting ? 'Launch • ' + s.power : 'Paused', 315, 371, 25, gold);
      }
    }
    function star(x, y, color) {
      for (let j = 0; j < 4; j++)
        line(
          x + 14 * Math.cos(j * 0.785),
          y + 14 * Math.sin(j * 0.785),
          x - 14 * Math.cos(j * 0.785),
          y - 14 * Math.sin(j * 0.785),
          color,
          4,
        );
    }
    function act(m) {
      if (watch || (paused && !t.waiting) || t.over) return;
      if (!action(t, m)) return;
      events().push(t.age * 16 + m);
      paused = false;
      refresh('', 1);
    }
    function reset() {
      s.logs[idx()] = [];
      s.age[idx()] = 0;
      load();
    }
    function begin() {
      if (watch) return load();
      if (t.over) return reset();
      if (t.waiting) return act(s.power);
      paused = !paused;
      carry = 0;
      refresh();
    }
    function changePower() {
      s.power = (s.power % 5) + 1;
      refresh('Next launch power ' + s.power + ' of 5.');
    }
    function review() {
      if (!s.best[idx()] || watch) return;
      t = start(s.page);
      trails = [];
      at = 0;
      carry = 0;
      watch = true;
      paused = false;
      refresh();
    }
    const page = (d) => () => {
        s.page = (s.page + 4 + d) % 4;
        load();
      },
      speed = () => {
        s.slow = !s.slow;
        load();
      };
    const play = button('Launch', begin),
      power = button('', changePower);
    button('Nudge left', () => act(9));
    button('Nudge right', () => act(10));
    const mode = button('', speed),
      replayBtn = button('Best replay', review);
    button('Previous', page(-1));
    button('Next table', page(1));
    hotkeys({
      ArrowLeft: () => act(6),
      ArrowRight: () => act(7),
      a: () => act(6),
      d: () => act(7),
      s: () => act(8),
      q: () => act(9),
      e: () => act(10),
      x: begin,
      ' ': begin,
      v: changePower,
      m: speed,
      b: review,
      n: page(1),
      p: page(-1),
    });
    c.onpointerdown = (e) => {
      const [x, y] = point(e);
      if (watch || t.waiting || paused) return begin();
      if (x < 615) act(x < 210 ? 6 : x > 410 ? 7 : 8);
    };
    document.addEventListener('visibilitychange', () => {
      if (document.hidden && !watch && !paused && !t.waiting) begin();
    });
    loop((dt) => {
      if (paused || (t.waiting && !watch)) return;
      carry += dt * 120 * (s.slow ? 0.5 : 1);
      let changed = false;
      while (carry >= 1) {
        carry--;
        const before = t.points;
        if (watch) {
          const [age, list] = s.record[idx()];
          while (at < list.length && Math.floor(list[at] / 16) === t.age) action(t, list[at++] % 16);
          if (t.age >= age || t.waiting) {
            paused = true;
            return refresh('Best run finished. Exit replay to return to your game.');
          }
        }
        if (t.age % 2 === 0) {
          trails.push([t.x, t.y]);
          if (trails.length > 7) trails.shift();
        }
        frame(t);
        if (t.waiting && !watch) {
          trails = [];
          carry = 0;
          paused = true;
          return refresh();
        }
        changed ||= before !== t.points;
      }
      if (changed || (!watch && t.age - savedAt >= 60)) refresh();
      else draw();
    });
    guide(
      'Reach the table goal with three balls. Each ball has 60 seconds. X launches or pauses. V changes launch power. A/D flip left or right, S flips both. Tap the table in thirds on touchscreens. Q/E nudge. Light every bumper for a bonus. M toggles half speed with separate saves. B replays your record. N/P change tables.',
    );
    load();
  }
  if (typeof module !== 'undefined')
    module.exports = { pinball, start, tick, action, frame, reflect, replay, tables, flipper };
  else root.Cabinets.games.pinball = pinball;
})(globalThis);
