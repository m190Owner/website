(function (root) {
  'use strict';
  // Angles are measured clockwise in 1/720 turns. The needle travels across
  // the board in a straight line while the numbered wheel keeps spinning.
  const rounds = [
    ['Picnic', 18, 4, 1, false, 0],
    ['Carousel', 23, 4, -1, false, 0],
    ['Twofold', 28, 4, 1, true, 0],
    ['Clover', 31, 5, -2, false, 2],
    ['Iris', 36, 5, 2, true, 0],
    ['Tulip', 37, 5, -2, true, 5],
    ['Lantern', 42, 5, 3, false, 7],
    ['Market', 46, 6, -3, true, 4],
    ['Fireworks', 49, 6, 3, true, 1],
    ['Festival', 55, 6, -4, true, 6],
    ['Velvet', 57, 6, 4, true, 8],
    ['Midnight', 63, 6, -5, true, 3],
  ];
  const order = [1, 5, 3, 7, 2, 6, 4, 8];
  function start(k) {
    return { k, left: rounds[k][1], log: [], done: false, win: false };
  }
  function wheel(k, t) {
    return (((k * 37 + rounds[k][3] * t) % 720) + 720) % 720;
  }
  function radius(t) {
    return 43 + Math.abs(90 - (t % 180)) * 1.6;
  }
  function aim(k, t) {
    const sector = Math.floor(((765 - wheel(k, t)) % 720) / 90),
      base = order[sector],
      r = radius(t);
    const mult = r < 58 || r > 174 ? 0 : r <= 92 ? 3 : r >= 141 ? 2 : 1;
    return { sector, base, r, mult, value: base === rounds[k][5] ? 0 : base * mult };
  }
  function play(t, time) {
    if (t.done) return;
    const { k } = t,
      [, , limit, , double] = rounds[k],
      a = aim(k, time);
    const bust =
      a.value > t.left || (double && ((t.left === a.value && a.mult !== 2) || t.left - a.value === 1));
    const left = t.left - (bust ? 0 : a.value),
      win = left === 0,
      log = t.log.concat(time);
    return { k, left, log, hit: a, bust, win, done: win || log.length === limit };
  }
  function replay(k, log) {
    let t = start(k);
    for (const m of log) t = play(t, m) || t;
    return t;
  }
  function menu(k) {
    const seen = new Map();
    for (let t = 0; t < 720; t++) {
      const a = aim(k, t);
      if (!a.value) continue;
      const key = a.value * 10 + a.mult;
      let j = 1;
      while (
        j <= 30 &&
        [-1, 1].every((sign) => {
          const b = aim(k, (t + sign * j + 720) % 720);
          return a.sector === b.sector && a.mult === b.mult;
        })
      )
        j++;
      if (!seen.has(key) || seen.get(key).width < j) seen.set(key, { ...a, time: t, width: j });
    }
    return [...seen.values()].sort((a, b) => b.width - a.width);
  }
  // For coaching, prefer targets with forgiving timing. Fall back to
  // tighter windows when only a precision throw can save the round.
  function plan(t, pool = menu(t.k), minWidth = 4) {
    const [, , limit] = rounds[t.k],
      seen = new Set([t.left]),
      q = [[t, []]];
    for (const [u, path] of q) {
      if (u.win) return path;
      if (u.log.length >= limit) continue;
      for (const v of pool) {
        if (v.width < minWidth) continue;
        const w = play(u, v.time);
        if (seen.has(w.left)) continue;
        seen.add(w.left);
        q.push([w, path.concat(v)]);
      }
    }
    if (minWidth) return plan(t, pool, 0);
  }
  function bullseye(u) {
    const { s, metrics, button, say, score, hotkeys, canvas, loop, guide } = u;
    const { c, ctx, text, line, dot, rect, bg } = canvas(
      'Rotating target. Throw when the crosshair at the top reaches the ring and number you want.',
      738,
      498,
    );
    const ink = '#161628',
      gold = '#ffd363',
      mint = '#91f7cc',
      white = '#fff3de',
      pink = '#ff8883',
      blue = '#8acbff';
    const slot = () => s.page + (s.study ? 12 : 0),
      log = () => s.logs[slot()],
      r = () => rounds[s.page],
      clock = () => s.clock[slot()];
    let t,
      paused = true,
      pool,
      tip,
      par,
      hold = 0,
      carry = 0;
    const xy = (a, v) => [
      241 + Math.sin((a * Math.PI) / 360) * v,
      245 - Math.cos((a * Math.PI) / 360) * v,
    ];
    const result = (a) => (a.value ? a.base + '×' + a.mult + ' = ' + a.value : 'Miss');
    function draw() {
      bg('#242037');
      const rot = wheel(s.page, clock()),
        hit = aim(s.page, clock());
      dot(241, 245, 231, '#a65651');
      dot(241, 245, 223, ink);
      function wedge(i, rad, col) {
        const a = rot + 90 * i;
        ctx.fillStyle = col;
        ctx.beginPath();
        ctx.moveTo(241, 245);
        ctx.arc(241, 245, rad, ((a - 225) * Math.PI) / 360, ((a - 135) * Math.PI) / 360);
        ctx.closePath();
        ctx.fill();
      }
      for (let i = 0; i < 8; i++) {
        const a = rot + 90 * i,
          off = r()[5] === order[i];
        wedge(i, 174, off ? '#595369' : i % 2 ? '#379e8d' : '#cb5765');
        wedge(i, 141, off ? '#595369' : i % 2 ? '#fff2d6' : '#373551');
        wedge(i, 92, off ? '#595369' : i % 2 ? '#379e8d' : '#cb5765');
        line(...xy(a - 45, 58), ...xy(a - 45, 177), ink, 3);
        text(off ? '×' : order[i], ...xy(a, 198), 32, off ? pink : white);
        for (const [dist, m] of [
          [75, 3],
          [117, 1],
          [157, 2],
        ])
          text(off ? '–' : m, ...xy(a, dist), 20, dist === 117 && i % 2 && !off ? ink : white);
      }
      dot(241, 245, 58, ink);
      text(t.left, 241, 242, 40, gold);
      text('LEFT', 241, 274, 17, white);
      for (const time of t.log) {
        const a = aim(s.page, time),
          [x, y] = xy(rot - wheel(s.page, time), a.r);
        dot(x, y, 8, ink);
        dot(x, y, 5, white);
      }
      const row = 245 - hit.r;
      line(241, 61, 241, 193, '#ffe67677', 2);
      for (const [dx, dy] of [
        [1, 0],
        [0, 1],
      ]) {
        line(241 - 19 * dx, row - 19 * dy, 241 + 19 * dx, row + 19 * dy, ink, 10);
        line(241 - 19 * dx, row - 19 * dy, 241 + 19 * dx, row + 19 * dy, gold, 5);
      }
      dot(241, row, 5, ink);
      rect(485, 10, 244, 474, ink);
      text(r()[0], 607, 42, 26, gold);
      text(r()[4] ? 'Double out' : 'Exact score', 607, 79, 23, white);
      text(s.study ? 'Practice' : paused ? 'Paused' : 'In play', 607, 125, 22, blue);
      text('AIM', 607, 171, 20, white);
      const preview = play(t, clock());
      text(
        t.done ? (t.win ? 'Cleared' : 'Out') : preview.bust ? 'Bust' : result(hit),
        607,
        209,
        28,
        preview?.bust ? pink : mint,
      );
      text('LAST', 607, 263, 20, white);
      text(!t.hit ? '—' : t.bust ? 'Bust' : result(t.hit), 607, 295, 23, t.bust ? pink : white);
      if (tip && !t.done) {
        text('Try ' + tip.base + '×' + tip.mult, 607, 350, 24, gold);
        const ticks = (tip.time - clock() + 720) % 720;
        text(
          hit.value === tip.value && hit.mult === tip.mult
            ? paused
              ? 'ON TARGET'
              : 'THROW NOW'
            : s.study
              ? ticks + ' ticks'
              : (ticks / 36).toFixed(1) + 's',
          607,
          379,
          22,
          mint,
        );
      } else text('Par ' + par + (par === 1 ? ' dart' : ' darts'), 607, 366, 21, white);
      rect(498, 411, 218, 58, hold > 0 ? pink : gold);
      text(t.done ? 'RETRY' : paused ? 'START' : hold > 0 ? 'WAIT' : 'THROW', 607, 441, 28, ink);
    }
    function view(msg, n = 0) {
      if (t.win) s.best[slot()] = Math.min(s.best[slot()] || 20, t.log.length);
      metrics(
        ['Board', s.page + 1 + '/12'],
        ['Darts', r()[2] - log().length],
        ['Left', t.left],
        ['Best', s.best[slot()] || '—'],
      );
      fire.textContent = t.done ? 'Retry' : paused ? 'Start' : 'Throw';
      pause.disabled = paused || t.done;
      undo.disabled = !log().length;
      hint.disabled = t.done;
      mode.textContent = s.study ? 'Timed' : 'Practice';
      fine.hidden = jump.hidden = !s.study;
      fine.disabled = jump.disabled = t.done;
      say(
        msg ||
          (t.done
            ? t.win
              ? 'Checked out in ' +
                log().length +
                (log().length === 1 ? ' dart. ' : ' darts. ') +
                (log().length === par ? 'Perfect!' : 'Try for par.')
              : 'No darts left. Undo or retry.'
            : tip
              ? 'Aim for ' +
                tip.base +
                ' in ring ×' +
                tip.mult +
                (s.study ? '. Advance the wheel with the tick buttons.' : '. Watch the countdown.')
              : paused
                ? 'Start the wheel. The gold crosshair sets the score. A miss spends a dart.'
                : t.bust
                  ? 'Bust. The dart is spent and your score stays the same.'
                  : r()[4]
                    ? 'Finish on the outer double ring. Leaving one is a bust.'
                    : 'Finish at zero. The inner ring triples the number and the outer ring doubles it.'),
      );
      draw();
      score(s.best.slice(0, 12).filter(Boolean).length, n);
    }
    function load() {
      t = replay(s.page, log());
      s.logs[slot()] = t.log.slice();
      pool = menu(s.page);
      par = plan(start(s.page), pool, 0).length;
      paused = true;
      tip = null;
      hold = carry = 0;
      view();
    }
    function reset() {
      s.logs[slot()] = [];
      s.clock[slot()] = 0;
      load();
    }
    function shoot() {
      if (t.done) return reset();
      if (paused) {
        paused = false;
        carry = 0;
        return view();
      }
      if (hold > 0) return;
      t = play(t, clock());
      log().push(clock());
      tip = null;
      hold = 0.45;
      view('', 1);
    }
    function advise() {
      if (t.done) return;
      const p = plan(t, pool);
      if (!p) return view('No checkout remains. Undo a throw to try another route.');
      tip = p[0];
      view();
    }
    function back() {
      if (!log().length) return;
      s.clock[slot()] = log().pop();
      load();
    }
    function stop() {
      if (!t.done) {
        paused = true;
        view();
      }
    }
    const phase = (j) => () => {
      if (!s.study || t.done) return;
      paused = false;
      hold = carry = 0;
      s.clock[slot()] = (clock() + j) % 720;
      view();
    };
    const page = (j) => () => {
        s.page = (s.page + j + 12) % 12;
        load();
      },
      toggle = () => {
        s.study = !s.study;
        load();
      };
    const fire = button('', shoot),
      pause = button('Pause', stop),
      undo = button('Undo', back),
      hint = button('Checkout', advise);
    const mode = button('', toggle),
      fine = button('+1 tick', phase(1)),
      jump = button('+30 ticks', phase(30));
    button('Reset board', reset);
    button('Previous', page(-1));
    button('Next board', page(1));
    hotkeys({
      x: shoot,
      ' ': shoot,
      c: stop,
      z: back,
      h: advise,
      m: toggle,
      ArrowRight: phase(1),
      ArrowUp: phase(30),
      n: page(1),
      p: page(-1),
    });
    c.onpointerdown = () => shoot();
    document.addEventListener('visibilitychange', () => {
      if (document.hidden && !paused) stop();
    });
    loop((dt) => {
      if (paused || t.done) return;
      if (hold > 0) {
        hold -= dt;
        if (hold <= 0) draw();
        return;
      }
      if (s.study) return;
      carry += dt * 36;
      if (carry < 1) return;
      const ticks = Math.floor(carry);
      carry -= ticks;
      const prev = clock();
      s.clock[slot()] = (clock() + ticks) % 720;
      if (Math.floor(prev / 36) !== Math.floor(clock() / 36)) view();
      else draw();
    });
    guide(
      'Tap or press X to start and throw. The gold crosshair moves in and out along the top. Multiply the large number by the small ring value. Gray sectors and gaps miss. Overshooting costs a dart. Double out requires a final ×2. H suggests a timed checkout, C pauses, Z undoes, N/P change boards. M switches to separate still practice. Right advances one tick and Up advances thirty.',
    );
    load();
  }
  if (typeof module !== 'undefined')
    module.exports = { bullseye, rounds, start, wheel, aim, play, replay, menu, plan };
  else root.Cabinets.games.bullseye = bullseye;
})(globalThis);
