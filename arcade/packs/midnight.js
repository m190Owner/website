(function (root) {
  'use strict';
  // Each bank has three five-machine queues. Matching faults at the
  // front can share a repair kit, but both machines still draw power.
  const faults = [
    ['Fan', 2, 0, -3, '#78ecf4'],
    ['Cell', 0, 1, 3, '#ffdf85'],
    ['Board', 2, 2, 3, '#fb8c91'],
    ['Screen', 3, 1, 2, '#c4a0ff'],
    ['Parts', 1, 0, 1, '#abefa6'],
  ];
  // fault name, power drawn, parts cost, heat, display colour.
  // Fans cool three degrees and a repaired cell returns four power.
  const cap = 9;
  const moves = [[0], [1], [2], [0, 1], [1, 2], [0, 2], []];
  function first() {
    return { at: [0, 0, 0], power: 6, parts: 3, heat: 0, turn: 0 };
  }
  const count = (t) => t.at[0] + t.at[1] + t.at[2];
  function act(l, t, m) {
    if (count(t) === 15 || t.turn >= 32) return;
    const a = moves[m],
      at = t.at.slice();
    let { power, parts, heat } = t;
    if (!a.length) {
      power = Math.min(cap, power + 3);
      parts = Math.min(5, parts + 1);
      heat = Math.max(0, heat - 5);
      if (t.power === power && t.parts === parts && t.heat === heat) return;
    } else {
      const f = l[a[0]][at[a[0]]];
      if (f == null || a.some((i) => l[i][at[i]] !== f)) return;
      const [, draw, cost, rise] = faults[f];
      power -= draw * a.length;
      parts -= cost;
      heat += rise * a.length;
      if (power < 0 || parts < 0 || heat > cap) return;
      heat = Math.max(0, heat);
      if (f === 1) power = Math.min(cap, power + 4 * a.length);
      if (f === 4) parts = Math.min(5, parts + 2 * a.length);
      for (const i of a) at[i]++;
    }
    return { at, power, parts, heat, turn: t.turn + 1 };
  }
  function replay(l, log, clean) {
    let t = first();
    for (const m of log) {
      const v = act(l, t, m);
      if (v) {
        clean?.push(m);
        t = v;
      }
    }
    return t;
  }
  // Breadth-first search bounds state by the three queues and resource caps.
  // Time is omitted since the first visit is always the earliest.
  function resolve(l, t = first()) {
    const queue = [t],
      prev = [-1],
      via = [-1],
      seen = new Set();
    for (let a = 0; a < queue.length; a++) {
      const cur = queue[a];
      if (count(cur) === 15) {
        const path = [];
        for (let i = a; i; i = prev[i]) path.push(via[i]);
        return path.reverse();
      }
      for (const m of [3, 4, 5, 0, 1, 2, 6]) {
        const v = act(l, cur, m);
        if (!v) continue;
        const code =
          (((v.at[0] * 6 + v.at[1]) * 6 + v.at[2]) * 10 + v.power) * 60 + v.parts * 10 + v.heat;
        if (seen.has(code)) continue;
        seen.add(code);
        queue.push(v);
        prev.push(a);
        via.push(m);
      }
    }
  }
  function deal(seed) {
    let z = seed;
    const bag = [0, 0, 0, 1, 1, 1, 2, 2, 2, 3, 3, 3, 4, 4, 4];
    for (let i = 14; i > 0; i--) {
      z = (Math.imul(z, 1664525) + 1013904223) >>> 0;
      const j = (z >>> 8) % (i + 1);
      [bag[i], bag[j]] = [bag[j], bag[i]];
    }
    return [bag.slice(0, 5), bag.slice(5, 10), bag.slice(10)];
  }

  const seeds = [31, 6, 17, 18, 5, 2, 12, 3, 10, 8];
  const pars = [13, 13, 14, 14, 14, 13, 13, 15, 15, 16];
  const names = [
    'First light',
    'After hours',
    'Basement',
    'Side alley',
    'Cabinet row',
    'Star room',
    'Old school',
    'Upstairs',
    'Show floor',
    'The marquee',
  ];
  const labels = ['A', 'B', 'C', 'A + B', 'B + C', 'A + C', 'Service'];
  function faultsAt(l, t, m) {
    return moves[m].map((i) => l[i][t.at[i]]);
  }
  function why(l, t, m) {
    if (m === 6) return 'Already cool and fully supplied.';
    const list = faultsAt(l, t, m);
    if (list.some((f) => f == null)) return 'That lane is online.';
    if (list.some((f) => f !== list[0])) return 'Pair only matching faults at the front of two lanes.';
    const [, power, parts, heat] = faults[list[0]];
    if (t.power < power * list.length) return 'Not enough power. Repair a cell or service the cart.';
    if (parts > t.parts) return 'Short on parts. Repair a parts cabinet or service the cart.';
    if (t.heat + heat * list.length > cap) return 'Too hot. Repair a fan or service the cart.';
    return '';
  }
  function midnight(u) {
    const { s, canvas, button, guide, metrics, score, say, hotkeys, loop } = u;
    const { c, point, bg, rect, dot, line, text } = canvas(
      'Cabinet repair desk. Select a lane or a matching pair, then repair. Each list runs left to right.',
      820,
      516,
    );
    const green = '#98f8ce',
      white = '#fff6de',
      rose = '#ff879b',
      blue = '#77e3ff',
      ink = '#16152c',
      gold = '#ffdb75';
    const bank = () => (s.wild ? 10 : s.page),
      log = () => s.logs[bank()];
    const catalog = root.Arcade.games.slice(0, 150);
    let l,
      t,
      par,
      chosen = 0,
      flash = 0,
      last = [],
      lab = false;
    const repaired = () => s.best.slice(0, 10).reduce((n, v) => n + (v ? 15 : 0), 0);
    function title(i, j) {
      return catalog[15 * s.page + 5 * i + j].name;
    }
    function draw() {
      bg('#19172e');
      const done = count(t) === 15;
      text(s.wild ? 'Overtime' : names[s.page], 18, 26, 25, white, 'left');
      text(s.wild ? 'Deal ' + s.seed : 'Arcade ' + repaired() + '/150', 802, 26, 23, green, 'right');
      if (lab) {
        rect(12, 55, 796, 441, ink);
        text('FAULT', 40, 92, 23, white, 'left');
        text('POWER', 318, 92, 23, blue);
        text('PARTS', 509, 92, 23, gold);
        text('HEAT', 690, 92, 23, rose);
        for (const [i, row] of faults.entries()) {
          const y = 143 + 51 * i;
          text(row[0], 40, y, 26, row[4], 'left');
          text(['−2', '+4', '−2', '−3', '−1'][i], 318, y, 27, blue);
          text(['0', '−1', '−2', '−1', '+2'][i], 509, y, 27, gold);
          text((row[3] > 0 ? '+' : '') + row[3], 690, y, 27, rose);
        }
        line(35, 380, 785, 380, '#4f4865', 3);
        text('Pairs pay one parts cost for two repairs.', 410, 415, 24, green);
        text('Service gives +3 power, +1 part and −5 heat.', 410, 460, 23, white);
        return;
      }
      const next = act(l, t, chosen);
      for (let i = 0; i < 3; i++) {
        const y = 53 + 106 * i,
          on = moves[chosen].includes(i);
        rect(12, y, 796, 100, on ? '#3a3856' : '#24223b');
        text('ABC'[i], 49, y + 46, 32, on ? gold : white);
        for (let j = 0; j < 5; j++) {
          const x = 87 + 144 * j,
            f = l[i][j],
            active = j === t.at[i],
            fixed = j < t.at[i],
            color = fixed ? green : faults[f][4];
          const selected = active && on;
          rect(x, y + 6, 132, 88, selected ? (next ? gold : rose) : active ? white : '#4e4968');
          rect(x + 4, y + 10, 124, 80, ink);
          rect(x + 14, y + 16, 104, 40, fixed ? '#285650' : '#2e2c48');
          if (fixed) {
            text('#' + (15 * s.page + i * 5 + j + 1), x + 66, y + 37, 23, green);
            if (flash && last.includes(i) && j === t.at[i] - 1)
              rect(x + 12, y + 15, 108, 42, '#ffffff55');
          } else text(faults[f][0], x + 66, y + 36, 23, color);
          if (fixed) text('ONLINE', x + 66, y + 74, 19, green);
          else {
            line(x + 31, y + 79, x + 31, y + 68, white, 4);
            dot(x + 31, y + 67, 6, color);
            for (let r = 0; r < 3; r++) dot(x + 67 + r * 16, y + 73, 5, r === 0 ? color : '#736e90');
          }
        }
      }
      if (done) {
        rect(42, 379, 736, 123, ink);
        text(t.turn === par ? 'PERFECT SHIFT' : 'ALL LANES ONLINE', 410, 414, 32, gold);
        text(
          repaired() === 150
            ? '150 machines running. Doors open!'
            : 'Try a new bank or aim for ' + par + ' turns.',
          410,
          466,
          23,
          white,
        );
        return;
      }
      for (const [j, [name, key, max, col]] of [
        ['Power', 'power', 9, blue],
        ['Parts', 'parts', 5, gold],
        ['Heat', 'heat', 9, rose],
      ].entries()) {
        const x = 13 + j * 267;
        rect(x, 381, 257, 81, ink);
        text(name + ' ' + t[key] + (next ? ' → ' + next[key] : ''), x + 128, 406, 23, col);
        const w = 226 / max;
        for (let i = 0; i < max; i++) rect(x + 15 + w * i, 430, w - 3, 18, i < t[key] ? col : '#443c58');
      }
      text(
        labels[chosen] +
          (next ? ' ready' : ' unavailable') +
          '   •   ' +
          (chosen === 6 ? 'Resupply the cart' : 'First in line →'),
        410,
        490,
        23,
        next ? green : rose,
      );
    }
    function view(msg = '', n = 0) {
      const full = count(t) === 15,
        end = full || t.turn >= 32;
      if (full) s.best[bank()] = Math.min(s.best[bank()] || Infinity, t.turn);
      metrics(
        ['Bank', s.wild ? 'Free' : s.page + 1 + '/10'],
        ['Online', count(t) + '/15'],
        ['Turns / par', t.turn + '/' + par],
        ['Best', s.best[bank()] || '—'],
      );
      pick.forEach((btn, i) => {
        btn.disabled = end;
        btn.setAttribute('aria-pressed', i === chosen);
      });
      fix.disabled = end || !act(l, t, chosen);
      undo.disabled = !t.turn;
      hint.disabled = end;
      fix.textContent = chosen === 6 ? 'Service cart' : 'Repair ' + labels[chosen];
      manual.textContent = lab ? 'Show floor' : 'Fault guide';
      mode.textContent = s.wild ? 'Campaign' : 'Overtime';
      shuffle.hidden = !s.wild;
      const note = full
        ? 'Doors open. Your restored machines count toward the 150-cabinet badge.'
        : end
          ? 'Shift ended. Undo a choice or restart this bank.'
          : !act(l, t, chosen)
            ? why(l, t, chosen)
            : chosen === 6
              ? 'Spend one turn to cool down, charge and restock.'
              : moves[chosen].map((i) => title(i, t.at[i])).join(' + ') +
                ' · ' +
                faults[faultsAt(l, t, chosen)[0]][0] +
                ' repair. Check the resource preview before committing.';
      say(msg || (s.wild && full ? 'Overtime complete. Shuffle for a new set of faults.' : note));
      draw();
      score(repaired(), n);
    }
    function select(m) {
      if (count(t) === 15 || t.turn >= 32) return;
      lab = false;
      chosen = m;
      view();
    }
    function auto() {
      chosen = [3, 4, 5, 0, 1, 2, 6].find((m) => act(l, t, m)) ?? 0;
    }
    function open() {
      const k = bank();
      l = deal(s.wild ? s.seed : seeds[k]);
      par = s.wild ? resolve(l).length : pars[k];
      const clean = [];
      t = replay(l, log(), clean);
      s.logs[k] = clean;
      lab = false;
      flash = 0;
      last = [];
      auto();
      view();
    }
    function commit() {
      if (lab) {
        lab = false;
        view();
        return;
      }
      if (t.turn >= 32) return;
      const v = act(l, t, chosen);
      if (!v) return;
      const names = moves[chosen].map((i) => title(i, t.at[i]));
      last = moves[chosen];
      log().push(chosen);
      t = v;
      flash = 0.45;
      auto();
      view(
        count(t) === 15 || t.turn >= 32
          ? ''
          : (names.length ? names.join(' + ') + ' online.' : 'Cart serviced.') +
              ' Select the next repair or pair.',
        1,
      );
    }
    function ask() {
      if (hint.disabled) return;
      const p = resolve(l, t);
      if (!p) return view('Too few turns left. Undo your last repair.');
      lab = false;
      chosen = p[0];
      view('Try ' + labels[chosen] + '. Fastest finish from here is turn ' + (p.length + t.turn) + '.');
    }
    function back() {
      if (t.turn) {
        log().pop();
        open();
      }
    }
    function help() {
      lab = !lab;
      view();
    }
    function swap() {
      s.wild = !s.wild;
      open();
    }
    const page = (d) => () => {
      s.wild = false;
      s.page = (s.page + d + 10) % 10;
      open();
    };
    const pick = labels.map((a, i) => button(a, () => select(i))),
      fix = button('', commit),
      manual = button('', help),
      undo = button('Undo', back),
      hint = button('Advice', ask),
      mode = button('', swap);
    const shuffle = button('Shuffle', () => {
      s.seed = (s.seed % 99999) + 1;
      s.logs[10] = [];
      s.best[10] = 0;
      open();
    });
    button('Restart bank', () => {
      s.logs[bank()] = [];
      open();
    });
    button('Previous', page(-1));
    button('Next bank', page(1));
    c.onpointerdown = (e) => {
      const [x, y] = point(e);
      if (lab) return help();
      const i = Math.floor((y - 53) / 106);
      if (i >= 0 && i < 3) {
        if (x < 85 || (t.at[i] < 5 && t.at[i] === Math.floor((x - 87) / 144))) return select(i);
        const j = Math.floor((x - 87) / 144);
        if (j >= 0 && j < 5)
          view(
            title(i, j) +
              ' · ' +
              (j < t.at[i]
                ? 'Online'
                : faults[l[i][j]][0] + ' fault. Repair this lane from left to right.'),
          );
      }
    };
    hotkeys({
      a: () => select(0),
      b: () => select(1),
      c: () => select(2),
      1: () => select(3),
      2: () => select(4),
      3: () => select(5),
      s: () => select(6),
      x: commit,
      h: ask,
      z: back,
      m: swap,
      g: help,
      n: page(1),
      p: page(-1),
    });
    loop((dt) => {
      if (flash) {
        flash = Math.max(0, flash - dt);
        draw();
      }
    });
    guide(
      'Bring the first 150 arcade games online, 15 per bank. Each turn select A/B/C for one machine, 1/2/3 for AB/BC/AC or S for service. X commits. Pair matching faults to share the parts cost. Power and heat cap at nine, parts at five. G shows costs. H advises, Z undoes, N/P switch banks. Each shift lasts 32 turns. Tap any cabinet to see its game. M opens shuffled overtime with a separate save.',
    );
    open();
  }
  if (typeof module !== 'undefined')
    module.exports = { midnight, seeds, pars, deal, first, count, act, resolve, replay, why };
  else root.Cabinets.games.midnight = midnight;
})(globalThis);
