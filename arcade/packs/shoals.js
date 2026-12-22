(function (root) {
  'use strict';
  function chart(rows) {
    const w = rows[0].length,
      h = rows.length,
      n = w * h;
    const cells = Array.from({ length: n }, (_, i) => i);
    const adj = cells.map((i) =>
      [i - w, i + w, i % w ? i - 1 : -1, i % w < w - 1 ? i + 1 : n].filter((j) => j >= 0 && j < n),
    );
    const pools = cells
      .filter((i) => i % w < w - 1 && i < n - w)
      .map((i) => [i, i + 1, i + w, i + w + 1]);
    const clues = rows
      .join('')
      .split('')
      .map((c) => Number(c) || 0);
    return { w, h, n, cells, adj, pools, clues, roots: cells.filter((i) => clues[i]) };
  }
  function flood(b, i, ok) {
    const area = new Set([i]);
    for (const v of area) for (const j of b.adj[v]) if (ok(j)) area.add(j);
    return [...area];
  }
  function check(b, a) {
    const wet = b.cells.filter((i) => a[i] === 2),
      bad = new Set(),
      seen = new Set(),
      sizes = {},
      ready = [];
    let message = '';
    function flag(v, msg) {
      for (const i of v) bad.add(i);
      message = message || msg;
    }
    for (const i of b.cells)
      if (a[i] === 1 && !seen.has(i)) {
        const area = flood(b, i, (j) => a[j] === 1),
          roots = area.filter((j) => b.clues[j]),
          sealed = area.every((v) => b.adj[v].every((j) => a[j]));
        area.forEach((v) => seen.add(v));
        for (const v of roots) sizes[v] = area.length;
        if (roots.length > 1) flag(area, 'Separate the two numbered islands.');
        else if (!roots.length && sealed) flag(area, 'This patch of land has no lighthouse.');
        else if (roots.length) {
          const size = b.clues[roots[0]];
          if (area.length > size) flag(area, 'This island has too much land.');
          else if (area.length === size) ready.push(roots[0]);
          else if (sealed) flag(area, 'This island is cut off before reaching its size.');
        }
      }
    for (const square of b.pools)
      if (square.every((i) => a[i] === 2)) flag(square, 'Break up this 2 × 2 patch of sea.');
    if (wet.length) {
      const open = flood(b, wet[0], (i) => a[i] !== 1);
      if (wet.some((i) => !open.includes(i)))
        flag(
          wet.filter((i) => !open.includes(i)),
          'All sea tiles must connect along edges.',
        );
    }
    const blank = a.filter((v) => !v).length;
    return {
      bad,
      sizes,
      ready,
      message,
      blank,
      won: !bad.size && !blank && ready.length === b.roots.length && wet.length > 0,
    };
  }
  // Grow each island independently, then pick one shape per clue.
  // Islands can meet diagonally but may not share a shore edge.
  function solutions(b, marks = [], limit = 2) {
    const bins = b.roots
      .map((root) => {
        const options = [],
          seen = new Set();
        function grow(area) {
          const id = area
            .slice()
            .sort((a, b) => a - b)
            .join(',');
          if (seen.has(id)) return;
          seen.add(id);
          const edge = [...new Set(area.flatMap((i) => b.adj[i]))].filter((i) => !area.includes(i));
          if (edge.some((i) => b.clues[i])) return;
          if (area.length === b.clues[root]) {
            if (!edge.some((i) => marks[i] === 1)) options.push({ area, edge });
            return;
          }
          for (const i of edge) if (marks[i] !== 2) grow([...area, i]);
        }
        grow([root]);
        return options;
      })
      .sort((a, b) => a.length - b.length);
    const out = [];
    function visit(d, a) {
      if (d === bins.length) {
        const board = a.map((v) => v || 2);
        if (b.cells.some((i) => marks[i] && marks[i] !== board[i])) return;
        if (check(b, board).won) out.push(board);
        return;
      }
      for (const { area, edge } of bins[d]) {
        if (area.some((i) => a[i] === 2) || edge.some((i) => a[i] === 1)) continue;
        const next = a.slice();
        for (const i of area) next[i] = 1;
        for (const i of edge) next[i] = 2;
        if (b.pools.some((q) => q.every((i) => next[i] === 2))) continue;
        visit(d + 1, next);
        if (out.length >= limit) return;
      }
    }
    visit(
      0,
      b.cells.map((i) => (b.clues[i] ? 1 : marks[i] || 0)),
    );
    return out;
  }
  const charts = [
    '..../.1../..../2.4.',
    '.4../..../..2./...1',
    '..../3..1/..../...3',
    '..4../....2/.1.../....2',
    '3..2./...../..1.3/.....',
    '1..../..2../4..../...2.',
    '.4.../...../.1.3./...../1..2.',
    '2..../..2../....2/...1./4....',
    '.3...2/...3../.1..../....../.1.4..',
    '2..2../....../..2..1/....../.4..3.',
    '3...../....../2..1.3/....../.2..../1...4.',
    '2..3../.....3/...2../.2..../.....2/..2...',
    '1..2.../.....4./......./4....2./......./.2.4..1',
    '2...4../..1..../...2..1/.4...../......./...3.3.',
    '....3../4.3..../.....1./....1../.2...../......./.2.4..3',
    '1....../....6.2/..2..../......./.2....4/2...2../...2...',
  ].map((s) => chart(s.split('/')));
  function base(b) {
    return b.clues.map((c) => (c ? 1 : 0));
  }
  function replay(b, log, clean) {
    const a = base(b);
    for (const m of log) {
      const i = Math.floor(m / 3),
        v = m % 3;
      if (i >= 0 && i < b.n && !b.clues[i] && a[i] !== v) {
        a[i] = v;
        clean?.push(m);
      }
    }
    return a;
  }
  function suggest(b, a, answer) {
    const wrong = b.cells.find((i) => a[i] && a[i] !== answer[i]);
    if (wrong != null) return [wrong, 0, 'Erase this tile. Its mark leaves no complete map.'];
    const state = check(b, a),
      blank = b.cells.filter((i) => !a[i]);
    for (const r of state.ready) {
      const area = flood(b, r, (i) => a[i] === 1);
      const j = area.flatMap((i) => b.adj[i]).find((i) => !a[i]);
      if (j != null) return [j, 2, 'A full island needs water along every edge.'];
    }
    for (const square of b.pools)
      if (square.filter((i) => a[i] === 2).length === 3 && square.some((i) => !a[i]))
        return [square.find((i) => !a[i]), 1, 'A fourth sea tile would make a forbidden square.'];
    for (const i of blank) {
      const trial = a.slice();
      trial[i] = 1;
      const test = check(b, trial);
      if (test.message) return [i, 2, 'Land would fail here. ' + test.message];
      trial[i] = 2;
      const other = check(b, trial);
      if (other.message) return [i, 1, 'Water would fail here. ' + other.message];
    }
    for (const i of blank) {
      const x = i % b.w,
        y = Math.floor(i / b.w);
      if (
        b.roots.every((r) => Math.abs(x - (r % b.w)) + Math.abs(y - Math.floor(r / b.w)) >= b.clues[r])
      )
        return [i, 2, 'Even the shortest path to each lighthouse exceeds its size.'];
    }
    if (blank.length) {
      const i = blank.find((i) => b.adj[i].some((j) => a[j])) ?? blank[0];
      return [i, answer[i], 'Only this mark survives checking all possible island shapes.'];
    }
  }
  function shoals(u) {
    const { s, button, canvas, hotkeys, guide, say, score, metrics } = u;
    const { c, rect, text, line, dot, point, bg } = canvas(
      'Lighthouse charts. Paint land and sea. Select a numbered lighthouse to inspect its island.',
      640,
      554,
    );
    const white = '#fff5d6',
      gold = '#ffca6c',
      ink = '#162337',
      sand = '#f6ce7f',
      sea = '#155985',
      mint = '#75edc9',
      red = '#ff7776';
    const names = [
      'Pebble',
      'The Hook',
      'Salt Point',
      'Otter Rock',
      'Blue Cape',
      'Claw Bay',
      'Wren Cay',
      'Kelp Keys',
      'Old Pier',
      'Sail Sound',
      'Oyster',
      'Crab Pot',
      'East Wind',
      'Seal Shoal',
      'Narrows',
      'Fog Strait',
    ];
    let b, a, state, cell, ox, oy, focus, hint, answer, drag, hover;
    const history = () => s.logs[s.page];
    const loc = (i) => [ox + (i % b.w) * cell, oy + Math.floor(i / b.w) * cell];
    const name = (i) => 'ABCDEFG'[i % b.w] + (1 + Math.floor(i / b.w));
    const tools = ['Erase', 'Land', 'Sea'];
    function draw() {
      bg('#162337');
      text(names[s.page], 20, 25, 24, white, 'left');
      text(
        state.won ? 'Mapped!' : tools[s.tool] + ' brush',
        618,
        25,
        24,
        state.won ? mint : gold,
        'right',
      );
      if (focus >= 0) {
        const ratio = state.sizes[focus] + '/' + b.clues[focus];
        text(ratio, 320, 25, 24, mint);
      }
      const group = focus >= 0 ? flood(b, focus, (j) => a[j] === 1) : [];
      for (let i = 0; i < b.w; i++) text('ABCDEFG'[i], ox + (i + 0.5) * cell, oy - 17, 20, '#a5c2d6');
      for (let i = 0; i < b.h; i++) text(i + 1, ox - 19, oy + (i + 0.5) * cell, 20, '#a5c2d6');
      for (const i of b.cells) {
        const [x, y] = loc(i),
          cx = x + cell / 2,
          cy = y + cell / 2;
        const fill = a[i] === 2 ? sea : a[i] ? sand : '#34455f';
        rect(x + 1, y + 1, cell - 2, cell - 2, fill);
        if (a[i]) {
          if (i % b.w < b.w - 1 && a[i + 1] === a[i]) rect(x + cell - 2, y + 5, 4, cell - 10, fill);
          if (a[i + b.w] === a[i]) rect(x + 5, y + cell - 2, cell - 10, 4, fill);
        }
        if (b.clues[i]) {
          rect(cx - 16, cy - 15, 32, 36, white);
          rect(cx - 19, cy + 18, 38, 5, ink);
          rect(cx - 11, cy - 25, 22, 11, state.ready.includes(i) ? '#178772' : '#e55748');
          rect(cx - 17, cy - 18, 34, 4, ink);
          text(b.clues[i], cx, cy + 3, 28, ink);
        } else if (a[i] === 2) {
          for (let n = 0; n < 2; n++)
            for (let j = -3; j < 3; j++)
              line(
                cx + j * 6,
                cy + n * 10 - 6 + Math.sin(j * 1.4) * 3,
                cx + (j + 1) * 6,
                cy + n * 10 - 6 + Math.sin((j + 1) * 1.4) * 3,
                '#70c8ec',
                3,
              );
        } else if (a[i] === 1) {
          dot(cx - 7, cy + 4, 8, '#9f754b');
          dot(cx + 7, cy - 4, 6, '#bf8753');
        } else dot(cx, cy, 3, '#8ba1b5');
        const edge =
          hint?.[0] === i
            ? gold
            : state.bad.has(i)
              ? red
              : group.includes(i)
                ? '#098672'
                : hover === i
                  ? white
                  : null;
        if (edge)
          for (const d of [2, cell - 6]) {
            rect(x + 2, y + d, cell - 4, 4, edge);
            rect(x + d, y + 2, 4, cell - 4, edge);
          }
      }
    }
    function view(msg = '', n = 0) {
      state = check(b, a);
      if (state.won) s.won[s.page] = 1;
      metrics(
        ['Chart', s.page + 1 + '/16'],
        ['Islands', state.ready.length + '/' + b.roots.length],
        ['Unmarked', state.blank],
        ['Hints', s.help[s.page]],
      );
      brushes.forEach((btn, i) => {
        btn.textContent = (i === s.tool ? '✓ ' : '') + tools[i];
        btn.setAttribute('aria-pressed', i === s.tool);
      });
      undo.disabled = !history().length;
      coach.disabled = state.won;
      apply.disabled = !hint;
      say(
        msg ||
          state.message ||
          (state.won
            ? 'All lights connected by sea. Try the next chart.'
            : 'Each number counts its own island, including the lighthouse. Keep the sea connected with no 2 × 2 blocks.'),
      );
      draw();
      score(
        s.won.reduce((a, b) => a + b),
        n,
      );
    }
    function open() {
      b = charts[s.page];
      answer = solutions(b, [], 1)[0];
      const clean = [];
      a = replay(b, history(), clean);
      s.logs[s.page] = clean;
      cell = Math.min(108, Math.floor(466 / Math.max(b.w, b.h)));
      ox = (640 - b.w * cell) / 2;
      oy = 77 + (466 - b.h * cell) / 2;
      focus = hover = -1;
      hint = drag = null;
      view();
    }
    function paint(i, v) {
      if (i < 0 || b.clues[i] || a[i] === v) return;
      a[i] = v;
      const log = history();
      log.push(i * 3 + v);
      if (log.length > 350) s.logs[s.page] = a.flatMap((v, i) => (v && !b.clues[i] ? [i * 3 + v] : []));
      hint = null;
      focus = -1;
      view('', 1);
    }
    function select(v) {
      s.tool = v;
      view();
    }
    function advise() {
      if (state.won) return;
      hint = suggest(b, a, answer);
      focus = -1;
      s.help[s.page] = Math.min(999, s.help[s.page] + 1);
      view(name(hint[0]) + ' · ' + tools[hint[1]] + '. ' + hint[2]);
    }
    function use() {
      if (hint) paint(hint[0], hint[1]);
    }
    function back() {
      if (history().length) {
        history().pop();
        open();
      }
    }
    const page = (d) => () => {
      s.page = (s.page + d + 16) % 16;
      open();
    };
    const brushes = tools.map((label, i) => button(label, () => select(i))),
      undo = button('Undo', back),
      coach = button('Clue', advise),
      apply = button('Apply clue', use);
    button('Clear chart', () => {
      s.logs[s.page] = [];
      open();
    });
    button('Previous', page(-1));
    button('Next chart', page(1));
    function pos(e) {
      const [px, py] = point(e),
        x = Math.floor((px - ox) / cell),
        y = Math.floor((py - oy) / cell);
      return x < 0 || x >= b.w || y < 0 || y >= b.h ? -1 : x + b.w * y;
    }
    function begin(i, invert = false) {
      if (i < 0) return;
      if (b.clues[i]) {
        focus = i;
        hint = null;
        view(
          name(i) +
            ' has ' +
            state.sizes[i] +
            ' of ' +
            b.clues[i] +
            ' tiles. Its edges must stop at the sea.',
        );
        return;
      }
      const v = invert ? (s.tool === 2 ? 1 : 2) : s.tool;
      drag = a[i] === v ? 0 : v;
      paint(i, drag);
    }
    c.oncontextmenu = (e) => e.preventDefault();
    c.onpointerdown = (e) => {
      c.setPointerCapture?.(e.pointerId);
      drag = null;
      hover = pos(e);
      begin(hover, e.button === 2);
    };
    c.onpointermove = (e) => {
      if (drag !== null) paint(pos(e), drag);
    };
    c.onpointercancel = c.onpointerup = () => {
      drag = null;
    };
    function step(dx, dy) {
      if (hover < 0) hover = 0;
      else
        hover = ((Math.floor(hover / b.w) + dy + b.h) % b.h) * b.w + (((hover % b.w) + dx + b.w) % b.w);
      draw();
    }
    hotkeys({
      1: () => select(1),
      2: () => select(2),
      0: () => select(0),
      ArrowLeft: () => step(-1, 0),
      ArrowRight: () => step(1, 0),
      ArrowUp: () => step(0, -1),
      ArrowDown: () => step(0, 1),
      Enter: () => {
        begin(hover < 0 ? 0 : hover);
        drag = null;
      },
      h: advise,
      c: use,
      z: back,
      p: page(-1),
      n: page(1),
    });
    guide(
      'Paint every tile. Each island has exactly one lighthouse. Its number is the total land area. Islands may touch only at corners. The sea connects edge to edge without a solid 2 × 2 square. Tap a tower to count its land. Drag a brush, tap again to erase or right-click for the other brush. Keys 1/2/0 select land, sea or erase. Arrows and Enter paint. H gives a clue, C applies it, Z undoes and N/P switch charts.',
    );
    open();
  }
  if (typeof module !== 'undefined')
    module.exports = { shoals, charts, base, check, solutions, suggest, replay };
  else root.Cabinets.games.shoals = shoals;
})(globalThis);
