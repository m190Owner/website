(function (root) {
  'use strict';
  const races = [
    ['Bluebird', 2.8, 24, [0, 3, 0, -3, 0, 3, 1], []],
    ['Pinecone', 3, 24, [-2, -4, 0, 4, 1, -3, -1, 4], [2, 5]],
    ['Raven Run', 2.8, 24, [2, 5, 0, -5, -2, 2, 5, 0, -4], [1, 4, 7]],
    ['Corkscrew', 2.7, 23, [-2, 3, -2, 3, -2, 3, 0, -4, 1], [2, 4, 7]],
    ['White Hare', 2.6, 24, [1, 5, 1, -4, 0, 5, 0, -5, 0, 4], [1, 4, 6, 8]],
    ['Alpenglow', 2.6, 23, [-4, -1, 4, 1, -4, 1, 4, 0, -5, -2, 4], [2, 3, 6, 8]],
    ['Ice Circus', 2.4, 22, [3, -2, 3, -3, 1, 5, 0, -4, -1, 5, 2], [0, 2, 4, 7, 9]],
    ['Broken Arrow', 2.3, 22, [4, 0, -5, 1, 4, -1, -5, 1, 4, 0, -5, 0], [1, 2, 5, 6, 9]],
    ['Cathedral', 2.25, 21, [-4, 1, 5, 0, -5, 1, 5, -1, -5, 0, 5, -1, 0], [0, 2, 4, 6, 8, 10]],
    [
      'Midnight Cup',
      2.1,
      21,
      [3, -3, 3, -3, 2, 5, -1, -5, 1, 5, -1, -5, 1, 4],
      [1, 3, 5, 6, 8, 9, 11, 12],
    ],
  ];
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  function slope(i) {
    const [name, width, spacing, centers, woods] = races[i];
    const gates = centers.map((x, j) => ({ x, z: 32 + j * spacing }));
    const trees = woods.map((j) => ({
      x: clamp(centers[j] + Math.sign(centers[j + 1] - centers[j]) * (i >= 6 ? 1.2 : 0.7), -7, 7),
      z: gates[j].z + spacing * 0.54,
    }));
    return {
      name,
      width,
      gates,
      trees,
      gold: [11.5, 12, 13.4, 12.3, 14.4, 14.7, 14, 15, 15.5, 16.5][i],
      finish: gates.at(-1).z + 21,
    };
  }
  const start = () => ({
    x: 0,
    z: 0,
    v: 12,
    dx: 0,
    tick: 0,
    gate: 0,
    miss: 0,
    hits: 0,
    boost: 0,
    centers: 0,
    flash: 0,
    msg: '',
  });
  const result = (p, a) => (a.z >= p.finish ? a.tick / 30 + 2 * a.miss + 1.5 * a.hits : 0);
  function step(p, a, code) {
    if (a.z >= p.finish || !Number.isInteger(code) || code < 0 || code > 8) return a;
    const turn = (code % 3) - 1,
      mode = Math.floor(code / 3) - 1;
    const b = {
      ...a,
      tick: a.tick + 1,
      flash: Math.max(0, a.flash - 1),
      boost: Math.max(0, a.boost - 1),
    };
    b.dx = a.dx + (turn * (mode > 0 ? 7.8 : 10) - a.dx) * (mode > 0 ? 0.18 : 0.25);
    b.x = clamp(a.x + b.dx / 30, -9, 9);
    const target = (mode === 1 ? 22 : mode === -1 ? 9 : 16) - Math.abs(turn) * 1.5 + (a.boost ? 4 : 0);
    b.v = a.v + (target - a.v) * (mode < 0 ? 0.12 : 0.055);
    b.z = a.z + b.v / 30;
    const crossing = (o) => a.z < o.z && b.z >= o.z;
    const offset = (o) => Math.abs(a.x + ((b.x - a.x) * (o.z - a.z)) / (b.z - a.z) - o.x);
    const g = p.gates[a.gate];
    if (g && crossing(g)) {
      b.gate++;
      b.flash = 18;
      const gap = offset(g);
      if (gap > p.width) {
        b.miss++;
        b.msg = 'Miss +2s';
        b.boost = 0;
      } else if (gap < 0.95) {
        b.boost = 24;
        b.centers++;
        b.msg = 'Speed star!';
      } else b.msg = 'Clear';
    }
    for (const tree of p.trees)
      if (crossing(tree) && offset(tree) < 1) {
        b.hits++;
        b.boost = 0;
        b.v = 8;
        b.dx = 0;
        b.msg = 'Pine +1.5s';
        b.flash = 18;
      }
    return b;
  }
  function replay(p, log) {
    let a = start();
    const run = [a];
    for (const c of log) {
      if (result(p, a)) break;
      a = step(p, a, Number(c));
      run.push(a);
    }
    return run;
  }
  const qualified = (p, a) => !!result(p, a) && !a.miss && !a.hits;
  function piste(u) {
    const { s, canvas, button, stage, el, score, metrics, say, guide, hotkeys, loop } = u;
    const { point, c, text, rect, line, dot, bg } = canvas(
      'Slalom. Tap or drag horizontally to steer the skier through the gates. Aim for the stars and avoid the pines.',
      640,
      560,
    );
    const status = el('div', stage);
    Object.assign(status.style, {
      background: '#1b3356',
      padding: '7px',
      textAlign: 'center',
      fontSize: '14px',
      color: '#eaf7ff',
    });
    const ice = '#def5ff',
      ink = '#132842',
      sky = '#a3d8fa',
      red = '#e23754',
      blue = '#1165be',
      gold = '#ffcf5a',
      cream = '#fff9eb';
    let p,
      a,
      running = false,
      show = false,
      elapsed = 0,
      delay = 0,
      ghost,
      aim = 0,
      drag = null,
      ask = false,
      path,
      pace = 0;
    const slot = () => s.page + (s.slow ? 10 : 0),
      log = () => s.runs[slot()],
      best = () => s.best[s.page],
      done = () => !!result(p, a);
    const buttons = ['Brake', 'Glide', 'Tuck'].map((l, i) => button(l, () => speed(i - 1)));
    const startBtn = button('Race', toggle, u.keys, 'primary'),
      retry = button('Retry', reset),
      practice = button('Practice', slower),
      watch = button('Watch best', review),
      shadow = button('Ghost', toggleGhost),
      prev = button('‹ Run', () => change(-1)),
      next = button('Run ›', () => change(1));
    const clock = (a) => (a.tick / 30 + 2 * a.miss + 1.5 * a.hits).toFixed(2) + 's';
    function load() {
      p = slope(s.page);
      path = replay(p, log());
      a = path.at(-1);
      s.runs[slot()] = log().slice(0, a.tick);
      ghost = replay(p, best());
      if (!qualified(p, ghost.at(-1))) {
        s.best[s.page] = '';
        ghost = [start()];
      }
      aim = a.x;
      pace = log() ? Math.floor(Number(log().at(-1)) / 3) - 1 : 0;
      running = show = ask = false;
      drag = null;
      elapsed = delay = 0;
      update();
    }
    function change(d) {
      if (!running && races[s.page + d]) {
        s.page += d;
        load();
      }
    }
    function slower() {
      if (!running) {
        s.slow = !s.slow;
        load();
      }
    }
    function toggleGhost() {
      s.shadow = !s.shadow;
      update();
    }
    function speed(n) {
      if (show) return;
      pace = n;
      ask = false;
      buttons.forEach((b, i) => (b.className = i === pace + 1 ? 'primary' : ''));
      draw();
    }
    function steer(v) {
      if (!show) {
        aim = clamp(v, -9, 9);
        draw();
      }
    }
    function reset() {
      if (running || show) return;
      if (!done() && log() && !ask) {
        ask = true;
        update();
        return;
      }
      s.runs[slot()] = '';
      load();
    }
    function pause() {
      running = false;
      drag = null;
      delay = 0;
      elapsed = 0;
      update();
    }
    function toggle() {
      if (show) {
        load();
        return;
      }
      if (running) {
        pause();
        return;
      }
      if (done()) {
        const x = aim,
          mode = pace;
        s.runs[slot()] = '';
        load();
        aim = x;
        pace = mode;
      }
      ask = false;
      running = true;
      delay = 1.5;
      update();
    }
    function review() {
      if (running || !best()) return;
      show = true;
      a = start();
      path = [a];
      running = true;
      ask = false;
      delay = 1;
      elapsed = 0;
      update();
    }
    function summary() {
      return (
        (s.slow && !show ? 'Half speed · ' : '') +
        'Best ' +
        (best() ? clock(ghost.at(-1)) : '—') +
        ' · Gold ' +
        p.gold.toFixed(2) +
        's · ' +
        a.hits +
        (a.hits === 1 ? ' pine hit' : ' pine hits')
      );
    }
    function stats() {
      status.textContent = summary();
      metrics(
        ['Run', s.page + 1 + '/10'],
        ['Time', clock(a)],
        ['Gates', a.gate - a.miss + '/' + p.gates.length],
        ['Stars', a.centers],
      );
    }
    function update(action = 0) {
      const complete = done(),
        clean = qualified(p, a);
      stats();
      startBtn.textContent = show
        ? 'Back to race'
        : running
          ? 'Pause'
          : complete
            ? 'Race again'
            : log()
              ? 'Resume'
              : 'Race';
      buttons.forEach((b, i) => {
        b.disabled = show;
        b.className = i === pace + 1 ? 'primary' : '';
      });
      prev.disabled = running || !s.page;
      next.disabled = running || s.page === 9;
      next.className = complete && clean ? 'primary' : '';
      retry.textContent = ask ? 'Confirm retry' : 'Retry';
      retry.disabled = running || !log() || show;
      practice.disabled = running;
      practice.textContent = s.slow ? 'Full speed' : 'Practice';
      watch.disabled = !best() || running;
      shadow.disabled = !best();
      shadow.textContent = s.shadow ? 'Ghost on' : 'Ghost off';
      say(
        ask
          ? 'Retry again to clear this run. Your best time stays.'
          : show
            ? 'Showing your best clean run. Back to race restores your current attempt.'
            : complete
              ? !clean
                ? 'Missed gates ' +
                  a.miss +
                  ' · Pine hits ' +
                  a.hits +
                  '. Try braking before tight turns.'
                : s.slow
                  ? 'Clean practice! Choose Full speed for a timed medal.'
                  : result(p, a) <= p.gold
                    ? 'Gold! A clean run under the target.'
                    : 'Clean finish! Tuck on straights and collect stars for speed.'
              : running
                ? 'Tap the next star to steer. Brake for tight turns. X pauses.'
                : 'Pass every gate and avoid pines. Tap or drag to set a line, then Race. Stars boost your speed.',
      );
      score(s.best.filter(Boolean).length, action);
      draw();
    }
    function frame(dt) {
      if (!running) return;
      if (delay > 0) {
        delay = Math.max(0, delay - dt);
        draw();
        return;
      }
      elapsed += dt * 30 * (s.slow && !show ? 0.5 : 1);
      const before = a.tick;
      while (elapsed >= 1 && !done()) {
        const gap = aim - a.x - a.dx * (pace === 1 ? 0.135 : 0.095);
        const code = (gap > 0.13 ? 1 : gap < -0.13 ? -1 : 0) + 1 + 3 * (pace + 1);
        if (show) {
          a = ghost[a.tick + 1];
        } else {
          a = step(p, a, code);
          s.runs[slot()] += code;
        }
        path.push(a);
        elapsed--;
      }
      if (done()) {
        if (!show && !s.slow && qualified(p, a) && (!best() || a.tick < ghost.at(-1).tick)) {
          s.best[s.page] = log();
          ghost = path.slice();
        }
        running = false;
        drag = null;
        update(show ? 0 : 1);
        return;
      }
      if (Math.floor(a.tick / 3) !== Math.floor(before / 3)) stats();
      if (!show && Math.floor(a.tick / 15) !== Math.floor(before / 15))
        score(s.best.filter(Boolean).length);
      draw();
    }
    const X = (x) => 320 + x * 27;
    function skier(x, y, dx, color) {
      line(x - 10, y + 20, x - 10 + dx, y - 21, ink, 6);
      line(x + 10, y + 20, x + 10 + dx, y - 21, ink, 6);
      for (const d of [-1, 1]) {
        line(x, y, x + d * 20, y - 4, color, 9);
        line(x + d * 20, y - 4, x + d * 26, y + 18, ink, 3);
      }
      dot(x, y, 16, ink);
      dot(x, y, 13, color);
      dot(x + dx, y - 9, 11, ink);
      rect(x + dx - 9, y - 15, 18, 6, cream);
    }
    function tree(x, y) {
      rect(x - 5, y - 6, 10, 16, '#6b4b4a');
      for (let i = 0; i < 3; i++) {
        const r = 24 - i * 4;
        for (let k = 0; k < r; k += 3)
          rect(
            x - k,
            y + 2 - i * 13 - r + k,
            2 * k + 2,
            4,
            k < r / 3 ? cream : i % 2 ? '#249484' : '#16575b',
          );
      }
    }
    function draw() {
      const Y = (z) => 439 - (z - a.z) * 6.6;
      bg(ice);
      rect(0, 0, 54, 560, sky);
      rect(586, 0, 54, 560, sky);
      for (let i = 0; i < 10; i++) {
        const y = i * 71 + ((a.z * 6.6) % 71);
        tree(23, y);
        tree(617, y + 27);
        for (let j = 0; j < 6; j++) rect(75 + ((j * 109 + i * 43) % 490), y + j * 4, 7, 3, '#bddff4');
      }
      for (let i = Math.max(1, path.length - 19); i < path.length; i++) {
        const u = path[i - 1],
          v = path[i];
        for (const d of [-10, 10]) line(X(u.x) + d, Y(u.z), X(v.x) + d, Y(v.z), '#7eb1d1', 3);
      }
      if (!show && !done()) {
        line(X(aim), 48, X(aim), 501, '#276da680', 3);
        dot(X(aim), 490, 10, blue);
        dot(X(aim), 490, 5, cream);
      }
      p.gates.forEach(({ x, z }, i) => {
        const y = Y(z);
        if (y < -15 || y > 565) return;
        const col = i % 2 ? blue : red;
        line(X(x - p.width), y, X(x + p.width), y, col, 3);
        for (const d of [-1, 1]) {
          const v = X(x + p.width * d);
          line(v, y - 29, v, y + 6, ink, 5);
          rect(v + (d < 0 ? -24 : 0), y - 31, 24, 18, col);
        }
        if (i >= a.gate) {
          dot(X(x), y, 15, ink);
          for (let j = 0; j < 5; j++) {
            const angle = (j * 2 * Math.PI) / 5;
            line(X(x), y, X(x) + 11 * Math.sin(angle), y - 11 * Math.cos(angle), gold, 5);
          }
        }
      });
      p.trees.forEach((o) => tree(X(o.x), Y(o.z)));
      if (Y(p.finish) > -30)
        for (let i = 0; i < 26; i++)
          for (let j = 0; j < 2; j++)
            rect(60 + i * 20, Y(p.finish) + j * 14, 20, 14, (i + j) % 2 ? cream : ink);
      const g = ghost[a.tick];
      if (!show && s.shadow && g && best() && Y(g.z) > 25 && Y(g.z) < 530)
        skier(X(g.x), Y(g.z), g.dx, '#7ab8e6');
      skier(X(a.x), 439, a.dx, a.boost ? gold : red);
      rect(0, 0, 640, 48, ink);
      text(p.name.toUpperCase(), 14, 24, 23, cream, 'left');
      text(
        show
          ? 'REPLAY'
          : (s.slow ? 'SLOW · ' : '') +
              ['BRAKE', 'GLIDE', 'TUCK'][pace + 1] +
              ' · ' +
              Math.round(a.v * 3.6) +
              ' km/h',
        623,
        24,
        22,
        gold,
        'right',
      );
      rect(0, 514, 640, 46, ink);
      rect(0, 510, 640 * Math.min(1, a.z / p.finish), 5, blue);
      text(
        a.flash ? a.msg : done() ? clock(a) : Math.ceil(p.finish - a.z) + ' m to finish',
        320,
        537,
        22,
        cream,
      );
      if (done() || delay || !running) {
        rect(126, 77, 388, 94, ink);
        text(
          done()
            ? clock(a)
            : delay
              ? 'GET READY  ' + Math.ceil(delay * 2)
              : log()
                ? 'PAUSED'
                : 'START HOUSE',
          320,
          107,
          31,
          cream,
        );
        text(
          done()
            ? qualified(p, a)
              ? 'CLEAN RUN'
              : 'MISSED ' + a.miss + ' · TREES ' + a.hits
            : delay
              ? 'Line up your skis'
              : 'Aim at the next star',
          320,
          146,
          21,
          gold,
        );
      }
    }
    const touch = (e) => steer((point(e)[0] - 320) / 27);
    c.onpointerdown = (e) => {
      drag = e.pointerId;
      c.setPointerCapture?.(drag);
      touch(e);
    };
    c.onpointermove = (e) => {
      if (drag != null && e.pointerId === drag) touch(e);
    };
    c.onpointerup =
      c.onpointercancel =
      c.onlostpointercapture =
        () => {
          drag = null;
        };
    hotkeys({
      ArrowLeft: () => steer(aim - 1),
      ArrowRight: () => steer(aim + 1),
      a: () => steer(aim - 3),
      d: () => steer(aim + 3),
      1: () => speed(-1),
      2: () => speed(0),
      3: () => speed(1),
      x: toggle,
      r: reset,
      p: slower,
      g: toggleGhost,
      v: review,
      b: () => change(-1),
      n: () => change(1),
    });
    guide(
      'X starts or pauses. Drag or tap anywhere to steer toward the blue line. Arrows shift one metre. A and D shift three. Brake (1), glide (2) or tuck (3). Stars give a burst of speed. A miss adds two seconds, a pine adds 1.5. Only clean full-speed runs count. P switches to half-speed practice. G toggles the blue ghost and V replays your best. B and N change slopes.',
    );
    root.document?.addEventListener('visibilitychange', () => {
      if (root.document.hidden && running) pause();
    });
    root.addEventListener?.('pagehide', () => {
      if (running) pause();
    });
    load();
    loop(frame);
  }
  if (typeof module !== 'undefined')
    module.exports = { piste, start, step, result, replay, slope, qualified };
  else root.Cabinets.games.piste = piste;
})(globalThis);
