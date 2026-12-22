(function (root) {
  'use strict';
  // A cave is a row of four-lane gates. Read each column from ceiling to floor.
  // # is rock, * a moth, + a spare pulse, ! a drifting spider. A spider
  // trades places with the empty cell below on alternate beats.
  const caverns = [
    ['First echo', 200, '#*.. ..*# ..*# .*## *..# #*.. ##*. ##.* #.*. .*## *..# .*##'],
    ['Fern well', 185, '..*# ##.* #.*. #*.# *..# #*.# ##*. #+.* ..*# .*## *..# #*.# ##*. ##.*'],
    ['Cool current', 170, '*..# .*## ..*# #..* ##+. #*.# *#.. .*## #.*. ##.* ..*# .*## *..# #*.# ##*.'],
    ['Bell chamber', 158, '#*.# !.*# .*## *..# #*.. ..*# .!.* ##*. #*.. *.## .+.# ..*# ##.* #.*.'],
    [
      'Silk tunnel',
      148,
      '#.*. ##.* #.*. .*## *#.. .*## !.*# ##*. #*.. *.!. .*## #+.# ##*. ##.* #.*. .*##',
    ],
    [
      'Water glass',
      138,
      '#*.# !.*# ##.* #.*. .*## *.!. .*## !.*# ##*. #..* !.*# .+## *#.. #*.# ##*. ##.* ##*.',
    ],
    [
      'Frost pocket',
      130,
      '#.*. #!.# #*.. ##*. #*.# *.!. .*## #.*. ##.* !.*# .*## *+## #*.# ##*. #!.* ##*. #*.# *..#',
    ],
    [
      'Deep orchard',
      122,
      '*.## #*.# ##*. #!.* #.*. #*.# *.!. .*## #+.# #..* ##*. .*## *#.. #*.# !.*# #..* #.*. .*## *.##',
    ],
    [
      'Onyx bend',
      116,
      '#*.# !.*# #..* #.!. .*## *.!. .*## !.*# ##*. ##.* !.*# .*## +.## #*.# #.*. #..* !.*# #*.# *#.. #*.#',
    ],
    [
      'Night garden',
      110,
      '##*. #!.* #.*. #*.# *.!. .*## !.*# ##*. #+.* !.*# .*## *#.. #*.# ##*. #!.* !.*# .*## *.## #*.# ##*. ##.* #.*.',
    ],
  ].map(([name, beat, pattern]) => ({ name, beat, gates: pattern.split(' ') }));
  function gate(c, i) {
    const col = [...c.gates[i]],
      spider = col.indexOf('!');
    if (spider !== -1 && i % 2) {
      col[spider] = '.';
      col[spider + 1] = '!';
    }
    return col;
  }
  function fresh() {
    return { lane: 1, hearts: 3, echoes: 3, moths: 0, chain: 0, points: 0, step: 0, lit: 2 };
  }
  function finished(c, r) {
    return !r.hearts || r.step === c.gates.length;
  }
  function cross(c, r, m) {
    if (
      finished(c, r) ||
      !Number.isInteger(m) ||
      m < 0 ||
      m > 7 ||
      Math.abs((m % 4) - r.lane) > 1 ||
      (m >= 4 && !r.echoes)
    )
      return r;
    const next = { ...r, lane: m % 4, step: r.step + 1 };
    if (m >= 4) {
      next.lit = r.step + 3;
      next.echoes--;
    }
    const item = gate(c, r.step)[next.lane];
    const hit = item === '#' || item === '!';
    if (hit) {
      next.hearts--;
      next.chain = 0;
    }
    if (item === '+') next.echoes = Math.min(3, next.echoes + 1);
    if (item === '*') {
      next.moths++;
      next.chain = Math.min(5, next.chain + 1);
      next.points += 10 + next.chain;
    } else if (item !== '+') next.chain = 0;
    if (next.step % 7 === 0) next.echoes = Math.min(3, next.echoes + 1);
    if (finished(c, next) && next.hearts) next.points += 20 * next.hearts + 5 * next.echoes;
    return { ...next, item };
  }
  function replay(c, log) {
    let r = fresh();
    for (const m of log) {
      const next = cross(c, r, m);
      if (next === r) break;
      r = next;
    }
    return r;
  }

  function route(c, initial = fresh()) {
    const cache = new Map();
    function solve(r) {
      if (finished(c, r)) return { gain: 0, log: [] };
      const key = [r.step, r.lane, r.chain].join(',');
      if (cache.has(key)) return cache.get(key);
      let best = null;
      for (let i = 0; i < 4; i++) {
        const next = cross(c, r, i);
        if (next === r || next.hearts < r.hearts) continue;
        const rest = solve(next);
        if (!rest) continue;
        const gain = rest.gain + next.points - r.points;
        if (!best || best.gain < gain) best = { gain, log: [i, ...rest.log] };
      }
      cache.set(key, best);
      return best;
    }
    return solve(initial);
  }
  function batlight(u) {
    const { s, button, canvas, loop, metrics, guide, score, say, hotkeys } = u,
      { c, point, dot, text, line, rect, ctx } = canvas(
        'Four flight lanes in a moonlit cave. Tap a lane or use arrows to aim. Pulse to uncover the next three gates.',
        750,
        500,
      );
    const ink = '#10142a',
      gold = '#ffda79',
      pink = '#ff759b',
      ice = '#76e7ff',
      mint = '#b0f9b1',
      cream = '#fff0d8';
    let k,
      f,
      log,
      r,
      running = false,
      aim = 1,
      time = 0,
      pulse = false,
      flash = 0,
      ghost = false;
    const y = (i) => 119 + i * 94,
      won = () => finished(f, r) && r.hearts > 0;
    function load() {
      k = s.page + (s.practice ? 10 : 0);
      f = caverns[s.page];
      log = s.logs[k];
      r = replay(f, log);
      log.length = r.step;
      running = false;
      time = 0;
      pulse = !s.practice && !!s.pending[k] && r.echoes > 0 && !finished(f, r);
      aim = r.lane;
      flash = 0;
      ghost = false;
      refresh();
    }
    function bat(x, v, d) {
      const lift = 13 * Math.sin(d);
      for (const side of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(x, v);
        for (const [a, b] of [
          [19, -16],
          [42, -19 + lift],
          [35, 5 + lift],
          [24, 1 + lift],
          [17, 12],
          [8, 10],
        ])
          ctx.lineTo(x + a * side, v + b);
        ctx.closePath();
        ctx.fillStyle = '#ae95ff';
        ctx.fill();
        line(x + 7 * side, v, x + 30 * side, v - 10 + lift, '#7554cf', 4);
      }
      dot(x, v, 16, '#48357c');
      for (const side of [-1, 1]) {
        dot(x + side * 11, v - 12, 6, '#674eae');
        dot(x + side * 7, v - 2, 3, cream);
      }
    }
    function draw() {
      const progress = time / f.beat,
        end = finished(f, r),
        lit = pulse ? r.step + 3 : r.lit;
      rect(0, 0, 750, 500, ink);
      for (let i = 0; i < 4; i++) {
        const v = y(i);
        rect(0, v - 44, 750, 88, i === aim ? '#293659' : '#192341');
        for (let j = 0; j < 26; j++)
          dot((83 * j + i * 47) % 740, v - 40 + ((j * 17) % 80), 1 + (j % 2), '#506084');
        text(i + 1, 26, v, 24, i === aim ? gold : '#93a1c1');
      }
      for (let i = 0; i < 5; i++) {
        const j = r.step + i,
          x = 318 + 140 * (i - progress);
        if (j >= f.gates.length) {
          if (j === f.gates.length) for (let m = 0; m < 15; m++) rect(x - 5, 76 + m * 25, 10, 14, mint);
          continue;
        }
        const visible = s.practice || j < lit || (!i && progress >= 0.54);
        if (!visible) {
          rect(x - 57, 75, 114, 370, '#131b34');
          for (let lane = 0; lane < 4; lane++) text('?', x, y(lane), 34, '#53597f');
          continue;
        }
        const col = gate(f, j);
        const spider = col.indexOf('!');
        if (spider >= 0 && i > 0) {
          const start = f.gates[j].indexOf('!');
          if (spider !== start) {
            const sy = y(start) + (y(spider) - y(start)) * progress;
            line(x, y(start), x, y(spider), pink, 2);
            dot(x, sy, 7, pink);
          }
        }
        for (let lane = 0; lane < 4; lane++) {
          const v = y(lane),
            item = col[lane];
          if (item === '#') {
            rect(x - 49, v - 39, 98, 78, '#443958');
            rect(x - 43, v - 33, 86, 62, '#67587b');
            for (let a = 0; a < 3; a++)
              line(x - 41 + a * 30, v + 28, x - 12 + a * 30, v - 30, '#504466', 8);
            line(x - 47, v - 36, x - 47, v + 36, pink, 5);
          } else if (item === '*') {
            for (const d of [-1, 1]) {
              dot(x + d * 10, v - 5, 10, gold);
              dot(x + d * 8, v + 8, 7, '#f3ac56');
            }
            line(x, v - 12, x, v + 11, cream, 5);
          } else if (item === '+') {
            dot(x, v, 23, '#245577');
            dot(x, v, 15, ice);
            text('+', x, v, 27, ink);
          } else if (item === '!') {
            for (let a = 0; a < 3; a++)
              for (const d of [-1, 1]) line(x, v, x + 24 * d, v - 15 + 15 * a, pink, 4);
            dot(x, v, 17, pink);
            dot(x - 6, v - 3, 3, ink);
            dot(x + 6, v - 3, 3, ink);
          }
        }
        if (ghost && s.records[k][j] !== undefined) {
          const h = y(s.records[k][j] % 4);
          for (let a = 0; a < 12; a++)
            dot(x + 32 * Math.cos((a * Math.PI) / 6), h + 32 * Math.sin((a * Math.PI) / 6), 3, mint);
        }
      }
      if (pulse)
        for (let j = 0; j < 3; j++)
          for (let i = 0; i < 14; i++) {
            const a = i * 0.12 - 0.78;
            dot(115 + (68 + 26 * j) * Math.cos(a), y(aim) + (68 + 26 * j) * Math.sin(a), 2, ice);
          }
      if (aim !== r.lane) line(92, y(r.lane), 92, y(aim), mint, 4);
      bat(115, y(aim), progress * 12);
      if (flash > 0) rect(0, 75, 750, 370, '#f03f6633');
      rect(0, 0, 750, 69, ink);
      rect(0, 451, 750, 49, ink);
      text(f.name, 20, 27, 26, cream, 'left');
      text('Pulse ' + (r.echoes - (pulse ? 1 : 0)), 442, 27, 23, ice);
      text('Chain ' + r.chain, 727, 27, 22, gold, 'right');
      rect(15, 54, 720, 8, '#354869');
      rect(15, 54, 720 * progress, 8, progress > 0.54 ? gold : mint);
      text(
        end
          ? won()
            ? 'DAYLIGHT'
            : 'GROUNDED'
          : s.practice
            ? 'SCOUTING'
            : running
              ? 'FLYING'
              : 'PAUSED',
        19,
        476,
        23,
        cream,
        'left',
      );
      text(r.points + ' pts', 372, 476, 23, gold);
      text(
        'Best ' + (s.records[k].length ? replay(f, s.records[k]).points : '—'),
        728,
        476,
        22,
        mint,
        'right',
      );
    }
    function refresh(msg = '', act = 0) {
      const end = finished(f, r);
      if (end) running = false;
      if (won() && (!s.records[k].length || r.points > replay(f, s.records[k]).points))
        s.records[k] = log.slice();
      metrics(
        ['Cave', s.page + 1 + ' / 10'],
        ['Gates', r.step + ' / ' + f.gates.length],
        ['Hearts', r.hearts],
        ['Moths', r.moths + ' / ' + f.gates.filter((g) => g.includes('*')).length],
      );
      score(
        s.records.slice(0, 10).reduce((a, v, i) => a + (v.length ? replay(caverns[i], v).points : 0), 0),
        act,
      );
      playBtn.textContent = s.practice ? 'Advance' : running ? 'Pause' : r.step ? 'Resume' : 'Fly';
      mode.textContent = s.practice ? 'Live flight' : 'Scout';
      up.disabled = down.disabled = playBtn.disabled = end;
      sonar.disabled =
        end || s.practice || !r.echoes || pulse || r.lit >= Math.min(f.gates.length, r.step + 3);
      undo.disabled = !s.practice || !log.length;
      guideBtn.hidden = !s.practice;
      guideBtn.disabled = end;
      trace.disabled = !s.records[k].length;
      trace.textContent = ghost ? 'Hide route' : 'Best route';
      say(
        msg ||
          (end
            ? won()
              ? 'Into daylight with ' +
                r.points +
                ' points! Retry with your best route or try the next cave.'
              : 'Out of hearts. Scout the cave to learn its moth trail.'
            : s.practice
              ? 'Scout mode. Move one lane per gate and press Advance. Undo is available.'
              : !running
                ? 'Choose a lane, then fly. Watch the gold bar for each crossing.'
                : pulse
                  ? 'Echo lit. Three gates revealed.'
                  : r.item === '!' || r.item === '#'
                    ? 'Ouch! Dodge stone and spiders.'
                    : r.item === '+'
                      ? 'Pulse restored.'
                      : r.item === '*'
                        ? 'Moth caught! Keep your streak.'
                        : 'Listen for the next gate.'),
      );
      draw();
    }
    function move(lane) {
      if (finished(f, r)) return;
      aim = Math.min(3, r.lane + 1, Math.max(0, r.lane - 1, lane));
      draw();
    }
    function crossGate() {
      if (finished(f, r)) return;
      const m = aim + (pulse ? 4 : 0),
        a = cross(f, r, m);
      if (a === r) return;
      if (r.hearts > a.hearts) flash = 0.2;
      if (!s.practice) s.pending[k] = 0;
      log.push(m);
      r = a;
      pulse = false;
      aim = r.lane;
      refresh('', 1);
    }
    const up = button('↑ Up', () => move(aim - 1)),
      down = button('↓ Down', () => move(aim + 1)),
      playBtn = button('Fly', () => {
        if (s.practice) crossGate();
        else {
          running = !running;
          refresh();
        }
      }),
      sonar = button('Pulse', () => {
        s.pending[k] = 1;
        pulse = true;
        refresh();
      }),
      guideBtn = button('Flight tip', () => {
        if (!s.practice) return;
        const best = route(f, r);
        if (!best) {
          refresh('No safe path from this lane. Undo a gate to change your approach.');
          return;
        }
        aim = best.log[0];
        refresh(
          'Lane ' + (aim + 1) + ' leads to a safe finish with ' + (r.points + best.gain) + ' points.',
        );
      }),
      mode = button('Scout', () => {
        s.practice = !s.practice;
        load();
      }),
      undo = button('Undo', () => {
        log.pop();
        load();
      }),
      trace = button('Best route', () => {
        ghost = !ghost;
        refresh(ghost ? 'Mint rings show your best flight on visible gates.' : '');
      });
    function page(d) {
      s.page = (s.page + d + 10) % 10;
      load();
    }
    button('Previous', () => page(-1));
    button('Retry', () => {
      if (!s.practice) s.pending[k] = 0;
      s.logs[k] = [];
      load();
    });
    button('Next cave', () => page(1));
    c.onpointerdown = (e) => {
      const [x, v] = point(e);
      if (v < 70) {
        sonar.click();
        return;
      }
      if (v > 450) {
        playBtn.click();
        return;
      }
      move(Math.round((v - 119) / 94));
    };
    hotkeys({
      ArrowUp: () => up.click(),
      ArrowDown: () => down.click(),
      ' ': () => playBtn.click(),
      f: () => playBtn.click(),
      p: () => sonar.click(),
      u: () => undo.click(),
      1: () => move(0),
      2: () => move(1),
      3: () => move(2),
      4: () => move(3),
    });
    guide(
      'Tap a lane or use ↑ ↓ to aim one lane from the last crossing. Fly or pause with F. Cross the gate when the bar fills. Hidden gates appear as it turns gold. Avoid rocks and pink spiders. P reveals three gates early. Collect blue orbs for extra pulses and recharge every seven gates. Catch moths in a row for a bonus. Save hearts and pulses for finish points. Scout at your own pace with separate records.',
    );
    load();
    loop((dt) => {
      if (flash > 0) {
        flash = Math.max(0, flash - dt);
        draw();
      }
      if (!running) return;
      time += dt * 100;
      if (time >= f.beat) {
        time -= f.beat;
        crossGate();
      }
      draw();
    });
  }
  if (typeof module !== 'undefined')
    module.exports = { batlight, caverns, gate, route, cross, fresh, replay, finished };
  else root.Cabinets.games.batlight = batlight;
})(globalThis);
