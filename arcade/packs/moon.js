(function (root) {
  'use strict';
  const W = 40,
    H = 20,
    R = 142,
    X = 496,
    Y = 180,
    PI = Math.PI;
  const colors = ['#acb4c8', '#fa7a80', '#ffc365', '#61dfc0', '#86b5ff', '#cf92ff'];
  const rgb = colors.map((c) => parseInt(c.slice(1), 16));
  const mod = (n, d) => ((n % d) + d) % d;
  function vector(i) {
    const a = (((i % W) + 0.5) * 2 * PI) / W,
      b = ((Math.floor(i / W) + 0.5) / H - 0.5) * PI;
    return [Math.sin(a) * Math.cos(b), Math.sin(b), Math.cos(a) * Math.cos(b)];
  }
  const cells = Array.from({ length: W * H }, (_, i) => vector(i));
  function map(x, y, yaw, pitch) {
    const u = (x - X) / R,
      v = (y - Y) / R,
      q = 1 - u * u - v * v;
    if (q < 0) return -1;
    const z = Math.sqrt(q),
      a = ((yaw + 0.5) * 2 * PI) / W,
      b = ((pitch + 0.5) * PI) / H;
    const lon = Math.atan2(u, z * Math.cos(b) - v * Math.sin(b)) + a;
    const lat = Math.asin(Math.max(-1, Math.min(1, v * Math.cos(b) + z * Math.sin(b))));
    return (
      Math.min(H - 1, Math.floor(H * (lat / PI + 0.5))) * W + mod(Math.floor((lon * W) / (2 * PI)), W)
    );
  }
  const count = (s) => s.grid.reduce((n, x) => n + (x ? 1 : 0), 0);
  function splash(s, i) {
    if (i < 0 || i >= 800 || !Number.isInteger(i)) return 0;
    const [x, y, z] = cells[i],
      limit = Math.cos(
        (s.mode === 1 ? 0.37 : s.mode === 2 ? 0.11 : 0.235) +
          Math.min(4, Math.floor(s.best / 160)) * 0.024,
      );
    let fresh = 0;
    for (let j = 0; j < 800; j++) {
      const [a, b, c] = cells[j];
      if (a * x + b * y + c * z < limit) continue;
      if (!s.grid[j]) fresh++;
      if (!s.grid[j] || s.mode !== 1) s.grid[j] = s.color;
    }
    return fresh;
  }
  const wind = (s) => [0, 28, -24, 36, -40, 15, -18, 0][s.shots % 8];
  function trajectory(s, x, y, f) {
    const duration = [1, 1.35, 0.72][s.mode],
      lift = 65 * duration;
    return [
      76 + (x - 76) * f + wind(s) * duration * duration * f * f,
      324 + (y - 324) * f - 4 * lift * f * (1 - f),
    ];
  }
  function launch(s, x, y) {
    const [a, b] = trajectory(s, x, y, 1),
      idx = map(a, b, s.yaw, s.pitch);
    s.shots++;
    const n = splash(s, idx);
    s.best = count(s);
    return n;
  }
  function locate(s) {
    const i = s.grid.indexOf(0);
    if (i < 0) return false;
    s.yaw = i % W;
    s.pitch = Math.floor(i / W) - H / 2;
    return true;
  }
  function moon(u) {
    const { s, canvas, metrics, button, say, guide, score, loop, hotkeys } = u;
    const { ctx, c, bg, text, rect, dot, line, point } = canvas(
      'Launch paint from a lunar lander. Tap a surface point, check the wind-adjusted crosshair, then launch.',
      760,
      410,
    );
    const names = ['', 'Coral', 'Amber', 'Mint', 'Sky', 'Orchid'],
      modes = ['Standard', 'Cloud', 'Dart'],
      gold = '#ffda90',
      cream = '#fff4dd';
    let x = X,
      y = Y,
      flight = null,
      sparks = [],
      dirty = true;
    const tex = ctx.createImageData(R * 2, R * 2);
    function turn(dx, dy) {
      if (flight) return;
      s.yaw = mod(s.yaw + dx, W);
      s.pitch = Math.max(-10, Math.min(9, s.pitch + dy));
      dirty = true;
      refresh();
    }
    function aim(dx, dy) {
      if (flight) return;
      x = Math.max(280, Math.min(719, x + dx));
      y = Math.max(18, Math.min(342, y + dy));
    }
    function shoot() {
      if (flight) return;
      flight = { start: performance.now() };
      refresh();
    }
    const fire = button('Launch · Space', shoot);
    const controls = [
      button('↶ West', () => turn(-4, 0)),
      button('East ↷', () => turn(4, 0)),
      button('North', () => turn(0, -3)),
      button('South', () => turn(0, 3)),
    ];
    const mode = button('Standard', () => {
      s.mode = (s.mode + 1) % 3;
      refresh();
      say(
        [
          'Balanced splash and flight.',
          'Wide splash. Drifts further and leaves existing colors intact.',
          'Small splash. Fast and steady for details.',
        ][s.mode],
      );
    });
    const tint = button('Coral', () => {
      s.color = (s.color % 5) + 1;
      refresh();
    });
    const find = button('Find bare spot', () => {
      if (locate(s)) {
        dirty = true;
        refresh();
        say('Unpainted ground near the center. Adjust the target for wind.');
      }
    });
    function refresh() {
      metrics(
        ['Coverage', Math.floor(s.best / 8) + '%'],
        ['Unpainted', 800 - s.best],
        ['Capsules', s.shots],
        ['Wind', (wind(s) > 0 ? '+' : '') + wind(s)],
      );
      score(s.best);
      for (const b of [...controls, fire, mode, tint, find]) b.disabled = !!flight;
      find.disabled = !!flight || s.best === 800;
      controls[2].disabled = !!flight || s.pitch === -10;
      controls[3].disabled = !!flight || s.pitch === 9;
      mode.textContent = modes[s.mode] + ' ›';
      tint.textContent = names[s.color] + ' ›';
      tint.style.color = colors[s.color];
    }
    c.onpointerdown = (e) => {
      if (flight) return;
      const [a, b] = point(e);
      if (a < 260) return shoot();
      x = a;
      y = b;
      aim(0, 0);
    };
    hotkeys({
      ' ': shoot,
      ArrowLeft: () => aim(-9, 0),
      ArrowRight: () => aim(9, 0),
      ArrowUp: () => aim(0, -9),
      ArrowDown: () => aim(0, 9),
      a: () => turn(-4, 0),
      d: () => turn(4, 0),
      w: () => turn(0, -3),
      s: () => turn(0, 3),
    });
    function impact() {
      const [a, b] = trajectory(s, x, y, 1),
        old = s.best,
        n = launch(s, x, y);
      dirty = true;
      flight = null;
      if (map(a, b, s.yaw, s.pitch) >= 0)
        for (let i = 0; i < 30; i++)
          sparks.push([
            a,
            b,
            Math.cos(i * 2) * ((i * 11) % 115),
            Math.sin(i * 2) * ((i * 11) % 115),
            0.7,
            colors[s.color],
          ]);
      say(
        old < 800 && s.best === 800
          ? 'The last crater is painted! Keep decorating or restart for a lower capsule count.'
          : n
            ? 'Covered ' +
              n +
              ' fresh patches. ' +
              (Math.floor(old / 160) !== Math.floor(s.best / 160)
                ? 'Nozzle upgraded!'
                : 'Turn the moon to reach more.')
            : map(a, b, s.yaw, s.pitch) < 0
              ? 'Off into space. Keep the landing cross inside the moon.'
              : 'Repainted. Turn the globe to reach bare ground.',
      );
      refresh();
    }
    function texture() {
      const data = tex.data;
      for (let j = -R; j < R; j++)
        for (let i = -R; i < R; i++) {
          const idx = map(X + i, Y + j, s.yaw, s.pitch),
            p = 4 * ((j + R) * R * 2 + i + R);
          if (idx < 0) {
            data[p] = 12;
            data[p + 1] = 16;
            data[p + 2] = 39;
            data[p + 3] = 255;
            continue;
          }
          const k = s.grid[idx],
            v = rgb[k],
            z = Math.sqrt(Math.max(0, 1 - (i * i + j * j) / (R * R)));
          const shade =
            (0.59 + 0.41 * z - (0.15 * i) / R - (0.19 * j) / R) * (1 - ((idx * 137) % 19) * 0.008);
          for (let a = 0; a < 3; a++) data[p + a] = ((v >> (16 - a * 8)) & 255) * shade;
          data[p + 3] = 255;
        }
      dirty = false;
    }
    function draw(dt, t) {
      bg('#0c1027');
      if (dirty) texture();
      ctx.putImageData(tex, X - R, Y - R);
      for (let i = 0; i < 34; i++)
        dot((i * 17 + 43) % 310, 58 + ((i * 113) % 210), i % 5 === 0 ? 2 : 1, cream);
      for (let a = 0; a < 280; a += 5)
        rect(a, 358 + 12 * Math.sin(a * 0.062) + a * 0.13, 5, 80, '#425373');
      rect(34, 316, 88, 39, '#a2bedb');
      rect(53, 314, 34, 29, '#39476b');
      rect(38, 336, 76, 8, gold);
      dot(50, 357, 12, '#202339');
      dot(107, 357, 12, '#202339');
      const p = trajectory(s, x, y, 0.08);
      line(76, 324, p[0], p[1], cream, 18);
      dot(76, 324, 11, colors[s.color]);
      rect(24, 40, 235, 100, '#1c2444');
      text('LUNAR SURVEY', 42, 64, 20, gold, 'left');
      text('LONG ' + (s.yaw + 0.5) * 9 + '°', 42, 94, 19, cream, 'left');
      text(
        'LAT  ' + Math.abs((s.pitch + 0.5) * 9) + '° ' + (s.pitch < 0 ? 'N' : 'S'),
        42,
        120,
        19,
        cream,
        'left',
      );
      for (let i = 0; i < 800; i++)
        rect(
          24 + (i % 40) * 5,
          151 + Math.floor(i / 40) * 5,
          5,
          5,
          s.grid[i] ? colors[s.grid[i]] : '#2c3551',
        );
      const [a, b] = trajectory(s, x, y, 1),
        valid = map(a, b, s.yaw, s.pitch) >= 0;
      for (let i = 1; i < 24; i++) {
        const [xx, yy] = trajectory(s, x, y, i / 24);
        dot(xx, yy, 2, '#fff9');
      }
      dot(x, y, 4, gold);
      line(a - 13, b, a + 13, b, valid ? cream : '#ff5263', 3);
      line(a, b - 13, a, b + 13, valid ? cream : '#ff5263', 3);
      if (flight) {
        const fraction = Math.max(0, (t - flight.start) / [1000, 1350, 720][s.mode]);
        const [cx, cy] = trajectory(s, x, y, Math.min(1, fraction));
        dot(cx, cy, 11, cream);
        dot(cx, cy, 8, colors[s.color]);
        if (fraction >= 1) impact();
      }
      for (const v of sparks) {
        v[0] += v[2] * dt;
        v[1] += v[3] * dt;
        v[4] -= dt;
        dot(v[0], v[1], Math.max(0, v[4] * 8), v[5]);
      }
      sparks = sparks.filter((v) => v[4] > 0);
      text('● AIM    + LANDING', 492, 357, 20, gold);
      rect(300, 383, 393, 8, '#28304c');
      rect(300, 383, (393 * s.best) / 800, 8, colors[s.color]);
    }
    guide(
      'Tap the moon or use arrows to set a gold aim point. The cross shows where wind will carry the paint. Launch with Space. Turn the moon with WASD or the compass buttons. Switch between a drifting cloud, a standard splash and a precise dart. Every 20% widens your nozzle. Cover all 800 patches in as few shots as possible.',
    );
    say('Aim at the moon and launch a capsule. The flat survey on the left includes the far side.');
    refresh();
    loop((dt, t) => draw(dt, t));
  }
  if (typeof module !== 'undefined')
    module.exports = { moon, trajectory, map, vector, launch, splash, locate, count, wind, X, Y };
  else root.Cabinets.games.moon = moon;
})(globalThis);
