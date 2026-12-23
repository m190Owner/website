(function (root) {
  'use strict';
  // A pad number is row * 7 + column. Time advances in 30 Hz steps.
  // A jump lasts half a second, with a safe airborne window in the middle.
  const xy = (i) => [80 + 100 * (i % 7), 58 + 82 * Math.floor(i / 7)];
  const trips = [
    ['Parking lot', 31, 3, [24, 17, 10], [31, 17, 3, 24], [], 180, 0, 0, 5],
    ['Drizzle', 30, 4, [23, 18, 11], [30, 16, 4], [], 156, 196, 53, 6],
    ['Last taxi', 33, 0, [25, 15, 2], [33, 24, 14, 0], [19, 22], 150, 171, 30, 12],
    ['Shortcut', 28, 6, [16, 24, 12], [28, 15, 25, 6], [21, 17, 18, 11], 135, 190, 75, 12],
    ['Sea fog', 31, 3, [8, 26, 20], [31, 22, 19, 3], [17, 23, 25, 12], 160, 139, 105, 14],
    ['Overpass', 32, 1, [29, 9, 5], [32, 16, 3, 1], [25, 18, 11, 10], 125, 173, 0, 15],
    ['Orchard', 29, 5, [13, 2, 19], [29, 22, 17, 5], [15, 10, 11, 12, 26], 144, 116, 45, 15],
    ['Headlights', 31, 0, [23, 33, 13], [31, 24, 20, 0], [30, 25, 19, 10, 11], 115, 135, 70, 16],
    ['Rush hour', 28, 4, [1, 12, 26], [28, 15, 3, 4], [9, 10, 11, 18, 24, 30], 113, 120, 36, 16],
    ['Flash flood', 34, 2, [7, 24, 6], [34, 17, 2], [26, 18, 11, 10, 22, 23], 111, 129, 94, 17],
    ['Tail lights', 30, 6, [0, 33, 10], [30, 15, 4, 6], [22, 23, 24, 25, 11, 12, 19], 104, 118, 59, 19],
    ['Daybreak', 31, 3, [14, 20, 17], [31, 3], [16, 18, 10, 23, 25, 8, 12], 105, 97, 32, 19],
  ].map(([name, start, home, flies, leaves, blocks, left, right, offset, par]) => ({
    name,
    start,
    home,
    flies,
    leaves,
    blocks,
    left,
    right,
    offset,
    par,
  }));
  function blades(f, t) {
    return [f.left, f.right].flatMap((period, i) => {
      if (!period) return [];
      const a = (i ? -1 : 1) * 1.13 * Math.cos((Math.PI * 2 * (t + (i ? f.offset : 0))) / period);
      const x = i ? 530 : 230,
        y = 474;
      return [[x, y, x + 402 * Math.sin(a), y - 402 * Math.cos(a)]];
    });
  }
  function contact([x, y], [a, b, c, d]) {
    const u = c - a,
      v = d - b,
      k = Math.min(1, Math.max(0, ((x - a) * u + (y - b) * v) / (u * u + v * v)));
    return (x - a - k * u) ** 2 + (y - b - k * v) ** 2 <= 24 ** 2;
  }
  function target(f, i, d) {
    if (!Number.isInteger(d) || d < 0 || d > 4) return -1;
    const j = i + [-7, 1, 7, -1, 0][d];
    return j < 0 ||
      j > 34 ||
      f.blocks.includes(j) ||
      ((d === 1 || d === 3) && Math.floor(i / 7) !== Math.floor(j / 7))
      ? -1
      : j;
  }
  const start = (f) => ({ pos: f.start, to: f.start, t: 0, jump: 0, bugs: 0, hit: false });
  function place(r) {
    const [x, y] = xy(r.pos),
      [a, b] = xy(r.to),
      p = r.jump / 15;
    return [x + (a - x) * p, y + (b - y) * p];
  }
  const won = (f, r) => !r.hit && r.bugs === 7 && r.pos === f.home && !r.jump;
  function launch(f, r, d) {
    const to = target(f, r.pos, d);
    if (r.hit || won(f, r) || r.jump || to < 0) return false;
    r.to = to;
    r.jump = 1;
    return true;
  }
  function tick(f, r) {
    if (r.hit || won(f, r)) return;
    r.t++;
    if (r.jump && ++r.jump === 16) {
      r.pos = r.to;
      r.jump = 0;
      const i = f.flies.indexOf(r.pos);
      if (i >= 0) r.bugs |= 1 << i;
    }
    const land = r.jump > 8 ? r.to : r.pos;
    if ((r.jump < 5 || r.jump > 11) && !f.leaves.includes(land)) {
      const p = place(r);
      r.hit = blades(f, r.t).some((b) => contact(p, b));
    }
    if (r.t >= 27000 && !won(f, r)) r.hit = true;
  }
  function forecast(f, r, d) {
    const a = { ...r };
    if (!launch(f, a, d)) return null;
    for (let i = 0; i < 15; i++) tick(f, a);
    return !a.hit;
  }
  function wipers(u) {
    const { s, score, metrics, loop, canvas, guide, button, hotkeys, say } = u;
    const { c, ctx, point, rect, line, dot, text } = canvas('Jump between windshield wipers', 760, 470);
    const ink = '#11132a',
      blue = '#54cfee',
      mint = '#b5fa76',
      red = '#ff796c',
      gold = '#ffcc49',
      white = '#fffced';
    let f,
      r,
      paused = true,
      queue = -1,
      carry = 0,
      burst = 0;
    const stars = (i, t) =>
      t ? 1 + Number(t <= trips[i].par * 45) + Number(t <= trips[i].par * 30) : 0;
    const total = () => s.best.reduce((sum, t, i) => sum + stars(i, t), 0);
    const count = () => [1, 2, 4].filter((x) => x & r.bugs).length;
    const clock = (t) => (t / 30).toFixed(2) + 's';
    const dead = () => r.hit || won(f, r);
    function paint() {
      const g = ctx.createLinearGradient(0, 0, 0, 470);
      g.addColorStop(0, '#314674');
      g.addColorStop(1, '#101830');
      rect(0, 0, 760, 470, g);
      for (let i = 0; i < 16; i++) {
        const h = 170 + ((i * 91) % 137);
        rect(48 * i, h, 44, 440 - h, '#18233d');
        for (let j = 0; j < 10; j++)
          rect(
            48 * i + 7 + (j % 3) * 11,
            h + 10 + Math.floor(j / 3) * 21,
            6,
            12,
            (i * j) % 5 ? '#ffdc7536' : '#ffdc7566',
          );
      }
      for (let i = 0; i < 145; i++) {
        const x = (i * 83 - ((r.t * 2) % 760) + 760) % 760,
          y = (i * 37 + r.t * 5) % 470;
        line(x + 6, y - 15, x, y, '#ccecff44', 2);
      }
      for (let i = 0; i < 35; i++) {
        const [x, y] = xy(i);
        if (f.blocks.includes(i)) {
          dot(x, y, 31, '#61392e');
          dot(x - 5, y - 11, 14, '#985335');
          dot(x + 19, y + 16, 14, '#79462d');
          text('×', x, y, 34, white);
          continue;
        }
        const safe = f.leaves.includes(i);
        dot(x, y, 34, safe ? '#54cc93' : '#6592ba');
        dot(x, y, 31, safe ? '#126356' : '#172e4b');
        if (safe) line(x - 23, y + 22, x + 22, y - 22, '#54cc93', 6);
        if (i === f.home) {
          rect(x - 30, y - 21, 60, 42, r.bugs === 7 ? gold : ink);
          text('OUT', x, y, 25, r.bugs === 7 ? ink : white);
        }
        const fly = f.flies.indexOf(i);
        if (fly >= 0 && !(r.bugs & (1 << fly))) {
          const bob = y + Math.sin(r.t / 4 + i) * 4;
          dot(x - 11, bob - 9, 10, white);
          dot(x + 11, bob - 9, 10, white);
          dot(x, bob, 12, gold);
          rect(x - 11, bob - 3, 22, 6, ink);
        }
      }
      for (const [a, b, x, y] of blades(f, r.t)) {
        line(a, b, x, y, ink, 20);
        line(a, b, x, y, '#65788d', 10);
        line(a, b, x, y, red, 3);
        dot(x, y, 10, red);
      }
      if (!r.jump && !dead())
        for (let d = 0; d < 4; d++) {
          const safe = forecast(f, r, d);
          if (safe === null) continue;
          const [x, y] = xy(target(f, r.pos, d));
          dot(x + 27, y + 22, 14, ink);
          text(safe ? '✓' : '×', x + 27, y + 22, 23, safe ? mint : red);
        }
      const [x, y] = place(r);
      const scale = 1 + Math.sin((Math.PI * r.jump) / 15) * 0.42;
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(scale, scale);
      for (let d of [-1, 1]) {
        dot(d * 21, 16, 10, '#468c60');
        dot(d * 15, -17, 13, mint);
        dot(d * 15, -17, 10, white);
        dot(d * 15, -18, 6, ink);
      }
      dot(0, 3, 24, r.hit ? red : mint);
      dot(-14, -15, 6, ink);
      dot(14, -15, 6, ink);
      line(-10, 5, 0, 10, ink, 3);
      line(0, 10, 10, 5, ink, 3);
      ctx.restore();
      if (burst > 0)
        for (let i = 0; i < 10; i++)
          dot(
            x + Math.cos(i * 2.51) * (65 - burst * 70),
            y + Math.sin(i * 2.51) * (65 - burst * 70),
            4,
            gold,
          );
      rect(0, 430, 760, 40, ink);
      text(f.name, 14, 451, 24, white, 'left');
      text(
        r.hit
          ? 'WIPED!'
          : won(f, r)
            ? '★'.repeat(stars(s.page, r.t))
            : paused
              ? 'READY'
              : queue >= 0
                ? 'NEXT ' + ['↑', '→', '↓', '←', 'HOP'][queue]
                : clock(r.t),
        380,
        451,
        25,
        gold,
      );
      text('Par ' + f.par + 's', 745, 451, 24, white, 'right');
    }
    function sync(action = 0) {
      const done = won(f, r);
      if (done && (!s.best[s.page] || r.t < s.best[s.page])) s.best[s.page] = r.t;
      pause.textContent = paused ? 'Resume' : 'Pause';
      pause.disabled = dead() || (!r.t && !r.jump);
      speed.textContent = s.slow ? 'Speed ×0.5' : 'Speed ×1';
      moves.forEach((b) => (b.disabled = dead()));
      metrics(
        ['Drive', s.page + 1 + '/12'],
        ['Flies', count() + '/3'],
        ['Time', clock(r.t)],
        ['Best', s.best[s.page] ? clock(s.best[s.page]) : '—'],
      );
      const message = r.hit
        ? 'Wiped! R to try again. Jump in place to dodge.'
        : done
          ? 'Made it in ' + clock(r.t) + ' · ' + stars(s.page, r.t) + '/3 stars. N for next.'
          : paused
            ? r.t
              ? 'Paused. Resume when ready.'
              : 'Hop onto all three flies and reach OUT. Green leaves are safe.'
            : r.bugs === 7
              ? 'All caught! Get to OUT.'
              : '✓ predicts a safe jump now. Stay on leaves to wait out a sweep.';
      say(message);
      c.setAttribute(
        'aria-label',
        f.name +
          '. ' +
          message +
          ' Pad ' +
          (r.pos + 1) +
          (r.bugs === 7
            ? '. All flies caught'
            : '. Flies at ' +
              f.flies
                .filter((_, i) => !(r.bugs & (1 << i)))
                .map((i) => i + 1)
                .join(', ')) +
          '. Exit ' +
          (f.home + 1),
      );
      score(total(), action);
    }
    function hop(d) {
      if (dead()) return;
      if (r.jump) {
        queue = d;
        paused = false;
        sync();
        return;
      }
      if (!launch(f, r, d)) {
        say('Mud or edge. Try another direction.');
        return;
      }
      paused = false;
      sync(1);
      paint();
    }
    const moves = ['↑ Up', '→ Right', '↓ Down', '← Left', 'Hop in place'].map((name, i) =>
      button(name, () => hop(i)),
    );
    const pause = button('Pause', () => {
      paused = !paused;
      sync();
      paint();
    });
    const speed = button('Speed', () => {
      s.slow = !s.slow;
      sync();
    });
    button('Retry', () => open(0, true));
    button('Previous', () => open(-1));
    button('Next drive', () => open(1));
    function open(d, reset = false) {
      s.page = (s.page + d + trips.length) % trips.length;
      f = trips[s.page];
      if (reset || !s.runs[s.page]) s.runs[s.page] = start(f);
      r = s.runs[s.page];
      if (
        f.blocks.includes(r.pos) ||
        (r.jump && ![0, 1, 2, 3, 4].some((i) => target(f, r.pos, i) === r.to)) ||
        (!r.jump && r.to !== r.pos)
      )
        r = s.runs[s.page] = start(f);
      paused = true;
      queue = -1;
      carry = burst = 0;
      sync();
      paint();
    }
    hotkeys({
      w: () => hop(0),
      ArrowUp: () => hop(0),
      d: () => hop(1),
      ArrowRight: () => hop(1),
      s: () => hop(2),
      ArrowDown: () => hop(2),
      a: () => hop(3),
      ArrowLeft: () => hop(3),
      e: () => hop(4),
      ' ': () => hop(4),
      p: () => pause.click(),
      f: () => speed.click(),
      n: () => open(1),
      j: () => open(-1),
      r: () => open(0, true),
    });
    c.onpointerdown = (e) => {
      const [x, y] = point(e),
        [a, b] = xy(r.to),
        dx = x - a,
        dy = y - b;
      if (y > 430) return;
      hop(
        Math.max(Math.abs(dx), Math.abs(dy)) < 40
          ? 4
          : Math.abs(dx) > Math.abs(dy)
            ? dx > 0
              ? 1
              : 3
            : dy > 0
              ? 2
              : 0,
      );
    };
    document.addEventListener('visibilitychange', () => {
      if (document.hidden && !dead() && !paused) {
        paused = true;
        sync();
        paint();
      }
    });
    loop((dt) => {
      if (paused || dead()) return;
      carry += dt * (s.slow ? 15 : 30);
      let moved = false;
      while (carry >= 1 && !dead()) {
        carry--;
        moved = true;
        const before = r.bugs,
          air = r.jump;
        tick(f, r);
        burst = before !== r.bugs ? 0.48 : Math.max(0, burst - 1 / 30);
        if (!r.jump && air && queue >= 0 && !dead()) {
          const d = queue;
          queue = -1;
          hop(d);
        }
        if (dead() || (air && !r.jump) || r.t % 6 === 0) sync();
      }
      if (moved) paint();
    });
    guide(
      'Use arrows, WASD or tap toward a pad. E or tap yourself to hop in place. Blades hit on takeoff and landing. A tick predicts a safe landing if you jump now. Green leaves protect you while resting. Brown mud blocks jumps. Queue one move in the air. P pauses, F slows time, R retries and N/J change drives. Finish at par for three stars or within 1½ times par for two. The drive ends after 15 game minutes.',
    );
    open(0);
  }
  if (typeof module !== 'undefined')
    module.exports = {
      wipers,
      trips,
      target,
      start,
      tick,
      launch,
      won,
      forecast,
      place,
      blades,
      contact,
    };
  else root.Cabinets.games.wipers = wipers;
})(globalThis);
