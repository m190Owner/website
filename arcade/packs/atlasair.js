(function (root) {
  'use strict';
  const W = 11,
    H = 5;
  // Altitude 0 is the lowest wind band. Burn to climb and vent to descend.
  // A dropped sandbag rises two bands without using fuel.
  const actions = ['Drift', 'Burn', 'Vent', 'Drop bag'];
  const steps = [0, 1, -1, 2];
  function start(f) {
    return { x: f.start, h: 0, t: 0, gas: f.gas, bags: f.bags, sacks: 0, ended: '' };
  }
  function vector(f, h, t) {
    return f.wind[h][t % f.wind[h].length];
  }
  const index = (x, h) => x + W * h;
  const ready = (f, r) => r.sacks === (1 << f.mail.length) - 1;
  function move(f, r, i) {
    if (r.ended || !Number.isInteger(i) || i < 0 || i >= 4) return null;
    const h = r.h + steps[i];
    if (h < 0 || h >= H || (i === 1 && !r.gas) || (i === 3 && !r.bags)) return null;
    const dx = vector(f, h, r.t);
    const next = { ...r, gas: r.gas - (i === 1 ? 1 : 0), bags: r.bags - (i === 3 ? 1 : 0), t: r.t + 1 };
    function cross(x, y) {
      next.x = x;
      next.h = y;
      if (x < 0 || x >= W) {
        next.ended = 'boundary';
        return;
      }
      const p = index(x, y);
      if (f.storm.includes(p)) {
        next.ended = 'storm';
        return;
      }
      const j = f.mail.indexOf(p);
      if (j >= 0) next.sacks |= 1 << j;
    }
    for (let j = r.h; j !== h && !next.ended;) cross(r.x, (j += Math.sign(h - r.h)));
    for (let j = 0; j < Math.abs(dx) && !next.ended; j++) cross(next.x + Math.sign(dx), h);
    if (!next.ended) {
      if (next.h === 0 && next.x === f.port && ready(f, next)) next.ended = 'landed';
      else if (next.t >= f.limit) next.ended = 'night';
    }
    return next;
  }
  function replay(f, path) {
    const states = [start(f)];
    for (const i of path) {
      const next = move(f, states.at(-1), i);
      if (!next) break;
      states.push(next);
    }
    return states;
  }
  function solve(f, initial = start(f)) {
    const queue = [{ r: initial, path: [] }],
      seen = new Set();
    for (const { r, path } of queue) {
      if (r.ended === 'landed') return path;
      if (r.ended) continue;
      const key = [r.x, r.h, r.t % f.period, r.sacks, r.gas, r.bags].join(',');
      if (seen.has(key)) continue;
      seen.add(key);
      for (let i = 0; i < 4; i++) {
        const next = move(f, r, i);
        if (next && (!next.ended || next.ended === 'landed'))
          queue.push({ r: next, path: [...path, i] });
      }
    }
    return null;
  }
  function field([name, start, port, gas, bags, wind, mail, storm, par]) {
    return {
      name,
      start,
      port,
      gas,
      bags,
      wind,
      mail,
      storm,
      par,
      period: wind[0].length,
      limit: par + 5,
    };
  }
  const fields = [
    ['Post hill', 1, 9, 2, 0, [[1], [2], [-1], [1], [-2]], [24], [], 6],
    ['Backdraft', 2, 8, 3, 0, [[1], [2], [-1], [-2], [2]], [17, 37], [12], 9],
    ['The bend', 8, 2, 2, 1, [[-1], [1], [-2], [2], [-1]], [30, 52], [17, 45, 0], 10],
    [
      'Lime bluff',
      1,
      7,
      3,
      1,
      [
        [1, 0],
        [2, 1],
        [-1, -2],
        [2, -1],
        [0, 1],
      ],
      [48, 38],
      [51, 12, 35, 45],
      10,
    ],
    [
      'Dapple',
      8,
      9,
      4,
      1,
      [
        [-1, 1],
        [-2, 0],
        [2, -1],
        [-1, -2],
        [1, 2],
      ],
      [19, 51],
      [27, 28, 49, 33],
      9,
    ],
    [
      'High wire',
      1,
      2,
      4,
      2,
      [
        [1, 1, 0],
        [-1, 2, 2],
        [2, -1, 0],
        [-1, -2, 0],
        [1, 2, -1],
      ],
      [45, 35, 23],
      [26, 50, 3, 27, 44],
      11,
    ],
    [
      'Trade wind',
      8,
      1,
      5,
      1,
      [
        [-1, 0, 1],
        [1, -2, 0],
        [0, 2, -2],
        [1, -2, 2],
        [-1, -1, -2],
      ],
      [29, 49, 7],
      [27, 46, 35, 3, 20, 40],
      12,
    ],
    [
      'Night train',
      6,
      4,
      4,
      2,
      [
        [0, -2, 1],
        [2, 1, -2],
        [1, -2, -1],
        [-2, 1, 1],
        [2, -2, 1],
      ],
      [38, 52, 42],
      [43, 14, 20, 39, 29, 48],
      14,
    ],
    [
      'Lemon jet',
      1,
      8,
      5,
      2,
      [
        [2, 0, -1, 1],
        [1, -1, 2, 0],
        [2, -2, -1, 1],
        [-1, 2, 0, -2],
        [0, 1, 2, -1],
      ],
      [47, 35, 15],
      [4, 18, 39, 5, 33, 6],
      15,
    ],
    [
      'Sea stacks',
      9,
      3,
      5,
      2,
      [
        [-2, 0, 1, -1],
        [-1, 1, -2, 0],
        [-2, 2, 1, -1],
        [1, -2, 0, 2],
        [0, -1, -2, 1],
      ],
      [38, 47, 12],
      [5, 39, 24, 6, 34, 28, 7],
      15,
    ],
    [
      'Weather eye',
      3,
      8,
      6,
      2,
      [
        [1, -1, 1, 0],
        [2, 0, -2, -2],
        [0, -1, 1, 2],
        [1, 2, 0, -1],
        [-2, 2, 0, -2],
      ],
      [49, 28, 30, 46],
      [18, 48, 41, 16, 52, 7],
      16,
    ],
    [
      'Aurora',
      2,
      9,
      6,
      2,
      [
        [2, -2, 0, -1],
        [-2, 0, 1, 2],
        [0, 2, -1, -2],
        [2, 1, -1, 0],
        [-2, 0, 1, -2],
      ],
      [30, 26, 6, 45],
      [11, 42, 0, 21, 16, 13, 1],
      17,
    ],
  ].map(field);
  const count = (r) => r.sacks.toString(2).replaceAll('0', '').length;
  function advice(f, states) {
    for (let i = states.length - 1; i >= 0; i--) {
      const path = solve(f, states[i]);
      if (path?.length) return { i, action: path[0], steps: path.length };
    }
  }
  function atlasair(u) {
    const { s, canvas, stage, el, button, guide, say, metrics, hotkeys, score } = u;
    const { c, point, rect, line, dot, text, bg } = canvas(
      'Balloon mail route. Wind for this turn and the next two is on the right. Tap a reachable altitude to preview a move.',
      810,
      442,
    );
    const ink = '#172142',
      gold = '#ffda75',
      mint = '#94ffda',
      cream = '#fff4d6',
      rose = '#ff859e',
      sky = '#92d9ff';
    const X = (x) => 33 + x * 55,
      Y = (h) => 329 - h * 62;
    const log = () => s.logs[s.page],
      best = () => s.best[s.page];
    let f,
      states,
      r,
      action = -1,
      view = -1,
      trail = true;
    const panel = el('div', stage);
    panel.style.cssText = 'display:flex;justify-content:center;gap:6px;flex-wrap:wrap;padding:5px';
    const btns = actions.map((v, i) => button(i + 1 + ' · ' + v, () => pick(i), panel));
    function track(a, b, color, w) {
      line(X(a.x), Y(a.h), X(a.x), Y(b.h), color, w);
      const dest = Math.max(5, Math.min(608, X(b.x)));
      line(X(a.x), Y(b.h), dest, Y(b.h), color, w);
      dot(dest, Y(b.h), w + 1, color);
    }
    function draw(next) {
      bg(ink);
      text(s.page + 1 + ' · ' + f.name, 9, 22, 24, gold, 'left');
      text('Turn ' + r.t + ' / ' + f.limit, 596, 22, 23, cream, 'right');
      for (const [j, t] of ['Now', '+1', '+2'].entries())
        text(t, 648 + j * 62, 22, 23, j ? cream : mint);
      for (let h = 0; h < H; h++) {
        const y = Y(h);
        rect(5, y - 30, 605, 60, ['#604664', '#4c426b', '#383f70', '#2a3868', '#252e57'][h]);
        for (let x = 0; x < W; x++) {
          const px = X(x);
          rect(px - 26, y - 28, 52, 56, '#11193039');
          dot(px, y, 2, '#8b85aa');
        }
        for (let i = 0; i < 3; i++) {
          const dx = vector(f, h, r.t + i),
            center = 648 + i * 62;
          rect(center - 29, y - 29, 58, 58, i ? '#2c3155' : r.h === h ? '#3e715f' : '#2a4a5a');
          text(dx === 0 ? '·' : dx < 0 ? '←' + -dx : dx + '→', center, y, 24, i ? cream : mint);
        }
      }
      for (let i = 0; i < 11; i++) text(i + 1, X(i), 381, 20, cream);
      rect(X(f.port) - 26, Y(0) - 28, 52, 56, '#206759');
      line(X(f.port) - 14, Y(0) + 19, X(f.port) - 14, Y(0) - 20, cream, 4);
      rect(X(f.port) - 13, Y(0) - 20, 29, 19, mint);
      text('H', X(f.port) + 2, Y(0) - 10, 17, ink);
      for (const v of f.storm) {
        const x = X(v % W),
          y = Y(Math.floor(v / W));
        dot(x - 12, y, 12, '#251d48');
        dot(x + 12, y, 12, '#251d48');
        dot(x, y - 6, 17, '#251d48');
        line(x + 5, y - 14, x - 6, y + 3, rose, 5);
        line(x - 6, y + 3, x + 5, y + 3, rose, 5);
        line(x + 5, y + 3, x - 4, y + 19, rose, 5);
      }
      if (trail) for (let i = 1; i <= r.t; i++) track(states[i - 1], states[i], '#bdcafa95', 3);
      f.mail.forEach((v, j) => {
        const x = X(v % W),
          y = Y(Math.floor(v / W));
        if (r.sacks & (1 << j)) {
          text('✓', x, y, 25, mint);
          return;
        }
        rect(x - 21, y - 15, 42, 30, ink);
        rect(x - 18, y - 12, 36, 24, gold);
        for (const k of [-1, 1]) line(x, y + 2, x + k * 17, y - 11, ink, 3);
      });
      if (next) {
        const color = next.ended && next.ended !== 'landed' ? rose : mint;
        track(r, next, color, 5);
        if (next.x >= 0 && next.x < W) {
          const x = X(next.x),
            y = Y(next.h);
          for (const k of [-1, 1]) {
            rect(x - 26, y + k * 25, 52, 3, color);
            rect(x + k * 25, y - 25, 3, 52, color);
          }
        }
      }
      const x = X(Math.max(0, Math.min(W - 1, r.x))),
        y = Y(r.h);
      for (const k of [-1, 1]) line(x + k * 14, y, x + k * 8, y + 20, cream, 2);
      dot(x, y - 8, 20, cream);
      dot(x, y - 9, 18, '#f25d6c');
      for (let j = -17; j <= 17; j++) {
        const dx = 8 * Math.sqrt(1 - (j * j) / 324);
        rect(x - dx, y - 9 + j, 2 * dx, 1.2, gold);
      }
      rect(x - 10, y + 14, 20, 12, '#d88955');
      rect(x - 11, y + 13, 22, 4, cream);
      text(
        view >= 0
          ? 'Best route · ' + view + ' / ' + best().length
          : next
            ? actions[action] + ' → ' + describe(next)
            : 'Gold ' +
              f.par +
              ' turns · ' +
              (best().length ? 'Best ' + best().length : 'No landing yet'),
        14,
        419,
        22,
        next?.ended && next.ended !== 'landed' ? rose : cream,
        'left',
      );
      text('H · ' + (f.port + 1), 785, 419, 23, mint, 'right');
    }
    function describe(n) {
      if (n.ended)
        return {
          landed: 'Safe landing!',
          storm: 'Storm strike',
          boundary: 'Off map',
          night: 'Nightfall',
        }[n.ended];
      return (
        'Column ' +
        (n.x + 1) +
        ' · Band ' +
        (n.h + 1) +
        (count(n) > count(r) ? ' · Mail +' + (count(n) - count(r)) : '')
      );
    }
    function show(msg = '', actionsTaken = 0) {
      const watching = view >= 0;
      states = replay(f, watching ? best().slice(0, view) : log());
      r = states.at(-1);
      if (!watching) {
        log().length = r.t;
        if (r.ended === 'landed') {
          const mark = s.help[s.page] ? 1 : r.t <= f.par ? 3 : 2;
          s.stars[s.page] = Math.max(mark, s.stars[s.page]);
          if (!best().length || best().length > r.t) s.best[s.page] = log().slice();
        }
      }
      const next = move(f, r, action),
        total = s.stars.reduce((a, b) => a + b);
      metrics(
        ['Mail', count(r) + '/' + f.mail.length],
        ['Fuel', r.gas],
        ['Bags', r.bags],
        ['Stars', total + '/36'],
      );
      btns.forEach((b, i) => {
        b.disabled = watching || !move(f, r, i);
        b.setAttribute('aria-pressed', i === action);
      });
      go.disabled = !next || watching;
      undo.disabled = watching || !log().length;
      hint.disabled = watching || r.ended === 'landed';
      reset.disabled = watching;
      watch.disabled = !best().length;
      watch.textContent = watching ? 'Return' : 'Best flight';
      back.hidden = forward.hidden = !watching;
      back.disabled = view <= 0;
      forward.disabled = !watching || view === best().length;
      path.setAttribute('aria-pressed', trail);
      say(
        msg ||
          (watching
            ? 'Step through your shortest route. Return to resume.'
            : r.ended === 'landed'
              ? 'Mail delivered! ' + s.stars[s.page] + ' of 3 stars. Try the next route.'
              : r.ended
                ? describe(r) + '. Undo a turn or retry.'
                : next
                  ? 'Fly or tap the move again to commit. ' + describe(next) + '.'
                  : ready(f, r)
                    ? 'All mail aboard. Finish on H in the lowest band.'
                    : 'Choose an altitude. Move vertically first, then follow the Now arrow in that band.'),
      );
      draw(next);
      score(total, actionsTaken);
    }
    function pick(i) {
      if (!btns[i] || btns[i].disabled) return;
      if (action === i) {
        go.click();
        return;
      }
      action = i;
      show();
    }
    function clear() {
      view = action = -1;
      show();
    }
    const go = button('Fly', () => {
      log().push(action);
      action = -1;
      show('', 1);
    });
    const undo = button('Undo', () => {
      log().pop();
      clear();
    });
    const hint = button('Hint', () => {
      const plan = advice(f, states);
      s.help[s.page] = 1;
      action = plan.i === r.t ? plan.action : -1;
      show(
        (action < 0 ? 'Undo ' + (r.t - plan.i) + ' turns, then try ' : 'Try ') +
          actions[plan.action] +
          '. ' +
          plan.steps +
          ' moves to land from there. Hints earn one star.',
      );
    });
    const reset = button('Retry', () => {
      log().length = 0;
      s.help[s.page] = 0;
      clear();
    });
    const path = button('Trail', () => {
      trail = !trail;
      show();
    });
    const watch = button('Best flight', () => {
      action = -1;
      view = view < 0 ? 0 : -1;
      show();
    });
    const back = button('Back', () => {
        view--;
        show();
      }),
      forward = button('Step', () => {
        view++;
        show();
      });
    function visit(d) {
      s.page = (s.page + d + fields.length) % fields.length;
      f = fields[s.page];
      clear();
    }
    button('Previous', () => visit(-1));
    button('Next route', () => visit(1));
    const keys = {
      g: () => go.click(),
      ' ': () => go.click(),
      u: () => undo.click(),
      r: () => reset.click(),
      v: () => watch.click(),
      t: () => path.click(),
      h: () => hint.click(),
      p: () => visit(-1),
      n: () => visit(1),
      ArrowRight: () => forward.click(),
      ArrowLeft: () => back.click(),
      Escape: clear,
    };
    btns.forEach((b, i) => (keys[i + 1] = () => b.click()));
    hotkeys(keys);
    c.onpointerdown = (e) => {
      const [x, y] = point(e);
      if (x < 0 || x > 810 || y < 51 || y > 360) return;
      pick(steps.indexOf(Math.round((329 - y) / 62) - r.h));
    };
    guide(
      'Collect all letters and finish on the home flag H before dark. Each turn you drift at this height (1), burn one fuel to rise one band (2), vent to descend one (3), or drop a sandbag to rise two (4). Then the wind pushes you. A dot means calm. You touch all squares along the way. Avoid storms and map edges. G commits, U undoes, H hints for one star, R retries without help. Match gold time for three stars. V and arrows review your shortest flight. N/P change routes.',
    );
    visit(0);
  }
  if (typeof module !== 'undefined')
    module.exports = { atlasair, fields, start, move, solve, replay, vector, advice };
  else root.Cabinets.games.atlasair = atlasair;
})(globalThis);
