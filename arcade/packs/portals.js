(function (root) {
  'use strict';
  // Each row pairs portals. Position, vertical swing and phase are in rink units.
  const rinks = [
    [
      'Twin moons',
      [
        [232, 122, 0, 0],
        [488, 318, 0, 0],
      ],
    ],
    [
      'Underpass',
      [
        [160, 325, 0, 0],
        [560, 115, 0, 0],
      ],
    ],
    [
      'Low tide',
      [
        [216, 220, 118, 0],
        [504, 220, 118, Math.PI],
      ],
    ],
    [
      'Crossfire',
      [
        [224, 104, 0, 0],
        [496, 336, 0, 0],
        [224, 336, 0, 0],
        [496, 104, 0, 0],
      ],
    ],
    [
      'Ghost line',
      [
        [114, 220, 115, 0],
        [606, 220, 115, 2],
      ],
    ],
    [
      'Tilt',
      [
        [192, 146, 65, 0],
        [528, 294, 65, 2],
        [192, 294, 65, 0],
        [528, 146, 65, 2],
      ],
    ],
    [
      'Undertow',
      [
        [296, 220, 114, 0],
        [424, 220, 114, 2],
      ],
    ],
    [
      'Fast lane',
      [
        [116, 130, 65, 0],
        [604, 310, 65, 3],
        [116, 310, 65, 1],
        [604, 130, 65, 4],
      ],
    ],
  ];
  const clamp = (v, a, b) => Math.max(a, Math.min(v, b));
  const tick = 1 / 120;
  function fresh() {
    return {
      points: [0, 0],
      y: [220, 220],
      timer: [0, 0],
      x: 80,
      py: 220,
      vx: 0,
      vy: 0,
      age: 0,
      hits: 0,
      warps: 0,
      used: false,
      aim: 0,
      side: 0,
      target: 220,
    };
  }
  function over(t) {
    return t.points.includes(5);
  }
  function gate(k, t, i) {
    const [x, y, h, p] = rinks[k][1][i];
    return [x, y + h * Math.sin(p + t.age * (0.93 + 0.09 * k))];
  }
  function reach(t, i) {
    const a = 1.4 - t.timer[i];
    return a >= 0.42 ? 0 : 108 * Math.sin((a * Math.PI) / 0.42);
  }
  function pad(t, i) {
    return i ? 665 - reach(t, i) : 55 + reach(t, i);
  }
  function rush(t, i) {
    if (t.vx && t.timer[i] <= 0) t.timer[i] = 1.4;
  }
  function launch(k, t) {
    if (t.vx || over(t)) return;
    const a = t.aim * 0.16,
      speed = 295 + 17 * k;
    t.x = t.side ? 640 : 80;
    t.py = t.y[t.side];
    t.vx = (t.side ? -1 : 1) * Math.cos(a) * speed;
    t.vy = Math.sin(a) * speed;
  }
  // Integrate the puck separately so the assist uses exactly the same path as play.
  function glide(k, t) {
    t.age += tick;
    t.x += tick * t.vx;
    t.py += tick * t.vy;
    if (t.py < 25 || t.py > 415) {
      t.py = t.py < 25 ? 50 - t.py : 830 - t.py;
      t.vy *= -1;
    }
    if (t.used) return;
    for (let i = 0; i < rinks[k][1].length; i++) {
      const [x, y] = gate(k, t, i);
      if (Math.hypot(t.x - x, t.py - y) > 29) continue;
      const [a, b] = gate(k, t, i ^ 1);
      t.x = a;
      t.py = b;
      t.used = true;
      t.warps++;
      break;
    }
  }
  function update(k, t, goals, local = false) {
    if (over(t)) return;
    if (!local) {
      if (!t.vx) t.target = 220 + Math.sin(t.age * 3) * 121;
      else if (Math.round(t.age / tick) % (29 - 2 * k) === 0) {
        const lead = t.vx > 0 ? Math.min(0.04 + k * 0.013, Math.max(0, (665 - t.x) / t.vx)) : 0;
        t.target = t.vx < 0 ? 220 : t.py + t.vy * lead + (41 - 3 * k) * Math.sin(5 * t.age + k);
        if (
          k > 2 &&
          t.vx > 0 &&
          t.x > 452 &&
          t.x < 533 &&
          Math.abs(t.py - t.y[1]) < 54 &&
          Math.sin(t.age * 4) > 0
        )
          rush(t, 1);
      }
    }
    const diff = [];
    for (let i = 0; i < 2; i++) {
      const speed = (i === 1 && !local ? 185 + k * 25 : 506) * tick;
      const y = t.y[i],
        dest = i === 1 && !local ? t.target : goals[i];
      t.y[i] = clamp(y + clamp(dest - y, -speed, speed), 58, 382);
      diff.push((t.y[i] - y) / speed);
      t.timer[i] = Math.max(0, t.timer[i] - tick);
    }
    if (!t.vx) {
      t.py = t.y[t.side];
      return;
    }
    const old = t.x,
      warp = t.warps;
    glide(k, t);
    const i = t.vx > 0 ? 1 : 0,
      sign = i ? -1 : 1,
      x = pad(t, i),
      gap = (t.x - x) * sign;
    if (
      warp === t.warps &&
      gap <= 18 &&
      gap >= -16 &&
      (old - x) * sign >= -10 &&
      Math.abs(t.py - t.y[i]) <= 52
    ) {
      const a = clamp(
        (t.py - t.y[i]) * 0.018 + diff[i] * 0.25 + (t.hits >= 5 ? 0.11 * Math.sin(t.age * 3) : 0),
        -1.07,
        1.07,
      );
      const speed = Math.min(755, Math.hypot(t.vx, t.vy) + 24 + (reach(t, i) > 20 ? 106 : 0));
      t.x = x + 18 * sign;
      t.vx = sign * speed * Math.cos(a);
      t.vy = speed * Math.sin(a);
      t.hits++;
      t.used = false;
      return 'hit';
    }
    if (t.x < 0 || t.x > 720) {
      const winner = t.x < 0 ? 1 : 0;
      t.points[winner]++;
      const side = (t.points[0] + t.points[1]) % 2;
      const round = t.points[0] + t.points[1],
        age = round * 1.27,
        aim = side && !local ? ((round * 3 + k * 5) % 9) - 4 : 0;
      Object.assign(t, fresh(), {
        points: t.points,
        side,
        age,
        aim,
        py: side && !local ? 220 + Math.sin(age * 3) * 121 : 220,
        y: [220, local ? 220 : 220 + Math.sin(age * 3) * 121],
        x: side ? 640 : 80,
      });
      return 'goal';
    }
    if (t.warps !== warp) return 'warp';
  }
  function trail(k, t) {
    const p = { ...t },
      out = [];
    if (!p.vx) launch(k, p);
    for (let j = 0; j < 130; j++) {
      glide(k, p);
      if (p.x < 20 || p.x > 700) break;
      if (j % 5 === 0) out.push([p.x, p.py, p.warps > t.warps]);
    }
    return out;
  }
  function portals(u) {
    const { s, canvas, metrics, loop, hotkeys, button, score, guide, say } = u;
    const { c, ctx, rect, dot, line, text, point, bg } = canvas(
      'Portal Hockey. Move vertically on your half to guide your paddle. Cyan guards the left goal.',
      720,
      518,
    );
    const ink = '#121533',
      white = '#f5fbfc',
      gold = '#ffd36f',
      colors = ['#70f4ef', '#ff8ba6'];
    const slot = () => s.page + (s.local ? 8 : 0);
    let t,
      running,
      goals,
      saveTime,
      carry,
      echo = [],
      flash = 0;
    const fingers = new Map(),
      held = new Set();
    function ice() {
      bg('#12142b');
      rect(0, 15, 720, 410, '#192447');
      for (let j = 0; j < 12; j++) rect(0, 15 + j * 36, 720, 18, '#1c284f');
      const ring = (x, y, r, w, col) => {
        ctx.beginPath();
        ctx.arc(x, y, r, 0, Math.PI * 2);
        ctx.lineWidth = w;
        ctx.strokeStyle = col;
        ctx.stroke();
      };
      ring(360, 220, 80, 4, '#354671');
      line(360, 15, 360, 425, '#354671', 4);
      for (let i = 0; i < 2; i++) {
        const x = i * 720,
          col = colors[i];
        ring(x, 220, 139, 4, '#354671');
        line(x, 16, x, 424, col, 12);
        line(130 + i * 460, 16, 130 + i * 460, 424, '#354671', 3);
      }
      rect(0, 0, 720, 16, ink);
      rect(0, 424, 720, 16, ink);
      for (let i = 0; i < 2; i++) rect(360 * i, 2, 360 * (1 - t.timer[i] / 1.4), 10, colors[i]);
      for (let j = 0; j < rinks[s.page][1].length; j++) {
        const [x, y] = gate(s.page, t, j),
          col = t.used ? '#647092' : j < 2 ? gold : '#cc9bff';
        dot(x, y, 32, ink);
        ring(x, y, 30, 4, col);
        for (let i = 0; i < 4; i++) {
          const a = (i * Math.PI) / 2 + t.age * (j % 2 ? -3 : 3);
          dot(x + 23 * Math.cos(a), y + 23 * Math.sin(a), 4, col);
        }
        text(j < 2 ? 'A' : 'B', x, y, 22, col);
      }
      if (!over(t) && (!t.vx || s.assist))
        for (const [x, y, w] of trail(s.page, t)) dot(x, y, 3, w ? gold : '#98aeda');
      for (let i = 0; i < 2; i++) {
        const x = pad(t, i),
          y = t.y[i],
          col = colors[i];
        if (reach(t, i) > 2) line(i ? 665 : 55, y, x, y, col + '60', 14);
        for (const [w, h, c] of [
          [23, 94, ink],
          [17, 88, col],
          [7, 46, white],
        ])
          rect(x - w / 2, y - h / 2, w, h, c);
      }
      echo.forEach(([x, y], i) => dot(x, y, (i + 1) * 0.93, '#b5ddff58'));
      if (flash > 0) ring(t.x, t.py, 11 + flash * 100, 3, gold);
      dot(t.x, t.py, 14, ink);
      dot(t.x, t.py, 10, white);
      const winner = t.points[0] > t.points[1] ? 0 : 1;
      if (over(t) || (!running && t.vx)) {
        rect(163, 164, 394, 112, ink);
        text(
          over(t) ? ['Cyan wins!', s.local ? 'Rose wins!' : 'Rival wins!'][winner] : 'Time out',
          360,
          201,
          32,
          over(t) ? colors[winner] : white,
        );
        text(over(t) ? 'Play again for a rematch' : 'Resume to play', 360, 244, 22, white);
      }
      rect(0, 440, 720, 78, ink);
      for (let i = 0; i < 2; i++) {
        const x = 98 + i * 524,
          col = colors[i];
        rect(x - 90, 446, 180, 65, t.timer[i] || !running ? '#364367' : col);
        text(
          t.timer[i] ? t.timer[i].toFixed(1) + ' s' : i && !s.local ? 'RIVAL' : 'LUNGE',
          x,
          479,
          25,
          t.timer[i] || !running ? white : ink,
        );
      }
      text(rinks[s.page][0], 360, 463, 25, white);
      text(
        over(t)
          ? 'First to five'
          : t.vx
            ? 'Rally ' + t.hits + ' • ' + t.warps + ' trips'
            : (t.side ? (s.local ? 'Rose' : 'Rival') : 'Cyan') + ' serves',
        360,
        496,
        21,
        t.vx ? gold : colors[t.side],
      );
    }
    function view(msg = '', n = 0) {
      if (t.points[0] === 5 && !s.local) s.won[s.page] = 1;
      metrics(
        ['Rink', s.page + 1 + '/8'],
        ['Cyan', t.points[0]],
        [s.local ? 'Rose' : 'Rival', t.points[1]],
        ['Best rally', s.best[slot()]],
      );
      play.textContent = over(t) ? 'Rematch' : running ? 'Pause' : t.vx ? 'Resume' : 'Serve';
      mode.textContent = s.local ? 'Solo' : 'Two players';
      assist.textContent = s.assist ? 'Hide path' : 'Show path';
      up.disabled = down.disabled = !!t.vx || over(t) || (!s.local && !!t.side);
      lunge.disabled = !running;
      say(
        msg ||
          (over(t)
            ? 'Match over. Play again or try another rink.'
            : running
              ? 'Slide up or down on your half. Lunge into an incoming puck for extra speed.'
              : t.vx
                ? 'Paused. Your rally is saved.'
                : t.side && !s.local
                  ? 'Read the rival’s serve. Set your paddle and tap Serve when ready.'
                  : 'First to five. Move your paddle, aim the dotted line, then serve. Matching rings teleport the puck once per shot.'),
      );
      ice();
      score(
        s.won.reduce((a, b) => a + b),
        n,
      );
    }
    function reset() {
      t = s.matches[slot()];
      running = false;
      goals = t.y.slice();
      carry = flash = saveTime = 0;
      echo = [];
      held.clear();
      fingers.clear();
      view();
    }
    function toggle() {
      if (over(t)) {
        s.matches[slot()] = fresh();
        reset();
        return;
      }
      if (running) {
        running = false;
        held.clear();
        fingers.clear();
        goals = t.y.slice();
        view();
        return;
      }
      launch(s.page, t);
      running = true;
      view('', 1);
    }
    function aim(d) {
      if (t.vx || over(t) || (!s.local && t.side)) return;
      t.aim = clamp(t.aim + d, -5, 5);
      view();
    }
    function boost(i) {
      if (running && (s.local || !i)) rush(t, i);
    }
    const page = (d) => () => {
      s.page = (s.page + d + 8) % 8;
      reset();
    };
    const play = button('', toggle),
      up = button('Aim up', () => aim(-1)),
      down = button('Aim down', () => aim(1)),
      lunge = button('Lunge', () => boost(0));
    function help() {
      s.assist = !s.assist;
      view();
    }
    function swap() {
      s.local = !s.local;
      reset();
    }
    const assist = button('', help),
      mode = button('', swap);
    button('Previous', page(-1));
    button('Next rink', page(1));
    hotkeys({
      ' ': toggle,
      a: () => aim(-1),
      d: () => aim(1),
      f: () => boost(0),
      '/': () => boost(1),
      h: help,
      m: swap,
      n: page(1),
      p: page(-1),
    });
    const dirs = ['w', 's', 'ArrowUp', 'ArrowDown'];
    document.addEventListener('keydown', (e) => {
      if (!dirs.includes(e.key) || e.ctrlKey || e.metaKey || e.altKey) return;
      e.preventDefault();
      held.add(e.key);
    });
    document.addEventListener('keyup', (e) => held.delete(e.key));
    function blur() {
      held.clear();
      fingers.clear();
      if (running) toggle();
    }
    window.addEventListener('blur', blur);
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) blur();
    });
    c.onpointerdown = (e) => {
      if (over(t) || (!running && t.vx)) return;
      const [x, y] = point(e),
        i = Number(s.local && x >= 360);
      if (y >= 440) {
        if (x > 190 && x < 530) toggle();
        else boost(Number(x >= 360));
        return;
      }
      c.setPointerCapture?.(e.pointerId);
      fingers.set(e.pointerId, i);
      goals[i] = clamp(y, 58, 382);
    };
    c.onpointermove = (e) => {
      if (fingers.has(e.pointerId)) goals[fingers.get(e.pointerId)] = clamp(point(e)[1], 58, 382);
    };
    c.onpointerup = c.onpointercancel = (e) => fingers.delete(e.pointerId);
    loop((dt) => {
      if (over(t) || (!running && t.vx)) return;
      if (!running && !held.size && t.y.every((v, i) => v === goals[i])) return;
      carry += dt;
      saveTime += dt;
      flash = Math.max(0, flash - dt);
      while (carry >= tick) {
        carry -= tick;
        for (let i = 0; i < (s.local ? 2 : 1); i++) {
          const keys = i || !s.local ? ['ArrowUp', 'ArrowDown'] : [];
          const dir =
            Number(held.has(keys[1]) || (!i && held.has('s'))) -
            Number(held.has(keys[0]) || (!i && held.has('w')));
          if (dir) goals[i] = clamp(t.y[i] + dir * 506 * tick, 58, 382);
        }
        const event = update(s.page, t, goals, s.local);
        if (event === 'goal') {
          reset();
          view(over(t) ? '' : 'Goal! Choose your position for the next serve.', 1);
          return;
        }
        if (event === 'hit') {
          s.best[slot()] = Math.max(s.best[slot()], t.hits);
          flash = 0.1;
          view('', 1);
        }
        if (event === 'warp') {
          flash = 0.2;
          echo = [];
        }
      }
      if (running) {
        echo.push([t.x, t.py]);
        if (echo.length > 10) echo.shift();
      }
      if (saveTime >= 0.5 || (!running && t.y.every((v, i) => v === goals[i]))) {
        score(s.won.reduce((a, b) => a + b));
        saveTime = 0;
      }
      ice();
    });
    guide(
      'First to five goals. Drag on your half or hold W/S. Use A/D to angle a serve up or down and Space to start or pause. Moving as you strike adds spin. F lunges forward for a faster hit, then recharges along the top rail. Each hit reopens the portals. H previews the path. In two-player mode Rose uses the arrows and / to lunge. Both sides can tap Lunge below the rink. N/P change rinks.',
    );
    reset();
  }
  if (typeof module !== 'undefined')
    module.exports = {
      portals,
      rinks,
      gate,
      fresh,
      reach,
      pad,
      update,
      launch,
      rush,
      over,
      trail,
      glide,
      tick,
    };
  else root.Cabinets.games.portals = portals;
})(globalThis);
