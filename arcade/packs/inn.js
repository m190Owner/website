(function (root) {
  'use strict';
  const ghosts = ['Ash', 'Bea', 'Cob', 'Dot', 'Elm', 'Fay', 'Gus', 'Hex', 'Ivy'];
  // Index by guest. Uppercase asks for a shared wall, lowercase asks for distance.
  function check(plan, clues) {
    const pos = Array.from({ length: 9 }, (_, i) => plan.indexOf(String(i)));
    return [...clues].map((c, i) => {
      const x = pos[i] % 3,
        y = Math.floor(pos[i] / 3);
      if (c === '^') return y === 0;
      if (c === 'v') return y === 2;
      if (c === '<') return x === 0;
      if (c === '>') return x === 2;
      if (c === '+') return x === 1 || y === 1;
      if (c === '*') return x !== 1 && y !== 1;
      if (c === '=') return y === 1;
      if (c === '|') return x === 1;
      const j = pos[c.toUpperCase().charCodeAt(0) - 65],
        dx = Math.abs(x - (j % 3)),
        dy = Math.abs(y - Math.floor(j / 3));
      return c === c.toLowerCase() ? dx + dy >= 3 : dx + dy === 1;
    });
  }
  function slide(p, m) {
    const a = [...p],
      row = m < 6,
      start = row ? Math.floor(m / 2) * 3 : Math.floor(m / 2) - 3,
      step = row ? 1 : 3;
    for (let i = 0; i < 3; i++) a[start + i * step] = p[start + ((i + (m % 2 ? 2 : 1)) % 3) * step];
    return a.join('');
  }

  const nights = [
    ['First fog', 'BvFg|eh+<', '467302815', 2, '846702315'],
    ['Blue moon', 'EDvvCe<i^', '380451627', 3, '580614732'],
    ['Tea time', 'H>igBvbgB', '736041825', 3, '073241658'],
    ['Bone ball', 'vdDaF>>bd', '218436057', 4, '723845016'],
    ['Old flame', 'Cd<^ADAeb', '658032174', 4, '835204761'],
    ['Firefly', '^G<fh=hid', '210436578', 5, '703516284'],
    ['Cat eyes', 'ifvfBgA>h', '350721864', 5, '360147825'],
    ['Cold tea', 'fahc>HavG', '287413506', 6, '162584730'],
    ['Ink stain', 'd<FgidHv*', '107548632', 6, '850126347'],
    ['King tide', 'eEaG^>cde', '682507431', 6, '342615078'],
    ['Bell toll', 'F|=hA>E^H', '016843572', 7, '875210364'],
    ['Last call', 'E|bif|Iv>', '085271436', 7, '352068417'],
    ['Daybreak', '<GfgfaHev', '635824710', 8, '027416385'],
  ];
  function request(c) {
    const notes = {
      '^': 'Top floor',
      v: 'Ground floor',
      '<': 'West rooms',
      '>': 'East rooms',
      '+': 'No corners',
      '*': 'Any corner',
      '=': 'Middle floor',
      '|': 'Center column',
    };
    if (notes[c]) return notes[c];
    const id = c.toUpperCase().charCodeAt(0) - 65;
    return (c === c.toLowerCase() ? 'Far from ' : 'Touch ') + ghosts[id];
  }
  function replay(k, log) {
    const [, rules, initial] = nights[k];
    let p = initial;
    for (const ch of log) {
      if (check(p, rules).every(Boolean)) break;
      p = slide(p, parseInt(ch, 12));
    }
    return p;
  }
  // Each half of a shortest route needs at most four shifts on this 3x3 board.
  function half(initial, reverse) {
    const q = [initial],
      seen = new Map([[initial, '']]);
    for (const p of q) {
      const path = seen.get(p);
      if (path.length >= 4) break;
      for (let i = 0; i < 12; i++) {
        const s = slide(p, i);
        if (seen.has(s)) continue;
        seen.set(s, reverse ? (i ^ 1).toString(12) + path : path + i.toString(12));
        q.push(s);
      }
    }
    return seen;
  }
  function route(p, end) {
    const left = half(p, false),
      right = half(end, true);
    let best;
    for (const [v, path] of left) {
      if (!right.has(v)) continue;
      const solution = path + right.get(v);
      if (best === undefined || solution.length < best.length) best = solution;
    }
    return best;
  }

  function inn({ s, score, metrics, guide, button, canvas, hotkeys, say }) {
    const { c, bg, rect, text, line, dot, point } = canvas(
      'Move rows or columns of a haunted hotel using the arrows. Tap any ghost to inspect their request.',
      730,
      498,
    );
    const pink = '#ff94a8',
      mint = '#a4fbc1',
      gold = '#ffda74',
      grey = '#b1a4d7',
      ink = '#1b1430',
      white = '#fff6df';
    const colors = [
      '#ff9886',
      '#9decff',
      '#f4baff',
      '#e2e689',
      '#8aedc4',
      '#ffcf74',
      '#c0adff',
      '#ff96cd',
      '#b3d6ff',
    ];
    let k,
      name,
      rules,
      p,
      limit,
      target,
      log,
      lit,
      won,
      selected = -1,
      mark = -1,
      note = '';
    function xy(i) {
      return [104 + 118 * (i % 3), 120 + 119 * Math.floor(i / 3)];
    }
    function btn(i) {
      const [x, y] = xy(i >> 1);
      return i < 6 ? [i % 2 ? 417 : 27, 120 + 119 * (i >> 1)] : [x, i % 2 ? 453 : 34];
    }
    function ghost(x, y, i) {
      const hue = colors[i],
        smile = lit[i];
      dot(x, y - 7, 24, hue);
      rect(x - 24, y - 7, 48, 26, hue);
      for (let j = -1; j <= 1; j++) dot(x + j * 16, y + 17, 8, hue);
      for (const d of [-1, 1]) {
        const a = x + 10 * d;
        dot(a, y - 8, 6, white);
        dot(a, y - 6, 4, ink);
      }
      if (smile) {
        line(x - 6, y + 3, x, y + 7, ink, 3);
        line(x, y + 7, x + 6, y + 3, ink, 3);
      } else dot(x, y + 6, 5, ink);
    }
    function paint() {
      bg('#17132e');
      for (let i = 0; i < 12; i++) {
        const [x, y] = btn(i);
        rect(x - 25, y - 25, 50, 50, i === mark ? gold : '#43375e');
        text(i < 6 ? (i % 2 ? '→' : '←') : i % 2 ? '↓' : '↑', x, y, 32, i === mark ? ink : white);
      }
      for (let j = 0; j < 9; j++) {
        const i = +p[j],
          [x, y] = xy(j);
        const hue = lit[i] ? mint : pink;
        rect(x - 52, y - 54, 104, 109, i === selected ? gold : '#59457e');
        rect(x - 48, y - 50, 96, 101, lit[i] ? '#214454' : '#3e2d53');
        rect(x - 36, y - 42, 72, 66, '#211c3d');
        line(x, y - 42, x, y + 23, '#76619a', 4);
        ghost(x, y - 9, i);
        text(ghosts[i], x - 10, y + 34, 24, white);
        text(lit[i] ? '✓' : '!', x + 31, y + 32, 22, hue);
      }
      rect(447, 0, 283, 498, '#2c2246');
      text('GUEST BOOK', 589, 26, 24, gold);
      for (let i = 0; i < 9; i++) {
        const y = 74 + i * 46;
        rect(452, y - 21, 272, 42, selected === i ? '#554566' : i % 2 ? '#2c2246' : '#372c52');
        text(ghosts[i], 458, y, 22, colors[i], 'left');
        text(request(rules[i]), 517, y, 21, lit[i] ? mint : white, 'left');
        text(lit[i] ? '✓' : '!', 708, y, 21, lit[i] ? mint : pink);
      }
      text(s.best[k] ? 'Best ' + s.best[k] + ' shifts' : 'All nine must agree', 589, 480, 20, grey);
    }
    function update(action = 0) {
      lit = check(p, rules);
      won = lit.every(Boolean);
      if (won && (!s.best[k] || log.length < s.best[k])) s.best[k] = log.length;
      const count = s.best.filter(Boolean).length;
      metrics(
        [k + 1 + '/13', name],
        ['Happy', lit.filter(Boolean).length + '/9'],
        ['Shifts', log.length],
        ['Par', limit],
      );
      undo.disabled = reset.disabled = !log.length;
      hint.disabled = won;
      say(
        won
          ? (log.length === limit ? 'Gold! ' : '') + 'All asleep. ' + count + '/13 nights complete.'
          : log.length >= 150
            ? 'Shift limit reached. Undo or restart.'
            : note ||
              'Tap an edge arrow to shift three guests. Touch means one step away. Far means three or more steps.',
      );
      paint();
      score(count, action);
    }
    function load() {
      k = s.page;
      [name, rules, , limit, target] = nights[k];
      log = s.logs[k];
      p = replay(k, log);
      note = '';
      selected = mark = -1;
      update();
    }
    function slideRoom(i) {
      if (won || log.length >= 150) return;
      p = slide(p, i);
      s.logs[k] = log += i.toString(12);
      selected = mark = -1;
      note = '';
      update(1);
    }
    function inspect(i) {
      selected = i;
      mark = -1;
      const desc = request(rules[i]);
      note =
        ghosts[i] +
        ' · ' +
        desc +
        '. ' +
        (desc.startsWith('Far')
          ? 'At least three steps, counting only up, down, left or right.'
          : desc.startsWith('Touch')
            ? 'Directly beside, above or below.'
            : desc === 'West rooms'
              ? 'Left column.'
              : desc === 'East rooms'
                ? 'Right column.'
                : 'Find the matching room.') +
        ' ' +
        (lit[i] ? 'Happy.' : 'Still awake.');
      update();
    }
    function help() {
      if (won) return;
      const path = route(p, target);
      mark = parseInt(path[0], 12);
      note =
        path.length === 1
          ? 'One shift left. Try the gold arrow.'
          : 'One shortest route takes ' + path.length + ' more shifts. Try the gold arrow.';
      update();
    }
    function page(d) {
      s.page = (k + 13 + d) % 13;
      load();
    }
    function back() {
      s.logs[k] = log.slice(0, -1);
      load();
    }
    const undo = button('Undo', back),
      hint = button('Hint', help),
      reset = button('Retry', () => {
        s.logs[k] = '';
        load();
      });
    button('‹ Night', () => page(-1));
    button('Night ›', () => page(1));
    const keys = { z: back, h: help, ArrowLeft: () => page(-1), ArrowRight: () => page(1) };
    [...'qawsedrftgyu'].forEach((ch, i) => (keys[ch] = () => slideRoom(i)));
    hotkeys(keys);
    c.onpointerdown = (e) => {
      const [x, y] = point(e);
      if (x >= 447) {
        const i = Math.round((y - 74) / 46);
        if (i >= 0 && i < 9) inspect(i);
        return;
      }
      for (let i = 0; i < 12; i++) {
        const [u, v] = btn(i);
        if (Math.abs(x - u) < 32 && Math.abs(y - v) < 32) return slideRoom(i);
      }
      for (let i = 0; i < 9; i++) {
        const [u, v] = xy(i);
        if (Math.abs(x - u) < 55 && Math.abs(y - v) < 56) return inspect(+p[i]);
      }
    };
    guide(
      'Settle all nine ghosts at once. Rows and columns wrap when shifted. Measure distance inside the hotel without wrapping or diagonals. Tap a guest for details. Q/A, W/S, E/D shift rows left/right. R/F, T/G, Y/U shift columns up/down. Z undoes, H hints. Arrow keys change nights.',
    );
    load();
  }
  if (typeof module !== 'undefined')
    module.exports = { inn, slide, check, replay, route, nights, request };
  else root.Cabinets.games.inn = inn;
})(globalThis);
