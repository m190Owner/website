(function (root) {
  'use strict';
  // Each vertex is the centre of a road tile. Gates cover three by three tiles.
  const tracks = [
    [
      'Milk Run',
      1,
      [
        [1, 8],
        [6, 8],
        [12, 2],
        [17, 2],
      ],
      [2],
    ],
    [
      'Wharfside',
      1,
      [
        [1, 9],
        [1, 4],
        [4, 1],
        [15, 1],
        [17, 3],
        [17, 9],
      ],
      [1, 4],
    ],
    [
      'Dust Bowl',
      1,
      [
        [2, 2],
        [16, 2],
        [16, 7],
        [11, 7],
        [10, 6],
        [2, 9],
      ],
      [1, 2],
      [
        [8, 2],
        [8, 3],
        [13, 6],
        [13, 7],
      ],
    ],
    [
      'Cut Glass',
      1,
      [
        [1, 9],
        [5, 5],
        [5, 1],
        [10, 1],
        [10, 8],
        [16, 8],
        [17, 3],
      ],
      [1, 3, 5],
      [],
      [
        [4, 5],
        [5, 5],
        [6, 5],
        [9, 3],
        [10, 3],
        [11, 3],
      ],
    ],
    [
      'Flyover',
      1,
      [
        [2, 8],
        [15, 1],
        [17, 1],
        [17, 8],
        [13, 8],
        [5, 1],
        [1, 1],
        [1, 4],
      ],
      [1, 3, 5],
    ],
    [
      'Badlands',
      1,
      [
        [1, 1],
        [8, 1],
        [8, 4],
        [1, 6],
        [1, 9],
        [14, 9],
        [17, 6],
        [14, 2],
      ],
      [1, 3, 5],
      [
        [6, 1],
        [6, 2],
        [7, 3],
        [2, 8],
        [7, 8],
        [7, 9],
        [7, 10],
        [15, 7],
      ],
    ],
    [
      'Northern Lights',
      1,
      [
        [1, 8],
        [8, 1],
        [14, 1],
        [17, 4],
        [17, 9],
        [10, 9],
        [7, 6],
        [2, 1],
      ],
      [1, 3, 5],
      [],
      [
        [6, 2],
        [6, 3],
        [12, 1],
        [12, 2],
        [17, 5],
        [16, 5],
        [17, 6],
        [16, 6],
        [10, 8],
        [10, 9],
        [10, 10],
      ],
    ],
    [
      'Harbour Loop',
      1,
      [
        [8, 9],
        [2, 9],
        [1, 4],
        [5, 1],
        [14, 1],
        [17, 4],
        [17, 8],
        [13, 8],
        [12, 5],
        [6, 5],
      ],
      [1, 3, 5, 7],
    ],
    [
      'Loose Scree',
      1,
      [
        [1, 9],
        [5, 9],
        [5, 1],
        [9, 1],
        [9, 8],
        [13, 8],
        [13, 1],
        [17, 1],
        [17, 8],
      ],
      [1, 2, 4, 6],
      [
        [5, 6],
        [6, 6],
        [9, 5],
        [10, 5],
        [12, 3],
        [13, 3],
        [17, 3],
        [17, 4],
      ],
    ],
    [
      'Frost Line',
      1,
      [
        [1, 5],
        [5, 1],
        [10, 6],
        [14, 1],
        [17, 1],
        [17, 8],
        [13, 8],
        [10, 3],
        [5, 9],
        [2, 9],
      ],
      [1, 2, 3, 5, 7],
      [],
      [
        [4, 2],
        [5, 2],
        [6, 2],
        [8, 5],
        [9, 5],
        [10, 5],
        [11, 5],
        [12, 5],
        [13, 3],
        [17, 5],
        [16, 5],
        [18, 5],
        [14, 8],
        [14, 9],
        [6, 8],
        [6, 9],
      ],
    ],
    [
      'Red Mesa',
      1,
      [
        [1, 8],
        [5, 8],
        [5, 1],
        [1, 1],
        [1, 4],
        [11, 4],
        [11, 9],
        [17, 9],
        [17, 1],
        [14, 1],
      ],
      [1, 2, 3, 4, 5, 6, 7],
      [
        [4, 7],
        [5, 7],
        [5, 2],
        [5, 3],
        [8, 3],
        [8, 4],
        [10, 6],
        [11, 6],
        [12, 6],
        [16, 4],
        [17, 4],
      ],
    ],
    [
      'White Knuckle',
      1,
      [
        [1, 1],
        [6, 1],
        [6, 9],
        [1, 9],
        [1, 5],
        [17, 5],
        [17, 1],
        [12, 1],
        [12, 9],
        [17, 9],
      ],
      [1, 2, 3, 4, 5, 6, 7, 8],
      [
        [2, 1],
        [6, 8],
        [5, 8],
        [11, 5],
        [11, 6],
        [12, 3],
        [13, 3],
      ],
      [
        [5, 3],
        [6, 3],
        [7, 3],
        [3, 8],
        [3, 9],
        [3, 10],
        [7, 4],
        [7, 5],
        [7, 6],
        [15, 5],
        [15, 6],
        [17, 4],
        [16, 4],
        [14, 1],
        [14, 2],
        [12, 7],
        [11, 7],
        [13, 7],
      ],
    ],
  ];
  const width = 19,
    height = 11;
  const locate = (x, y) => (x < 0 || x >= width || y < 0 || y >= height ? -1 : y * width + x);
  const sign = Math.sign;
  // Visit tiles in travel order. At exact corners only the diagonal tile is entered.
  function segment(x, y, dx, dy) {
    const path = [];
    let i = 0,
      j = 0;
    while (i < Math.abs(dx) || j < Math.abs(dy)) {
      const d = (2 * i + 1) * Math.abs(dy) - (2 * j + 1) * Math.abs(dx);
      if (d <= 0) {
        x += sign(dx);
        i++;
      }
      if (d >= 0) {
        y += sign(dy);
        j++;
      }
      path.push([x, y]);
    }
    return path;
  }
  function build([name, radius, points, order, dirt = [], ice = []]) {
    const road = Array(width * height).fill(0);
    for (let i = 1; i < points.length; i++) {
      const [a, b] = points[i - 1],
        [x, y] = points[i];
      for (const [u, v] of [[a, b], ...segment(a, b, x - a, y - b)]) {
        for (let dx = -radius; dx <= radius; dx++)
          for (let dy = -radius; dy <= radius; dy++) {
            let id = locate(u + dx, v + dy);
            if (id !== -1) road[id] = 1;
          }
      }
    }
    for (const [x, y] of dirt) road[locate(x, y)] = 2;
    for (const [x, y] of ice) road[locate(x, y)] = 3;
    const [x, y] = points[0];
    return {
      name,
      road,
      gates: [...order.map((i) => points[i]), points.at(-1)],
      start: { x, y, vx: 0, vy: 0, gate: 0 },
    };
  }
  const courses = tracks.map(build);
  const digits = '789456123';
  function move(track, a, key) {
    const k = digits.indexOf(key);
    if (k < 0 || a.gate === track.gates.length) return null;
    const { road, gates } = track;
    if (road[locate(a.x, a.y)] === 3 && key !== '5') return null;
    let vx = a.vx + (k % 3) - 1,
      vy = a.vy + Math.floor(k / 3) - 1,
      gate = a.gate;
    if ((!vx && !vy && !a.vx && !a.vy) || Math.max(Math.abs(vx), Math.abs(vy)) > 5) return null;
    let x = a.x,
      y = a.y;
    for (const [u, v] of segment(x, y, vx, vy)) {
      const tile = road[locate(u, v)];
      if (!tile) return null;
      x = u;
      y = v;
      const [gx, gy] = gates[gate];
      if (Math.max(Math.abs(x - gx), Math.abs(y - gy)) <= 1 && ++gate === gates.length) break;
      if (tile === 2) {
        vx = vy = 0;
        break;
      }
    }
    return { x, y, vx, vy, gate };
  }
  function replay(t, log) {
    const path = [t.start];
    for (const k of log) {
      const b = move(t, path.at(-1), k);
      if (!b) break;
      path.push(b);
    }
    return path;
  }
  // Shortest runs, certified by the breadth-first search in the tests.
  const gold = [
    '93999',
    '7993323111',
    '9356514147744',
    '8964223158987',
    '9962214177783432',
    '935144126656659877',
    '996135411477789',
    '71599662324147777',
    '69779331429977793115',
    '856232888711263897711115',
    '93885123399336887441',
    '93115245599336477111116359',
  ];
  function rally(u) {
    const { s, metrics, keys, stage, el, button, guide, hotkeys, canvas, score, say, loop } = u;
    const { c, ctx, rect, dot, text, line, point } = canvas(
      'Velocity Rally. Race across the numbered gates. Tap a white circle to steer.',
      760,
      488,
    );
    const cream = '#fff4d7',
      black = '#141728',
      cyan = '#5bfbec',
      golden = '#ffcc57',
      red = '#ff5439';
    const label = el('div', stage);
    Object.assign(label.style, {
      textAlign: 'center',
      fontSize: '14px',
      padding: '8px 6px',
      color: cream,
      background: '#21253a',
    });
    const pad = el('div', keys),
      options = el('div', keys);
    Object.assign(pad.style, { display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '3px' });
    Object.assign(options.style, { display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '4px' });
    const arrows = ['↖', '↑', '↗', '←', '●', '→', '↙', '↓', '↘'];
    const names = [
      'Up left',
      'Up',
      'Up right',
      'Left',
      'Coast',
      'Right',
      'Down left',
      'Down',
      'Down right',
    ];
    let t,
      path,
      a,
      legal,
      ghostPath,
      tip = '',
      from,
      progress = 1,
      burst = 0;
    const buttons = [...digits].map((k, i) => {
      const b = button(arrows[i], () => drive(k), pad);
      b.title = names[i] + ' (' + k + ')';
      b.setAttribute('aria-label', b.title);
      Object.assign(b.style, {
        padding: '0',
        width: '43px',
        height: '42px',
        fontSize: '21px',
        fontFamily: 'system-ui',
      });
      b.onpointerenter = () => {
        if (legal[k]) {
          tip = k;
          draw();
        }
      };
      b.onpointerleave = () => {
        tip = '';
        draw();
      };
      return b;
    });
    const undoB = button('Undo', undo, options),
      retry = button('Retry', reset, options),
      prev = button('‹ Course', () => page(-1), options),
      next = button('Course ›', () => page(1), options);
    const ghostB = button(
      'Ghost',
      () => {
        s.ghost = (s.ghost + 1) % 3;
        refresh();
      },
      options,
    );
    ghostB.style.gridColumn = '1 / -1';
    const done = () => a.gate === t.gates.length;
    const turns = () => path.length - 1;
    const tile = (x, y) => t.road[locate(x, y)];
    const medal = (n) =>
      n <= gold[s.page].length ? 'Gold' : n <= gold[s.page].length + 3 ? 'Silver' : 'Bronze';
    function page(d) {
      if (s.page + d < 0 || s.page + d >= courses.length) return;
      s.page += d;
      refresh();
    }
    function undo() {
      if (turns()) {
        s.logs[s.page] = s.logs[s.page].slice(0, -1);
        refresh();
      }
    }
    function reset() {
      s.logs[s.page] = '';
      refresh();
    }
    function drive(k) {
      if (!legal[k]) return;
      const old = a;
      s.logs[s.page] += k;
      refresh(true);
      from = old;
      progress = 0;
      burst = done() ? 1 : 0;
      draw();
    }
    function refresh(driving = false) {
      t = courses[s.page];
      tip = '';
      progress = 1;
      burst = 0;
      path = replay(t, s.logs[s.page]);
      a = path.at(-1);
      s.logs[s.page] = s.logs[s.page].slice(0, turns());
      const target = gold[s.page].length,
        was = s.best[s.page];
      const record = done() && (!was || turns() < was.length);
      if (record) s.best[s.page] = s.logs[s.page];
      const best = s.best[s.page];
      const ghostLog = s.ghost === 1 ? gold[s.page] : s.ghost === 2 ? best : '';
      ghostPath = ghostLog ? replay(t, ghostLog) : [];
      ghostB.textContent = ['Ghost off', 'Ghost · Gold', 'Ghost · My best'][s.ghost];
      legal = {};
      buttons.forEach((b, i) => {
        const k = digits[i],
          dest = turns() < 120 && move(t, a, k);
        if (dest) legal[k] = dest;
        b.disabled = !dest;
        b.style.opacity = dest ? '1' : '0.26';
        b.style.background = dest && dest.gate > a.gate ? '#315b50' : '';
      });
      undoB.disabled = retry.disabled = !turns();
      prev.disabled = s.page === 0;
      next.disabled = s.page === courses.length - 1;
      next.className = done() ? 'primary' : '';
      metrics(
        ['Course', s.page + 1 + '/12'],
        ['Turns', turns()],
        ['Gold', target],
        ['Best', best ? best.length : '—'],
      );
      const aim = a.gate === t.gates.length - 1 ? 'Finish' : 'Gate ' + (a.gate + 1);
      const arrow = (n, l, r) => (n ? (n < 0 ? l : r) + Math.abs(n) : '0');
      const speed = arrow(a.vx, '←', '→') + '  ' + arrow(a.vy, '↑', '↓');
      label.textContent = done()
        ? medal(turns()) +
          ' · ' +
          turns() +
          ' turns · ' +
          s.best.filter((p, i) => p && p.length === gold[i].length).length +
          ' / 12 golds'
        : aim +
          ' next · Momentum ' +
          speed +
          (t.road.includes(2) ? ' · Sand stops you' : '') +
          (t.road.includes(3) ? ' · Ice locks steering' : '');
      const msg = done()
        ? (driving && record ? 'New record! ' : '') +
          (turns() > target
            ? 'Try saving ' + (turns() - target) + ' turns for gold.'
            : s.page === 11
              ? 'Final course mastered!'
              : 'Perfect line! Try the next course.')
        : turns() >= 120
          ? 'Turn limit. Undo a move or retry.'
          : !Object.keys(legal).length
            ? 'No room to turn. Undo and brake earlier.'
            : tile(a.x, a.y) === 3
              ? 'Sliding on ice. Use the centre button to coast.'
              : s.ghost === 2 && !best
                ? 'Finish once to set a personal ghost.'
                : !turns()
                  ? 'Tap a white circle or steer with the arrow pad. Cross the bright gate.'
                  : 'Each arrow changes your speed by one. Press the centre to coast or steer against your motion to brake.';
      say(msg);
      score(s.best.filter(Boolean).length, driving ? 1 : 0);
      draw();
    }
    const X = (x) => x * 40 + 20,
      Y = (y) => y * 40 + 68;
    function car(x, y, vx, vy, color) {
      ctx.save();
      ctx.translate(X(x), Y(y));
      ctx.rotate(Math.atan2(vy, vx));
      rect(-17, -10, 33, 23, '#0006');
      for (const j of [-12, 7]) {
        rect(-13, j, 8, 5, black);
        rect(6, j, 8, 5, black);
      }
      rect(-15, -9, 29, 18, color);
      rect(14, -7, 3, 14, color);
      rect(-11, -7, 18, 14, black);
      rect(-7, -6, 10, 12, color);
      rect(4, -6, 3, 12, '#addbe7');
      rect(-15, -2, 31, 4, cream);
      rect(-17, -10, 4, 20, black);
      rect(-17, -8, 3, 16, color);
      rect(13, -7, 3, 4, cream);
      rect(13, 3, 3, 4, cream);
      ctx.restore();
    }
    function draw() {
      const [grass, leaf, shade] = [
        ['#286555', '#489664', '#19494a'],
        ['#1e5269', '#32778a', '#14354e'],
        ['#9e4936', '#cb6640', '#703947'],
        ['#416688', '#92bcd0', '#2b3d5a'],
      ][s.page % 4];
      rect(0, 0, 760, 488, black);
      text(t.name.toUpperCase(), 17, 25, 24, cream, 'left');
      text(
        s.ghost
          ? '◆ ' + (s.ghost === 1 ? 'GOLD' : 'BEST') + ' GHOST'
          : 'VELOCITY  /  ' + String(s.page + 1).padStart(2, '0'),
        742,
        25,
        19,
        cyan,
        'right',
      );
      for (let y = 0; y < height; y++)
        for (let x = 0; x < width; x++) {
          const v = tile(x, y),
            px = X(x),
            py = Y(y),
            f = (x * 87 + y * 111 + x * y * 77) % 23;
          rect(px - 20, py - 20, 40, 40, v ? '#384054' : grass);
          if (!v) {
            if (f < 6) {
              dot(px + 1, py + 4, 14, shade);
              dot(px, py - 2, 12, leaf);
              rect(px - 7, py - 9, 6, 4, '#ffffff4a');
            } else {
              rect(px - 11 + f, py - 7, 3, 6, leaf);
              rect(px - 6 + f, py - 4, 3, 3, leaf);
              rect(px - 16, py + 10, 6, 3, shade);
            }
            continue;
          }
          rect(px - 19, py - 19, 38, 38, v === 3 ? '#438cb8' : v === 2 ? '#c28144' : '#444d61');
          if (v === 2) {
            for (let j = 0; j < 12; j++)
              rect(px - 16 + ((j * 23) % 32), py - 17 + ((j * 17) % 34) + (j % 4) * 4, 5, 3, '#ffe7a3');
          }
          if (v === 3)
            for (let j = -10; j <= 10; j += 10)
              line(px + j - 7, py + 9, px + j + 7, py - 9, '#c4fbff', 3);
          dot(px, py, 2, '#c5d8e4');
          for (const [i, j] of [
            [1, 0],
            [-1, 0],
            [0, 1],
            [0, -1],
          ])
            if (!tile(x + i, y + j)) {
              const bx = px + i * 17,
                by = py + j * 17;
              rect(bx - (i ? 3 : 20), by - (j ? 3 : 20), i ? 6 : 40, j ? 6 : 40, cream);
              rect(bx - (i ? 3 : 10), by - (j ? 3 : 10), i ? 6 : 20, j ? 6 : 20, red);
            }
        }
      t.gates.forEach(([x, y], i) => {
        const col = i === a.gate ? golden : i < a.gate ? '#7efac2' : '#b5bace',
          px = X(x),
          py = Y(y);
        rect(px - 58, py - 58, 116, 116, col + (a.gate === i ? '52' : '12'));
        for (const j of [-1, 1]) {
          rect(px - 58, py + j * 56 - 2, 116, 4, col);
          rect(px + j * 56 - 2, py - 58, 4, 116, col);
        }
        if (i === t.gates.length - 1) {
          for (let j = 0; j < 4; j++)
            for (let k = 0; k < 4; k++)
              rect(px - 20 + j * 10, py - 20 + k * 10, 10, 10, (j + k) % 2 ? cream : black);
        } else {
          dot(px, py, 18, black);
          text(i < a.gate ? '✓' : String(i + 1), px, py, 25, col);
        }
      });
      for (let i = 1; i < path.length; i++) {
        const p = path[i - 1],
          q = path[i];
        line(X(p.x), Y(p.y), X(q.x), Y(q.y), '#19192aab', 7);
        line(X(p.x), Y(p.y), X(q.x), Y(q.y), '#ffab83', 2);
        dot(X(p.x), Y(p.y), 4, cream);
      }
      if (ghostPath.length) {
        const g = ghostPath[Math.min(turns(), ghostPath.length - 1)],
          n = ghostPath[turns() + 1];
        if (n) {
          line(X(g.x), Y(g.y), X(n.x), Y(n.y), cyan, 4);
          dot(X(n.x), Y(n.y), 10, cyan);
        }
        ctx.globalAlpha = 0.66;
        car(g.x, g.y, g.vx, g.vy, cyan);
        ctx.globalAlpha = 1;
      }
      const opt = legal[tip] || legal['5'];
      if (opt) line(X(a.x), Y(a.y), X(opt.x), Y(opt.y), cream, 3);
      const p = progress < 1 ? from : a;
      car(
        p.x + (a.x - p.x) * progress,
        p.y + (a.y - p.y) * progress,
        a.vx || a.vy ? a.vx : t.gates[a.gate]?.[0] - a.x || 1,
        a.vx || a.vy ? a.vy : t.gates[a.gate]?.[1] - a.y || 0,
        red,
      );
      for (const [k, b] of Object.entries(legal)) {
        const x = X(b.x),
          y = Y(b.y);
        dot(x, y, tip === k ? 14 : 10, black);
        dot(x, y, tip === k ? 11 : 7, tip === k ? golden : b.gate > a.gate ? '#80ff99' : cream);
        if (k === '5') dot(x, y, 4, black);
      }
      if (burst > 0)
        for (let i = 0; i < 48; i++) {
          const r = 170 * (1 - burst) + 14;
          rect(
            X(a.x) + Math.cos(i * 5) * r,
            Y(a.y) + Math.sin(i * 5) * r + 60 * (1 - burst),
            6,
            6,
            [golden, cream, red, cyan][i % 4],
          );
        }
    }
    c.onpointerdown = (e) => {
      const [x, y] = point(e);
      // Different lines can hit the same sand trap. Prefer the one that clears a gate.
      const k = [...digits]
        .filter((k) => legal[k])
        .sort((a, b) => legal[b].gate - legal[a].gate)
        .find(
          (k) => legal[k] && Math.max(Math.abs(X(legal[k].x) - x), Math.abs(Y(legal[k].y) - y)) < 20,
        );
      if (k) drive(k);
    };
    const map = { z: undo, r: reset, n: () => page(1), p: () => page(-1), g: () => ghostB.click() };
    [...digits].forEach((k) => {
      map[k] = () => drive(k);
    });
    Object.assign(map, {
      ArrowUp: map['8'],
      ArrowDown: map['2'],
      ArrowRight: map['6'],
      ArrowLeft: map['4'],
    });
    hotkeys(map);
    guide(
      'Cross the numbered squares in order, then the chequered flag. Choose a white dot or change momentum with the pad or number keys (7 8 9 on top, 5 to coast). The hollow dot shows where coasting takes you. You can move up to five tiles per axis. Sand stops a car immediately. Landing on ice forces a coast. Undo freely with Z, retry with R, change course with P or N. G cycles the ghost between off, gold and your best. Earn silver within three turns of gold. All courses save independently.',
    );
    refresh();
    loop((dt) => {
      if (progress >= 1 && burst <= 0) return;
      progress = Math.min(1, progress + dt * 5);
      burst = Math.max(0, burst - dt * 1.65);
      draw();
    });
  }
  if (typeof module !== 'undefined')
    module.exports = { rally, move, courses, gold, digits, replay, segment, locate };
  else root.Cabinets.games.rally = rally;
})(globalThis);
