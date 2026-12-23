(function (root) {
  'use strict';
  // Packed ground stays packed. A pond consumes enough snow to freeze
  // permanently. A snowball always keeps at least its one-unit core.
  const dirs = ['Up', 'Right', 'Down', 'Left'];
  function field([name, rows, goal, par]) {
    const grid = rows.join(''),
      w = rows[0].length;
    const spots = [...grid].map((c, i) => ('*23'.includes(c) ? i : -1)).filter((i) => i >= 0);
    return {
      name,
      grid,
      w,
      goal,
      par,
      spots,
      flag: grid.indexOf('F'),
      start: { pos: grid.indexOf('S'), mass: 1, used: 0, done: false },
    };
  }
  function step(f, r, d) {
    if (r.done || !Number.isInteger(d) || d < 0 || d > 3) return null;
    const pos = r.pos + [-f.w, 1, f.w, -1][d],
      ch = f.grid[pos];
    if (!ch || ch === '#' || (d % 2 && Math.floor(pos / f.w) !== Math.floor(r.pos / f.w))) return null;
    if (ch === '|' && r.mass > 2) return null;
    let { mass, used } = r;
    const bit = f.spots.indexOf(pos);
    if (bit !== -1 && !(used & (1 << bit))) {
      if (ch === '*') mass++;
      else mass -= Number(ch);
      if (mass < 1) return null;
      used |= 1 << bit;
    }
    return { pos, mass, used, done: pos === f.flag && mass === f.goal };
  }
  function replay(f, log) {
    let r = f.start,
      count = 0;
    for (const d of log) {
      const a = step(f, r, d);
      if (!a) break;
      r = a;
      count++;
    }
    return { ...r, count };
  }
  function solve(f, start = f.start) {
    const q = [{ r: start, path: [] }],
      seen = new Set();
    for (let i = 0; i < q.length; i++) {
      const { r, path } = q[i];
      if (r.done) return path;
      const key = r.used * f.grid.length + r.pos;
      if (seen.has(key)) continue;
      seen.add(key);
      for (let d = 0; d < 4; d++) {
        const a = step(f, r, d);
        if (a) q.push({ r: a, path: path.concat(d) });
      }
    }
    return null;
  }

  const fields = [
    ['Pebble', ['##..##', 'S**2.F', '##..##'], 1, 5],
    ['Postern', ['*.|..F', 'S.#2##', '**....'], 1, 6],
    ['Snowbank', ['S.*#..', '##.#*F', '**.2..'], 2, 10],
    ['Pine lane', ['S...|.*', '.##*##.', '*.*3*#.', '..#..2F'], 1, 13],
    ['Fork', ['S.*.#.', '*##2*F', '..*##.', '#*..3.'], 3, 14],
    ['Drawbridge', ['S.*#*F', '*##2#*', '..2..*', '*.*###'], 2, 17],
    ['Stargazer', ['*..|.2F', '.##**#.', '.*3#2.*', '|##*##.', 'S*.*...'], 6, 18],
    ['Thaw', ['S**##*F', '.#.*.#3', '*2#|**.', '**#3##.', '..2*.2*'], 1, 18],
    ['Bluebells', ['F..|#**', '##2*##.', '..*.3..', '.#|##*#', 'S*.*..*'], 4, 22],
    ['Three lakes', ['S**#.*F', '.#.|.#.', '3.*#2#*', '*#.#..*', '.*.2*##'], 1, 22],
    ['Hollows', ['S*#*.2F', '.*.*##*', '|#2#...', '..*.2.*'], 6, 24],
    ['Driftwood', ['.*#..*F', '*#2*#2#', '..*3..*', '.#*.##|', 'S|..*..'], 6, 24],
    ['The ridge', ['S|**#*F', '.#..2#.', '*##.#*.', '...3.#|', '*.#**..'], 1, 28],
    ['Narrows', ['*.2..#F', '.#*#.#*', '.|.*3..', '*###|##', 'S...*.*'], 1, 30],
  ].map(field);
  function stars(f, log) {
    const a = replay(f, log);
    return a.done ? 1 + Number(a.count <= f.par + 4) + Number(a.count <= f.par) : 0;
  }
  function snowroll(u) {
    const { s, canvas, button, metrics, say, guide, hotkeys, score, loop } = u;
    const { ctx, c, rect, line, text, dot, point } = canvas(
      'Roll a snowball to a numbered flag',
      840,
      466,
    );
    const ink = '#14203c',
      navy = '#213760',
      blue = '#54c6ee',
      white = '#fffbeb',
      gold = '#ffcc5e',
      mint = '#86ecba',
      rose = '#ff8980';
    let f,
      r,
      review = -1,
      tip = -1,
      note = '',
      anim = null;
    const log = () => s.logs[s.page],
      record = () => s.best[s.page],
      size = 82;
    const at = (i) => [
      310 + ((i % f.w) - (f.w - 1) / 2) * size,
      233 + (Math.floor(i / f.w) - (f.grid.length / f.w - 1) / 2) * size,
    ];
    function fir(x, y) {
      rect(x - 5, y + 5, 10, 24, '#96613d');
      for (let i = 0; i < 3; i++) {
        const w = 28 - 6 * i,
          a = y + 17 - 14 * i;
        ctx.beginPath();
        ctx.moveTo(x - w, a);
        ctx.lineTo(x + w, a);
        ctx.lineTo(x, a - 28);
        ctx.closePath();
        ctx.fillStyle = ['#175266', '#23867a', '#b9efd5'][i];
        ctx.fill();
      }
    }
    function draw() {
      rect(0, 0, 840, 466, ink);
      for (let i = 0; i < 190; i++) dot((i * 317) % 838, (i * 73) % 464, (i % 3) + 1, '#ffffff44');
      for (let i = 0; i < f.grid.length; i++) {
        const [x, y] = at(i),
          ch = f.grid[i],
          k = f.spots.indexOf(i),
          used = k >= 0 && r.used & (1 << k);
        rect(x - 40, y - 40, 80, 80, ch === '#' ? '#183552' : used ? '#6c9ab7' : '#38567a');
        if (ch === '#') fir(x, y);
        if (ch === '*' && !used) {
          for (let a = 0; a < 3; a++) {
            const dx = Math.cos((a * Math.PI) / 3) * 24,
              dy = Math.sin((a * Math.PI) / 3) * 24;
            line(x - dx, y - dy, x + dx, y + dy, white, 5);
          }
          dot(x, y, 11, white);
        }
        if (ch === '2' || ch === '3') {
          if (!used) {
            rect(x - 38, y - 38, 76, 76, '#1857a1');
            for (let j = 0; j < 4; j++) line(x - 32, y - 24 + j * 16, x + 32, y - 24 + j * 16, blue, 3);
            dot(x, y, 23, ink);
            text('−' + ch, x, y + 1, 25, white);
          } else
            for (let j = -22; j <= 22; j += 22) line(x + j - 7, y + 18, x + j + 7, y - 18, '#bffaff', 5);
        }
        if (ch === '|') {
          for (const d of [-1, 1]) {
            rect(x + d * 29 - 5, y - 31, 10, 63, gold);
            rect(x + d * 29 - 5, y - 17, 10, 12, ink);
          }
          text('≤2', x, y, 24, gold);
        }
        if (ch === 'F') {
          rect(x - 32, y - 33, 64, 66, mint);
          rect(x - 27, y - 28, 54, 56, ink);
          text(f.goal, x, y + 1, 33, mint);
        }
      }
      if (tip >= 0) {
        const a = step(f, r, tip),
          [x, y] = at(a.pos);
        for (const d of [-1, 1]) {
          line(x - 37, y - 37 * d, x + 37, y - 37 * d, gold, 6);
          line(x - 37 * d, y - 37, x - 37 * d, y + 37, gold, 6);
        }
      }
      let [x, y] = at(r.pos);
      if (anim) {
        const [a, b] = at(anim.from);
        x = a + (x - a) * anim.t;
        y = b + (y - b) * anim.t;
      }
      const radius = 15 + Math.min(17, r.mass * 3);
      dot(x + 3, y + 5, radius + 2, ink);
      dot(x, y, radius, white);
      dot(x + radius * 0.4, y - radius * 0.4, 4, '#9addf2');
      text(r.mass, x, y + 2, 25, ink);
      rect(621, 15, 205, 436, navy);
      text(f.name, 724, 47, 24, white);
      text('Goal ' + f.goal, 724, 93, 32, mint);
      text('✳  +1', 724, 145, 25, white);
      text('≈  −2 / −3', 724, 185, 23, blue);
      text('Gate ≤2', 724, 225, 23, gold);
      for (let i = 0; i < 4; i++) {
        const [cx, cy] = pads[i],
          valid = step(f, r, i);
        rect(cx - 30, cy - 30, 60, 60, tip === i ? gold : valid ? mint : ink);
        text(['↑', '→', '↓', '←'][i], cx, cy, 34, valid ? ink : navy);
      }
      text(
        r.done ? '★'.repeat(stars(f, review < 0 ? log() : record())) : String(r.mass),
        724,
        346,
        r.done ? 16 : 24,
        white,
      );
    }
    function show(actions = 0) {
      const past = review >= 0,
        path = past ? record().slice(0, review) : log();
      r = replay(f, path);
      if (r.done && !past && (!record().length || r.count < record().length))
        s.best[s.page] = log().slice();
      const locked = past || r.done || r.count >= 80;
      buttons.forEach((b, i) => (b.disabled = locked || !step(f, r, i)));
      undo.disabled = retry.disabled = past || !log().length;
      hint.disabled = locked;
      film.textContent = past ? 'Return' : 'Best roll';
      film.disabled = !record().length;
      stepper.hidden = back.hidden = !past;
      stepper.disabled = !past || review >= record().length;
      back.disabled = review <= 0;
      metrics(
        ['Trail', s.page + 1 + '/14'],
        ['Mass', r.mass],
        ['Goal', f.goal],
        ['Rolls', r.count + ' / ' + f.par],
      );
      const status = past
        ? 'Best roll · step through with ← and →.'
        : r.done
          ? 'Perfect size! ' + stars(f, path) + '/3 stars. N for the next trail.'
          : locked
            ? 'Out of rolls. Undo or retry.'
            : note ||
              (r.pos === f.flag
                ? 'Wrong size. Leave the flag and adjust your mass.'
                : r.mass > f.goal
                  ? 'Cross a new pond to shed snow.'
                  : 'Roll over snowflakes to grow. Keep at least one unit.');
      say(status);
      c.setAttribute(
        'aria-label',
        f.name +
          '. Row ' +
          (Math.floor(r.pos / f.w) + 1) +
          ', column ' +
          ((r.pos % f.w) + 1) +
          '. ' +
          status +
          ' ' +
          dirs.map((name, d) => name + ' ' + (step(f, r, d)?.mass ?? 'blocked')).join('. '),
      );
      draw();
      score(
        s.best.reduce((sum, a, i) => sum + stars(fields[i], a), 0),
        actions,
      );
    }
    function go(d) {
      if (review >= 0 || r.done || r.count >= 80) return;
      if (!step(f, r, d)) {
        note = 'Blocked. Keep one unit after a pond. Gates allow mass 1 or 2.';
        show();
        return;
      }
      anim = { t: 0, from: r.pos };
      log().push(d);
      tip = -1;
      note = '';
      show(1);
    }
    const pads = [
      [724, 281],
      [790, 346],
      [724, 411],
      [658, 346],
    ];
    const buttons = dirs.map((name, i) => button(['↑', '→', '↓', '←'][i] + ' ' + name, () => go(i)));
    const undo = button('Undo', () => {
      log().pop();
      open(0);
    });
    const retry = button('Retry', () => {
      log().length = 0;
      open(0);
    });
    const hint = button('Hint', () => {
      const route = solve(f, r);
      tip = route?.[0] ?? -1;
      note = route
        ? 'Go ' + dirs[tip].toLowerCase() + '. Shortest route from here takes ' + route.length + ' more.'
        : 'No path to the right size. Undo to try a different route.';
      show();
    });
    const film = button('Best roll', () => {
      review = review < 0 ? 0 : -1;
      anim = null;
      tip = -1;
      note = '';
      show();
    });
    const back = button('Back', () => {
        review--;
        anim = null;
        show();
      }),
      stepper = button('Step', () => {
        anim = { t: 0, from: r.pos };
        review++;
        show();
      });
    button('Previous', () => open(-1));
    button('Next trail', () => open(1));
    function open(d) {
      s.page = (s.page + d + 14) % 14;
      f = fields[s.page];
      review = tip = -1;
      anim = null;
      note = '';
      log().length = replay(f, log()).count;
      show();
    }
    hotkeys({
      ArrowLeft: () => (review < 0 ? go(3) : back.click()),
      ArrowRight: () => (review < 0 ? go(1) : stepper.click()),
      ArrowUp: () => go(0),
      ArrowDown: () => go(2),
      w: () => go(0),
      d: () => go(1),
      s: () => go(2),
      a: () => go(3),
      u: () => undo.click(),
      r: () => retry.click(),
      n: () => open(1),
      j: () => open(-1),
      v: () => film.click(),
      h: () => hint.click(),
    });
    c.onpointerdown = (e) => {
      const [x, y] = point(e);
      if (x >= 621) {
        const k = pads.findIndex(([a, b]) => Math.max(Math.abs(a - x), Math.abs(b - y)) <= 32);
        if (k >= 0) go(k);
      } else {
        const [a, b] = at(r.pos),
          dx = x - a,
          dy = y - b;
        if (Math.max(Math.abs(dx), Math.abs(dy)) > 32)
          go(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 1 : 3) : dy > 0 ? 2 : 0);
      }
    };
    loop((dt) => {
      if (anim) {
        anim.t += dt * 7;
        if (anim.t >= 1) anim = null;
        draw();
      }
    });
    guide(
      'Reach the green tile at its exact mass. Each flake adds one once. A pond freezes on first crossing and costs 2 or 3. Keep at least one unit. Gold gates only fit mass 1 or 2. Use arrows, WASD or tap a direction. Beat or match par for three stars, finish within four extra rolls for two. U undoes, H hints, R retries, V replays and N/J change trails.',
    );
    s.best.forEach((a, i) => {
      const z = replay(fields[i], a);
      if (!z.done || z.count !== a.length) s.best[i] = [];
    });
    open(0);
  }
  if (typeof module !== 'undefined')
    module.exports = { snowroll, fields, step, replay, solve, field, stars };
  else root.Cabinets.games.snowroll = snowroll;
})(globalThis);
