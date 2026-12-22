(function (root) {
  'use strict';
  const layouts = [
    '211200020121',
    '220122110010',
    '210021221010',
    '111200210022',
    '23111002232332001031',
    '33321012300130011222',
    '01331332232211000102',
    '00023031021223233111',
    '004334003123202421443112014231',
    '103340401014222021143331342420',
    '333001022440201413203214144132',
    '423014443023320143311221210400',
    '501514245413452034223203011415542300135320',
    '452214410503341331132255505310032044215204',
    '534251050040121025340432322545233101144153',
    '142220414034312423530035311404500225551135',
  ];
  function pairs(n) {
    const list = [];
    for (let a = 0; a < n; a++) for (let b = a; b < n; b++) list.push(a * 10 + b);
    return list;
  }
  function board(digits) {
    const h = Math.round(Math.sqrt(digits.length)),
      w = h + 1,
      edges = [],
      cells = [...digits].map(Number);
    for (let a = 0; a < cells.length; a++) {
      for (const b of [a + 1, a + w]) {
        if (b >= cells.length || (b === a + 1 && b % w === 0)) continue;
        const pair = Math.min(cells[a], cells[b]) * 10 + Math.max(cells[a], cells[b]);
        edges.push({ a, b, pair });
      }
    }
    return { edges, cells, h, w, all: pairs(h) };
  }
  function used(l, moves) {
    const busy = new Set(),
      spent = new Set(),
      clean = [];
    for (const i of moves) {
      const e = l.edges[i];
      if (!e || busy.has(e.a) || busy.has(e.b) || spent.has(e.pair)) continue;
      busy.add(e.a);
      busy.add(e.b);
      spent.add(e.pair);
      clean.push(i);
    }
    const free = l.edges.flatMap(({ a, b, pair }, j) =>
      busy.has(a) || busy.has(b) || spent.has(pair) ? [] : [j],
    );
    return { clean, free, busy, spent, done: spent.size === l.all.length };
  }
  // Exact cover: choose the unpaired cell or missing domino with fewest placements.
  function branch(l, u) {
    let best;
    function consider(kind, label, options) {
      if (!best || options.length < best.options.length) best = { kind, label, options };
    }
    for (let i = 0; i < l.cells.length; i++)
      if (!u.busy.has(i))
        consider(
          'cell',
          i,
          u.free.filter((j) => l.edges[j].a === i || l.edges[j].b === i),
        );
    for (const p of l.all)
      if (!u.spent.has(p))
        consider(
          'pair',
          p,
          u.free.filter((j) => l.edges[j].pair === p),
        );
    return best;
  }
  function solve(l, moves = [], limit = 2) {
    const out = [];
    function visit(v) {
      const u = used(l, v);
      if (u.clean.length !== v.length) return;
      if (u.done) {
        out.push(v);
        return;
      }
      for (const i of branch(l, u).options) {
        visit(v.concat(i));
        if (out.length >= limit) return;
      }
    }
    visit(moves);
    return out;
  }
  function dominoes(u) {
    const { s, metrics, button, canvas, guide, say, score, hotkeys } = u;
    const { rect, text, dot, line, point, c, bg } = canvas(
      'Domino board. Tap neighboring squares to join them. Select a tile in the rack to see where it fits.',
      760,
      496,
    );
    const ink = '#18263a',
      cream = '#fff2c9',
      gold = '#ffd46b',
      mint = '#89ffda',
      pink = '#ff8390',
      slate = '#364d60';
    let l,
      v,
      d,
      x0,
      y0,
      selected = -1,
      cursor = 0,
      filter = -1,
      highlight = -1,
      answer;
    const moves = () => s.moves[s.page],
      history = () => s.history[s.page];
    const x = (i) => x0 + ((i % l.w) + 0.5) * d,
      y = (i) => y0 + (Math.floor(i / l.w) + 0.5) * d;
    const pair = (p) => Math.floor(p / 10) + '·' + (p % 10),
      cell = (i) => 'ABCDEFG'[i % l.w] + (1 + Math.floor(i / l.w));
    const sides = (j) => [l.edges[j].a, l.edges[j].b];
    function draw() {
      bg('#1a2a42');
      rect(8, 8, 488, 480, '#122033');
      for (let i = 0; i < l.cells.length; i++) {
        const possible =
          selected >= 0 && v.free.some((j) => sides(j).includes(selected) && sides(j).includes(i));
        if (v.busy.has(i)) continue;
        const on = possible || i === selected || i === cursor;
        rect(
          x(i) - d / 2 + 3,
          y(i) - d / 2 + 3,
          d - 6,
          d - 6,
          on ? (i === selected ? gold : mint) : slate,
        );
        rect(x(i) - d / 2 + 7, y(i) - d / 2 + 7, d - 14, d - 14, ink);
      }
      for (const j of moves()) {
        const [a, b] = sides(j),
          h = a + 1 === b,
          hot = highlight === j;
        const color = hot ? pink : l.edges[j].pair === filter ? gold : cream;
        rect(x(a) - d / 2 + 4, y(a) - d / 2 + 4, (h ? 2 : 1) * d - 8, (h ? 1 : 2) * d - 8, color);
        const cx = (x(a) + x(b)) / 2,
          cy = (y(a) + y(b)) / 2;
        line(
          cx - (h ? 0 : d * 0.32),
          cy - (h ? d * 0.32 : 0),
          cx + (h ? 0 : d * 0.32),
          cy + (h ? d * 0.32 : 0),
          '#a48664',
          3,
        );
      }
      for (const j of v.free) {
        const [a, b] = sides(j);
        if (highlight === j || filter === l.edges[j].pair) {
          line(x(a), y(a), x(b), y(b), highlight === j ? gold : mint, 9);
          for (const h of [a, b]) dot(x(h), y(h), d * 0.27, ink);
        }
      }
      l.cells.forEach((value, i) => {
        const cx = x(i),
          cy = y(i),
          color = v.busy.has(i) ? ink : i === selected ? gold : cream;
        if (s.pips) {
          const marks = [[], [4], [0, 8], [0, 4, 8], [0, 2, 6, 8], [0, 2, 4, 6, 8]][value];
          for (const j of marks)
            dot(
              cx + ((j % 3) - 1) * d * 0.21,
              cy + (Math.floor(j / 3) - 1) * d * 0.21,
              d * 0.074,
              color,
            );
          if (!value) text('0', cx, cy, 24, color);
        } else text(value, cx, cy, Math.round(d * 0.45), color);
        if (i === cursor)
          line(
            cx - d * 0.22,
            cy + d * 0.35,
            cx + d * 0.22,
            cy + d * 0.35,
            v.busy.has(i) ? ink : mint,
            4,
          );
      });
      rect(504, 8, 248, 480, ink);
      text('TILE RACK', 628, 37, 25, gold);
      l.all.forEach((p, i) => {
        const cx = 552 + (i % 3) * 76,
          cy = 86 + Math.floor(i / 3) * 54;
        rect(cx - 34, cy - 22, 68, 44, filter === p ? gold : v.spent.has(p) ? '#2d5a59' : slate);
        text(pair(p), cx, cy, 24, filter === p ? ink : v.spent.has(p) ? mint : cream);
        if (v.spent.has(p)) line(cx - 23, cy + 15, cx + 23, cy + 15, filter === p ? ink : mint, 3);
      });
      text(
        v.done
          ? 'COMPLETE'
          : filter >= 0
            ? 'Tile ' + pair(filter)
            : selected >= 0
              ? 'Start ' + cell(selected)
              : 'Tap a pair',
        628,
        458,
        23,
        v.done ? mint : gold,
      );
    }
    function view(msg, n = 0) {
      v = used(l, moves());
      const medal = v.done ? (s.help[s.page] ? 1 : 2) : 0;
      s.best[s.page] = Math.max(medal, s.best[s.page]);
      metrics(
        ['Tray', s.page + 1 + '/16'],
        ['Placed', moves().length + '/' + l.all.length],
        ['Clues', s.help[s.page]],
        ['Best', ['—', 'Silver', 'Gold'][s.best[s.page]]],
      );
      undo.disabled = !history().length;
      hint.disabled = v.done;
      style.textContent = s.pips ? 'Numbers' : 'Pips';
      say(
        msg ||
          (v.done
            ? 'Set complete! Every domino appears exactly once.'
            : v.free.length === 0
              ? 'No free pair fits. Remove a tile or undo.'
              : selected >= 0
                ? 'Choose a highlighted neighbor to join ' + cell(selected) + '.'
                : 'Tap two neighbors. Tap a placed domino to lift it. Filter by a tile in the rack.'),
      );
      score(s.best.filter(Boolean).length, n);
      draw();
    }
    function clear() {
      selected = filter = highlight = -1;
    }
    function load() {
      l = board(layouts[s.page]);
      answer = solve(l)[0];
      d = 470 / l.w;
      x0 = 17;
      y0 = 248 - (l.h * d) / 2;
      s.moves[s.page] = used(l, moves()).clean;
      cursor = 0;
      clear();
      view();
    }
    function flip(j, remember = true) {
      const k = moves().indexOf(j);
      if (k < 0 && !v.free.includes(j)) return;
      if (remember) {
        history().push(j);
        if (history().length > 120) history().shift();
      }
      if (k >= 0) moves().splice(k, 1);
      else moves().push(j);
      clear();
      view('', Number(remember));
    }
    function choose(i) {
      if (i < 0 || i >= l.cells.length) return;
      cursor = i;
      highlight = filter = -1;
      const placed = moves().find((j) => sides(j).includes(i));
      if (placed !== undefined) return flip(placed);
      if (selected === i) {
        clear();
        return view();
      }
      if (selected >= 0) {
        const j = l.edges.findIndex(
          ({ a, b }) => a === Math.min(selected, i) && b === Math.max(selected, i),
        );
        if (j >= 0) {
          if (!v.free.includes(j))
            return view('Domino ' + pair(l.edges[j].pair) + ' is already on the board.');
          return flip(j);
        }
      }
      selected = i;
      view();
    }
    function clue() {
      if (v.done) return;
      clear();
      s.help[s.page] = Math.min(99, s.help[s.page] + 1);
      const wrong = moves().find((j) => !answer.includes(j));
      if (wrong !== undefined) {
        highlight = wrong;
        return view('Lift the pink domino. With it in place the remaining set cannot fit.');
      }
      const a = branch(l, v);
      highlight = a.options.find((j) => answer.includes(j));
      const [i, j] = sides(highlight),
        why =
          a.options.length > 1
            ? 'Other choices here block a later pair.'
            : a.kind === 'cell'
              ? cell(a.label) + ' has just one neighbor left.'
              : 'Only one place fits ' + pair(a.label) + '.';
      view(why + ' Join ' + cell(i) + ' and ' + cell(j) + '.');
    }
    function rack(j) {
      if (j < 0 || j >= l.all.length) return;
      const p = l.all[j],
        on = p !== filter;
      clear();
      if (!on) return view();
      filter = p;
      const n = v.free.filter((i) => l.edges[i].pair === p).length;
      view(
        'Tile ' +
          pair(p) +
          (v.spent.has(p)
            ? ' is already down.'
            : ' has ' + n + ' possible ' + (n === 1 ? 'spot.' : 'spots.')),
      );
    }
    function back() {
      if (history().length) flip(history().pop(), false);
    }
    const page = (j) => () => {
      s.page = (s.page + j + 16) % 16;
      load();
    };
    const arrow = (dx, dy) => () => {
      cursor = (cursor + dy * l.w + l.cells.length) % l.cells.length;
      if (dx) cursor = cursor - (cursor % l.w) + (((cursor % l.w) + dx + l.w) % l.w);
      view();
    };
    function toggle() {
      s.pips = !s.pips;
      view();
    }
    const undo = button('Undo', back),
      hint = button('Clue', clue),
      style = button('', toggle);
    button('Clear tray', () => {
      s.history[s.page] = [];
      s.moves[s.page] = [];
      s.help[s.page] = 0;
      load();
    });
    button('Previous', page(-1));
    button('Next tray', page(1));
    hotkeys({
      ArrowLeft: arrow(-1, 0),
      ArrowRight: arrow(1, 0),
      ArrowUp: arrow(0, -1),
      ArrowDown: arrow(0, 1),
      x: () => choose(cursor),
      h: clue,
      z: back,
      m: toggle,
      n: page(1),
      p: page(-1),
    });
    c.onpointerdown = (e) => {
      const [px, py] = point(e);
      if (px >= x0 && px < x0 + l.w * d && py >= y0 && py < y0 + l.h * d)
        return choose(Math.floor((px - x0) / d) + l.w * Math.floor((py - y0) / d));
      if (px > 514 && px < 742 && py >= 59 && py < 437)
        rack(Math.floor((px - 514) / 76) + Math.floor((py - 59) / 54) * 3);
    };
    guide(
      'Rebuild the full domino set. Join matching numbers from the rack in horizontal or vertical pairs. Each tile can be used once in either order. The rack highlights possible placements and underlines used tiles. Gold requires no clues. Tap squares or use arrows and X. H explains a deduction, Z undoes, M changes the display, N/P change trays.',
    );
    load();
  }
  if (typeof module !== 'undefined')
    module.exports = { dominoes, board, layouts, pairs, used, branch, solve };
  else root.Cabinets.games.dominoes = dominoes;
})(globalThis);
