(function (root) {
  'use strict';
  // One beat covers 0.55 seconds of surfing. Height is measured from the
  // bottom of the face. Aim upwards to trade speed for height, dive to accelerate.
  const beaches = [
    ['Shallows', 26, 45, 0, 1, '3L 6L 9H 12H 16M 20L 23M'],
    ['Twin palms', 29, 49, 2, 0, '3M 6H 10M 15L 18L 22H 26L'],
    ['Long wall', 32, 52, 3, 2, '3L 7M 10H 14H 17M 21L 25M 29H'],
    ['Sun dog', 34, 54, 4, 3, '3M 7H 10L 14L 18M 22H 26L 31H'],
    ['Reef road', 36, 55, 4, 4, '4L 7H 11L 15M 18H 22H 25M 29L 33M'],
    ['The cut', 38, 56, 5, 2, '4H 7M 10L 14H 19M 22L 26M 30H 35L'],
    ['Half moon', 40, 58, 5, 1, '3M 6L 9H 13M 17H 22L 26H 30M 34H 37L'],
    ['Backwash', 42, 59, 6, 4, '3L 7H 11M 15L 19H 23L 26H 30L 34M 37H 40M'],
    ['Sandbar', 44, 60, 6, 0, '3H 6M 10H 13L 17H 21L 25M 29H 33L 37H 41M'],
    ['Blue cave', 46, 61, 7, 3, '3L 6H 9L 13M 16H 20L 24M 28H 31L 35H 39M 43L'],
    ['Black rock', 48, 62, 8, 4, '3M 6H 10L 14H 18L 22H 25M 28H 32L 35H 39M 42L 45H'],
    ['King tide', 50, 63, 8, 2, '3L 7H 10L 14H 17M 20L 23H 26M 29L 32H 35L 39H 42M 45L 48H'],
  ].map(([name, end, pace, swell, phase, marks]) => ({
    name,
    end,
    pace,
    swell,
    phase,
    marks: marks.split(' ').map((k) => [parseInt(k), { H: 77, M: 50, L: 23 }[k.at(-1)]]),
  }));
  const clamp = (x, lo, hi) => Math.max(lo, Math.min(hi, x));
  function foam(f, t) {
    return f.pace / 10 + 0.71 + f.swell * 0.26 * Math.sin(0.42 * t + f.phase);
  }
  function hazard(f, t, h) {
    if (t < 4 || t > f.end - 2 || f.marks.some((m) => m[0] === t)) return false;
    const cycle = (t + f.phase) % 10;
    return (f.swell >= 3 && cycle === 0 && h <= 31) || (f.swell >= 5 && cycle === 6 && h >= 69);
  }
  function start() {
    return { t: 0, h: 53, rise: 0, speed: 6, gap: 30, rings: 0, chain: 0, streak: 0, out: '' };
  }
  function surf(f, r, n) {
    if (r.out || r.t >= f.end || !Number.isInteger(n) || n < 0 || n > 2) return null;
    const t = r.t + 1,
      rise = Math.round((n - 1) * 15 + r.rise * 0.32),
      h = r.h + rise;
    const speed = clamp(
      Math.round((r.speed * 0.72 + 1.2 + r.h * 0.012 - rise * 0.164) * 10) / 10,
      2,
      11,
    );
    const gap = Math.min(52, Math.round((r.gap + speed - foam(f, t)) * 10) / 10);
    let out = h < 5 ? 'Caught the flats' : h > 95 ? 'Over the lip' : gap <= 0 ? 'Foam caught up' : '';
    if (!out && hazard(f, t, h)) out = h < 50 ? 'Scraped the reef' : 'Spooked a gull';
    const mark = f.marks.find((m) => m[0] === t);
    const hit = mark && !out && Math.abs(h - mark[1]) <= 12;
    const rings = r.rings + Number(!!hit),
      chain = mark ? (hit ? r.chain + 1 : 0) : r.chain;
    return { t, h, rise, speed, gap, rings, chain, streak: Math.max(chain, r.streak), out };
  }
  function replay(f, log) {
    let r = start();
    for (const d of log) {
      const next = surf(f, r, d);
      if (!next) break;
      r = next;
    }
    return r;
  }
  function stars(f, r) {
    return r.out || r.t !== f.end || r.rings < Math.ceil(f.marks.length * 0.4)
      ? 0
      : 1 + Number(r.rings >= Math.ceil(f.marks.length * 0.7)) + Number(r.rings === f.marks.length);
  }
  function solve(f, r = start()) {
    let q = [{ r, path: [] }],
      required = r.rings;
    for (let j = r.t; j < f.end; j++) {
      const best = new Map();
      if (f.marks.some((m) => m[0] === j + 1)) required++;
      for (const a of q)
        for (let i = 0; i < 3; i++) {
          const s = surf(f, a.r, i);
          if (!s || s.out || s.rings < required) continue;
          const key = [s.h, s.rise, Math.floor(s.speed)].join(',');
          const v = s.gap + 2.55 * s.speed;
          if ((best.get(key)?.v ?? -1) < v) best.set(key, { r: s, v, path: a.path.concat(i) });
        }
      q = Array.from(best.values());
      if (!q.length) return { end: j };
    }
    return q.sort((a, b) => b.v - a.v)[0];
  }
  function swell(u) {
    const { canvas, loop, hotkeys, s, guide, button, score, metrics, say } = u;
    const { c, rect, line, dot, text, ctx, point } = canvas('Surf along an ocean wave', 840, 476);
    const dark = '#102348',
      gold = '#ffcf5b',
      white = '#fff9dc',
      mint = '#72ffd3',
      red = '#ff7369',
      pink = '#fa9c91',
      blue = '#7bdcf7';
    const log = () => s.logs[s.page],
      best = () => s.best[s.page];
    let f,
      r,
      auto = false,
      choice = 1,
      elapsed = 0,
      ghost = [],
      msg = '',
      past = [],
      tip = -1;
    const labels = ['Dive', 'Trim', 'Climb'];
    const x0 = 210,
      y = (h) => 383 - h * 2.93,
      X = (t) => x0 + (t - r.t) * 78;
    function rider(x, y, p, shade) {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(-p.rise / 52);
      if (shade) ctx.globalAlpha = 0.44;
      const col = shade ? white : gold;
      line(-27, 1, 23, 1, dark, 10);
      line(-27, 0, 24, 0, col, 6);
      line(23, 0, 31, -5, col, 5);
      line(-14, -4, 0, -17, dark, 6);
      line(0, -17, 12, -4, dark, 6);
      line(0, -18, -5, -34, red, 12);
      line(-4, -30, -21, -23, dark, 5);
      line(-4, -30, 19, -35, dark, 5);
      dot(-7, -44, 10, dark);
      dot(-3, -42, 7, '#ffba81');
      rect(-15, -51, 19, 5, col);
      ctx.restore();
    }
    function draw() {
      rect(0, 0, 840, 476, pink);
      dot(713, 66, 51, white);
      for (let i = 0; i < 5; i++) rect(650, 58 + i * 10, 120, 3, pink);
      for (let x = 0; x < 840; x += 4) {
        const a = 83 + 5 * Math.sin(x / 81 + r.t * 0.4),
          b = 378 + 5 * Math.sin(x / 73 + r.t * 0.45);
        rect(x, a - 3, 4, 340, white);
        rect(x, a + 5, 4, 330, '#2dabbf');
        rect(x, a + 20, 4, 308, '#157b9b');
        rect(x, 202 + 13 * Math.sin(x / 111), 4, 218, '#185688');
        rect(x, b, 4, 32, '#258cb0');
      }
      for (let i = 0; i < 50; i++) {
        const x = (i * 187 + 840 - ((r.t * 38) % 840)) % 840,
          h = 100 + ((i * 137) % 280);
        line(x, h, x + 22, h - 4, '#ffffff2c', 3);
      }
      const lip = x0 - Math.max(0, r.gap) * 3.6;
      for (let j = 0; j <= 20; j++) {
        const fy = 91 + 15 * j,
          fx = lip - 19 + 10 * Math.sin(j * 9 + r.t) + 12 * Math.cos(j / 4);
        rect(0, fy - 7, Math.max(0, fx), 18, '#a7e7ec');
        dot(fx, fy, 21, white);
        dot(fx - 8, fy + 5, 13, '#aceaf1');
      }
      for (let i = 0; i < 10; i++) {
        const beat = r.t + i,
          x = X(beat);
        if (beat === f.end) {
          for (let j = 0; j < 19; j++) rect(x - 6, 87 + j * 16, 12, 16, j % 2 ? dark : white);
          break;
        }
        if (beat > f.end) break;
        if (i) for (let j = 0; j < 12; j++) rect(x, 97 + j * 25, 2, 9, '#ffffff30');
        if (hazard(f, beat, 0)) {
          rect(x - 27, y(31), 54, 99, '#ff817454');
          for (let j = -1; j < 2; j++) {
            dot(x + 16 * j, 356 + 12 * Math.abs(j), 19, dark);
            dot(x + 16 * j, 349 + 12 * Math.abs(j), 13, '#74516b');
          }
          line(x - 28, y(31), x + 28, y(31), red, 5);
        }
        if (hazard(f, beat, 100)) {
          rect(x - 27, 85, 54, y(69) - 85, '#ff817463');
          for (let k of [-1, 1]) {
            line(x, 135, x + k * 12, 122, white, 6);
            line(x + k * 12, 122, x + k * 24, 120, white, 6);
          }
          line(x - 28, y(69), x + 28, y(69), red, 5);
        }
      }
      for (const [t, h] of f.marks) {
        const x = X(t),
          v = y(h);
        if (x < lip || x > 890) continue;
        const hit = t <= r.t && past[t].rings > past[t - 1].rings;
        const col = t <= r.t ? (hit ? mint : red) : gold;
        ctx.beginPath();
        ctx.ellipse(x, v, 22, 35, 0, 0, Math.PI * 2);
        ctx.strokeStyle = col;
        ctx.lineWidth = 6;
        ctx.stroke();
        text(t, x, v + 1, 21, white);
      }
      for (let i = Math.max(r.t - 2, 1); i <= r.t; i++)
        line(X(i - 1), y(past[i - 1].h), X(i), y(past[i].h), white, 4);
      if (s.shadow && ghost[r.t]) rider(x0 - 35, y(ghost[r.t].h), ghost[r.t], true);
      if (!r.out && r.t < f.end)
        for (let i = 0; i < 3; i++) {
          const p = surf(f, r, i),
            v = y(p.h),
            col = p.out ? red : i === tip ? gold : mint;
          line(x0, y(r.h), X(p.t), v, i === choice ? col : '#dbffff6a', i === choice ? 4 : 2);
          dot(X(p.t), v, i === choice ? 14 : 11, col);
          text(p.out ? '×' : ['↓', '–', '↑'][i], X(p.t), v, 19, dark);
        }
      rider(x0, y(r.h), r, false);
      rect(0, 0, 580, 54, dark);
      text(f.name, 17, 28, 26, white, 'left');
      text('Speed ' + r.speed.toFixed(1), 224, 28, 22, blue, 'left');
      text('Foam ' + foam(f, r.t + 1).toFixed(1), 409, 28, 22, white, 'left');
      rect(0, 399, 840, 77, dark);
      for (let i = 0; i < 3; i++) {
        const x = 8 + i * 278,
          col = i === tip ? gold : i === choice ? mint : '#344b70';
        rect(x, 413, 268, 55, col);
        text(['↓  Dive', '—  Trim', '↑  Climb'][i], x + 134, 442, 27, col === '#344b70' ? white : dark);
      }
      if (auto) rect(0, 400, (840 * elapsed) / 0.55, 6, gold);
      if (r.out || r.t === f.end) {
        rect(245, 186, 385, 83, dark);
        text(r.out || 'Ride complete', 438, 215, 28, r.out ? red : mint);
        text(r.out ? 'U to rewind' : stars(f, r) + ' / 3 stars', 438, 246, 23, white);
      }
    }
    function trace(log) {
      const path = [start()];
      for (const n of log) {
        const next = surf(f, path.at(-1), n);
        if (!next) break;
        path.push(next);
      }
      return path;
    }
    function show(actions = 0) {
      const done = !!r.out || r.t === f.end;
      if (done) auto = false;
      if (stars(f, r)) {
        const before = ghost.at(-1);
        if (!before || r.rings > before.rings || (r.rings === before.rings && r.gap > before.gap)) {
          s.best[s.page] = log().slice();
          ghost = past.slice();
        }
      }
      const total = s.best.reduce(
        (sum, a, i) => sum + (a.length ? stars(beaches[i], replay(beaches[i], a)) : 0),
        0,
      );
      run.textContent = auto ? 'Pause' : 'Ride live';
      run.disabled = hint.disabled = done;
      reset.disabled = undo.disabled = !r.t && !auto;
      buttons.forEach((b) => (b.disabled = done));
      shadow.disabled = !best().length;
      shadow.textContent = s.shadow ? 'Hide ghost' : 'Show ghost';
      metrics(
        ['Break', s.page + 1 + '/12'],
        ['Beat', r.t + '/' + f.end],
        ['Rings', r.rings + '/' + f.marks.length],
        ['Lead', r.gap],
      );
      const ahead = f.marks.find((m) => m[0] > r.t);
      const info = ahead
        ? 'Ring ' +
          ahead[0] +
          ' is ' +
          (ahead[1] === 23 ? 'low' : ahead[1] === 50 ? 'middle' : 'high') +
          '.'
        : 'Ride to the finish.';
      say(
        r.out
          ? r.out + '. Undo or restart.'
          : done
            ? stars(f, r)
              ? stars(f, r) + '/3 stars. Best streak ' + r.streak + '. N for the next break.'
              : 'Ride complete. Catch ' + Math.ceil(f.marks.length * 0.4) + ' rings to earn a star.'
            : msg ||
              (auto ? 'Live · ' + labels[choice] + ' queued. ' : 'Step mode. ') +
                info +
                ' ' +
                (r.gap < 12 ? 'Foam is close! Dive for speed.' : ''),
      );
      c.setAttribute(
        'aria-label',
        f.name + '. Height ' + r.h + '. ' + info + ' Lead ' + r.gap + '. Speed ' + r.speed,
      );
      draw();
      score(total, actions);
    }
    function step(n) {
      const a = surf(f, r, n);
      if (!a) return;
      r = a;
      log().push(n);
      past.push(r);
      msg = '';
      choice = 1;
      tip = -1;
      show(1);
    }
    function pick(i) {
      if (r.out || r.t === f.end) return;
      if (!auto) step(i);
      else {
        choice = i;
        msg = '';
        show();
      }
    }
    const buttons = labels.map((m, i) => button(m, () => pick(i)));
    const run = button('Ride live', () => {
      auto = !auto;
      elapsed = 0;
      msg = '';
      choice = 1;
      tip = -1;
      show();
    });
    const hint = button('Coach', () => {
      auto = false;
      elapsed = 0;
      const path = solve(f, r).path;
      tip = path ? path[0] : -1;
      choice = tip < 0 ? 1 : tip;
      msg = path
        ? 'Try ' + labels[tip] + '. You can reach every remaining ring.'
        : 'Coach lost the line. Rewind or keep riding.';
      show();
    });
    const undo = button('Undo', () => {
      log().pop();
      open(0);
    });
    const reset = button('Restart ride', () => {
      log().length = 0;
      open(0);
    });
    const shadow = button('Show ghost', () => {
      s.shadow = 1 - s.shadow;
      show();
    });
    button('Previous', () => open(-1));
    button('Next break', () => open(1));
    function open(delta) {
      s.page = (s.page + delta + beaches.length) % beaches.length;
      f = beaches[s.page];
      choice = 1;
      tip = -1;
      elapsed = 0;
      auto = false;
      msg = '';
      past = trace(log());
      r = past.at(-1);
      log().length = r.t;
      ghost = best().length ? trace(best()) : [];
      show();
    }
    hotkeys({
      ArrowDown: () => pick(0),
      ArrowUp: () => pick(2),
      ArrowRight: () => pick(1),
      s: () => pick(0),
      w: () => pick(2),
      d: () => pick(1),
      g: () => run.click(),
      h: () => hint.click(),
      u: () => undo.click(),
      r: () => reset.click(),
      v: () => shadow.click(),
      n: () => open(1),
      j: () => open(-1),
    });
    c.onpointerdown = (e) => {
      const [x, py] = point(e);
      if (py >= 398) pick(clamp(Math.floor(x / 280), 0, 2));
      else if (!r.out && r.t < f.end) {
        const distances = labels.map((_, i) => Math.abs(py - y(surf(f, r, i).h)));
        pick(distances.indexOf(Math.min(...distances)));
      }
    };
    loop((dt) => {
      if (!auto) return;
      elapsed += dt;
      if (elapsed >= 0.55) {
        elapsed -= 0.55;
        step(choice);
      } else draw();
    });
    guide(
      'Dive ↓ to gain speed, climb ↑ to spend it, trim → to level off. The dots preview your next height. Reach the flag ahead of the foam. Avoid red zones near reefs and gulls. Finish with 40% of rings for one star, catch 70% of rings for two or all for three. G starts or pauses live play. Queue one move per beat or coast automatically. H coaches, U rewinds, R retries, V toggles your best ghost, N/J change breaks.',
    );
    s.best.forEach((a, i) => {
      if (a.length && (a.length !== beaches[i].end || !stars(beaches[i], replay(beaches[i], a))))
        s.best[i] = [];
    });
    open(0);
  }
  if (typeof module !== 'undefined')
    module.exports = { swell, beaches, foam, start, surf, stars, replay, hazard, solve };
  else root.Cabinets.games.swell = swell;
})(globalThis);
