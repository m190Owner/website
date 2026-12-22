(function (root) {
  'use strict';
  const names = [
    'Sunrise',
    'Ferry bell',
    'Market day',
    'High tower',
    'Rain dance',
    'Night watch',
    'Moon gate',
    'White stag',
    'Sky loom',
    'Sea glass',
    'Festival',
    'Eclipse',
  ];
  // Time advances only when sand runs out. Each bell needs one particular glass to finish at that instant.
  function advance(level, t, mask) {
    if (t.missed || t.step === level.bells.length) return;
    const upper = t.upper.map((v, i) => ((mask >> i) & 1 ? level.caps[i] - v : v));
    const dt = Math.min(...upper.filter(Boolean));
    if (!isFinite(dt)) return;
    const time = t.time + dt,
      [when, which] = level.bells[t.step];
    const hit = time === when && upper[which] === dt;
    const missed = !hit && time >= when;
    const cost = t.cost + upper.reduce((n, v, i) => n + ((mask >> i) & 1), 0);
    return {
      time,
      step: t.step + Number(hit),
      upper: upper.map((v) => Math.max(0, v - dt)),
      missed,
      cost,
      dt,
    };
  }
  function begin(level) {
    return { time: 0, step: 0, upper: level.caps.map(() => 0), cost: 0, missed: false };
  }
  function replay(level, log) {
    let t = begin(level);
    for (const m of log) t = advance(level, t, m) || t;
    return t;
  }
  // Search time in increasing order, keeping the cheapest visit to each combination of sand levels.
  function solve(level, start = begin(level)) {
    const end = level.bells.at(-1)[0],
      slots = Array.from({ length: end + 1 }, () => new Map());
    if (start.missed) return;
    slots[start.time].set(String(start.upper), { t: start, path: [] });
    let best;
    for (const bucket of slots)
      for (const { t, path } of bucket.values()) {
        if (t.step === level.bells.length) {
          if (!best || t.cost < best.cost) best = { cost: t.cost, path };
          continue;
        }
        for (let m = 0; m < 1 << t.upper.length; m++) {
          const v = advance(level, t, m);
          if (!v || v.missed) continue;
          const slot = slots[v.time],
            key = String(v.upper);
          if (!slot.has(key) || slot.get(key).t.cost > v.cost)
            slot.set(key, { t: v, path: [...path, m] });
        }
      }
    return best;
  }
  const levels = [
    [[3, 5], [[8, 1]]],
    [[3, 5], [[7, 1]]],
    [
      [4, 7],
      [
        [7, 1],
        [13, 0],
      ],
    ],
    [
      [5, 8],
      [
        [10, 0],
        [22, 0],
      ],
    ],
    [
      [3, 5, 7],
      [
        [8, 2],
        [19, 2],
      ],
    ],
    [
      [2, 5, 8],
      [
        [4, 1],
        [11, 2],
        [19, 0],
      ],
    ],
    [
      [4, 6, 9],
      [
        [11, 1],
        [16, 2],
        [27, 2],
      ],
    ],
    [
      [5, 7, 8],
      [
        [11, 0],
        [20, 1],
        [23, 2],
      ],
    ],
    [
      [4, 7, 11],
      [
        [9, 0],
        [17, 2],
        [26, 2],
      ],
    ],
    [
      [3, 8, 13],
      [
        [11, 2],
        [14, 1],
        [22, 0],
        [28, 1],
      ],
    ],
    [
      [6, 9, 11],
      [
        [12, 1],
        [17, 1],
        [23, 2],
        [28, 2],
      ],
    ],
    [
      [7, 11, 13],
      [
        [7, 0],
        [17, 2],
        [24, 2],
        [31, 2],
        [36, 2],
      ],
    ],
  ].map(([caps, bells], k) => ({ caps, bells, name: names[k] }));
  function chime(u) {
    const { s, metrics, button, guide, hotkeys, say, canvas, loop, score } = u;
    const { c, ctx, text, dot, line, rect, point } = canvas(
      'Glass bells. Select hourglasses, then let the sand fall until one empties.',
      660,
      490,
    );
    const ink = '#18172e',
      cream = '#fff3d4',
      gold = '#ffd36b',
      red = '#ff8493',
      colors = [gold, '#7fecee', '#fa97ce'];
    const letter = (i) => 'ABC'[i],
      log = () => s.logs[s.page];
    let level,
      t,
      mask,
      par,
      flow = 0,
      from,
      delta;
    const done = () => t.step === level.bells.length;
    const top = () => t.upper.map((v, i) => ((mask >> i) & 1 ? level.caps[i] - v : v));
    function glass(x, i, cap, v) {
      const col = colors[i],
        flip = (mask >> i) & 1;
      rect(x - 87, 112, 174, 287, flip ? col : '#8780b5');
      rect(x - 84, 115, 168, 281, flip ? '#443450' : ink);
      text(letter(i) + ' • ' + cap, x, 137, 25, col);
      for (const dir of [-1, 1]) {
        const y = 251 + dir * 87;
        line(x - 60, y, x + 60, y, '#b77c56', 12);
        line(x - 62, y - 4, x + 62, y - 4, cream, 4);
        for (let j = 0; j < 41; j++) {
          const w = Math.min(50, 4 + 1.65 * j);
          const amount = dir === -1 ? v : cap - v;
          const filled =
            dir === -1
              ? j < 40 * Math.pow(amount / cap, 0.58)
              : j >= 40 * Math.pow(1 - amount / cap, 0.58);
          rect(x - w, 251 + dir * 2 * j, w * 2, 2.3, filled ? col : '#343458');
          rect(x - w + 3, 251 + dir * 2 * j, 4, 2.3, '#ffffff60');
        }
        for (const side of [-1, 1]) {
          line(x + side * 4, 251, x + side * 50, 251 + dir * 56, cream, 3);
          line(x + side * 50, 251 + dir * 56, x + side * 50, y, cream, 3);
          line(x + side * 58, 251, x + side * 58, y, '#c18654', 4);
          dot(x + side * 58, y, 6, gold);
        }
      }
      if (flow > 0 && v > 0)
        for (let j = 0; j < 8; j++) dot(x, 252 + ((j * 9 + 80 * (1 - flow)) % 72), 2, col);
      text(Math.ceil(v) + ' left', x, 372, 24, col);
    }
    function draw() {
      const sky = ctx.createLinearGradient(0, 0, 0, 490);
      sky.addColorStop(0, '#332853');
      sky.addColorStop(1, '#b56371');
      rect(0, 0, 660, 490, sky);
      for (let i = 0; i < 65; i++) dot((67 * i) % 660, (37 * i) % 420, i % 3 === 0 ? 2 : 1, '#fff1c9a0');
      rect(0, 0, 660, 48, ink);
      text(level.name, 16, 25, 25, cream, 'left');
      text(
        done() ? 'ALL RUNG' : t.missed ? 'MISSED' : 'BELL ORDER',
        642,
        25,
        22,
        t.missed ? red : gold,
        'right',
      );
      level.bells.forEach(([when, i], j) => {
        const x = 330 + (j - (level.bells.length - 1) / 2) * 128;
        rect(x - 57, 57, 114, 43, j < t.step ? colors[i] : ink);
        if (j === t.step) rect(x - 57, 96, 114, 4, t.missed ? red : colors[i]);
        text(letter(i) + ' @' + when, x, 79, 24, j < t.step ? ink : colors[i]);
      });
      top().forEach((v, i) =>
        glass(
          330 + (i - (t.upper.length - 1) / 2) * 208,
          i,
          level.caps[i],
          flow > 0 ? Math.max(0, from[i] - delta * (1 - flow)) : v,
        ),
      );
      const end = level.bells.at(-1)[0],
        at = (time) => 32 + 596 * Math.min(time / end, 1);
      rect(0, 414, 660, 76, ink);
      line(32, 439, 628, 439, '#726484', 6);
      for (const [when, i] of level.bells) dot(at(when), 439, 9, colors[i]);
      const forecast = advance(level, t, mask);
      if (forecast) dot(at(forecast.time), 439, 6, forecast.missed ? red : cream);
      const x = at(flow > 0 ? t.time - flow * delta : t.time);
      line(32, 439, x, 439, cream, 4);
      rect(x - 4, 425, 8, 28, cream);
      text(
        done()
          ? 'Concert complete'
          : t.missed
            ? 'Undo to try again'
            : flow
              ? 'Sand falling'
              : forecast
                ? 'Next stop   ' + forecast.time
                : 'Select a glass to flip',
        330,
        470,
        22,
        forecast?.missed ? red : cream,
      );
    }
    function refresh(msg, action = 0) {
      metrics(
        ['Score', s.page + 1 + '/12'],
        ['Time', t.time],
        ['Flips', t.cost + '/' + par],
        ['Best', s.best[s.page] || '—'],
      );
      const next = level.bells[t.step];
      selectors.forEach((b, i) => {
        b.hidden = i >= level.caps.length;
        b.disabled = t.missed || done();
        b.textContent = ((mask >> i) & 1 ? 'Cancel ' : 'Flip ') + letter(i);
      });
      run.disabled = !advance(level, t, mask);
      say(
        msg ||
          (done()
            ? t.cost === par
              ? 'Perfect bells! You used the fewest possible flips.'
              : 'Concert complete. Can you use fewer flips?'
            : t.missed
              ? 'Missed ' + letter(next[1]) + ' at ' + next[0] + '. Undo a stop or rewind.'
              : !s.page && !t.time
                ? 'Flip A, then let it run. Flip B at time 3 to ring it at 8.'
                : 'Glass ' +
                  letter(next[1]) +
                  ' must finish at time ' +
                  next[0] +
                  '. ' +
                  (mask
                    ? 'Run to commit the selected flips.'
                    : 'You can flip several glasses together.')),
      );
      score(s.best.filter(Boolean).length, action);
      draw();
    }
    function start() {
      level = levels[s.page];
      par = solve(level).cost;
      t = replay(level, log());
      mask = flow = 0;
      refresh();
    }
    function toggle(i) {
      if (i >= t.upper.length || t.missed || done()) return;
      flow = 0;
      mask ^= 1 << i;
      refresh();
    }
    function pour() {
      const step = advance(level, t, mask);
      if (!step) return;
      from = top();
      delta = step.dt;
      flow = 1;
      log().push(mask);
      mask = 0;
      t = step;
      if (done()) s.best[s.page] = Math.min(t.cost, s.best[s.page] || Infinity);
      refresh('', 1);
    }
    function clue() {
      flow = 0;
      const a = solve(level, t);
      if (!a) return refresh('No path from here. Undo a stop and try the hint again.');
      if (done()) return refresh();
      const group = level.caps.map((_, i) => ((a.path[0] >> i) & 1 ? letter(i) : '')).filter(Boolean);
      refresh(
        (group.length ? 'Flip only ' + group.join(' + ') : 'Run without flipping') +
          '. Best possible finish from here uses ' +
          a.cost +
          ' flips total.',
      );
    }
    loop((dt) => {
      if (flow > 0) {
        flow = Math.max(0, flow - dt * 1.8);
        draw();
      }
    });
    const undo = () => {
        log().pop();
        start();
      },
      page = (d) => () => {
        s.page = (s.page + d + levels.length) % levels.length;
        start();
      };
    const selectors = colors.map((_, i) => button('', () => toggle(i))),
      run = button('Run', pour);
    button('Undo', undo);
    button('Hint', clue);
    button('Rewind', () => {
      s.logs[s.page] = [];
      start();
    });
    button('Previous', page(-1));
    button('Next', page(1));
    hotkeys({
      a: () => toggle(0),
      b: () => toggle(1),
      c: () => toggle(2),
      r: pour,
      z: undo,
      h: clue,
      n: page(1),
      p: page(-1),
    });
    c.onpointerdown = (e) => {
      const [x, y] = point(e);
      if (y < 110 || y > 405) return;
      level.caps.forEach((_, i) => {
        if (Math.abs(330 + (i - (t.upper.length - 1) / 2) * 208 - x) < 94) toggle(i);
      });
    };
    guide(
      'Ring each marked glass at its listed time. A, B and C preview flips. Flipping a partly full glass swaps the sand above and below. R runs until any glass drains. Run again to leave the others alone. Z undoes a stop. H suggests the cheapest continuation. N and P change scores.',
    );
    start();
  }
  if (typeof module !== 'undefined') module.exports = { chime, advance, begin, levels, solve, replay };
  else root.Cabinets.games.chime = chime;
})(globalThis);
