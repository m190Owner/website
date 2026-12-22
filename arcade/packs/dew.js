(function (root) {
  'use strict';
  // One tick is 1/20 of a second. Rows can have a thorn gap and a wider bypass.
  // Target positions use ten-pixel increments. Gap sizes are half-widths.
  const gardens = [
    ['Mist house', 36, '30 23 18:45 23 34 42:44 37 30'],
    ['Bell vines', 34, '25 15 10:36 21 32 41 50:40 38 28 24'],
    ['Split stems', 32, '34 44 47:28/20 40 31 21 14:24/44 27 38 46 36:38'],
    ['Open sash', 32, '30+ 39+ 49:40 40- 30- 24:23/46 18+ 28+ 39:34 35- 26- 16'],
    ['Cactus court', 30, '36 44 50:35 41- 29:22/53 20 10:30 19+ 32:20/8 43+ 52:28 40- 29'],
    ['Orchid walk', 29, '27 16- 12:19/38 20+ 32 45:28 38- 24:32 14- 8:16/34 20 31+ 43 36:20/55'],
    [
      'Sideways rain',
      28,
      '24+ 15+ 22:28/40 33- 44- 50:21/24 39+ 28+ 16:30 22- 36- 47:18/21 40- 28+ 17:28',
    ],
    ['Cold frame', 27, '37 48:31 40 27- 16:22/42 9 20+ 33:26 45+ 51:18/28 39- 25- 12:24 18+ 31:27 43'],
    [
      'Wild ginger',
      26,
      '20- 10:33 18 32:20/10 43- 50:21/25 41+ 30:18/55 18- 9:17/34 21+ 34 47:24 37- 24:22/51 14 25+',
    ],
    [
      'Cloud forest',
      25,
      '35+ 47- 39:21/14 25- 13:30 22+ 35:24/10 47 39- 26:19/49 13+ 22 35+ 49:18/25 40- 26:22/51 14 25- 36:18/11 48',
    ],
  ].map(([name, ticks, pattern]) => ({
    name,
    ticks,
    rows: pattern.split(' ').map((token) => {
      const [primary, side] = token.split('/'),
        [center, width] = primary.split(':');
      return {
        x: 10 * parseInt(center),
        space: Number(width) || 0,
        side: side ? 10 * Number(side) : 0,
        wind: token.endsWith('+') ? 2 : token.endsWith('-') ? -2 : 0,
      };
    }),
  }));
  function start() {
    return { x: 300, v: 0, mass: 4, picked: 0, grazes: 0, shed: 0, tick: 0, status: '', message: '' };
  }
  const radius = (m) => 9 + 2 * m;
  function pass(row, x, m) {
    return (
      !row.space ||
      Math.abs(x - row.x) + radius(m) <= row.space ||
      (row.side > 0 && Math.abs(x - row.side) + radius(m) <= 48)
    );
  }
  function scoreRun(r) {
    return r.status === 'Home' ? r.picked * 10 + r.grazes * 8 + 5 * r.mass : 0;
  }
  function move(f, r, command) {
    if (r.status || !Number.isInteger(command) || command < 0 || command > 121) return r;
    const row = f.rows[Math.floor(r.tick / f.ticks)],
      aim = (command % 61) * 10;
    const shed = command >= 61 && r.mass > 1 ? Math.min(2, r.mass - 1) : 0;
    const mass = r.mass - shed;
    const accel = 0.12 * (aim - r.x) + row.wind;
    const max = 18 - mass * 0.75;
    let v = Math.min(max, Math.max(-max, r.v * 0.52 + accel)),
      x = r.x + v;
    if (x < radius(mass) || x > 600 - radius(mass)) {
      x = Math.max(radius(mass), Math.min(600 - radius(mass), x));
      v = 0;
    }
    const a = {
      ...r,
      v,
      x,
      mass,
      tick: r.tick + 1,
      shed: r.shed + shed,
      message: shed ? 'Split −' + shed : '',
    };
    if (a.tick % f.ticks) return a;
    if (!pass(row, x, mass)) return { ...a, status: 'Burst', message: 'Caught on a thorn' };
    if (
      row.space &&
      row.space - Math.abs(x - row.x) - radius(mass) <= 6 &&
      Math.abs(x - row.x) < row.space
    ) {
      a.grazes++;
      a.message = 'Close shave +8';
    }
    if (Math.abs(x - row.x) <= radius(mass) + 12) {
      a.picked++;
      a.mass = Math.min(10, mass + 1);
      a.message = (a.message ? a.message + ' · ' : '') + 'Dew +10';
    }
    if (a.tick === f.ticks * f.rows.length) a.status = 'Home';
    return a;
  }
  function replay(f, log) {
    let r = start();
    for (const c of log) {
      r = move(f, r, c);
      if (r.status) break;
    }
    return r;
  }

  function snap(f, r, aim) {
    const row = f.rows[Math.floor(r.tick / f.ticks)];
    if (!row || !row.space) return aim;
    for (const p of [row.x, row.side]) if (p && Math.abs(aim - p / 10) <= 2) return p / 10;
    return aim;
  }
  function grade(points, k) {
    if (!points) return 0;
    return 1 + Number(points >= gardens[k].rows.length * 8) + Number(points >= gold[k]);
  }
  const gold = [125, 145, 160, 170, 185, 195, 200, 230, 235, 255];
  function dew(u) {
    const { s, canvas, button, guide, say, hotkeys, loop, score, metrics } = u;
    const { c, point, text, rect, dot, line, ctx } = canvas(
      'Greenhouse pane. Aim across the glass, collecting blue drops and avoiding thorn bars. Pink gaps are too small. Tap the split button to lose mass.',
      600,
      612,
    );
    const white = '#fff5cf',
      mint = '#8dffde',
      golden = '#ffdc72',
      blue = '#74eaff',
      pink = '#ff8696',
      ink = '#11263b';
    const top = 136,
      pitch = 158;
    const records = s.best.map((v, i) => scoreRun(replay(gardens[i % 10], v)));
    function stars() {
      return records.slice(0, 10).reduce((sum, v, i) => sum + grade(v, i), 0);
    }
    let f,
      k,
      r,
      log,
      aim,
      running,
      clock,
      track,
      ghost = false,
      trail = [],
      mist = [],
      hint = '',
      notice = 0,
      drag = null;
    function load() {
      k = s.page + (s.practice ? 10 : 0);
      f = gardens[s.page];
      log = s.logs[k];
      r = replay(f, log);
      log.length = r.tick;
      aim = log.length ? log.at(-1) % 61 : 30;
      clock = 0;
      running = false;
      mist = [];
      trail = [];
      notice = 0;
      drag = null;
      const best = s.best[k];
      if (!records[k]) best.length = 0;
      track = [start()];
      for (const v of best) track.push(move(f, track.at(-1), v));
      refresh();
    }
    const at = () => Math.floor(r.tick / f.ticks);
    function bubble(x, y, n, col) {
      dot(x, y, n, col);
      dot(x, y, n * 0.83, '#2278a9');
      dot(x + 1, y - 2, n * 0.69, col);
      dot(x - n * 0.28, y - n * 0.34, n * 0.23, white);
      dot(x + n * 0.3, y + n * 0.28, n * 0.12, white);
    }
    function draw() {
      const phase = (r.tick + (running ? clock : 0)) / f.ticks;
      rect(0, 0, 600, 612, '#103c4d');
      for (let i = 0; i < 10; i++) {
        const x = 60 * i;
        rect(x, 0, 2, 610, '#275762');
        for (let j = 0; j < 3; j++) {
          const y = (i * 47 + j * 191 + 5000 - r.tick * 1.4) % 590;
          line(x + 8, y, x + 52, y - 80, '#215363', 12);
          dot(x + 35, y - 12, 4, '#60a29f');
        }
      }
      function thorns(a, b, y) {
        if (b <= a) return;
        rect(a, y - 8, b - a, 16, '#832f59');
        rect(a, y - 3, b - a, 8, pink);
        const n = Math.ceil((b - a) / 28);
        for (let i = 0; i < n; i++) {
          const x = a + ((i + 0.5) * (b - a)) / n;
          ctx.beginPath();
          ctx.moveTo(x - 10, y - 7);
          ctx.lineTo(x, y - 24);
          ctx.lineTo(x + 10, y - 7);
          ctx.fillStyle = pink;
          ctx.fill();
        }
      }
      for (const [i, row] of f.rows.entries()) {
        const y = top + (i + 1 - phase) * pitch;
        if (y < 28 || y > 568) continue;
        if (row.space) {
          const openings = [[row.x, row.space]];
          if (row.side) openings.push([row.side, 48]);
          openings.sort((a, b) => a[0] - b[0]);
          let prev = 0;
          for (const [x, w] of openings) {
            thorns(prev, x - w, y);
            prev = x + w;
            const fits = w >= radius(r.mass);
            line(x - w, y, x + w, y, fits ? mint : pink, 3);
            if (x !== row.x) text('↳', x, y - 19, 32, mint);
            else if (!fits) {
              rect(x - 52, y + 20, 104, 32, ink);
              text('Split', x, y + 36, 24, pink);
            }
          }
          thorns(prev, 600, y);
        } else {
          for (let j = 10; j < 600; j += 24) rect(j, y, 10, 2, '#689294');
        }
        if (i >= at() || (r.status === 'Burst' && i === at() - 1)) bubble(row.x, y, 13, blue);
        if (row.wind) text(row.wind > 0 ? '→ →' : '← ←', 300, y - 39, 32, golden);
      }
      const finish = top + (f.rows.length - phase) * pitch + 65;
      if (finish < 560) {
        line(0, finish, 600, finish, mint, 4);
        for (let i = 10; i < 600; i += 24) {
          dot(i, finish + 20, 13, i % 5 ? pink : golden);
          dot(i, finish + 20, 6, white);
        }
      }
      if (ghost && track.length > 1 && track[r.tick]) {
        const old = track[r.tick];
        dot(old.x, top, radius(old.mass) + 4, golden);
        dot(old.x, top, radius(old.mass), ink);
      }
      for (const [i, x] of trail.entries()) dot(x, top - (trail.length - i) * 6, 4 + i, '#7ffaff66');
      for (const m of mist) dot(m.x, top - m.age * 7, Math.max(0, 8 - m.age * 0.5), blue);
      const x = aim * 10;
      line(x, 53, x, 560, '#ffe99473', 3);
      line(r.x, top, x, top, white, 2);
      dot(x, top, 5, golden);
      if (r.status === 'Burst') {
        for (let i = 0; i < 12; i++)
          dot(r.x + 32 * Math.sin(i * 3), top + 34 * Math.cos(i * 3), 5, blue);
      } else bubble(r.x, top, radius(r.mass), mint);
      if (!r.status && f.rows[at()].space) {
        const row = f.rows[at()];
        const fits = pass(row, x, r.mass);
        const y = top + (at() + 1 - phase) * pitch;
        if (y > top + 45) {
          line(x - radius(r.mass), y - 5, x + radius(r.mass), y - 5, fits ? white : pink, 5);
        }
      }
      rect(0, 0, 600, 51, ink);
      text(f.name, 14, 24, 25, white, 'left');
      text('★'.repeat(grade(records[k], s.page)), 330, 24, 25, golden);
      text(s.practice ? 'Practice' : 'Gold ' + gold[s.page], 585, 24, 24, golden, 'right');
      if (r.status) {
        rect(53, 341, 494, 122, ink);
        text(
          r.status === 'Home' ? 'Garden watered!' : 'Burst on row ' + at(),
          300,
          380,
          32,
          r.status === 'Home' ? mint : pink,
        );
        text(
          r.status === 'Home'
            ? scoreRun(r) + ' points · ' + '★'.repeat(grade(scoreRun(r), s.page))
            : 'Retry or practice this pane',
          300,
          427,
          25,
          white,
        );
      } else if (notice > 0) {
        rect(132, 53, 336, 36, ink);
        text(hint, 300, 72, 23, white);
      }
      rect(0, 552, 600, 60, ink);
      text('◀', 54, 582, 36, white);
      text('▶', 546, 582, 36, white);
      rect(111, 558, 187, 48, '#235867');
      text(running ? 'Pause' : r.status ? 'Retry' : r.tick ? 'Resume' : 'Start', 204, 583, 26, white);
      rect(305, 558, 187, 48, '#503d60');
      text(
        r.mass === 1 ? 'Minimum' : r.mass === 2 ? 'Split −1' : 'Split −2',
        398,
        583,
        26,
        r.mass > 1 ? pink : '#99879d',
      );
    }
    function refresh(act = 0) {
      const pts = scoreRun(r);
      if (pts > records[k]) {
        s.best[k] = log.slice();
        records[k] = pts;
      }
      const record = records[k];
      metrics(
        ['Pane', s.page + 1 + ' / 10'],
        ['Rows', at() + ' / ' + f.rows.length],
        ['Mass', r.mass + ' / 10'],
        ['Best', record],
      );
      score(stars(), act);
      toggle.textContent = running ? 'Pause' : r.status ? 'Retry' : r.tick ? 'Resume' : 'Start';
      split.disabled = r.mass <= 1 || !!r.status;
      left.disabled = right.disabled = !!r.status;
      practice.textContent = s.practice ? 'Normal speed' : 'Practice';
      undo.hidden = !s.practice;
      undo.disabled = !s.practice || !log.length;
      show.disabled = !s.best[k].length;
      show.textContent = ghost && s.best[k].length ? 'Hide ghost' : 'Best ghost';
      const row = f.rows[at()];
      const msg =
        r.status === 'Burst'
          ? 'Burst! Try the wide opening or split before you reach the thorns.'
          : r.status === 'Home'
            ? 'Delivered ' +
              r.mass +
              ' water. ' +
              r.picked +
              ' drops and ' +
              r.grazes +
              ' close shaves. ' +
              pts +
              ' points.'
            : running
              ? row.space
                ? radius(r.mass) > row.space
                  ? row.side
                    ? 'Too big. Split until the gap turns green or take the bypass.'
                    : 'Too big. Split until the gap turns green.'
                  : 'Center the yellow line in the gap. A close shave earns 8 extra.'
                : 'Aim for the blue drop. ' +
                  (row.wind ? 'Wind pushes ' + (row.wind > 0 ? 'right.' : 'left.') : '')
              : s.practice
                ? 'Half speed. Rewind one row at a time.'
                : 'Steer with a tap or drag. Use Split to fit through narrow gaps.';
      say(msg);
      draw();
    }
    function steer(q) {
      if (r.status) return;
      aim = Math.max(0, Math.min(60, q));
      draw();
    }
    function tick(cut = false) {
      if (r.status) return;
      const command = aim + (cut ? 61 : 0);
      log.push(command);
      trail.push(r.x);
      if (trail.length > 10) trail.shift();
      const a = move(f, r, command);
      if (a.shed > r.shed) mist.push({ x: r.x, age: 0 });
      mist = mist.filter((m) => ++m.age < 16);
      r = a;
      if (r.message) {
        hint = r.message;
        notice = 13;
      } else notice--;
      if (r.status) running = false;
      if (r.status || cut || r.tick % f.ticks === 0) refresh(1);
      else if (r.tick % 10 === 0) score(stars());
    }
    function retry() {
      s.logs[k] = [];
      load();
    }
    const toggle = button('Start', () => {
        if (r.status) retry();
        running = !running;
        refresh();
      }),
      left = button('◀', () => steer(aim - 1)),
      right = button('▶', () => steer(aim + 1)),
      split = button('Split', () => {
        tick(true);
        draw();
      }),
      practice = button('Practice', () => {
        s.practice = !s.practice;
        load();
      }),
      undo = button('Rewind', () => {
        log.length = Math.max(0, Math.floor((log.length - 1) / f.ticks) * f.ticks);
        load();
      }),
      show = button('Best ghost', () => {
        ghost = !ghost;
        if (r.status) retry();
        else refresh();
      });
    function page(d) {
      s.page = (s.page + d + 10) % 10;
      load();
    }
    button('Previous', () => page(-1));
    button('Retry', retry);
    button('Next pane', () => page(1));
    c.onpointerdown = (e) => {
      const [x, y] = point(e);
      if (y >= 552) {
        (x < 110 ? left : x < 300 ? toggle : x < 493 ? split : right).click();
        return;
      }
      drag = e.pointerId;
      c.setPointerCapture?.(e.pointerId);
      steer(snap(f, r, Math.round(x / 10)));
    };
    c.onpointermove = (e) => {
      if (drag === e.pointerId) steer(snap(f, r, Math.round(point(e)[0] / 10)));
    };
    c.onpointercancel =
      c.onpointerup =
      c.onlostpointercapture =
        () => {
          drag = null;
        };
    hotkeys({
      ArrowLeft: () => left.click(),
      ArrowRight: () => right.click(),
      a: () => steer(aim - 5),
      d: () => steer(aim + 5),
      s: () => split.click(),
      p: () => toggle.click(),
      ' ': () => toggle.click(),
      u: () => undo.click(),
    });
    guide(
      'Slide a finger across the window or steer with A/D and fine-tune with the arrows. P starts or pauses. Collect dew for 10 points. Larger drops move slower. Cross a thorn row at the center of an opening or skim the edge for 8 extra points. Press S to shed up to two mass. On the glass, aim near a gap to snap to its center. Finish with 5 points per mass left. Practice has rewind and separate records.',
    );
    load();
    loop((dt) => {
      if (!running) return;
      clock += dt * (s.practice ? 10 : 20);
      while (clock >= 1 && running) {
        clock--;
        tick();
      }
      draw();
    });
  }
  if (typeof module !== 'undefined')
    module.exports = { dew, gardens, start, move, replay, scoreRun, radius, pass, snap, grade, gold };
  else root.Cabinets.games.dew = dew;
})(globalThis);
