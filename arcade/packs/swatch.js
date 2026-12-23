(function (root) {
  'use strict';
  function project(f, a, x, y) {
    const u = a[x],
      v = a[f.w + y];
    return u && v ? Number(!!(f.masks[v - 1] & (1 << (u - 1)))) : -1;
  }
  function blank(f) {
    return Array(f.w + f.h).fill(0);
  }
  function solve(f, initial = blank(f), max = 1) {
    let a = initial.slice(),
      out = [];
    function domain(i) {
      const warp = i < f.w;
      let choices = [];
      for (let k = 1; k <= (warp ? f.n : f.masks.length); k++) {
        if (initial[i] && initial[i] !== k) continue;
        a[i] = k;
        let ok = true;
        for (let j = 0; j < (warp ? f.h : f.w); j++) {
          let x = warp ? i : j,
            y = warp ? j : i - f.w;
          const expected = f.rows[y][x],
            v = project(f, a, x, y);
          if (v >= 0 && expected !== '.' && v !== Number(expected)) {
            ok = false;
            break;
          }
        }
        if (ok) choices.push(k);
      }
      a[i] = 0;
      return choices;
    }
    function visit(left) {
      if (!left) {
        out.push(a.slice());
        return;
      }
      let index = -1,
        choices = null;
      for (let i = 0; i < a.length; i++)
        if (!a[i]) {
          let d = domain(i);
          if (!d.length) return;
          if (!choices || choices.length > d.length) {
            choices = d;
            index = i;
          }
        }
      for (const v of choices) {
        a[index] = v;
        visit(left - 1);
        a[index] = 0;
        if (out.length >= max) return;
      }
    }
    a.fill(0);
    visit(a.length);
    return out;
  }
  const cloths = [
    { w: 5, h: 4, n: 3, masks: [5, 3, 4, 1], rows: ['11011', '10101', '10001', '00.00'], name: 'Linen' },
    {
      w: 5,
      h: 4,
      n: 3,
      masks: [1, 3, 2, 6],
      rows: ['.1.11', '00011', '10111', '10100'],
      name: 'Window',
    },
    { w: 5, h: 4, n: 3, masks: [2, 3, 6, 1], rows: ['00011', '0.11.', '10011', '0110.'], name: 'Leaf' },
    { w: 5, h: 4, n: 3, masks: [5, 4, 6, 1], rows: ['01011', '.1.01', '10110', '0..10'], name: 'Pine' },
    {
      w: 6,
      h: 5,
      n: 3,
      masks: [2, 6, 4, 5],
      rows: ['110.01', '0010.0', '0100.1', '..1011', '001010'],
      name: 'Gingham',
    },
    {
      w: 6,
      h: 5,
      n: 4,
      masks: [2, 14, 7, 13, 12],
      rows: ['1.0.11', '00110.', '11110.', '.0001.', '101110'],
      name: 'Wren',
    },
    {
      w: 6,
      h: 5,
      n: 4,
      masks: [12, 5, 13, 4, 3],
      rows: ['.11.00', '.10010', '010.00', '10.10.', '01111.'],
      name: 'River',
    },
    {
      w: 6,
      h: 5,
      n: 4,
      masks: [3, 12, 4, 13, 9],
      rows: ['010100', '1010..', '00....', '01001.', '.10111'],
      name: 'Alley',
    },
    {
      w: 7,
      h: 6,
      n: 4,
      masks: [11, 6, 12, 14, 9],
      rows: ['.111100', '.10.0.1', '1011.00', '11.0011', '1110.11', '.10110.'],
      name: 'Harbor',
    },
    {
      w: 7,
      h: 6,
      n: 4,
      masks: [4, 14, 2, 9, 12],
      rows: ['10.0010', '.010.0.', '..0.001', '1.1111.', '0.10100', '0011100'],
      name: 'Rose',
    },
    {
      w: 7,
      h: 6,
      n: 4,
      masks: [4, 1, 12, 10, 5],
      rows: ['.1.0011', '100.0.0', '0.1.1.0', '.000.10', '0.00001', '.010010'],
      name: 'Garden',
    },
    {
      w: 7,
      h: 6,
      n: 4,
      masks: [12, 4, 13, 9, 8],
      rows: ['0.0000.', '1.0.101', '110000.', '0..1.00', '10.000.', '1100.0.'],
      name: 'Sleet',
    },
    {
      w: 8,
      h: 7,
      n: 4,
      masks: [3, 11, 9, 8, 4],
      rows: ['0010.11.', '01101111', '01101..1', '0.100111', '100.0000', '01...00.', '.10..011'],
      name: 'Canopy',
    },
    {
      w: 8,
      h: 7,
      n: 4,
      masks: [12, 7, 1, 14, 6],
      rows: ['10111011', '0...0.01', '.01.00..', '.0111.11', '01100.01', '11110101', '000.1.1.'],
      name: 'Heirloom',
    },
  ];
  function assess(f, a) {
    let bad = 0,
      good = 0;
    for (let y = 0; y < f.h; y++)
      for (let x = 0; x < f.w; x++) {
        const p = project(f, a, x, y),
          v = f.rows[y][x];
        if (p < 0 || v === '.') continue;
        if (p === +v) good++;
        else bad++;
      }
    return { bad, good, done: !bad && a.every(Boolean) };
  }
  function replay(f, row) {
    const a = blank(f);
    let count = 0;
    for (let m of row) {
      const i = Math.floor(m / 6),
        v = m % 6;
      if (i >= a.length || v > (i < f.w ? f.n : f.masks.length)) break;
      a[i] = v;
      count++;
    }
    return { a, count, ...assess(f, a) };
  }
  function swatch(u) {
    const { s, canvas, button, guide, metrics, score, say, hotkeys } = u;
    const { c, rect, line, text, dot, point } = canvas('Swatch Detective', 766, 550);
    let f,
      r,
      index = 0,
      d,
      note = '';
    const ink = '#241e37',
      gold = '#ffcf6b',
      blue = '#76c9ff',
      mint = '#95ffcb',
      red = '#ff617b',
      cream = '#fff4da';
    const log = () => s.logs[s.page],
      letters = 'ABCDE';
    const label = (i, v) => (!v ? '?' : i < f.w ? String(v) : letters[v - 1]);
    const limit = (i) => (i < f.w ? f.n : f.masks.length);
    function draw() {
      rect(0, 0, 766, 550, ink);
      text(s.page + 1 + '/14   ' + f.name, 18, 23, 24, cream, 'left');
      text(
        r.done ? 'RESTORED' : index < f.w ? 'COLUMN ' + (index + 1) : 'ROW ' + (index - f.w + 1),
        505,
        23,
        22,
        mint,
        'right',
      );
      function tile(x, y, k, on, dim = false) {
        const v = on ? gold : blue;
        rect(x + 2, y + 2, k - 4, k - 4, dim ? '#403951' : v);
        if (dim) rect(x + 7, y + 7, k - 14, k - 14, v);
        for (let j = -1; j <= 1; j++) {
          const a = k * (0.5 + j * 0.17);
          if (on) line(x + a, y + 7, x + a, y + k - 7, '#71502466', 3);
          else line(x + 7, y + a, x + k - 7, y + a, '#21497866', 3);
        }
      }
      r.a.forEach((v, i) => {
        const x = i < f.w ? 60 + i * d : 4,
          y = i < f.w ? 46 : 100 + (i - f.w) * d;
        const w = i < f.w ? d : 54,
          h = i < f.w ? 52 : d;
        rect(x + 2, y + 2, w - 4, h - 4, index === i ? mint : '#49435e');
        text(label(i, v), x + w / 2, y + h / 2, 26, index === i ? ink : cream);
      });
      for (let y = 0; y < f.h; y++)
        for (let x = 0; x < f.w; x++) {
          const xx = 60 + x * d,
            yy = 100 + y * d;
          const p = project(f, r.a, x, y),
            goal = f.rows[y][x],
            missing = goal === '.';
          if (p < 0 && missing) {
            rect(xx + 2, yy + 2, d - 4, d - 4, '#403951');
            text('?', xx + d / 2, yy + d / 2, 24, '#c4b2dc');
          } else {
            tile(xx, yy, d, p < 0 ? +goal : p, p < 0);
            if (!missing && p >= 0 && p !== +goal) {
              rect(xx + 1, yy + 1, d - 2, d - 2, red);
              tile(xx + 7, yy + 7, d - 14, Number(goal));
              line(xx + 5, yy + d - 5, xx + d - 5, yy + 5, ink, 4);
            }
          }
        }
      text('LOOM KEY', 639, 24, 23, gold);
      const sz = 43;
      for (let k = 0; k < f.n; k++) text(k + 1, 582 + sz * (k + 0.5), 67, 23, cream);
      for (let y = 0; y < f.masks.length; y++) {
        const yy = 90 + y * sz;
        text(letters[y], 561, yy + 22, 24, cream);
        for (let x = 0; x < f.n; x++) tile(582 + x * sz, yy, sz, !!(f.masks[y] & (1 << x)));
      }
      text('Pick ' + (index < f.w ? 'column' : 'row'), 643, 347, 22, mint);
      for (let j = 1; j <= limit(index); j++) {
        let x = 527 + (j - 1) * 46;
        rect(x, 374, 42, 51, r.a[index] === j ? mint : '#51465e');
        text(label(index, j), x + 21, 400, 25, r.a[index] === j ? ink : cream);
      }
      text('Small = clue', 643, 465, 21, cream);
      text('Red = clash', 643, 499, 21, red);
      if (r.done) {
        rect(49, 535, 468, 5, mint);
      }
    }
    function show(n = 0) {
      r = replay(f, log());
      log().length = r.count;
      if (r.done) s.won[s.page] = 1;
      const total = s.won.reduce((n, v) => n + v, 0);
      metrics(
        ['Restored', total + '/14'],
        ['Set', r.a.filter(Boolean).length + '/' + r.a.length],
        ['Matched', r.good],
        ['Clashes', r.bad],
      );
      presets.forEach((b, j) => {
        b.textContent = label(index, j + 1);
        b.hidden = j >= limit(index);
        b.disabled = b.hidden || r.done || r.count >= 180;
      });
      undo.disabled = reset.disabled = !r.count;
      erase.disabled = !r.a[index] || r.done || r.count >= 180;
      hint.disabled = r.done || r.count >= 180;
      const msg = r.done
        ? 'Restored! N for another swatch.'
        : r.count >= 180
          ? 'Undo or clear to keep weaving.'
          : note ||
            (r.bad
              ? 'Red squares show the required stitch. Change a row or column.'
              : !r.count && !s.page
                ? 'Try 1 in the first column. Set a row to see its stitches.'
                : 'Read the loom key where the column number meets the row letter.');
      say(msg);
      c.setAttribute(
        'aria-label',
        msg +
          ' Target ' +
          f.rows.join(', ') +
          '. Gold is 1, blue is 0. Key ' +
          f.masks
            .map(
              (m, i) =>
                letters[i] +
                ' ' +
                Array.from({ length: f.n }, (_, j) => Number(!!(m & (1 << j)))).join(''),
            )
            .join(', ') +
          '. Settings ' +
          r.a.map((v, i) => label(i, v)).join(' ') +
          ' selected ' +
          (index + 1),
      );
      draw();
      score(total, n);
    }
    function choose(i) {
      index = (i + r.a.length) % r.a.length;
      note = '';
      show();
    }
    function set(v) {
      if (r.done || r.count >= 180 || v > limit(index)) return;
      if (v !== r.a[index]) log().push(index * 6 + v);
      if (v) index = (index + 1) % r.a.length;
      note = '';
      show(1);
    }
    function open(delta) {
      s.page = (s.page + 14 + delta) % 14;
      f = cloths[s.page];
      d = Math.floor(Math.min(452 / f.w, 436 / f.h));
      r = replay(f, log());
      index = Math.max(0, r.a.indexOf(0));
      note = '';
      show();
    }
    const presets = Array.from({ length: 5 }, (_, i) => button(String(i + 1), () => set(i + 1)));
    button('Back', () => choose(index - 1));
    button('Forward', () => choose(index + 1));
    const erase = button('Erase', () => set(0)),
      undo = button('Undo', () => {
        index = Math.floor(log().pop() / 6);
        note = '';
        show();
      });
    const reset = button('Clear', () => {
      log().length = 0;
      open(0);
    });
    const hint = button('Hint', () => {
      const [answer] = solve(f);
      let bad = r.a.findIndex((v, i) => v && answer[i] !== v);
      index = bad >= 0 ? bad : r.a[index] ? r.a.indexOf(0) : index;
      note =
        'Try ' +
        label(index, answer[index]) +
        ' for ' +
        (index < f.w ? 'column ' + (index + 1) : 'row ' + (index + 1 - f.w)) +
        '.';
      show();
    });
    button('Previous', () => open(-1));
    button('Next swatch', () => open(1));
    hotkeys({
      ...Object.fromEntries(presets.map((b, i) => [i + 1, () => b.click()])),
      ...Object.fromEntries(
        [...letters].map((v, i) => [
          v.toLowerCase(),
          () => {
            if (index >= f.w) presets[i].click();
          },
        ]),
      ),
      ArrowRight: () => choose(index + 1),
      ArrowLeft: () => choose(index - 1),
      Backspace: () => erase.click(),
      u: () => undo.click(),
      r: () => reset.click(),
      h: () => hint.click(),
      j: () => open(-1),
      n: () => open(1),
    });
    c.onpointerdown = (e) => {
      const [x, y] = point(e),
        col = Math.floor((x - 60) / d),
        row = Math.floor((y - 100) / d);
      if (y >= 46 && y < 100 && col >= 0 && col < f.w) choose(col);
      else if (x < 60 && row >= 0 && row < f.h) choose(f.w + row);
      else if (x >= 527 && y >= 370 && y < 433) presets[Math.floor((x - 527) / 46)]?.click();
    };
    guide(
      'Restore the fabric. Assign a number to each column and a letter to each row. The loom key gives the stitch at their crossing. Small gold or blue squares are clues. Fill every setting with no red clashes to reveal missing stitches. Select a header or use left/right. Enter 1–5 or a row letter. Choices advance automatically. H hints, U undoes, R clears and J/N change swatches.',
    );
    open(0);
  }
  if (typeof module !== 'undefined') module.exports = { swatch, cloths, solve, replay, assess, project };
  else root.Cabinets.games.swatch = swatch;
})(globalThis);
