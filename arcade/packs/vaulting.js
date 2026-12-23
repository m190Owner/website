(function (root) {
  'use strict';
  // Simulation runs at 60 ticks per second. The grip follows the flexing pole
  // until release, after which the athlete moves ballistically.
  const box = 401,
    ground = 379,
    gravity = 505;
  const meets = [
    ['Tryouts', 125, 0, 82, 194, 0],
    ['The club', 139, 0, 85, 227, 0],
    ['River track', 150, 22, 90, 208, 0],
    ['East stand', 160, -21, 88, 220, 1],
    ['School cup', 168, 15, 92, 219, 1],
    ['Sunset', 176, -32, 85, 187, 1],
    ['Headwind', 184, -48, 86, 232, 2],
    ['Floodlights', 190, 36, 98, 262, 2],
    ['Stadium', 196, -26, 88, 221, 2],
    ['Northern final', 203, 25, 88, 259, 2],
  ].map(([name, height, wind, bar, mat, pole]) => ({ name, height, wind, bar: bar + box, mat, pole }));
  const lengths = [158, 179, 201],
    speed = [240, 231, 222];
  const length = (i) => lengths[i];
  const runX = (i, t) => 40 + (speed[i] * t) / 60;
  const sweet = (i) => box - Math.sqrt(length(i) ** 2 - 36 ** 2);
  function plant(i, t) {
    const x = runX(i, t),
      error = x - sweet(i);
    if (Math.abs(error) > 24) return null;
    const scale = 1 - 0.16 * (error / 24) ** 2;
    return { x, error, scale, start: Math.atan2(36, box - x), ticks: Math.round((48 + i * 3) / scale) };
  }
  function swing(i, p, t) {
    const fraction = t / p.ticks;
    const angle = p.start + fraction * (1.47 - p.start);
    const radius =
      Math.hypot(box - p.x, 36) * (1 - fraction) +
      length(i) * fraction -
      28 * Math.sin(Math.PI * fraction);
    return { x: box - Math.cos(angle) * radius, y: Math.sin(angle) * radius, angle };
  }
  function release(i, p, t) {
    const pos = swing(i, p, t);
    const u = t / p.ticks;
    const speed = (410 + 15 * i) * p.scale * (0.79 + 0.21 * Math.sin(Math.PI * u));
    return { ...pos, vx: speed * Math.sin(pos.angle), vy: speed * Math.cos(pos.angle) };
  }
  function airborne(f, v, t) {
    const time = t / 60;
    return {
      x: v.x + v.vx * time + (f.wind * time * time) / 2,
      y: v.y + v.vy * time - (gravity * time * time) / 2,
    };
  }
  function attempt(f, i, log) {
    const [t, b, k] = log;
    const p = t == null ? null : plant(i, t);
    if (!p) return { result: t == null ? 'run' : 'box', p };
    if (b == null || b < 1 || b > p.ticks) return { result: b == null ? 'swing' : 'late', p };
    const v = release(i, p, b);
    const frames = [];
    let passed = false,
      clearance = Infinity,
      high = 0;
    for (let j = 0; j <= 160; j++) {
      const pos = airborne(f, v, j);
      const tuck = k != null && j >= k && j < k + 16;
      const radius = tuck ? 13 : 28;
      const dx = pos.x - f.bar;
      // The athlete needs clearance across the full width of the body.
      const footprint = radius === 13 ? 13 : 11;
      const near = Math.abs(dx) <= footprint + 3;
      if (near) clearance = Math.min(clearance, pos.y - radius - f.height);
      if (dx > footprint + 3) passed = true;
      frames.push({ ...pos, tuck });
      high = Math.max(high, pos.y);
      if (near && clearance < 0) return { result: 'bar', p, v, frames, high, clearance };
      if (pos.y <= 24 && v.vy < (gravity * j) / 60) {
        const onMat = pos.x >= f.bar + f.mat - 58 && pos.x <= f.bar + f.mat + 58;
        return {
          result: !passed ? 'short' : !onMat ? 'mat' : tuck ? 'roll' : 'clear',
          p,
          v,
          frames,
          high,
          clearance,
        };
      }
    }
    return { result: 'short', p, v, frames, high, clearance };
  }
  function evaluate(f, log) {
    const r = attempt(f, f.pole, log);
    const end = r.frames?.at(-1);
    const gap = end ? end.x - f.bar - f.mat : 0;
    const points =
      r.result === 'clear' ? Math.round(100 - Math.abs(gap) * 0.32 - Math.abs(r.p.error) * 0.65) : 0;
    return { ...r, gap, points };
  }
  const cues = ['Plant', 'Release', 'Tuck'];
  function stopAt(f, log) {
    if (!log.length) return Math.ceil(((sweet(f.pole) + 24 - 40) * 60) / speed[f.pole]);
    const r = evaluate(f, log);
    if (log.length === 1) return r.p ? r.p.ticks + 1 : 0;
    return (r.frames?.length || 1) - 1;
  }
  function current(f, log, tick) {
    const r = evaluate(f, log),
      i = f.pole,
      phase = log.length,
      max = stopAt(f, log);
    let pose;
    if (!phase || !r.p) pose = { x: runX(i, log[0] ?? tick), y: 36 };
    else if (phase === 1 || !r.frames) pose = swing(i, r.p, Math.min(r.p.ticks, log[1] ?? tick));
    else pose = r.frames[Math.min(max, tick)];
    const result = !phase
      ? tick === max
        ? 'box'
        : ''
      : !r.p
        ? 'box'
        : phase === 1
          ? tick === max
            ? 'late'
            : ''
          : !r.frames
            ? 'late'
            : tick >= max
              ? r.result
              : '';
    return { r, pose, max, result, phase };
  }
  function preview(f, log, tick) {
    if (!log.length) {
      const delta = Math.round(runX(f.pole, tick) - sweet(f.pole));
      return Math.abs(delta) > 24
        ? delta < 0
          ? 'Run to the gold strip'
          : 'Past the box'
        : Math.abs(delta) < 4
          ? 'Plant now · centered'
          : 'Plant ' + Math.abs(delta) + (delta < 0 ? ' early' : ' late');
    }
    if (log.length === 1) {
      if (!tick) return 'Wait for the pole to bend';
      const r = evaluate(f, [...log, tick]);
      if (!r.frames) return 'No swing left';
      const free = r.frames.at(-1);
      return r.result === 'bar'
        ? 'Try a tuck near the bar'
        : r.result === 'clear'
          ? 'On course'
          : r.result === 'mat'
            ? r.gap > 0
              ? 'Long landing'
              : 'Short landing'
            : free.x < f.bar
              ? 'Short of the bar'
              : 'Adjust release';
    }
    if (log.length === 2) {
      const r = evaluate(f, [...log, tick]);
      if (r.points) return 'Tuck now · safe landing';
      return r.result === 'bar' ? 'Time your tuck' : 'Check landing';
    }
    return 'Hold for the landing';
  }
  function vaulting(u) {
    const { s, canvas, metrics, button, guide, say, score, hotkeys, loop } = u;
    const { c, point, bg, rect, line, dot, text } = canvas(
      'Pole vault runway. Tap the track to act. Drag the bottom ruler to move through a phase.',
      900,
      492,
    );
    const gold = '#ffd67b',
      cream = '#fff6dc',
      rose = '#ff719a',
      mint = '#89faca',
      ink = '#171932',
      blue = '#77bcff';
    const log = () => s.logs[s.page],
      saved = () => s.records[s.page];
    let marks = [],
      markPlant = -1,
      f,
      running = false,
      review = false,
      base = 0,
      started = 0,
      drag = false,
      tick = 0,
      view = 0,
      data,
      run,
      record;
    function draw() {
      const { pose, result, phase, r, max } = data,
        i = f.pole;
      bg('#282548');
      const sunX = 115 + 55 * s.page;
      dot(sunX, 120, 52, '#ffb28633');
      dot(sunX, 120, 39, '#ffb286');
      for (let j = 0; j < 90; j++) {
        const y = 217 + Math.floor(15 * Math.sin(j * 0.21) + 19 * Math.cos(j * 0.08));
        rect(j * 10, y, 11, 390 - y, '#40395c');
        for (let k = 0; k < 7; k++)
          rect(
            10 * j + 1,
            y + 12 * k + 8,
            6,
            6,
            ['#866888', '#916775', '#5c5481', '#8b8095'][(j * 13 + k * k) % 4],
          );
      }
      rect(0, 312, 900, 68, '#31335e');
      for (let j = 0; j < 3; j++) rect(0, 323 + 22 * j, 900, 3, '#797c99');
      rect(0, ground, 900, 18, '#bc655c');
      rect(0, ground + 15, 900, 3, '#ffe4ac');
      rect(sweet(i) - 24, ground - 6, 48, 9, gold);
      rect(sweet(i) - 3, ground - 12, 6, 16, mint);
      rect(box - 9, ground - 6, 18, 10, cream);
      const bar = ground - f.height,
        mat = f.bar + f.mat;
      rect(f.bar - 3, bar - 22, 6, f.height + 22, '#7aa9c0');
      rect(f.bar - 6, bar - 20, 12, 7, cream);
      rect(f.bar - 42, bar, 84, 5, result === 'bar' ? rose : gold);
      for (let j = -3; j <= 3; j++) rect(f.bar + j * 12 - 3, bar, 6, 5, cream);
      rect(mat - 58, ground - 15, 116, 17, '#37ac9d');
      rect(mat - 58, ground - 20, 116, 6, mint);
      rect(mat - 8, ground - 22, 16, 6, gold);
      text(f.height + ' cm', f.bar + 50, bar - 15, 22, cream, 'left');
      function trace(path, n, color) {
        for (let j = 0; j <= n; j += 3) {
          const p = path[j];
          if (p) dot(p.x, ground - p.y, 3.8, color);
        }
      }
      if (s.trace && record?.frames) trace(record.frames, record.frames.length - 1, '#91bfff90');
      if (!running && !review && !result && phase === 1 && tick > 0) {
        const p = evaluate(f, [...run, tick]);
        if (p.frames) {
          trace(p.frames, p.frames.length - 1, '#ffee9a96');
          if (p.result === 'bar') {
            const tucked = evaluate(f, [...run, tick, Math.max(0, p.frames.length - 5)]);
            if (tucked.points) trace(tucked.frames, tucked.frames.length - 1, '#94ffda90');
          }
        }
      }
      if (r.frames) trace(r.frames, tick, '#fff2c0ae');
      const x = pose.x,
        y = ground - pose.y;
      const planted = r.p && phase > 0;
      if (!r.frames) {
        const endX = planted ? box : x + Math.sqrt(length(i) ** 2 - 36 ** 2);
        const endY = planted ? ground : y - 14;
        const bend = planted ? Math.sin((Math.min(tick, r.p.ticks) * Math.PI) / r.p.ticks) * 45 : 0;
        let a = x,
          b = y;
        for (let j = 1; j <= 24; j++) {
          const u = j / 24,
            arc = Math.sin(Math.PI * u) * bend;
          const xx = x + (endX - x) * u + arc * 0.36,
            yy = y + (endY - y) * u - arc;
          line(a, b, xx, yy, j % 6 < 2 ? rose : cream, 5);
          a = xx;
          b = yy;
        }
      }
      const feet = pose.tuck ? 12 : result === 'clear' ? 5 : planted ? 28 : 36;
      const stride = planted ? 0 : Math.sin((run[0] ?? tick) * 0.46);
      for (const k of [-1, 1]) {
        const dx = planted ? (pose.tuck ? 10 : 5) : stride * 14;
        const kneeX = x + k * (pose.tuck ? 13 : dx),
          kneeY = y + (pose.tuck ? 0 : feet * 0.63);
        line(x, y + 7, kneeX, kneeY, k === 1 ? mint : blue, 6);
        line(kneeX, kneeY, x + k * dx, y + feet, cream, 5);
        line(x + k * dx - 2, y + feet, x + k * dx + 5, y + feet, gold, 5);
      }
      line(x, y + 7, x + 3, y - 13, rose, 14);
      for (const k of [-1, 1]) {
        const armX = planted && r.frames ? x + k * 13 : x + 12 + k * 10;
        line(x + 3, y - 10, armX, y + (pose.tuck ? 4 : -1), k === 1 ? cream : gold, 5);
      }
      dot(x + 5, y - 22, 10, cream);
      rect(x - 5, y - 28, 20, 6, rose);
      dot(x + 10, y - 21, 2, ink);
      rect(0, 0, 900, 46, ink);
      text(s.page + 1 + ' · ' + f.name, 13, 23, 25, gold, 'left');
      text(
        'Wind ' + (f.wind === 0 ? 'calm' : f.wind < 0 ? '← ' + -f.wind : f.wind + ' →'),
        476,
        23,
        23,
        blue,
      );
      text(['Short', 'Medium', 'Long'][i] + ' pole', 881, 23, 23, cream, 'right');
      const status = result
        ? {
            box: 'Missed the plant',
            late: 'Release earlier',
            bar: 'Clipped the bar',
            short: 'Short jump',
            mat: 'Missed the mat',
            roll: 'Unfold before landing',
            clear: 'Clear · ' + r.points + ' points',
          }[result]
        : review
          ? 'Record · ' + (cues[view] || 'Landing')
          : running
            ? cues[phase] || 'Landing'
            : preview(f, run, tick);
      text(status, 15, 422, 23, cream, 'left');
      text(
        'P ' + (run[0] ?? '–') + '   R ' + (run[1] ?? '–') + '   T ' + (run[2] ?? '–'),
        880,
        422,
        23,
        mint,
        'right',
      );
      rect(22, 455, 856, 14, '#514a77');
      if (max > 0 && !phase) {
        const ideal = ((sweet(i) - 40) * 60) / speed[i];
        rect(
          22 + (856 * (ideal - (24 * 60) / speed[i])) / max,
          455,
          (856 * 48 * 60) / speed[i] / max,
          14,
          gold,
        );
      }
      if (max && phase === 1 && r.p) {
        if (markPlant !== run[0]) {
          marks = [];
          markPlant = run[0];
          for (let n = 1; n < max; n++) {
            const z = evaluate(f, [...run, n]);
            if (z.high >= f.height + 13) marks.push(n);
          }
        }
        for (const n of marks) rect(22 + (856 * n) / max, 455, 856 / max + 1, 14, '#596e7f');
      }
      rect(22, 455, (856 * tick) / (max || 1), 14, '#8bfada90');
      dot(22 + (856 * tick) / (max || 1), 462, 12, mint);
    }
    function show(actions = 0) {
      run = review ? saved().slice(0, view) : log();
      tick = review ? (view === saved().length ? stopAt(f, run) : saved()[view]) : s.ticks[s.page];
      data = current(f, run, tick);
      const { phase, result, max, r } = data;
      if (result) {
        running = false;
        if (!review && result === 'clear' && r.points > s.points[s.page]) {
          s.records[s.page] = [...log()];
          s.points[s.page] = r.points;
          record = r;
        }
      }
      const total = s.points.reduce((a, n) => a + (n >= 90 ? 3 : n >= 75 ? 2 : n ? 1 : 0), 0);
      metrics(
        ['Phase', result ? 'End' : cues[phase] || 'Land'],
        ['Tick', tick + '/' + max],
        ['Best', s.points[s.page] || '–'],
        ['Stars', total + '/30'],
      );
      action.textContent = result ? 'Retry' : cues[phase] || 'Land';
      action.disabled =
        review ||
        (!phase && tick === 0 && !running) ||
        (!result && phase === 1 && tick === 0 && !running);
      auto.textContent = running ? 'Pause' : 'Run';
      auto.disabled = review || !!result;
      for (const b of [minus, plus, skip, back]) b.disabled = review || running || !max;
      minus.disabled ||= tick === (run[2] ?? 0);
      back.disabled ||= tick === (run[2] ?? 0);
      plus.disabled ||= tick >= max;
      skip.disabled ||= tick >= max;
      undo.disabled = review || running || !log().length;
      reset.disabled = review;
      watch.disabled = !saved().length || running;
      watch.textContent = review ? 'Return' : 'Best jump';
      prev.hidden = next.hidden = !review;
      prev.disabled = view <= 0;
      next.disabled = view >= saved().length || !review;
      ghost.setAttribute('aria-pressed', s.trace);
      say(
        review
          ? 'Step through the plant, release, tuck and landing.'
          : result
            ? result === 'clear'
              ? 'Landed! ' + Math.floor(r.clearance) + ' cm to spare. Gold starts at 90.'
              : 'Rewind the last input or adjust the ruler to try a different timing.'
            : running
              ? 'Tap the track or press G for ' + (cues[phase] || 'landing') + '. P pauses.'
              : phase === 0
                ? 'Run in real time, or drag the ruler until your feet reach the gold strip.'
                : phase === 1
                  ? 'Look for a high arc that ends over the green mat.'
                  : phase === 2
                    ? 'Tuck for 16 ticks to clear the bar. Land unfolded on the mat.'
                    : 'Press Land to finish the flight.',
      );
      draw();
      score(total, actions);
    }
    function change(n) {
      if (review || running) return;
      const from = log().length === 3 ? log()[2] : 0;
      s.ticks[s.page] = Math.min(data.max, Math.max(from, n));
      show();
    }
    function act() {
      if (review) return;
      if (running) {
        advance(performance.now());
        if (data.result) return;
      }
      if (data.result) {
        restart();
        return;
      }
      if (run.length === 3) {
        s.ticks[s.page] = data.max;
        show(1);
        return;
      }
      if (run.length === 1 && tick === 0) return;
      log().push(tick);
      s.ticks[s.page] = log().length === 3 ? tick : 0;
      base = s.ticks[s.page];
      started = performance.now();
      show(1);
    }
    function toggle() {
      if (review || data.result) return;
      running = !running;
      started = performance.now();
      base = tick;
      show();
    }
    function restart() {
      running = false;
      log().length = 0;
      s.ticks[s.page] = 0;
      show();
    }
    const auto = button('Run', toggle),
      action = button('Plant', act);
    const back = button('−5', () => change(tick - 5)),
      minus = button('−1', () => change(tick - 1)),
      plus = button('+1', () => change(tick + 1)),
      skip = button('+5', () => change(tick + 5));
    const undo = button('Rewind', () => {
      s.ticks[s.page] = log().pop();
      show();
    });
    const reset = button('Start over', restart);
    const ghost = button('Best path', () => {
      s.trace = !s.trace;
      show();
    });
    const watch = button('Best jump', () => {
      review = !review;
      view = 0;
      show();
    });
    const prev = button('Back', () => {
        view--;
        show();
      }),
      next = button('Step', () => {
        view++;
        show();
      });
    function visit(d) {
      s.page = (s.page + d + meets.length) % meets.length;
      f = meets[s.page];
      review = running = drag = false;
      view = 0;
      markPlant = -1;
      record = saved().length ? evaluate(f, saved()) : null;
      for (let j = 0; j < log().length; j++) {
        const end = stopAt(f, log().slice(0, j));
        if (log()[j] >= end || (j === 1 && log()[j] === 0)) {
          log().length = j;
          break;
        }
      }
      s.ticks[s.page] = Math.min(stopAt(f, log()), Math.max(log()[2] ?? 0, s.ticks[s.page]));
      show();
    }
    button('Previous', () => visit(-1));
    button('Next meet', () => visit(1));
    hotkeys({
      p: toggle,
      g: () => action.click(),
      ' ': () => action.click(),
      r: () => reset.click(),
      u: () => undo.click(),
      v: () => watch.click(),
      b: () => ghost.click(),
      n: () => visit(1),
      j: () => visit(-1),
      ArrowLeft: () => (review ? prev.click() : minus.click()),
      ArrowRight: () => (review ? next.click() : plus.click()),
      ArrowUp: () => skip.click(),
      ArrowDown: () => back.click(),
    });
    c.style.touchAction = 'none';
    function scrub(e) {
      change(Math.round(((point(e)[0] - 22) * data.max) / 856));
    }
    c.onpointerdown = (e) => {
      if (review) return;
      if (point(e)[1] < 440) {
        if (!running && tick === 0 && !log().length) toggle();
        else action.click();
        return;
      }
      if (running) toggle();
      drag = true;
      c.setPointerCapture?.(e.pointerId);
      scrub(e);
    };
    c.onpointermove = (e) => {
      if (drag) scrub(e);
    };
    c.onpointerup = c.onpointercancel = () => {
      drag = false;
    };
    function advance(t) {
      if (!running) return;
      const now = Math.min(data.max, base + Math.floor(Math.max(0, t - started) * 0.024));
      if (now !== tick) {
        s.ticks[s.page] = now;
        show();
      }
    }
    loop((dt, t) => advance(t));
    function pause() {
      if (running) toggle();
    }
    window.addEventListener('blur', pause);
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) pause();
    });
    guide(
      'P starts or pauses. Tap the runway or press G to plant on gold, release before the pole straightens and tuck as you cross the bar. A tuck lasts 16 ticks. Aim for the middle of the mat. For precision, drag the bottom ruler or step with left/right by 1, up/down by 5. Rewind with U, retry with R, compare your record with B and review its stages with V and arrows. N/J change meet. Score 75 for silver, 90 for gold.',
    );
    visit(0);
  }
  if (typeof module !== 'undefined')
    module.exports = {
      vaulting,
      meets,
      plant,
      release,
      swing,
      airborne,
      attempt,
      evaluate,
      stopAt,
      current,
    };
  else root.Cabinets.games.vaulting = vaulting;
})(globalThis);
