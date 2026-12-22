(function (root) {
  'use strict';
  // Cue, two targets, cushion minimum and optional fixed rubber posts.
  const rooms = [
    ['The lounge', [140, 200], [410, 144], [475, 288], 0, []],
    ['Split shot', [369, 220], [555, 282], [196, 121], 0, []],
    ['Far corner', [150, 135], [285, 323], [600, 206], 1, []],
    ['High line', [610, 280], [370, 190], [160, 291], 1, [[494, 254]]],
    [
      'Switchback',
      [136, 195],
      [362, 268],
      [617, 173],
      1,
      [
        [461, 156],
        [261, 265],
      ],
    ],
    ['The vault', [371, 314], [130, 149], [562, 130], 2, [[354, 165]]],
    [
      'Round trip',
      [242, 236],
      [551, 155],
      [135, 293],
      2,
      [
        [350, 295],
        [464, 236],
      ],
    ],
    [
      'Green room',
      [626, 113],
      [138, 114],
      [555, 311],
      2,
      [
        [261, 122],
        [477, 303],
      ],
    ],
    ['Orbit', [385, 213], [155, 116], [591, 293], 3, []],
    [
      'Grand hall',
      [231, 305],
      [109, 220],
      [655, 151],
      3,
      [
        [385, 151],
        [385, 277],
      ],
    ],
    [
      'Short rail',
      [625, 220],
      [450, 280],
      [153, 175],
      3,
      [
        [347, 215],
        [521, 142],
      ],
    ],
    [
      'House special',
      [117, 318],
      [337, 106],
      [591, 255],
      4,
      [
        [248, 242],
        [510, 186],
      ],
    ],
  ];
  const bounds = [54, 706, 74, 366],
    radius = 15;
  function shot(k, angle, power, spin, trace = true) {
    const [, cue, one, two, need, posts] = rooms[k];
    const balls = [cue, one, two].map(([x, y]) => ({ x, y, u: 0, v: 0 }));
    const speed = 270 + power * 58,
      r = (angle * Math.PI) / 180;
    balls[0].u = speed * Math.cos(r);
    balls[0].v = speed * Math.sin(r);
    let rails = 0,
      hits = 0,
      order = '',
      end = -1,
      first = -1,
      side = spin;
    const frames = [],
      bounces = [];
    function capture() {
      if (trace) frames.push({ xy: balls.map((b) => [b.x, b.y]), rails, hits });
    }
    capture();
    for (let tick = 1; tick <= 1450; tick++) {
      let active = false;
      for (const [i, b] of balls.entries()) {
        const velocity = Math.hypot(b.u, b.v);
        if (velocity < 1) {
          b.u = b.v = 0;
          continue;
        }
        active = true;
        const scale = Math.max(0, 1 - 1.05 / velocity);
        b.u *= scale;
        b.v *= scale;
        b.x += b.u / 180;
        b.y += b.v / 180;
        for (let j = 0; j < 2; j++) {
          const pos = j ? 'y' : 'x',
            normal = j ? 'v' : 'u',
            tangent = j ? 'u' : 'v',
            min = bounds[j * 2],
            max = bounds[j * 2 + 1];
          if (b[pos] < min || b[pos] > max) {
            const sign = b[pos] < min ? 1 : -1;
            b[pos] = sign > 0 ? min : max;
            if (sign * b[normal] >= 0) continue;
            if (i === 0 && end < 0) {
              rails++;
              if (trace) bounces.push([tick, b.x, b.y]);
              b[tangent] += (j ? 1 : -1) * sign * side * 0.145 * Math.abs(b[normal]);
              side *= 0.55;
            }
            b[normal] *= -0.94;
            b[tangent] *= 0.988;
          }
        }
        for (const [x, y] of posts) {
          const dx = b.x - x,
            dy = b.y - y,
            d = Math.hypot(dx, dy);
          if (d >= 39) continue;
          const nx = dx / d,
            ny = dy / d,
            dot = b.u * nx + b.v * ny;
          b.x = x + nx * 39;
          b.y = y + ny * 39;
          if (dot < 0) {
            b.u -= 1.9 * dot * nx;
            b.v -= 1.9 * dot * ny;
          }
        }
      }
      for (let i = 0; i < 2; i++)
        for (let j = i + 1; j < 3; j++) {
          const a = balls[i],
            b = balls[j],
            dx = b.x - a.x,
            dy = b.y - a.y,
            d = Math.hypot(dx, dy);
          if (d > 2 * radius || d === 0) continue;
          const nx = dx / d,
            ny = dy / d,
            over = (2 * radius - d) / 2;
          a.x -= nx * over;
          a.y -= ny * over;
          b.x += nx * over;
          b.y += ny * over;
          const impulse = 0.985 * ((a.u - b.u) * nx + (a.v - b.v) * ny);
          if (impulse <= 0) continue;
          a.u -= impulse * nx;
          a.v -= impulse * ny;
          b.u += impulse * nx;
          b.v += impulse * ny;
          if (i === 0 && !(hits & j)) {
            hits |= j;
            order += String(j);
            if (first < 0) first = tick;
            if (hits === 3) end = tick;
          }
        }
      if (tick % 3 === 0 || !active) capture();
      if (!active || (!trace && end >= 0)) break;
    }
    return { frames, bounces, first, end, rails, order, hits, won: hits === 3 && rails >= need };
  }
  // Verified low-power lines. Coaching reveals a sector, then the English,
  // leaving the player to fine tune the shot.
  const goldLines = [
    [317, 4, 1],
    [10, 6, -1],
    [47, 4, -1],
    [232, 6, -1],
    [47, 4, -1],
    [209, 6, 1],
    [166, 7, 1],
    [27, 9, 1],
    [12, 7, 1],
    [121, 8, 1],
    [170, 7, 1],
    [126, 6, 1],
  ];
  const fresh = (k) => [
    k === 0
      ? 0
      : Math.round(
          (Math.atan2(rooms[k][2][1] - rooms[k][1][1], rooms[k][2][0] - rooms[k][1][0]) * 180) /
            Math.PI +
            360,
        ) % 360,
    8,
    0,
  ];
  const spinLabel = (v) => ['Left', 'Centre', 'Right'][v + 1];
  function carom(u) {
    const { s, canvas, metrics, guide, hotkeys, button, say, loop, score } = u;
    const { c, point, text, bg, rect, line, dot, ctx } = canvas(
      'Pocketless billiards. Aim by dragging from the white ball in the direction of play. Tap the bottom bar to set strength.',
      760,
      524,
    );
    const ink = '#15162d',
      white = '#fff8df',
      gold = '#ffda75',
      blue = '#95e7ff',
      red = '#ff745f',
      mint = '#9ef0c1';
    let plan,
      preview,
      playing = false,
      replaying = false,
      frame = 0,
      carry = 0,
      drag = false;
    const cue = () => s.cues[s.page],
      best = () => (s.best[s.page].length ? s.best[s.page] : null),
      done = () => frame === plan.frames.length - 1;
    function setting() {
      return replaying ? best() : cue();
    }
    function draw() {
      const k = s.page,
        [name, origin, , , need, posts] = rooms[k],
        [angle, power, spin] = setting(),
        f = plan.frames[frame];
      bg(ink);
      rect(13, 33, 734, 374, '#773f36');
      rect(20, 40, 720, 360, '#bc7750');
      rect(29, 49, 702, 342, '#0a463f');
      rect(39, 59, 682, 322, '#116151');
      for (let i = 0; i < 8; i++) for (const y of [45, 395]) dot(84 + i * 85, y, 3, white);
      for (let i = 0; i < 4; i++) for (const x of [25, 735]) dot(x, 92 + i * 85, 3, white);
      text(name, 24, 17, 23, white, 'left');
      text(
        'Rails ' + f.rails + (need ? ' / ' + need : ' • free'),
        736,
        17,
        23,
        f.rails >= need ? mint : gold,
        'right',
      );
      for (const [x, y] of posts) {
        dot(x, y + 3, 26, '#0b453d');
        dot(x, y, 24, ink);
        dot(x, y, 19, '#59718a');
        dot(x, y, 11, ink);
      }
      const pathCount = frame || preview;
      if (pathCount) {
        for (let j = 1; j <= pathCount; j++) {
          const [x, y] = plan.frames[j - 1].xy[0],
            [a, b] = plan.frames[j].xy[0];
          line(x, y, a, b, frame ? '#ffffff66' : '#c7fff0a0', frame ? 3 : 2);
          if (!frame && j % 4 === 0) dot(a, b, 3, white);
        }
        for (const [j, x, y] of plan.bounces) if (j <= pathCount * 3) dot(x, y, 5, gold);
      }
      if (!frame) {
        const [x, y] = origin,
          r = (angle * Math.PI) / 180;
        const lim = Math.min(
          85,
          Math.abs(((Math.cos(r) > 0 ? 721 : 39) - x) / Math.cos(r)),
          Math.abs(((Math.sin(r) > 0 ? 381 : 59) - y) / Math.sin(r)),
        );
        line(x, y, x + lim * Math.cos(r), y + lim * Math.sin(r), gold, 4);
        for (const a of [-0.55, 0.55])
          line(
            x + lim * Math.cos(r),
            y + lim * Math.sin(r),
            x + lim * Math.cos(r) - 13 * Math.cos(r + a),
            y + lim * Math.sin(r) - 13 * Math.sin(r + a),
            gold,
            4,
          );
      }
      f.xy.forEach(([x, y], i) => {
        dot(x + 2, y + 3, 16, '#092e31');
        if (i && f.hits & i) dot(x, y, 20, mint);
        dot(x, y, 15, [white, red, gold][i]);
        dot(x - 5, y - 6, 4, '#ffffffac');
        if (i) text(i, x + 1, y + 2, 18, ink);
      });
      const status = replaying
        ? 'Best replay'
        : done()
          ? plan.won
            ? power <= goldLines[k][1]
              ? 'Gold shot!'
              : 'Cleared!'
            : plan.hits === 3
              ? 'More rails'
              : 'Missed'
          : frame
            ? playing
              ? 'Rolling'
              : 'Paused'
            : 'Aim';
      text(status, 22, 437, 24, plan.won && done() ? mint : white, 'left');
      text(angle + '°', 302, 437, 26, blue);
      text(spinLabel(spin), 448, 437, 24, white);
      text('Power ' + power, 733, 437, 24, gold, 'right');
      for (let j = 0; j < 7; j++) {
        const x = 20 + 103 * j;
        rect(x, 461, 98, 51, j + 4 === power ? gold : '#384059');
        text(j + 4, x + 49, 487, 25, j + 4 === power ? ink : white);
      }
    }
    function view(msg = '', n = 0) {
      const k = s.page,
        freeze = replaying || playing || (frame > 0 && !done());
      metrics(
        ['Table', k + 1 + '/12'],
        [
          'Hits',
          plan.frames[frame].xy.slice(1).filter((_, i) => plan.frames[frame].hits & (i + 1)).length +
            '/2',
        ],
        ['Best power', best()?.[1] || '—'],
        ['Gold ≤', goldLines[k][1]],
      );
      controls.forEach((b) => (b.disabled = freeze));
      trigger.textContent = playing ? 'Pause' : frame && !done() ? 'Resume' : 'Shoot';
      replay.disabled = !best() || replaying;
      pace.textContent = s.slow ? 'Full speed' : 'Half speed';
      trace.textContent = ['Line off', 'Short line', 'Long line'][s.line];
      say(
        msg ||
          (replaying
            ? 'Watching your lowest-power clear. Aim again returns to your setup.'
            : playing
              ? 'Only cushion hits by the white ball before the second contact count.'
              : done()
                ? plan.won
                  ? cue()[1] <= goldLines[k][1]
                    ? 'Gold shot. Both contacts and the rail target are complete.'
                    : 'Clean carom. Try a lower power or the next table.'
                  : plan.hits === 3
                    ? 'Both balls hit, but you need more cushions before the second contact.'
                    : 'Use the white trail to adjust your angle or power.'
                : frame
                  ? 'Shot paused. Resume or return to aiming.'
                  : 'Hit both numbered balls with the white one in a single shot. Meet the rail target before the second hit.'),
      );
      draw();
      score(s.best.filter((v) => v.length).length, n);
    }
    function reset() {
      const k = s.page;
      if (!s.cues[k].length) s.cues[k] = fresh(k);
      playing = replaying = drag = false;
      carry = 0;
      plan = shot(k, ...cue());
      frame = s.ages[k] = Math.min(s.ages[k], plan.frames.length - 1);
      preview = Math.min(plan.frames.length - 1, [0, 12, 42][s.line]);
      view();
    }
    function aim() {
      s.ages[s.page] = 0;
      reset();
    }
    function change(j, v) {
      if (playing || replaying || (frame && !done())) return;
      const a = cue();
      a[j] = j === 0 ? (v + 360) % 360 : j === 1 ? Math.max(4, Math.min(10, v)) : v;
      const hold = drag;
      aim();
      drag = hold;
    }
    function rotate(d) {
      change(0, cue()[0] + d);
    }
    function spin() {
      change(2, cue()[2] === 1 ? -1 : cue()[2] + 1);
    }
    function fire() {
      drag = false;
      if (playing) {
        playing = false;
        view();
        return;
      }
      if (done()) aim();
      playing = true;
      carry = 0;
      view('', replaying ? 0 : 1);
    }
    function watch() {
      if (!best() || replaying) return;
      plan = shot(s.page, ...best());
      replaying = playing = true;
      frame = carry = preview = 0;
      drag = false;
      view();
    }
    function help() {
      if (playing || replaying || (frame && !done())) return;
      const k = s.page,
        [a, p, v] = goldLines[k];
      const n = (s.clues[k] = Math.min(3, s.clues[k] + 1));
      view(
        n === 1
          ? 'Look between ' +
              Math.floor(a / 15) * 15 +
              '° and ' +
              (Math.floor(a / 15) * 15 + 15) +
              '° at power ' +
              p +
              '.'
          : n === 2
            ? 'Use ' +
              spinLabel(v).toLowerCase() +
              ' spin at power ' +
              p +
              '. Aim within 4° of ' +
              Math.round(a / 5) * 5 +
              '°.'
            : 'Coach’s shot is ' +
              a +
              '° at power ' +
              p +
              ' with ' +
              spinLabel(v).toLowerCase() +
              ' spin.',
      );
    }
    function toggleTrace() {
      s.line = (s.line + 1) % 3;
      preview = Math.min(plan.frames.length - 1, [0, 12, 42][s.line]);
      view();
    }
    function tempo() {
      s.slow = !s.slow;
      view();
    }
    const page = (d) => () => {
      s.page = (s.page + d + 12) % 12;
      reset();
    };
    const trigger = button('Shoot', fire),
      controls = [
        button('−10°', () => rotate(-10)),
        button('−1°', () => rotate(-1)),
        button('+1°', () => rotate(1)),
        button('+10°', () => rotate(10)),
        button('Spin', spin),
        button('Coach', help),
      ];
    const trace = button('', toggleTrace),
      pace = button('', tempo),
      replay = button('Replay best', watch);
    button('Aim again', aim);
    button('Previous', page(-1));
    button('Next table', page(1));
    hotkeys({
      ' ': fire,
      ArrowLeft: () => rotate(-1),
      ArrowRight: () => rotate(1),
      a: () => rotate(-10),
      d: () => rotate(10),
      ArrowUp: () => change(1, cue()[1] + 1),
      ArrowDown: () => change(1, cue()[1] - 1),
      s: spin,
      h: help,
      t: toggleTrace,
      r: watch,
      e: aim,
      n: page(1),
      p: page(-1),
    });
    function direct(e) {
      const [x, y] = point(e),
        [cx, cy] = rooms[s.page][1];
      if (Math.hypot(y - cy, x - cx) > 12)
        change(0, Math.round((Math.atan2(y - cy, x - cx) * 180) / Math.PI));
    }
    c.onpointerdown = (e) => {
      if (playing || replaying || (frame && !done())) return;
      const [x, y] = point(e);
      if (y >= 459) return change(1, 4 + Math.floor((x - 20) / 103));
      c.setPointerCapture?.(e.pointerId);
      drag = true;
      direct(e);
    };
    c.onpointermove = (e) => {
      if (drag) direct(e);
    };
    c.onpointerup = c.onpointercancel = () => {
      drag = false;
    };
    document.addEventListener('visibilitychange', () => {
      if (document.hidden && playing) fire();
    });
    loop((dt) => {
      if (!playing) return;
      const before = plan.frames[frame],
        old = frame;
      carry += dt * 60 * (s.slow ? 0.5 : 1);
      const frames = Math.floor(carry);
      carry -= frames;
      frame = Math.min(plan.frames.length - 1, frame + frames);
      const after = plan.frames[frame];
      if (!replaying) s.ages[s.page] = frame;
      if (done()) {
        playing = false;
        if (replaying) {
          reset();
          view('Replay finished. Your previous shot is restored.');
          return;
        }
        if (plan.won && (!best() || cue()[1] < best()[1])) s.best[s.page] = cue().slice();
        view();
        return;
      }
      if (
        after.hits !== before.hits ||
        after.rails !== before.rails ||
        Math.floor(old / 30) !== Math.floor(frame / 30)
      )
        view();
      else draw();
    });
    guide(
      'Tap toward your target or drag to aim. Right is 0° and angles increase clockwise. Left/right adjust by 1°, A/D by 10°. Tap the strength bar or use up/down. S changes side spin on cushions. Space shoots or pauses. The white ball must hit both targets in either order. Rubber posts do not count as rails. Lower power earns gold. H reveals up to three tips, T switches guides, E aims again, R replays and N/P change tables.',
    );
    reset();
  }
  if (typeof module !== 'undefined') module.exports = { carom, rooms, shot, goldLines, fresh };
  else root.Cabinets.games.carom = carom;
})(globalThis);
