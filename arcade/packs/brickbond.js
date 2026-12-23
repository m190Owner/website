(function (root) {
  'use strict';
  function permutations(row, used = 0, x = 0) {
    if (row.length === 1) return [used];
    return [...new Set(row)].flatMap((v) => {
      let i = row.indexOf(v),
        end = x + Number(v);
      return permutations(row.slice(0, i) + row.slice(i + 1), used | (1 << (end - 1)), end);
    });
  }
  function bricks(w, mask) {
    let last = 0,
      a = [];
    for (let i = 1; i <= w; i++)
      if (i === w || mask & (1 << (i - 1))) {
        a.push(i - last);
        last = i;
      }
    return a;
  }
  function gaps(w) {
    return Array.from({ length: w - 1 }, (_, i) => 1 << i);
  }
  function totals(w, a) {
    return gaps(w).map((bit) => a.filter((m) => m & bit).length);
  }
  function solve(f, marks, limit = 1) {
    let lists = f.rows.map((r, i) => permutations(r).filter((m) => (m & marks[i]) === marks[i]));
    const left = f.goal.slice(),
      bits = gaps(f.w),
      solutions = [],
      a = [];

    function search(i) {
      if (i === lists.length) {
        if (left.every((v) => !v)) solutions.push(a.slice());
        return;
      }
      for (const m of lists[i]) {
        if (m & a[i - 1]) continue;
        if (
          bits.some((b, j) =>
            m & b
              ? !left[j] || left[j] > Math.ceil((lists.length - i) / 2)
              : left[j] > Math.floor((lists.length - i) / 2),
          )
        )
          continue;
        a[i] = m;
        bits.forEach((b, j) => {
          if (b & m) left[j]--;
        });
        search(i + 1);
        bits.forEach((b, j) => {
          if (b & m) left[j]++;
        });
        if (solutions.length >= limit) return;
      }
    }
    search(0);
    return solutions;
  }

  const walls = [
    { w: 6, rows: ['24', '24', '24'], goal: [0, 2, 0, 1, 0], name: 'First bond' },
    { w: 7, rows: ['223', '124', '124', '133'], goal: [1, 0, 2, 2, 2, 1], name: 'Orchard' },
    { w: 7, rows: ['223', '223', '124', '133'], goal: [0, 2, 2, 2, 1, 1], name: 'The well' },
    { w: 7, rows: ['124', '124', '223', '133'], goal: [1, 1, 1, 2, 1, 2], name: 'Courtyard' },
    { w: 8, rows: ['134', '233', '134', '224', '134'], goal: [3, 1, 1, 3, 0, 2, 0], name: 'Hearth' },
    { w: 8, rows: ['224', '134', '224', '134', '233'], goal: [0, 3, 1, 2, 1, 1, 2], name: 'Bathhouse' },
    { w: 8, rows: ['134', '134', '224', '233', '233'], goal: [1, 2, 1, 2, 2, 1, 1], name: 'Vineyard' },
    {
      w: 10,
      rows: ['2233', '1144', '2233', '2233', '1234', '1333'],
      goal: [0, 3, 2, 2, 3, 1, 3, 2, 2],
      name: 'Tannery',
    },
    {
      w: 10,
      rows: ['1234', '1144', '2233', '1234', '1144', '1333'],
      goal: [1, 2, 3, 3, 2, 1, 3, 2, 1],
      name: 'The mill',
    },
    {
      w: 10,
      rows: ['1234', '1234', '1234', '1144', '2224', '1333'],
      goal: [2, 3, 2, 3, 1, 3, 1, 2, 1],
      name: 'Kiln lane',
    },
    {
      w: 10,
      rows: ['2233', '1234', '1144', '2233', '2224', '1144', '1234'],
      goal: [2, 2, 1, 4, 2, 2, 3, 3, 2],
      name: 'High gate',
    },
    {
      w: 10,
      rows: ['1234', '1234', '1234', '2233', '1144', '1234', '1144'],
      goal: [3, 4, 3, 0, 3, 3, 2, 2, 1],
      name: 'Keep',
    },
    {
      w: 10,
      rows: ['1333', '1234', '1234', '2233', '1234', '2233', '2233'],
      goal: [2, 2, 2, 3, 2, 3, 3, 2, 2],
      name: 'Citadel',
    },
  ];
  function inspect(f, log) {
    const seams = f.rows.map(() => 0),
      pencil = seams.slice(),
      bits = gaps(f.w);
    let used = 0;
    for (const move of log) {
      const i = Math.floor((move % 100) / 10),
        j = move % 10,
        b = bits[j];
      if (!b || i >= seams.length) break;
      const a = move >= 100 ? pencil : seams,
        other = move >= 100 ? seams : pencil;
      a[i] ^= b;
      other[i] &= ~b;
      used++;
    }
    const counts = totals(f.w, seams);
    const bad = f.rows.map((r, i) => !permutations(r).some((m) => (m & seams[i]) === seams[i]));
    const full = f.rows.map((r, i) => !bad[i] && bricks(f.w, seams[i]).length === r.length);
    const cracks = seams.map((m, i) => m & (seams[i - 1] | seams[i + 1]));
    const done = full.every(Boolean) && !cracks.some(Boolean) && counts.every((n, i) => n === f.goal[i]);
    return { seams, pencil, counts, bad, full, cracks, done, used };
  }
  function brickbond(u) {
    const { s, canvas, metrics, button, hotkeys, guide, say, score } = u;
    const { c, point, rect, dot, line, text } = canvas('Brick Bonds', 780, 524);
    let f,
      r,
      i = 0,
      j = 0,
      dx,
      dy,
      note = '';
    const log = () => s.logs[s.page],
      gold = '#ffdd87',
      red = '#ff9393',
      mint = '#94f0cf',
      dark = '#1d2437';
    function draw() {
      rect(0, 0, 780, 524, dark);
      text(s.page + 1 + '/13   ' + f.name, 22, 27, 25, gold, 'left');
      text('BRICK LENGTHS', 661, 74, 18, mint);
      text(r.done ? 'SEALED' : s.pen ? 'PENCIL' : 'CHISEL', 752, 27, 22, r.done ? mint : gold, 'right');
      const x0 = 12;
      rect(6, 100, 594, 414, '#4a3840');
      const bits = gaps(f.w);
      bits.forEach((b, k) => {
        let x = x0 + (k + 1) * dx,
          v = r.counts[k],
          t = f.goal[k],
          col = v === t ? mint : v > t ? red : gold;
        if (j === k && !r.done) rect(x - dx * 0.46, 49, dx * 0.92, 49, '#454761');
        text(v + '/' + t, x, 74, 22, col);
      });
      r.seams.forEach((m, h) => {
        const y = 104 + h * dy,
          cy = y + dy / 2,
          active = h === i && !r.done;
        let x = x0;
        for (const v of bricks(f.w, m)) {
          const w = v * dx;
          let col = r.bad[h] ? '#943c45' : r.full[h] ? '#a45135' : '#805344';
          rect(x + 1, y + 2, w - 2, dy - 4, col);
          rect(x + 2, y + 3, w - 4, 4, '#ffffff30');
          rect(x + 1, y + dy - 7, w - 2, 5, '#301f2b70');
          for (let p = 0; p < v; p++) rect(x + dx * (p + 0.5) - 3, cy + 14, 6, 3, '#ffdeac80');
          if (m) text(v, x + Math.ceil(v / 2) * dx - dx / 2, cy, 24);
          x += w;
        }
        bits.forEach((b, k) => {
          const x = x0 + dx * (k + 1);
          if (m & b) rect(x - 4, y, 8, dy, r.cracks[h] & b || r.counts[k] > f.goal[k] ? red : '#f8d7b6');
          else if (r.pencil[h] & b) {
            line(x - 7, cy - 8, x + 7, cy + 8, mint, 4);
            line(x + 7, cy - 8, x - 7, cy + 8, mint, 4);
          } else for (let p = -1; p <= 1; p++) dot(x, cy + 9 * p, 2.5, '#eebea277');
          if (active && k === j)
            for (let d of [-1, 1]) rect(x - 12, cy + d * (dy / 2 - 10) - 3, 24, 6, gold);
        });
        let ok = r.full[h] && !r.cracks[h];
        rect(606, y + 3, 166, dy - 6, active ? '#474863' : '#30364a');
        text([...f.rows[h]].join(' '), 689, cy, 26, r.bad[h] || r.cracks[h] ? red : ok ? mint : '#fff');
      });
    }
    function update(a = 0) {
      r = inspect(f, log());
      log().length = r.used;
      if (r.done) s.won[s.page] = 1;
      const n = s.won.reduce((a, b) => a + b, 0);
      metrics(['Sealed', n + '/13'], ['Row', i + 1], ['Joint', j + 1], ['Moves', r.used]);
      undo.disabled = reset.disabled = !r.used;
      hint.disabled = go.disabled = r.done || r.used === 300;
      pen.textContent = s.pen ? 'Use chisel' : 'Use pencil';
      const msg = r.done
        ? 'Wall sealed! N for another.'
        : note ||
          (r.used === 300
            ? 'Move limit. Undo or restart.'
            : r.cracks.some(Boolean)
              ? 'A crack runs through two rows. Break the vertical line.'
              : r.bad.some(Boolean)
                ? 'A red row cannot fit its listed bricks.'
                : r.counts.some((v, k) => v > f.goal[k])
                  ? 'Too many joints in a column.'
                  : !s.page && !r.used
                    ? 'Try a joint after unit 2 in the top row.'
                    : 'Above each joint is the count so far / target.');
      say(msg);
      c.setAttribute(
        'aria-label',
        msg +
          ' Row ' +
          (i + 1) +
          ' needs ' +
          [...f.rows[i]].join(', ') +
          '. Joint ' +
          (j + 1) +
          ', ' +
          (r.seams[i] & (1 << j) ? 'cut' : r.pencil[i] & (1 << j) ? 'pencil' : 'empty') +
          ', column ' +
          r.counts[j] +
          ' of ' +
          f.goal[j],
      );
      draw();
      score(n, a);
    }
    function cut() {
      if (go.disabled) return;
      log().push(i * 10 + j + (s.pen ? 100 : 0));
      note = '';
      update(1);
    }
    function open(d) {
      s.page = (s.page + d + 13) % 13;
      f = walls[s.page];
      dx = 580 / f.w;
      dy = 406 / f.rows.length;
      i = j = 0;
      note = '';
      update();
    }
    function move(x, y) {
      i = (i + y + f.rows.length) % f.rows.length;
      j = (j + x + f.w - 1) % (f.w - 1);
      note = '';
      update();
    }
    const go = button('Mark', cut),
      pen = button('Use pencil', () => {
        s.pen = !s.pen;
        note = '';
        update();
      });
    const undo = button('Undo', () => {
      const v = log().pop() % 100;
      i = Math.floor(v / 10);
      j = v % 10;
      note = '';
      update();
    });
    const reset = button('Clear wall', () => {
      log().length = 0;
      open(0);
    });
    const hint = button('Hint', () => {
      const [answer] = solve(
        f,
        f.rows.map(() => 0),
      );
      const fix = r.seams.some((m, h) => m & ~answer[h]);
      i = r.seams.findIndex((m, h) => (fix ? m & ~answer[h] : answer[h] & ~m));
      j = gaps(f.w).findIndex((b) => b & (fix ? r.seams[i] & ~answer[i] : answer[i] & ~r.seams[i]));
      s.pen = false;
      note = (fix ? 'Remove' : 'Cut') + ' joint ' + (j + 1) + ' on row ' + (i + 1) + '. Press Mark.';
      update();
    });
    button('Previous', () => open(-1));
    button('Next wall', () => open(1));
    hotkeys({
      ArrowRight: () => move(1, 0),
      ArrowLeft: () => move(-1, 0),
      ArrowDown: () => move(0, 1),
      ArrowUp: () => move(0, -1),
      Enter: () => go.click(),
      p: () => pen.click(),
      u: () => undo.click(),
      r: () => reset.click(),
      h: () => hint.click(),
      j: () => open(-1),
      n: () => open(1),
    });
    c.onpointerdown = (e) => {
      let [x, y] = point(e),
        row = Math.floor((y - 104) / dy),
        gap = Math.round((x - 12) / dx) - 1;
      if (row >= 0 && row < f.rows.length && gap >= 0 && gap < f.w - 1 && !r.done) {
        i = row;
        j = gap;
        cut();
      }
    };
    guide(
      'Tap dotted lines or use arrows and Enter to cut or rejoin. Each row must use the lengths at right in any order. Small ticks mark single units. Match the joint totals above each column without stacking joints in adjacent rows. P toggles pencil crosses for notes. H points out one change. U undoes, R clears and J/N switch walls.',
    );
    open(0);
  }
  if (typeof module !== 'undefined') module.exports = { brickbond, walls, gaps, solve, inspect };
  else root.Cabinets.games.brickbond = brickbond;
})(globalThis);
