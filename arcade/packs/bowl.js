(function (root) {
  'use strict';
  const full = 1023;
  const count = (m) => m.toString(2).split('1').length - 1;
  const oils = [
    ['Fresh', 0, 1],
    ['Cross', -49, 0.65],
    ['Dry', 0, 1.8],
    ['Tilt', 54, 0.9],
    ['Glass', 0, 0.35],
  ];
  function rack(mask) {
    let a = [],
      i = 0;
    for (let r = 0; r < 4; r++)
      for (let j = 0; j <= r; j++, i++) {
        if (mask & (1 << i))
          a.push({ x: (j - r / 2) * 50, y: 202 - r * 43, v: 0, u: 0, r: 13, i, mass: 1 });
      }
    return a;
  }
  function launch(mask, f, [x, aim, spin, speed]) {
    const [, drift, grip] = oils[f];
    return {
      mask,
      items: [
        { x, y: 474, v: ((aim - x) / 272) * speed, u: -speed, r: 21, i: -1, mass: 4.7 },
        ...rack(mask),
      ],
      acc: (drift + spin * grip * 34) * 2,
      age: 0,
    };
  }
  function tick(a) {
    const dt = 1 / 120,
      b = a.items[0];
    a.age++;
    for (const p of a.items) {
      if (p.out) continue;
      if (p === b) {
        p.v += dt * a.acc * Math.min(1, (474 - p.y) / 130);
      } else {
        p.v *= 0.981;
        p.u *= 0.981;
      }
      p.x += p.v * dt;
      p.y += p.u * dt;
      if (Math.abs(p.x) > 130 || p.y < -25 || p.y > 530) {
        p.out = true;
        if (p === b && p.y > 202) a.gutter = true;
      }
    }
    for (let i = 0; i < a.items.length; i++) {
      const p = a.items[i];
      if (p.out) continue;
      for (let j = i + 1; j < a.items.length; j++) {
        const q = a.items[j];
        if (q.out) continue;
        const dx = q.x - p.x,
          dy = q.y - p.y,
          d = Math.hypot(dx, dy);
        if (d >= p.r + q.r || !d) continue;
        const nx = dx / d,
          ny = dy / d,
          impact = (p.v - q.v) * nx + (p.u - q.u) * ny;
        if (impact <= 0) continue;
        const kick = (1.82 * impact) / (1 / p.mass + 1 / q.mass);
        p.v -= (nx * kick) / p.mass;
        p.u -= (ny * kick) / p.mass;
        q.v += (nx * kick) / q.mass;
        q.u += (ny * kick) / q.mass;
        for (const z of [p, q])
          if (z !== b && Math.hypot(z.v, z.u) > 45) {
            a.mask &= ~(1 << z.i);
            z.fallen = true;
          } else if (z !== b && !z.fallen) {
            z.u = z.v = 0;
          }
      }
    }
    return a.age >= 300;
  }
  function simulate(mask, f, shot) {
    const a = launch(mask, f, shot);
    while (!tick(a)) {}
    return a.mask;
  }
  function sheet() {
    return { f: 0, mask: full, frames: Array.from({ length: 5 }, () => []) };
  }
  function record(card, mask) {
    const a = card.frames[card.f],
      pins = count(card.mask) - count(mask);
    a.push(pins);
    if (card.f < 4 ? !mask || a.length === 2 : a.length === 3 || (a.length === 2 && a[0] + a[1] < 10)) {
      card.f++;
      card.mask = full;
      return true;
    }
    card.mask = mask || full;
    return false;
  }
  function tally(card) {
    const all = card.frames.flat(),
      scores = [];
    let sum = 0,
      index = 0;
    for (let i = 0; i < card.frames.length; i++) {
      const a = card.frames[i];
      if (!a.length) break;
      const need = i === 4 ? a.length : a[0] === 10 || a[0] + a[1] === 10 ? 3 : 2;
      if (index + need > all.length) break;
      sum += all.slice(index, index + need).reduce((s, v) => s + v, 0);
      scores.push(sum);
      index += a.length;
    }
    return scores;
  }
  function match(local, shots) {
    const cards = Array.from({ length: local ? 2 : 1 }, sheet);
    let turn = 0;
    for (const shot of shots) {
      const c = cards[turn];
      if (c.f === 5) break;
      if (record(c, simulate(c.mask, c.f, shot)) && local) turn = 1 - turn;
    }
    return { turn, cards };
  }

  const drills = [
    [129, 2],
    [73, 4],
    [220, 0],
    [513, 0],
    [387, 3],
    [68, 1],
    [644, 4],
    [42, 3],
    [34, 4],
    [672, 2],
    [480, 3],
  ];
  function symbols(a) {
    return a
      .map((v, i) =>
        v === 10 && (i === 0 || (i === 1 && a[0] === 10) || (i === 2 && (a[0] !== 10 || a[1] === 10)))
          ? 'X'
          : (i === 1 && a[0] < 10 && v + a[0] === 10) ||
              (i === 2 && a[0] === 10 && a[1] < 10 && v + a[1] === 10)
            ? '/'
            : v || '–',
      )
      .join(' ');
  }
  function bowl({ s, button, canvas, loop, say, guide, hotkeys, score, metrics }) {
    const { c, point, bg, dot, rect, line, text } = canvas(
      'Five-frame lane. Tap near the ball to set your stance and farther up to aim.',
      660,
      530,
    );
    const aqua = '#6dedf2',
      pink = '#ff739e',
      gold = '#ffcf66',
      white = '#fff5dc',
      ink = '#211631',
      mauve = '#b59ecf',
      speeds = ['Soft', 'Cruise', 'Fast'],
      modes = ['Solo', 'Duel', 'Spares'];
    let cards,
      turn,
      f,
      mask,
      done,
      a,
      clock,
      trail = [],
      note = '',
      current;
    const index = () => (s.mode === 2 ? 3 : s.mode === 0 ? 0 : turn + 1);
    const draft = () => s.drafts[index()];
    const cleared = () => count(s.clear);
    const total = (card) => tally(card).at(-1) || 0;
    function sync() {
      const drill = s.mode === 2,
        local = s.mode === 1;
      ({ cards, turn } = match(local, drill ? [] : s.logs[s.mode]));
      current = cards[turn];
      done = current.f === 5;
      [mask, f] = drill ? drills[s.page] : [current.mask, Math.min(current.f, 4)];
    }
    function paint() {
      bg('#17132c');
      rect(15, 0, 300, 530, '#443767');
      rect(29, 0, 272, 530, '#141327');
      for (let i = 0; i < 13; i++)
        rect(35 + i * 20, 0, 20, 530, ['#d59555', '#e2a867', '#e9b775', '#dd9d5a'][i % 4]);
      for (let i = 0; i < 19; i++) rect(36 + (i % 13) * 20, (i * 113 + 170) % 530, 18, 2, '#ac624b66');
      rect(35, 0, 260, 29, '#301834');
      rect(35, 24, 260, 6, pink);
      for (let x of [22, 308])
        for (let y = 7; y < 530; y += 28) rect(x - 3, y, 6, 17, x < 165 ? pink : aqua);
      rect(35, 419, 260, 5, ink);
      for (let i = -3; i <= 3; i++) {
        const x = 165 + i * 30,
          y = 350 + Math.abs(i) * 10;
        line(x - 6, y, x, y - 9, ink, 4);
        line(x + 6, y, x, y - 9, ink, 4);
      }
      const shot = draft(),
        [x, aim, spin, speed] = shot,
        col = turn ? pink : aqua;
      if (!a && !done) {
        const sim = launch(0, f, shot);
        line(x + 165, 474, aim + 165, 202, '#694257', 3);
        while (!sim.items[0].out && sim.items[0].y >= 40) {
          tick(sim);
          const b = sim.items[0];
          if (sim.age % 6 === 0) dot(165 + b.x, b.y, 4, '#412352');
        }
        for (const r of [-1, 1]) {
          line(165 + aim + 8 * r, 211, 165 + aim - 8 * r, 193, ink, 3);
        }
      }
      for (const [tx, ty] of trail) dot(165 + tx, ty, 5, '#fffad580');
      for (const p of a ? a.items.slice(1) : rack(mask)) {
        if (p.out) continue;
        const x = 165 + p.x,
          y = p.y;
        dot(x + 2, y + 4, 15, '#23123060');
        dot(x, y, 15, ink);
        dot(x, y, 13, p.fallen ? pink : white);
        dot(x, y, 8, '#cd3150');
        dot(x, y, 5, p.fallen ? ink : white);
      }
      const b = a ? a.items[0] : { x, y: 474 };
      if (!b.out) {
        const bx = 165 + b.x,
          by = b.y;
        dot(bx + 2, by + 4, 23, '#2d104bbb');
        dot(bx, by, 23, ink);
        dot(bx, by, 20, col);
        dot(bx - 8, by - 10, 6, white);
        for (const [dx, dy] of [
          [3, -6],
          [10, 2],
          [0, 5],
        ])
          dot(bx + dx, by + dy, 3, ink);
      }
      const drill = s.mode === 2;
      text(
        drill
          ? 'SPARE CLUB'
          : done
            ? 'FINAL SCORES'
            : modes[s.mode].toUpperCase() + '   /   ' + (f + 1) + ' OF 5',
        488,
        32,
        26,
        col,
      );
      if (drill) {
        text('Rack ' + (s.page + 1) + ' of ' + drills.length, 488, 99, 29, white);
        drills.forEach((_, i) => {
          const x = 365 + (i % 6) * 49,
            y = 161 + Math.floor(i / 6) * 55;
          dot(x, y, 23, i === s.page ? white : ink);
          dot(x, y, 19, s.clear & (1 << i) ? gold : '#52397a');
          text(i + 1, x, y, 21, s.clear & (1 << i) ? ink : white);
        });
        text('Clear in one shot', 488, 271, 24, white);
      } else {
        cards.forEach((card, i) => {
          const y = 74 + i * 116;
          text(
            (s.mode ? 'P' + (i + 1) : 'SCORE') +
              '    ' +
              total(card) +
              (i === turn && !done ? '   ◀' : ''),
            487,
            y,
            23,
            i ? pink : aqua,
          );
          const sums = tally(card);
          card.frames.forEach((frame, j) => {
            const x = 356 + j * 63;
            rect(x - 28, y + 20, 59, 64, j === card.f && i === turn ? '#683766' : '#3f305b');
            text(symbols(frame) || '·', x + 1, y + 36, j === 4 ? 17 : 23, white);
            text(sums[j] ?? ' ', x + 1, y + 67, 21, gold);
          });
        });
        if (!s.mode) {
          text('X   next two count', 488, 204, 22, mauve);
          text('/   next one counts', 488, 240, 22, mauve);
          text('BEST   ' + s.best + ' / 150', 488, 281, 23, gold);
        }
      }
      rect(329, 309, 317, 206, '#302047');
      const [name, drift, grip] = oils[f];
      text(name + '  ' + (drift < 0 ? '←' : drift > 0 ? '→' : '·') + '  ×' + grip, 487, 337, 25, gold);
      const num = (n) => (n > 0 ? '+' + n : String(n));
      text('Start ' + num(x) + '   Aim ' + num(aim), 487, 385, 22, white);
      text('Hook ' + num(spin) + '   ' + speeds[(speed - 240) / 60], 487, 424, 23, white);
      text(
        a
          ? 'ROLLING'
          : done
            ? 'GAME OVER'
            : drill
              ? s.clear & (1 << s.page)
                ? 'CLEARED'
                : 'ONE BALL'
              : count(mask) + ' STANDING',
        487,
        480,
        26,
        col,
      );
    }
    function update(action = 0) {
      const drill = s.mode === 2;
      metrics(
        ['Play', modes[s.mode]],
        ['Lane', oils[f][0]],
        ['Pins', count(mask)],
        drill ? ['Cleared', cleared() + '/11'] : ['Best', s.best + '/150'],
      );
      for (const control of controls) control.disabled = !!a || done;
      for (const b of pages) {
        b.hidden = !drill;
        b.disabled = !!a;
      }
      mode.disabled = !!a;
      mode.textContent = 'Mode · ' + modes[(s.mode + 1) % 3];
      reset.textContent = drill ? 'Reset aim' : 'New game';
      reset.disabled = !!a || (!drill && !s.logs[s.mode].length);
      say(
        done
          ? s.mode
            ? total(cards[0]) === total(cards[1])
              ? 'Draw!'
              : 'Player ' + (total(cards[0]) > total(cards[1]) ? 1 : 2) + ' wins!'
            : total(current) === 150
              ? 'Perfect game!'
              : total(current) + ' points. ' + (total(current) >= 100 ? 'Century club!' : 'Aim for 100.')
          : note ||
              (drill
                ? 'Take down the whole rack in one shot. Change racks with [ and ].'
                : 'The dotted path predicts the hook. Tap the lane to aim just off center.'),
      );
      paint();
      score(s.best, action);
    }
    function edit(i, v, absolute = false) {
      if (a || done) return;
      const d = draft(),
        lim = [100, 120, 3][i];
      d[i] =
        i === 3
          ? d[i] === 360
            ? 240
            : d[i] + 60
          : Math.max(-lim, Math.min(lim, absolute ? v : d[i] + v));
      note = '';
      update();
    }
    function roll() {
      if (a || done) return;
      a = launch(mask, f, draft());
      clock = 0;
      trail = [];
      note = 'Ball away!';
      update();
    }
    function finish() {
      const pins = count(mask) - count(a.mask),
        drill = s.mode === 2;
      note = a.gutter
        ? 'Gutter ball.'
        : !a.mask
          ? mask === full
            ? 'Strike!'
            : 'Spare!'
          : pins + ' down. ' + count(a.mask) + ' standing at the stop.';
      if (drill) {
        if (!a.mask) {
          s.clear |= 1 << s.page;
          note = 'Clean sweep! Try another rack.';
        } else note += ' Adjust your line and try again.';
      } else {
        const prev = turn;
        s.logs[s.mode].push([...draft()]);
        sync();
        if (prev !== turn && !done) note += ' Pass to P' + (turn + 1) + '.';
        if (done) s.best = Math.max(s.best, ...cards.map(total));
      }
      a = null;
      trail = [];
      update(1);
    }
    function change() {
      if (a) return;
      s.mode = (s.mode + 1) % 3;
      note = '';
      sync();
      update();
    }
    function page(d) {
      if (a || s.mode !== 2) return;
      s.page = (s.page + d + drills.length) % drills.length;
      note = '';
      sync();
      update();
    }
    const rollButton = button('Roll', roll);
    const controls = [rollButton],
      map = { ' ': roll, x: roll, m: change, '[': () => page(-1), ']': () => page(1) };
    for (const [key, label, i, d] of [
      ['ArrowLeft', 'Aim ←', 1, -10],
      ['ArrowRight', 'Aim →', 1, 10],
      ['a', 'Step ←', 0, -10],
      ['d', 'Step →', 0, 10],
      ['q', 'Hook −', 2, -1],
      ['e', 'Hook +', 2, 1],
      ['s', 'Speed', 3, 1],
    ]) {
      map[key] = () => edit(i, d);
      controls.push(button(label, map[key]));
    }
    const pages = [button('‹ Rack', map['[']), button('Rack ›', map[']'])],
      mode = button('Mode', change),
      reset = button('New game', () => {
        if (a) return;
        if (s.mode === 2) {
          s.drafts[3] = [0, 0, 0, 300];
        } else {
          s.logs[s.mode] = [];
          for (const i of s.mode ? [1, 2] : [0]) s.drafts[i] = [0, 0, 0, 300];
        }
        note = '';
        sync();
        update();
      });
    c.onpointerdown = (e) => {
      const [x, y] = point(e);
      if (x <= 315) edit(y > 420 ? 0 : 1, 10 * Math.round((x - 165) / 10), true);
    };
    hotkeys(map);
    guide(
      'Bowl five frames. Tap below the line or use A/D to step. Tap higher or use arrows to aim. Q/E adds hook, S changes speed, X rolls. Lane arrows show drift and × scales hook. Strikes add the next two rolls, spares add one. M switches solo, local duel and spare practice with separate saves.',
    );
    sync();
    update();
    loop((dt) => {
      if (!a) return;
      clock += dt * 180;
      while (clock >= 1) {
        clock--;
        const b = a.items[0];
        if (!b.out && a.age % 5 === 0) trail.push([b.x, b.y]);
        if (tick(a)) return finish();
      }
      paint();
    });
  }
  if (typeof module !== 'undefined')
    module.exports = { bowl, sheet, tally, record, simulate, match, drills, symbols };
  else root.Cabinets.games.bowl = bowl;
})(globalThis);
