(function (root) {
  'use strict';
  // Tick-based play keeps recorded runs independent of screen refresh rate.
  // A pass follows a semicircular ramp. Each spin continues until braked.
  const signatures = ['1', '12', '21', '11', '22', '121', '212', '123', '231', '321'];
  function combo(t) {
    return t.history
      .map((v) => (v.success ? v.turns : '-'))
      .join('')
      .includes(signatures[t.k]);
  }
  const parks = [
    ['First Light', 100, 1, 0],
    ['City Jam', 250, 1, 0],
    ['Boardwalk', 320, 1, 1],
    ['Cloud Nine', 410, 1, 2],
    ['Rooftop', 500, 2, 0],
    ['Big Air', 570, 2, 1],
    ['The Bowl', 720, 2, 2],
    ['Side Street', 830, 2, 3],
    ['Silver Cup', 940, 3, 2],
    ['Moon Jam', 1020, 3, 4],
  ];
  function start(k) {
    return {
      k,
      age: 0,
      run: 0,
      power: 0,
      phase: 0,
      dir: 1,
      air: 0,
      angle: 0,
      spin: 0,
      switches: 0,
      grab: false,
      pumped: false,
      points: 0,
      combo: 0,
      rotations: 0,
      grabs: 0,
      history: [],
      last: '',
      done: false,
    };
  }
  function travel(t) {
    return 100 - 5 * t.power;
  }
  function airtime(t) {
    return 79 + 14 * t.power - (t.k % 3) * 3;
  }
  function pumpWindow(t) {
    return 15 - Math.floor(t.k / 2);
  }
  function action(t, m) {
    if (t.done) return false;
    if (!t.air) {
      if (t.pumped || m !== 0 || Math.abs(t.phase - travel(t) / 2) > pumpWindow(t)) return false;
      t.pumped = true;
      return true;
    }
    if (m === 1) {
      if (t.switches >= 8) return false;
      t.switches++;
      t.spin = t.spin ? 0 : 1;
      return true;
    }
    if (m === 2 && !t.grab && airtime(t) - t.air >= 12) {
      t.grab = true;
      return true;
    }
    return false;
  }
  function landing(t) {
    const turns = Math.round(t.angle / 360),
      error = Math.abs(t.angle - 360 * turns);
    const clean = error <= 36 && t.spin === 0;
    const success = error <= 56 && (!t.grab || turns > 0);
    const points =
      success && turns
        ? turns * 45 + (t.grab ? 40 : 0) + (clean ? 20 : 0) + 5 * t.power + Math.min(3, t.combo) * 10
        : 0;
    return { turns, success, clean, points, error };
  }
  function step(t) {
    if (t.done) return;
    t.age++;
    if (!t.air) {
      t.phase++;
      if (t.phase >= travel(t)) {
        t.power = Math.min(4, Math.max(0, t.power + (t.pumped ? 1 : -1)));
        t.air = 1;
        t.phase = 0;
        t.last = t.pumped ? 'Pumped' : 'Low air';
      }
      return;
    }
    if (t.spin) t.angle += t.grab ? 7.5 : 10;
    t.air++;
    if (t.air <= airtime(t)) return;
    const v = landing(t);
    t.points += v.points;
    t.combo = v.success && v.turns ? t.combo + 1 : 0;
    t.last =
      v.success && !v.turns
        ? 'No spin'
        : v.success
          ? (v.clean ? 'Clean ' : '') + 360 * v.turns + (t.grab ? ' grab' : '') + ' +' + v.points
          : 'Bail • ' + Math.round(v.error) + '° off';
    if (v.success) {
      t.rotations = Math.max(v.turns, t.rotations);
      t.grabs += Number(t.grab);
    } else t.power = 0;
    t.history.push({ ...v, grab: t.grab });
    t.dir *= -1;
    t.run++;
    t.done = t.run === 6;
    t.air = t.spin = t.angle = t.switches = 0;
    t.pumped = t.grab = false;
  }
  function won(t) {
    const [, target, turns, grabs] = parks[t.k];
    return t.done && combo(t) && t.points >= target && t.rotations >= turns && t.grabs >= grabs;
  }
  function replay(k, log, age, clean) {
    const t = start(k);
    let i = 0;
    while (!t.done) {
      while (i < log.length && Math.floor(log[i] / 3) <= t.age) {
        const m = log[i++];
        if (Math.floor(m / 3) === t.age && action(t, m % 3)) clean?.push(m);
      }
      if (t.age >= age) break;
      step(t);
    }
    return t;
  }
  function halfpipe(u) {
    const { s, metrics, button, say, score, hotkeys, canvas, loop, guide } = u;
    const { rect, text, dot, line, point, c, ctx } = canvas(
      'Halfpipe. A pumps, D starts and stops spins, G grabs the board.',
      780,
      540,
    );
    const ink = '#191b38',
      white = '#fff6dd',
      blue = '#6fe9ff',
      gold = '#ffdb6c',
      pink = '#ff7ea6',
      mint = '#8effbf';
    const slot = () => s.page + (s.slow ? 10 : 0),
      log = () => s.logs[slot()],
      park = () => parks[s.page];
    let paused = true,
      watch = false,
      at = 0,
      t,
      carry = 0;
    const pumpReady = () => !t.air && Math.abs(t.phase - travel(t) / 2) <= pumpWindow(t);
    function draw() {
      const bg = ctx.createLinearGradient(0, 0, 0, 420);
      bg.addColorStop(0, ['#36478c', '#473560', '#146481'][t.k % 3]);
      bg.addColorStop(1, '#ef8c85');
      rect(0, 0, 780, 540, bg);
      dot(386, 186, 86, '#ffd884');
      for (let j = 0; j < 26; j++) {
        const h = 70 + ((j * 31 + t.k * 47) % 124);
        rect(j * 31, 392 - h, 29, h, '#383764');
        for (let k = 0; k < 12; k++)
          rect(
            j * 31 + 4 + (k % 3) * 8,
            400 - h + Math.floor(k / 3) * 16,
            4,
            7,
            k % 3 ? gold : '#1f2340',
          );
      }
      const path = (a) => [390 + 258 * Math.sin(a), 258 + 157 * Math.cos(a)];
      for (let j = -90; j <= 90; j++) {
        const [x, y] = path((j * Math.PI) / 180);
        rect(x, y, 6, 450 - y, ink);
      }
      rect(0, 258, 133, 194, ink);
      rect(648, 258, 132, 194, ink);
      for (let j = -90; j < 90; j++) {
        const a = (j * Math.PI) / 180,
          b = ((j + 1) * Math.PI) / 180;
        const stripe = Math.abs(((j + 0.5) / 180) * travel(t)) <= pumpWindow(t);
        line(...path(a), ...path(b), stripe ? (t.pumped ? mint : gold) : blue, 11);
      }
      line(0, 258, 132, 258, white, 9);
      line(648, 258, 780, 258, white, 9);
      const p = t.air ? (t.air - 1) / airtime(t) : 0;
      const theta = t.dir * Math.PI * (t.air ? 0.5 : t.phase / travel(t) - 0.5);
      const [sx, sy] = path(theta);
      const ramp = -Math.atan2(157 * Math.sin(theta), 258 * Math.cos(theta));
      const angle = t.air
        ? t.dir * ((t.angle * Math.PI) / 180 - Math.PI * 0.5 * Math.cos(Math.PI * p) ** 2)
        : ramp;
      const h = t.air ? 4 * p * (1 - p) * (60 + t.power * 13) : 0;
      ctx.save();
      ctx.translate(sx, sy - h);
      ctx.rotate(angle);
      ctx.translate(0, -32);
      const face = t.dir;
      line(-31, 20, 31, 20, ink, 12);
      line(-32, 18, 32, 18, pink, 7);
      for (const j of [-1, 1]) {
        dot(20 * j, 26, 6, ink);
        dot(20 * j, 26, 3, gold);
        line(0, -3, 10 * j, 7, ink, 9);
        line(j * 10, 7, j * 16, 14, ink, 8);
        line(j * 16 - 4, 14, j * 16 + 7, 14, white, 5);
      }
      line(0, -4, face * 5, -25, ink, 23);
      line(0, -4, face * 5, -25, blue, 17);
      line(2, -20, -face * 22, -27, white, 6);
      line(3, -20, face * 20, t.grab ? 16 : -9, white, 7);
      dot(face * 6, -34, 13, ink);
      dot(face * 6, -34, 10, '#ffcb92');
      rect(3 * face - 12, -46, 25, 11, pink);
      rect(face * 11 - 6, -38, 13, 5, ink);
      ctx.restore();
      rect(0, 0, 780, 63, ink);
      text(park()[0], 14, 30, 24, white, 'left');
      text('Line ' + signatures[t.k].split('').join('·'), 331, 30, 24, combo(t) ? mint : gold);
      text(
        'Grabs ' + t.grabs + (park()[3] ? '/' + park()[3] : ''),
        550,
        30,
        23,
        t.grabs >= park()[3] ? mint : white,
      );
      text(watch ? 'Replay' : s.slow ? 'Slow' : 'Live', 710, 30, 23, blue);
      const v = landing(t);
      rect(244, 111, 292, 124, ink);
      const banner = t.done
        ? won(t)
          ? 'Park cleared'
          : 'Run over'
        : paused
          ? t.age
            ? 'Paused'
            : 'Drop in'
          : t.air
            ? t.spin
              ? v.success && v.turns
                ? 'Stop now!'
                : 'Spinning'
              : 'Airborne'
            : t.pumped
              ? 'Pumped'
              : pumpReady()
                ? 'Pump now!'
                : 'Rolling';
      text(banner, 390, 138, 29, white);
      const clue = t.air
        ? Math.round(t.angle) + '°' + (t.grab ? ' grab' : '')
        : t.last || 'Aim for gold';
      text(clue, 390, 179, 23, t.air && v.success && v.turns ? mint : gold);
      if (t.air) {
        rect(265, 204, 250, 13, '#575279');
        rect(265, 204, 250 * (1 - p), 13, blue);
      } else for (let i = 0; i < 4; i++) rect(267 + i * 64, 205, 54, 12, i < t.power ? mint : '#55517b');
      if (t.air) {
        const frac = (t.angle / 360 + 0.5) % 1;
        rect(285, 244, 210, 24, ink);
        rect(358, 247, 64, 18, '#238773');
        rect(386, 246, 8, 20, mint);
        rect(287 + 198 * frac, 241, 8, 30, gold);
      }
      for (let j = 0; j < 6; j++) {
        const h = t.history[j];
        rect(254 + j * 46, 287, 41, 40, j === t.run ? gold : ink);
        text(
          h ? (h.success ? h.turns : '×') : j === t.run ? '•' : '–',
          274 + j * 46,
          307,
          26,
          j === t.run ? ink : h?.success ? mint : pink,
        );
      }
      rect(0, 447, 780, 93, ink);
      const labels = ['A  PUMP', t.spin ? 'D  STOP' : 'D  SPIN', t.grab ? 'GRABBED' : 'G  GRAB'];
      const active = [
        pumpReady() && !t.pumped,
        t.air && t.switches < 8,
        t.air && !t.grab && airtime(t) - t.air >= 12,
      ];
      for (let i = 0; i < 3; i++) {
        const col = [gold, mint, pink][i],
          lit = active[i] && !paused;
        rect(i * 260 + 7, 455, 246, 76, lit ? col : '#343353');
        text(labels[i], i * 260 + 130, 493, 26, lit ? ink : col);
      }
    }
    function refresh(msg, n = 0) {
      if (!watch) {
        s.age[slot()] = t.age;
        if (t.done) {
          const id = slot(),
            clear = won(t);
          // Keep the best qualifying replay even if a higher score missed the sequence.
          if (
            t.points > 0 &&
            (!s.record[id].length ||
              (clear && !s.won[id]) ||
              (!!s.won[id] === clear && t.points > s.best[id]))
          ) {
            s.record[id] = log().slice();
            s.best[id] = t.points;
          }
          if (clear) s.won[id] = 1;
        }
      }
      metrics(
        ['Park', t.k + 1 + '/10'],
        ['Jump', Math.min(6, t.run + 1) + '/6'],
        ['Score / goal', t.points + '/' + park()[1]],
        ['Record', s.best[slot()] || '—'],
      );
      go.textContent = watch
        ? 'Exit replay'
        : t.done
          ? 'Ride again'
          : paused
            ? t.age
              ? 'Resume'
              : 'Drop in'
            : 'Pause';
      mode.textContent = s.slow ? 'Live speed' : 'Half speed';
      review.disabled = watch || !s.record[slot()].length;
      undo.disabled = watch || !t.age;
      say(
        msg ||
          (watch
            ? 'Watching the recorded run. X exits.'
            : t.done
              ? won(t)
                ? 'Park cleared! Try the next line.'
                : 'Run over. Meet the points, grabs and spin line in the same run.'
              : paused
                ? (t.age ? 'Press X to resume. ' : 'Press X or Drop in. ') +
                  (t.k === 0
                    ? 'Land one full spin and reach 100 points.'
                    : 'On consecutive jumps, land ' +
                      signatures[t.k]
                        .split('')
                        .map((v) => ['', 'a single', 'a double', 'a triple'][v])
                        .join(' then ') +
                      '.')
                : t.air
                  ? 'D starts and stops rotation. Stop in green. G grabs the board and slows your spin.'
                  : 'Pump in the gold strip. Build speed for higher jumps.'),
      );
      draw();
      if (!watch)
        score(
          s.won.slice(0, 10).reduce((a, b) => a + b),
          n,
        );
    }
    function load() {
      const clean = [];
      t = replay(s.page, log(), s.age[slot()], clean);
      s.logs[slot()] = clean;
      watch = false;
      paused = true;
      carry = 0;
      refresh();
    }
    function reset() {
      s.age[slot()] = 0;
      s.logs[slot()] = [];
      load();
    }
    function begin() {
      if (watch) return load();
      if (t.done) reset();
      paused = !paused;
      carry = 0;
      refresh();
    }
    function act(m) {
      if (watch || paused || t.done) return;
      if (action(t, m)) {
        log().push(t.age * 3 + m);
        refresh('', 1);
      } else if (!t.air && m === 0 && !t.pumped) {
        refresh(
          t.phase < travel(t) / 2
            ? 'Too soon. Pump in the gold section.'
            : 'Late pump. Try again on the next pass.',
        );
      }
    }
    function back() {
      if (watch || !t.age) return;
      const a = start(s.page);
      let i = 0,
        last = 0;
      while (a.age < t.age && !a.done) {
        if (!a.air && !a.phase) last = a.age;
        while (i < log().length && Math.floor(log()[i] / 3) === a.age) action(a, log()[i++] % 3);
        step(a);
      }
      s.age[slot()] = last;
      s.logs[slot()] = log().filter((m) => Math.floor(m / 3) < last);
      load();
    }
    function replayBest() {
      if (watch || !s.record[slot()].length) return;
      watch = true;
      paused = false;
      carry = at = 0;
      t = start(s.page);
      refresh();
    }
    const page = (j) => () => {
        s.page = (s.page + j + 10) % 10;
        load();
      },
      speed = () => {
        s.slow = !s.slow;
        load();
      };
    const go = button('', begin);
    button('Pump', () => act(0));
    button('Spin / stop', () => act(1));
    button('Grab', () => act(2));
    const undo = button('Rewind', back),
      mode = button('', speed),
      review = button('Record replay', replayBest);
    button('New run', reset);
    button('Previous', page(-1));
    button('Next park', page(1));
    hotkeys({
      x: begin,
      a: () => act(0),
      d: () => act(1),
      g: () => act(2),
      z: back,
      m: speed,
      b: replayBest,
      n: page(1),
      p: page(-1),
    });
    c.onpointerdown = (e) => {
      const [x, y] = point(e);
      if (watch || paused || t.done) return begin();
      if (y >= 410) act(Math.min(2, Math.floor(x / 260)));
    };
    document.addEventListener('visibilitychange', () => {
      if (document.hidden && !paused && !watch && !t.done) begin();
    });
    loop((dt) => {
      if (paused || t.done) return;
      carry += dt * (s.slow ? 22.5 : 45);
      let update = false;
      while (carry >= 1 && !t.done) {
        carry--;
        if (watch) {
          const a = s.record[slot()];
          while (at < a.length && Math.floor(a[at] / 3) <= t.age) action(t, a[at++] % 3);
        }
        const phase = !!t.air;
        step(t);
        update ||= phase !== !!t.air || !(t.age % 23);
      }
      if (t.done || update) refresh();
      else draw();
    });
    guide(
      'Six jumps. Meet the score, grab count and spin line together. A 2·1 line means a double followed by a single. X starts or pauses. A pumps at center. In the air D starts a spin and D again stops it. Stop in green after a full turn. G grabs early for 40 bonus points and slows rotation. Each turn earns 45 plus clean landing, speed and streak bonuses. Z rewinds, M opens separate half-speed practice, B replays, N/P change parks.',
    );
    load();
  }
  if (typeof module !== 'undefined')
    module.exports = {
      halfpipe,
      start,
      travel,
      airtime,
      pumpWindow,
      action,
      step,
      landing,
      replay,
      won,
      combo,
      parks,
      signatures,
    };
  else root.Cabinets.games.halfpipe = halfpipe;
})(globalThis);
