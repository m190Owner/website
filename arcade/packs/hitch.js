(function (root) {
  'use strict';
  const { sin, cos, abs, PI, hypot } = Math;
  const wrap = (a) => Math.atan2(sin(a), cos(a));
  const commands = ['Q', 'W', 'E', 'A', 'S', 'D'];
  const initial = (f) => ({ x: f.x, y: f.y, cab: f.a, tow: f.a });
  function axle(p) {
    return [p.x - 58 * cos(p.tow), p.y - 58 * sin(p.tow)];
  }
  // A command covers 32 pixels at a fixed steering angle. Integrate the
  // no-side-slip constraint at the trailer axle at one-pixel intervals.
  function advance(p, n) {
    const ds = n >= 3 ? -1 : 1,
      turn = (((n % 3) - 1) * ds * PI) / 256;
    const mid = p.cab + turn / 2;
    const delta = (ds * sin(mid - p.tow)) / 58;
    return {
      x: p.x + ds * cos(mid),
      y: p.y + ds * sin(mid),
      cab: wrap(p.cab + turn),
      tow: wrap(p.tow + (ds * sin(mid - p.tow - delta / 2)) / 58),
    };
  }
  function bodies(p) {
    return [
      [p.x + 26 * cos(p.cab), p.y + 26 * sin(p.cab), p.cab, 25, 15],
      [p.x - 52 * cos(p.tow), p.y - 52 * sin(p.tow), p.tow, 32, 18],
      [p.x - 10 * cos(p.tow), p.y - 10 * sin(p.tow), p.tow, 10, 3],
    ];
  }
  function collision(f, p) {
    if (abs(wrap(p.cab - p.tow)) > 1.43) return 'Jackknife';
    for (const [x, y, a, w, h] of bodies(p)) {
      const c = cos(a),
        s = sin(a),
        u = abs(c) * w + abs(s) * h,
        v = abs(s) * w + abs(c) * h;
      if (x - u < 8 || x + u > 792 || y - v < 8 || y + v > 432) return 'Curb';
      for (const [ox, oy, ow, oh] of f.boxes) {
        const dx = x - ox - ow / 2,
          dy = y - oy - oh / 2;
        if (
          abs(dx) < u + ow / 2 &&
          abs(dy) < v + oh / 2 &&
          abs(dx * c + dy * s) < w + (ow * abs(c) + oh * abs(s)) / 2 &&
          abs(dx * s - dy * c) < h + (ow * abs(s) + oh * abs(c)) / 2
        )
          return 'Barrier';
      }
    }
    return '';
  }
  function roll(f, p, n) {
    if (!Number.isInteger(n) || n < 0 || n > 5) return { error: 'Unknown gear' };
    const frames = [];
    for (let i = 0; i < 32; i++) {
      p = advance(p, n);
      const error = collision(f, p);
      if (error) return { error, frames, p };
      frames.push(p);
    }
    return { p, frames, error: '' };
  }
  function parking(f, p) {
    const [x, y] = axle(p),
      dist = hypot(x - f.tx, y - f.ty),
      angle = (abs(wrap(p.tow - f.dir)) * 180) / PI;
    return { dist, angle, done: dist <= 17 && angle <= 14 };
  }
  function replay(f, log) {
    let p = initial(f),
      path = [p];
    for (const n of log) {
      if (parking(f, p).done) break;
      const next = roll(f, p, n);
      if (next.error) break;
      p = next.p;
      path.push(p);
    }
    return { p, path, ...parking(f, p) };
  }
  const lots = [
    [
      'First shift',
      590,
      210,
      0,
      340,
      210,
      0,
      [
        [240, 135, 150, 35],
        [240, 250, 150, 35],
        [235, 170, 40, 80],
      ],
      'SSSSSS',
    ],
    [
      'Cab sweep',
      190,
      340,
      0,
      422,
      142,
      -45,
      [
        [78, 116, 260, 65],
        [443, 258, 263, 75],
      ],
      'QQWWWWWWWWW',
    ],
    [
      'Side step',
      610,
      152,
      0,
      287,
      230,
      0,
      [
        [172, 125, 176, 68],
        [166, 274, 280, 50],
        [170, 194, 52, 80],
      ],
      'ADDDASSSS',
    ],
    [
      'Dogleg',
      156,
      122,
      0,
      537,
      334,
      0,
      [
        [40, 244, 322, 84],
        [486, 70, 226, 144],
      ],
      'EEQWWWWEWWWWQQQE',
    ],
    [
      'North gate',
      401,
      348,
      0,
      274,
      95,
      90,
      [
        [80, 33, 153, 162],
        [320, 30, 100, 161],
        [535, 85, 170, 124],
      ],
      'EWDSSAAAADASS',
    ],
    [
      'Harbor bend',
      353,
      89,
      0,
      137,
      306,
      180,
      [
        [188, 174, 330, 60],
        [594, 78, 115, 160],
      ],
      'ADDSSSDDSSSD',
    ],
    [
      'Crosswind',
      570,
      277,
      -90,
      262,
      295,
      135,
      [
        [101, 107, 209, 87],
        [380, 249, 112, 125],
        [681, 74, 44, 206],
      ],
      'QQQQWWQWQEQWWW',
    ],
    [
      'Blind alley',
      174,
      133,
      180,
      593,
      302,
      180,
      [
        [385, 60, 95, 197],
        [518, 208, 170, 52],
        [518, 343, 170, 49],
        [662, 260, 26, 83],
      ],
      'DSAWAASAADSDDDDSA',
    ],
    [
      'Pallet maze',
      170,
      321,
      90,
      608,
      109,
      0,
      [
        [264, 202, 103, 212],
        [435, 40, 56, 120],
        [548, 272, 121, 56],
        [59, 99, 87, 42],
      ],
      'DAAADDDQQQWEWWWQQQQEEEEQ',
    ],
    [
      'South pier',
      543,
      141,
      180,
      157,
      365,
      -90,
      [
        [25, 244, 89, 165],
        [204, 240, 260, 166],
        [290, 33, 75, 97],
        [545, 250, 171, 60],
      ],
      'QWEQWWEWWQEEEWEQDAASASA',
    ],
    [
      'Knuckle',
      625,
      330,
      0,
      627,
      101,
      180,
      [
        [472, 185, 290, 62],
        [96, 115, 82, 158],
        [584, 30, 137, 34],
        [685, 60, 36, 147],
      ],
      'DAADAAAAADAAAASD',
    ],
    [
      'Last delivery',
      131,
      89,
      0,
      651,
      344,
      180,
      [
        [233, 61, 78, 105],
        [57, 353, 273, 48],
        [412, 250, 72, 136],
        [604, 245, 139, 54],
        [562, 388, 181, 29],
        [696, 298, 47, 91],
      ],
      'AEWWWQWWQWWWWEQQQQWEADDDDADDD',
    ],
  ].map(([name, x, y, a, tx, ty, dir, boxes, route]) => ({
    name,
    x,
    y,
    a: (a * PI) / 180,
    tx,
    ty,
    dir: (dir * PI) / 180,
    boxes,
    route: [...route].map((c) => commands.indexOf(c)),
  }));
  function award(f, log) {
    if (!log.length) return 0;
    return 1 + Number(log.length <= f.route.length + 4) + Number(log.length <= f.route.length);
  }
  function stars(f, log) {
    const run = replay(f, log);
    return run.done && run.path.length === log.length + 1 ? award(f, log) : 0;
  }
  function hitch(u) {
    const { s, canvas, button, metrics, hotkeys, say, guide, score, loop } = u;
    const { ctx, c, rect, dot, line, text, point } = canvas('Truck and trailer driving range', 800, 528);
    const dark = '#121927',
      slate = '#2b3849',
      cream = '#fff1cd',
      red = '#ff7871',
      gold = '#ffcc68',
      blue = '#77dcff',
      green = '#82f7ba';
    let f,
      r,
      gear,
      trial,
      watch = -1,
      hint = '',
      frames = null,
      t = 0;
    const log = () => s.logs[s.page],
      record = () => s.best[s.page],
      moves = () => (watch < 0 ? log() : record().slice(0, watch));
    const labels = ['FWD L', 'FWD ↑', 'FWD R', 'REV L', 'REV ↓', 'REV R'];
    function rig(p, ghost) {
      const [x, y] = axle(p);
      ctx.save();
      if (ghost) ctx.globalAlpha = 0.55;
      ctx.translate(x, y);
      ctx.rotate(p.tow);
      rect(36, -4, 22, 8, cream);
      rect(-26, -18, 64, 36, dark);
      rect(-24, -16, 60, 32, ghost || gold);
      for (let i = 0; i < 4; i++) rect(8 + i * 6, -14, 3, 28, '#53312155');
      rect(-6, -18, 12, 5, dark);
      rect(-6, 13, 12, 5, dark);
      rect(-26, -15, 4, 8, red);
      rect(-26, 7, 4, 8, red);
      dot(0, 0, 11, dark);
      dot(0, 0, 7, cream);
      dot(0, 0, 4, dark);
      ctx.restore();
      ctx.save();
      if (ghost) ctx.globalAlpha = 0.55;
      ctx.translate(p.x, p.y);
      ctx.rotate(p.cab);
      rect(1, -15, 50, 30, dark);
      rect(4, -12, 45, 24, ghost || blue);
      rect(28, -10, 10, 20, dark);
      rect(29, -8, 3, 16, '#587194');
      rect(48, -10, 4, 6, cream);
      rect(48, 4, 4, 6, cream);
      dot(0, 0, 5, cream);
      ctx.restore();
    }
    function draw() {
      rect(0, 0, 800, 528, dark);
      rect(0, 0, 800, 440, '#96a2b9');
      rect(8, 8, 784, 424, slate);
      for (let x = 16; x < 792; x += 32) for (let y = 16; y < 432; y += 32) rect(x, y, 2, 2, '#556477');
      for (const [x, y, w, h] of f.boxes) {
        rect(x + 3, y + 5, w, h, '#0b14235a');
        rect(x, y, w, h, '#e86e58');
        rect(x + 4, y + 5, w - 8, h - 10, '#a0433d');
        for (let i = x + 9; i < x + w - 6; i += 14) rect(i, y + 6, 5, h - 12, '#ca5850');
        for (let i = x + 3; i < x + w - 6; i += 14) rect(i, y, 7, 4, cream);
      }
      ctx.save();
      ctx.translate(f.tx, f.ty);
      ctx.rotate(f.dir);
      rect(-36, -26, 86, 52, '#70efaf44');
      for (const j of [-26, 23]) rect(-36, j, 86, 3, green);
      rect(-36, -26, 3, 52, green);
      dot(0, 0, 17, green);
      dot(0, 0, 13, slate);
      dot(0, 0, 5, green);
      line(21, 0, 46, 0, green, 4);
      for (const j of [-1, 1]) line(45, 0, 35, 10 * j, green, 4);
      ctx.restore();
      for (const p of r.path) dot(...axle(p), 4, '#ffe59b99');
      if (frames) rig(frames[Math.min(31, Math.floor(t * 32))]);
      else {
        if (trial) rig(trial.p, trial.error ? red : green);
        rig(r.p);
        if (trial) {
          const [x, y] = axle(trial.p);
          dot(x, y, 6, trial.error ? red : green);
          dot(x, y, 2, dark);
        }
      }
      for (let i = 0; i < 6; i++) {
        const x = 6 + i * 132,
          col = i < 3 ? blue : gold,
          active = gear === i && watch < 0 && !r.done;
        rect(x, 448, 126, 72, active ? col : slate);
        text(commands[i], x + 63, 470, 27, active ? dark : col);
        text(labels[i], x + 63, 499, 22, active ? dark : cream);
      }
    }
    function show(actions = 0) {
      r = replay(f, moves());
      if (watch < 0 && r.done && (!record().length || log().length < record().length))
        s.best[s.page] = log().slice();
      // Saved routes are checked at startup, so steering previews need no extra simulations.
      const total = s.best.reduce((sum, a, i) => sum + award(lots[i], a), 0);
      const viewing = watch >= 0,
        locked = viewing || r.done;
      trial = locked ? null : roll(f, r.p, gear);
      const blocked = trial?.error;
      buttons.forEach((b) => (b.disabled = locked));
      go.disabled = locked || !!blocked || log().length >= 60;
      undo.disabled = reset.disabled = viewing || !log().length;
      coach.disabled = locked;
      film.disabled = !record().length;
      film.textContent = viewing ? 'Return' : 'Best run';
      back.hidden = step.hidden = !viewing;
      back.disabled = watch <= 0;
      step.disabled = !viewing || watch >= record().length;
      const diff = parking(f, r.p);
      const a = Math.ceil(diff.angle),
        d = Math.ceil(diff.dist);
      metrics(
        ['Yard', s.page + 1 + '/12'],
        ['Moves', moves().length + ' / ' + f.route.length],
        ['Gap', d],
        ['Angle', a + '°'],
      );
      let msg = blocked
        ? blocked + ' ahead. Pick another gear.'
        : trial
          ? labels[gear] +
            ' moves the axle to gap ' +
            Math.ceil(parking(f, trial.p).dist) +
            ' at ' +
            Math.ceil(parking(f, trial.p).angle) +
            '°.'
          : '';
      if (r.done) msg = 'Parked! ' + stars(f, moves()) + '/3 stars. N for the next yard.';
      else if (viewing) msg = 'Best drive · step with left and right.';
      else if (log().length >= 60) msg = 'Move limit. Undo or retry this yard.';
      else if (hint) msg = hint;
      say(f.name + ' · ' + msg);
      c.setAttribute(
        'aria-label',
        f.name + '. ' + d + ' pixels and ' + a + ' degrees from target. ' + msg,
      );
      score(total, actions);
      draw();
    }
    function select(n) {
      if (r.done || watch >= 0) return;
      frames = null;
      gear = n;
      s.gears[s.page] = n;
      hint = '';
      show();
    }
    function drive() {
      frames = trial.frames;
      t = 0;
      hint = '';
      log().push(gear);
      show(1);
    }
    const buttons = labels.map((label, i) => button(label, () => select(i)));
    const go = button('Drive', drive);
    const undo = button('Undo', () => {
      frames = null;
      hint = '';
      s.gears[s.page] = gear = log().pop();
      show();
    });
    const reset = button('Retry', () => {
      log().length = 0;
      open(0);
    });
    const coach = button('Coach', () => {
      const i = log().findIndex((n, i) => n !== f.route[i]);
      if (i !== -1) {
        hint = 'Undo to move ' + i + ' for the marked route, or keep trying your line.';
        show();
      } else {
        select(f.route[log().length]);
        hint = 'Try ' + commands[gear] + ' · ' + labels[gear] + '. Press Drive.';
        show();
      }
    });
    const film = button('Best run', () => {
      frames = null;
      hint = '';
      watch = watch < 0 ? 0 : -1;
      show();
    });
    const back = button('Back', () => {
      frames = null;
      watch--;
      show();
    });
    const step = button('Step', () => {
      frames = roll(f, r.p, record()[watch++]).frames;
      t = 0;
      show();
    });
    button('Previous', () => open(-1));
    button('Next yard', () => open(1));
    function open(delta) {
      s.page = (s.page + delta + lots.length) % lots.length;
      f = lots[s.page];
      gear = s.gears[s.page];
      watch = -1;
      hint = '';
      frames = null;
      log().length = replay(f, log()).path.length - 1;
      show();
    }
    const keys = {
      g: () => go.click(),
      u: () => undo.click(),
      r: () => reset.click(),
      h: () => coach.click(),
      n: () => open(1),
      j: () => open(-1),
      v: () => film.click(),
      ArrowLeft: () => (watch < 0 ? select((gear + 5) % 6) : back.click()),
      ArrowRight: () => (watch < 0 ? select((gear + 1) % 6) : step.click()),
    };
    commands.forEach((k, n) => (keys[k.toLowerCase()] = () => select(n)));
    hotkeys(keys);
    c.onpointerdown = (e) => {
      const [x, y] = point(e);
      if (y >= 444) select(Math.max(0, Math.min(5, Math.floor((x - 6) / 132))));
      else go.click();
    };
    loop((dt) => {
      if (!frames) return;
      t += dt * 4;
      if (t >= 1) frames = null;
      draw();
    });
    guide(
      'Park the gold trailer. Line up its white axle ring with the green circle within 17 pixels and point its nose along the arrow within 14°. Q/W/E steer forward, A/S/D reverse. The green shadow previews a move. Red means a collision or jackknife. Press G, Drive or tap the yard to commit. A short pull forward helps straighten a sharp bend. Earn three stars at par, two within four extra moves. H coaches, U undoes, R retries, V replays, N/J change yards.',
    );
    for (const [i, a] of s.best.entries()) {
      const run = replay(lots[i], a);
      if (!run.done || run.path.length !== a.length + 1) s.best[i] = [];
    }
    open(0);
  }
  if (typeof module !== 'undefined')
    module.exports = {
      hitch,
      lots,
      commands,
      initial,
      axle,
      advance,
      bodies,
      collision,
      roll,
      parking,
      replay,
      stars,
    };
  else root.Cabinets.games.hitch = hitch;
})(globalThis);
