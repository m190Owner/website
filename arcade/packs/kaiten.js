(function (root) {
  'use strict';
  const seeds = [93, 892, 1172, 1587, 2390, 2703, 3045, 3704, 4178, 4793];
  const targets = [90, 110, 140, 150, 155, 160, 170, 185, 205, 220];
  const shops = [
    'Harbor',
    'Garden',
    'Marina',
    'Canal',
    'Market',
    'Lantern',
    'Bamboo',
    'Sunrise',
    'Festival',
    'Grand Pier',
  ];
  const dishes = ['Salmon', 'Egg', 'Roll', 'Shrimp'];
  // The fresh plate reaches the left seat first. A served plate leaves an
  // empty space for the next two guests, so timing changes later choices.
  function service(k, seed = seeds[k]) {
    let z = seed;
    const roll = (n) => {
      z = (Math.imul(z, 1664525) + 1013904223) >>> 0;
      return (z >>> 8) % n;
    };
    const count = k < 3 ? 3 : 4,
      len = 2 + Number(k > 1) + Number(k > 6);
    const orders = Array.from({ length: 3 }, () => Array.from({ length: len }, () => roll(count)));
    const belt = orders.flat().concat([roll(count), roll(count), roll(count)]);
    for (let i = belt.length - 1; i > 0; i--) {
      const j = roll(i + 1);
      [belt[j], belt[i]] = [belt[i], belt[j]];
    }
    return { orders, belt, holds: k < 2 ? 0 : 1 + (k > 6 ? 1 : 0), len };
  }
  function start(l) {
    return {
      clock: 0,
      at: [0, 0, 0],
      belt: [l.belt[0], -1, -1],
      tray: -1,
      holds: l.holds,
      done: false,
      score: 0,
      chain: 0,
    };
  }
  function move(l, t, m) {
    if (t.done || m < 0 || m > 7) return;
    const at = t.at.slice(),
      belt = t.belt.slice();
    let { tray, holds, score, chain } = t;
    if (m === 7) {
      if (!holds || belt[2] < 0 || tray >= 0) return;
      tray = belt[2];
      holds--;
      chain = 0;
    } else if (m) {
      const i = (m - 1) % 3,
        fromTray = m > 3,
        dish = fromTray ? tray : belt[i];
      if (dish < 0 || dish !== l.orders[i][at[i]]) return;
      if (fromTray) tray = -1;
      else belt[i] = -1;
      at[i]++;
      score += 10 + 2 * Math.min(3, chain) + Number(at[i] === l.len) * 20;
      chain++;
    } else chain = 0;
    const clock = t.clock + 1,
      done = at.every((n) => n === l.len) || clock === l.belt.length + 2;
    return { clock, at, belt: [l.belt[clock] ?? -1, belt[0], belt[1]], tray, holds, score, chain, done };
  }
  function replay(l, log, clean) {
    let t = start(l);
    for (const m of log) {
      const v = move(l, t, m);
      if (v) {
        clean?.push(m);
        t = v;
      }
    }
    return t;
  }
  function solve(l, t = start(l), memo = new Map()) {
    if (t.done) return { score: 0, path: [] };
    const id = [t.clock, t.at.join(''), t.belt.join(','), t.tray, t.holds, Math.min(3, t.chain)].join(
      ':',
    );
    if (memo.has(id)) return memo.get(id);
    let best;
    for (let j = 1; j <= 8; j++) {
      const m = j % 8,
        v = move(l, t, m);
      if (!v) continue;
      const p = solve(l, v, memo),
        score = v.score - t.score + p.score;
      if (!best || score > best.score) best = { score, path: [m, ...p.path] };
    }
    memo.set(id, best);
    return best;
  }
  function kaiten(u) {
    const { s, metrics, button, canvas, loop, hotkeys, say, score, guide } = u;
    const { rect, text, dot, line, point, c, bg } = canvas(
      'Sushi counter. Tap a diner to serve the plate directly below, or use the reserve tray.',
      756,
      520,
    );
    const ink = '#251b34',
      cream = '#fff2d4',
      gold = '#ffd375',
      mint = '#96f5bb',
      pink = '#ff9b9d',
      blue = '#85dfef';
    const slot = () => s.page + (s.rush ? 10 : 0),
      log = () => s.logs[slot()];
    let l,
      t,
      memo,
      high,
      tray,
      tip,
      running = false,
      clock = 0,
      sliding = 0;
    const x = (i) => 132 + 246 * i,
      limit = () => 3.7 - 0.15 * s.page;
    const seats = ['Mia', 'Kai', 'Ren'];
    const code = (i) => 1 + i + (tray ? 3 : 0);
    function plate(cx, cy, a, scale = 1) {
      if (a < 0) return;
      const disc = (x, y, r, col) => dot(cx + scale * x, cy + scale * y, scale * r, col);
      const box = (x, y, w, h, col) => rect(cx + scale * x, cy + scale * y, scale * w, scale * h, col);
      disc(0, 0, 34, ink);
      disc(0, 0, 30, cream);
      disc(0, 0, 25, '#e1c2a9');
      if (a === 2) {
        disc(0, 0, 21, '#183735');
        disc(0, 0, 16, cream);
        disc(-4, -2, 8, '#49a064');
        disc(5, 4, 7, '#ff6b4e');
      } else {
        box(-20, -7, 40, 21, '#fffdf2');
        box(-23, -13, 46, 19, ['#f66b51', gold, '', pink][a]);
        if (a === 1) box(-6, -14, 12, 28, '#163634');
        else {
          for (let i = -16; i <= 12; i += 11)
            line(
              cx + scale * i,
              cy - scale * 12,
              cx + scale * (i + 7),
              cy + scale * 6,
              cream,
              2 * scale,
            );
          if (a === 3) {
            box(22, -15, 6, 10, '#e85454');
            box(22, 0, 6, 10, '#e85454');
          }
        }
      }
    }
    function draw() {
      bg('#341e3c');
      rect(0, 0, 756, 50, ink);
      text(shops[s.page], 16, 25, 24, cream, 'left');
      text(s.rush ? (running ? 'Rush' : 'Paused') : 'Plan', 364, 25, 22, blue);
      text('Chain ' + t.chain, 728, 25, 23, mint, 'right');
      for (let i = 0; i < 3; i++) {
        const cx = x(i),
          order = l.orders[i],
          wanted = order[t.at[i]],
          can = !!move(l, t, code(i));
        rect(cx - 115, 60, 230, 210, tip === code(i) ? gold : can ? mint : '#75435e');
        rect(cx - 109, 66, 218, 198, ink);
        dot(cx - 67, 111, 29, ['#704156', '#533b37', '#50405e'][i]);
        dot(cx - 67, 119, 23, ['#ffd19c', '#b77758', '#f4b388'][i]);
        for (const j of [-1, 1]) dot(cx - 67 + 8 * j, 118, 3, ink);
        line(cx - 74, 129, cx - 61, 129, ink, 3);
        text(i + 1 + ' ' + seats[i], cx + 25, 98, 27, cream);
        text(
          wanted === undefined ? 'Happy!' : dishes[wanted],
          cx + 25,
          132,
          24,
          wanted === undefined ? mint : gold,
        );
        order.forEach((a, j) => {
          const x0 = cx + (j - (l.len - 1) / 2) * 50;
          if (j < t.at[i]) text('✓', x0, 183, 28, mint);
          else {
            if (j === t.at[i]) dot(x0, 183, 27, gold);
            plate(x0, 183, a, 0.69);
          }
        });
        const v = move(l, t, code(i));
        text(
          v ? 'Serve +' + (v.score - t.score) : wanted === undefined ? 'Complete' : 'Waiting',
          cx,
          236,
          23,
          v ? mint : cream,
        );
      }
      rect(0, 277, 756, 104, '#af604f');
      rect(0, 285, 756, 88, '#483952');
      for (let j = 0; j < 18; j++) text('›', j * 47 - 45 * sliding, 327, 28, '#83647c');
      for (let i = 0; i < 3; i++) {
        const a = t.belt[i],
          cx = x(i) - 246 * sliding;
        if (a < 0) continue;
        plate(cx - 49, 329, a, 1.06);
        text(dishes[a], cx + 41, 328, 23, cream);
      }
      rect(8, 393, 460, 115, ink);
      text('NEXT UP', 26, 417, 21, blue, 'left');
      for (let i = 0; i < 6; i++) {
        const a = l.belt[t.clock + 1 + i];
        if (a !== undefined) plate(49 + i * 74, 463, a, 0.94);
      }
      rect(477, 393, 270, 115, tip === 7 ? gold : tray ? mint : '#a56663');
      rect(483, 399, 258, 103, ink);
      text('Reserve ' + t.holds, 611, 424, 21, cream);
      if (t.tray < 0)
        text(move(l, t, 7) ? 'Save right →' : 'Empty', 611, 469, 22, move(l, t, 7) ? mint : blue);
      else {
        plate(539, 467, t.tray, 0.88);
        text(dishes[t.tray], 651, 469, 25, tray ? mint : cream);
      }
      if (running) rect(0, 51, (756 * clock) / limit(), 6, clock < 1 ? pink : mint);
      if (t.done) {
        rect(149, 182, 458, 138, ink);
        text(
          t.score === high
            ? 'Perfect shift'
            : t.score >= targets[s.page]
              ? 'Shift cleared'
              : 'Try again',
          378,
          220,
          31,
          gold,
        );
        text(
          t.score + ' points • ' + t.at.filter((a) => a === l.len).length + ' happy diners',
          378,
          272,
          24,
          mint,
        );
      }
    }
    function view(msg, n = 0) {
      if (t.done) {
        running = false;
        s.best[slot()] = Math.max(s.best[slot()], t.score);
      }
      metrics(
        ['Shop', s.page + 1 + '/10'],
        ['Step', Math.min(t.clock + 1, l.belt.length + 2) + '/' + (l.belt.length + 2)],
        ['Score / win', t.score + '/' + targets[s.page]],
        ['Best / gold', s.best[slot()] + '/' + high],
      );
      const blocked = s.rush && !running;
      serve.forEach((b, i) => {
        b.disabled = blocked || !move(l, t, code(i));
      });
      save.disabled = blocked || !move(l, t, 7);
      reserve.disabled = t.done || t.tray < 0;
      reserve.textContent = tray ? 'Use belt' : 'Use reserve';
      wait.disabled = blocked || t.done;
      undo.disabled = !log().length;
      coach.disabled = t.done || running;
      timer.hidden = !s.rush;
      timer.disabled = t.done;
      timer.textContent = running ? 'Pause' : 'Start rush';
      mode.textContent = s.rush ? 'Plan mode' : 'Rush mode';
      say(
        msg ||
          (t.done
            ? 'Shift over. Undo to revise the last choice or start again.'
            : blocked
              ? 'Start rush to play. The belt moves automatically if you wait too long.'
              : tray
                ? 'Choose a diner to receive the reserved plate instead of the one below them.'
                : 'Serve one matching plate or pass. Plates move right each step. Complete a ticket for 20 bonus points.'),
      );
      draw();
      score(s.best.slice(0, 10).filter((v, k) => Math.max(v, s.best[k + 10]) >= targets[k]).length, n);
    }
    function load() {
      l = service(s.page);
      memo = new Map();
      high = solve(l, start(l), memo).score;
      const clean = [];
      t = replay(l, log(), clean);
      s.logs[slot()] = clean;
      tray = running = false;
      tip = -1;
      clock = limit();
      sliding = 0;
      view();
    }
    function go(m, auto = false) {
      if (s.rush && !running) return;
      const v = move(l, t, m);
      if (!v) return;
      log().push(m);
      t = v;
      tray = false;
      tip = -1;
      clock = limit();
      sliding = 1;
      view('', auto ? 0 : 1);
    }
    function choose(i) {
      go(code(i));
    }
    function use() {
      if (!t.done && t.tray >= 0) {
        tray = !tray;
        tip = -1;
        view();
      }
    }
    function advise() {
      if (running || t.done) return;
      const p = solve(l, t, memo);
      tip = p.path[0];
      tray = tip >= 4 && tip <= 6;
      view(
        (tip === 7
          ? 'Save the rightmost plate.'
          : tip === 0
            ? 'Pass this step.'
            : 'Serve ' + seats[(tip - 1) % 3] + (tray ? ' from reserve.' : ' from the belt.')) +
          ' Best possible finish now is ' +
          (t.score + p.score) +
          '.',
      );
    }
    function toggle() {
      s.rush = !s.rush;
      load();
    }
    function play() {
      if (!s.rush || t.done) return;
      running = !running;
      view();
    }
    function back() {
      if (log().length) {
        log().pop();
        load();
      }
    }
    const page = (j) => () => {
      s.page = (s.page + j + 10) % 10;
      load();
    };
    const serve = seats.map((v, i) => button(v, () => choose(i))),
      wait = button('Pass', () => go(0)),
      save = button('Save right', () => go(7)),
      reserve = button('', use);
    const timer = button('', play),
      mode = button('', toggle),
      undo = button('Undo', back),
      coach = button('Advice', advise);
    button('Restart shift', () => {
      s.logs[slot()] = [];
      load();
    });
    button('Previous', page(-1));
    button('Next shop', page(1));
    hotkeys({
      1: () => choose(0),
      2: () => choose(1),
      3: () => choose(2),
      x: () => go(0),
      s: () => go(7),
      r: use,
      h: advise,
      m: toggle,
      ' ': play,
      z: back,
      n: page(1),
      p: page(-1),
    });
    c.onpointerdown = (e) => {
      const [px, py] = point(e);
      if (py >= 60 && py <= 381) return choose(Math.min(2, Math.floor(px / 252)));
      if (px >= 477 && py >= 393) {
        if (t.tray >= 0) use();
        else go(7);
      }
    };
    document.addEventListener('visibilitychange', () => {
      if (document.hidden && running) play();
    });
    loop((dt) => {
      if (sliding <= 0 && !running) return;
      sliding = Math.max(0, sliding - dt * 5);
      if (running) {
        clock -= dt;
        if (clock <= 0) return go(0, true);
      }
      draw();
    });
    guide(
      'Each diner wants plates in order, left to right. Serve the dish directly below them by tapping their card or 1–3. X passes. Each action moves plates right. Serve on consecutive steps to build a chain. From shop 3, S saves a departing plate. R selects it for any diner. H advises, Z undoes, N/P switch shops. M opens separate timed shifts. Space starts or pauses.',
    );
    load();
  }
  if (typeof module !== 'undefined')
    module.exports = { kaiten, service, start, move, replay, solve, targets };
  else root.Cabinets.games.kaiten = kaiten;
})(globalThis);
