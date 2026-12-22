(function (root) {
  'use strict';
  const tau = 2 * Math.PI,
    cycle = 1200,
    names = ['Bunny', 'Bear', 'Frog', 'Owl', 'Fox', 'Panda', 'Kitty', 'Pup'];
  // Each shelf slides on its own cam. Periods divide the same twenty-second loop.
  // [sign, carriage cycles, upper cycles, lower cycles, swing, reach, order]
  const shows = [
    ['Sleepy fair', 3, 0, 0, 0, 41, '0516'],
    ['Tea dance', 3, 2, 0, 0, 40, '2741'],
    ['Two step', 3, 2, -2, 0, 39, '5317'],
    ['Sea legs', 3, 0, 0, 26, 38, '3605'],
    ['Moon walk', 3, 3, -1, 18, 37, '6250'],
    ['Sugar rush', 4, 2, 4, 12, 37, '1472'],
    ['Pendulum', 3, -3, 4, 38, 36, '7024'],
    ['Double time', 4, 5, -4, 18, 35, '4236'],
    ['Flash bulbs', 4, -4, 5, 29, 34, '1635'],
    ['Last call', 4, 5, -6, 38, 33, '5073'],
  ];
  function prize(k, i, t) {
    const freq = shows[k][2 + Math.floor(i / 4)];
    return (
      146 +
      136 * (i % 4) +
      (freq ? 68 * Math.sin(tau * ((freq * t) / cycle + Math.floor(i / 4) + 0.09 * k)) : 0)
    );
  }
  const travel = (lane) => (lane ? 55 : 32);
  function rig(k, t) {
    const [, speed, , , swing] = shows[k],
      a = (tau * t) / cycle,
      p = speed * a;
    const x = 350 - 267 * Math.cos(p),
      tilt = swing * Math.sin(7 * a + 0.35 * k);
    return { x, tilt, drift: Math.sin(p) * speed * 9 + tilt * 0.68 };
  }
  function shot(k, id, t, lane) {
    const { x, drift, tilt } = rig(k, t),
      end = x + drift + tilt * 0.32;
    const gap = end - prize(k, id, t + travel(lane));
    const wrong = lane !== Math.floor(id / 4);
    return {
      end,
      gap,
      wrong,
      hit: !wrong && Math.abs(gap) <= shows[k][5],
      center: !wrong && Math.abs(gap) <= 10,
    };
  }
  // Save the instant of release, so closing the page cannot reroll an attempt.
  function read(k, log) {
    const caught = [];
    let last = null,
      stars = 0,
      used = 0;
    for (const stamp of log) {
      if (caught.length === 4 || used === 6) break;
      const id = Number(shows[k][6][caught.length]);
      last = { ...shot(k, id, stamp % cycle, Math.floor(stamp / cycle)), id };
      used++;
      if (last.hit) caught.push(id);
      if (last.center) stars++;
    }
    const won = caught.length === 4;
    return {
      won,
      done: won || used === 6,
      used,
      caught,
      stars,
      last,
      target: won ? null : Number(shows[k][6][caught.length]),
      points: won ? 100 + 20 * (6 - used) + stars * 5 : 0,
    };
  }
  function claw(u) {
    const { s, button, canvas, loop, metrics, hotkeys, say, score, guide } = u,
      { rect, text, line, dot, c, point, ctx } = canvas(
        'Claw Parade. Tap the upper or lower shelf as the gold landing line approaches the requested plush.',
        700,
        510,
      );
    const ink = '#211835',
      cream = '#fff5d8',
      gold = '#ffcd58',
      mint = '#77f1cb',
      pink = '#ff799e';
    const colors = [
      '#ffadce',
      '#d99153',
      '#97de89',
      '#b3afff',
      '#ff9656',
      '#fff3de',
      '#faca59',
      '#93cdfa',
    ];
    function toy(id, x, y, scale = 1) {
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(scale, scale);
      const coat = colors[id],
        dark = id === 5 ? ink : id === 7 ? '#5d65b0' : coat;
      function ball(x, y, r, col) {
        dot(x, y, r + 3, ink);
        dot(x, y, r, col);
      }
      function spike(d) {
        for (let h = 0; h < 22; h++) {
          rect(d * 20 - 5 - h / 2, -37 + h, 10 + h, 2, ink);
          if (h >= 4) rect(d * 20 - 2 - h / 2, -37 + h, 4 + h, 2, coat);
        }
      }
      for (const d of [-1, 1]) {
        if ([4, 6].includes(id)) spike(d);
        else if (!id) {
          for (let j = 0; j < 4; j++) ball(d * (13 + j), -21 - j * 6, 8, coat);
          line(d * 14, -22, d * 16, -39, pink, 6);
        } else if (id !== 3)
          ball(d * (id === 7 ? 26 : 18), id === 7 ? -6 : -21, id === 7 ? 14 : 11, dark);
      }
      ball(0, 10, 22, coat);
      dot(0, 13, 14, cream);
      ball(0, -6, 26, coat);
      for (const d of [-1, 1]) {
        ball(d * 15, 27, 8, dark);
        const y = id === 2 ? -21 : -9;
        if (id === 2 || id === 3 || id === 5) dot(d * 11, y, 10, id === 5 ? ink : cream);
        dot(d * 11, y, 5, id === 5 ? cream : ink);
        dot(d * 11 - 1, y - 2, 1.6, 'white');
        if (id !== 2) dot(d * 17, 1, 3.5, pink);
      }
      if (id === 2) {
        line(-9, -6, -3, -2, ink, 3);
        line(-3, -2, 3, -2, ink, 3);
        line(3, -2, 9, -6, ink, 3);
      } else {
        dot(0, 3, 8, cream);
        dot(0, 0, 4, id === 3 ? gold : ink);
        line(0, 3, 0, 6, ink, 2);
      }
      ctx.restore();
    }
    let k = s.page,
      t = 0,
      paused = false,
      round,
      flight = null;
    function reset() {
      k = s.page;
      round = read(k, s.logs[k]);
      t = round.used
        ? ((s.logs[k].at(-1) % cycle) + travel(Math.floor(s.logs[k].at(-1) / cycle)) + 56) % cycle
        : 0;
      flight = null;
      paused = false;
      refresh();
    }
    function updatePanel() {
      const { target, caught, done, won, stars, last, points, used } = round;
      metrics(
        ['Show', k + 1 + ' / 10'],
        ['Drops left', 6 - used],
        ['Centers', stars + ' / 4'],
        ['Record', s.best[k] + ' / 160'],
      );
      say(
        won
          ? 'Set packed for ' +
              points +
              ' points! ' +
              (points === 160 ? 'Perfect show.' : 'Center all four without a miss for 160.')
          : done
            ? 'Out of tokens. Retry this show to pack the whole set.'
            : (last
                ? last.center
                  ? 'Dead center! '
                  : last.hit
                    ? 'Caught! '
                    : last.wrong
                      ? 'Wrong shelf. '
                      : 'Missed by ' +
                        Math.round(Math.abs(last.gap) - shows[k][5]) +
                        ' px to the ' +
                        (last.gap < 0 ? 'left. ' : 'right. ')
                : '') +
              'Catch ' +
              names[target] +
              ' on the ' +
              (target < 4 ? 'upper' : 'lower') +
              ' shelf. ' +
              caught.length +
              ' of 4 packed.',
      );
    }
    function refresh(action = 0) {
      updatePanel();
      upper.disabled = lower.disabled = pause.disabled = slow.disabled = spot.disabled = round.done;
      pause.textContent = paused ? 'Resume' : 'Freeze';
      slow.textContent = s.slow ? 'Full speed' : 'Half speed';
      spot.textContent = s.spot ? 'Hide forecast' : 'Show forecast';
      step.disabled = !paused || round.done;
      score(
        s.best.reduce((a, b) => a + b, 0),
        action,
      );
      draw();
    }
    function drop(lane) {
      if (round.done || flight) return;
      const tick = Math.floor(t),
        id = round.target;
      flight = { tick, lane, id, elapsed: 0, ...shot(k, id, tick, lane) };
      s.logs[k].push(lane * cycle + tick);
      const result = read(k, s.logs[k]);
      s.best[k] = Math.max(s.best[k], result.points);
      score(
        s.best.reduce((a, b) => a + b, 0),
        1,
      );
      say('Reaching for ' + names[id] + '…');
      for (const b of [upper, lower, step, slow, pause, spot]) b.disabled = true;
      draw();
    }
    function draw() {
      const target = round.target,
        f = flight,
        tick = f ? f.tick : Math.floor(t),
        r = rig(k, tick),
        time = f ? tick + f.elapsed : tick,
        land = f ? travel(f.lane) : 0,
        up = f ? Math.max(0, (f.elapsed - land) / 56) : 0,
        grip = f && f.elapsed >= land;
      rect(0, 0, 700, 510, ink);
      rect(10, 9, 680, 426, '#453462');
      rect(18, 16, 664, 411, '#28244c');
      for (let x = 30; x < 680; x += 32) dot(x, 24, 4, x % 64 === 30 ? pink : gold);
      for (let i = 0; i < 8; i++) line(i * 94, 42, i * 94 - 120, 425, '#ffffff07', 32);
      const yOf = (lane) => (lane ? 368 : 225);
      for (let j = 0; j < 2; j++) {
        const y = yOf(j),
          active = target !== null && target >> 2 === j;
        rect(18, y + 40, 664, 19, active ? '#e16488' : '#65608f');
        rect(18, y + 40, 664, 5, active ? gold : '#948cc7');
        for (let i = 0; i < 4; i++) {
          const id = i + j * 4,
            x = prize(k, id, time);
          if (round.caught.includes(id) || (grip && f.hit && id === target)) continue;
          if (id === target) {
            dot(x, y - 3, 51, '#ffce5730');
            for (let a = 0; a < 24; a++)
              dot(x + 50 * Math.cos((a * tau) / 24), y - 3 + 50 * Math.sin((a * tau) / 24), 3, gold);
            text(names[id], x, y - 69, 22, gold);
          }
          toy(id, x, y);
        }
        text(j + 1, 35, y + 51, 20, cream);
      }
      if (!round.done) {
        const lane = f ? f.lane : target >> 2,
          h = yOf(lane),
          future = prize(k, target, tick + travel(lane)),
          aim = f || shot(k, target, tick, lane),
          mark = aim.end;
        const progress = f ? Math.min(1, f.elapsed / land) : 0,
          q = f ? progress * (1 - up) : 0;
        const x = r.x + r.tilt + (mark - r.x - r.tilt) * q,
          y = 100 + (h - 100) * progress ** 1.5 * (1 - up);
        if (!f) {
          for (let j = 124; j < h; j += 16) line(mark, j, mark, j + 8, gold, 3);
          line(mark, h - 20, mark, h + 20, gold, 4);
          line(mark - 13, h, mark + 13, h, gold, 4);
          if (s.spot) {
            const w = shows[k][5];
            line(future - w, h + 35, future + w, h + 35, mint, 7);
            line(future - 10, h + 35, future + 10, h + 35, cream, 7);
          }
        }
        rect(25, 45, 650, 9, '#817aaa');
        rect(r.x - 30, 38, 60, 24, pink);
        rect(r.x - 18, 41, 36, 9, cream);
        line(r.x, 57, x, y - 33, ink, 9);
        line(r.x, 57, x, y - 33, cream, 4);
        if (grip && f.hit) toy(target, x, y);
        for (const d of [-1, 1]) {
          const open = grip ? 30 : 41;
          line(x, y - 33, x + d * open, y - 12, cream, 8);
          line(x + d * open, y - 12, x + d * (open - 8), y + 13, cream, 8);
          dot(x + d * (open - 8), y + 13, 6, gold);
        }
        dot(x, y - 33, 12, pink);
        dot(x, y - 33, 6, cream);
      }
      text(shows[k][0], 28, 459, 24, cream, 'left');
      text(
        round.done
          ? round.won
            ? 'SET COMPLETE'
            : 'OUT OF DROPS'
          : paused
            ? 'FROZEN'
            : s.slow
              ? 'HALF SPEED'
              : 'ON AIR',
        28,
        489,
        20,
        mint,
        'left',
      );
      for (const [i, ch] of [...shows[k][6]].entries()) {
        const x = 369 + i * 86;
        dot(x, 472, 35, i < round.caught.length ? mint : i === round.caught.length ? gold : '#494365');
        if (i < round.caught.length) toy(+ch, x, 474, 0.71);
        else
          text(
            i === round.caught.length ? names[+ch] : i + 1,
            x,
            473,
            19,
            i === round.caught.length ? ink : cream,
          );
      }
    }
    const upper = button('1 · Upper', () => drop(0)),
      lower = button('2 · Lower', () => drop(1)),
      pause = button('Freeze', () => {
        if (!flight && !round.done) {
          paused = !paused;
          refresh();
        }
      }),
      step = button('Step +', () => {
        if (paused && !flight && !round.done) {
          t = (Math.floor(t) + 2) % cycle;
          draw();
        }
      }),
      slow = button('Half speed', () => {
        if (!flight) {
          s.slow = !s.slow;
          refresh();
        }
      }),
      spot = button('Show forecast', () => {
        if (!flight) {
          s.spot = !s.spot;
          refresh();
        }
      });
    function move(d) {
      s.page = (k + d + 10) % 10;
      reset();
    }
    button('Previous', () => move(-1));
    button('Retry show', () => {
      s.logs[k] = [];
      reset();
    });
    button('Next show', () => move(1));
    c.onpointerdown = (e) => {
      const [, y] = point(e);
      if (y >= 145 && y < 432) drop(y >= 288 ? 1 : 0);
    };
    hotkeys({
      1: () => drop(0),
      2: () => drop(1),
      p: () => pause.click(),
      ArrowRight: () => step.click(),
      f: () => spot.click(),
      s: () => slow.click(),
    });
    guide(
      'Pack four toys in six drops. Tap the glowing shelf or press 1 or 2. The gold cross predicts where the claw lands after drifting. Lead moving toys, especially on the longer lower drop. F shows the future catch zone in mint with a white center. Freeze with P and step with → to study a shot. Each spare drop earns 20 and each center earns 5.',
    );
    reset();
    loop((dt) => {
      if (flight) {
        flight.elapsed += dt * 60;
        if (flight.elapsed >= travel(flight.lane) + 56) {
          t = (flight.tick + travel(flight.lane) + 56) % cycle;
          flight = null;
          round = read(k, s.logs[k]);
          refresh();
          return;
        }
      } else if (!paused && !round.done) t = (t + dt * (s.slow ? 30 : 60)) % cycle;
      else return;
      draw();
    });
  }
  if (typeof module !== 'undefined')
    module.exports = { claw, read, rig, prize, travel, shot, shows, cycle };
  else root.Cabinets.games.claw = claw;
})(globalThis);
