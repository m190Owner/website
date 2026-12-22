(function (root) {
  'use strict';
  // One tick advances a brush by one grid unit at normal speed.
  const scenes = [
    ['First stroke', [[0, 3]], [[8, 3]], 8, []],
    [
      'Half speed',
      [
        [0, 1],
        [0, 5],
      ],
      [
        [8, 1],
        [4, 5],
      ],
      8,
      [],
    ],
    [
      'Fast lane',
      [
        [0, 2],
        [4, 4],
      ],
      [
        [8, 2],
        [8, 4],
      ],
      4,
      [],
    ],
    [
      'Crossing',
      [
        [2, 0],
        [0, 3],
      ],
      [
        [2, 6],
        [6, 3],
      ],
      6,
      [],
    ],
    [
      'Staircase',
      [
        [0, 0],
        [0, 5],
      ],
      [
        [8, 2],
        [5, 5],
      ],
      5,
      [
        [4, 0],
        [4, 1],
      ],
    ],
    [
      'Overpass',
      [
        [0, 1],
        [8, 5],
      ],
      [
        [8, 1],
        [0, 5],
      ],
      6,
      [
        [3, 1],
        [5, 5],
        [4, 3],
      ],
    ],
    [
      'Three clocks',
      [
        [0, 0],
        [0, 3],
        [0, 6],
      ],
      [
        [8, 0],
        [4, 3],
        [2, 6],
      ],
      4,
      [],
    ],
    [
      'Swallowtail',
      [
        [0, 0],
        [0, 6],
        [8, 3],
      ],
      [
        [6, 0],
        [6, 6],
        [4, 3],
      ],
      4,
      [
        [3, 0],
        [3, 6],
      ],
    ],
    [
      'Hour hand',
      [
        [0, 3],
        [2, 0],
        [6, 6],
      ],
      [
        [8, 3],
        [2, 6],
        [6, 0],
      ],
      4,
      [
        [2, 2],
        [6, 4],
      ],
    ],
    [
      'Mirrors',
      [
        [1, 0],
        [7, 6],
        [0, 3],
      ],
      [
        [7, 0],
        [1, 6],
        [8, 3],
      ],
      5,
      [
        [3, 0],
        [5, 6],
        [4, 3],
      ],
    ],
    [
      'Pendulum',
      [
        [0, 0],
        [0, 3],
        [0, 6],
      ],
      [
        [8, 0],
        [5, 3],
        [8, 6],
      ],
      5,
      [
        [2, 0],
        [4, 6],
        [6, 0],
      ],
    ],
    [
      'Last chime',
      [
        [0, 0],
        [0, 6],
        [8, 3],
      ],
      [
        [8, 2],
        [8, 4],
        [2, 3],
      ],
      6,
      [
        [3, 0],
        [4, 6],
        [5, 3],
      ],
    ],
  ];
  const rates = [0, 0.5, 1, 2, -1],
    colors = ['#70efe2', '#ffc378', '#ef9bd6'],
    letters = ['A', 'B', 'C'];
  const eq = (a, b) => a[0] === b[0] && a[1] === b[1],
    len = (a, b) => Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]);
  function extend(scene, path, v) {
    const last = path.at(-1);
    if (
      len(last, v) !== 1 ||
      v[0] < 0 ||
      v[0] > 8 ||
      v[1] < 0 ||
      v[1] > 6 ||
      scene[4].some((o) => eq(o, v))
    )
      return false;
    if (path.length > 1 && eq(v, path.at(-2))) {
      path.pop();
      return true;
    }
    if (path.length >= 32) return false;
    path.push(v);
    return true;
  }
  function pos(path, t) {
    const k = path.length - 1;
    if (!k) return path[0];
    const d = Math.abs(((((t + k) % (2 * k)) + 2 * k) % (2 * k)) - k),
      i = Math.floor(d),
      a = path[i],
      b = path[i + 1] || a;
    return a.map((v, j) => v + (b[j] - v) * (d - i));
  }
  function sample(paths, times) {
    const points = paths.map((p, i) => pos(p, times[i]));
    for (let i = 0; i < points.length; i++)
      for (let j = i + 1; j < points.length; j++)
        if (Math.hypot(points[i][0] - points[j][0], points[i][1] - points[j][1]) < 0.48)
          return { points, clash: [i, j] };
    return { points, clash: null };
  }
  function run(scene, paths, gears) {
    const frames = scene[3] * 16;
    for (let f = 0; f <= frames; f++) {
      const snap = sample(
        paths,
        gears.map((g) => (f * rates[g]) / 16),
      );
      if (snap.clash) return { ok: false, f, ...snap };
      if (f === frames) return { ok: snap.points.every((v, i) => eq(v, scene[2][i])), f, ...snap };
    }
  }
  function sculpt(u) {
    const { s, canvas, button, metrics, say, guide, score, loop, hotkeys } = u;
    const { c, point, rect, dot, text, line, bg } = canvas(
      'Trace paths from colored ink drops to their matching rings. Each path has an independent clock.',
      750,
      462,
    );
    let scene,
      paths,
      gears,
      times,
      active = 0,
      frame = 0,
      mode = 'draw',
      held = false,
      started = 0,
      last = 0,
      free = false,
      clash = null;
    const x = (a) => 47 + a * 60,
      y = (b) => 51 + b * 60,
      ink = '#10162f',
      gold = '#ffde94';
    const pick = letters.map((a, i) => button(a, () => select(i)));
    const rateButtons = rates.map((n, i) =>
      button(i === 0 ? 'Freeze' : i === 4 ? 'Reverse' : n + '×', () => rate(i)),
    );
    const play = button('Run', start),
      reset = button('Rewind', () => rewind());
    const undo = button('Undo point', () => {
      if (paths[active].length > 1) paths[active].pop();
      rewind();
    });
    const clear = button('Erase path', () => {
      paths[active] = [scene[1][active]];
      rewind();
    });
    const prev = button('‹ Study', () => load(s.study - 1)),
      next = button('Next study ›', () => load(s.study + 1));
    const studio = button('Free draw', () => {
      free = !free;
      load(s.study);
    });
    function load(n) {
      s.study = n;
      scene = free
        ? [
            'Open studio',
            [
              [0, 0],
              [4, 3],
              [8, 6],
            ],
            [],
            0,
            [],
          ]
        : scenes[n];
      paths = free ? s.studio : scene[1].map((a) => [a]);
      gears = free ? s.gears : paths.map(() => 2);
      active = 0;
      rewind();
    }
    function select(i) {
      if (i < paths.length) {
        active = i;
        update();
      }
    }
    function rate(i) {
      if (mode === 'run' && !free) return;
      if (!free && (i === 0 || i === 4)) return;
      gears[active] = i;
      if (free && (mode === 'run' || mode === 'pause')) update();
      else rewind();
    }
    function update() {
      const playing = mode === 'run';
      metrics(
        [free ? 'Mode' : 'Study', free ? 'Studio' : s.study + 1 + ' / 12'],
        ['Clock', free ? '∞' : (frame / 16).toFixed(1) + ' / ' + scene[3]],
        ['Ink', letters[active]],
        ['Speed', rates[gears[active]] + '×'],
      );
      pick.forEach((b, i) => {
        b.hidden = i >= paths.length;
        b.setAttribute('aria-pressed', i === active);
      });
      rateButtons.forEach((b, i) => {
        b.disabled = playing && !free;
        b.hidden = !free && (i === 0 || i === 4);
        b.setAttribute('aria-pressed', gears[active] === i);
      });
      play.textContent = playing ? 'Pause' : mode === 'pause' ? 'Resume' : 'Run';
      clear.disabled = undo.disabled = playing || paths[active].length <= 1;
      prev.hidden = next.hidden = free;
      prev.disabled = !s.study;
      next.disabled = s.study >= 11 || s.study >= s.cleared;
      studio.textContent = free ? 'Studies' : 'Free draw';
      score(s.cleared);
    }
    function rewind() {
      mode = 'draw';
      times = paths.map(() => 0);
      clash = null;
      held = false;
      frame = 0;
      say(
        free
          ? 'Draw three paths. Change a single clock while the others keep moving.'
          : s.study === 0
            ? 'Draw from A to the matching ring. Run the clock to see where it lands.'
            : 'All rings must hold their ink on the last beat. A drop bounces at each end.',
      );
      update();
    }
    function start() {
      if (mode === 'run') {
        mode = 'pause';
        update();
        return;
      }
      if (!free && paths.some((p) => p.length < 2))
        return say('Every drop needs a path. Choose its letter to draw.');
      if (mode !== 'pause') {
        frame = 0;
        times = paths.map(() => 0);
        clash = null;
      }
      held = false;
      started = performance.now() - frame * 25;
      last = performance.now();
      mode = 'run';
      say('Clocks running.');
      update();
    }
    function finish() {
      mode = 'done';
      const result = sample(paths, times);
      clash = result.clash;
      if (clash)
        say(
          'Collision between ' +
            letters[clash[0]] +
            ' and ' +
            letters[clash[1]] +
            '. Reroute or change speeds.',
        );
      else {
        const missed = letters.filter((a, i) => i < paths.length && !eq(result.points[i], scene[2][i]));
        if (missed.length)
          say('Off target at the bell · ' + missed.join(', ') + '. Compare path length and travel.');
        else {
          s.cleared = Math.max(s.cleared, s.study + 1);
          say(
            s.study === 11
              ? 'All twelve studies complete. Open the studio to make a kinetic drawing.'
              : 'In sync! Next study unlocked.',
          );
        }
      }
      update();
    }
    function edit(v) {
      if (mode === 'run' || mode === 'pause') return;
      if (mode === 'done') rewind();
      const path = paths[active],
        last = path.at(-1);
      if (eq(last, v)) return;
      for (let n = 0; n < 16 && !eq(path.at(-1), v); n++) {
        const a = path.at(-1),
          dx = v[0] - a[0],
          dy = v[1] - a[1],
          nx = Math.abs(dx) >= Math.abs(dy);
        if (!extend(scene, path, [a[0] + (nx ? Math.sign(dx) : 0), a[1] + (nx ? 0 : Math.sign(dy))])) {
          say('Blocked. Bend the path around the stone or shorten the stroke.');
          break;
        }
      }
      if (!free && eq(path.at(-1), scene[2][active]))
        say(
          'Path ' +
            letters[active] +
            ' reaches its ring in ' +
            (path.length - 1) / rates[gears[active]] +
            ' beats. The bell rings at ' +
            scene[3] +
            '.',
        );
      update();
    }
    const locate = (e) => {
      const [a, b] = point(e);
      return [Math.round((a - 47) / 60), Math.round((b - 51) / 60)];
    };
    c.onpointerdown = (e) => {
      const v = locate(e);
      if (v[0] > 8 || v[0] < 0 || v[1] < 0 || v[1] > 6) return;
      const i = scene[1].findIndex((a) => eq(a, v));
      if (i >= 0) {
        select(i);
        if (mode === 'run') return;
      }
      if (mode === 'run' || mode === 'pause') return;
      if (mode === 'done') rewind();
      c.setPointerCapture(e.pointerId);
      held = true;
      if (i < 0) edit(v);
    };
    c.onpointermove = (e) => {
      if (held) edit(locate(e));
    };
    c.onpointerup = c.onpointercancel = c.onlostpointercapture = () => (held = false);
    function dir(dx, dy) {
      const [a, b] = paths[active].at(-1);
      edit([a + dx, b + dy]);
    }
    hotkeys({
      ArrowLeft: () => dir(-1, 0),
      ArrowRight: () => dir(1, 0),
      ArrowUp: () => dir(0, -1),
      ArrowDown: () => dir(0, 1),
      a: () => select(0),
      b: () => select(1),
      c: () => select(2),
      ' ': start,
      z: () => undo.click(),
    });
    function draw(t) {
      bg('#15172e');
      rect(565, 0, 185, 462, ink);
      for (let i = 0; i < 63; i++) {
        const a = x(i % 9),
          b = y(Math.floor(i / 9));
        dot(a, b, 4, '#515571');
      }
      for (const [a, b] of scene[4]) {
        rect(x(a) - 23, y(b) - 23, 46, 46, '#555977');
        rect(x(a) - 16, y(b) - 16, 32, 32, '#3d4463');
      }
      scene[2].forEach(([a, b], i) => {
        dot(x(a), y(b), 22, colors[i]);
        dot(x(a), y(b), 16, ink);
      });
      const snap = sample(paths, times);
      paths.forEach((p, i) => {
        const color = colors[i],
          [a, b] = p[0];
        for (let j = 1; j < p.length; j++) {
          const [u, v] = p[j - 1],
            [w, h] = p[j];
          line(x(u), y(v), x(w), y(h), color + '92', 8);
          dot(x(w), y(h), 6, color);
        }
        const [u, v] = snap.points[i];
        if (mode !== 'draw' && p.length > 1 && rates[gears[i]]) {
          for (let j = 12; j > 0; j--) {
            const [tx, ty] = pos(p, times[i] - (j * Math.sign(rates[gears[i]])) / 9);
            dot(x(tx), y(ty), 14 - j, color + 'aa');
          }
        }
        if (mode === 'draw' && i === active) {
          const [e, f] = p.at(-1);
          dot(x(e), y(f), 13, color + '60');
        }
        if (clash?.includes(i)) dot(x(u), y(v), 30, '#ff5776');
        dot(x(u), y(v), 17, color);
        text(letters[i], x(u), y(v), 21, ink);
        if (mode !== 'draw') dot(x(a), y(b), 6, color);
        const ty = 95 + i * 88;
        rect(576, ty, 163, 76, active === i ? '#29334c' : '#202439');
        text(letters[i] + '  ' + rates[gears[i]] + '×', 657, ty + 22, 21, color);
        text(p.length - 1 + ' drawn', 657, ty + 49, 17, '#f8f2e1');
        if (!free) text(rates[gears[i]] * scene[3] + ' travel', 657, ty + 67, 15, gold);
      });
      text(scene[0], 656, 39, 19, gold);
      text(free ? 'NO LIMIT' : 'BEAT ' + scene[3], 656, 67, 17, '#ccdbf2');
      const f = free ? t * 0.002 : frame / 16;
      for (let i = 0; i < 12; i++)
        dot(655 + 34 * Math.sin((i * Math.PI) / 6), 409 - 34 * Math.cos((i * Math.PI) / 6), 3, gold);
      line(
        655,
        409,
        655 + 29 * Math.sin((f * 2 * Math.PI) / (scene[3] || 8)),
        409 - 29 * Math.cos((f * 2 * Math.PI) / (scene[3] || 8)),
        gold,
        4,
      );
    }
    guide(
      'Drag from each letter, tap waypoints or draw with the arrows. Choose A, B or C and set its speed. Each drop travels one grid step per beat at 1×, reversing at both ends. Avoid stones and collisions. Run with Space. Rewind keeps paths. Completed studies and your free drawing save automatically. Free draw lets you freeze, reverse and accelerate each object independently, even during playback.',
    );
    load(s.study);
    loop((dt, t) => {
      if (mode === 'run') {
        if (free) {
          const delta = Math.min(100, Math.max(0, t - last)) * 0.0025;
          times = times.map((a, i) => a + delta * rates[gears[i]]);
          last = t;
        } else {
          const prior = frame;
          const target = Math.min(scene[3] * 16, Math.floor((t - started) / 25));
          while (mode === 'run' && frame < target) {
            frame++;
            times = gears.map((g) => (frame * rates[g]) / 16);
            if (sample(paths, times).clash || frame === scene[3] * 16) finish();
          }
          if (mode === 'run' && Math.floor(frame / 4) !== Math.floor(prior / 4)) update();
        }
      }
      draw(t);
    });
  }
  if (typeof module !== 'undefined')
    module.exports = { sculpt, scenes, extend, pos, sample, run, rates };
  else root.Cabinets.games.sculpt = sculpt;
})(globalThis);
