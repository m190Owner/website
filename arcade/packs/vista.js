(function (root) {
  'use strict';
  const names = [
    'First light',
    'Canal walk',
    'The wharf',
    'Silk street',
    'Blue bay',
    'Crescent',
    'Cliffside',
    'The steps',
    'East wind',
    'Winter sun',
    'Old quay',
    'Mirage',
    'Long night',
    'Sky park',
    'Star port',
    'Beacon hill',
  ];
  // Clockwise sides from north. Number each edge from left to right or top to bottom.
  function sight(n, j) {
    const side = Math.floor(j / n),
      a = j % n;
    return Array.from({ length: n }, (_, i) => {
      const b = side > 0 && side < 3 ? n - 1 - i : i;
      return side % 2 ? a * n + b : b * n + a;
    });
  }
  function visible(row) {
    let h = 0;
    return row.map((v) => (v > h ? ((h = v), true) : false));
  }
  function count(row) {
    return visible(row).filter(Boolean).length;
  }
  function solutions({ n, clues }, grid, limit = 2) {
    const found = [],
      rows = [];
    function perm(p) {
      if (p.length === n) {
        rows.push(p);
        return;
      }
      for (let i = 1; i <= n; i++) if (!p.includes(i)) perm([...p, i]);
    }
    perm([]);
    const fits = (j, row) => !clues[j] || count(row) === clues[j];
    const choices = Array.from({ length: n }, (_, r) =>
      rows.filter(
        (p) =>
          fits(3 * n + r, p) &&
          fits(n + r, p.slice().reverse()) &&
          p.every((v, i) => !grid[n * r + i] || grid[n * r + i] === v),
      ),
    );
    const cols = choices.map((_, i) =>
      rows.filter((p) => fits(i, p) && fits(2 * n + i, p.slice().reverse())),
    );
    function walk(a, prefix) {
      if (a.length === n * n) {
        found.push(a);
        return;
      }
      for (const row of choices[a.length / n]) {
        const next = prefix.map((c, i) => c.filter((p) => p[a.length / n] === row[i]));
        if (next.every((c) => c.length)) walk(a.concat(row), next);
        if (found.length >= limit) return;
      }
    }
    walk([], cols);
    return found;
  }
  function evaluate(l, a) {
    const { n, clues } = l,
      conflicts = new Set();
    const status = clues.map((v, j) => {
      const cells = sight(n, j),
        row = cells.map((i) => a[i]);
      cells.forEach((i, k) => {
        if (a[i] && row.indexOf(a[i]) !== row.lastIndexOf(a[i])) conflicts.add(i);
      });
      if (!v || row.includes(0)) return 0;
      return count(row) === v ? 1 : -1;
    });
    return { conflicts, status, won: a.every(Boolean) && !conflicts.size && !status.includes(-1) };
  }
  const levels = [
    ['132212212132', '300023031'],
    ['212231231212', '002020200'],
    ['3221123312233321', '2004100004214032'],
    ['2310043102002120', '0040432004000014'],
    ['1220420300220022', '0001000030100430'],
    ['2320020221320300', '0010000000001020'],
    ['1204422100201020', '0000300004000000'],
    ['1223320001020022', '0000000000000001'],
    ['0221032300204201', '0000000000000000'],
    ['32000302012402132043', '0003005010501200240330040'],
    ['03002310023012213023', '5201000000302000035010004'],
    ['20203230000343203231', '0035000000050000020550004'],
    ['00323020023421021320', '0000050030003200000001000'],
    ['01202021241024302300', '0000040000000050000400000'],
    ['04042210220102210302', '5000000000000000000000000'],
    ['03022001001243302421', '0000000000000000000000000'],
  ].map(([clues, given], i) => ({
    name: names[i],
    n: clues.length / 4,
    clues: Array.from(clues, Number),
    given: Array.from(given, Number),
  }));
  function replay(l, log) {
    const a = l.given.slice();
    for (const m of log) {
      const i = Math.floor(m / 6);
      if (i < a.length && !l.given[i] && m % 6 <= l.n) a[i] = m % 6;
    }
    return a;
  }
  function vista(u) {
    const { s, button, metrics, hotkeys, canvas, guide, say, score } = u;
    const { rect, dot, line, text, c, ctx, point } = canvas(
      'Skyline Survey. Tap a square to place towers or a perimeter clue to view that street.',
      740,
      516,
    );
    const ink = '#131730',
      white = '#ffeede',
      amber = '#ffc861',
      mint = '#75f5d3',
      rose = '#ff7685';
    let l, a, cell, edge, state, step, margin;
    const log = () => s.logs[s.page],
      xy = (i) => [margin + (i % l.n) * step, margin + Math.floor(i / l.n) * step];
    function draw() {
      const { n, clues } = l;
      rect(0, 0, 740, 516, ink);
      const row = sight(n, edge),
        heights = row.map((i) => a[i]),
        seen = visible(heights);
      for (let j = 0; j < 4 * n; j++) {
        const dir = Math.floor(j / n),
          i = j % n,
          p = margin + i * step;
        const x = dir % 2 ? (dir === 1 ? 484 : 32) : p,
          y = dir % 2 ? p : dir === 0 ? 32 : 484;
        const col = state.status[j] < 0 ? rose : state.status[j] ? mint : white;
        dot(x, y, 24, j === edge ? amber : '#333859');
        text(clues[j] || '·', x, y, 29, j === edge ? ink : col);
      }
      a.forEach((v, i) => {
        const [x, y] = xy(i),
          r = (step - 6) / 2,
          home = l.given[i];
        const color = state.conflicts.has(i) ? rose : home ? white : mint;
        rect(x - r, y - r, 2 * r, 2 * r, i === cell ? amber : row.includes(i) ? '#546495' : '#343b62');
        rect(
          x - r + 4,
          y - r + 4,
          2 * r - 8,
          2 * r - 8,
          i === cell ? '#583e3f' : row.includes(i) ? '#303959' : '#1c2344',
        );
        if (v) {
          rect(x - r + 7, y + r - 6 - v * 6, 2 * r - 14, v * 6, color + '2a');
          text(v, x, y, n === 5 ? 36 : 42, color);
          if (home) dot(x + r - 12, y - r + 12, 4, color);
        } else dot(x, y, 3, '#737c9a');
      });
      rect(518, 6, 216, 504, '#242745');
      text(l.name, 626, 36, 23, amber);
      text(
        ['NORTH', 'EAST', 'SOUTH', 'WEST'][Math.floor(edge / n)] + ' ' + ((edge % n) + 1),
        626,
        76,
        23,
        white,
      );
      const sky = ctx.createLinearGradient(0, 115, 0, 336);
      sky.addColorStop(0, '#40548c');
      sky.addColorStop(1, '#fc967d');
      rect(527, 108, 198, 226, sky);
      dot(681, 156, 24, '#ffdf9f');
      for (let j = 0; j < 16; j++)
        rect(527 + 12 * j, 334 - ((j * 31) % 80), 12, (j * 31) % 80, '#23214766');
      const w = 186 / n;
      let high = 0;
      heights.forEach((v, j) => {
        const x = 533 + w * j,
          y = 331 - v * 38;
        if (v) {
          rect(x, y, w - 4, 334 - y, ink);
          rect(x + 3, y + 3, w - 10, 331 - y, seen[j] ? '#26616b' : '#454064');
          for (let k = 0; k < v; k++)
            for (let p = 0; p < 2; p++)
              rect(x + 7 + (p * (w - 13)) / 2, 310 - 38 * k, 6, 11, seen[j] ? amber : '#7778a0');
          rect(x, y, w - 4, 4, seen[j] ? mint : '#8385aa');
        }
        if (high) line(x - 4, 331 - high * 38, x + w - 3, 331 - high * 38, white, 2);
        high = Math.max(high, v);
        text(v || '·', x + w / 2 - 2, 357, 24, seen[j] ? mint : white);
      });
      text('Look right →', 626, 398, 22, white);
      const col = state.status[edge] < 0 ? rose : state.status[edge] ? mint : amber;
      text(count(heights) + ' visible', 626, 441, 25, col);
      text(clues[edge] ? 'Need ' + clues[edge] : 'Open view', 626, 480, 23, white);
    }
    function refresh(msg, action = 0) {
      state = evaluate(l, a);
      if (state.won) s.cleared[s.page] = 1;
      metrics(
        ['City', s.page + 1 + '/16'],
        ['Size', l.n + '×' + l.n],
        ['Built', a.filter(Boolean).length + '/' + a.length],
        ['Views', state.status.filter((v) => v === 1).length + '/' + l.clues.filter(Boolean).length],
      );
      digits.forEach((b, j) => (b.hidden = j >= l.n));
      say(
        state.won
          ? 'Skyline complete! Every street matches. Try the next city.'
          : msg ||
              (state.conflicts.size
                ? 'Pink towers repeat in a street. Each height can appear only once per row and column.'
                : state.status.includes(-1)
                  ? 'A pink clue sees the wrong number of towers. Tap it to inspect the view.'
                  : 'Choose a square and a height. Tap a border number to inspect its view.'),
      );
      score(
        s.cleared.reduce((n, v) => n + v, 0),
        action,
      );
      draw();
    }
    function load() {
      l = levels[s.page];
      a = replay(l, log());
      cell = a.indexOf(0);
      if (cell < 0) cell = l.given.indexOf(0);
      edge = 3 * l.n + Math.floor(cell / l.n);
      step = 396 / l.n;
      margin = 258 - (step * (l.n - 1)) / 2;
      refresh();
    }
    function select(i) {
      cell = i;
      if (!sight(l.n, edge).includes(i)) edge = 3 * l.n + Math.floor(i / l.n);
      refresh(l.given[i] ? 'Cream towers are fixed. Mint ones are yours.' : '');
    }
    function write(v) {
      if (v > l.n || v === a[cell]) return;
      if (l.given[cell]) return refresh('This tower is fixed. Choose a square without a pin.');
      if (log().length >= 200)
        s.logs[s.page] = a.flatMap((h, i) => (!l.given[i] && h ? [i * 6 + h] : []));
      log().push(cell * 6 + v);
      a[cell] = v;
      refresh('', 1);
    }
    function hint() {
      const goal = solutions(l, l.given)[0];
      const wrong = a.findIndex((v, i) => v && v !== goal[i]);
      if (wrong >= 0) {
        select(wrong);
        return refresh('The highlighted tower prevents a solution. Clear it or try another height.');
      }
      const choices = a.map((v, i) => {
        if (v) return [];
        const row = Math.floor(i / l.n),
          col = i % l.n;
        return Array.from({ length: l.n }, (_, k) => k + 1).filter(
          (h) => !a.some((p, j) => p === h && (Math.floor(j / l.n) === row || j % l.n === col)),
        );
      });
      const lone = choices.findIndex((p) => p.length === 1);
      if (lone >= 0) {
        select(lone);
        return refresh('Every height except ' + goal[lone] + ' already appears in this row or column.');
      }
      if (!state.won) {
        select(a.indexOf(0));
        refresh('Only height ' + goal[cell] + ' fits all the remaining street views in this square.');
      }
    }
    function undo() {
      const m = log().pop();
      if (m !== undefined) {
        a = replay(l, log());
        select(Math.floor(m / 6));
      }
    }
    const city = (d) => () => {
      s.page = (s.page + d + 16) % 16;
      load();
    };
    const look = (d) => () => {
      edge = (edge + 4 * l.n + d) % (4 * l.n);
      refresh();
    };
    const move = (dx, dy) => () => {
      const n = l.n;
      select(((Math.floor(cell / n) + n + dy) % n) * n + (((cell % n) + dx + n) % n));
    };
    c.onpointerdown = (e) => {
      const [x, y] = point(e);
      if (x > 516) return;
      const idx = (v) => Math.max(0, Math.min(l.n - 1, Math.floor((v - 60) / step)));
      if (x < 60 || y < 60 || x > 456 || y > 456) {
        edge = y < 60 ? idx(x) : y > 456 ? 2 * l.n + idx(x) : (x < 60 ? 3 : 1) * l.n + idx(y);
        refresh();
      } else select(idx(y) * l.n + idx(x));
    };
    const digits = Array.from({ length: 5 }, (_, i) => button(String(i + 1), () => write(i + 1)));
    button('Erase', () => write(0));
    button('View ↻', look(1));
    button('Hint', hint);
    button('Undo', undo);
    button('Rebuild', () => {
      s.logs[s.page] = [];
      load();
    });
    button('Previous', city(-1));
    button('Next city', city(1));
    hotkeys({
      ...Object.fromEntries(digits.map((_, j) => [j + 1, () => write(j + 1)])),
      ArrowUp: move(0, -1),
      ArrowDown: move(0, 1),
      ArrowRight: move(1, 0),
      ArrowLeft: move(-1, 0),
      Backspace: () => write(0),
      0: () => write(0),
      z: undo,
      h: hint,
      v: look(1),
      p: city(-1),
      n: city(1),
    });
    guide(
      'Build each height once per row and column. Border numbers count the towers you can see from that edge. The tallest so far hides shorter towers behind it. Tap a clue or press V to view a street from left to right. Use arrows and 1–5 to build, 0 to clear, H for help and Z to undo. N/P switch cities.',
    );
    load();
  }
  if (typeof module !== 'undefined')
    module.exports = { vista, levels, evaluate, solutions, sight, count, replay };
  else root.Cabinets.games.vista = vista;
})(globalThis);
