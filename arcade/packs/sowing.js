(function (root) {
  'use strict';
  // Six cups per gardener. South sows to the right, north to the left.
  const rivals = [
    ['Sprig', '222222', 1],
    ['Vine', '123321', 1],
    ['Fern', '303303', 2],
    ['Bloom', '312213', 2],
    ['Thistle', '243342', 3],
    ['Willow', '531135', 3],
    ['Hazel', '424424', 4],
    ['Orchid', '444444', 5],
  ];
  const sum = (row) => row.reduce((v, n) => v + n, 0);
  function start(k) {
    const [name, layout, depth] = rivals[k],
      seeds = [...layout].map(Number);
    return {
      name,
      k,
      depth,
      cups: seeds.concat(seeds),
      target: sum(seeds) + 1,
      stores: [0, 0],
      turn: 0,
      dry: 0,
      done: false,
    };
  }
  const owner = (i) => Math.floor(i / 6);
  function legal(a) {
    if (a.done) return [];
    const side = a.turn % 2,
      other = 1 - side;
    const empty = sum(a.cups.slice(other * 6, other * 6 + 6)) === 0;
    const options = [];
    for (let j = 0; j < 6; j++) {
      const size = a.cups[side * 6 + j];
      if (size && (!empty || j + size >= 6)) options.push(j);
    }
    return options;
  }
  function sow(a, m) {
    const t = a.turn % 2,
      start = t * 6 + m,
      cups = [...a.cups],
      stores = [...a.stores],
      path = [];
    let remaining = cups[start],
      i = start;
    cups[i] = 0;
    while (remaining > 0) {
      i = (i + 1) % 12;
      if (i === start) continue;
      path.push(i);
      cups[i]++;
      remaining--;
    }
    const chain = [];
    while (i >= 0 && owner(i) !== t && (cups[i] === 2 || cups[i] === 3)) chain.push(i--);
    const other = t ? 0 : 6,
      amount = sum(chain.map((i) => cups[i]));
    const spared = amount > 0 && amount === sum(cups.slice(other, other + 6));
    if (spared) chain.length = 0;
    for (const j of chain) {
      stores[t] += cups[j];
      cups[j] = 0;
    }
    const b = {
      ...a,
      cups,
      stores,
      dry: chain.length ? 0 : a.dry + 1,
      turn: a.turn + 1,
      path,
      chain,
      spared,
    };
    if (stores[t] >= a.target) b.done = true;
    else if (b.turn >= 100 || b.dry >= 16 || !legal(b).length) {
      b.done = true;
      b.sweep = true;
      for (let i = 0; i < 12; i++) {
        stores[owner(i)] += cups[i];
        cups[i] = 0;
      }
    }
    return b;
  }
  function replay(k, log) {
    let a = start(k);
    for (const ch of log) {
      if (!legal(a).includes(+ch)) break;
      a = sow(a, +ch);
    }
    return a;
  }
  function value(a) {
    const lead = a.stores[1] - a.stores[0];
    if (a.done) return 1000 * Math.sign(lead) + lead;
    let score = lead * 16;
    for (let i = 0; i < 12; i++) {
      const n = a.cups[i];
      score += (i < 6 ? -1 : 1) * (n === 0 ? -2 : n < 3 ? -1 : n > 5 ? 3 : 2);
    }
    return score;
  }
  function search(a, d, lo, hi) {
    if (!d || a.done) return value(a);
    const max = a.turn % 2;
    let v = max ? -Infinity : Infinity;
    for (const j of legal(a)) {
      const val = search(sow(a, j), d - 1, lo, hi);
      if (max) {
        v = Math.max(v, val);
        lo = Math.max(lo, v);
      } else {
        v = Math.min(v, val);
        hi = Math.min(hi, v);
      }
      if (hi <= lo) break;
    }
    return v;
  }
  function pick(a, d = a.depth) {
    let best = -Infinity,
      choice;
    for (const j of legal(a)) {
      const b = sow(a, j),
        v = (a.turn % 2 ? 1 : -1) * search(b, d - 1, -Infinity, Infinity);
      if (v > best) {
        best = v;
        choice = j;
      }
    }
    return choice;
  }

  function sowing({ s, canvas, score, button, metrics, say, guide, hotkeys, loop }) {
    const { c, point, rect, line, dot, text, bg } = canvas(
      'Twelve carved seed cups. Select one of the six lower cups to preview a move.',
      720,
      458,
    );
    const mint = '#9df4c2',
      gold = '#ffdc78',
      rose = '#ff9892',
      white = '#fff6da',
      ink = '#1e192b',
      wood = '#804033';
    let a,
      k,
      id,
      log,
      choice,
      delay = 0,
      ani,
      elapsed = 0,
      note = '';
    const xy = (i) => [92 + 107 * (i < 6 ? i : 11 - i), i < 6 ? 296 : 158];
    const north = () => (s.local ? 'North' : a.name);
    const side = (t) => (t ? north() : 'South');
    const waiting = () => !s.local && a.turn % 2 === 1 && !a.done;
    function paint() {
      bg('#231c36');
      const pos = ani ? ani.before : a,
        possible = legal(pos),
        moves = !ani && !waiting() && !a.done && choice >= 0 ? sow(a, choice) : null;
      const selected = moves ? choice + 6 * (pos.turn % 2) : -1;
      const path = ani ? ani.after.path.slice(0, elapsed) : moves?.path || [];
      const forecast = ani ? ani.after : moves;
      const cups = [...pos.cups];
      if (ani) {
        cups[ani.from] = 0;
        for (const i of path) cups[i]++;
      }
      const t = pos.turn % 2;
      for (let j = 0; j < 2; j++) {
        const y = j ? 39 : 417,
          col = j ? rose : mint;
        text(side(j) + '   ' + pos.stores[j], 40, y, 26, col, 'left');
        rect(277, y - 8, 349, 16, '#443249');
        rect(277, y - 8, Math.min(349, (349 * pos.stores[j]) / a.target), 16, col);
        text(a.target, 666, y, 23, gold);
      }
      rect(18, 81, 684, 296, '#502936');
      rect(21, 76, 678, 295, '#ba7450');
      rect(27, 83, 666, 279, wood);
      for (let j = 0; j < 12; j++) line(39, 97 + j * 23, 681, 92 + j * 23, '#975239', 3);
      for (let j = 0; j < 6; j++) text(t ? '←' : '→', 92 + j * 107, 228, 26, t ? rose : mint);
      text('↑', 673, 229, 25, gold);
      text('↓', 49, 228, 25, gold);
      for (let i = 0; i < 12; i++) {
        const [x, y] = xy(i),
          n = cups[i],
          col = i < 6 ? mint : rose;
        const active = !ani && !waiting() && owner(i) === t && possible.includes(i % 6);
        const hit = path.includes(i),
          taken = moves?.chain.includes(i);
        dot(x, y + 4, 50, '#3c2333');
        dot(x, y, 49, selected === i || taken ? gold : hit ? white : active ? col : '#c98456');
        dot(x, y, 44, '#3d2331');
        dot(x, y + 3, 38, '#573141');
        const shown = Math.min(n, 18);
        for (let j = 0; j < shown; j++) {
          const angle = (Math.PI * 2 * j) / shown - 0.8;
          dot(x + 32 * Math.cos(angle), y + 31 * Math.sin(angle), 5, gold);
        }
        dot(x, y, 21, ink);
        text(n, x, y, 25, white);
        if (hit) {
          const gain = path.filter((v) => v === i).length;
          dot(x + 33, y - 35, 17, taken ? gold : col);
          text(taken ? '×' : '+' + gain, x + 33, y - 35, 18, ink);
        }
        if (active) text((i % 6) + 1, x, y + (t ? -62 : 62), 20, col);
      }
      if (ani && path.length) {
        const [x, y] = xy(path.at(-1));
        dot(x, y - 29, 10, white);
      }
      if (a.done && !ani) {
        rect(140, 191, 440, 72, ink);
        text(
          a.stores[0] === a.stores[1] ? 'Draw' : side(+(a.stores[1] > a.stores[0])) + ' wins!',
          360,
          227,
          32,
          gold,
        );
      } else if (moves) {
        rect(255, 207, 210, 41, ink);
        text(
          forecast.spared
            ? 'Protected'
            : forecast.sweep
              ? 'Final sweep'
              : 'Take ' + (forecast.stores[t] - a.stores[t]),
          360,
          228,
          24,
          gold,
        );
      }
    }
    function update(action = 0) {
      const lead = a.stores[0] - a.stores[1];
      if (a.done && lead > 0 && !s.local) s.best[k] = Math.max(s.best[k], lead);
      const wins = s.best.filter(Boolean).length;
      metrics(
        [k + 1 + '/8', s.local ? 'Local' : a.name],
        ['Turn', a.done ? 'Final' : side(a.turn % 2)],
        ['Dry', a.dry + '/16'],
        ['Won', wins + '/8'],
      );
      sowBtn.disabled = !!ani || a.done || waiting() || choice < 0;
      undo.disabled = s.local || !log.length;
      assist.disabled = a.done || s.local || !!ani || waiting();
      mode.textContent = s.local ? 'Play CPU' : 'Two players';
      say(
        ani
          ? side(ani.before.turn % 2) + ' is sowing…'
          : a.done
            ? (a.sweep ? 'Remaining seeds went to each owner. ' : 'Majority reached. ') +
              (s.local ? 'Swap seats for a rematch.' : 'Best lead here +' + s.best[k] + '.')
            : waiting()
              ? north() + ' is choosing a cup.'
              : note ||
                (s.local && a.turn % 2
                  ? 'North plays the top row from right to left.'
                  : 'Select a cup. White rims receive seeds. Gold × marks cups you capture.'),
      );
      paint();
      score(wins, action);
    }
    function load() {
      k = s.page;
      id = k + (s.local ? 8 : 0);
      log = s.logs[id];
      a = replay(k, log);
      choice = -1;
      ani = null;
      note = '';
      delay = 0.52;
      update();
    }
    function select(j) {
      if (ani || waiting() || a.done) return;
      if (!legal(a).includes(j)) {
        note = a.cups[j + (a.turn % 2) * 6] ? 'Feed the empty row first.' : 'That cup is empty.';
        choice = -1;
        update();
        return;
      }
      choice = j;
      const v = sow(a, j);
      note = v.spared
        ? 'That capture would empty the other row. You leave their seeds.'
        : v.sweep
          ? 'This ends the game. Each player keeps their remaining seeds.'
          : v.chain.length
            ? 'Capture ' +
              v.chain.length +
              (v.chain.length === 1 ? ' cup.' : ' cups.') +
              ' Sow to confirm.'
            : 'Last seed lands in ' +
              side(owner(v.path.at(-1))) +
              ' cup ' +
              ((v.path.at(-1) % 6) + 1) +
              '.';
      update();
    }
    function send(m) {
      if (ani || !legal(a).includes(m)) return;
      const b = sow(a, m);
      ani = { before: a, after: b, from: m + (a.turn % 2) * 6 };
      elapsed = 0;
      log = s.logs[id] = log.slice(0, a.turn) + m;
      a = b;
      choice = -1;
      note = '';
      delay = 0.55;
      update(1);
    }
    function go() {
      if (!waiting()) send(choice);
    }
    function hint() {
      if (!a.done && !waiting() && !s.local && !ani) select(pick(a, 4));
    }
    function back() {
      if (s.local || !log.length) return;
      s.logs[id] = log.slice(0, log.length % 2 ? -1 : -2);
      load();
    }
    function page(d) {
      s.page = (k + 8 + d) % 8;
      load();
    }
    function change() {
      s.local = !s.local;
      load();
    }
    const sowBtn = button('Sow', go),
      assist = button('Suggest', hint),
      undo = button('Undo', back);
    button('Rematch', () => {
      s.logs[id] = '';
      load();
    });
    const mode = button('Two players', change);
    button('‹ Board', () => page(-1));
    button('Board ›', () => page(1));
    const keys = {
      x: go,
      ' ': go,
      h: hint,
      z: back,
      m: change,
      ArrowLeft: () => page(-1),
      ArrowRight: () => page(1),
    };
    for (let j = 0; j < 6; j++) keys[j + 1] = () => select(j);
    hotkeys(keys);
    c.onpointerdown = (e) => {
      const [x, y] = point(e);
      for (let i = 0; i < 12; i++) {
        const [cx, cy] = xy(i);
        if (Math.hypot(x - cx, y - cy) < 52 && owner(i) === a.turn % 2) {
          select(i % 6);
          return;
        }
      }
    };
    guide(
      'Choose a cup (1–6), then Sow (X). Sow one per cup around the board, skipping the start. End across the board at 2 or 3 to take that cup and consecutive 2s or 3s behind it. Feed an empty row and never capture an entire row. Reach the gold target. After 16 dry turns or 100 moves each keeps their row. M for local play.',
    );
    load();
    loop((dt) => {
      if (ani) {
        elapsed += dt * Math.max(10, ani.after.path.length * 1.6);
        if (elapsed >= ani.after.path.length + 1) {
          ani = null;
          update();
        } else paint();
      } else if (waiting() && (delay -= dt) <= 0) send(pick(a));
    });
  }
  if (typeof module !== 'undefined')
    module.exports = { sowing, legal, start, pick, sow, replay, rivals };
  else root.Cabinets.games.sowing = sowing;
})(globalThis);
