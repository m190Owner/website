(function (root) {
  'use strict';
  const dt = 1 / 120,
    dock = 360,
    surface = 88,
    floor = 464;
  const sites = [
    ['First light', [], []],
    ['The cathedral', [], []],
    ['Glass kelp', [], [[320, 302, 29]]],
    ['Runaway tide', [[254, 460, -290]], [[202, 265, 24]]],
    [
      'The cistern',
      [[192, 336, 340]],
      [
        [484, 351, 29],
        [336, 232, 23],
      ],
    ],
    [
      'Choir loft',
      [],
      [
        [408, 305, 34],
        [244, 270, 25],
      ],
    ],
    [
      'Undertow',
      [
        [210, 316, 430],
        [350, 460, -540],
      ],
      [
        [470, 298, 25],
        [317, 399, 25],
      ],
    ],
    [
      'Cold chimney',
      [
        [165, 265, -520],
        [304, 447, 340],
      ],
      [
        [129, 348, 25],
        [344, 282, 36],
      ],
    ],
    [
      'Pillar garden',
      [[245, 392, 180]],
      [
        [215, 265, 24],
        [398, 345, 32],
        [495, 220, 30],
      ],
    ],
    [
      'Rip current',
      [
        [200, 284, 620],
        [300, 448, -610],
      ],
      [
        [530, 275, 30],
        [220, 279, 37],
        [314, 380, 23],
      ],
    ],
    [
      'The drowned nave',
      [
        [155, 272, -330],
        [338, 430, 690],
      ],
      [
        [195, 343, 27],
        [323, 194, 23],
        [384, 324, 31],
        [544, 257, 29],
      ],
    ],
    [
      'After the storm',
      [
        [175, 264, 550],
        [270, 352, -510],
        [370, 464, 510],
      ],
      [
        [430, 228, 27],
        [245, 268, 26],
        [388, 384, 29],
        [536, 350, 22],
      ],
    ],
  ].map(([name, tides, mines]) => ({ name, tides, mines, bells: [], relic: [] }));
  function release(phase) {
    const angle = 1.17 * Math.sin(phase),
      omega = 2.05 * 1.17 * Math.cos(phase);
    return {
      x: dock + 107 * Math.sin(angle),
      y: 68 + 107 * Math.cos(angle),
      vx: 154 * Math.cos(angle) * omega,
      vy: -86 * Math.sin(angle) * omega,
      up: false,
      hit: 0,
      rare: false,
      end: '',
    };
  }
  function lift(a) {
    if (a.up || a.end) return false;
    a.up = true;
    a.vy = Math.min(a.vy, 65);
    return true;
  }
  function tick(a, r) {
    if (a.end) return;
    let force = 0;
    for (const [lo, hi, acc] of r.tides) if (a.y >= lo && a.y <= hi) force += acc;
    if (a.up) force += Math.max(-670, Math.min(670, (dock - a.x) * 4.3));
    a.vx += (force - a.vx * (a.up ? 2.45 : 0.8)) * dt;
    a.vy += ((a.up ? -178 : 147) - a.vy) * dt * 6;
    a.x += dt * a.vx;
    a.y += dt * a.vy;
    if (a.x < 16 || a.x > 704) {
      a.vx *= -0.84;
      a.x = Math.max(16, Math.min(704, a.x));
    }
    if (a.y >= floor) {
      a.end = 'Sand';
      return;
    }
    if (a.y <= surface && a.up) {
      a.end = Math.abs(a.x - dock) <= 84 ? 'Home' : 'Miss';
      return;
    }
    const near = ([x, y], n) => (a.x - x) ** 2 + (a.y - y) ** 2 <= n * n;
    if (r.mines.some((m) => near(m, m[2] + 10))) {
      a.end = 'Urchin';
      return;
    }
    for (let i = 0; i < r.bells.length; i++) if (near(r.bells[i], 32)) a.hit |= 1 << i;
    if (near(r.relic, 23)) a.rare = true;
  }
  const full = (r) => (1 << r.bells.length) - 1;
  function grade(a, r) {
    return a.end === 'Home' && a.hit === full(r) ? (a.rare ? 2 : 1) : 0;
  }

  const charts = [
    [
      [510, 285],
      [428, 245],
    ],
    [
      [170, 245],
      [251, 275],
      [119, 385],
    ],
    [
      [542, 222],
      [600, 354],
      [453, 252],
    ],
    [
      [434, 260],
      [316, 235],
      [397, 323],
    ],
    [
      [235, 245],
      [437, 224],
      [375, 380],
    ],
    [
      [547, 210],
      [649, 355],
      [491, 240],
      [599, 322],
    ],
    [
      [645, 288],
      [575, 398],
      [310, 267],
      [412, 360],
    ],
    [
      [88, 240],
      [270, 370],
      [452, 291],
      [400, 350],
    ],
    [
      [330, 225],
      [285, 330],
      [390, 205],
      [342, 308],
    ],
    [
      [644, 263],
      [362, 405],
      [88, 325],
      [182, 419],
    ],
    [
      [482, 278],
      [568, 416],
      [681, 326],
      [621, 240],
    ],
    [
      [525, 210],
      [687, 350],
      [585, 285],
      [445, 187],
    ],
  ];
  charts.forEach((row, i) => {
    sites[i].relic = row.at(-1);
    sites[i].bells = row.slice(0, -1);
  });
  function diver(u) {
    const { s, button, metrics, hotkeys, guide, score, say, loop, keys } = u;
    const { c, rect, line, dot, text } = u.canvas(
      'Bell Diver. Tap to release, then tap again to inflate the lift bag.',
      720,
      494,
    );
    const mint = '#71ffdc',
      pearl = '#ffafe4',
      gold = '#ffcf66',
      light = '#e0ffff',
      navy = '#112642';
    let r,
      a,
      phase = 1.25,
      held = false,
      slow = false,
      last = null,
      trail = [],
      ghost = [],
      steps = 0,
      clock = 0,
      buffer = 0,
      audio;
    const act = button('Cast off', action, keys, 'primary');
    const focus = button('Slow time', () => {
      slow = !slow;
      ui();
    });
    const left = button('‹ Aim', () => aim(-1)),
      right = button('Aim ›', () => aim(1));
    const play = button('Swing', () => {
      held = false;
      ui();
    });
    const retry = button('Same cast', same);
    const reset = button('Recast', () => ready());
    const prev = button('‹ Site', () => load(s.site - 1)),
      next = button('Next site ›', () => load(s.site + 1));
    const sound = button('Chimes off', () => {
      if (!root.AudioContext) return say('Audio unavailable here. Watch for a mint ring on each bell.');
      audio ??= new root.AudioContext();
      const enable = sound.textContent === 'Chimes off';
      sound.textContent = enable ? 'Chimes on' : 'Chimes off';
      if (enable) {
        audio.resume();
        chime(0);
      }
    });
    function chime(i) {
      if (!audio || sound.textContent !== 'Chimes on') return;
      const t = audio.currentTime;
      for (const k of [1, 2, 3.01]) {
        const osc = audio.createOscillator(),
          amp = audio.createGain();
        osc.frequency.value = [392, 494, 587, 784, 988][i] * k;
        amp.gain.setValueAtTime(0.055 / k, t);
        amp.gain.exponentialRampToValueAtTime(0.0001, t + 1.4 / k);
        osc.connect(amp);
        amp.connect(audio.destination);
        osc.start(t);
        osc.stop(t + 1.5 / k);
      }
    }
    function aim(d) {
      if (a) return;
      phase += d * 0.025;
      held = true;
      ui();
    }
    function same() {
      if (last === null) return;
      ready();
      phase = last;
      held = true;
      ui();
      say('Same release angle and speed. Cast off and try a different lift point.');
    }
    const count = () => s.stamps.filter(Boolean).length;
    function load(i) {
      if (i < 0 || i >= sites.length || (i > 0 && !s.stamps[i - 1])) return;
      s.site = i;
      r = sites[i];
      last = null;
      phase = 1.25;
      trail = [];
      ghost = [];
      ready();
    }
    function ready() {
      if (trail.length) ghost = trail;
      a = null;
      trail = [];
      held = false;
      buffer = 0;
      ui();
      say(
        [
          'Tap when the falling dots cross the bell. Lift a little below it.',
          'Catch the second bell on the way back. Aim far left.',
          'Pink spikes cut the line. Watch the dotted arc before you drop.',
          'Arrows mark currents. The lift bag pulls you toward the boat.',
          'Let the current carry you under the small urchin.',
          'Swing wide to circle all three bells.',
          'Bounce off the right wall and let the lower current take you home.',
          'The left wall is a springboard. Ride the warmer stream back.',
          'Find a narrow path straight through the garden.',
          'Bounce right, sweep left. Keep the lift bag packed until the deep bell.',
          'Find a way down between the two spines. Watch the return path.',
          'Swing toward sunrise. Hug the eastern wall before turning home.',
        ][s.site],
      );
    }
    function action() {
      if (a?.end) {
        if (grade(a, r) && s.site < 11) load(s.site + 1);
        else ready();
        return;
      }
      if (!a) {
        last = phase;
        a = release(phase);
        steps = 0;
        buffer = 0;
        say('The rising dots show where a lift now would take you. Tap to inflate.');
      } else if (lift(a)) say('Returning to the boat…');
      ui();
    }
    function ui() {
      const finished = a?.end,
        win = finished && grade(a, r),
        canNext = s.site < 11 && s.stamps[s.site] > 0;
      act.textContent = finished
        ? win && s.site < 11
          ? 'Continue'
          : 'Try again'
        : !a
          ? 'Cast off'
          : a.up
            ? 'Rising…'
            : 'Lift now';
      act.disabled = !!a?.up && !finished;
      focus.textContent = slow ? 'Normal time' : 'Slow time';
      left.hidden = right.hidden = !!a;
      play.hidden = !!a;
      play.disabled = !held;
      prev.disabled = !s.site;
      next.disabled = !canNext;
      retry.hidden = last === null || (!finished && !!a);
      reset.hidden = !a || !!finished;
      metrics(
        ['Dive', s.site + 1 + ' / 12'],
        ['Bells', r.bells.filter((_, i) => a?.hit & (1 << i)).length + ' / ' + r.bells.length],
        ['Pearls', s.stamps.filter((x) => x === 2).length + ' / 12'],
        ['Charted', count() + ' / 12'],
      );
      score(count());
    }
    function finish() {
      const g = grade(a, r);
      s.stamps[s.site] = Math.max(g, s.stamps[s.site]);
      ui();
      if (g) {
        chime(4);
        say(
          (g === 2 ? 'Pearl secured! ' : 'Safe aboard! ') +
            (count() === 12
              ? s.stamps.every((x) => x === 2)
                ? 'All twelve pearls. The lost choir sings again.'
                : 'All sites charted. Replay a site to recover its pearl.'
              : 'Continue deeper or repeat this cast to refine your route.'),
        );
        return;
      }
      say(
        {
          Sand: 'Too deep. Inflate the lift bag before the sand.',
          Urchin: 'Spines! Steer around the urchin with a different release or lift.',
          Home: 'Safe, but you missed a bell. Ring them all in one dive.',
          Miss: 'You surfaced outside the mint landing zone. Try lifting deeper.',
        }[a.end],
      );
    }
    hotkeys({
      ' ': action,
      x: action,
      ArrowLeft: () => aim(-1),
      ArrowRight: () => aim(1),
      r: same,
      f: () => focus.click(),
    });
    c.onclick = action;
    guide(
      'Tap the water or press X to cast off, then again to rise. Ring every gold bell in a single dive and surface under the mint line. Pearls are optional. Follow the dots to predict your descent, then your return if you lift now. Walls bounce you. Currents push in the arrow direction. Use Slow time (F) or freeze and adjust the swing with Aim (← →). Same cast (R) locks the last release. The purple trail shows your previous dive.',
    );
    function update() {
      if (!a) {
        if (!held) phase = (phase + dt * 1.2) % (2 * Math.PI);
        return;
      }
      if (a.end) return;
      const old = a.hit,
        rare = a.rare;
      tick(a, r);
      if (++steps % 4 === 0) trail.push([a.x, a.y]);
      if (old !== a.hit) {
        chime(Math.log2(old ^ a.hit) | 0);
        ui();
      }
      if (!rare && a.rare) chime(3);
      if (a.end) finish();
    }
    function ring(x, y, r, col, width = 2) {
      for (let i = 0; i < 28; i++)
        line(
          x + r * Math.cos(i * 0.2244),
          y + r * Math.sin(i * 0.2244),
          x + r * Math.cos((i + 1) * 0.2244),
          y + r * Math.sin((i + 1) * 0.2244),
          col,
          width,
        );
    }
    function sea() {
      for (let i = 0; i < 32; i++)
        rect(
          0,
          i * 16,
          720,
          16,
          'rgb(' + (14 - i * 0.34) + ',' + (116 - i * 2.9) + ',' + (148 - i * 2.9) + ')',
        );
      for (let i = 0; i < 10; i++) {
        const x = ((i * 91 + clock * 8) % 880) - 160;
        line(x, 84, x + 160, 484, '#8fefff08', 30);
      }
      for (let j = 0; j < 75; j++)
        dot(
          (j * 53 + Math.sin(clock + j) * 9) % 720,
          470 - ((j * 77 + clock * (8 + (j % 21))) % 400),
          (j % 3) + 1,
          '#a0fff348',
        );
      for (const [lo, hi, f] of r.tides) {
        const sign = Math.sign(f),
          col = f < 0 ? '#6bc7ff' : '#ffc682';
        rect(0, lo, 720, hi - lo, col + '1b');
        for (let y = lo + 18; y < hi - 7; y += 29)
          for (let i = 0; i < 10; i++) {
            const x = ((i * 78 + y * 3 + ((clock * f * 0.19) % 780) + 780) % 780) - 25;
            for (const d of [-1, 1]) line(x - sign * 11, y + d * 6, x, y, col + '87', 3);
          }
      }
      for (let x = 0; x < 720; x += 6) {
        const y = 466 + 6 * Math.sin(x * 0.034);
        rect(x, y, 6, 36, '#196578');
        rect(x, y, 6, 4, '#5ba8a4');
        if (x % 72 === 0)
          for (let i = 0; i < 4; i++) {
            let k = x + i * 6;
            for (let j = 0; j < 5 + i; j++) {
              const q = k + Math.sin(i + clock + j * 0.6) * 3;
              line(k, y - j * 5, q, y - j * 5 - 5, '#2f9f99', 4);
              k = q;
            }
          }
      }
      rect(0, 0, 720, 80, '#fb9275');
      rect(0, 0, 720, 45, '#ffb580');
      dot(617, 59, 33, '#ffebaa');
      for (let i = 0; i < 15; i++) rect(i * 54, 74 - 12 * Math.sin(i * 38) ** 2, 54, 21, '#935876');
      for (let i = 0; i < 120; i++) {
        const y = 81 + 3 * Math.sin(i * 0.37 + clock * 2);
        rect(i * 6, y, 6, 11, '#24899a');
        rect(i * 6, y, 6, 3, '#90e9db');
      }
      rect(278, 45, 164, 17, navy);
      rect(293, 62, 134, 13, navy);
      rect(308, 75, 103, 7, navy);
      rect(290, 55, 140, 5, '#fc7555');
      rect(315, 20, 67, 25, light);
      rect(329, 10, 5, 12, navy);
      rect(310, 17, 78, 5, navy);
      for (let i = 0; i < 3; i++) rect(322 + i * 20, 26, 13, 13, '#277388');
      text('0'.repeat(s.site < 9 ? 1 : 0) + (s.site + 1) + '  ' + r.name, 17, 24, 20, navy, 'left');
      text(['', '✓ CLEAR', '★ PEARL'][s.stamps[s.site]], 697, 23, 18, navy, 'right');
      line(276, 88, 444, 88, mint, 5);
    }
    function targets() {
      r.mines.forEach(([x, y, r]) => {
        for (let i = 0; i < 15; i++) {
          const k = i * 0.419 + clock * 0.12;
          line(x, y, x + r * Math.cos(k), y + r * Math.sin(k), '#ff7598', 5);
        }
        dot(x, y, r * 0.74, '#561853');
        dot(x - 5, y - 4, 4, '#ffa0a2');
        dot(x + 5, y - 4, 4, '#ffa0a2');
      });
      r.bells.forEach(([x, y], i) => {
        const on = a?.hit & (1 << i),
          col = on ? mint : gold;
        ring(x, y, 28 + Math.sin(clock * 3 + i) * 2, col + '73');
        dot(x, y + 13, 5, col);
        dot(x, y - 13, 5, col);
        dot(x, y - 2, 12, col);
        rect(x - 12, y - 2, 24, 12, col);
        rect(x - 17, y + 7, 34, 5, col);
        rect(x - 8, y - 7, 4, 11, light);
        if (on) text('✓', x, y, 18, navy);
      });
      if (!a?.rare) {
        const [x, y] = r.relic;
        dot(x, y, 18, '#ffc6ef39');
        dot(x, y, 11, pearl);
        dot(x - 3, y - 4, 5, light);
      }
    }
    function draw() {
      sea();
      const b = a || release(phase);
      for (const [x, y] of ghost) dot(x, y, 2.4, '#e3a9ff97');
      for (const [x, y] of trail) dot(x, y, 2.5, '#b5ffff98');
      if (!b.up && !b.end) {
        const future = { ...b };
        if (a) lift(future);
        for (let i = 0; i < 440 && !future.end; i++) {
          tick(future, r);
          if (i % 10 === 9) dot(future.x, future.y, 3.6, a ? mint : '#fff2b7');
        }
        if (future.end === 'Urchin' || future.end === 'Miss')
          text('×', future.x, future.y, 26, '#ff9795');
      }
      targets();
      const { x, y } = b;
      if (!a) line(dock, 68, x, y, light, 3);
      if (b.up) {
        line(x, y, x, y - 24, light);
        dot(x, y - 30, 13, '#ff754b');
        rect(x - 10, y - 34, 20, 5, light);
      }
      for (const i of [-1, 1])
        line(x + 4 * i, y + 5, x + 10 * i, y + 16 + Math.sin(clock * 8) * 3, gold, 6);
      dot(x, y, 13, navy);
      dot(x, y - 3, 12, b.rare ? pearl : '#ff9846');
      rect(x - 9, y - 7, 18, 10, navy);
      rect(x - 6, y - 6, 8, 6, light);
      if (b.end) {
        rect(125, 183, 470, 106, '#101d3cf3');
        const won = grade(b, r);
        text(
          won
            ? b.rare
              ? '★ Pearl recovered'
              : 'All bells rung'
            : { Sand: 'Too deep', Miss: 'Missed the boat', Home: 'Silent bells', Urchin: 'Ouch!' }[
                b.end
              ],
          360,
          220,
          30,
          won ? mint : pearl,
        );
        text('Tap to ' + (won && s.site < 11 ? 'continue' : 'try again'), 360, 261, 21, light);
      } else {
        rect(0, 462, 720, 32, navy);
        text(
          (slow ? '¼ SPEED  ·  ' : '') +
            (!a
              ? held
                ? 'Aim locked  ·  Tap to release'
                : 'Tap to release'
              : b.up
                ? 'Returning to the boat'
                : 'Tap to lift'),
          360,
          478,
          20,
          light,
        );
      }
    }
    load(s.site);
    loop((delta) => {
      clock += delta;
      buffer += delta * (slow ? 0.25 : 1);
      while (buffer >= dt) {
        buffer -= dt;
        update();
      }
      draw();
    });
  }
  if (typeof module !== 'undefined') module.exports = { diver, sites, release, lift, tick, grade, dt };
  else root.Cabinets.games.diver = diver;
})(globalThis);
