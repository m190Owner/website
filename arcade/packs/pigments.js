(function (root) {
  'use strict';
  const maps = [
    [['BBBB', 'CBBB', 'CDDD', 'AEDD'], [6, 8, 2], '00002'],
    [['ACCC', 'BEEC', 'DDCC', 'DDCC'], [9, 4, 3], '00003'],
    [['FBCA', 'DBBA', 'DDEE', 'DDEE'], [3, 7, 6], '003000'],
    [['DDAE', 'GCAB', 'GCBB', 'GCBF'], [5, 5, 6], '1000000'],
    [['FFHHH', 'FFHHH', 'FFGGG', 'AEGGB', 'ADCCB'], [9, 7, 9], '00000300'],
    [['CCGGG', 'CCHGG', 'EHHGG', 'EEHAA', 'BDHFA'], [4, 11, 5, 5], '14000000'],
    [['IIIII', 'GGIII', 'FBBEA', 'DBCCA', 'DHCCC'], [5, 6, 4, 10], '000000000'],
    [['AGGII', 'AGGII', 'JFEII', 'CFDIB', 'CHDBB'], [5, 7, 5, 8], '1000000000'],
    [['IIIFFF', 'BBIAAF', 'BBEAAF', 'DKKAAG', 'DCKKGG', 'HCCJGG'], [11, 8, 12, 5], '00300000000'],
    [['AAAHGG', 'IIHHFF', 'ILLLFF', 'IILDDK', 'EJDDDK', 'JJBCKK'], [12, 9, 10, 5], '000000000041'],
    [['AAKDHH', 'LKKDHH', 'LLKBJI', 'LEEJJI', 'LEEJCF', 'GEECCF'], [15, 8, 11, 2], '000000000000'],
    [['IMMMHH', 'AMMMBH', 'AKMBBH', 'JJJBBB', 'FGDDCL', 'EGGDCL'], [11, 10, 13, 2], '0000040202000'],
    [
      ['BBDDKKK', 'ADDDDKK', 'AAAFIIK', 'AAAFHKK', 'MGGGGCL', 'EJGGNNL', 'EJJJNNN'],
      [9, 18, 16, 6],
      '00000230400000',
    ],
    [
      ['JJJDCCC', 'JDDDIII', 'EDDAAKI', 'OODFAKK', 'OOOFMHK', 'BOLGMHK', 'BNLLMMK'],
      [15, 16, 11, 7],
      '000000000300000',
    ],
    [
      ['LMMMMII', 'LDHMMII', 'LDDNBBO', 'KKKNBAO', 'JKKKFGG', 'JJECGGG', 'JJECCCG'],
      [16, 17, 14, 2],
      '000000000000000',
    ],
    [
      ['LIAFOOO', 'GIBFOOO', 'GGBBBOO', 'GGNNJJJ', 'GGNDDDJ', 'CCMHEJJ', 'PPMEEKK'],
      [17, 8, 12, 12],
      '0000000000400040',
    ],
  ];
  const names = [
    'Flint',
    'Bayou',
    'Pearl',
    'Raven',
    'Highland',
    'Thistle',
    'Copper',
    'Alpine',
    'Delta',
    'Mirror',
    'Quartz',
    'Fjord',
    'Cobalt',
    'Lagoon',
    'Garnet',
    'Saffron',
  ];
  function atlas(k) {
    const [rows, ink, locks] = maps[k];
    return chart(rows, ink, locks.split('').map(Number));
  }
  // Countries sharing a full tile edge cannot share a dye. Each tile spends one unit.
  function chart(rows, ink, givens) {
    const side = rows.length,
      cells = rows
        .join('')
        .split('')
        .map((a) => a.charCodeAt(0) - 65),
      n = Math.max(...cells) + 1;
    const land = Array.from({ length: n }, (_, i) => cells.flatMap((r, j) => (r === i ? [j] : [])));
    const links = land.map(() => new Set());
    cells.forEach((r, i) => {
      for (const j of [i + side, ...(i % side === side - 1 ? [] : [i + 1])]) {
        const q = cells[j];
        if (q !== undefined && q !== r) {
          links[r].add(q);
          links[q].add(r);
        }
      }
    });
    return { side, cells, land, links, ink, givens, n };
  }
  function check(l, b) {
    const left = l.ink.slice(),
      bad = new Set();
    b.forEach((v, i) => {
      if (v) {
        left[v - 1] -= l.land[i].length;
        for (const j of l.links[i]) if (b[j] === v) bad.add(i);
      }
    });
    return { left, bad, won: !bad.size && left.every((n) => n === 0) && !b.includes(0) };
  }
  function solutions(l, b, limit = 2) {
    const out = [],
      work = b.slice(),
      { left, bad } = check(l, b);
    if (bad.size || left.some((x) => x < 0)) return out;
    function visit() {
      let at = -1,
        opts;
      for (let i = 0; i < work.length; i++) {
        if (work[i]) continue;
        const ok = left.flatMap((v, j) =>
          v >= l.land[i].length && ![...l.links[i]].some((q) => work[q] === j + 1) ? [j + 1] : [],
        );
        if (!ok.length) return;
        if (at === -1 || ok.length < opts.length) {
          at = i;
          opts = ok;
        }
      }
      if (at === -1) {
        out.push(work.slice());
        return;
      }
      for (const v of opts) {
        work[at] = v;
        left[v - 1] -= l.land[at].length;
        visit();
        left[v - 1] += l.land[at].length;
        work[at] = 0;
        if (out.length >= limit) return;
      }
    }
    visit();
    return out;
  }

  function restore(l, tiles) {
    const b = l.givens.map((v, i) => v || ((tiles[i] & 7) <= l.ink.length ? tiles[i] & 7 : 0));
    const notes = l.givens.map((_, i) => tiles[i] >> 3);
    return { b, notes };
  }
  // Test each pencil candidate against local boundaries and remaining dye.
  function options(l, b, i) {
    return l.ink.flatMap((_, j) => {
      const w = b.slice();
      w[i] = j + 1;
      const r = check(l, w);
      return r.left[j] < 0 || r.bad.has(i) ? [] : [j + 1];
    });
  }
  function pigments(u) {
    const { s, metrics, button, say, score, hotkeys, canvas, guide } = u;
    const { rect, text, dot, line, point, c, bg } = canvas(
      'Dye map. Choose a number and tap a region. Arrow keys select and X paints.',
      724,
      494,
    );
    const dyes = ['#ede2bb', '#ff8875', '#75d5ff', '#ffcf56', '#92da90'],
      symbols = ['', '●', '▲', '■', '✦'],
      labels = ['Erase', 'Coral', 'Sea', 'Sun', 'Leaf'];
    const ink = '#211f3b',
      white = '#fff4e3',
      gold = '#ffdc73',
      mint = '#91f3cc';
    let l,
      b,
      notes,
      focus,
      r,
      answer,
      brush = 1;
    const tiles = () => s.tiles[s.page],
      history = () => s.history[s.page];
    const letter = (i) => String.fromCharCode(i + 65);
    const x0 = 18,
      y0 = 26;
    function draw() {
      bg('#201d37');
      const d = 442 / l.side;
      rect(10, 18, 458, 458, '#c19256');
      rect(14, 22, 450, 450, ink);
      for (let i = 0; i < l.cells.length; i++) {
        const region = l.cells[i],
          x = x0 + (i % l.side) * d,
          y = y0 + Math.floor(i / l.side) * d;
        rect(x, y, d + 1, d + 1, dyes[b[region]]);
        for (let j = 0; j < d; j += 9) line(x + j, y, x + j, y + d, '#3b1f3210', 2);
        rect(x + 2, y + 2, d - 4, d - 4, '#fff8db1c');
        if (region === focus) rect(x + 1, y + 1, d - 2, d - 2, '#ffffff50');
      }
      for (let i = 0; i < l.cells.length; i++) {
        const v = l.cells[i],
          x = x0 + (i % l.side) * d,
          y = y0 + Math.floor(i / l.side) * d;
        const box = [
          [i - l.side, x, y, x + d, y],
          [i + l.side, x, y + d, x + d, y + d],
          [i % l.side ? i - 1 : -1, x, y, x, y + d],
          [(i + 1) % l.side ? i + 1 : -1, x + d, y, x + d, y + d],
        ];
        for (const [a, x1, y1, x2, y2] of box) {
          const other = l.cells[a];
          if (other === v) continue;
          const clash = b[v] && b[other] === b[v],
            hot = v === focus || other === focus;
          line(x1, y1, x2, y2, ink, hot ? 9 : 5);
          if (clash || hot) line(x1, y1, x2, y2, clash ? '#e42a55' : white, 4);
        }
      }
      l.land.forEach((cells, i) => {
        const idx = cells[Math.floor((cells.length - 1) / 2)],
          x = x0 + ((idx % l.side) + 0.5) * d,
          y = y0 + (Math.floor(idx / l.side) + 0.5) * d;
        const mark = l.givens[i] ? '◆' : r.bad.has(i) ? '!' : symbols[b[i]];
        if (b[i] || notes[i]) {
          text(letter(i) + cells.length, x, y - 10, 23, ink);
          if (b[i]) text(mark + (l.givens[i] ? symbols[b[i]] : ''), x, y + 13, 21, ink);
          else
            for (let j = 0; j < 4; j++)
              if ((notes[i] >> j) & 1) {
                dot(x - 19 + j * 13, y + 13, 7, ink);
                dot(x - 19 + j * 13, y + 13, 5, dyes[1 + j]);
              }
        } else text(letter(i) + cells.length, x, y, 24, ink);
      });
      text(names[s.page], 593, 34, 28, white);
      text('DYE LEFT', 593, 76, 21, gold);
      l.ink.forEach((total, j) => {
        const y = 102 + 62 * j,
          v = j + 1;
        rect(482, y, 225, 56, brush === v ? white : '#393554');
        rect(487, y + 5, 215, 46, dyes[v]);
        text(symbols[v] + ' ' + labels[v], 497, y + 28, 21, ink, 'left');
        text(r.left[j] + '/' + total, 694, y + 28, 23, r.left[j] < 0 ? '#9c1436' : ink, 'right');
      });
      text(r.won ? 'SEALED' : s.pencil ? 'PENCIL' : labels[brush].toUpperCase(), 595, 370, 23, mint);
      text('Area ' + letter(focus) + ' = ' + l.land[focus].length, 595, 410, 23, white);
      const choices = options(l, b, focus);
      text(
        l.givens[focus]
          ? 'Fixed dye'
          : choices.length
            ? choices.map((j) => symbols[j]).join(' ')
            : 'No fit',
        595,
        450,
        24,
        gold,
      );
    }
    function view(msg, n = 0) {
      ({ b, notes } = restore(l, tiles()));
      r = check(l, b);
      if (r.won) s.done[s.page] = 1;
      metrics(
        ['Map', s.page + 1 + '/16'],
        ['Painted', b.filter(Boolean).length + '/' + l.n],
        ['Clashes', r.bad.size],
        ['Seals', s.done.reduce((a, v) => a + v)],
      );
      colors.forEach((btn, j) => {
        btn.hidden = j > l.ink.length;
        btn.textContent = (j === brush ? '✓ ' : '') + labels[j];
      });
      pencil.textContent = s.pencil ? 'Paint mode' : 'Pencil mode';
      undo.disabled = !history().length;
      hint.disabled = r.won;
      say(
        msg ||
          (r.won
            ? 'Map sealed. Every border is clear and every pot is empty.'
            : r.bad.size
              ? 'The red border separates two regions of the same color.'
              : r.left.some((x) => x < 0)
                ? 'Over budget. Change a region using the overspent color.'
                : s.pencil
                  ? 'Tap an empty region to toggle a possible dye.'
                  : 'Each region costs its printed number. Diamonds are fixed. Tap a dye and a region.'),
      );
      draw();
      score(
        s.done.reduce((a, v) => a + v),
        n,
      );
    }
    function load() {
      l = atlas(s.page);
      answer = solutions(l, l.givens, 1)[0];
      focus = l.givens.findIndex((v) => !v);
      if (brush > l.ink.length) brush = 1;
      view();
    }
    function paint(i) {
      focus = i;
      if (l.givens[i]) return view(letter(i) + ' has a fixed dye. The number is its area.');
      const old = tiles()[i];
      if (s.pencil && brush && b[i]) return view('Erase the paint first or switch to paint mode.');
      const next = !brush ? 0 : s.pencil ? old ^ (1 << (brush + 2)) : (old & 120) | brush;
      if (old === next) return view();
      history().push(i * 128 + old);
      if (history().length > 128) history().shift();
      tiles()[i] = next;
      view('', 1);
    }
    function back() {
      if (!history().length) return;
      const entry = history().pop();
      focus = entry >> 7;
      tiles()[focus] = entry & 127;
      view();
    }
    function inspect() {
      if (r.won) return;
      const wrong = b.findIndex((v, i) => v && v !== answer[i]);
      if (wrong >= 0) {
        focus = wrong;
        return view(
          'Region ' + letter(focus) + ' prevents a complete map. Try another dye or erase it.',
        );
      }
      const empty = b.flatMap((v, i) => (v ? [] : [i]));
      focus = empty.sort((i, j) => options(l, b, i).length - options(l, b, j).length)[0];
      brush = answer[focus];
      s.pencil = false;
      view(
        'Try ' +
          labels[brush] +
          ' on ' +
          letter(focus) +
          '. ' +
          (options(l, b, focus).length === 1
            ? 'Only this dye fits the budget and neighbors.'
            : 'Other dyes leave no solution for the remaining regions.') +
          ' Press X to paint.',
      );
    }
    function reset() {
      for (let j = 0; j < l.n; j++)
        if (tiles()[j]) {
          history().push(j * 128 + tiles()[j]);
          tiles()[j] = 0;
        }
      if (history().length > 128) history().splice(0, history().length - 128);
      view();
    }
    const choose = (j) => () => {
      if (j <= l.ink.length) {
        brush = j;
        if (!j) s.pencil = false;
        view();
      }
    };
    const page = (n) => () => {
      s.page = (s.page + n + 16) % 16;
      load();
    };
    const move = (n) => () => {
      focus = (focus + n + l.n) % l.n;
      view(
        'Region ' +
          letter(focus) +
          ' costs ' +
          l.land[focus].length +
          '. ' +
          (l.givens[focus] ? 'Fixed.' : 'Symbols show dyes that fit here.'),
      );
    };
    const switchMode = () => {
      s.pencil = !s.pencil;
      if (!brush) brush = 1;
      view();
    };
    const colors = labels.map((v, i) => button(v, choose(i)));
    const pencil = button('', switchMode),
      undo = button('Undo', back),
      hint = button('Clue', inspect);
    button('Clear map', reset);
    button('Previous', page(-1));
    button('Next map', page(1));
    c.onpointerdown = (e) => {
      const [x, y] = point(e),
        d = 442 / l.side;
      if (x >= 482 && x <= 707 && y >= 102 && y < 102 + 62 * l.ink.length)
        return choose(1 + Math.floor((y - 102) / 62))();
      if (x >= x0 && x < x0 + 442 && y >= y0 && y < y0 + 442)
        paint(l.cells[Math.floor((x - x0) / d) + l.side * Math.floor((y - y0) / d)]);
    };
    hotkeys({
      0: choose(0),
      1: choose(1),
      2: choose(2),
      3: choose(3),
      4: choose(4),
      m: switchMode,
      ArrowRight: move(1),
      ArrowDown: move(1),
      ArrowLeft: move(-1),
      ArrowUp: move(-1),
      x: () => paint(focus),
      z: back,
      h: inspect,
      n: page(1),
      p: page(-1),
    });
    guide(
      'Paint every region. A region marked B3 spends three drops of one dye. Empty all pots without matching colors across a border. Corners can match. Diamonds are fixed. Tap a dye and a region or use 1–4, arrows and X. M toggles pencil marks on empty regions. 0 erases, Z undoes, H checks your work, N/P change maps.',
    );
    load();
  }
  if (typeof module !== 'undefined')
    module.exports = { pigments, atlas, check, options, restore, solutions };
  else root.Cabinets.games.pigments = pigments;
})(globalThis);
