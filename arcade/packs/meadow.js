(function (root) {
  'use strict';
  const scenarios = [
    ['South Hill', [8, 6, 3], 5, '10020101'],
    ['Tall Oaks', [7, 5, 4], 4, '11033021'],
    ['Dry River', [7, 6, 2], 5, '102223001'],
    ['Little Paw', [4, 5, 4], 5, '013413212'],
    ['Juniper', [9, 8, 2], 6, '2123113320'],
    ['Lone Pine', [5, 3, 4], 6, '4301121223'],
    ['Lowland', [10, 8, 2], 6, '13211332224'],
    ['Owl Wood', [5, 7, 3], 6, '22101422013'],
    ['High Peak', [7, 4, 4], 7, '334001244201'],
    ['North Star', [4, 5, 5], 7, '410221433220'],
  ];
  const weather = ['Rain', 'Sun', 'Dry', 'Frost', 'Storm'];
  const choices = ['Observe', 'Reseed', 'Burrows', 'Forage', 'Corridor'];
  const costs = [0, 1, 1, 1, 1];
  function season(k) {
    const [name, start, funds, w] = scenarios[k];
    return { name, start, funds, days: [...w].map(Number) };
  }
  function initial(l) {
    return { pop: l.start.slice(), funds: l.funds, week: 0, points: 0, done: false, alive: true };
  }
  function band([grass, hares, foxes]) {
    return (
      Number(grass >= 4 && grass <= 10) +
      Number(hares >= 4 && hares <= 8) +
      Number(foxes >= 2 && foxes <= 4)
    );
  }
  function next(l, t, m) {
    if (t.done || t.funds < costs[m]) return;
    let [g, h, f] = t.pop;
    const sky = l.days[t.week],
      week = t.week + 1;
    // Grass growth comes before grazing. Burrows protect young hares and
    // leave fewer prey for the foxes unless extra forage is provided.
    const growth = [5, 3, 1, 1, 2][sky] + (m === 1 ? 5 : 0);
    const need = Math.ceil(h / 2),
      food = Math.min(14, g + growth);
    const hungry = Math.max(0, need - food);
    g = Math.max(0, food - need);
    const litter = hungry ? 0 : sky === 3 || sky === 4 ? 1 : food >= 8 ? 3 : 2;
    const eaten = Math.min(
      h,
      Math.max(0, Math.ceil(f / 2) + (sky === 4 ? 1 : 0) - (m === 2 ? 2 : 0) - (m === 3 ? 1 : 0)),
    );
    h = Math.max(0, Math.min(13, h + litter - eaten - hungry * 2 - (m === 4 ? 3 : 0)));
    const meals = eaten + (m === 3 ? 3 : 0);
    f = Math.max(
      0,
      Math.min(
        7,
        f +
          (meals < Math.ceil(f / 2) ? -1 : meals >= 2 && h >= 6 ? 1 : 0) -
          (sky === 3 && m !== 3 ? 1 : 0),
      ),
    );
    const pop = [g, h, f],
      alive = pop.every(Boolean);
    const points = t.points + (alive ? band(pop) : 0);
    return {
      pop,
      funds: t.funds - costs[m],
      week,
      points,
      alive,
      done: !alive || week === l.days.length,
    };
  }
  function replay(l, log, clean) {
    let t = initial(l);
    for (const m of log) {
      const v = next(l, t, m);
      if (v) {
        t = v;
        clean?.push(m);
      }
    }
    return t;
  }
  function solve(l, t = initial(l), memo = new Map()) {
    if (t.done) return { points: t.alive ? 0 : -100, path: [] };
    const id = [t.week, ...t.pop, t.funds].join();
    if (memo.has(id)) return memo.get(id);
    let result = { points: -100, path: [] };
    for (let m = 0; m < 5; m++) {
      const v = next(l, t, m);
      if (!v || !v.alive) continue;
      const p = solve(l, v, memo);
      if (p.points < 0) continue;
      const points = p.points + v.points - t.points;
      if (points > result.points) result = { points, path: [m, ...p.path] };
    }
    memo.set(id, result);
    return result;
  }
  const goals = [18, 19, 21, 22, 24, 24, 26, 28, 32, 33];
  const medal = [22, 23, 25, 27, 29, 28, 30, 31, 36, 35];
  const info = [
    'Watch the food chain without spending supplies.',
    'Grow five more grass units before grazing.',
    'Prevent up to two hunts. Hungry foxes lose one group.',
    'Feed foxes to prevent one hunt and protect them from frost.',
    'Open a route for up to three hare groups to leave after feeding.',
  ];
  const bands = [
    [4, 10],
    [4, 8],
    [2, 4],
  ];
  const species = ['Grass', 'Hares', 'Foxes'];
  function meadow(u) {
    const { s, button, canvas, hotkeys, guide, metrics, score, say } = u;
    const { bg, c, point, rect, text, dot, line, ctx } = canvas(
      'Wildlife reserve. Compare the three forecast populations to their green ranges. Tap a weather day for details.',
      780,
      540,
    );
    const ink = '#14273a',
      dark = '#1d3346',
      gold = '#ffdc86',
      mint = '#9af5b5',
      white = '#fff5dc',
      red = '#ff9e90',
      blue = '#9bddfc';
    const log = () => s.logs[s.page],
      weatherColors = ['#86dbff', '#ffdf89', '#ffa478', '#daceff', '#bdcede'];
    let l,
      t,
      action = 0,
      memo,
      ledger = false,
      peek = 0;
    function trail() {
      let a = initial(l);
      const out = [a];
      for (const m of log()) {
        a = next(l, a, m);
        out.push(a);
      }
      return out;
    }
    function view(msg = '', n = 0) {
      const k = s.page,
        v = next(l, t, action),
        win = t.done && t.alive && t.points >= goals[k];
      if (t.done && t.alive) s.best[k] = Math.max(s.best[k], t.points);
      metrics(
        ['Reserve', k + 1 + '/10'],
        ['Supplies', t.funds],
        ['Score / win', t.points + '/' + goals[k]],
        ['Best / gold', s.best[k] + '/' + medal[k]],
      );
      buttons.forEach((btn, j) => {
        btn.disabled = t.done || t.funds < costs[j];
        btn.setAttribute('aria-pressed', j === action);
      });
      commit.disabled = !v;
      undo.disabled = !t.week;
      coach.disabled = t.done;
      journal.textContent = ledger ? 'Forecast' : 'History';
      say(
        msg ||
          (t.done
            ? !t.alive
              ? species[t.pop.indexOf(0)] + ' reached zero. Undo and adjust your plan.'
              : win
                ? t.points === medal[k]
                  ? 'Gold! You found the best possible season.'
                  : 'Season saved. Try to improve the balance or visit the next reserve.'
                : 'The reserve survived. Keep more populations in range to reach the target.'
            : info[action] +
              ' ' +
              (v?.alive
                ? 'Next week earns ' + (v.points - t.points) + '/3.'
                : 'Warning — a population will reach zero.')),
      );
      draw(v);
      score(s.best.filter((n, i) => n >= goals[i]).length, n);
    }
    function graph() {
      const records = trail();
      for (let j = 0; j < 3; j++) {
        const y = 121 + j * 107,
          x0 = 172,
          step = 535 / l.days.length;
        text(species[j], 21, y + 39, 25, white, 'left');
        const row = (n) => y + 83 - 5.6 * n;
        const [lo, hi] = bands[j];
        rect(x0, y, 538, 86, ink);
        rect(x0, row(hi) - 2, 538, 5.6 * (hi - lo) + 4, '#336955');
        for (const [i, v] of records.entries()) {
          const x = x0 + i * step,
            b = v.pop[j];
          if (i) line(x - step, row(records[i - 1].pop[j]), x, row(b), blue, 3);
          dot(x, row(b), 6, b >= lo && b <= hi ? mint : gold);
          if (i === records.length - 1) text(b, 743, y + 43, 27, gold);
        }
      }
      text('Green bands show the scoring range.', 390, 481, 25, mint);
    }
    function draw(v) {
      const k = s.page;
      bg(dark);
      const w = 752 / l.days.length;
      text(l.name, 16, 27, 26, white, 'left');
      text(
        'Week ' + Math.min(t.week + 1, l.days.length) + ' / ' + l.days.length,
        764,
        26,
        25,
        white,
        'right',
      );
      l.days.forEach((sky, i) => {
        const x = 14 + i * w;
        rect(x, 52, w - 3, 46, i === peek ? weatherColors[sky] : ink);
        text(
          weather[sky].slice(0, 3),
          x + (w - 3) / 2,
          76,
          22,
          i === peek ? ink : i < t.week ? '#8095a7' : weatherColors[sky],
        );
        if (i === t.week) rect(x, 99, w - 3, 5, mint);
      });
      if (ledger) return graph();
      const sky = l.days[Math.min(t.week, l.days.length - 1)];
      rect(13, 115, 754, 133, ['#7197ac', '#73b1c4', '#eaac74', '#9dbacf', '#576b85'][sky]);
      dot(645, 154, 28, sky === 4 ? '#cbd1de' : gold);
      for (let i = 0; i < 8; i++) {
        dot(70 + 90 * i, 235, 48 + Math.sin(i * 1.4) * 30, '#517366');
        rect(44 + i * 95, 163 + 18 * (i % 2), 9, 70, '#644337');
        for (let j = 0; j < 3; j++) dot(48 + i * 95, 153 + 18 * (i % 2) + j * 18, 12 + j * 5, '#294f4c');
      }
      if (sky === 0 || sky === 4 || sky === 3)
        for (let i = 0; i < 78; i++) {
          const x = 23 + ((i * 289) % 730),
            y = 120 + ((i * 67) % 88);
          if (sky === 3) dot(x, y, 2.5, white);
          else line(x, y, x - 4, y + 9, blue, 2);
        }
      rect(13, 215, 754, 72, sky === 3 ? '#94ad9b' : '#568363');
      for (let i = 0; i < t.pop[0]; i++) {
        const x = 33 + 32 * (i % 7),
          y = 246 + 32 * Math.floor(i / 7);
        for (let j = -1; j < 2; j++) line(x, y, x + j * 9, y - 22 + 7 * Math.abs(j), mint, 5);
      }
      for (let i = 0; i < t.pop[1]; i++) {
        const x = 269 + (i % 7) * 36,
          y = 239 + 35 * Math.floor(i / 7);
        dot(x - 5, y, 11, white);
        dot(x + 6, y - 5, 8, white);
        dot(x + 9, y - 6, 2, ink);
        for (let j = 0; j < 2; j++) line(x + j * 6, y - 10, x - 4 + 7 * j, y - 20, white, 4);
        dot(x - 15, y - 3, 4, white);
      }
      for (let i = 0; i < t.pop[2]; i++) {
        const x = 547 + (i % 4) * 57,
          y = 242 + 34 * Math.floor(i / 4);
        const fur = '#fa844d';
        line(x - 7, y, x - 22, y - 10, fur, 10);
        dot(x - 24, y - 11, 5, white);
        rect(x - 13, y - 8, 26, 15, fur);
        dot(x + 12, y - 6, 11, fur);
        dot(x + 15, y - 7, 2, ink);
        dot(x + 19, y - 1, 4, white);
        rect(x + 6, y - 21, 6, 9, fur);
        rect(x + 15, y - 21, 6, 9, fur);
      }
      for (let j = 0; j < 3; j++) {
        const x = 13 + j * 253,
          a = t.pop[j],
          b = v ? v.pop[j] : a,
          [lo, hi] = bands[j],
          okay = b >= lo && b <= hi;
        rect(x, 293, 247, 135, ink);
        text(species[j], x + 123, 316, 24, white);
        text(v ? a + ' → ' + b : a, x + 123, 355, 32, b === 0 ? red : okay ? mint : gold);
        text('Goal ' + lo + '–' + hi, x + 123, 399, 23, mint);
      }
      rect(13, 439, 754, 85, ink);
      if (t.done) {
        text(
          !t.alive ? 'Habitat lost' : t.points >= goals[k] ? 'Reserve protected' : 'Below target',
          390,
          466,
          28,
          t.alive ? gold : red,
        );
        text('Season score ' + t.points + ' / ' + medal[k], 390, 502, 23, white);
      } else {
        text(
          weather[sky] + '   •   ' + choices[action] + '   •   ' + costs[action] + ' supply',
          390,
          464,
          24,
          white,
        );
        text(
          v?.alive ? 'Projected score ' + v.points + ' / ' + goals[k] : 'Population at risk',
          390,
          501,
          24,
          v?.alive ? mint : red,
        );
      }
    }
    function open() {
      l = season(s.page);
      memo = new Map();
      const clean = [];
      t = replay(l, log(), clean);
      s.logs[s.page] = clean;
      action = 0;
      ledger = false;
      peek = Math.min(t.week, l.days.length - 1);
      view();
    }
    function select(m) {
      if (t.done || costs[m] > t.funds) return;
      ledger = false;
      action = m;
      peek = t.week;
      view();
    }
    function advance() {
      const v = next(l, t, action);
      if (!v) return;
      log().push(action);
      t = v;
      action = 0;
      ledger = false;
      peek = Math.min(t.week, l.days.length - 1);
      view('', 1);
    }
    function advice() {
      if (t.done) return;
      const p = solve(l, t, memo);
      ledger = false;
      if (!p.path.length) return view('No surviving path remains. Undo a week and try again.');
      action = p.path[0];
      peek = t.week;
      view(
        'Try ' +
          choices[action] +
          '. Best possible finish now is ' +
          (t.points + p.points) +
          ' points. ' +
          info[action],
      );
    }
    function back() {
      if (log().length) {
        log().pop();
        open();
      }
    }
    function history() {
      ledger = !ledger;
      view(ledger ? 'Each dot is a week. The right column shows current populations.' : '');
    }
    const page = (d) => () => {
      s.page = (s.page + d + 10) % 10;
      open();
    };
    const buttons = choices.map((name, i) => button(name, () => select(i))),
      commit = button('End week', advance),
      undo = button('Undo', back),
      coach = button('Advice', advice),
      journal = button('', history);
    button('Restart season', () => {
      s.logs[s.page] = [];
      open();
    });
    button('Previous', page(-1));
    button('Next reserve', page(1));
    hotkeys({
      1: () => select(0),
      2: () => select(1),
      3: () => select(2),
      4: () => select(3),
      5: () => select(4),
      x: advance,
      h: advice,
      z: back,
      g: history,
      n: page(1),
      p: page(-1),
    });
    c.onpointerdown = (e) => {
      const [x, y] = point(e);
      if (x < 14 || x >= 766 || y < 52 || y >= 104) return;
      peek = Math.floor(((x - 14) * l.days.length) / 752);
      const sky = l.days[peek];
      view(
        'Week ' +
          (peek + 1) +
          ' · ' +
          weather[sky] +
          '. ' +
          [
            'Grass grows by five.',
            'Grass grows by three.',
            'Grass grows by one.',
            'Grass grows by one. Fewer births and one fox group lost without forage.',
            'Grass grows by two. Fewer births and one extra hunt.',
          ][sky],
      );
    };
    guide(
      'Keep grass, hares and foxes above zero all season. Each population in its green range earns one point per week. Hares graze before giving birth. Foxes hunt hares, grow when prey is abundant and decline when hungry. Tap the weather strip for details. Preview choices 1–5, then X to commit. Observing is free. Other actions cost one supply. G shows history, H advises, Z undoes and N/P change reserves.',
    );
    open();
  }
  if (typeof module !== 'undefined')
    module.exports = { meadow, scenarios, season, initial, band, next, replay, solve, goals, medal };
  else root.Cabinets.games.meadow = meadow;
})(globalThis);
