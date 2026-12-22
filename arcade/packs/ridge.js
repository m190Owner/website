(function (root) {
  'use strict';
  // A cross-section of a mountain. Each column holds loose talus above bedrock.
  // Slopes exceeding the angle of repose shed grains. Rain brings layers to life.
  const N = 121,
    cap = 160;
  function height(s, x) {
    return s.rock[x] + s.dust[x];
  }
  function amount(s) {
    return s.rock.reduce((sum, v, i) => sum + v + s.dust[i], 0);
  }
  function profile(s) {
    let peak = 0,
      top = 60,
      trees = 0,
      ice = 0,
      shelf = 0,
      shelves = 0;
    for (let i = 0; i < N; i++) {
      const h = height(s, i);
      if (h > peak) {
        peak = h;
        top = i;
      }
      if (s.trees[i]) trees++;
      if (h >= 94) ice++;
      if (h >= 26 && h <= 65) {
        shelf = shelf && Math.abs(h - height(s, i - 1)) < 2 ? shelf + 1 : 1;
        shelves = Math.max(shelves, shelf);
      } else shelf = 0;
    }
    return { peak, top, trees, ice, shelves };
  }
  const badges = [
    ['Foothill', 'Raise any point to 12 m.', (p) => p.peak >= 12],
    [
      'High meadow',
      'Make a ledge 10 columns wide at 26–65 m. Keep adjacent heights within 1 m.',
      (p) => p.shelves >= 10,
    ],
    ['Forest', 'Grow seven trees on the lower slopes.', (p) => p.trees >= 7],
    ['Lookout', 'Reach 72 m.', (p) => p.peak >= 72],
    ['Glacier', 'Raise ten columns above the snow line at 94 m.', (p) => p.ice >= 10],
    ['Summit', 'Climb to 140 m.', (p) => p.peak >= 140],
  ];
  function record(s) {
    const p = profile(s);
    badges.forEach((b, i) => {
      if (b[2](p)) s.flags |= 1 << i;
    });
    return p;
  }
  function random(s) {
    s.seed = (Math.imul(1664525, s.seed) + 1013904223) >>> 0;
    return s.seed / 4294967296;
  }
  function drop(s, where) {
    let x = Math.min(N - 1, Math.max(0, where));
    // The moving grain always visits a strictly lower neighbor.
    while (true) {
      const left = x > 0 ? height(s, x - 1) : Infinity,
        right = x < N - 1 ? height(s, x + 1) : Infinity;
      const here = height(s, x),
        lowest = Math.min(left, right);
      if (here - lowest < (s.trees[x] ? 4 : 2) && here < cap) break;
      if (lowest >= here) return false;
      x += left === right ? (random(s) < 0.5 ? -1 : 1) : left < right ? -1 : 1;
    }
    s.dust[x]++;
    if (height(s, x) > 76) s.trees[x] = 0;
    return x;
  }
  function climate(s) {
    s.season = (s.season + 1) % 4;
    for (let x = 1; x < N - 1; x++) {
      const h = height(s, x);
      if (
        s.season === 0 &&
        h >= 14 &&
        h <= 66 &&
        !s.trees[x - 1] &&
        !s.trees[x + 1] &&
        Math.abs(height(s, x - 1) - height(s, x + 1)) <= 5 &&
        random(s) < 0.52
      )
        s.trees[x] = 1;
      if (s.season === 3 && s.dust[x] > 1) {
        const n = Math.floor(s.dust[x] / 3);
        s.dust[x] -= n;
        s.rock[x] += n;
      }
    }
  }
  function rain(s, count) {
    let last;
    for (let i = 0; i < count; i++) {
      const radius = [1, 6, 17][s.width];
      const dx = Math.floor(random(s) * (2 * radius + 1)) - radius;
      last = drop(s, s.x + dx);
      if (last === false) continue;
      if (++s.grains % 250 === 0) {
        climate(s);
        record(s);
      }
    }
    return last;
  }
  function wind(s, now) {
    const seconds = Math.max(0, Math.min(14400, (now - s.last) / 1000));
    s.last = Math.max(now, s.last);
    const supply = seconds * s.wind * 0.25 + s.remainder,
      add = Math.floor(supply);
    s.remainder = supply - add;
    const before = s.grains;
    rain(s, Math.min(add, N * cap));
    return s.grains - before;
  }
  function shift(s, dir) {
    const x = s.x;
    if (!s.dust[x] || x + dir < 0 || x + dir >= N || height(s, x + dir) >= cap) return false;
    s.dust[x]--;
    s.dust[x + dir]++;
    if (height(s, x) < 12) s.trees[x] = 0;
    if (height(s, x + dir) > 76) s.trees[x + dir] = 0;
    return true;
  }
  const count = (s) => s.flags.toString(2).replaceAll('0', '').length;
  function erode(s) {
    const radius = [1, 6, 17][s.width];
    let removed = 0;
    for (let x = Math.max(s.x - radius, 0); x <= Math.min(N - 1, s.x + radius); x++) {
      const n = Math.min(6, height(s, x)),
        loose = Math.min(n, s.dust[x]);
      s.dust[x] -= loose;
      s.rock[x] -= n - loose;
      removed += n;
      if (height(s, x) < 12) s.trees[x] = 0;
    }
    s.silt += removed;
    return removed;
  }
  const prices = [60, 220, 580, 1100, 1800, 2600];
  function buy(s) {
    const n = prices[s.wind];
    if (n === undefined || s.grains < n) return false;
    s.wind++;
    return true;
  }
  function ridge(u) {
    const { s, guide, score, button, metrics, say, canvas, loop, hotkeys } = u;
    const { c, bg, rect, line, dot, text, point } = canvas(
      'Mountain cross-section. Drag to scatter rock.',
      726,
      438,
    );
    const seasonNames = ['Spring', 'Summer', 'Autumn', 'Winter'];
    const colors = ['#8ff3b2', '#6cd690', '#f7ad64', '#d7e8fc'];
    let held = false,
      elapsed = 0,
      stamp = 0,
      particles = [],
      focus = 0;
    const deposited = wind(s, Date.now());
    let seen = s.flags;
    guide(
      'Hold or drag on the sky to drop stone. Arrow keys move the chute. Space drops a handful. Change spread to build broad ledges or sharp peaks. Move loose rock with the rake. Carve cuts six metres from the selected spread. Aim for flat ground with Fan. Every 250 grains turns the season. Trees sprout in spring at 14–66 m. Winter compacts dust into bedrock. Wind upgrades use lifetime grains and keep working for four hours away.',
    );
    button('Carve', () => {
      const n = erode(s);
      say(n + ' grains washed out to sea. Landmarks are safe.');
      update();
    });
    button('Drop stone', () => scatter(12), u.keys, 'primary');
    const spread = button('Spread', () => {
      s.width = (s.width + 1) % 3;
      update();
    });
    const left = button('← Rake', () => rake(-1)),
      right = button('Rake →', () => rake(1));
    const upgrade = button('Wind', () => {
      wind(s, Date.now());
      if (buy(s)) say('Wind now carries ' + s.wind * 15 + ' grains per minute.');
      update();
    });
    button('Field guide', () => {
      focus = (focus + 1) % badges.length;
      hint();
    });
    button('Find peak', () => {
      s.x = profile(s).top;
      update();
    });
    function hint() {
      say((s.flags & (1 << focus) ? '✓ ' : '') + badges[focus][0] + ' · ' + badges[focus][1]);
    }
    function rake(dir) {
      if (shift(s, dir)) {
        s.x += dir;
        update();
      } else say('Only loose material can move. Try another column.');
    }
    function update() {
      const prev = seen,
        p = record(s);
      seen = s.flags;
      if (s.flags !== prev) {
        const i = badges.findIndex((_, i) => (s.flags ^ prev) & (1 << i));
        focus = badges.findIndex((_, i) => !(s.flags & (1 << i)));
        say(badges[i][0] + ' recorded. ' + (focus < 0 ? 'All six landmarks found!' : badges[focus][1]));
        if (focus < 0) focus = 0;
      }
      metrics(
        ['Peak', p.peak + ' m'],
        ['Trees', p.trees],
        ['Ledge', p.shelves + ' / 10'],
        ['Snow', p.ice + ' / 10'],
      );
      spread.textContent = 'Spread · ' + ['Fine', 'Wide', 'Fan'][s.width];
      upgrade.disabled = prices[s.wind] === undefined || s.grains < prices[s.wind];
      upgrade.textContent = s.wind === 6 ? 'Wind max' : 'Wind +15/m · ' + (prices[s.wind] || 0);
      left.disabled = !s.dust[s.x] || s.x === 0;
      right.disabled = !s.dust[s.x] || s.x === N - 1;
      score(count(s));
    }
    function scatter(n) {
      const x = rain(s, n);
      if (x === false) {
        say('This ridge is full. Move the chute to a valley.');
        held = false;
      } else particles.push({ x: s.x * 6 + 3, y: 35, end: x * 6 + 3 });
      update();
    }
    function aim(e) {
      s.x = Math.max(0, Math.min(N - 1, Math.floor(point(e)[0] / 6)));
    }
    c.onpointerdown = (e) => {
      held = true;
      c.setPointerCapture(e.pointerId);
      aim(e);
      scatter(7);
    };
    c.onpointermove = (e) => {
      if (held) aim(e);
    };
    c.onpointerup = c.onlostpointercapture = c.onpointercancel = () => (held = false);
    window.addEventListener('blur', () => (held = false));
    const cursor = (d) => {
      s.x = Math.max(0, Math.min(N - 1, s.x + d));
      update();
    };
    hotkeys({ ArrowLeft: () => cursor(-1), ArrowRight: () => cursor(1), ' ': () => scatter(12) });
    function draw(dt, t) {
      const color = colors[s.season];
      bg(['#434374', '#245580', '#5c3769', '#273551'][s.season]);
      dot(560, 104, 62, s.season === 3 ? '#f1f2ff' : '#ffd48c');
      for (let i = 0; i < 8; i++) rect(495, 102 + 8 * i, 130, 2 + i * 0.4, '#df7d863f');
      for (let x = 0; x < N; x++) {
        const y = 227 + 38 * Math.sin(x * 0.13) + 24 * Math.cos(x * 0.22) + 35 * Math.sin(x * 0.043);
        rect(x * 6, y, 6, 438 - y, '#2e3258');
        rect(x * 6, y, 6, 7, '#777895');
      }
      for (let x = 0; x < N; x++) {
        const h = height(s, x),
          y = 394 - 2 * h,
          a = x * 6;
        rect(a, y, 6, 2 * h, '#b87556');
        rect(a, 394 - 2 * s.rock[x], 6, 2 * s.rock[x], '#6d4c57');
        for (let j = 0; j < h; j += 9) {
          rect(a, 394 - j * 2, 6, 3, j < s.rock[x] ? '#493e56' : '#925d54');
        }
        if (h)
          rect(
            a,
            y,
            6,
            Math.min(2 * h, h >= 94 ? 12 : 6),
            h >= 94 ? '#e6f7ff' : h >= 67 ? '#c3a595' : h >= 14 ? color : '#eab177',
          );
        if (s.trees[x]) {
          rect(a + 2, y - 15, 3, 15, '#5c3843');
          for (let j = 0; j < 3; j++) rect(a - 4 + j * 2, y - 10 - j * 5, 15 - j * 4, 6, color);
        }
      }
      rect(0, 394, 726, 44, '#151932');
      text(seasonNames[s.season] + ' · ' + s.grains + ' grains', 15, 416, 19, color, 'left');
      text('Wind ' + s.wind * 15 + '/m  ·  ' + count(s) + '/6', 710, 416, 19, '#eee', 'right');
      const x = s.x * 6 + 3,
        y = 394 - 2 * height(s, s.x);
      for (let j = 46; j < y; j += 13) rect(x, j, 2, 5, '#ffffff7a');
      rect(x - 14, 15, 28, 15, '#fedaa0');
      rect(x - 7, 30, 14, 8, '#b58564');
      rect(x - 3, y, 6, 6, '#fff');
      text(height(s, s.x) + ' m', Math.min(673, Math.max(47, x)), 56, 19, '#fff');
      for (const p of particles) {
        p.y += dt * 540;
        p.x += (p.end - p.x) * dt * 4;
        for (let j = 0; j < 6; j++)
          rect(p.x + Math.sin(t * 0.005 + j) * 12, p.y - j * 5, 5, 5, '#ffd493');
      }
      particles = particles.filter((p) => p.y < 394 - height(s, Math.round((p.end - 3) / 6)) * 2);
    }
    focus = Math.max(
      0,
      badges.findIndex((_, i) => !(s.flags & (1 << i))),
    );
    if (deposited) say('Wind added ' + deposited + ' grains while you were away.');
    else hint();
    update();
    draw(0, 0);
    loop((dt, t) => {
      if (held) {
        elapsed += dt;
        if (elapsed > 0.1) {
          elapsed -= 0.1;
          scatter(5);
        }
      }
      if (t - stamp > 1000) {
        stamp = t;
        wind(s, Date.now());
        update();
      }
      draw(dt, t);
    });
  }
  if (typeof module !== 'undefined')
    module.exports = { ridge, profile, drop, rain, shift, erode, wind, buy, record, amount, count };
  else root.Cabinets.games.ridge = ridge;
})(globalThis);
