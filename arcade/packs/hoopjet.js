(function (root) {
  'use strict';
  // Each valve stroke runs for a quarter second in twelve fixed substeps.
  // Rings must descend over the tip of an open post.
  const tanks = [
    ['Plunge', 350, [350], 0, []],
    ['Crosswind', 230, [505], 1, []],
    ['Rebound', 560, [160], -1, [[355, 235]]],
    ['Twins', 355, [210, 505], 0, []],
    ['Lagoon', 122, [282, 562], 1, [[411, 209]]],
    [
      'Kelp',
      430,
      [540, 135],
      -1,
      [
        [271, 249],
        [417, 134],
      ],
    ],
    [
      'The reef',
      322,
      [130, 370, 580],
      0,
      [
        [245, 195],
        [483, 240],
      ],
    ],
    [
      'Surge',
      553,
      [568, 339, 111],
      -1.25,
      [
        [488, 268],
        [215, 142],
      ],
    ],
    [
      'Bubble tea',
      190,
      [167, 551, 329],
      1.25,
      [
        [370, 208],
        [259, 307],
        [494, 139],
      ],
    ],
    [
      'Cavern',
      405,
      [605, 314, 97],
      -0.75,
      [
        [198, 248],
        [473, 242],
        [310, 106],
      ],
    ],
    [
      'Deep blue',
      338,
      [247, 584, 115, 446],
      1,
      [
        [340, 215],
        [530, 139],
        [172, 278],
      ],
    ],
    [
      'Riptide',
      612,
      [101, 425, 244, 594],
      -1.5,
      [
        [185, 156],
        [328, 268],
        [475, 163],
        [555, 280],
      ],
    ],
  ].map(([name, x, pegs, tide, rocks]) => ({ name, x, pegs, tide, rocks }));
  function start(f) {
    return { x: f.x, y: 316, vx: 0, vy: 0, filled: 0, t: 0, jets: 0 };
  }
  const full = (f, a) => a.filled === (1 << f.pegs.length) - 1;
  function motion(f, r, d, frames) {
    if (full(f, r) || r.t >= 120 || !Number.isInteger(d) || d < 0 || d > 3) return null;
    let { x, y, vx, vy, filled, t, jets } = r;
    if (d) {
      vx += d === 1 ? 30 : d === 2 ? -30 : 0;
      vy = Math.max(-77, Math.min(0, vy) - (d === 3 ? 69 : 51));
      jets += d === 3 ? 2 : 1;
    }
    const dt = 1 / 12;
    let caught = false;
    for (let k = 0; k < 12; k++) {
      if (!caught) {
        const old = y;
        vx += (f.tide * 4 * Math.sin(y / 60) - 0.32 * vx) * dt;
        vy += (19 - 0.19 * vy) * dt;
        x += vx * dt;
        y += vy * dt;
        if (x < 47 || x > 653) {
          x = Math.max(47, Math.min(653, x));
          vx *= -0.78;
        }
        if (y < 48) {
          y = 48;
          vy *= -0.65;
        }
        if (y > 340) {
          y = 340;
          vy = 0;
          vx *= 0.85;
        }
        for (const [a, b] of f.rocks) {
          const dx = x - a,
            dy = y - b,
            l = Math.hypot(dx, dy);
          if (l >= 47 || !l) continue;
          const impact = (vx * dx + vy * dy) / l;
          x = a + (47 * dx) / l;
          y = b + (47 * dy) / l;
          if (impact < 0) {
            vx -= (1.8 * impact * dx) / l;
            vy -= (1.8 * impact * dy) / l;
          }
        }
        if (old < 285 && y >= 285 && vy > 0)
          for (const [i, px] of f.pegs.entries()) {
            if (filled & (1 << i) || Math.abs(x - px) > 24) continue;
            filled |= 1 << i;
            caught = true;
            x = px;
            y = 286;
            break;
          }
      } else y = Math.min(334, y + 6);
      if (frames) frames.push({ x, y, vx, vy, filled, t, jets });
    }
    if (caught && !full(f, { filled })) {
      x = f.x;
      y = 316;
      vx = vy = 0;
    }
    return { x, y, vx, vy, filled, t: t + 1, jets };
  }
  function replay(f, log) {
    let a = start(f);
    for (const d of log) {
      const b = motion(f, a, d);
      if (!b) break;
      a = b;
    }
    return a;
  }
  const par = [3, 8, 8, 6, 10, 11, 13, 15, 14, 16, 13, 22];
  function stars(f, a) {
    const p = par[tanks.indexOf(f)];
    return !full(f, a) ? 0 : 1 + Number(a.jets <= p + 5) + Number(a.jets <= p);
  }
  function hoopjet(u) {
    const { s, metrics, button, canvas, score, say, loop, guide, hotkeys } = u;
    const { ctx, c, point, rect, line, dot, text } = canvas('A water toy with two pumps', 700, 460);
    const ink = '#10223e',
      mint = '#6bf5c8',
      gold = '#ffda5a',
      pink = '#ff7598',
      white = '#f4fdff';
    const log = () => s.logs[s.page],
      record = () => s.best[s.page];
    let f,
      a,
      auto = false,
      film = -1,
      queue = -1,
      dtick = 0,
      frames = [],
      last = 0,
      mode = 0;
    const over = () => full(f, a) || a.t >= 120;
    const count = (a) => f.pegs.filter((_, i) => a.filled & (1 << i)).length;
    function hoop(x, y, col) {
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(1, 0.36);
      dot(0, 0, 35, ink);
      dot(0, 0, 32, col);
      dot(0, 0, 24, '#235f85');
      line(-16, -25, 4, -27, white, 5);
      ctx.restore();
    }
    function paint() {
      const z = frames.length ? frames[Math.min(11, Math.floor(dtick * 12))] : a;
      const g = ctx.createLinearGradient(0, 0, 0, 370);
      g.addColorStop(0, '#237b9d');
      g.addColorStop(1, '#132448');
      rect(0, 0, 700, 460, ink);
      rect(10, 10, 680, 348, g);
      for (let i = 0; i < 70; i++) {
        const x = 18 + ((i * 239) % 661),
          y = 26 + ((i * 83) % 310);
        dot(x, y, 2 + (i % 5), '#adf4fc44');
        dot(x + 1, y - 2, 2, '#f7fdff66');
      }
      for (let i = 0; i < 15; i++) {
        const x = 17 + ((i * 199) % 660);
        line(x, 357, x + 8, 324 + (i % 5) * 6, '#2c8d87', 7);
        line(x + 5, 340, x - 7, 331, '#2c8d87', 7);
      }
      if (f.tide)
        for (let j = 0; j < 3; j++) {
          const y = 95 + j * 91,
            d = Math.sign(f.tide * Math.sin(y / 60));
          for (let x = 100; x < 660; x += 175)
            for (const sign of [-1, 1]) line(x - d * 14, y + sign * 9, x, y, '#acdeef66', 4);
        }
      for (const [x, y] of f.rocks) {
        dot(x, y, 29, '#462958');
        dot(x - 1, y - 2, 25, pink);
        dot(x - 5, y - 6, 18, '#af466d');
        dot(x - 11, y - 13, 6, white);
      }
      if (frames.length && last)
        for (const d of [-1, 1]) {
          if (last !== 3 && last !== (d < 0 ? 1 : 2)) continue;
          const x = 350 + 212 * d;
          for (let i = 0; i < 16; i++) {
            const t = (dtick * 1.5 + i / 16) % 1;
            dot(
              x - d * t * 95 + Math.sin(i * 3.1 + t * 6) * 16,
              349 - t * 149,
              3 + (i % 5),
              '#bcfaffc9',
            );
          }
        }
      if (!over() && s.preview && film < 0 && !frames.length) {
        let q = a;
        for (let i = 0; i < 7; i++) {
          const trail = [];
          q = motion(f, q, i ? 0 : mode, trail);
          if (!q) break;
          for (let j = 3; j < 12; j += 4) dot(trail[j].x, trail[j].y, 3.5, white);
          if (q.filled !== a.filled) break;
        }
      }
      for (const [i, x] of f.pegs.entries()) {
        const caught = z.filled & (1 << i);
        rect(x - 6, 285, 12, 67, caught ? mint : white);
        dot(x, 285, 6, caught ? mint : white);
        rect(x - 25, 346, 50, 9, '#81d7ea');
        if (caught) {
          hoop(x, 334, mint);
          text('✓', x, 262, 23, mint);
        } else text('↓', x, 258, 26, white);
      }
      if (frames.length ? z.filled === frames[0].filled && !full(f, z) : !full(f, z))
        hoop(z.x, z.y, gold);
      rect(11, 10, 678, 38, '#112647df');
      text(f.name, 22, 30, 22, white, 'left');
      text(
        film >= 0
          ? 'REPLAY'
          : full(f, a)
            ? '★'.repeat(stars(f, a))
            : auto
              ? 'FLOW'
              : over()
                ? 'TIME'
                : 'STEP',
        350,
        30,
        24,
        gold,
      );
      text('Par ' + par[s.page], 672, 30, 23, mint, 'right');
      for (let i = 0; i < 4; i++) {
        const d = [1, 3, 2, 0][i],
          x = 10 + i * 172;
        rect(x, 374, 164, 72, queue === d ? white : mode === d ? gold : '#31577b');
        text(
          ['Drift', 'Jet ↗', 'Jet ↖', 'Both ↑'][d],
          x + 82,
          411,
          28,
          queue === d || mode === d ? ink : white,
        );
      }
    }
    function show(action = 0) {
      const done = full(f, a),
        old = replay(f, record());
      if (
        done &&
        film < 0 &&
        (!record().length || a.jets < old.jets || (a.jets === old.jets && a.t < old.t))
      )
        s.best[s.page] = log().slice();
      if (over()) auto = false;
      const locked = film >= 0 || over();
      controls.forEach((b) => (b.disabled = locked));
      flow.textContent = auto ? 'Pause flow' : 'Start flow';
      flow.disabled = locked;
      aim.disabled = locked || auto;
      ghost.textContent = s.preview ? 'Path on' : 'Path off';
      watch.textContent = film >= 0 ? 'Return' : 'Best run';
      watch.disabled = !record().length;
      undo.disabled = reset.disabled = film >= 0 || !log().length;
      metrics(
        ['Tank', s.page + 1 + '/12'],
        ['Pegs', count(a) + '/' + f.pegs.length],
        ['Jets', a.jets + ' / ' + par[s.page]],
        ['Ticks', a.t + '/120'],
      );
      const msg =
        film >= 0
          ? 'Best run · ' + film + ' of ' + record().length + '. Return to resume.'
          : done
            ? 'All pegs caught! ' + stars(f, a) + '/3 stars. N for next tank.'
            : over()
              ? 'Time is up. Undo or retry.'
              : auto
                ? 'Tap a jet to fire on the next tick. P to pause.'
                : !s.page && !log().length && !mode
                  ? 'Try Both ↑, then Drift until the ring drops onto the peg.'
                  : s.preview
                    ? !mode
                      ? 'Dots show where the ring will drift. H previews a jet.'
                      : 'Dots predict ' +
                        ['drifting', 'a right pulse', 'a left pulse', 'a double pulse'][mode] +
                        ' followed by drift.'
                    : 'Drop the ring over a white peg from above.';
      say(msg);
      c.setAttribute(
        'aria-label',
        msg +
          ' Ring ' +
          Math.round(a.x) +
          ', ' +
          Math.round(a.y) +
          '. Open pegs · ' +
          (f.pegs.filter((_, i) => !(a.filled & (1 << i))).join(', ') || 'none'),
      );
      paint();
      score(
        s.best.reduce((sum, row, i) => sum + stars(tanks[i], replay(tanks[i], row)), 0),
        action,
      );
    }
    function pulse(d) {
      if (over()) return;
      frames = [];
      last = d;
      dtick = 0;
      a = motion(f, a, d, frames);
      if (film < 0) log().push(d);
      else film++;
      queue = -1;
      mode = 0;
      show(film < 0 ? 1 : 0);
    }
    function choose(d) {
      if (film >= 0 || over()) return;
      if (auto) {
        queue = d;
        paint();
      } else pulse(d);
    }
    const controls = [1, 3, 2, 0].map((d) =>
      button(['Drift', 'Jet ↗', 'Jet ↖', 'Both ↑'][d], () => choose(d)),
    );
    const flow = button('Start flow', () => {
      auto = !auto;
      queue = -1;
      show();
    });
    const ghost = button('Path', () => {
      s.preview = !s.preview;
      show();
    });
    const aim = button('Aim', () => {
      if (over() || auto || film >= 0) return;
      frames = [];
      mode = (mode + 1) % 4;
      s.preview = true;
      show();
    });
    const undo = button('Undo', () => {
      log().pop();
      open(0);
    });
    const reset = button('Retry', () => {
      log().length = 0;
      open(0);
    });
    const watch = button('Best run', () => {
      if (film >= 0) return open(0);
      film = 0;
      auto = false;
      queue = -1;
      a = start(f);
      mode = 0;
      frames = [];
      dtick = 0;
      show();
    });
    button('Previous', () => open(-1));
    button('Next tank', () => open(1));
    function open(d) {
      s.page = (s.page + d + 12) % 12;
      f = tanks[s.page];
      a = replay(f, log());
      log().length = a.t;
      film = queue = -1;
      dtick = mode = 0;
      auto = false;
      frames = [];
      show();
    }
    c.onpointerdown = (e) => {
      const [x, y] = point(e);
      if (y >= 364 && x >= 10 && x < 698) choose([1, 3, 2, 0][Math.floor((x - 10) / 172)]);
      else if (y < 364 && film < 0 && !over() && !auto) {
        frames = [];
        mode = x < 250 ? 2 : x > 450 ? 1 : 3;
        s.preview = true;
        show();
      }
    };
    hotkeys({
      ArrowLeft: () => choose(2),
      ArrowRight: () => choose(1),
      ArrowUp: () => choose(3),
      ArrowDown: () => choose(0),
      a: () => choose(2),
      d: () => choose(1),
      w: () => choose(3),
      s: () => choose(0),
      p: () => flow.click(),
      h: () => aim.click(),
      u: () => undo.click(),
      r: () => reset.click(),
      v: () => watch.click(),
      n: () => open(1),
      j: () => open(-1),
    });
    loop((dt) => {
      if (!frames.length && !auto && !(film >= 0 && film < record().length)) return;
      dtick += dt * 3.2;
      if (dtick >= 1) {
        dtick = 0;
        frames = [];
        if (film >= 0 && film < record().length) pulse(record()[film]);
        else if (auto && !over()) pulse(queue < 0 ? 0 : queue);
      }
      paint();
    });
    document.addEventListener('visibilitychange', () => {
      if (document.hidden && auto) {
        auto = false;
        queue = -1;
        show();
      }
    });
    guide(
      'Land one ring on each white peg by coming down over its tip. Use ← → for diagonal jets, ↑ for both (costs 2) and ↓ to drift free. WASD also works. Pink bumpers rebound. Faint arrows show currents. H cycles forecasts, or tap the water to preview a direction. P starts or pauses continuous flow. Finish within 120 ticks. Meet par for three stars or use up to five extra jets for two. U undoes, R retries, V replays and J/N change tanks.',
    );
    s.best.forEach((row, i) => {
      const f = tanks[i],
        b = replay(f, row);
      if (!full(f, b) || b.t !== row.length) s.best[i] = [];
    });
    open(0);
  }
  if (typeof module !== 'undefined')
    module.exports = { hoopjet, tanks, motion, replay, start, stars, full, par };
  else root.Cabinets.games.hoopjet = hoopjet;
})(globalThis);
