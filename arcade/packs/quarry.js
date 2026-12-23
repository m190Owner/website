(function (root) {
  'use strict';
  // Both supports must be removed before a gem is free. Each miner can
  // reach under a single support once. Rows have six to one stones.
  const rows = Array.from({ length: 6 }, (_, j) =>
    Array.from({ length: 6 - j }, (_, i) => (j * (13 - j)) / 2 + i),
  );
  const parents = rows.flatMap((row, j) =>
    row.map((_, i) => (j ? [rows[j - 1][i], rows[j - 1][i + 1]] : [])),
  );
  const colors = ['#ff839d', '#7cd8ff', '#b3e17c', '#e6b1ff'],
    names = ['Ruby', 'Ice', 'Jade', 'Opal'];
  const pits = [
    ['First cut', 'Mica', 1, 0, 78],
    ['Riverbed', 'Flint', 1, 1, 86],
    ['Twin spires', 'Garnet', 2, 2, 39],
    ['Green seam', 'Olivine', 2, 0, 48],
    ['Sun cave', 'Citrine', 2, 1, 91],
    ['Bell hollow', 'Beryl', 3, 2, 75],
    ['Ice vein', 'Agate', 3, 1, 36],
    ['Deep cut', 'Quartz', 3, 0, 95],
    ['Crown mine', 'Onyx', 4, 2, 44],
    ['The heart', 'Jasper', 4, 1, 72],
  ].map(([name, rival, depth, rule, seed]) => ({ name, rival, depth, rule, seed }));
  function deal(f, edition = 0) {
    let z = f.seed + edition * 123457;
    const stones = Array.from({ length: 20 }, (_, i) => ({
      kind: Math.floor(i / 5),
      value: 1 + (i % 5),
    }));
    for (let i = 19; i > 0; i--) {
      z = (Math.imul(z, 1664525) + 1013904223) >>> 0;
      let j = (z >>> 8) % (i + 1);
      [stones[i], stones[j]] = [stones[j], stones[i]];
    }
    stones.push({ kind: 4, value: 6 });
    return { ...f, stones };
  }
  const initial = () => ({
    taken: 0,
    turn: 0,
    hooks: 3,
    piles: [
      [0, 0, 0, 0],
      [0, 0, 0, 0],
    ],
    base: [0, 0],
  });
  function cost(r, n) {
    if (!Number.isInteger(n) || n < 0 || n > 20 || r.taken & (1 << n)) return -1;
    let remaining = 0;
    for (const p of parents[n]) if (!(r.taken & (1 << p))) remaining++;
    if (!remaining) return 0;
    return remaining === 1 && r.hooks & (1 << (r.turn % 2)) ? 1 : -1;
  }
  function options(r) {
    const out = [];
    for (let j = 0; j <= 20; j++) if (cost(r, j) !== -1) out.push(j);
    return out;
  }
  function take(f, r, n) {
    const fee = cost(r, n);
    if (fee < 0) return null;
    const player = r.turn % 2,
      gem = f.stones[n],
      base = r.base.slice(),
      piles = r.piles.slice();
    piles[player] = piles[player].slice();
    if (gem.kind !== 4) piles[player][gem.kind]++;
    base[player] += gem.value;
    return {
      taken: r.taken | (1 << n),
      turn: r.turn + 1,
      hooks: r.hooks ^ (fee << player),
      base,
      piles,
    };
  }
  function bonus(f, r, p) {
    const pile = r.piles[p];
    if (f.rule === 0) return pile.reduce((s, n) => s + 4 * Math.floor(n / 2), 0);
    if (f.rule === 1) return Math.min(...pile) * 10;
    return pile.reduce((s, n, j) => s + Number(n > r.piles[1 - p][j]) * 5, 0);
  }
  const total = (f, r, p) => r.base[p] + bonus(f, r, p);
  const margin = (f, r) => total(f, r, 0) - total(f, r, 1);
  function replay(f, log) {
    let r = initial();
    for (const n of log) {
      const next = take(f, r, n);
      if (!next) break;
      r = next;
    }
    return r;
  }
  // Alpha-beta search. The final few picks are played out to the last stone.
  function choose(f, r, depth = f.depth) {
    const horizon = 21 - r.turn <= 6 && depth >= 3 ? 6 : depth;
    function search(a, remaining, lo, hi) {
      if (!remaining || a.turn === 21) {
        const hook = a.turn === 21 ? 0 : Number(!!(a.hooks & 1)) - Number(!!(a.hooks & 2));
        return margin(f, a) + hook * 1.5;
      }
      const max = a.turn % 2 === 0;
      let val = max ? -Infinity : Infinity;
      for (const n of options(a)) {
        const score = search(take(f, a, n), remaining - 1, lo, hi);
        if (max) {
          val = Math.max(val, score);
          lo = Math.max(lo, val);
        } else {
          val = Math.min(val, score);
          hi = Math.min(hi, val);
        }
        if (lo >= hi) break;
      }
      return val;
    }
    const sign = r.turn % 2 ? -1 : 1;
    let pick = null,
      best = -Infinity;
    for (const n of options(r)) {
      const score = sign * search(take(f, r, n), horizon - 1, -Infinity, Infinity);
      if (score > best) {
        pick = n;
        best = score;
      }
    }
    return pick;
  }
  const slots = rows.flatMap((row, j) => row.map((n, i) => [60 + 90 * i + 45 * j, 60 + j * 86]));
  const rules = ['Pair +4', 'Set +10', 'Lead +5'];
  const details = [
    'Each pair of one color scores 4.',
    'Every set of all four colors scores 10.',
    'Lead a color for 5 points. Ties pay zero.',
  ];
  function quarry(u) {
    const { s, canvas, button, metrics, hotkeys, guide, score, say } = u;
    const { c, ctx, rect, dot, line, text, point } = canvas(
      'Cut gems out of a triangular rock face',
      840,
      534,
    );
    const ink = '#17152c',
      pearl = '#fff4d7',
      gold = '#ffda70',
      mint = '#8bf5ce',
      violet = '#403856';
    const slot = () => s.page + 10 * s.mode,
      log = () => s.logs[slot()];
    const ranked = () => s.mode === 0;
    let f,
      r,
      selected = -1,
      review = -1,
      note = '';
    const label = (p) => (p ? (s.mode === 1 ? 'Coral' : f.rival) : s.mode === 1 ? 'Sky' : 'You');
    function gem(x, y, kind, value, fee, outline, number) {
      const tint = colors[kind] || gold;
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(Math.PI / 4);
      rect(-29, -29, 58, 58, outline ? gold : fee === 1 ? '#f68966' : fee === 0 ? pearl : violet);
      rect(-25, -25, 50, 50, ink);
      rect(-22, -22, 44, 44, tint);
      rect(-22, -22, 44, 7, '#ffffff7a');
      rect(-22, 13, 44, 9, '#261d4c54');
      ctx.restore();
      text(value, x, y + 2, 29, ink);
      text('RIJO★'[kind], x - 25, y - 26, 19, pearl);
      if (number > 0) {
        dot(x + 29, y - 25, 12, fee === 1 ? '#f68966' : mint);
        text(number, x + 29, y - 24, 18, ink);
      }
      if (outline) {
        line(x - 29, y + 33, x + 29, y + 33, gold, 5);
        dot(x, y + 33, 7, gold);
      }
    }
    function draw() {
      rect(0, 0, 840, 534, ink);
      for (const [n, list] of parents.entries()) {
        for (const i of list)
          line(...slots[n], ...slots[i], n === selected ? '#ffa860' : violet, n === selected ? 6 : 3);
      }
      const moves = options(r),
        labels = [];
      const history = review >= 0 ? s.best[s.page] : log();
      slots.forEach(([x, y], n) => {
        const gemData = f.stones[n],
          fee = cost(r, n);
        if (r.taken & (1 << n)) {
          const idx = history.indexOf(n),
            tint = idx % 2 ? colors[0] : colors[1];
          dot(x, y, 18, idx === r.turn - 1 ? tint : violet);
          text(idx + 1, x, y + 1, 20, idx === r.turn - 1 ? ink : pearl);
        } else {
          const index = moves.indexOf(n) + 1;
          gem(x, y, gemData.kind, gemData.value, fee, n === selected, index);
          if (index)
            labels.push(
              index +
                ' ' +
                (names[gemData.kind] || 'Crown') +
                ' ' +
                gemData.value +
                (fee ? ' hook' : ''),
            );
        }
      });
      rect(563, 9, 266, 516, '#302641');
      text(f.name, 696, 43, 30, pearl);
      text(rules[f.rule], 696, 89, 30, gold);
      for (let p = 0; p < 2; p++) {
        const y = 116 + 167 * p;
        rect(574, y, 244, 155, p === r.turn % 2 && r.turn < 21 ? (p ? colors[0] : colors[1]) : violet);
        rect(578, y + 4, 236, 147, ink);
        text(label(p), 593, y + 31, 26, p ? colors[0] : colors[1], 'left');
        text(total(f, r, p), 793, y + 31, 32, pearl, 'right');
        for (let j = 0; j < 4; j++) {
          const x = 617 + 53 * j;
          text('RIJO'[j], x, y + 69, 23, colors[j]);
          text(r.piles[p][j], x, y + 94, 25, pearl);
        }
        text((r.hooks & (1 << p) ? 'Hook' : 'Used') + '  +' + bonus(f, r, p), 696, y + 130, 24, gold);
      }
      const active = f.stones[selected];
      text(
        active ? (names[active.kind] || 'Crown') + ' ' + active.value : 'Finished',
        696,
        485,
        30,
        active ? colors[active.kind] || gold : pearl,
      );
      text(
        r.turn === 21 ? 'FINAL' : review >= 0 ? 'REPLAY' : label(r.turn % 2) + ' to pick',
        121,
        491,
        24,
        mint,
      );
      c.setAttribute('aria-label', labels.join('. ') || 'Round finished');
    }
    function show(actions = 0) {
      const past = review >= 0;
      r = replay(f, past ? s.best[s.page].slice(0, review) : log());
      const done = r.turn === 21,
        lead = margin(f, r);
      if (
        ranked() &&
        !past &&
        done &&
        lead > 0 &&
        (!s.best[s.page].length || lead > margin(f, replay(f, s.best[s.page])))
      )
        s.best[s.page] = log().slice();
      const available = options(r);
      if (!available.includes(selected)) selected = available[0] ?? -1;
      const fee = cost(r, selected);
      const projected = selected < 0 ? null : take(f, r, selected);
      const wins = s.best.filter((a) => a.length === 21).length;
      const locked = done || past;
      prev.disabled = next.disabled = pick.disabled = locked;
      pick.textContent = fee === 1 ? 'Use hook' : 'Take';
      undo.disabled = past || !log().length;
      reset.disabled = past || (!log().length && ranked());
      reset.textContent = ranked() ? 'Rematch' : 'New deal';
      watch.disabled = !ranked() || !s.best[s.page].length;
      watch.textContent = past ? 'Return' : 'Best game';
      back.hidden = step.hidden = !past;
      back.disabled = review <= 0;
      step.disabled = review >= 21 || review < 0;
      mode.textContent = ['Tour', 'Two players', 'Practice'][s.mode];
      metrics(
        ['Pit', s.page + 1 + '/10'],
        ['Pick', r.turn + '/21'],
        [label(0), total(f, r, 0)],
        [label(1), total(f, r, 1)],
      );
      let msg = details[f.rule];
      if (done)
        msg =
          (lead === 0
            ? 'Draw'
            : label(lead > 0 ? 0 : 1) +
              (lead > 0 && s.mode !== 1 ? ' win' : ' wins') +
              ' by ' +
              Math.abs(lead)) +
          '. ' +
          (ranked() ? 'N changes pit.' : 'New deal shuffles the face.');
      else if (projected) {
        const p = r.turn % 2;
        msg =
          (fee ? 'Uses your hook. ' : '') +
          'Pick ' +
          (available.indexOf(selected) + 1) +
          ' · +' +
          (total(f, projected, p) - total(f, r, p)) +
          '. ' +
          msg;
      }
      if (past) msg = 'Winning replay · use left and right to step through the picks.';
      else if (note && !done) msg = note + ' ' + msg;
      say(msg);
      draw();
      score(wins, actions);
    }
    function select(n) {
      if (review >= 0 || r.turn === 21) return;
      const fee = cost(r, n);
      if (fee < 0) {
        note = 'Covered. Clear both stones above or use your hook under one.';
        show();
        return;
      }
      selected = n;
      note = '';
      show();
    }
    function shift(delta) {
      const a = options(r);
      select(a[(a.indexOf(selected) + a.length + delta) % a.length]);
    }
    function confirmPick() {
      const next = take(f, r, selected);
      if (!next || review >= 0) return;
      log().push(selected);
      selected = -1;
      note = '';
      if (s.mode !== 1 && next.turn < 21) {
        const choice = choose(f, next),
          stone = f.stones[choice];
        log().push(choice);
        note =
          f.rival +
          ' took ' +
          (names[stone.kind] || 'Crown') +
          ' ' +
          stone.value +
          (cost(next, choice) ? ' by hook.' : '.');
      }
      show(1);
    }
    const prev = button('←', () => shift(-1)),
      next = button('→', () => shift(1)),
      pick = button('Take', confirmPick);
    const undo = button('Undo', () => {
      log().pop();
      if (s.mode !== 1 && log().length % 2) log().pop();
      note = '';
      selected = -1;
      show();
    });
    const reset = button('Rematch', () => {
      if (!ranked()) s.deals[slot() - 10] = (s.deals[slot() - 10] + 1) % 10000;
      log().length = 0;
      open(0);
    });
    const mode = button('Tour', () => {
      s.mode = (s.mode + 1) % 3;
      open(0);
    });
    const watch = button('Best game', () => {
      review = review < 0 ? 0 : -1;
      selected = -1;
      note = '';
      show();
    });
    const back = button('Back', () => {
        review--;
        show();
      }),
      step = button('Step', () => {
        review++;
        show();
      });
    function open(d) {
      s.page = (s.page + d + 10) % 10;
      review = selected = -1;
      f = deal(pits[s.page], ranked() ? 0 : s.deals[slot() - 10]);
      log().length = replay(f, log()).turn;
      if (s.mode !== 1 && log().length !== 21 && log().length % 2) log().pop();
      if (ranked()) {
        const record = replay(f, s.best[s.page]);
        if (record.turn !== 21 || margin(f, record) <= 0) s.best[s.page] = [];
      }
      note = ['Tour · Beat ' + f.rival + '.', 'Local · Take turns.', 'Practice · Unranked.'][s.mode];
      show();
    }
    button('Previous', () => open(-1));
    button('Next pit', () => open(1));
    const keys = {
      ArrowLeft: () => (review < 0 ? prev.click() : back.click()),
      ArrowRight: () => (review < 0 ? next.click() : step.click()),
      g: () => pick.click(),
      m: () => mode.click(),
      n: () => open(1),
      j: () => open(-1),
      v: () => watch.click(),
      u: () => undo.click(),
      r: () => reset.click(),
    };
    for (let i = 1; i <= 9; i++)
      keys[i] = () => {
        const n = options(r)[i - 1];
        if (n !== undefined) select(n);
      };
    hotkeys(keys);
    c.onpointerdown = (e) => {
      const [x, y] = point(e),
        n = slots.findIndex(([a, b]) => Math.abs(x - a) + Math.abs(y - b) <= 44);
      if (n < 0 || r.taken & (1 << n)) return;
      if (n === selected && review < 0) pick.click();
      else select(n);
    };
    guide(
      'Take turns mining. Both stones above a gem must be gone, or spend your single hook when one remains. Green numbers are free, orange costs a hook. Select by number, tap or arrows. Tap the highlighted gem again to take it. G takes the gem. Each gem scores its face value. Ruby, Ice, Jade and Opal earn bonuses for pairs, sets of all four or leading a color. The crown pays six. U undoes, R restarts, V replays a win. M cycles tour, local play and practice. N/J change pits. Only tour wins count.',
    );
    open(0);
  }
  if (typeof module !== 'undefined')
    module.exports = {
      quarry,
      pits,
      parents,
      deal,
      initial,
      cost,
      options,
      take,
      bonus,
      total,
      margin,
      replay,
      choose,
    };
  else root.Cabinets.games.quarry = quarry;
})(globalThis);
