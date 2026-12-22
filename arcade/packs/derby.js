(function (root) {
  'use strict';
  // Heights are sampled every 12 metres. Sand saps speed, ice limits traction
  // and brass strips rewind the spring. A second gear engages at a chosen post.
  const races = [
    ['Boardwalk', [0, 0, 1, 1, 0, 0, 0, 0, 0], '........'],
    ['Mill hill', [0, 5, 12, 19, 26, 20, 12, 5, 0], '........'],
    ['Sand pit', [3, 1, 0, 1, 3, 3, 4, 5, 7, 7], '..sss...s'],
    ['Tin lake', [0, 6, 11, 17, 23, 21, 17, 12, 9, 8, 6], 'iiii..iii.'],
    ['Double dip', [11, 6, 0, 3, 7, 4, 0, 0, 6, 14, 21], '..s.+.s...'],
    ['The chute', [24, 16, 11, 5, 4, 4, 7, 10, 14, 18, 24, 30], '.ii.sss..+.'],
    ['Frost line', [0, 3, 6, 12, 16, 16, 12, 10, 10, 15, 21, 27, 34], 'ss....+.iii.'],
    ['Quarry', [16, 10, 5, 1, 6, 10, 8, 3, 1, 6, 11, 17, 23], 's..ii.+.ss..'],
    ['Switchyard', [0, 5, 11, 18, 25, 32, 38, 38, 30, 20, 12, 8, 5, 0], '.ss..+ii..ss.'],
    ['Long winter', [0, 4, 8, 12, 11, 9, 8, 10, 14, 17, 20, 18, 15, 13, 10], 'iii..s.+.ii...'],
    ['Sandcastle', [0, 0, 1, 5, 8, 12, 11, 9, 7, 6, 6, 7, 10, 14, 16, 17], '.sssss.+..ss..+'],
    ['Grand prix', [0, 4, 9, 12, 8, 3, 2, 6, 12, 15, 10, 5, 5, 8, 12, 16, 17], '..is..s+.ii.+ss.'],
  ].map(([name, heights, road]) => ({ name, heights, road, length: road.length * 12 }));
  const tyres = ['Slick', 'Tread', 'Studs'];
  const tune = (code) => [
    code % 5,
    Math.floor(code / 5) % 5,
    Math.floor(code / 25) % 5,
    Math.floor(code / 125) % 3,
    Math.floor(code / 375) % 3,
  ];
  const pack = ([a, b, shift, rubber, spring]) => a + 5 * b + 25 * shift + 125 * rubber + 375 * spring;
  function altitude(f, x) {
    const i = Math.max(0, Math.min(f.road.length - 1, Math.floor(x / 12)));
    return f.heights[i] + (f.heights[i + 1] - f.heights[i]) * (x / 12 - i);
  }
  function race(f, code, record = false) {
    const [first, last, post, rubber, spring] = tune(code);
    const at = 12 * Math.max(1, Math.round([0.08, 0.22, 0.45, 0.68, 0.87][post] * f.road.length));
    const mass = 1 + 0.035 * rubber + 0.075 * spring;
    const capacity = 310 + 125 * spring;
    let x = 0,
      v = 0,
      work = capacity,
      peak = 0,
      slip = 0,
      ended = '',
      time = 0,
      prev = -1;
    const frames = [];
    // Fixed 25 ms steps make comparisons repeatable even during slow playback.
    for (let step = 0; step < 1600; step++) {
      const i = Math.floor(x / 12),
        tile = f.road[i],
        gear = x < at ? first : last;
      if (i !== prev && tile === '+') work = Math.min(capacity, work + 125);
      prev = i;
      const slope = (f.heights[i + 1] - f.heights[i]) / 12;
      const grip =
        tile === 'i' ? [2.7, 4.8, 7.5][rubber] : tile === 's' ? [4, 7.6, 5][rubber] : [9, 8, 7][rubber];
      const loss = tile === 's' ? [2.9, 1.2, 2.2][rubber] : [0.32, 0.49, 0.62][rubber];
      const ceiling = 8 + 5 * gear,
        torque = 11 - 2.1 * gear;
      const request = work > 0 ? torque * Math.max(0, 1 - (v / ceiling) ** 3) : 0;
      const thrust = Math.min(request, grip, work / Math.max(0.01, v * 0.025));
      const burn = thrust + (request - thrust) * 0.32;
      const acceleration = thrust / mass - 8 * slope - loss - 0.008 * v * v;
      if (record) frames.push({ x, v, work, gear, spin: request > grip, tile });
      const next = Math.max(0, v + 0.025 * acceleration);
      if (next < 0.005 && v < 0.005) {
        ended = 'Stalled';
        break;
      }
      const dx = 0.0125 * (v + next);
      work = Math.max(0, work - (burn * dx + request * 0.008));
      if (request > grip) slip += 0.025;
      v = next;
      peak = Math.max(peak, v);
      time += 0.025;
      x += dx;
      if (x >= f.length) {
        time -= ((x - f.length) / dx) * 0.025;
        x = f.length;
        ended = 'Finish';
        break;
      }
    }
    if (record)
      frames.push({
        x,
        v,
        work,
        gear: x < at ? first : last,
        spin: false,
        tile: f.road[Math.min(Math.floor(x / 12), f.road.length - 1)],
      });
    return {
      x,
      peak,
      time: Math.round(time * 100),
      ended: ended || 'Timeout',
      slip,
      at,
      work,
      capacity,
      frames,
      code,
    };
  }
  const gold = [755, 955, 885, 1310, 915, 1005, 1440, 1085, 1555, 1540, 1525, 1630];
  const time = (t) => (t / 100).toFixed(2) + 's';
  function grade(k, r) {
    return !r || r.ended !== 'Finish' ? 0 : r.time <= gold[k] ? 3 : r.time <= gold[k] * 1.12 ? 2 : 1;
  }
  function better(a, b) {
    if (!b) return true;
    if (a.ended === 'Finish') return b.ended !== 'Finish' || a.time < b.time;
    return b.ended !== 'Finish' && a.x > b.x;
  }
  const sizes = [5, 5, 5, 3, 3];
  function pit(f, code) {
    let best = race(f, code),
      part = -1;
    for (let i = 0; i < 5; i++)
      for (let j = 0; j < sizes[i]; j++) {
        const p = tune(code);
        p[i] = j;
        const test = race(f, pack(p));
        if (better(test, best)) {
          best = test;
          part = i;
        }
      }
    return { part, best };
  }
  function frame(run, t) {
    return run.frames[Math.min(run.frames.length - 1, Math.max(0, Math.floor(t / 0.025)))];
  }
  function derby(u) {
    const { s, score, button, say, canvas, metrics, loop, hotkeys, guide } = u;
    const { c, point, rect, dot, line, text, ctx } = canvas(
      'Windup Derby. Adjust five parts below the track, then race the saved ghost.',
      740,
      616,
    );
    const ink = '#191e3c',
      paper = '#fff6d5',
      sun = '#ffcd66',
      mint = '#96efc4',
      blue = '#68dcff',
      pink = '#ff8c99';
    const paint = { '.': '#d5af87', s: sun, i: blue, '+': mint };
    const names = ['Launch', 'Cruise', 'Shift', 'Tyres', 'Spring'];
    let k,
      f,
      code,
      parts,
      run,
      ghost,
      last,
      t = 0,
      active = false,
      finished = false,
      focus = 0,
      slow = false,
      compare = false;
    function settings(p, at) {
      return [
        'G' + (p[0] + 1),
        'G' + (p[1] + 1),
        at + 'm',
        tyres[p[3]],
        ['Light', 'Mid', 'Heavy'][p[4]],
      ];
    }
    const saved = (i) => (s.best[i] < 0 ? null : race(races[i], s.best[i], true));
    const stars = () =>
      races.reduce((n, m, i) => n + grade(i, s.best[i] < 0 ? null : race(m, s.best[i])), 0);
    function car(x, y, a, col, g, spin) {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(a);
      ctx.globalAlpha = g ? 0.52 : 1;
      rect(-39, -32, 78, 20, ink);
      rect(-35, -29, 70, 14, col);
      rect(-19, -46, 36, 17, ink);
      rect(-15, -42, 27, 13, col);
      rect(-2, -41, 12, 11, '#355683');
      rect(31, -25, 8, 6, paper);
      line(-26, -31, -26, -47, ink, 5);
      dot(-26, -49, 6, col);
      dot(-26, -49, 3, ink);
      for (const d of [-23, 23]) {
        dot(d, -11, 12, ink);
        dot(d, -11, 7, paper);
        line(d, -11, d + Math.cos(spin) * 6, -11 + Math.sin(spin) * 6, ink, 3);
      }
      ctx.restore();
    }
    function draw() {
      const cur = finished ? run.frames.at(-1) : frame(run, t);
      const cam = Math.max(0, Math.min(f.length - 80, cur.x - 22)),
        scale = 8;
      const X = (x) => 50 + (x - cam) * scale,
        Y = (y) => 220 - (y - altitude(f, cur.x)) * scale;
      rect(0, 0, 740, 616, ink);
      rect(0, 0, 740, 306, '#534a85');
      dot(605 - cam * 0.65, 94, 43, '#f6ad8a');
      for (let i = -1; i < 15; i++) {
        const x = i * 76 - cam * 0.92,
          h = 80 + (Math.abs(i * 59) % 110);
        rect(x, 300 - h, 68, h, '#413d70');
        for (let j = 0; j < 4; j++) rect(x + 8 + j * 14, 312 - h, 6, 11, j % 2 ? sun : '#7772a3');
      }
      const road = (x) => Y(altitude(f, Math.min(f.length, Math.max(x, 0))));
      for (let i = -1; i <= f.road.length; i++) {
        const a = X(i * 12),
          y = road(i * 12),
          b = a + 96,
          z = road((i + 1) * 12);
        if (b < 0 || a > 740) continue;
        ctx.fillStyle = '#363049';
        ctx.beginPath();
        ctx.moveTo(a, y);
        ctx.lineTo(b, z);
        ctx.lineTo(b, 310);
        ctx.lineTo(a, 310);
        ctx.fill();
        line(a, y, b, z, paint[f.road[i]] || ink, 9);
        if (f.road[i] === '+')
          for (let dx = 12; dx < 96; dx += 24) text('+', a + dx, y + ((z - y) * dx) / 96 - 17, 23, mint);
        if (i * 12 === run.at || i === f.road.length) {
          line(a, y, a, y - 78, ink, 4);
          const flag = i === f.road.length || f.length - run.at <= 12 ? a - 72 : a - 3;
          rect(flag, y - 78, 75, 25, i === f.road.length ? mint : sun);
          text(i === f.road.length ? 'FINISH' : 'SHIFT', flag + 37, y - 65, 18, ink);
        }
      }
      function vehicle(v, col, ghost) {
        const x = X(v.x);
        if (x < -50 || x > 790) return;
        const left = road(v.x - 2.9),
          right = road(v.x + 2.9);
        car(x, (left + right) / 2, Math.atan2(right - left, 46.4), col, ghost, v.x * 0.72);
      }
      if (compare && ghost) vehicle(frame(ghost, t), blue, true);
      vehicle(cur, sun, false);
      rect(0, 0, 740, 50, ink);
      text(f.name.toUpperCase(), 18, 25, 24, paper, 'left');
      text('GOLD ' + time(gold[k]), 391, 26, 21, sun);
      text('BEST ' + (ghost ? time(ghost.time) : '—'), 722, 26, 21, mint, 'right');
      rect(0, 266, 740, 112, ink);
      text(
        finished ? run.ended.toUpperCase() : active ? 'RACING' : t ? 'PAUSED' : 'PITS',
        16,
        288,
        21,
        paper,
        'left',
      );
      text((cur.v * 3.6).toFixed(0) + ' km/h', 235, 288, 21, cur.spin ? pink : paper);
      text('G' + (cur.gear + 1) + (cur.spin ? ' SLIP' : ''), 385, 288, 20, cur.spin ? pink : paper);
      text(time(finished ? run.time : Math.floor(t * 100)), 719, 288, 22, sun, 'right');
      rect(455, 278, 132, 18, '#453753');
      rect(455, 278, (132 * cur.work) / run.capacity, 18, mint);
      const h = 96 / Math.max(...f.heights, 14);
      const at = (x) => 22 + (696 * x) / f.length;
      const elevation = (x) => 415 - altitude(f, x) * h;
      for (let i = 0; i < f.road.length; i++) {
        let a = i * 12,
          b = a + 12;
        line(at(a), elevation(a), at(b), elevation(b), paint[f.road[i]], 9);
      }
      const sx = at(run.at);
      line(sx, 310, sx, 425, '#ffffff99', 2);
      text('▼', sx, 310, 18, paper);
      if (compare && ghost) {
        const g = frame(ghost, t);
        dot(at(g.x), elevation(g.x), 12, blue);
      }
      dot(at(cur.x), elevation(cur.x), 10, ink);
      dot(at(cur.x), elevation(cur.x), 8, sun);
      for (let [i, str] of ['Wood', 'Sand', 'Ice', 'Wind +'].entries()) {
        const x = 36 + i * 144;
        rect(x, 438, 20, 12, Object.values(paint)[i]);
        text(str, x + 28, 445, 18, paper, 'left');
      }
      text(f.length + 'm', 710, 445, 19, paper, 'right');
      const labels = settings(parts, run.at);
      for (let i = 0; i < 5; i++) {
        const x = 12 + i * 144;
        rect(x, 472, 134, 81, i === focus ? sun : '#494a7a');
        text(names[i], x + 67, 495, 20, i === focus ? ink : paper);
        text('‹ ' + labels[i] + ' ›', x + 67, 530, 20, i === focus ? ink : mint);
      }
      rect(12, 565, 404, 46, '#37345a');
      text(
        compare && ghost
          ? 'BLUE   ' + settings(tune(ghost.code), ghost.at).join(' ')
          : last
            ? 'Last   ' +
              (last.ended === 'Finish' ? time(last.time) : Math.floor(last.x) + 'm') +
              '   Peak ' +
              Math.round(last.peak * 3.6) +
              ' km/h'
            : 'Tap either side of a part',
        214,
        588,
        18,
        compare && ghost ? blue : paper,
      );
      rect(427, 565, 295, 46, mint);
      text(active ? 'PAUSE' : finished ? 'RACE AGAIN' : t ? 'RESUME' : 'WIND & GO', 575, 589, 23, ink);
    }
    function refresh(msg = '', act = 0) {
      start.textContent = active ? 'Pause' : finished ? 'Race again' : t ? 'Resume' : 'Race';
      rewind.disabled = !active && !t && !finished;
      skip.disabled = !active;
      show.disabled = !ghost;
      show.textContent = compare ? 'Hide ghost' : 'Show ghost';
      restore.disabled = active || !ghost;
      rate.textContent = slow ? 'Normal speed' : 'Slow motion';
      const points = stars();
      metrics(
        ['Track', k + 1 + '/12'],
        ['Length', f.length + 'm'],
        ['Medal', grade(k, ghost) + '/3'],
        ['Stars', points + '/36'],
      );
      say(
        msg ||
          (active
            ? 'Watch for wheel slip and the spring gauge.'
            : finished
              ? result()
              : 'Adjust a part or race this build. The white marker shows where gears change.'),
      );
      score(points, act);
      draw();
    }
    function result() {
      if (run.ended === 'Finish')
        return (
          'Finished in ' +
          time(run.time) +
          ' for ' +
          grade(k, run) +
          '/3 stars. ' +
          (run.slip > 0.35
            ? 'Lost traction for ' + run.slip.toFixed(1) + 's.'
            : 'Peak speed ' + Math.round(run.peak * 3.6) + ' km/h.')
        );
      return (
        run.ended +
        ' at ' +
        Math.floor(run.x) +
        'm. ' +
        (run.work < 2
          ? 'The spring ran out. Try more capacity.'
          : run.slip
            ? 'Wheel slip. Try a different tyre.'
            : 'Try a lower gear for this hill.')
      );
    }
    function build(msg = '') {
      code = s.parts[k];
      parts = tune(code);
      run = race(f, code, true);
      t = 0;
      active = finished = false;
      refresh(msg);
    }
    function load() {
      k = s.page;
      f = races[k];
      ghost = saved(k);
      if (ghost && ghost.ended !== 'Finish') ghost = null;
      compare = !!ghost;
      last = null;
      focus = 0;
      build();
    }
    function change(d, i = focus) {
      if (active) {
        say('Pause the car before tuning.');
        return;
      }
      focus = i;
      if (d === 0) {
        draw();
        return;
      }
      parts[i] = (parts[i] + d + sizes[i]) % sizes[i];
      s.parts[k] = pack(parts);
      build();
    }
    function reset() {
      build();
    }
    function toggle() {
      if (finished) {
        ghost = saved(k);
        compare = !!ghost;
        reset();
      }
      active = !active;
      refresh(
        active
          ? 'Rolling. The green gauge shows spring energy.'
          : 'Paused. Editing parts returns to the pits.',
      );
    }
    function finish() {
      t = (run.frames.length - 1) * 0.025;
      active = false;
      finished = true;
      last = run;
      const old = saved(k);
      if (run.ended === 'Finish' && better(run, old)) {
        s.best[k] = code;
        ghost = saved(k);
      }
      refresh(result(), 1);
    }
    function pitStop() {
      if (active) {
        say('Pause for a pit tip.');
        return;
      }
      const { part, best } = pit(f, code);
      if (part < 0) {
        say('No single part change tested better. Try adjusting two together.');
        return;
      }
      focus = part;
      const change = settings(tune(best.code), best.at)[part];
      refresh(
        'Test ' +
          names[part] +
          ' at ' +
          change +
          '. Simulation reaches ' +
          (best.ended === 'Finish' ? time(best.time) : Math.floor(best.x) + 'm') +
          '.',
      );
    }
    function visit(d) {
      s.page = (s.page + d + 12) % 12;
      load();
    }
    const start = button('Race', toggle),
      skip = button('Fast finish', finish),
      rewind = button('Back to pits', reset);
    button('−', () => change(-1));
    button('+', () => change(1));
    button('Pit tip', pitStop);
    const show = button('Show ghost', () => {
        compare = !compare;
        refresh();
      }),
      restore = button('Best build', () => {
        s.parts[k] = s.best[k];
        ghost = saved(k);
        compare = true;
        build();
      }),
      rate = button('Slow motion', () => {
        slow = !slow;
        refresh();
      });
    button('Previous', () => visit(-1));
    button('Next track', () => visit(1));
    c.onpointerdown = (e) => {
      const [x, y] = point(e);
      if (y >= 565 && x > 425) toggle();
      else if (y >= 472 && y < 553 && x >= 12 && x < 732)
        change((x - 12) % 144 < 67 ? -1 : 1, Math.floor((x - 12) / 144));
      else if (y > 307 && y < 429 && !active) {
        let near = Infinity,
          best = 0;
        for (let i = 0; i < 5; i++) {
          const setup = parts.slice();
          setup[2] = i;
          const dist = Math.abs(22 + (696 * race(f, pack(setup)).at) / f.length - x);
          if (dist < near) {
            near = dist;
            best = i;
          }
        }
        focus = 2;
        parts[2] = best;
        s.parts[k] = pack(parts);
        build();
      }
    };
    const bindings = {
      ArrowLeft: () => change(-1),
      ArrowRight: () => change(1),
      ArrowDown: () => change(0, (focus + 1) % 5),
      ArrowUp: () => change(0, (focus + 4) % 5),
      ' ': toggle,
      f: toggle,
      h: pitStop,
      b: () => restore.click(),
      g: () => show.click(),
      r: reset,
      p: () => visit(-1),
      n: () => visit(1),
    };
    for (let i = 0; i < 5; i++) bindings[i + 1] = () => change(1, i);
    hotkeys(bindings);
    guide(
      'Choose two gears and a shift point. Lower gears climb better. Higher gears go faster. Tap the profile to move the shift marker. Slicks roll fast on wood, tread grips sand and studs bite ice. Heavy springs last longer but add weight. Green strips rewind the spring. Use 1–5 to cycle parts or select with up/down and tune with left/right. F races or pauses. H compares every single change. B loads your best build. Gold earns three stars, within 12% earns two. Each track saves your parts and best finish.',
    );
    load();
    loop((dt) => {
      if (!active) return;
      t += dt * (slow ? 0.55 : 2);
      if (t >= (run.frames.length - 1) * 0.025) {
        finish();
        return;
      }
      draw();
    });
  }
  if (typeof module !== 'undefined')
    module.exports = { derby, races, tune, pack, altitude, grade, gold, pit, race, frame, better };
  else root.Cabinets.games.derby = derby;
})(globalThis);
