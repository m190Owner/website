(function (root) {
  'use strict';
  const stamps = [
    ['Starfish', '..o.. ..r.. oryro .ror. rr.rr'],
    ['Sailboat', '..y.. .wy.. wwy.w ..y.. .rrr.'],
    ['Anchor', '..y.. .yyy. ..b.. b.b.b .bbb.'],
    ['Minnow', '..cc. ccckc .cccc c.cc. ...c.'],
    ['Bottle', '..yy.. ..cc.. .cwwc. .cwwc. .cbbc. .cccc.'],
    ['Scallop', '..yy.. .yrry. yryyry yryyry .yrry. ..rr..'],
    ['Jellyfish', '..rr.. .rwwr. rrrrrr yyyyyy .r..r. r.rr.r'],
    ['Crab', 'r....r rr..rr ..ww.. rrrrrr r.rr.r r....r'],
    ['Beacon', '...y... ..rrr.. .rwwwr. ..rrr.. ..www.. .rrrrr. bbbbbbb'],
    ['Turtle', '..gg... ..gk... ggymgg. .gymg.. .gmymg. ggmmgg. ...g...'],
    ['Coral', '...r... r..r..y rr.r.yy .rrrry. ...r..r .y.rrrr .yyyr..'],
    ['Narwhal', '......y .....y. ..cccy. .cccwkc .bccccb cb.wwb. .c.....'],
    ['Octopus', '..rrrr.. .ryyyyr. .rwrrwr. .rkrrkr. ..rrrr.. rrr..rrr r.rrrr.r .r.rr.r.'],
    ['Conch', '...yyyy. ..ryyryy ..rryryy .yrrryry rryryyry yryrrryy .yyyryy. ..rr....'],
    ['Seahorse', '...yyy.. ..ryry.. ..rkwrrr ..rry... .rryy... .ryr.r.. .ry.yr.. ..rrr...'],
    ['Orca', '....b... ...bb... ..bbbbb. .bbbwkbb .bwwwbbb bbwwwwb. b..bbb.. .b......'],
    [
      'Diving bell',
      '...yyy... ..y...y.. ..yyyyy.. .yybbbyy. .ybcccby. .ybcwcby. .yybbbyy. ..yyyyy.. .rrrrrrr.',
    ],
    [
      'Treasure',
      '...yry... ..r.y.r.. .yr.y.ry. yrrryrrry yyykykyyy b.bkykb.b rryyyryrr rry.r.yrr .yyyyyyy.',
    ],
    [
      'Manta ray',
      '....c.... bb.ccc.bb bbcwcwcbb .bcccccb. ..bbcbb.. ....b.... ....b.... .....b... .....b...',
    ],
    [
      'Pelican',
      '....www.. ...wwkw.. ...wwyyyy ...ww.rr. w..w..... wbwww.... .wbbbb... ..wwww... ...y.y...',
    ],
  ].map(([name, data]) => {
    const art = data.split(' '),
      n = art.length;
    const cells = [...art.join('')].map((a) => (a === '.' ? 2 : 1));
    const lines = Array.from({ length: n * 2 }, (_, i) =>
      Array.from({ length: n }, (_, j) => (i < n ? i * n + j : i - n + j * n)),
    );
    const clues = lines.map((line) => runs(line.map((i) => cells[i])));
    return { name, art, n, cells, lines, clues };
  });
  function runs(arr) {
    return arr
      .map((a) => (a === 1 ? '1' : '0'))
      .join('')
      .split(/0+/)
      .filter(Boolean)
      .map((s) => s.length);
  }
  function choices(n, clue) {
    const out = [];
    function fit(start, at, a) {
      if (at === clue.length) {
        out.push(a);
        return;
      }
      let count = clue[at];
      for (let i = start; i + count <= n; i++)
        fit(i + count + 1, at + 1, a.slice().fill(1, i, i + count));
    }
    fit(0, 0, Array(n).fill(2));
    return out;
  }
  function inspect(f, grid) {
    return f.lines.map((indices, i) => {
      const values = indices.map((n) => grid[n]);
      const options = choices(f.n, f.clues[i]).filter((opt) =>
        opt.every((v, j) => !values[j] || values[j] === v),
      );
      const complete = options.length && runs(values).join() === f.clues[i].join();
      const forced = [];
      if (options.length)
        indices.forEach((k, j) => {
          if (!grid[k] && options.every((o) => o[j] === options[0][j])) forced.push([k, options[0][j]]);
        });
      return { complete, ways: options.length, forced };
    });
  }
  function solved(f, grid) {
    return f.cells.every((v, i) => (v === 1) === (grid[i] === 1));
  }
  function tip(f, grid, lines) {
    const wrong = grid.findIndex((v, i) => v && v !== f.cells[i]);
    if (wrong >= 0)
      return {
        cell: wrong,
        message: 'This mark conflicts with the picture. Erase it and check the crossing clues.',
      };
    const picks = lines.flatMap(({ ways, forced }, i) =>
      forced.map(([cell, v]) => ({ i, ways, cell, v })),
    );
    const t = picks.sort((a, b) => a.v - b.v || a.ways - b.ways)[0];
    if (!t) return null;
    const { i, ways, cell, v } = t;
    const label = i < f.n ? 'Row ' + (i + 1) : 'Column ' + (i - f.n + 1);
    return {
      cell,
      message:
        label +
        ' has ' +
        ways +
        (ways === 1 ? ' possible layout. It ' : ' possible layouts. Every one ') +
        (v === 1 ? 'needs ink here.' : 'leaves this cell blank.'),
    };
  }
  function stroke(grid, n, a, b, value) {
    const out = grid.slice();
    const ax = a % n,
      ay = Math.floor(a / n),
      dx = (b % n) - ax,
      dy = Math.floor(b / n) - ay;
    const horizontal = Math.abs(dx) >= Math.abs(dy),
      distance = horizontal ? dx : dy;
    for (let j = 0; j <= Math.abs(distance); j++)
      out[a + j * Math.sign(distance) * (horizontal ? 1 : n)] = value;
    return out;
  }
  function tidemail(u) {
    const { s, button, guide, say, metrics, score, hotkeys, canvas } = u;
    const { c, point, rect, text, line, dot } = canvas('Postage puzzle', 620, 610);
    const colors = {
      c: '#35c4ce',
      w: '#fffbec',
      b: '#274886',
      y: '#ffce62',
      g: '#5cc985',
      m: '#278865',
      r: '#ed6264',
      o: '#fa944a',
      k: '#1b1938',
    };
    const mint = '#88ffe1',
      pale = '#e8f6ff',
      gold = '#ffd380',
      navy = '#112035',
      rose = '#ff897a';
    const origin = 146,
      span = 450;
    let f,
      n,
      step,
      grid,
      cursor = 0,
      brush = 1,
      drag = null,
      clue = null,
      album = false,
      redo = [];
    const history = () => s.books[s.page];
    function miniature(stamp, x, y, size) {
      const pitch = size / stamp.n;
      stamp.art.forEach((row, j) =>
        [...row].forEach((v, i) => {
          if (v !== '.') rect(x + pitch * i, y + pitch * j, pitch + 0.3, pitch + 0.3, colors[v]);
        }),
      );
    }
    function albumView() {
      rect(0, 0, 620, 610, '#172942');
      stamps.forEach((stamp, i) => {
        const x = 11 + 120 * (i % 5),
          y = 16 + 145 * Math.floor(i / 5);
        rect(x, y, 112, 134, i === s.page ? gold : '#42657c');
        rect(x + 3, y + 3, 106, 128, navy);
        if (s.stars[i]) {
          rect(x + 8, y + 8, 96, 96, '#a9e4ec');
          miniature(stamp, x + 12, y + 12, 88);
          text('★'.repeat(s.stars[i]), x + 56, y + 119, 22, gold);
        } else {
          text(String(i + 1).padStart(2, '0'), x + 56, y + 55, 34, pale);
          text(stamp.n + '×' + stamp.n, x + 56, y + 111, 19, mint);
        }
      });
      c.setAttribute(
        'aria-label',
        stamps.map((p, i) => i + 1 + ' ' + (s.stars[i] ? p.name : 'uncollected')).join(', '),
      );
    }
    function paint(board, lines, won) {
      if (album) {
        albumView();
        return;
      }
      rect(0, 0, 620, 610, navy);
      const cx = cursor % n,
        cy = Math.floor(cursor / n);
      text(won ? 'POST' : brush === 1 ? 'INK' : brush === 2 ? 'CROSS' : 'ERASE', 73, 52, 29, gold);
      text(won ? '✓' : cy + 1 + ', ' + (cx + 1), 73, 99, 32, pale);
      f.clues.forEach((runs, i) => {
        const row = i < n,
          j = i % n,
          pos = origin + j * step;
        const active = !won && j === (row ? cy : cx),
          info = lines[i];
        const col = !info.ways ? rose : info.complete ? mint : active ? gold : pale;
        const block = active ? '#354f68' : '#1a304c';
        if (row) rect(5, pos + 2, 134, step - 4, block);
        else rect(pos + 2, 5, step - 4, 134, block);
        const list = runs.length ? runs : [0];
        list.forEach((v, k) => {
          const off = 115 - 38 * (list.length - 1 - k);
          text(v, row ? off : pos + step / 2, row ? pos + step / 2 : off, 32, col);
        });
        if (info.complete || !info.ways) {
          if (row) rect(6, pos + 3, 5, step - 6, col);
          else rect(pos + 3, 6, step - 6, 5, col);
        }
      });
      if (won) {
        rect(origin, origin, span, span, '#a9e4ec');
        miniature(f, origin, origin, span);
        c.setAttribute('aria-label', 'Collected ' + f.name);
        return;
      }
      board.forEach((v, i) => {
        const x = i % n,
          y = Math.floor(i / n),
          a = origin + x * step,
          b = origin + y * step;
        rect(
          a + 1,
          b + 1,
          step - 2,
          step - 2,
          v === 1 ? mint : x === cx || y === cy ? '#35526a' : '#243c53',
        );
        if (v === 1) rect(a + 6, b + 6, step - 12, 5, '#e4fff3');
        if (v === 2) {
          const r = step * 0.28;
          line(a + r, b + r, a + step - r, b + step - r, pale, 4);
          line(a + r, b + step - r, a + step - r, b + r, pale, 4);
        }
        if (i === cursor)
          for (const z of [2, step - 7]) {
            rect(a + 2, b + z, step - 4, 5, gold);
            rect(a + z, b + 2, 5, step - 4, gold);
          }
        if (i === clue?.cell) dot(a + step / 2, b + step / 2, 10, rose);
      });
      c.setAttribute(
        'aria-label',
        'Row ' +
          (cy + 1) +
          ' needs ' +
          f.clues[cy].join(' and ') +
          ', column ' +
          (cx + 1) +
          ' needs ' +
          f.clues[cx + n].join(' and ') +
          '. ' +
          ['Unknown', 'Ink', 'Cross'][board[cursor]],
      );
    }
    function show(actions = 0) {
      const board = drag?.draft || grid,
        lines = inspect(f, board),
        won = !drag && solved(f, board),
        i = s.page;
      if (won) s.stars[i] = Math.max(s.stars[i], 3 - s.help[i]);
      paint(board, lines, won);
      const total = s.stars.reduce((a, b) => a + b, 0);
      metrics(
        ['Stamp', i + 1 + '/20'],
        ['Clues', lines.filter((l) => l.complete).length + '/' + n * 2],
        ['Album', s.stars.filter(Boolean).length + '/20'],
        ['Stars', total + '/60'],
      );
      tools.forEach((b, k) => {
        b.disabled = album || won;
        b.setAttribute('aria-pressed', brush === k);
        b.style.color = brush === k ? navy : '';
        b.style.background = brush === k ? gold : '';
      });
      undo.disabled = album || !history().length;
      again.disabled = album || !redo.length;
      help.disabled = album || won || !!clue;
      fresh.disabled = album || (!s.help[i] && !grid.some(Boolean));
      gallery.textContent = album ? 'Back to grid' : 'Album';
      let msg = 'Ink each group in order, leaving a gap between groups. Mark blanks with crosses.';
      if (!i && !grid.some(Boolean))
        msg =
          'Start with the 5. Drag across the entire middle row, then fill the last row as two pairs.';
      if (lines.some((l) => !l.ways))
        msg = 'Coral clues cannot fit these marks. Undo or erase part of the line.';
      if (clue) msg = clue.message;
      if (won)
        msg =
          f.name +
          ' · ' +
          '★'.repeat(3 - s.help[i]) +
          '! ' +
          (s.help[i] ? 'Retry without hints for gold. ' : '') +
          'Press N for the next stamp.';
      if (album) msg = 'Pick a stamp to open it. Use N or J to browse, then A to return.';
      say(msg);
      if (!drag) score(total, actions);
    }
    function commit(next) {
      if (grid.join('') === next.join('')) {
        show();
        return;
      }
      history().push(grid.join(''));
      if (history().length > 12) history().shift();
      grid = next;
      s.grids[s.page] = grid.join('');
      redo = [];
      clue = null;
      show(1);
    }
    function change(from, to) {
      if (!from.length || drag) return;
      to.push(grid.join(''));
      s.grids[s.page] = from.pop();
      grid = [...s.grids[s.page]].map(Number);
      clue = null;
      show();
    }
    function pick(k) {
      if (album || drag) return;
      brush = k;
      show();
    }
    const tools = ['Erase', 'Ink', 'Cross'].map((label, k) => button(label, () => pick(k)));
    const undo = button('Undo', () => change(history(), redo));
    const again = button('Redo', () => change(redo, history()));
    const help = button('Hint', () => {
      if (drag) return;
      clue = tip(f, grid, inspect(f, grid));
      if (clue) {
        cursor = clue.cell;
        s.help[s.page] = Math.min(2, s.help[s.page] + 1);
      }
      show();
    });
    const fresh = button('Retry', () => {
      if (drag) return;
      if (
        !solved(f, grid) &&
        grid.some(Boolean) &&
        typeof confirm === 'function' &&
        !confirm('Clear this grid and reset its hints? Your best stars will stay.')
      )
        return;
      s.grids[s.page] = '';
      s.books[s.page] = [];
      s.help[s.page] = 0;
      open(s.page);
    });
    const gallery = button('Album', () => {
      album = !album;
      drag = null;
      show();
    });
    function open(i) {
      s.page = i;
      f = stamps[i];
      n = f.n;
      step = span / n;
      grid = [...s.grids[i]].map(Number);
      if (!grid.length) grid = Array(n * n).fill(0);
      drag = clue = null;
      redo = [];
      cursor = 0;
      brush = 1;
      show();
    }
    function visit(delta) {
      open((s.page + delta + stamps.length) % stamps.length);
    }
    button('Previous', () => visit(-1));
    button('Next stamp', () => visit(1));
    function walk(dx, dy) {
      if (album || drag || solved(f, grid)) return;
      cursor = (((cursor % n) + dx + n) % n) + ((Math.floor(cursor / n) + dy + n) % n) * n;
      clue = null;
      show();
    }
    function mark(v) {
      if (album || drag || solved(f, grid)) return;
      commit(stroke(grid, n, cursor, cursor, grid[cursor] === v ? 0 : v));
    }
    hotkeys({
      ArrowLeft: () => walk(-1, 0),
      ArrowRight: () => walk(1, 0),
      ArrowUp: () => walk(0, -1),
      ArrowDown: () => walk(0, 1),
      ' ': () => mark(brush),
      z: () => mark(1),
      x: () => mark(2),
      e: () => mark(0),
      u: () => undo.click(),
      y: () => again.click(),
      a: () => gallery.click(),
      h: () => help.click(),
      n: () => visit(1),
      j: () => visit(-1),
    });
    function cell(x, y) {
      const col = Math.floor((x - origin) / step),
        row = Math.floor((y - origin) / step);
      return col < 0 || row < 0 || col >= n || row >= n ? -1 : col + row * n;
    }
    c.oncontextmenu = (e) => e.preventDefault();
    c.onpointerdown = (e) => {
      if (drag) return;
      const [x, y] = point(e);
      if (album) {
        const col = Math.floor((x - 11) / 120),
          row = Math.floor((y - 16) / 145);
        if (col >= 0 && col < 5 && row >= 0 && row < 4) {
          album = false;
          open(row * 5 + col);
        }
        return;
      }
      const i = cell(x, y);
      if (i < 0 || solved(f, grid)) return;
      const v = e.button === 2 ? 2 : brush;
      c.setPointerCapture?.(e.pointerId);
      cursor = i;
      clue = null;
      drag = { id: e.pointerId, start: i, value: grid[i] === v ? 0 : v };
      drag.draft = stroke(grid, n, i, i, drag.value);
      show();
    };
    c.onpointermove = (e) => {
      if (!drag || drag.id !== e.pointerId) return;
      const pos = cell(...point(e));
      if (pos < 0 || cursor === pos) return;
      cursor = pos;
      drag.draft = stroke(grid, n, drag.start, pos, drag.value);
      show();
    };
    c.onpointerup = (e) => {
      if (!drag || drag.id !== e.pointerId) return;
      c.onpointermove(e);
      const next = drag.draft;
      drag = null;
      commit(next);
    };
    c.onpointercancel = c.onlostpointercapture = (e) => {
      if (drag && drag.id === e.pointerId) {
        drag = null;
        show();
      }
    };
    guide(
      'Count ink runs from the top or left. A clue of 2 1 means two ink squares, at least one blank, then one ink square. Crosses are optional. Mint clues fit, coral clues are impossible. Drag a straight line or tap twice to erase. Use arrows and Z for ink, X for cross, E to erase. U/Y undo and redo. Each hint (H) costs one star down to one. Retry for three. A opens the album, N/J change stamps.',
    );
    open(s.page);
  }
  if (typeof module !== 'undefined')
    module.exports = { tidemail, stamps, runs, choices, stroke, inspect, tip, solved };
  else root.Cabinets.games.tidemail = tidemail;
})(globalThis);
