(function (root) {
  'use strict';
  const names = ['Satellite graveyard', 'Broken armada', 'Twin lanes', 'Ice belt', 'Last light'];
  function game(level, random = Math.random) {
    const s = {
      level,
      x: 400,
      y: 220,
      vx: 0,
      vy: 0,
      life: 3,
      time: 55 + level * 4,
      inv: 0,
      charge: 1,
      boost: 0,
      items: [],
      caught: 0,
      combo: 0,
      chain: 0,
      points: 0,
      won: false,
      lost: false,
    };
    for (let i = 0; i < 18 + level * 4; i++) {
      const a = random() * Math.PI * 2,
        r = 90 + random() * 105;
      const size = i < 10 ? 5 : i < 18 ? 9 : i < 26 ? 13 : 17;
      s.items.push({
        x: 400 + 1.65 * r * Math.cos(a),
        y: 220 + r * Math.sin(a),
        vx: random() * 60 - 30,
        vy: random() * 60 - 30,
        size,
        spin: a,
        type: 'junk',
      });
    }
    for (let i = 0; i <= level; i++) {
      const angle = (i * 2 * Math.PI) / (level + 1);
      s.items.push({
        x: 400 + Math.cos(angle) * 290,
        y: 220 + Math.sin(angle) * 180,
        vx: (i % 2 ? 1 : -1) * (48 + level * 9),
        vy: 38 + i * 8,
        size: 13,
        type: 'ship',
        spin: angle,
      });
    }
    return s;
  }
  const radius = (s) => 9 + Math.sqrt(s.caught) * 2.75;
  function pulse(s) {
    if (s.charge < 1 || s.won || s.lost) return;
    s.charge = 0;
    s.boost = 0.65;
    for (const b of s.items)
      if (b.type === 'ship') {
        const x = b.x - s.x,
          y = b.y - s.y,
          d = Math.hypot(x, y) || 1;
        if (d < 175) {
          b.vx = (185 * x) / d;
          b.vy = (185 * y) / d;
        }
      }
  }
  const bound = (v, max) => Math.min(max, Math.max(0, v));
  function step(s, dt, target) {
    if (s.won || s.lost) return;
    s.time = Math.max(0, s.time - dt);
    s.inv = Math.max(0, s.inv - dt);
    s.boost = Math.max(0, s.boost - dt);
    s.charge = Math.min(1, s.charge + dt / 4);
    s.chain -= dt;
    if (s.chain < 0) s.combo = 0;
    const speed = 360,
      dx = target[0] - s.x,
      dy = target[1] - s.y,
      d = Math.hypot(dx, dy);
    const k = Math.min(1, dt * 8),
      f = Math.min(9, speed / (d || 1));
    s.vx += (dx * f - s.vx) * k;
    s.vy += (dy * f - s.vy) * k;
    s.x = bound(s.x + s.vx * dt, 800);
    s.y = bound(s.y + s.vy * dt, 440);
    const r = radius(s);
    s.items = s.items.filter((b) => {
      const ship = b.type === 'ship',
        x = s.x - b.x,
        y = s.y - b.y,
        l = Math.hypot(x, y) || 0.01;
      b.spin += dt;
      if (!ship && l < (s.boost ? 180 : 86) + r && b.size <= r) {
        const pull = (dt * (s.boost ? 1450 : 550)) / l;
        b.vx += x * pull;
        b.vy += y * pull;
      }
      if (l < r + b.size * 0.7) {
        if (ship) {
          if (!s.inv && !s.boost) {
            s.life--;
            s.inv = 1.5;
            s.combo = 0;
          }
        } else if (b.size <= r) {
          s.caught++;
          s.combo = Math.min(8, s.combo + 1);
          s.chain = 2;
          s.points += 10 * s.combo * b.size;
          return false;
        } else {
          b.vx = (-x * 180) / l;
          b.vy = (-y * 180) / l;
        }
      }
      const cap = ship ? 95 + 10 * s.level : 240,
        v = Math.hypot(b.vx, b.vy);
      if (v > cap) {
        b.vx *= cap / v;
        b.vy *= cap / v;
      }
      b.x += dt * b.vx;
      b.y += dt * b.vy;
      if (b.x < b.size || b.x > 800 - b.size) {
        b.vx *= -1;
        b.x = Math.max(b.size, Math.min(800 - b.size, b.x));
      }
      if (b.y < b.size || b.y > 440 - b.size) {
        b.vy *= -1;
        b.y = Math.max(b.size, Math.min(440 - b.size, b.y));
      }
      return true;
    });
    s.lost = !s.life || s.time === 0;
    s.won = !s.lost && s.items.every((b) => b.type === 'ship');
  }
  function janitor(u) {
    const { canvas, s, button, metrics, say, score, guide, loop } = u;
    const { bg, rect, dot, text, line, ctx, c, point } = canvas('Black hole salvage field', 800, 440);
    guide(
      'Steer with pointer, touch or arrows. Eat gold wreckage to grow. Gray chunks are too large for now. Avoid the pink ships. Pulse with Space for a short shield, stronger pull and ship repulsion. Chain pickups within two seconds for a multiplier.',
    );
    let level = Math.min(4, s.contracts),
      world = game(level),
      target = [400, 220],
      running = false,
      paused = false;
    const down = new Set();
    const play = button('Start contract', begin, u.keys, 'primary');
    const use = button('Pulse', () => {
      if (running && !paused) pulse(world);
    });
    function suspend() {
      if (!running) return;
      paused = !paused;
      hold.textContent = paused ? 'Resume' : 'Pause';
      down.clear();
    }
    const hold = button('Pause', suspend);
    const prev = button('‹ Contract', () => select(level - 1)),
      next = button('Next ›', () => select(level + 1));
    function select(i) {
      level = i;
      world = game(i);
      play.textContent = 'Start contract';
      say(names[level] + ' · Clear all gold wreckage. Keep the pink ships safe.');
      update();
    }
    function update() {
      const a = world;
      prev.disabled = running || !level;
      next.disabled = running || level >= Math.min(4, s.contracts);
      hold.disabled = !running;
      use.disabled = !running || paused || a.charge < 1;
      play.hidden = running;
      metrics(
        ['Contract', level + 1 + ' / 5'],
        ['Hull', '♥'.repeat(a.life) || '—'],
        ['Junk', 18 + 4 * level - a.caught],
        ['Time', Math.ceil(a.time) + 's'],
        ['Points', a.points],
      );
    }
    function begin() {
      world = game(level);
      target = [400, 220];
      running = true;
      paused = false;
      hold.textContent = 'Pause';
      say(names[level] + ' · Pulse to repel ships.');
      update();
    }
    select(level);
    function aim(e) {
      if (running && !paused) target = point(e);
    }
    c.onpointerdown = (e) => {
      c.setPointerCapture(e.pointerId);
      aim(e);
    };
    c.onpointermove = aim;
    document.addEventListener('keydown', (e) => {
      if (e.key.startsWith('Arrow')) {
        down.add(e.key.slice(5));
        e.preventDefault();
      }
      if (e.code === 'Space' && running && e.target !== hold) {
        e.preventDefault();
        if (!paused) pulse(world);
      }
      if (e.key === 'p' && !e.repeat) suspend();
    });
    document.addEventListener('keyup', (e) => down.delete(e.key.slice(5)));
    window.addEventListener('blur', () => {
      down.clear();
      if (running && !paused) suspend();
    });
    loop((dt, t) => {
      const a = world;
      if (running && !paused) {
        if (down.size)
          target = [
            a.x + 80 * (down.has('Right') - down.has('Left')),
            a.y + 80 * (down.has('Down') - down.has('Up')),
          ];
        const steps = Math.ceil(dt * 90);
        for (let i = 0; i < steps; i++) step(a, dt / steps, target);
        if (a.lost || a.won) {
          running = false;
          if (a.won) {
            s.contracts = Math.max(s.contracts, level + 1);
            s.best = Math.max(s.best, a.points);
          }
          score(s.contracts, 1);
          say(
            (a.won
              ? 'Sector clean! Best haul ' + s.best
              : a.life
                ? 'Time expired.'
                : 'Ship collision. Try pulsing before a close pass.') +
              ' · ' +
              a.points +
              ' points',
          );
          play.textContent = 'Replay contract';
        }
        update();
      }
      bg('#10122a');
      for (let i = 0; i < 3; i++) {
        ctx.beginPath();
        ctx.ellipse(400, 220, 150 + 110 * i, 95 + 50 * i, -0.16, 0, Math.PI * 2);
        ctx.strokeStyle = '#54487966';
        ctx.lineWidth = 2;
        ctx.stroke();
      }
      const r = radius(a);
      for (const b of a.items) {
        ctx.save();
        ctx.translate(b.x, b.y);
        if (b.type === 'ship') {
          ctx.rotate(Math.atan2(b.vy, b.vx));
          rect(-16, -4, 30, 8, '#ffe2df');
          rect(-10, -15, 10, 30, '#ff6e95');
          rect(-19, -3, 7, 6, '#ffc663');
          dot(6, 0, 4, '#fb5687');
        } else {
          ctx.rotate(b.spin);
          const n = b.size;
          rect(-n, -n, n * 2, n * 2, r >= n ? '#f5ba55' : '#727693');
          rect(-n + 2, -n + 2, n, 4, r >= n ? '#fff1a7' : '#969ab0');
          rect(0, 0, n - 2, n - 2, '#473144');
        }
        ctx.restore();
      }
      if (a.boost) dot(a.x, a.y, 180 * (1 - a.boost / 0.7), '#80edf23b');
      for (let i = 0; i < 3; i++) dot(a.x, a.y, r + 18 - i * 5, '#c591ff26');
      dot(a.x, a.y, r + 3, a.inv ? '#ff6a93' : a.boost ? '#7ffffc' : '#cbacff');
      dot(a.x, a.y, r, '#060515');
      ctx.beginPath();
      ctx.ellipse(a.x, a.y, r * 1.8, r * 0.4, -0.36, 0, Math.PI);
      ctx.strokeStyle = '#f9dcff';
      ctx.lineWidth = 4;
      ctx.stroke();
      if (a.combo > 1) text('×' + a.combo, a.x, a.y - r - 21, 21, '#ffe997');
      rect(18, 416, 140, 7, '#3e365e');
      rect(18, 416, 140 * a.charge, 7, '#80edf2');
      if (!running || paused) {
        rect(115, 173, 570, 94, '#14132bf0');
        text(
          paused ? 'Paused' : a.won ? 'Sector clear' : a.lost ? 'Signal lost' : names[level],
          400,
          205,
          28,
          '#efd7ff',
        );
        text(
          paused ? 'Resume when ready' : a.won ? 'Contract complete' : 'Collect gold • Avoid pink ships',
          400,
          239,
          18,
        );
      }
    });
  }
  const api = { game, step, pulse, radius, janitor };
  if (typeof module !== 'undefined') module.exports = api;
  else root.Cabinets.games.janitor = janitor;
})(globalThis);
