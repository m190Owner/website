(function (root) {
  'use strict';
  const formations = ['Huddle', 'Fan', 'Split'];
  // Each lane and letter selects the gap and its shape. Upper case codes carry a bell.
  const routes = [
    ['Orchard Run', '3a 2a 2e 3a 4a 4e 3a 2a 1a 2e 3a', 140],
    ['Paper Kites', '3f 2f 3f 4f 4a 3a 2f 2f 2a 3e 4a 3f', 150],
    ['Two Rivers', '3s 3s 2s 3S 4s 4a 3s 2s 3a 4s 3s 2a', 158],
    ['Crosswind', '2a 1a 3f 4s 3a 2e 4f 3s 2f 3a 5a 4s 3f', 164],
    ['Bell Tower', '3s 2a 3f 5a 4s 2A 3f 4s 2s 4a 3a 1a 2f 3s', 172],
    ['Dancing Flags', '3d 2u 3u 4d 3d 2a 4u 3a 4d 2u 3f 2s 3a 4u', 178],
    ['Windward', '3s 2f 3d 1a 3u 2S 4a 2d 3s 4u 2a 4f 3s 2a 3f', 185],
    ['Firefly Pass', '4u 2d 3a 4s 3d 1a 2F 4u 3s 4d 2s 3a 4f 3d 4u 3s', 194],
    ['Midnight Mail', '2d 4s 2f 4a 3u 1a 3S 4d 2a 4f 2u 3d 4s 2f 1a 3u 4s', 201],
    ['Northern Star', '3f 2s 4d 2u 3a 1a 3S 4f 2d 3u 5a 3f 2s 4u 3d 4s 2a 3f', 212],
  ];
  const tick = 1 / 60,
    center = 176;
  const lane = (i) => 210 + (i - 3) * 56;
  const offsets = [
    [
      [0, 0],
      [-18, -10],
      [-18, 10],
      [-36, -17],
      [-36, 17],
      [-52, -6],
      [-52, 6],
    ],
    [
      [0, 0],
      [-15, -26],
      [-15, 26],
      [-30, -52],
      [-30, 52],
      [-45, -78],
      [-45, 78],
    ],
    [
      [-8, -56],
      [-12, 52],
      [-24, -42],
      [-28, 66],
      [-31, -68],
      [-46, 44],
      [-49, -52],
    ],
  ];
  function flight(page) {
    const [name, plan, speed] = routes[page];
    const gates = plan.split(' ').map((entry, i) => {
      const type = entry[1].toLowerCase(),
        y = lane(+entry[0]),
        x = 550 + 260 * i;
      const letters = (type === 's' ? [-55, 55] : type === 'f' ? [-78, 0, 78] : [0]).map((d) => ({
        y: y + d,
        got: false,
      }));
      return { type, y, x, letters, bell: entry[1] !== type || type === 'e', hit: false, passed: false };
    });
    return {
      name,
      speed,
      gates,
      time: 0,
      scroll: 0,
      lane: 3,
      y: lane(3),
      form: 0,
      letters: 0,
      total: gates.reduce((n, g) => n + g.letters.length, 0),
      flock: offsets[0].map(([dx, dy]) => ({ dx, dy, rest: 0 })),
      saves: 2,
      hurt: 0,
      passed: 0,
      status: 'ready',
      chain: 0,
      combo: 0,
    };
  }
  function gaps(g, x) {
    if (g.type === 's')
      return [
        [g.y - 90, g.y - 23],
        [g.y + 23, g.y + 90],
      ];
    const radius = g.type === 'f' ? 102 : g.type === 'e' ? 68 : ['u', 'd'].includes(g.type) ? 51 : 39;
    const offset =
      (g.type === 'd' ? 1 : g.type === 'u' ? -1 : 0) * 32 * Math.sin((x - center + 24) / 70);
    return [[g.y + offset - radius, g.y + offset + radius]];
  }
  const survivors = (a) => a.flock.filter((b) => !b.rest).length;
  const quota = (a) => Math.ceil(a.total * 0.72);
  function move(a) {
    if (a.status !== 'flying') return;
    a.time++;
    a.scroll += a.speed * tick;
    a.y += Math.max(-4, Math.min(4, (lane(a.lane) - a.y) * 0.15));
    for (const [i, b] of a.flock.entries()) {
      const [x, y] = offsets[a.form][i];
      b.dx += (x - b.dx) * 0.14;
      b.dy += (y - b.dy) * 0.14;
      if (b.rest) b.rest--;
    }
    for (const g of a.gates) {
      const x = g.x - a.scroll;
      if (g.passed || x > center + 22) continue;
      const openings = gaps(g, x);
      for (const b of a.flock) {
        if (b.rest) continue;
        const dx = center + b.dx - x,
          y = a.y + b.dy;
        if (!g.bypass && Math.abs(dx) < 15 && !openings.some(([lo, hi]) => y >= lo + 5 && y <= hi - 5)) {
          b.rest = 240;
          a.hurt++;
          g.hit = true;
          continue;
        }
        if (!g.bypass && Math.abs(dx) <= 16)
          for (const l of g.letters)
            if (!l.got && Math.abs(l.y - y) < 17) {
              l.got = true;
              a.letters++;
              if (g.bell) for (const other of a.flock) if (other.rest) other.rest = 1;
            }
      }
      if (!survivors(a)) {
        if (!a.saves) {
          a.status = 'scattered';
          return;
        }
        a.saves--;
        for (const b of a.flock) b.rest = 1;
        g.bypass = true;
      }
      if (x < center - 72) {
        a.passed++;
        g.passed = true;
        a.chain = g.letters.every((l) => l.got) && !g.hit ? a.chain + 1 : 0;
        a.combo = Math.max(a.combo, a.chain);
        if (a.passed === a.gates.length) a.status = a.letters >= quota(a) ? 'delivered' : 'short';
      }
    }
  }
  const palettes = [
    ['#547dc0', '#fcd8a2', '#fbaf78', '#ba736a', '#67436b'],
    ['#39457b', '#ee91a6', '#ffb473', '#924768', '#492e56'],
    ['#142650', '#4882a5', '#f4c88d', '#344871', '#1b2643'],
    ['#151447', '#6051a4', '#e9b3da', '#393563', '#201e41'],
  ];
  function starling(u) {
    const { s, button, keys, metrics, say, guide, canvas, hotkeys, loop, score } = u;
    const { c, ctx, rect, dot, line, text, point } = canvas(
      'Starling Post. Tap a lane to steer. Change formation to match the envelope pattern.',
      800,
      420,
    );
    const white = '#fff4d1',
      ink = '#16172d',
      gold = '#ffd161',
      mint = '#83f2dc';
    let a,
      bank = 0,
      notice = '',
      timer = 0;
    const fly = button('Fly', toggle, keys, 'primary'),
      up = button('↑', () => steer(-1)),
      down = button('↓', () => steer(1));
    up.setAttribute('aria-label', 'Up');
    down.setAttribute('aria-label', 'Down');
    const controls = formations.map((f, i) => button(f, () => form(i)));
    const retry = button('Retry', start),
      slow = button('Pace', pace),
      prev = button('‹ Route', () => page(-1)),
      next = button('Route ›', () => page(1));
    const over = () => !['ready', 'flying', 'paused'].includes(a.status);
    function page(n) {
      if (s.page + n < 0 || s.page + n >= routes.length) return;
      s.page += n;
      open();
    }
    function open() {
      a = flight(s.page);
      bank = 0;
      timer = 0;
      notice = '';
      display();
      draw();
    }
    function start() {
      open();
      if (s.pace !== 2) toggle();
    }
    function pace() {
      s.pace = (s.pace + 1) % 3;
      if (s.pace === 2 && a.status === 'flying') a.status = 'paused';
      draw();
      display();
    }
    function toggle() {
      if (over()) {
        start();
        return;
      }
      if (s.pace === 2) {
        const gate = a.passed;
        a.status = 'flying';
        while (a.status === 'flying' && a.passed === gate) frame();
        if (!over()) {
          a.status = 'paused';
          display();
        }
        draw();
        return;
      }
      a.status = a.status === 'flying' ? 'paused' : 'flying';
      display();
      draw();
    }
    function pause() {
      if (a.status === 'flying') toggle();
    }
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) pause();
    });
    window.addEventListener('blur', pause);
    function steer(n) {
      if (over()) return;
      a.lane = Math.max(1, Math.min(5, a.lane + n));
      if (a.status === 'ready' || s.pace === 2) a.y = lane(a.lane);
      draw();
    }
    function form(i) {
      if (over()) return;
      a.form = i;
      if (a.status === 'ready' || (s.pace === 2 && a.status === 'paused'))
        a.flock.forEach((b, j) => {
          [b.dx, b.dy] = offsets[i][j];
        });
      controls.forEach((b, j) => b.setAttribute('aria-pressed', j === i));
      draw();
    }
    c.onpointerdown = (e) => {
      if (over()) return;
      const [, y] = point(e);
      steer(Math.round((y - 210) / 56) + 3 - a.lane);
      if (a.status === 'ready' && s.pace !== 2) toggle();
    };
    hotkeys({
      ArrowUp: () => steer(-1),
      ArrowDown: () => steer(1),
      w: () => steer(-1),
      s: () => steer(1),
      1: () => form(0),
      2: () => form(1),
      3: () => form(2),
      p: toggle,
      ' ': toggle,
      r: start,
      n: () => page(1),
      b: () => page(-1),
    });
    function stats() {
      metrics(
        ['Route', s.page + 1 + '/10'],
        ['Mail', a.letters + '/' + a.total],
        ['Birds', survivors(a) + '/7'],
        ['Need', Math.max(0, quota(a) - a.letters)],
      );
    }
    function display() {
      stats();
      fly.textContent =
        s.pace === 2 && !over()
          ? 'Fly gate'
          : a.status === 'ready'
            ? 'Fly'
            : a.status === 'paused'
              ? 'Resume'
              : over()
                ? 'Fly again'
                : 'Pause';
      controls.forEach((b, i) => {
        b.setAttribute('aria-pressed', a.form === i);
        b.disabled = over();
      });
      up.disabled = down.disabled = over();
      prev.disabled = !s.page;
      next.disabled = s.page === 9;
      retry.disabled = a.status === 'ready' || over();
      slow.textContent = ['Pace · 100%', 'Pace · 65%', 'Pace · Step'][s.pace];
      next.className = a.status === 'delivered' ? 'primary' : '';
      if (a.status === 'delivered') {
        s.best[s.page] = Math.max(s.best[s.page], a.letters);
        if (!a.hurt && a.letters === a.total) s.gold |= 1 << s.page;
      }
      const tip =
        s.page === 0
          ? 'Tap a lane or use ↑ ↓ to collect the mail. Stay in Huddle.'
          : s.page === 1
            ? 'Fan out for three letters. Huddle before narrow gates.'
            : s.page === 2
              ? 'Split for double letters. Huddle for singles.'
              : 'Change lane and formation as the next post crosses the dashed line.';
      say(
        a.status === 'delivered'
          ? (a.letters === a.total && !a.hurt ? 'Golden wings! ' : 'Delivered! ') +
              a.letters +
              ' of ' +
              a.total +
              ' letters · ' +
              a.combo +
              ' perfect gates in a row.'
          : a.status === 'short'
            ? 'Mailbag short by ' +
              (quota(a) - a.letters) +
              '. Try the slower pace or change formation sooner.'
            : a.status === 'scattered'
              ? 'The flock scattered. Use Split for two letters and Fan for three.'
              : a.status === 'paused'
                ? s.pace === 2
                  ? 'Choose a lane and formation, then Fly gate (P).'
                  : 'Flight paused. You can prepare your next move before resuming.'
                : s.pace === 2
                  ? 'Choose a lane and formation, then Fly gate (P).'
                  : tip,
      );
      score(s.best.filter(Boolean).length, a.status === 'delivered' ? 1 : 0);
    }
    function frame() {
      const passed = a.passed,
        birds = survivors(a),
        l = a.letters,
        h = a.hurt,
        r = a.saves;
      move(a);
      if (timer) timer--;
      if (h !== a.hurt) {
        notice = r !== a.saves ? 'RECALLED' : 'CLIPPED';
        timer = 40;
      }
      if (l !== a.letters) {
        notice = a.gates[passed]?.bell ? 'FLOCK BACK' : '+1 MAIL';
        timer = 26;
      }
      if (birds !== survivors(a) || l !== a.letters || r !== a.saves) stats();
      if (over()) display();
    }
    function backdrop() {
      const [top, bottom, sun, far, near] = palettes[Math.floor(s.page * 0.4)];
      const sky = ctx.createLinearGradient(0, 0, 0, 420);
      sky.addColorStop(0, top);
      sky.addColorStop(0.82, bottom);
      rect(0, 0, 800, 420, sky);
      dot(624, 102, 64, '#fff9ca22');
      dot(624, 102, 52, sun);
      dot(624, 102, 43, white);
      if (s.page >= 5)
        for (let i = 0; i < 66; i++)
          rect((i * 37 + 800 - a.scroll * 0.02) % 800, (i * i * 7) % 220, 2, 2, white);
      for (let i = 0; i < 7; i++) {
        const x = ((i * 173 + 1900 - a.scroll * 0.05) % 950) - 75,
          y = 39 + ((i * 77) % 186);
        rect(x - 45, y, 90, 7, '#ffffff44');
        rect(x - 30, y - 8, 44, 8, '#ffffff44');
        rect(x - 20, y - 14, 23, 6, '#ffffff44');
      }
      for (let layer = 0; layer < 2; layer++)
        for (let x = -10; x < 814; x += 9) {
          const u = x + a.scroll * (0.15 + layer * 0.14),
            y = 311 + layer * 56 + Math.sin(u / 72) * 32 + Math.sin(u / 37) * 8;
          rect(x, y, 10, 500, layer ? near : far);
          if (layer && Math.floor(u / 9) % 5 === 0) {
            rect(x + 3, y - 36, 4, 40, near);
            dot(x + 5, y - 35, 12, near);
            dot(x + 6, y - 43, 8, near);
          }
        }
      for (let i = 1; i <= 5; i++) {
        rect(0, lane(i) - 1, 800, 2, i === a.lane ? '#fff7b95c' : '#fff7b929');
        if (i === a.lane) {
          rect(0, lane(i) - 15, 33, 30, ink);
          text(i, 16, lane(i), 19, gold);
        } else {
          rect(0, lane(i) - 15, 33, 30, '#14162d91');
          text(i, 16, lane(i), 20, white);
        }
      }
      for (let y = 57; y < 387; y += 17) rect(center + 171, y, 3, 8, '#fffde6bb');
      rect(center + 138, 22, 68, 25, ink);
      text('SHIFT', center + 172, 36, 17, white);
    }
    function post(g) {
      const x = g.x - a.scroll;
      if (x < -40 || x > 840) return;
      const openings = gaps(g, x);
      function rail(top, bottom) {
        if (bottom <= top) return;
        rect(x - 12, top, 24, bottom - top, ink);
        rect(x - 8, top, 15, bottom - top, '#ac4a46');
        rect(x - 5, top, 5, bottom - top, '#ef8553');
        for (let y = top + 15; y < bottom - 8; y += 32) rect(x - 8, y, 15, 6, '#ffc988');
        for (const y of [top, bottom - 8]) {
          rect(x - 19, y - 2, 38, 12, ink);
          rect(x - 15, y, 30, 7, g.hit ? '#ff694c' : mint);
        }
      }
      let end = 0;
      for (const [lo, hi] of openings) {
        rail(end, lo);
        end = hi;
      }
      rail(end, 420);
      if (g.type === 'd' || g.type === 'u') text('↕', x, openings[0][0] - 23, 23, white);
      for (const l of g.letters)
        if (!l.got) {
          const y = l.y;
          rect(x - 17, y - 12, 34, 24, ink);
          rect(x - 14, y - 9, 28, 18, g.bell ? gold : white);
          line(x - 14, y - 8, x, y + 1, '#9c5742', 3);
          line(x + 14, y - 8, x, y + 1, '#9c5742', 3);
          dot(x, y + 2, 4, '#df5243');
          if (g.bell) {
            rect(x - 6, y - 24, 12, 9, gold);
            dot(x, y - 23, 6, gold);
            rect(x - 9, y - 16, 18, 3, gold);
          }
        }
    }
    function bird(b, i) {
      const x = center + b.dx,
        y = a.y + b.dy;
      if (b.rest) return;
      const flap = Math.sin(a.time * 0.32 + i * 0.55) * 10;
      line(x - 5, y, x - 12, y + 4, ink, 4);
      dot(x, y, 6, ink);
      dot(x + 6, y - 2, 5, ink);
      rect(x + 10, y - 2, 5, 3, gold);
      rect(x + 6, y - 4, 2, 2, white);
      line(x, y, x - 7, y + flap, ink, 5);
      line(x - 7, y + flap, x - 13, y + flap * 1.24, ink, 3);
      rect(x - 2, y + 2, 6, 3, i === 0 ? gold : mint);
    }
    function draw() {
      backdrop();
      a.gates.forEach(post);
      for (let i = a.flock.length - 1; i >= 0; i--) bird(a.flock[i], i);
      rect(0, 0, 800, 8, '#12132d77');
      rect(0, 0, 800 * Math.min(1, a.scroll / (a.gates.at(-1).x - center + 72)), 8, mint);
      rect(0, 8, 275, 41, '#16172de6');
      text(a.name, 15, 29, 23, white, 'left');
      rect(607, 8, 193, 41, ink);
      text('Recalls ' + a.saves, 704, 29, 21, gold);
      rect(574, 375, 226, 45, '#16172de6');
      text('Gate ' + a.passed + '/' + a.gates.length + ' · ' + formations[a.form], 686, 398, 18, white);
      const g = a.gates[a.passed];
      if (g && !over() && (s.pace !== 2 || s.page < 3)) {
        const i = g.type === 's' ? 2 : g.type === 'f' ? 1 : 0;
        rect(0, 375, 300, 45, '#16172de6');
        text('Next  ' + ((g.y - 210) / 56 + 3) + '  /  ' + formations[i], 15, 398, 20, mint, 'left');
      }
      if (timer && !over() && s.pace !== 2) {
        rect(60, 53, 166, 30, ink);
        text(notice, 143, 68, 19, gold);
      }
      if (a.status === 'ready') {
        rect(288, 301, 220, 60, ink);
        text(s.pace === 2 ? 'FLY GATE / P' : 'FLY  /  SPACE', 398, 321, 20, white);
        text(
          (s.gold & (1 << s.page) ? '★ ' : '') + 'Best ' + s.best[s.page] + ' of ' + a.total,
          398,
          346,
          17,
          gold,
        );
      }
      if ((a.status === 'paused' && s.pace !== 2) || over()) {
        rect(187, 146, 426, 124, '#14162df5');
        const title = {
          paused: 'PAUSED',
          delivered: a.hurt || a.letters !== a.total ? 'DELIVERED' : 'GOLDEN WINGS',
          short: 'MAILBAG SHORT',
          scattered: 'SCATTERED',
        }[a.status];
        text(title, 400, 184, 33, gold);
        text(a.letters + ' / ' + a.total + ' letters  ·  ' + a.hurt + ' clips', 400, 227, 21, white);
      }
    }
    guide(
      'Fly through the numbered lanes. Tap the sky or use ↑ ↓ to steer. A single envelope fits Huddle (1), three need Fan (2), and two need Split (3). Change as a gate reaches the dashed line. Clipped birds rest four seconds. Gold envelopes bring them back early. Two automatic recalls save a scattered flock. Meet the mail target to finish, or collect every letter without a clip for Golden Wings. P pauses, R retries, N and B change routes. Cycle Pace for 65% speed or Step to fly one gate at a time with P. All three earn medals. Best deliveries save between flights.',
    );
    open();
    loop((dt) => {
      if (a.status !== 'flying') return;
      bank += dt * (s.pace === 1 ? 0.65 : 1);
      while (bank + 1e-10 >= tick && a.status === 'flying') {
        frame();
        bank -= tick;
      }
      draw();
    });
  }
  if (typeof module !== 'undefined')
    module.exports = { starling, flight, move, lane, quota, formations, survivors, gaps, tick };
  else root.Cabinets.games.starling = starling;
})(globalThis);
