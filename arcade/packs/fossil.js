(function (root) {
  'use strict';
  // The digits also index the minerals in the finished specimen.
  const beds = [
    [
      'Shale',
      'Shark tooth',
      'The broad root stayed in the jaw as the point cut into prey.',
      '12221/11111/.212./.212./..2..',
    ],
    [
      'Estuary',
      'Ginkgo',
      'The fan splits in two. Look at the forked veins.',
      '21.12/12121/21212/.111./..1..',
    ],
    [
      'Clay',
      'Scallop',
      'The ribs radiate from a single hinge.',
      '.21112./2121212/1212121/1212121/.12121./..121../.11211.',
    ],
    [
      'Lignite',
      'Fern',
      'A young frond unrolls from a tight spiral.',
      '...2.../.2.1.2./.12121./...1.../1121211/.21112./...1...',
    ],
    [
      'Reef',
      'Ray',
      'The long tail survived as a fine impression in mud.',
      '...1.../..121../.21212./2112112/..121../...2.../...1...',
    ],
    [
      'Lagoon',
      'Minnow',
      'The eye socket is a hollow ring behind the snout.',
      '.....22../....121../1..11221./12111.121/1.1211111/12.11221./1...121../.....22../.........',
    ],
    [
      'Chalk',
      'Ammonite',
      'Chambers behind the head helped regulate buoyancy.',
      '..21112../.11...11./21.222.12/11.1.1.11/11.221.11/21....112/.1122111./..111.21./.......22',
    ],
    [
      'Peat',
      'Dragonfly',
      'A pair of wings for lift and another for steering.',
      '...212.../11..1..11/212.2.212/.2111112./..22122../.12.2.21./11..1..11/....2..../....1....',
    ],
    [
      'Slate',
      'Trilobite',
      'Three parallel lobes run the length of the shell.',
      '..11111../.1212121./11.121.11/211121112/.2121212./.1121211./..12121../..21212../...111...',
    ],
    [
      'Basalt',
      'Theropod track',
      'Three weight-bearing toes pressed into wet ash.',
      '....2..../....1..../.2.111.2./.11.1.11./..12121../..11111../...121.../...111.../....2....',
    ],
    [
      'Silt',
      'Sea lily',
      'A stalk anchored this animal in the current.',
      '1.1...1.1/2.2...2.2/121.2.121/.1212121./..11211../...121.../....2..../....1..../..11211..',
    ],
    [
      'Riverbed',
      'Longneck',
      'The tail balanced the weight of a remarkably long neck.',
      '.......211/.......1.2/......11../......12../..211111../.1112121../21.1211.../..21.12.../..11.11.../..12.12...',
    ],
  ];
  function clue(row) {
    return row
      .join('')
      .split(/0+/)
      .filter(Boolean)
      .map((x) => x.length);
  }
  const cache = new Map();
  function options(n, runs) {
    const key = n + '|' + runs;
    if (!cache.has(key)) {
      const masks = [];
      for (let mask = 0; mask < 2 ** n; mask++) {
        const row = Array.from({ length: n }, (_, i) => (mask >> i) & 1);
        if (String(clue(row)) === String(runs)) masks.push(row.map((x) => (x ? 1 : 2)));
      }
      cache.set(key, masks);
    }
    return cache.get(key);
  }
  const sites = beds.map(([name, title, caption, str]) => {
    const rows = str.split('/'),
      n = rows.length,
      rock = [...rows.join('')],
      answer = rock.map((x) => (x === '.' ? 2 : 1));
    const lines = Array.from({ length: n * 2 }, (_, i) => {
      const cells = Array.from({ length: n }, (_, j) => (i < n ? i * n + j : j * n + i - n));
      const runs = clue(cells.map((k) => +(answer[k] === 1)));
      return {
        cells,
        runs,
        patterns: options(n, runs),
        label: i < n ? 'Row ' + (i + 1) : 'Column ' + (i - n + 1),
      };
    });
    return { name, title, caption, n, answer, rock, lines, seed: name === 'Riverbed' ? 7 : -1 };
  });
  function analyze(site, marks) {
    let hint = null;
    for (const row of site.lines) {
      const { patterns, cells, label } = row;
      const fits = patterns.filter((p) => p.every((v, i) => !marks[cells[i]] || marks[cells[i]] === v));
      if (!fits.length) return { label, error: true, cells };
      const j = cells.findIndex((k, i) => !marks[k] && fits.every((p) => p[i] === fits[0][i]));
      if (j !== -1 && (!hint || hint.count > fits.length))
        hint = { label, cells, k: cells[j], v: fits[0][j], count: fits.length };
    }
    return hint;
  }
  function fossil({ s, score, metrics, button, say, canvas, hotkeys, guide }) {
    const { c, bg, point, rect, line, dot, text } = canvas(
      'Fossil grid. Paint mineral runs between gaps of bare stone.',
      560,
      560,
    );
    const bone = '#ffdf94',
      mint = '#90f7cb',
      ice = '#cfe5fa';
    let a,
      n,
      d,
      o,
      m,
      at,
      tool = 1,
      drag = null,
      history = [],
      redo = [],
      done = false,
      highlight = [];
    const [dig, cross] = ['1 · Dig', '2 · Stone'].map((label, i) => button(label, () => select(i + 1)));
    const undo = button('Undo', () => step(history, redo)),
      forward = button('Redo', () => step(redo, history));
    const clueBtn = button('Clue', hint),
      check = button('Check', audit);
    button('‹ Site', () => load(-1));
    button('Site ›', () => load(1));
    button('Re-dig', reset);
    function draw(message, act = 0) {
      const j = s.page;
      done = m.every((v, i) => (v === 1) === (a.answer[i] === 1));
      if (done) s.medals[j] = Math.max(s.medals[j], s.assist[j] ? 1 : 2);
      s.boards[j] = m.join('');
      const total = s.medals.filter(Boolean).length;
      score(total, act);
      metrics(
        ['Site', j + 1 + '/12 · ' + a.name],
        ['Tool', done ? 'Exhibit' : tool === 1 ? 'Dig' : 'Stone'],
        ['Exhibits', total + '/12'],
        ['Solo', s.medals.filter((x) => x === 2).length + '/12'],
      );
      undo.disabled = !history.length;
      forward.disabled = !redo.length;
      clueBtn.disabled = check.disabled = done;
      dig.setAttribute('aria-pressed', tool === 1);
      cross.setAttribute('aria-pressed', tool === 2);
      dig.textContent = (tool === 1 ? '✓ ' : '') + '1 · Dig';
      cross.textContent = (tool === 2 ? '✓ ' : '') + '2 · Stone';
      bg('#192432');
      if (done) {
        const k = 398 / n;
        text(a.title, 280, 43, 33, bone);
        for (let i = 0; i < 11; i++)
          for (let t = 0; t < 14; t++)
            line(
              t * 42,
              81 + i * 40 + Math.sin(t + i) * 9,
              (t + 1) * 42,
              81 + i * 40 + Math.sin(t + 1 + i) * 9,
              '#303947',
              6,
            );
        a.rock.forEach((v, i) => {
          if (v === '.') return;
          const x = 81 + (i % n) * k,
            y = 81 + Math.floor(i / n) * k;
          rect(x, y + 6, k, k, '#603d35');
          rect(x, y, k, k, v === '2' ? '#cf8951' : bone);
          rect(x, y, k, 4, '#fff3b888');
          for (let r = 0; r < 4; r++)
            rect(x + ((i * 7 + r * 23) % (k - 7)), y + ((i * 13 + r * 37) % (k - 6)), 5, 4, '#6b4a3b55');
        });
        text(s.assist[j] ? 'FIELD STUDY' : '★ SOLO FIND', 280, 525, 25, mint);
        say(a.caption + ' Open Site › to explore another bed.');
        return;
      }
      text('SITE', o / 2, o / 2 - 16, 18, ice);
      text(j + 1, o / 2, o / 2 + 10, 24, bone);
      for (const [i, row] of a.lines.entries()) {
        const vals = row.runs.length ? row.runs : [0],
          p = o + ((i % n) + 0.5) * d;
        const ok = row.patterns.some((p) =>
          p.every((v, t) => (m[row.cells[t]] ? v === m[row.cells[t]] : v === 2)),
        );
        const color = ok ? mint : row.cells.includes(at) ? bone : ice;
        vals.forEach((num, t) => {
          const q = o - (vals.length - t - 0.5) * 27;
          text(num, i < n ? q : p, i < n ? p : q, 24, color);
        });
      }
      m.forEach((v, i) => {
        const x = o + (i % n) * d,
          y = o + Math.floor(i / n) * d,
          u = x + d / 2,
          b = y + d / 2;
        const lit = at % n === i % n || Math.floor(at / n) === Math.floor(i / n);
        rect(x + 1, y + 1, d - 2, d - 2, v === 1 ? bone : lit ? '#516679' : '#354553');
        if (v === 1) {
          rect(x + 2, y + d - 7, d - 4, 5, '#cd9158');
          rect(x + 5, y + 5, d / 3, 4, '#fffae1');
          dot(x + d * 0.72, y + d * 0.5, 3, '#deae72');
        }
        if (v === 2) for (const z of [-1, 1]) line(u - 8, b - z * 8, u + 8, b + z * 8, ice, 3);
        if (i === a.seed) dot(u, b, 6, '#764d24');
        if (highlight.includes(i) || i === at) {
          const col = highlight.includes(i) ? '#ff6981' : mint;
          rect(x, y, d, 4, col);
          rect(x, y + d - 4, d, 4, col);
          rect(x, y, 4, d, col);
          rect(x + d - 4, y, 4, d, col);
        }
      });
      say(
        message ||
          'Numbers give fossil lengths in order. Leave at least one stone between runs.' +
            (a.seed >= 0 ? ' The dotted fragment is fixed.' : ''),
      );
    }
    function load(delta) {
      s.page = (s.page + delta + sites.length) % sites.length;
      a = sites[s.page];
      n = a.n;
      o = 15 + 27 * Math.max(3, ...a.lines.map((row) => row.runs.length));
      d = (547 - o) / n;
      const raw = s.boards[s.page];
      m = raw.length === n * n ? [...raw].map(Number) : a.answer.map(() => 0);
      if (a.seed >= 0) m[a.seed] = 1;
      history = [];
      redo = [];
      highlight = [];
      at = 0;
      drag = null;
      draw();
    }
    function remember() {
      history.push([m.slice(), s.assist[s.page]]);
      if (history.length > 300) history.shift();
      redo = [];
      highlight = [];
    }
    function step(from, to) {
      if (!from.length) return;
      drag = null;
      highlight = [];
      to.push([m, s.assist[s.page]]);
      [m, s.assist[s.page]] = from.pop();
      draw();
    }
    function reset() {
      remember();
      m = m.map((_, i) => +(i === a.seed));
      s.assist[s.page] = 0;
      at = 0;
      tool = 1;
      drag = null;
      draw('Fresh bed. Your exhibit record stays.');
    }
    function select(v) {
      tool = v;
      draw(
        v === 1
          ? 'Dig the gold squares. Tap again to erase.'
          : 'Cross out bare stone. Crosses are optional.',
      );
    }
    function paint(k, val) {
      if (done || k === a.seed || k < 0 || k >= m.length || m[k] === val) return;
      at = k;
      m[k] = val;
      draw('', 1);
    }
    function begin(k, v) {
      if (done || k === a.seed || k < 0) return;
      remember();
      drag = m[k] === v ? 0 : v;
      paint(k, drag);
    }
    function cell(e) {
      const [x, y] = point(e).map((v) => Math.floor((v - o) / d));
      return x < 0 || y < 0 || x >= n || y >= n ? -1 : y * n + x;
    }
    c.oncontextmenu = (e) => e.preventDefault();
    c.onpointerdown = (e) => {
      c.setPointerCapture?.(e.pointerId);
      drag = null;
      begin(cell(e), e.button === 2 ? 2 : tool);
    };
    c.onpointermove = (e) => {
      const k = cell(e);
      if (drag === null || k < 0) return;
      const step = Math.sign(k - at) * (at % n === k % n ? n : 1);
      if (k !== at && (Math.floor(k / n) === Math.floor(at / n) || k % n === at % n)) {
        for (let i = at + step; i !== k; i += step) paint(i, drag);
      }
      paint(k, drag);
    };
    c.onlostpointercapture = c.onpointerup = c.onpointercancel = () => (drag = null);
    function assisted() {
      s.assist[s.page] = 1;
      for (const item of history.concat(redo)) item[1] = 1;
    }
    function audit() {
      if (done) return;
      assisted();
      highlight = m.flatMap((v, i) => (v && v !== a.answer[i] ? [i] : []));
      draw(
        highlight.length
          ? 'Red marks disagree with the fossil. Tap them again to erase.'
          : 'Every mark agrees. Look for overlapping runs.',
      );
    }
    function hint() {
      if (done) return;
      if (m.some((v, i) => v && v !== a.answer[i])) return audit();
      const h = analyze(a, m);
      if (!h) return;
      assisted();
      at = h.k;
      highlight = [];
      draw(
        h.label +
          ' fits ' +
          h.count +
          (h.count === 1 ? ' way.' : ' ways.') +
          ' Every fit puts ' +
          (h.v === 1 ? 'a fossil' : 'stone') +
          ' at the cursor (row ' +
          (1 + Math.floor(at / n)) +
          ', column ' +
          (1 + (at % n)) +
          ').',
      );
    }
    function move(x, y) {
      if (!done) {
        at = (((at % n) + x + n) % n) + n * ((Math.floor(at / n) + n + y) % n);
        draw();
      }
    }
    hotkeys({
      1: () => select(1),
      2: () => select(2),
      ArrowLeft: () => move(-1, 0),
      ArrowRight: () => move(1, 0),
      ArrowUp: () => move(0, -1),
      ArrowDown: () => move(0, 1),
      x: () => {
        begin(at, tool);
        drag = null;
      },
      z: () => step(history, redo),
      y: () => step(redo, history),
      h: hint,
      c: audit,
      n: () => load(1),
      p: () => load(-1),
      r: reset,
    });
    guide(
      'Tap or drag to dig. A clue of 2 1 means two touching fossil squares, a gap of at least one stone, then one fossil square. Green clues match your digs. Right-click or use Stone for optional crosses. Arrows move, X marks, Z and Y undo and redo. H explains one deduction, C checks mistakes. Avoid both for a solo find. Re-dig starts a fresh attempt.',
    );
    load(0);
  }
  if (typeof module !== 'undefined') module.exports = { fossil, sites, analyze };
  else root.Cabinets.games.fossil = fossil;
})(globalThis);
