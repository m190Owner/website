(function (root) {
  'use strict';
  function field([name, n, raw]) {
    const cells = [...raw].map((c) =>
      c === '.' ? 0 : c === '*' ? 1 : c === '+' ? 2 : -parseInt(c, 36),
    );
    const barns = cells.flatMap((v, i) => (v < 0 ? [i] : []));
    return { name, n, cells, barns };
  }
  function lot(f, code) {
    const { n, cells } = f,
      a = Math.floor(code / 64),
      b = code % 64;
    if (!Number.isInteger(code) || a < 0 || b < 0 || a >= cells.length || b >= cells.length) return null;
    const x = Math.min(a % n, b % n),
      y = Math.floor(Math.min(a, b) / n),
      w = Math.abs((a % n) - (b % n)) + 1,
      h = Math.abs(Math.floor(a / n) - Math.floor(b / n)) + 1;
    const area = [],
      barns = [];
    let fruit = 0;
    for (let j = y; j < y + h; j++)
      for (let i = x; i < x + w; i++) {
        const k = j * n + i;
        area.push(k);
        if (cells[k] < 0) barns.push(k);
        else fruit += cells[k];
      }
    const need = barns.length === 1 ? -cells[barns[0]] : 0;
    return {
      x,
      y,
      w,
      h,
      code: area[0] * 64 + area.at(-1),
      area,
      barns,
      fruit,
      need,
      ok: !!need && need === fruit,
    };
  }
  function options(f) {
    const v = [];
    for (let a = 0; a < f.cells.length; a++)
      for (let b = a; b < f.cells.length; b++) {
        if (a % f.n > b % f.n) continue;
        const p = lot(f, a * 64 + b);
        if (p.ok) v.push(p);
      }
    return v;
  }
  function solve(f, placed = [], limit = 2) {
    const used = new Set(placed.flatMap((p) => p.area)),
      found = [];
    const sets = f.cells.map(() => []);
    for (const p of options(f)) for (const i of p.area) sets[i].push(p);
    function search(path) {
      if (used.size === f.cells.length) {
        found.push(path);
        return;
      }
      let next;
      for (let i = 0; i < sets.length; i++)
        if (!used.has(i)) {
          const possible = sets[i].filter((p) => p.area.every((k) => !used.has(k)));
          if (!possible.length) return;
          if (!next || next.length > possible.length) next = possible;
        }
      for (const p of next) {
        p.area.forEach((k) => used.add(k));
        search(path.concat(p.code));
        p.area.forEach((k) => used.delete(k));
        if (found.length >= limit) return;
      }
    }
    search([]);
    return found;
  }
  function replay(f, log) {
    const plots = [],
      board = f.cells.map(() => -1);
    for (const code of log) {
      const p = lot(f, code);
      if (!p?.ok || p.code !== code || p.area.some((k) => board[k] !== -1)) return null;
      p.area.forEach((k) => (board[k] = plots.length));
      plots.push(p);
    }
    return { plots, board, done: board.every((v) => v !== -1) };
  }
  // Dots are meadow, asterisks one apple, plus signs two. A digit is the barn's demand.
  const farms = [
    ['Berry row', 4, '.3*.**....2**1*.'],
    ['Goose hill', 4, '*.1**.*2*.1*.2..'],
    ['Sprouts', 4, '1*1**2*.1*.3.***'],
    ['Birch farm', 5, '2.*...1.1.**.*2*...**..1.'],
    ['Bramble', 5, '.**4*.11*.*.**1..***3..*1'],
    ['Pippin', 5, '.1*....1.1**2*..1**.1***2'],
    ['Twin pears', 5, '.+21**3*.*....+2*.**..**5'],
    ['Honeycrisp', 6, '*+.**...8.++2**..*.*3*+3..+*.**..4.1'],
    ['Cider mill', 6, '***4+.5.*.1.+**6***.+....*3+*1***.4+'],
    ['Stone wall', 6, '*+6*....*13*1.+1+..*.*2+1..2+...*...'],
    ['Crossroads', 6, '.*1*2+.*...2+*.+..6..+.1.*3*1*1**1*.'],
    ['Lantern fair', 7, '2*....++**4*.*5.1****++*.+.**.*.5*6+***.**.5**+7.'],
    ['Quince', 7, '.+.**3+***1++**.3+.**.***.*89+*3*+.*..1..***2*.4.'],
    ['Autumn moon', 7, '.***+5*.*2..*..++..4..+3*.*+5.*++.3.2+..2*4.**+*1'],
    ['The old well', 8, '**2.8+..*.1.**++4.*.**.4**.+.*..*.*3..*..9***+3.*..+.*2*.*+*1**1'],
    ['First frost', 8, '.2+*3++21*1*1*+2.*.*2*.*+*+8...*..****+.+**2.3*.8*.*...*+*..***7'],
  ].map(field);
  function deeds(u) {
    const { s, canvas, button, score, metrics, say, hotkeys, guide } = u;
    const { c, point, rect, dot, line, text } = canvas('Harvest Deeds', 660, 642);
    const grass = '#29644d',
      light = '#327155',
      ink = '#153733',
      cream = '#fff3cc',
      gold = '#ffde80',
      red = '#ff987c',
      mint = '#93f5cb';
    const fill = ['#8b552e', '#334f80', '#84435e', '#3e756e', '#63477e', '#48673c'];
    let f,
      q,
      anchor = -1,
      cursor = 0,
      suggest = -1,
      report = '',
      drag = null;
    const log = () => s.logs[s.page],
      size = () => 560 / f.n;
    const X = (k) => 50 + size() * (k % f.n),
      Y = (k) => 45 + size() * Math.floor(k / f.n);
    const label = (k) => 'ABCDEFGH'[k % f.n] + (1 + Math.floor(k / f.n));
    const overlap = (p) => p.area.reduce((v, k) => v + Number(q.board[k] !== -1), 0);
    const preview = () => (anchor < 0 ? null : lot(f, anchor * 64 + cursor));
    const apples = (n) => n + (n === 1 ? ' apple' : ' apples');
    function outline(p, col) {
      const x = X(p.code >> 6),
        y = Y(p.code >> 6),
        w = p.w * size(),
        h = p.h * size();
      rect(x + 2, y + 2, w - 4, 5, col);
      rect(x + 2, y + h - 7, w - 4, 5, col);
      rect(x + 2, y + 2, 5, h - 4, col);
      rect(x + w - 7, y + 2, 5, h - 4, col);
    }
    function draw() {
      rect(0, 0, 660, 642, ink);
      text(s.page + 1 + '/16   ' + f.name.toUpperCase(), 36, 23, 24, cream, 'left');
      text('★ ' + s.stars[s.page] + '/3', 623, 23, 23, gold, 'right');
      const d = size(),
        p = preview();
      for (const [k, a] of f.cells.entries()) {
        const x = X(k),
          y = Y(k),
          cx = x + d / 2,
          cy = y + d / 2,
          v = q.board[k];
        rect(
          x,
          y,
          d + 0.5,
          d + 0.5,
          v >= 0
            ? fill[v % fill.length]
            : (k + Math.floor(k / f.n) * (1 - (f.n % 2))) % 2
              ? grass
              : light,
        );
        if (v < 0) {
          line(cx - 5, cy + 3, cx - 9, cy - 6, '#71a878', 3);
          line(cx, cy + 3, cx + 4, cy - 7, '#71a878', 3);
        }
        if (p?.area.includes(k)) rect(x, y, d, d, '#ffffb827');
        if (a < 0) {
          rect(cx - 21, cy - 10, 42, 33, '#b33b38');
          rect(cx - 25, cy - 14, 50, 5, cream);
          for (let t = 0; t < 5; t++) rect(cx - 25 + t * 5, cy - 17 - t * 3, 50 - t * 10, 4, '#ff9679');
          text(-a, cx, cy + 7, 30, cream);
        } else if (a > 0)
          for (let j = 0; j < a; j++) {
            const bx = cx + (j - (a - 1) / 2) * 26,
              by = cy + (a === 1 ? 2 : j === 1 ? 10 : -5);
            dot(bx, by, 15, ink);
            dot(bx, by, 12, '#ff765b');
            dot(bx - 4, by - 4, 4, cream);
            line(bx, by - 9, bx + 2, by - 18, ink, 4);
            line(bx + 2, by - 14, bx + 10, by - 20, '#bded7b', 5);
          }
        if (k < f.n) text(label(k)[0], cx, 625, 20, cream);
        if (k % f.n === 0) text(Math.floor(k / f.n) + 1, 24, cy, 20, cream);
      }
      q.plots.forEach((v) => outline(v, cream));
      if (suggest >= 0) outline(lot(f, suggest), gold);
      if (p) outline(p, p.ok && !overlap(p) ? mint : gold);
      if (!q.done) {
        for (const k of [cursor, anchor])
          if (k >= 0) {
            const x = X(k) + 6,
              y = Y(k) + 6;
            rect(x, y, 17, 5, gold);
            rect(x, y, 5, 17, gold);
            rect(x + d - 29, y + d - 17, 17, 5, gold);
            rect(x + d - 17, y + d - 29, 5, 17, gold);
          }
      }
    }
    function update(act = 0) {
      const p = preview(),
        used = q.board.filter((i) => i >= 0).length,
        open = q.board[cursor] === -1;
      const info = f.cells[cursor];
      const msg = q.done
        ? 'Every barn supplied. ' + (3 - s.tips[s.page]) + ' / 3 stars. Try the next farm.'
        : report ||
          (p
            ? 'From ' +
              label(anchor) +
              ' to ' +
              label(cursor) +
              ' · ' +
              p.barns.length +
              (p.barns.length === 1 ? ' barn, ' : ' barns, ') +
              apples(p.fruit) +
              '. Pick the other corner.'
            : !open
              ? 'Fenced plot. Tap to remove this fence.'
              : s.page === 0 && !log().length
                ? 'Drag a rectangle around the barn marked 3 and three apples, or tap two opposite corners.'
                : 'Fence every square. Each rectangle needs one barn and its exact apple count.');
      metrics(
        ['Barns', log().length + '/' + f.barns.length],
        ['Meadow', f.cells.length - used],
        ['Hint cost', s.tips[s.page] ? '−' + s.tips[s.page] : '0'],
        ['Stars', s.stars.reduce((a, b) => a + b, 0) + '/48'],
      );
      say(msg);
      c.setAttribute(
        'aria-label',
        f.name +
          '. ' +
          msg +
          ' ' +
          label(cursor) +
          ' ' +
          (info < 0 ? 'Barn ' + -info : apples(info)) +
          '. ' +
          f.cells
            .map((a, i) => (a ? label(i) + (a < 0 ? ' barn ' + -a : ' fruit ' + a) : ''))
            .filter(Boolean)
            .join(', '),
      );
      undo.disabled = !anchorSet() && !log().length;
      hint.disabled = q.done || suggest >= 0;
      retry.disabled = !log().length && !s.tips[s.page] && !anchorSet();
      score(
        s.stars.reduce((a, b) => a + b, 0),
        act,
      );
      draw();
    }
    function anchorSet() {
      return anchor !== -1;
    }
    function reload() {
      q = replay(f, log());
      if (!q) {
        s.logs[s.page] = [];
        q = replay(f, log());
      }
      if (q.done) s.stars[s.page] = Math.max(s.stars[s.page], 3 - s.tips[s.page]);
    }
    function resetPick() {
      anchor = suggest = -1;
      report = '';
      drag = null;
    }
    function open(d) {
      s.page = (s.page + d + 16) % 16;
      f = farms[s.page];
      resetPick();
      reload();
      cursor = 0;
      update();
    }
    function finish(k) {
      cursor = k;
      const p = preview();
      resetPick();
      if (overlap(p)) report = 'Fences cannot overlap. Tap an existing plot to remove it.';
      else if (p.barns.length !== 1)
        report = 'Found ' + p.barns.length + ' barns. Each plot needs exactly one.';
      else if (!p.ok) report = apples(p.fruit) + ' here. This barn needs ' + p.need + '.';
      else {
        log().push(p.code);
        reload();
        if (!q.done && f.barns.length === log().length)
          report = 'Some meadow remains. Remove a fence and extend its plot.';
      }
      update(Number(!report));
    }
    function choose(k) {
      if (k < 0 || q.done) return;
      if (anchorSet()) {
        if (k === anchor) {
          resetPick();
          update();
        } else finish(k);
        return;
      }
      resetPick();
      cursor = k;
      if (q.board[k] !== -1) {
        log().splice(q.board[k], 1);
        reload();
      } else anchor = k;
      update();
    }
    function move(x, y) {
      if (q.done) return;
      cursor = (((cursor % f.n) + x + f.n) % f.n) + ((Math.floor(cursor / f.n) + f.n + y) % f.n) * f.n;
      report = '';
      update();
    }
    const undo = button('Undo', () => {
      if (!anchorSet()) log().pop();
      resetPick();
      reload();
      update();
    });
    const hint = button('Hint', () => {
      resetPick();
      const codes = solve(f, [], 1)[0],
        wrong = log().find((v) => !codes.includes(v));
      suggest = wrong ?? codes.find((v) => !log().includes(v));
      const p = lot(f, suggest);
      cursor = p.code >> 6;
      report =
        (wrong === undefined ? 'Fence ' : 'Remove ') +
        label(cursor) +
        ' to ' +
        label(p.area.at(-1)) +
        (wrong === undefined ? ' for ' + apples(p.fruit) + '.' : ' to leave room for the other barns.');
      s.tips[s.page] = Math.min(2, s.tips[s.page] + 1);
      update();
    });
    const retry = button('Retry farm', () => {
      s.logs[s.page] = [];
      s.tips[s.page] = 0;
      open(0);
    });
    button('Previous', () => open(-1));
    button('Next farm', () => open(1));
    hotkeys({
      ArrowRight: () => move(1, 0),
      ArrowLeft: () => move(-1, 0),
      ArrowDown: () => move(0, 1),
      ArrowUp: () => move(0, -1),
      Enter: () => choose(cursor),
      u: () => undo.click(),
      h: () => hint.click(),
      r: () => retry.click(),
      j: () => open(-1),
      n: () => open(1),
      Escape: () => {
        resetPick();
        update();
      },
    });
    function hit(e) {
      const [x, y] = point(e);
      return x < 50 || y < 45 || x >= 610 || y >= 605
        ? -1
        : Math.floor((x - 50) / size()) + f.n * Math.floor((y - 45) / size());
    }
    c.onpointerdown = (e) => {
      const k = hit(e);
      if (k < 0 || q.done || drag !== null) return;
      if (anchorSet() || q.board[k] !== -1) {
        choose(k);
        return;
      }
      choose(k);
      drag = e.pointerId ?? 0;
      c.setPointerCapture?.(drag);
    };
    c.onpointermove = (e) => {
      if (drag !== (e.pointerId ?? 0)) return;
      const k = hit(e);
      if (k >= 0 && k !== cursor) {
        cursor = k;
        update();
      }
    };
    c.onpointerup = (e) => {
      if (drag !== (e.pointerId ?? 0)) return;
      const k = hit(e);
      drag = null;
      if (k >= 0 && k !== anchor) finish(k);
      else if (k < 0) {
        resetPick();
        update();
      }
    };
    c.onpointercancel = c.onlostpointercapture = () => {
      if (drag !== null) {
        resetPick();
        update();
      }
    };
    guide(
      'Cover the whole meadow with rectangular plots. Each needs exactly one barn and the number of apples on its door. Count both fruits on double trees. Drag or tap two opposite corners. Arrows and Enter also work. Tap a fenced plot to remove it, or U to undo. H shows a correct plot or a fence blocking the solution. Hints cost one star each down to one. Retry with R, change farms with J/N.',
    );
    open(0);
  }
  if (typeof module !== 'undefined')
    module.exports = { deeds, farms, field, lot, replay, options, solve };
  else root.Cabinets.games.deeds = deeds;
})(globalThis);
