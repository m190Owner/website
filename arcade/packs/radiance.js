(function (root) {
  'use strict';
  const dirs = [
    [1, 0],
    [0, 1],
    [-1, 0],
    [0, -1],
  ];
  const colors = ['', '#ff668a', '#6de6a0', '#ffe378', '#67afff', '#ff93ff', '#64f3ff', '#ffffff'];
  const names = [
    'Corner',
    'Zigzag',
    'Channel',
    'Fork',
    'Twin beam',
    'Fusion',
    'Mist',
    'Rose',
    'Gold',
    'Twilight',
    'Whiteout',
    'Cathedral',
    'Aurora',
    'Daybreak',
  ];
  function near(p, d) {
    const x = (p % 7) + dirs[d][0],
      y = Math.floor(p / 7) + dirs[d][1];
    return x < 0 || x >= 7 || y < 0 || y >= 6 ? -1 : x + y * 7;
  }
  // A tile can pass each primary along each direction only once, including in loops.
  function trace(l, mask) {
    const todo = l.sources.map(([p, d, col]) => [p, d, col]),
      seen = Array(168).fill(0),
      segments = new Map(),
      received = l.goals.map(() => 0);
    const hit = new Set();
    while (todo.length) {
      let [p, d, c] = todo.pop(),
        key = p * 4 + d;
      c &= ~seen[key];
      if (!c) continue;
      seen[key] |= c;
      const q = near(p, d);
      if (q < 0) continue;
      const edge = Math.min(p, q) * 42 + Math.max(p, q);
      segments.set(edge, (segments.get(edge) || 0) | c);
      const receiver = l.goals.findIndex(([v]) => q === v);
      if (receiver >= 0) {
        received[receiver] |= c;
        continue;
      }
      if (l.blocks.includes(q) || l.sources.some(([v]) => q === v)) continue;
      const j = l.tiles.findIndex(([v]) => v === q);
      if (j >= 0) {
        hit.add(j);
        if (l.tiles[j][1]) todo.push([q, d, c]);
        d ^= (mask >> j) & 1 ? 1 : 3;
      }
      todo.push([q, d, c]);
    }
    const lit = received.filter((col, j) => col === l.goals[j][1]).length;
    return { segments, lit, received, hit, won: lit === l.goals.length };
  }
  function distance(a, b) {
    let v = a ^ b,
      n = 0;
    while (v) {
      v &= v - 1;
      n++;
    }
    return n;
  }
  function solutions(l) {
    const a = [];
    for (let i = 0; i < 1 << l.tiles.length; i++) if (trace(l, i).won) a.push(i);
    return a;
  }
  const levels = [
    { sources: [[35, 3, 1]], goals: [[6, 1]], tiles: [[0, 0]], blocks: [], mask: 1 },
    {
      sources: [[35, 0, 1]],
      goals: [[0, 1]],
      tiles: [
        [41, 0],
        [6, 0],
      ],
      blocks: [],
      mask: 1,
    },
    {
      sources: [[41, 3, 1]],
      goals: [[40, 1]],
      tiles: [
        [13, 0],
        [7, 0],
        [35, 0],
      ],
      blocks: [],
      mask: 2,
    },
    {
      sources: [[41, 2, 1]],
      goals: [
        [34, 1],
        [8, 1],
      ],
      tiles: [
        [35, 1],
        [28, 1],
        [29, 1],
      ],
      blocks: [],
      mask: 7,
    },
    {
      sources: [
        [0, 0, 1],
        [41, 2, 2],
      ],
      goals: [
        [33, 1],
        [8, 2],
      ],
      tiles: [
        [3, 1],
        [31, 0],
        [37, 0],
        [9, 0],
      ],
      blocks: [],
      mask: 0,
    },
    {
      sources: [
        [2, 1, 1],
        [35, 0, 2],
      ],
      goals: [
        [3, 3],
        [7, 3],
      ],
      tiles: [
        [37, 1],
        [38, 1],
        [41, 0],
        [13, 0],
      ],
      blocks: [],
      mask: 7,
    },
    {
      sources: [
        [28, 0, 2],
        [6, 2, 4],
      ],
      goals: [
        [14, 6],
        [23, 6],
      ],
      tiles: [
        [1, 1],
        [15, 1],
        [34, 1],
        [22, 1],
        [20, 0],
      ],
      blocks: [],
      mask: 6,
    },
    {
      sources: [
        [13, 2, 1],
        [34, 2, 4],
      ],
      goals: [
        [2, 5],
        [5, 5],
      ],
      tiles: [
        [28, 1],
        [35, 1],
        [37, 1],
        [7, 1],
        [40, 0],
      ],
      blocks: [],
      mask: 21,
    },
    {
      sources: [
        [6, 1, 1],
        [3, 1, 2],
      ],
      goals: [
        [8, 3],
        [16, 3],
      ],
      tiles: [
        [41, 1],
        [10, 1],
        [40, 1],
        [9, 1],
        [36, 0],
        [19, 1],
      ],
      blocks: [],
      mask: 43,
    },
    {
      sources: [
        [36, 3, 1],
        [2, 1, 2],
      ],
      goals: [
        [3, 3],
        [4, 3],
        [7, 3],
      ],
      tiles: [
        [30, 1],
        [29, 0],
        [37, 1],
        [39, 0],
        [31, 1],
        [10, 1],
      ],
      blocks: [],
      mask: 58,
    },
    {
      sources: [
        [2, 1, 1],
        [35, 0, 2],
        [20, 2, 4],
      ],
      goals: [
        [0, 7],
        [3, 7],
        [4, 7],
      ],
      tiles: [
        [18, 1],
        [38, 1],
        [16, 1],
        [39, 0],
        [24, 1],
        [37, 1],
        [21, 0],
      ],
      blocks: [],
      mask: 13,
    },
    {
      sources: [
        [41, 3, 1],
        [28, 0, 2],
        [36, 3, 4],
      ],
      goals: [
        [5, 6],
        [6, 3],
        [9, 3],
      ],
      tiles: [
        [27, 1],
        [21, 0],
        [8, 1],
        [33, 1],
        [34, 1],
        [7, 0],
        [1, 0],
      ],
      blocks: [],
      mask: 121,
    },
    {
      sources: [
        [7, 0, 1],
        [0, 0, 2],
        [14, 0, 4],
      ],
      goals: [
        [2, 6],
        [3, 1],
        [4, 5],
        [5, 5],
      ],
      tiles: [
        [17, 1],
        [24, 1],
        [38, 0],
        [23, 1],
        [18, 0],
        [11, 1],
        [9, 1],
        [12, 0],
      ],
      blocks: [],
      mask: 246,
    },
    {
      sources: [
        [28, 0, 1],
        [27, 2, 2],
        [36, 3, 4],
      ],
      goals: [
        [0, 5],
        [1, 5],
        [2, 5],
        [4, 5],
      ],
      tiles: [
        [29, 1],
        [31, 1],
        [34, 1],
        [15, 1],
        [17, 1],
        [3, 0],
        [41, 0],
        [37, 0],
        [14, 0],
      ],
      blocks: [],
      mask: 67,
    },
  ];
  function replay(k, log) {
    const l = levels[k];
    let mask = l.mask;
    for (const v of log) if (v < l.tiles.length) mask ^= 1 << v;
    return { mask, ...trace(l, mask) };
  }
  const solved = new Map();
  function nearest(k, mask) {
    if (!solved.has(k)) solved.set(k, solutions(levels[k]));
    return solved.get(k).reduce((a, b) => (distance(a, mask) <= distance(b, mask) ? a : b));
  }
  function radiance(u) {
    const { s, metrics, score, say, hotkeys, loop, button, canvas, guide } = u;
    const { c, ctx, point, rect, dot, line, text } = canvas(
      'Optical bench. Turn a diagonal mirror or splitter by tapping its number. Rings are receivers.',
      712,
      492,
    );
    const ink = '#11152a',
      white = '#f6f2d5',
      gold = '#ffcd61',
      mint = '#87f5c8',
      red = '#ff749a';
    const label = ['Off', 'Red', 'Green', 'Yellow', 'Blue', 'Pink', 'Cyan', 'White'];
    const at = (p) => [40 + 69 * (p % 7), 74 + 69 * Math.floor(p / 7)];
    let l,
      t,
      par,
      focus,
      phase = 0,
      filter = 0,
      hintIndex = -1;
    const log = () => s.logs[s.page];
    function ring(x, y, r, col, w = 3) {
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.strokeStyle = col;
      ctx.lineWidth = w;
      ctx.stroke();
    }
    function draw() {
      rect(0, 0, 712, 492, ink);
      text(names[s.page], 16, 21, 25, white, 'left');
      text(t.won ? 'LIT' : 'OPTICAL LAB', 474, 21, 21, t.won ? mint : gold, 'right');
      for (let i = 0; i < 42; i++) {
        const [x, y] = at(i);
        rect(x - 33, y - 33, 66, 66, '#222947');
        dot(x, y, 3, '#50577a');
      }
      for (const [e, v] of t.segments) {
        const a = at(Math.floor(e / 42)),
          b = at(e % 42),
          color = colors[v];
        if (filter && !(v & filter)) continue;
        line(...a, ...b, color + '38', 15);
        line(...a, ...b, color, 6);
        line(...a, ...b, white + 'b5', 1.5);
      }
      l.sources.forEach(([p, d, col]) => {
        const [x, y] = at(p),
          [dx, dy] = dirs[d];
        rect(x - 22, y - 22, 44, 44, colors[col]);
        line(x - 13 * dx, y - 13 * dy, x + 13 * dx, y + 13 * dy, ink, 5);
        for (const sign of [-1, 1])
          line(
            x + 13 * dx,
            y + 13 * dy,
            x - 2 * dx + sign * dy * 10,
            y - 2 * dy + sign * dx * 10,
            ink,
            5,
          );
      });
      l.goals.forEach(([p, col], j) => {
        const [x, y] = at(p);
        dot(x, y, 28, ink);
        ring(x, y, 23, colors[col], 6);
        dot(x, y, 14, colors[t.received[j]] || '#383c56');
        if (t.received[j] === col) {
          ring(x, y, 30 + 2 * Math.sin(phase), mint, 2);
          text('✓', x, y, 23, ink);
        } else text('ABCD'[j], x, y, 20, t.received[j] ? ink : white);
      });
      l.tiles.forEach(([p, split], i) => {
        const [x, y] = at(p),
          d = (t.mask >> i) & 1 ? 1 : -1;
        if (i === focus || i === hintIndex) ring(x, y, 31, i === hintIndex ? mint : gold, 3);
        line(x - 20, y - d * 20, x + 20, y + d * 20, ink, 13);
        line(x - 20, y - d * 20, x + 20, y + d * 20, split ? '#a9e5ff' : white, 8);
        if (split) {
          line(x - 20, y - d * 20, x + 20, y + d * 20, ink, 3);
          dot(x, y, 7, '#a9e5ff');
        }
        dot(x - 19, y + 18 * d, 13, ink);
        text(i + 1, x - 19, y + 18 * d, 20, white);
      });
      rect(495, 0, 217, 492, '#252a45');
      text('Receivers', 603, 31, 24, white);
      l.goals.forEach(([, col], i) => {
        const y = 76 + i * 63;
        text('ABCD'[i], 519, y, 24, white);
        text(label[col], 548, y - 10, 21, colors[col], 'left');
        text(
          t.received[i] ? 'Now ' + label[t.received[i]] : 'Unlit',
          548,
          y + 12,
          18,
          colors[t.received[i]] || '#aeb5d9',
          'left',
        );
      });
      const mixes = ['R + G → Yellow', 'G + B → Cyan', 'R + B → Pink', 'All → White'];
      mixes.forEach((str, i) => text(str, 603, 321 + i * 30, 20, colors[[3, 6, 5, 7][i]]));
      rect(505, 440, 197, 42, '#151d36');
      text(filter ? label[filter] + ' path' : 'All paths', 603, 462, 21, white);
      text(
        'Fewest turns left   ' + distance(t.mask, nearest(s.page, t.mask)),
        245,
        470,
        22,
        t.won ? mint : gold,
      );
    }
    function update(msg, act = 0) {
      t = replay(s.page, log());
      const n = log().length + s.extra[s.page];
      if (t.won) s.best[s.page] = Math.min(s.best[s.page] || Infinity, n);
      metrics(
        ['Lab', s.page + 1 + '/14'],
        ['Lamps', t.lit + '/' + l.goals.length],
        ['Turns', n + '/' + par],
        ['Record', s.best[s.page] || '—'],
      );
      say(
        t.won
          ? n === par
            ? 'Perfect alignment! Every lamp matches in the fewest turns.'
            : 'Lamps online. Reset to try the shortest route.'
          : msg ||
              (s.page === 0
                ? 'Turn mirror 1 to send red light across the top into A.'
                : s.page < 3
                  ? 'Trace the beam from the arrow to its ring.'
                  : 'Blue double lines split a beam. Only an exact color match lights a ring.'),
      );
      score(s.best.filter(Boolean).length, act);
      draw();
    }
    function load() {
      l = levels[s.page];
      par = distance(l.mask, nearest(s.page, l.mask));
      focus = 0;
      filter = 0;
      hintIndex = -1;
      update();
    }
    function rotate(j) {
      if (j < 0 || j >= l.tiles.length) return;
      if (log().length >= 180) {
        const reduced = l.tiles.flatMap((_, i) => (((t.mask ^ l.mask) >> i) & 1 ? [i] : []));
        s.extra[s.page] = Math.min(99999, s.extra[s.page] + log().length - reduced.length);
        s.logs[s.page] = reduced;
      }
      log().push(j);
      focus = j;
      hintIndex = -1;
      update('', 1);
    }
    function hint() {
      if (t.won) return;
      const diff = nearest(s.page, t.mask) ^ t.mask;
      hintIndex = l.tiles.findIndex((_, i) => (diff >> i) & 1 && t.hit.has(i));
      if (hintIndex < 0) hintIndex = l.tiles.findIndex((_, i) => (diff >> i) & 1);
      focus = hintIndex;
      filter = 0;
      update(
        'Turn ' +
          (l.tiles[focus][1] ? 'splitter ' : 'mirror ') +
          (focus + 1) +
          ' to follow a shortest route from here.',
      );
    }
    function isolate() {
      filter = { 0: 1, 1: 2, 2: 4, 4: 0 }[filter];
      update(
        filter
          ? 'Showing segments carrying ' +
              label[filter].toLowerCase() +
              '. Lamps still report the full mix.'
          : 'Showing all beams.',
      );
    }
    const page = (d) => () => {
      s.page = (s.page + d + 14) % 14;
      load();
    };
    const reset = () => {
        s.logs[s.page] = [];
        s.extra[s.page] = 0;
        load();
      },
      undo = () => {
        log().pop();
        hintIndex = -1;
        update();
      };
    button('Turn', () => rotate(focus));
    button('Trace color', isolate);
    button('Hint', hint);
    button('Undo', undo);
    button('Reset lab', reset);
    button('Previous', page(-1));
    button('Next lab', page(1));
    hotkeys({
      ...Object.fromEntries(Array.from({ length: 9 }, (_, j) => [j + 1, () => rotate(j)])),
      x: () => rotate(focus),
      c: isolate,
      h: hint,
      z: undo,
      n: page(1),
      p: page(-1),
      r: reset,
    });
    c.onpointerdown = (e) => {
      const [x, y] = point(e);
      if (x > 495 && y >= 430) return isolate();
      const j = l.tiles.findIndex(([p]) => {
        const [a, b] = at(p);
        return Math.abs(a - x) < 34 && Math.abs(b - y) < 34;
      });
      rotate(j);
    };
    let last = 0;
    loop((dt) => {
      phase += dt * 4;
      if (t.lit && phase - last > 0.2) {
        last = phase;
        draw();
      }
    });
    guide(
      'Tap a numbered mirror or use 1–9 to turn it. Double lines split light straight and sideways. Beams mix when they share a path or a lamp. Match the center of each receiver to its rim. C isolates a primary color. H marks a shortest move, X turns it and Z undoes it. N/P switch labs.',
    );
    load();
  }
  if (typeof module !== 'undefined')
    module.exports = { radiance, trace, levels, replay, distance, nearest, solutions };
  else root.Cabinets.games.radiance = radiance;
})(globalThis);
