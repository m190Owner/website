(function (root) {
  'use strict';
  // Position along the ridge, height of the ledge, survivors, then gust strength and period.
  const missions = [
    ['First snow', [[390, 352]], [], 0, 90],
    [
      'Twin peaks',
      [
        [247, 251],
        [515, 347],
      ],
      [],
      0,
      95,
    ],
    [
      'Chimney',
      [[310, 399]],
      [
        [215, 257],
        [406, 234],
      ],
      12,
      90,
    ],
    [
      'Crosswind',
      [
        [495, 321],
        [224, 277],
      ],
      [[358, 251]],
      27,
      133,
    ],
    [
      'Narrows',
      [
        [338, 412],
        [511, 327],
      ],
      [
        [254, 244],
        [425, 290],
      ],
      -21,
      90,
    ],
    [
      'Pillars',
      [
        [529, 401],
        [218, 329],
      ],
      [
        [291, 239],
        [446, 236],
      ],
      34,
      87,
    ],
    [
      'Headwall',
      [
        [209, 334],
        [392, 281],
        [564, 394],
      ],
      [
        [313, 221],
        [476, 265],
      ],
      18,
      70,
    ],
    [
      'Night pass',
      [
        [473, 369],
        [210, 420],
        [349, 294],
      ],
      [
        [279, 249],
        [414, 235],
        [555, 206],
      ],
      -30,
      115,
    ],
    [
      'Updraft',
      [
        [567, 357],
        [285, 394],
        [422, 408],
      ],
      [
        [219, 268],
        [357, 218],
        [493, 252],
      ],
      42,
      99,
    ],
    [
      'Whiteout',
      [
        [204, 418],
        [444, 417],
        [572, 431],
      ],
      [
        [285, 224],
        [375, 300],
        [511, 215],
      ],
      -48,
      82,
    ],
  ].map(([name, ledges, spires, wind, period]) => ({ name, ledges, spires, wind, period }));
  const home = [75, 246],
    dt = 1 / 60;
  function start(j) {
    const map = missions[j];
    return {
      map,
      limit: 60 * (par[j] + 10 + map.ledges.length * 5),
      x: 75,
      speed: 0,
      angle: 0,
      omega: 0,
      length: 54,
      time: 0,
      aboard: -1,
      safe: 0,
      hits: 0,
      status: '',
      target: 75,
      depth: 54,
    };
  }
  function gust(v) {
    return v.map.wind * (0.44 + 0.68 * Math.sin(v.time / v.map.period));
  }
  function hook(v) {
    return [v.x + Math.sin(v.angle) * v.length, 77 + Math.cos(v.angle) * v.length];
  }
  const pop = (n) => n.toString(2).split('1').length - 1;
  function frame(v, x, depth) {
    if (v.status) return;
    v.time++;
    const dx = x - v.x;
    const acc = Math.max(-280, Math.min(280, dx * 6 - v.speed * 5));
    const prev = v.speed;
    v.speed = Math.max(-150, Math.min(150, v.speed + acc * dt));
    v.x += v.speed * dt;
    const rate = Math.min(144, Math.max(-144, (depth - v.length) * 10));
    v.length += rate * dt;
    const force = (gust(v) - (v.speed - prev) / dt) * Math.cos(v.angle) - 610 * Math.sin(v.angle);
    v.omega += (force / v.length - (2.6 + (2 * rate) / v.length) * v.omega) * dt;
    v.angle += v.omega * dt;
    const [u, y] = hook(v);
    const drift = Math.abs(v.speed + Math.cos(v.angle) * v.omega * v.length + Math.sin(v.angle) * rate);
    const before = v.aboard;
    const want = before >= 0 ? [home] : v.map.ledges;
    want.forEach(([a, b], i) => {
      if (before < 0 && (v.safe >> i) & 1) return;
      if (Math.abs(a - u) < 25 && y >= b - 35 && y <= b + 8 && drift < 54) {
        if (before >= 0) {
          v.safe |= 1 << before;
          v.aboard = -1;
          if (pop(v.safe) === v.map.ledges.length) v.status = 'clear';
        } else v.aboard = i;
      }
    });
    const contact = before !== v.aboard;
    const collide = v.map.spires.some(([a, b]) => {
      if (y < b - 10) return false;
      const cross = v.x + (u - v.x) * Math.min(1, (b - 77) / (y - 77));
      return (
        Math.abs(a - u) < 24 + (y - b) * 0.12 || Math.abs(cross - a) < 19 || (a - u) * (a - cross) < 0
      );
    });
    if (!contact && (collide || u < 5 || u > 635 || y > 465)) {
      v.hits++;
      v.angle = v.omega = 0;
      v.length = 54;
      if (v.hits >= 3) v.status = 'crash';
    }
    if (!v.status && v.time >= v.limit) v.status = 'fuel';
    return contact || collide;
  }
  const par = [12, 24, 13, 24, 26, 26, 38, 38, 40, 42];
  // Control changes are recorded at ten commands per second.
  function tick(v, x, d) {
    v.target = x;
    v.depth = d;
    const hits = v.hits,
      aboard = v.aboard;
    for (let i = 0; i < 6; i++) frame(v, x, d);
    if (hits !== v.hits || aboard !== v.aboard) v.depth = 54;
  }
  function replay(j, log) {
    const v = start(j);
    for (const m of log) {
      if (v.status) break;
      tick(v, m % 1000, Math.floor(m / 1000));
    }
    return v;
  }
  function winch({ s, canvas, button, metrics, score, say, hotkeys, loop, guide }) {
    const { c, point, dot, rect, line, text, bg, ctx } = canvas(
      'Helicopter winch. Set a destination for the hanging basket. Land beside each climber and return to the green base.',
      640,
      480,
    );
    const snow = '#e6f6ff',
      burn = '#ff7860',
      gold = '#ffdd78',
      mint = '#85ffc8',
      ink = '#17223c';
    let j,
      v,
      active,
      elapsed = 0,
      watching = false,
      cursor = 0,
      grab = null,
      note = '',
      x,
      d,
      best;
    const go = button('Launch', toggle),
      lift = button('Raise', raise),
      pad = button('Base', () => aim(...home)),
      select = [1, 2, 3].map((k, i) => button('Peak ' + k, () => peak(i)));
    button('Retry', reset);
    const play = button('Best flight', watch);
    button('‹ Ridge', () => load(-1));
    button('Ridge ›', () => load(1));
    function person(a, b) {
      dot(a, b - 23, 7, gold);
      rect(a - 7, b - 17, 14, 15, burn);
      line(a - 7, b - 13, a - 13, b - 21, gold, 4);
      line(a + 7, b - 13, a + 13, b - 21, gold, 4);
    }
    function draw(view = v) {
      const v = view;
      bg(j >= 7 ? '#1b2542' : '#365981');
      dot(528, 138, 52, j >= 7 ? snow : gold);
      for (let layer = 0; layer < 2; layer++)
        for (let q = 0; q <= 640; q += 3) {
          const y =
            267 +
            layer * 95 -
            Math.abs(104 * Math.sin(0.017 * q + j + layer * 5) + 31 * Math.sin(q * 0.046));
          rect(q, y, 3, 480 - y, layer ? '#253956' : '#45668b');
          rect(q, y, 3, Math.max(0, 226 + layer * 95 - y), layer ? '#52739a' : '#91aac6');
        }
      for (let n = 0; n < 72; n++)
        rect(
          (n * 157 + Math.sin(n + v.time * 0.01) * 9 + 640) % 640,
          (n * 139 + v.time * 0.55) % 480,
          2,
          3,
          '#ffffff8c',
        );
      for (const [a, b] of v.map.spires) {
        for (let h = 0; h < 480 - b; h++) {
          const w = 16 + h * 0.12;
          rect(a - w, b + h, w * 2, 1.2, h < 8 ? burn : '#161e33');
          if (h % 37 < 12) rect(a - w, b + h, w * 2, 1.2, '#e96961');
        }
        text('!', a, b - 25, 27, burn);
      }
      const [a, b] = home;
      rect(a - 51, b, 102, 480 - b, ink);
      rect(a - 51, b, 102, 9, mint);
      text('BASE', a, b + 32, 24, mint);
      if (v.aboard >= 0) rect(a - 25, b - 35, 50, 35, '#80ffd740');
      v.map.ledges.forEach(([u, y], i) => {
        rect(u - 37, y, 74, 480 - y, '#18253b');
        rect(u - 37, y, 74, 7, snow);
        const safe = (v.safe >> i) & 1;
        if (!safe && v.aboard !== i) {
          rect(u - 25, y - 35, 50, 35, '#ffcc5844');
          person(u, y);
        }
        text(safe ? '✓' : i + 1, u, y + 26, 22, safe ? mint : snow);
      });
      const [hx, hy] = hook(v);
      line(v.x, 77, hx, hy, snow, 3);
      if (v.aboard !== -1) person(hx, hy + 6);
      line(hx - 17, hy + 6, hx + 17, hy + 6, gold, 6);
      for (const z of [-1, 1]) line(hx + 17 * z, hy + 6, hx + 17 * z, hy - 11, gold, 4);
      ctx.save();
      ctx.translate(v.x, 58);
      ctx.scale(v.speed < 0 ? -1 : 1, 1);
      line(-51, -12, -16, 1, burn, 8);
      dot(-51, -12, 9, ink);
      dot(-51, -12, 4, snow);
      rect(-23, -16, 44, 30, gold);
      dot(21, 0, 15, gold);
      rect(8, -11, 19, 13, ink);
      rect(-18, -8, 14, 17, snow);
      rect(-13, -3, 5, 7, burn);
      rect(-17, -2, 13, 4, burn);
      line(0, -16, 0, -26, ink, 6);
      const width = 35 + 18 * Math.cos(v.time * 0.53);
      line(-width, -26, width, -26, snow, 4);
      line(-25, 19, 31, 19, ink, 4);
      ctx.restore();
      const y = d + 77;
      line(x - 16, y, x + 16, y, mint, 3);
      line(x, y - 16, x, y + 16, mint, 3);
      dot(x, y, 5, mint);
      rect(10, 9, 140, 37, ink);
      text('Wind ' + (gust(v) < 0 ? '←' : '→') + Math.round(Math.abs(gust(v))), 80, 28, 20, snow);
      rect(473, 9, 156, 37, ink);
      text('Gold ' + par[j] + 's', 551, 28, 21, gold);
      rect(15, 466, 610, 8, ink);
      rect(15, 466, 610 * (1 - v.time / v.limit), 8, mint);
      if (v.status || !active) {
        rect(151, 106, 338, 77, '#10182ae8');
        text(
          v.status === 'clear'
            ? !v.hits && v.time <= par[j] * 60
              ? '★ GOLD RESCUE'
              : 'ALL SAFE'
            : v.status === 'fuel'
              ? 'OUT OF FUEL'
              : v.status
                ? 'CABLE DAMAGED'
                : v.time
                  ? 'PAUSED'
                  : 'RESCUE READY',
          320,
          129,
          26,
          gold,
        );
        text(
          v.status
            ? (v.time / 60).toFixed(2) + ' s · ' + v.hits + ' hits'
            : v.time
              ? 'Resume when ready'
              : 'Pick Peak 1 to launch',
          320,
          161,
          21,
          snow,
        );
      }
    }
    function sync(save = false) {
      const total = s.records.filter((a) => a.length).length;
      if (save) score(total, save === 2 ? 1 : 0);
      metrics(
        ['Ridge', j + 1 + ' · ' + v.map.name],
        ['Rescued', pop(v.safe) + '/' + v.map.ledges.length],
        ['Fuel', Math.ceil((v.limit - v.time) / 60) + 's'],
        ['Cable', 3 - v.hits + '/3'],
      );
      go.textContent = v.status ? 'Again' : active ? 'Pause' : v.time ? 'Resume' : 'Launch';
      play.disabled = watching || !best;
      select.forEach((btn, i) => {
        btn.hidden = i >= v.map.ledges.length;
        btn.disabled = watching || !!v.status || !!((v.safe >> i) & 1) || v.aboard === i;
      });
      lift.disabled = pad.disabled = !!v.status || watching;
      say(
        watching
          ? 'Best flight replay. Retry returns to your saved rescue.'
          : v.status
            ? (v.status === 'clear'
                ? 'Everyone safe! ' + total + '/10 ridges cleared. '
                : 'Try lifting clear before crossing the red towers. ') +
              (best ? 'Best ' + (best.time / 60).toFixed(2) + 's with ' + best.hits + ' hits.' : '')
            : note ||
              (v.aboard >= 0
                ? 'Climber aboard! Raise the basket, then return to Base.'
                : 'Tap a peak to fly above it. Tap again to lower. Keep clear of red towers.'),
      );
      draw();
    }
    function load(delta) {
      s.page = j = (s.page + delta + 10) % 10;
      active = watching = false;
      grab = null;
      elapsed = cursor = 0;
      note = '';
      v = replay(j, s.logs[j]);
      x = v.target;
      d = v.depth;
      best = s.records[j].length ? replay(j, s.records[j]) : null;
      sync(true);
    }
    function reset() {
      if (!watching) s.logs[j] = [];
      load(0);
    }
    function toggle() {
      if (v.status) reset();
      active = !active;
      elapsed = 0;
      sync(!watching);
    }
    function watch() {
      if (watching || !best) return;
      watching = active = true;
      cursor = elapsed = 0;
      v = start(j);
      x = 75;
      d = 54;
      sync();
    }
    function set(a, b) {
      if (watching || v.status) return;
      x = Math.round(Math.min(600, Math.max(40, a)));
      d = Math.round(Math.min(380, Math.max(54, b)));
      note = '';
      if (!active) toggle();
      else draw();
    }
    function aim(a, b) {
      if (watching || v.status) return;
      const lower = x === a && d === 54;
      set(a, lower ? b - 94 : 54);
      note = lower
        ? 'Lowering the basket. Let the swing settle.'
        : 'Flying high. Tap the same destination again to lower.';
      sync();
    }
    function peak(i) {
      const ledge = v.map.ledges[i];
      if (ledge && !((v.safe >> i) & 1) && v.aboard !== i) aim(...ledge);
    }
    function raise() {
      set(x, 54);
    }
    function step() {
      const before = v.aboard,
        hits = v.hits;
      if (watching) {
        const m = s.records[j][cursor++];
        if (m === undefined) {
          load(0);
          return;
        }
        x = m % 1000;
        d = Math.floor(m / 1000);
      } else s.logs[j].push(d * 1000 + x);
      tick(v, x, d);
      d = v.depth;
      if (v.status) {
        if (watching) {
          load(0);
          note = 'Replay complete. Your flight is restored.';
          sync();
          return;
        }
        active = false;
        if (
          v.status === 'clear' &&
          (!best || v.hits < best.hits || (v.hits === best.hits && v.time < best.time))
        ) {
          s.records[j] = s.logs[j].slice();
          best = v;
        }
      }
      const event = before !== v.aboard || hits !== v.hits;
      if (event)
        note =
          hits !== v.hits
            ? 'Cable hit! Lift clear of the towers.'
            : v.aboard < 0
              ? 'Delivered. Pick the next climber.'
              : 'Climber aboard. Basket rising. Wait until high before moving.';
      sync(!watching && (v.status || event ? 2 : v.time % 30 === 0));
    }
    loop((dt) => {
      if (active) {
        elapsed += dt;
        while (elapsed >= 0.099999 && active) {
          elapsed -= 0.1;
          step();
        }
        // Draw the intervening physics frames without advancing the recorded flight.
        if (active && elapsed >= 1 / 60) {
          const view = { ...v },
            m = watching ? s.records[j][cursor] : d * 1000 + x;
          if (m === undefined) return;
          for (let n = 0; n < Math.floor(elapsed * 60); n++) frame(view, m % 1000, Math.floor(m / 1000));
          draw(view);
        }
      }
    });
    function target(e) {
      const [a, b] = point(e);
      set(a, b - 77);
    }
    c.onpointerdown = (e) => {
      if (watching || v.status) return;
      const [a, b] = point(e);
      if (Math.abs(a - 75) < 51 && b > 195) {
        aim(...home);
        return;
      }
      const i = v.map.ledges.findIndex(([u, y]) => Math.abs(u - a) < 39 && b >= y - 48);
      if (i >= 0) {
        peak(i);
        return;
      }
      grab = e.pointerId;
      c.setPointerCapture?.(grab);
      target(e);
    };
    c.onpointermove = (e) => {
      if (grab !== null && e.pointerId === grab) target(e);
    };
    c.onpointerup = c.onpointercancel = c.onlostpointercapture = () => (grab = null);
    window.addEventListener('blur', () => {
      if (active) toggle();
    });
    hotkeys({
      1: () => peak(0),
      2: () => peak(1),
      3: () => peak(2),
      0: () => aim(...home),
      ArrowLeft: () => set(x - 15, d),
      ArrowRight: () => set(x + 15, d),
      ArrowUp: () => set(x, d - 15),
      ArrowDown: () => set(x, d + 15),
      x: toggle,
      r: reset,
      n: () => load(1),
      p: () => load(-1),
      b: watch,
      u: raise,
    });
    for (const [index, log] of s.records.entries()) {
      if (log.length && replay(index, log).status !== 'clear') s.records[index] = [];
    }
    guide(
      'Send the helicopter with 1–3 for peaks or 0 for base. First press sets a high approach. Press again to lower the winch. Or drag in the sky to set position and depth. The basket must drift slowly to make contact. It rises automatically after a pickup. Wait before flying over red towers. X pauses, U lifts, arrows trim the target. Deliver everyone without a hit under par for gold. Fewer hits beat a shorter time.',
    );
    load(0);
  }
  if (typeof module !== 'undefined')
    module.exports = { winch, missions, start, par, tick, hook, gust, replay };
  else root.Cabinets.games.winch = winch;
})(globalThis);
