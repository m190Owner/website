(function (root) {
  'use strict';
  // Target height, vertical travel, period, wind, then slalom gates [x, centre, half gap, travel].
  const events = [
    ['Apple yard', 282, 0, 200, 0, []],
    ['High tower', 165, 0, 200, 0, [[310, 179, 82, 0]]],
    ['Rise', 283, 102, 240, 0, []],
    ['Low pass', 280, 40, 190, -80, [[344, 260, 53, 0]]],
    ['Trade wind', 210, 94, 310, 130, [[215, 192, 51, 0]]],
    [
      'Two bells',
      275,
      70,
      270,
      0,
      [
        [230, 208, 62, 56],
        [440, 200, 51, -44],
      ],
    ],
    ['Drawbridge', 322, 52, 200, -115, [[355, 187, 42, 80]]],
    [
      'Crossing',
      243,
      94,
      230,
      82,
      [
        [266, 246, 43, 62],
        [484, 238, 56, 35],
      ],
    ],
    [
      'Quiet eye',
      230,
      109,
      240,
      -58,
      [
        [198, 202, 45, 40],
        [388, 165, 37, -65],
      ],
    ],
    [
      'The falls',
      300,
      75,
      193,
      100,
      [
        [172, 240, 39, 61],
        [313, 209, 40, 35],
        [468, 199, 48, -40],
      ],
    ],
    [
      'Black kite',
      238,
      123,
      180,
      -87,
      [
        [198, 173, 49, 54],
        [393, 175, 48, -54],
      ],
    ],
    [
      'Final bow',
      253,
      110,
      311,
      72,
      [
        [190, 216, 38, 72],
        [346, 174, 35, -56],
        [461, 197, 35, 54],
      ],
    ],
  ];
  const wave = (k, t) => Math.sin((2 * Math.PI * t) / events[k][3]);
  const center = (k, t) => events[k][1] + events[k][2] * wave(k, t);
  const gate = (k, g, t) => g[1] + g[3] * wave(k, t + g[0] / 3);
  function pos(k, angle, power, ticks) {
    const a = (angle * Math.PI) / 180,
      speed = power * 8,
      t = ticks / 120;
    return [
      62 + speed * Math.cos(a) * t + (events[k][4] * t * t) / 2,
      312 - speed * Math.sin(a) * t + 228 * t * t,
    ];
  }
  function flight(k, delay, angle, power) {
    const path = [[62, 312]],
      gates = events[k][5];
    for (let t = 1; t < 500; t++) {
      let [x, y] = pos(k, angle, power, t);
      const [px, py] = path.at(-1);
      for (const g of [...gates, [596]]) {
        if (x < g[0] || px >= g[0]) continue;
        const scale = (g[0] - px) / (x - px),
          hit = py + (y - py) * scale,
          when = delay + t - 1 + scale;
        if (g.length === 1) {
          const offset = hit - center(k, when),
            gap = Math.abs(offset);
          path.push([596, hit]);
          return {
            path,
            offset,
            points: gap < 10 ? 10 : gap < 25 ? 7 : gap < 43 ? 4 : gap < 60 ? 2 : 0,
            reason: offset > 0 ? 'low' : 'high',
          };
        }
        if (Math.abs(hit - gate(k, g, when)) >= g[2]) {
          path.push([g[0], hit]);
          return { path, points: 0, reason: 'gate' };
        }
      }
      path.push([x, y]);
      if (y > 430 || y < 8 || x < 0) break;
    }
    return { path, points: 0, reason: 'bounds' };
  }
  function total(k, log) {
    return log.reduce((sum, v) => sum + flight(k, ...v).points, 0);
  }
  function valid(k, log, shot) {
    const [delay, angle, power] = shot;
    return (
      log.length < 3 &&
      !log.some((v) => v[2] === power) &&
      delay >= 0 &&
      delay < events[k][3] &&
      angle >= 5 &&
      angle <= 60 &&
      power >= 60 &&
      power <= 100
    );
  }
  function archery({ s, metrics, button, canvas, hotkeys, guide, loop, score, say }) {
    const { c, point, bg, dot, rect, line, text } = canvas(
      'Archery range. Tap the sky to aim and use the lower strips to set draw strength and time.',
      660,
      560,
    );
    const gold = '#ffe387',
      white = '#fff6dd',
      ink = '#15152f',
      pink = '#ff7399',
      aqua = '#73e7df',
      violet = '#9673cb',
      grey = '#9899bf';
    let a,
      k,
      log,
      shot,
      elapsed = 0,
      note = '',
      ghost,
      show = false;
    function paint() {
      bg('#24254c');
      const [delay, angle, power] = s.aim[k],
        t = delay + (shot ? elapsed : 0);
      dot(470, 87, 45, '#ffbe8d');
      dot(448, 73, 41, '#24254c');
      for (let x = 0; x < 660; x += 7) {
        const h = 323 + 34 * Math.cos(x / 50) + 30 * Math.sin(x / 93);
        rect(x, h, 7, 436 - h, '#423971');
        const j = 380 + 24 * Math.cos(x / 31);
        rect(x, j, 7, 436 - j, '#181b39');
      }
      rect(0, 429, 660, 8, violet);
      for (const g of a[5]) {
        const [x, , r] = g,
          y = gate(k, g, t);
        for (let dir of [-1, 1]) {
          const edge = y + dir * r;
          rect(x - 6, dir < 0 ? 0 : edge, 12, dir < 0 ? edge : 430 - edge, '#824e88');
          rect(x - 10, edge - 5, 20, 10, pink);
        }
      }
      const cy = center(k, t);
      line(619, 30, 619, 413, '#827794', 5);
      for (const [r, col] of [
        [60, white],
        [43, pink],
        [25, white],
        [10, gold],
      ]) {
        rect(596, cy - r, 34, 2 * r, col);
        line(596, cy - r, 630, cy - r, ink, 2);
        line(596, cy + r, 630, cy + r, ink, 2);
      }
      dot(595, cy, 5, ink);
      const [x, y] = pos(k, angle, power, 10),
        ang = (angle * Math.PI) / 180;
      line(48, 346, 27, 410, white, 10);
      line(48, 346, 74, 410, white, 10);
      line(46, 345, 39, 310, aqua, 17);
      dot(34, 288, 14, white);
      rect(17, 280, 22, 9, pink);
      const hand = [62 + 22 * Math.cos(ang), 312 - 22 * Math.sin(ang)];
      line(39, 310, ...hand, aqua, 10);
      const pull = [62 - (power - 60) * 0.7 * Math.cos(ang), 312 + (power - 60) * 0.7 * Math.sin(ang)];
      for (const dir of [-1, 1]) {
        const end = [62 + dir * 43 * Math.sin(ang), 312 + dir * 43 * Math.cos(ang)];
        line(...hand, ...end, gold, 5);
        line(...end, ...pull, white, 2);
      }
      line(...pull, x, y, white, 3);
      dot(x, y, 4, gold);
      if (ghost) for (let i = 0; i < ghost.path.length; i += 4) dot(...ghost.path[i], 2.5, '#c7a0f6');
      const p = shot || flight(k, delay, angle, power);
      const stop = shot
        ? Math.min(p.path.length - 1, Math.floor(elapsed))
        : Math.min(p.path.length - 1, show ? p.path.length : 32);
      for (let i = 14; i <= stop; i += 4) dot(...p.path[i], 3, shot ? gold : aqua);
      if (shot) {
        line(...p.path[Math.max(0, stop - 8)], ...p.path[stop], white, 3);
        dot(...p.path[stop], 5, gold);
      } else if (show) {
        const [x, y] = p.path.at(-1);
        dot(x, y, 7, gold);
        if (p.offset !== undefined) line(583, y - p.offset, 639, y - p.offset, aqua, 4);
      }
      rect(5, 5, 147, 68, ink);
      text(angle + '°  ' + power + '%', 79, 23, 23, white);
      text(a[4] ? (a[4] > 0 ? '→ ' : '← ') + Math.abs(a[4]) : 'Calm', 79, 55, 21, aqua);
      log.forEach((v, i) => {
        const x = 53 + i * 69;
        dot(x, 104, 25, ink);
        text(flight(k, ...v).points, x, 104, 23, gold);
      });
      rect(0, 438, 660, 122, ink);
      text('Draw', 55, 468, 23, white);
      for (let i = 0; i <= 8; i++) {
        const x = 131 + i * 61,
          v = 60 + i * 5,
          spent = log.some((w) => w[2] === v);
        rect(x - 27, 447, 54, 43, power === v ? gold : '#393658');
        text(spent ? '×' : v, x, 469, 22, power === v ? ink : spent ? grey : white);
      }
      text('Time', 55, 526, 23, white);
      rect(105, 521, 524, 7, violet);
      dot(105 + (524 * delay) / (a[3] - 1), 525, 11, aqua);
      text(delay + ' ticks', 365, 506, 18, white);
    }
    function update(action = 0) {
      const value = total(k, log),
        finished = log.length === 3;
      if (finished) s.best[k] = Math.max(s.best[k], value);
      const wins = s.best.filter((n) => n >= 18).length;
      metrics(
        [k + 1 + '/12', a[0]],
        ['Score', value + '/30'],
        ['Best', s.best[k]],
        ['Cleared', wins + '/12'],
      );
      for (const b of controls) b.disabled = !!shot || finished;
      release.disabled = !!shot || !valid(k, log, s.aim[k]);
      undo.disabled = retry.disabled = !!shot || !log.length;
      prev.disabled = next.disabled = !!shot;
      guideBtn.textContent = show ? 'Hide trace' : 'Show trace';
      say(
        finished
          ? (value >= 30
              ? 'Perfect round!'
              : value >= 18
                ? 'Range cleared!'
                : 'Need 18. Undo and adjust a shot.') +
              ' Three draws scored ' +
              value +
              '.'
          : shot
            ? 'Arrow in flight…'
            : note ||
              (show
                ? 'Gold dot predicts impact. The blue bar marks the moving bullseye at arrival.'
                : 'Use three different draw strengths. Purple dots show your last shot.'),
      );
      paint();
      score(wins, action);
    }
    function load() {
      k = s.page;
      a = events[k];
      log = s.logs[k];
      note = '';
      ghost = log.length ? flight(k, ...log.at(-1)) : null;
      show = false;
      update();
    }
    function aim(i, v) {
      if (shot || log.length === 3) return;
      const value = Math.min([a[3] - 1, 60, 100][i], Math.max([0, 5, 60][i], v));
      if (i === 2 && log.some((w) => w[2] === value)) {
        note = 'Already fired at ' + value + '%. Pick a different draw.';
        update();
        return;
      }
      s.aim[k][i] = value;
      note = '';
      update();
    }
    function change(i, dir) {
      let value = s.aim[k][i] + dir;
      if (i === 2) while (log.some((v) => v[2] === value)) value += dir;
      aim(i, value);
    }
    function fire() {
      if (shot || !valid(k, log, s.aim[k])) return;
      shot = flight(k, ...s.aim[k]);
      elapsed = 0;
      update();
    }
    function land() {
      log.push([...s.aim[k]]);
      ghost = shot;
      shot = null;
      const p = ghost;
      note =
        p.points === 10
          ? 'Bullseye! New draw strength selected.'
          : p.points +
            ' points. ' +
            (p.reason === 'gate'
              ? 'Clipped the gate. Try a different time.'
              : p.reason === 'bounds'
                ? 'Out of bounds.'
                : Math.round(Math.abs(p.offset)) + ' pixels ' + p.reason + '.');
      for (let j = 5; j < 45; j += 5) {
        const v = 60 + ((s.aim[k][2] - 60 + j) % 45);
        if (!log.some((w) => w[2] === v)) {
          s.aim[k][2] = v;
          break;
        }
      }
      update(1);
    }
    function back() {
      if (shot || !log.length) return;
      s.aim[k] = log.pop();
      load();
    }
    function page(d) {
      if (shot) return;
      s.page = (k + 12 + d) % 12;
      load();
    }
    function toggle() {
      show = !show;
      note = '';
      update();
    }
    const release = button('Shoot', fire),
      controls = [],
      keys = { x: fire, ' ': fire, z: back, h: toggle, '[': () => page(-1), ']': () => page(1) };
    for (const [key, label, i, d] of [
      ['ArrowUp', 'Aim ↑', 1, 1],
      ['ArrowDown', 'Aim ↓', 1, -1],
      ['ArrowLeft', 'Time −', 0, -10],
      ['ArrowRight', 'Time +', 0, 10],
      ['a', 'Draw −', 2, -5],
      ['d', 'Draw +', 2, 5],
    ]) {
      keys[key] = () => change(i, d);
      controls.push(button(label, keys[key]));
    }
    const guideBtn = button('Show trace', toggle),
      undo = button('Undo', back),
      retry = button('Retry', () => {
        s.logs[k] = [];
        load();
      }),
      prev = button('‹ Range', keys['[']),
      next = button('Range ›', keys[']']);
    hotkeys(keys);
    c.onpointerdown = (e) => {
      const [x, y] = point(e);
      if (y >= 495) aim(0, Math.round(((x - 105) / 524) * (a[3] - 1)));
      else if (y >= 436 && x > 100) aim(2, 60 + 5 * Math.round((x - 131) / 61));
      else if (x > 62) aim(1, Math.round((Math.atan2(312 - y, x - 62) * 180) / Math.PI));
    };
    guide(
      'Score 18 from three arrows to clear a range. Gold centers score 10. Tap the sky to set angle, the numbers for draw and the clock to time moving gates. Up/down aim, A/D set draw, left/right shift time. X shoots, Z undoes, H previews the full arc. Each draw strength works once per round.',
    );
    load();
    loop((dt) => {
      if (!shot) return;
      elapsed += dt * 120;
      if (elapsed >= shot.path.length - 1) land();
      else paint();
    });
  }
  if (typeof module !== 'undefined')
    module.exports = { archery, events, flight, valid, total, center, gate };
  else root.Cabinets.games.archery = archery;
})(globalThis);
