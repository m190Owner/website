(function (root) {
  'use strict';
  // Throw height is the time to the next catch, in beats. Odd throws cross the stage.
  const sets = [
    ['First act', '3', 3, 44, '123'],
    ['Fountain', '42', 3, 43, '24'],
    ['Scissors', '441', 3, 42, '124'],
    ['Carousel', '531', 3, 41, '135'],
    ['Twins', '51', 3, 39, '15'],
    ['Blue room', '4', 4, 38, '34'],
    ['High wire', '534', 4, 37, '345'],
    ['Flash', '5551', 4, 36, '15'],
    ['Fire rings', '633', 4, 34, '36'],
    ['Corkscrew', '642', 4, 33, '246'],
    ['Spotlight', '645', 5, 32, '456'],
    ['Curtain call', '753', 5, 30, '357'],
  ];
  function routine(k) {
    const [name, pattern, n, pace, choices] = sets[k];
    const length = Math.ceil((k + 13) / pattern.length) * pattern.length;
    const sequence = pattern.repeat(length / pattern.length);
    // Give each prop an earlier throw so it enters on the correct beat.
    const arcs = [];
    for (let beat = -8; beat < 0; beat++) {
      const height = +pattern[(beat + pattern.length * 8) % pattern.length];
      if (beat + height >= 0) arcs.push({ beat, height, id: arcs.length });
    }
    return { name, pace, sequence, choices, arcs, n, length };
  }
  function location(p, t) {
    const age = (t - p.beat) / p.height;
    const side = p.beat % 2 === 0 ? -1 : 1;
    const x = 320 + side * 182 * (p.height % 2 ? 1 - 2 * age : 1 + 0.33 * 4 * age * (1 - age));
    return [x, 340 - 4 * age * (1 - age) * (38 + p.height * 37 + (p.height % 2 ? side * 18 : 0))];
  }
  function start(k) {
    const r = routine(k);
    return { ...r, step: 0, points: 0, combo: 0, misses: 0, peak: 0, feedback: '' };
  }
  function done(a) {
    return a.step >= a.length || a.misses >= 3;
  }
  function play(a, code) {
    if (done(a)) return a;
    const height = Math.floor(code / 100),
      error = Math.abs((code % 100) - 50);
    const h = +a.sequence[a.step];
    const incoming = a.arcs.findIndex((p) => p.beat + p.height === a.step);
    const caught = height === h && error <= Math.floor(a.pace * 0.37),
      perfect = caught && error <= Math.floor(a.pace * 0.13);
    const points = a.points + (perfect ? 3 : caught ? 2 : 0),
      combo = caught ? a.combo + 1 : 0,
      misses = a.misses + Number(!caught);
    const arcs = [...a.arcs];
    arcs[incoming] = { beat: a.step, height: h, id: arcs[incoming].id };
    return {
      ...a,
      step: a.step + 1,
      points,
      combo,
      misses,
      arcs,
      peak: Math.max(combo, a.peak),
      feedback: perfect
        ? 'Perfect'
        : caught
          ? 'Caught'
          : height === 0
            ? 'Dropped'
            : height !== h
              ? 'Wrong height'
              : 'Too early',
    };
  }
  function replay(k, logs) {
    let a = start(k);
    for (const code of logs) a = play(a, code);
    return a;
  }
  function circus({ s, button, hotkeys, metrics, guide, canvas, say, score, loop }) {
    const { c, point, rect, dot, line, text, bg } = canvas(
      'Juggling stage. Throw the indicated height as the ball meets the glowing hand.',
      640,
      522,
    );
    const gold = '#ffda78',
      pink = '#ff72a2',
      blue = '#70eaff',
      mint = '#93f59b',
      white = '#fff5d9',
      ink = '#21152e',
      grey = '#9284aa',
      palette = [gold, blue, pink, mint, '#c9a1ff'];
    let k,
      id,
      log,
      a,
      busy = false,
      t = 0,
      flash = 0;
    function paint() {
      bg('#241730');
      for (const x of [0, 590])
        for (let i = 0; i < 5; i++)
          rect(x + i * 10, 0, 10, 383, ['#712653', '#9a3056', '#641b43', '#832546', '#521c39'][i]);
      for (let i = 0; i < 13; i++) dot(i * 52, 0, 33, '#842247');
      for (let j = 0; j < 2; j++) {
        const x = 138 + 364 * j,
          active = a.step % 2 === j;
        dot(x, 340, 41, active && !done(a) ? gold : '#48344f');
        dot(x, 340, 35, '#34233e');
        rect(x - 35, 361, 70, 14, active ? white : grey);
        line(x + (j ? -60 : 60), 391, x, 369, j ? pink : blue, 18);
      }
      rect(0, 383, 640, 139, ink);
      text(a.name, 320, 45, 26, white);
      text('×' + a.combo, 320, 91, 28, mint);
      for (let i = 0; i < 3; i++) dot(290 + i * 30, 123, 9, i < a.misses ? '#62445a' : pink);
      if (done(a)) {
        text(
          a.misses < 3 ? (a.points === a.length * 3 ? 'PERFECT ACT' : 'CURTAIN CALL') : 'THREE DROPS',
          320,
          208,
          34,
          a.misses === 3 ? pink : gold,
        );
        text('Score ' + a.points + ' / ' + 3 * a.length, 320, 258, 26, white);
        text('Longest run ' + a.peak, 320, 304, 23, mint);
      } else {
        for (const p of [...a.arcs].sort((u, v) => v.beat + v.height - u.beat - u.height)) {
          const at = Math.max(p.beat, Math.min(p.beat + p.height, t));
          for (let j = 1; j <= 5; j++)
            if (at - j * 0.07 > p.beat) dot(...location(p, at - j * 0.07), 7 - j, palette[p.id] + '80');
          const [x, y] = location(p, at),
            due = p.beat + p.height === a.step;
          dot(x, y, 20, ink);
          dot(x, y, 17, palette[p.id]);
          dot(x - 6, y - 6, 5, white);
          if (due) text(a.sequence[a.step], x + 2, y + 2, 24, ink);
        }
        if (flash > 0) text(a.feedback, 320, 181, 26, a.combo ? mint : pink);
        text(!busy ? 'READY' : a.step % 2 ? 'RIGHT' : 'LEFT', 320, 246, 24, a.step % 2 ? pink : blue);
        rect(228, 270, 184, 19, '#4f395e');
        rect(286, 270, 68, 19, mint);
        rect(308, 270, 24, 19, gold);
        const px = 320 + Math.max(-91, Math.min(91, 92 * (t - a.step)));
        rect(px - 3, 264, 6, 31, white);
        for (let j = 0; j < 5; j++) {
          const v = a.sequence[a.step + j];
          if (!v) break;
          text(v, 320 + j * 31, 332, j ? 24 : 40, j ? grey : gold);
        }
        text('THROW', 261, 331, 21, white);
      }
      const w = 600 / a.choices.length;
      for (let j = 0; j < a.choices.length; j++) {
        const x = 20 + w * j,
          active = a.sequence[a.step] === a.choices[j] && !done(a);
        rect(x + 3, 399, w - 6, 106, active ? gold : '#58436c');
        rect(x + 7, 403, w - 14, 98, active ? '#70344f' : ink);
        text(a.choices[j], x + w / 2, 436, 41, active ? gold : white);
        text(+a.choices[j] % 2 ? 'Cross' : 'Same', x + w / 2, 480, 22, active ? white : grey);
      }
    }
    function update(action = 0) {
      const win = done(a) && a.misses < 3;
      if (win) s.best[id] = Math.max(s.best[id], a.points);
      const wins = sets.filter((_, i) => s.best[i] || s.best[i + 12]).length;
      metrics(
        [k + 1 + '/12', a.name],
        ['Beat', Math.min(a.step + 1, a.length) + '/' + a.length],
        ['Score', a.points],
        ['Best', s.best[id]],
      );
      run.textContent = done(a) ? 'Encore' : busy ? 'Pause' : a.step ? 'Resume' : 'Start';
      slow.textContent = s.slow ? 'Normal tempo' : 'Slow tempo';
      reset.disabled = !a.step && !busy;
      say(
        done(a)
          ? win
            ? 'Act cleared! ' + wins + '/12 complete. Aim for three points per beat.'
            : 'Three drops. Try the slower tempo or replay this act.'
          : !busy
            ? 'Start, then tap the lit number when the marker crosses the gold center.'
            : a.feedback
              ? a.feedback + ' · ' + a.combo + ' in a row. ' + (3 - a.misses) + ' chances left.'
              : 'Match the glowing number on the beat. The next throws appear to its right.',
      );
      paint();
      score(wins, action);
    }
    function load() {
      busy = false;
      k = s.page;
      id = k + (s.slow ? 12 : 0);
      log = s.logs[id];
      a = replay(k, log);
      t = a.step - 0.65;
      flash = 0;
      update();
    }
    function advance(code) {
      if (!busy || done(a)) return;
      log.push(code);
      a = play(a, code);
      flash = 0.35;
      if (done(a)) busy = false;
      update(1);
    }
    function toss(h) {
      if (!busy || done(a) || !a.choices.includes(String(h))) return;
      const offset = Math.round((t - a.step) * a.pace);
      if (offset < -Math.floor(a.pace * 0.49)) return;
      advance(h * 100 + 50 + offset);
    }
    function startPause() {
      if (done(a)) {
        s.logs[id] = [];
        load();
      }
      if (!busy) t = a.step - 1.3;
      busy = !busy;
      update();
    }
    function tempo() {
      s.slow = !s.slow;
      load();
    }
    function page(d) {
      s.page = (k + 12 + d) % 12;
      load();
    }
    const run = button('Start', startPause),
      slow = button('Slow tempo', tempo),
      reset = button('Retry', () => {
        s.logs[id] = [];
        load();
      });
    button('‹ Act', () => page(-1));
    button('Act ›', () => page(1));
    const map = {
      ' ': startPause,
      x: startPause,
      m: tempo,
      ArrowLeft: () => page(-1),
      ArrowRight: () => page(1),
    };
    for (let n = 1; n <= 7; n++) map[n] = () => toss(n);
    hotkeys(map);
    c.onpointerdown = (e) => {
      const [x, y] = point(e);
      if (y < 385 || x < 20 || x >= 620) return;
      toss(+a.choices[Math.floor(((x - 20) * a.choices.length) / 600)]);
    };
    guide(
      'Juggle a full act before three drops. X starts or pauses. Tap the gold card or press its number at the catch. Green earns 2 points, gold earns 3. Odd heights cross hands, even heights return. M switches tempo with separate records. Arrows change acts.',
    );
    load();
    loop((dt) => {
      if (!busy) return;
      t += ((dt * 60) / a.pace) * (s.slow ? 0.65 : 1);
      flash = Math.max(0, flash - dt);
      if ((t - a.step) * a.pace > Math.floor(a.pace * 0.37) + 0.5) advance(0);
      else paint();
    });
  }
  if (typeof module !== 'undefined')
    module.exports = { circus, sets, routine, start, play, location, done, replay };
  else root.Cabinets.games.circus = circus;
})(globalThis);
