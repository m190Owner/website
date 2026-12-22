(function (root) {
  'use strict';
  // Three pools, eastbound barges start high and westbound barges start low.
  // A shared pair of paddles trades one level between adjacent pools.
  const contracts = [
    ['First passage', '2', '', [2, 2, 1]],
    ['Return fare', '', '1', [2, 1, 0]],
    ['Switchback', '1', '1', [2, 0, 0]],
    ['Steamboat', '21', '', [2, 1, 0]],
    ['Grain run', '', '12', [1, 0, 0]],
    ['Sunken mile', '2', '1', [0, 2, 1], [1]],
    ['Clay bend', '11', '1', [2, 1, 1]],
    ['Rose dock', '1', '12', [1, 0, 1], [2]],
    ['Linen quay', '11', '11', [0, 2, 0], [1, 4]],
    ['Hill market', '21', '12', [0, 1, 0], [3]],
    ['Cold storage', '12', '21', [2, 0, 2], [2, 3]],
    ['Long haul', '121', '112', [1, 2, 0], [2, 3]],
  ].map(([name, left, right, level, closed = []]) => ({
    closed,
    name,
    q: [[...left].map(Number), [...right].map(Number)],
    level,
  }));
  function fresh(f) {
    return { berth: 0, level: f.level.slice(), boats: [0, 0, 0], queue: [0, 0], delivered: 0 };
  }
  function won(f, r) {
    return r.delivered === f.q[0].length + f.q[1].length;
  }
  function key(r) {
    return r.berth + '/' + r.level.join('') + '/' + r.boats.join(',') + '/' + r.queue.join('');
  }
  // A positive load goes east. Magnitudes 1 and 2 denote small and large
  // vessels. Magnitude 3 is a pair of small vessels sailing together.
  function move(f, r, m) {
    if (won(f, r) || !Number.isInteger(m) || m < 0 || m > 13 || f.closed.includes(m)) return;
    const level = r.level.slice(),
      boats = r.boats.slice(),
      queue = r.queue.slice();
    let delivered = r.delivered,
      cost = 1,
      berth = r.berth;
    if (m < 6) {
      const i = m >> 1,
        up = m % 2 === 0;
      if (up ? level[i] === 2 : level[i] === 0) return;
      level[i] += up ? 1 : -1;
      cost = up ? 4 : 2;
    } else if (m < 8) {
      const i = m - 6;
      if (Math.abs(level[i] - level[i + 1]) < 2) return;
      level[i] = level[i + 1] = 1;
    } else if (m < 10) {
      const d = m - 8,
        i = d ? 2 : 0,
        load = f.q[d][queue[d]];
      if (
        !load ||
        level[i] !== 2 - i ||
        (boats[i] && Math.sign(boats[i]) !== (d ? -1 : 1)) ||
        (boats[i] && (Math.abs(boats[i]) !== 1 || load !== 1))
      )
        return;
      boats[i] = boats[i] ? (d ? -3 : 3) : d ? -load : load;
      queue[d]++;
    } else if (m === 13) {
      if ((!berth && !boats[1]) || (berth && boats[1])) return;
      [berth, boats[1]] = [boats[1], berth];
    } else {
      const i = m - 10,
        load = boats[i],
        j = i + Math.sign(load);
      if (!load) return;
      if (j < 0 || j > 2) {
        if (level[i] !== 2 - i) return;
        delivered += Math.abs(load) === 3 ? 2 : 1;
      } else {
        if (level[i] !== level[j] || boats[j]) return;
        boats[j] = load;
      }
      boats[i] = 0;
    }
    return { r: { berth, level, boats, queue, delivered }, cost };
  }

  function solve(f, root) {
    const buckets = [[{ r: root, log: [] }]],
      seen = new Map([[key(root), 0]]);
    for (let d = 0; d < buckets.length; d++) {
      if (!buckets[d]) continue;
      for (const { r, log } of buckets[d]) {
        if (won(f, r)) return { cost: d, log };
        if (seen.get(key(r)) < d) continue;
        for (let i = 0; i < 14; i++) {
          const next = move(f, r, i);
          if (!next) continue;
          const k = key(next.r),
            price = d + next.cost;
          if (seen.has(k) && seen.get(k) <= price) continue;
          seen.set(k, price);
          (buckets[price] ??= []).push({ r: next.r, log: [...log, i] });
        }
      }
    }
    return null;
  }
  function replay(f, log) {
    let r = fresh(f),
      cost = 0,
      used = 0;
    for (const m of log) {
      const next = move(f, r, m);
      if (!next) break;
      r = next.r;
      cost += next.cost;
      used++;
    }
    return { r, cost, used };
  }
  function sluice(u) {
    const { s, canvas, button, metrics, guide, score, say, hotkeys } = u;
    const { c, point, dot, line, rect, text, ctx } = canvas(
      'Canal Keeper. Dispatch boats at the outer docks, adjust water levels and sail between equal pools. Buttons inside the diagram match the letter keys.',
      780,
      542,
    );
    const ink = '#12243d',
      cream = '#fff3d4',
      gold = '#ffcf69',
      ice = '#88e0ff',
      mint = '#87eeb8',
      pink = '#ff91ab';
    const keys = 'qawsedzxlr123b',
      titles = [
        'Raise A',
        'Lower A',
        'Raise B',
        'Lower B',
        'Raise C',
        'Lower C',
        'Balance A and B',
        'Balance B and C',
        'Launch from the left',
        'Launch from the right',
        'Sail from A',
        'Sail from B',
        'Sail from C',
        'Use side dock',
      ];
    const center = (i) => 216 + i * 174,
      water = (n) => 344 - 67 * n;
    const hit = [
      ...Array.from({ length: 6 }, (_, j) => [
        center(j >> 1) + (j % 2 ? 39 : -39),
        419,
        72,
        j % 2 ? '−' : '+',
      ]),
      [303, 140, 118, 'A ⇄ B'],
      [477, 140, 118, 'B ⇄ C'],
      [63, 482, 109, 'Send'],
      [717, 482, 109, 'Send'],
      ...Array.from({ length: 3 }, (_, i) => [center(i), 482, 150, 'Sail ' + 'ABC'[i]]),
      [390, 81, 222, 'Side dock'],
    ];
    let f,
      log,
      r,
      cost,
      par,
      tip = -1,
      review = -1;
    // Only complete voyages can qualify as records, including on import.
    s.records.forEach((row, i) => {
      if (!row.length) return;
      const result = replay(contracts[i], row);
      if (!won(contracts[i], result.r)) row.length = 0;
      else row.length = result.used;
    });
    function load() {
      f = contracts[s.page];
      log = s.logs[s.page];
      const now = replay(f, log);
      log.length = now.used;
      par = targets[s.page];
      review = -1;
      tip = -1;
      refresh();
    }
    function boat(x, y, n, scale = 1) {
      if (!n) return;
      const d = Math.sign(n),
        color = d === 1 ? gold : pink;
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(d * scale, scale);
      function drawBoat(offset, w) {
        rect(offset - w / 2, -17, w, 18, color);
        line(offset + w / 2 - 2, -8, offset + w / 2 + 12, -21, color, 7);
        rect(offset - w / 2 + 6, -34, 21, 18, cream);
        rect(offset - w / 2 + 10, -30, 10, 8, ink);
        rect(offset - w / 2 + 3, -37, 28, 5, ink);
        for (let j = 0; j < (w > 60 ? 3 : 1); j++)
          rect(offset - w / 2 + 33 + 17 * j, -30, 14, 12, color);
      }
      if (Math.abs(n) === 3) {
        drawBoat(-34, 50);
        drawBoat(29, 50);
      } else drawBoat(-4, Math.abs(n) === 2 ? 98 : 55);
      ctx.restore();
    }
    function draw() {
      rect(0, 0, 780, 542, ink);
      rect(0, 47, 780, 325, '#254462');
      dot(607, 109, 28, '#fed29a');
      for (let j = 0; j < 20; j++) rect(40 * j, 155 - 26 * Math.sin(j * 8), 40, 215, '#365e70');
      for (let j = 0; j < 29; j++) rect(j * 27, 185 + 20 * Math.sin(j * 7), 27, 170, '#284d60');
      text(f.name, 18, 25, 25, cream, 'left');
      text(
        review >= 0
          ? 'REPLAY ' + review + ' / ' + s.records[s.page].length
          : won(f, r)
            ? 'CANAL CLEAR'
            : 'TARGET ' + par,
        760,
        25,
        24,
        mint,
        'right',
      );
      for (let i = -1; i < 4; i++) {
        const dock = i < 0 || i === 3,
          x = dock ? (i < 0 ? 63 : 717) : center(i),
          w = dock ? 124 : 172,
          level = dock ? (i < 0 ? 2 : 0) : r.level[i],
          y = water(level);
        rect(x - w / 2, y, w, 373 - y, '#237fa4');
        for (let a = 0; a < 4; a++)
          if (y + 15 + a * 22 < 371)
            line(x - w / 2 + 9, y + 14 + a * 22, x + w / 2 - 11, y + 14 + a * 22, '#328faf', 3);
        rect(x - w / 2, y, w, 6, ice);
        if (!dock) {
          for (let a = 0; a < 3; a++)
            rect(x - w / 2 + 8, water(a) - 2, 14, 4, a === level ? cream : '#58778b');
          rect(x - 48, 347, 96, 34, ink);
          text('ABC'[i] + ' · ' + level, x, 364, 25, cream);
          boat(x, y, r.boats[i]);
        } else {
          const d = i < 0 ? 0 : 1,
            q = f.q[d].slice(r.queue[d]);
          text(d ? 'LOW · 0' : 'HIGH · 2', x, 75, 22, cream);
          text(
            q.length ? q.map((n) => (n === 2 ? 'L' : 'S')).join(' ') : '—',
            x,
            111,
            24,
            d ? pink : gold,
          );
          boat(x, y, q[0] * (d ? -1 : 1), 0.85);
        }
      }
      for (let i = 0; i < 4; i++) {
        const x = 129 + 174 * i;
        rect(x - 6, 183, 12, 190, ink);
        rect(x - 2, 186, 4, 185, '#68849b');
        const levels = [2, ...r.level, 0];
        if (levels[i] === levels[i + 1]) dot(x, water(levels[i]), 8, mint);
      }
      rect(0, 382, 780, 160, ink);
      for (const [m, [x, y, w, label]] of hit.entries()) {
        const active = review < 0 && log.length < 160 && !!move(f, r, m),
          closed = f.closed.includes(m);
        rect(x - w / 2, y - 25, w, 50, tip === m ? gold : active ? mint : '#31455c');
        const title =
          m === 13
            ? (r.berth ? 'Recall ' : 'Park ') +
              (r.berth
                ? (r.berth > 0 ? '→' : '←') +
                  (Math.abs(r.berth) === 3 ? 'SS' : Math.abs(r.berth) === 2 ? 'L' : 'S')
                : 'in bay')
            : label;
        text(
          keys[m].toUpperCase() + ' ' + (closed ? '×' : title),
          x,
          y,
          22,
          closed ? pink : active ? ink : '#96a5b9',
        );
      }
      text('Raise 4   ·   Lower 2   ·   Sail / balance / dock 1', 390, 526, 21, cream);
    }
    function refresh(note = '', act = 0) {
      const k = s.page,
        rec = s.records[k],
        view = replay(f, review >= 0 ? rec.slice(0, review) : log);
      r = view.r;
      cost = view.cost;
      const end = won(f, r);
      if (review < 0 && end && (!rec.length || cost < replay(f, rec).cost)) s.records[k] = log.slice();
      const best = s.records[k].length ? replay(f, s.records[k]).cost : null;
      const stars = s.records.reduce((a, row, i) => {
        if (!row.length) return a;
        const v = replay(contracts[i], row).cost;
        return a + (v === targets[i] ? 3 : v <= targets[i] + 4 ? 2 : 1);
      }, 0);
      metrics(
        ['Canal', k + 1 + ' / 12'],
        ['Delivered', r.delivered + ' / ' + (f.q[0].length + f.q[1].length)],
        ['Cost', cost + ' / ' + par],
        ['Best', best || '—'],
      );
      score(stars, act);
      undo.disabled = !log.length || review >= 0;
      advice.disabled = end || review >= 0;
      show.disabled = !best;
      show.textContent = review >= 0 ? 'End replay' : 'Best route';
      back.disabled = review <= 0;
      step.disabled = review < 0 || review >= rec.length;
      say(
        note ||
          (review >= 0
            ? review
              ? titles[rec[review - 1]] + '.'
              : 'Opening water levels.'
            : end
              ? cost === par
                ? 'Gold! All boats through at minimum cost.'
                : 'All through. Save ' + (cost - par) + ' for gold.'
              : log.length >= 160
                ? 'Move log full. Undo or restart this canal.'
                : !log.length
                  ? (f.q[0].length
                      ? 'Send gold boats right to level 0. '
                      : 'Send pink boats left to level 2. ') + 'Mint buttons are ready.'
                  : 'Match neighboring water levels to sail. Balance a high and a low pool to save water.'),
      );
      draw();
    }
    function action(m) {
      if (review >= 0 || won(f, r) || log.length >= 160) return;
      const next = move(f, r, m);
      tip = -1;
      if (!next) {
        refresh(
          f.closed.includes(m)
            ? 'That valve is broken. Use the neighboring balance gate.'
            : m < 6
              ? 'That pool is already at its limit.'
              : m < 8
                ? 'Balance needs one pool at 2 and one at 0. Both become 1.'
                : m < 10
                  ? 'Match the dock level and leave space for the next boat.'
                  : m === 13
                    ? 'Keep either the bay or pool B empty for this transfer.'
                    : 'Sail toward the far dock. The next pool must be empty at the same level.',
        );
        return;
      }
      log.push(m);
      refresh(
        won(f, next.r)
          ? ''
          : titles[m] +
              ' · +' +
              next.cost +
              '. ' +
              (next.r.delivered > r.delivered ? 'Delivery complete!' : 'Mint controls are available.'),
        1,
      );
    }
    const undo = button('Undo', () => {
        log.pop();
        tip = -1;
        refresh();
      }),
      advice = button('Hint', () => {
        const plan = solve(f, r);
        if (!plan) {
          refresh('Traffic jam. Undo until there is a way through.');
          return;
        }
        tip = plan.log[0];
        refresh(
          titles[tip] +
            ' (' +
            keys[tip].toUpperCase() +
            '). Best finish from here costs ' +
            (cost + plan.cost) +
            '.',
        );
      }),
      show = button('Best route', () => {
        tip = -1;
        review = review < 0 ? 0 : -1;
        refresh();
      }),
      back = button('‹ Step', () => {
        review--;
        refresh();
      }),
      step = button('Step ›', () => {
        review++;
        refresh();
      });
    function page(d) {
      s.page = (s.page + d + 12) % 12;
      load();
    }
    button('Previous', () => page(-1));
    button('Retry canal', () => {
      s.logs[s.page] = [];
      load();
    });
    button('Next canal', () => page(1));
    c.onpointerdown = (e) => {
      const [x, y] = point(e),
        m = hit.findIndex(([a, b, w]) => Math.abs(a - x) < w / 2 && Math.abs(b - y) < 26);
      if (m >= 0) action(m);
    };
    hotkeys({
      ...Object.fromEntries([...keys].map((v, i) => [v, () => action(i)])),
      h: () => advice.click(),
      u: () => undo.click(),
      ArrowLeft: () => back.click(),
      ArrowRight: () => step.click(),
    });
    guide(
      'Tap mint controls or press their letters. Gold boats sail right, pink left. Launch and sail between matching levels. Each pool holds a large boat (L) or two small boats (S) launched together. Park a group beside B to let traffic pass. Balance levels 2 and 0 to make two 1s. Crossed valves are broken. Match the target for three stars, or finish within four for two.',
    );
    load();
  }
  const targets = [8, 11, 17, 18, 22, 24, 21, 33, 24, 44, 41, 52];
  if (typeof module !== 'undefined')
    module.exports = { sluice, contracts, targets, fresh, won, move, replay, solve };
  else root.Cabinets.games.sluice = sluice;
})(globalThis);
