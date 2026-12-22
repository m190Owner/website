(function (root) {
  'use strict';
  const keys = ['a', 'q', 'w', 'd', 'x', 'z'],
    arrows = ['←', '↖', '↗', '→', '↘', '↙'];
  function xy(n) {
    const y = Math.floor(n / 7);
    return [(n % 7) + (y % 2) * 0.5, y * Math.sqrt(0.75)];
  }
  function around(n) {
    const l = n + (Math.floor(n / 7) % 2) - 1;
    return [n - 1, l - 7, l - 6, n + 1, l + 8, l + 7].map((i) =>
      i < 0 || i >= 49 || Math.abs(xy(i)[0] - xy(n)[0]) > 1 ? -1 : i,
    );
  }
  function field([name, path, buds, wind, tunnel]) {
    const start = path[0],
      home = path.at(-1),
      gates = buds.map((i) => path[i]),
      gusts = new Map(wind.map((i) => [path[i], path[i + 1]])),
      holes = tunnel ? [path[tunnel], path[tunnel + 1]] : [];
    const cells = path.slice().sort((a, b) => a - b);
    return { name, path, cells, gates, gusts, holes, start, home };
  }
  function options(f, trail) {
    const at = trail.at(-1),
      gate = f.gates.find((n) => !trail.includes(n)),
      wind = f.gusts.get(at);
    return around(at).filter(
      (i) =>
        f.cells.includes(i) &&
        !trail.includes(i) &&
        (wind === undefined || wind === i) &&
        (!f.gates.includes(i) || i === gate) &&
        (i !== f.home || trail.length === f.cells.length - 1),
    );
  }
  function advance(f, trail, to) {
    if (!options(f, trail).includes(to)) return trail;
    return f.holes.includes(to) ? [...trail, to, f.holes.find((i) => i !== to)] : [...trail, to];
  }
  function rewind(f, trail) {
    if (trail.length <= 1) return trail;
    return trail.slice(0, f.holes.includes(trail.at(-1)) ? -2 : -1);
  }
  // Name, unique route, numbered flowers, wind cells and first tunnel mouth.
  // Indices after the route refer to steps on it. A zero means no tunnel.
  const fields = [
    ['First light', [31, 24, 25, 19, 18, 17, 23], [3, 4], [], 0],
    ['The crook', [10, 17, 23, 22, 30, 36, 37, 38, 32], [3, 4], [], 0],
    ['Clover bend', [32, 25, 19, 18, 10, 9, 8, 16, 22, 23, 31], [2, 7, 8], [], 0],
    ['Kettle hill', [9, 16, 23, 31, 37, 38, 32, 25, 19, 18, 10, 11], [2, 3, 5], [], 0],
    ['West breeze', [33, 39, 32, 31, 23, 17, 10, 11, 12, 19, 26, 25, 24], [3, 5, 9], [10], 0],
    ['Peach wind', [19, 25, 26, 33, 39, 32, 38, 37, 30, 23, 22, 15, 16, 9], [2, 4, 5], [1], 0],
    ['Dandelion', [39, 33, 32, 31, 23, 30, 29, 22, 15, 8, 16, 17, 10, 11, 12], [3, 4, 7, 12], [10], 0],
    [
      'Saffron lane',
      [39, 38, 32, 33, 26, 25, 24, 17, 16, 22, 15, 8, 9, 10, 11, 12],
      [5, 9, 12, 13],
      [7, 4],
      0,
    ],
    [
      'Twin sails',
      [31, 37, 30, 29, 22, 23, 16, 15, 8, 9, 10, 18, 24, 25, 19, 12, 11],
      [2, 4, 5, 12],
      [8, 6],
      0,
    ],
    [
      'Rabbit hole',
      [25, 24, 18, 11, 12, 19, 26, 33, 39, 40, 10, 9, 8, 15, 16, 22, 29, 30],
      [4, 13, 14, 15],
      [],
      9,
    ],
    [
      'The long jump',
      [21, 15, 16, 23, 31, 32, 25, 33, 39, 38, 37, 30, 29, 35, 40, 34, 26, 20, 19],
      [3, 5, 6, 12, 16],
      [],
      13,
    ],
    [
      'Echo valley',
      [18, 10, 11, 19, 20, 7, 15, 21, 29, 36, 30, 23, 22, 16, 17, 24, 32, 31, 37],
      [3, 7, 11, 13, 16],
      [12, 2],
      4,
    ],
    [
      'Foxgloves',
      [29, 35, 36, 30, 37, 31, 38, 32, 25, 24, 23, 16, 22, 21, 15, 7, 8, 20, 26, 34],
      [11, 12, 13, 14, 15],
      [4, 3, 7],
      16,
    ],
    [
      'Pink canyon',
      [31, 30, 29, 21, 22, 15, 7, 12, 20, 19, 25, 33, 26, 34, 40, 39, 38, 32, 24, 17, 10],
      [11, 12, 13, 14, 15],
      [3, 8, 1],
      6,
    ],
    [
      'Silk roads',
      [21, 29, 35, 36, 37, 31, 38, 39, 33, 25, 32, 24, 17, 9, 8, 16, 11, 12, 19, 26, 34, 40],
      [3, 4, 5, 9, 10],
      [8, 2, 20],
      15,
    ],
    [
      'Thistle maze',
      [30, 23, 24, 18, 10, 11, 19, 25, 33, 40, 39, 32, 38, 35, 36, 29, 21, 15, 7, 8, 9, 17, 16],
      [2, 4, 8, 14, 17],
      [6, 10, 16, 20],
      12,
    ],
    [
      'Swallowtail',
      [15, 7, 8, 16, 23, 24, 31, 38, 32, 33, 25, 19, 20, 12, 11, 10, 9, 17, 18, 21, 22, 30, 37, 36],
      [5, 7, 8, 12, 17],
      [4, 6, 20, 16],
      18,
    ],
    [
      'Honey moon',
      [
        33, 39, 40, 34, 26, 19, 12, 11, 18, 30, 29, 35, 36, 37, 38, 32, 25, 24, 31, 23, 17, 16, 15, 21,
        22,
      ],
      [6, 10, 12, 16, 20],
      [14, 17, 5, 7],
      8,
    ],
  ].map(field);
  function restore(f, log) {
    let t = [f.start];
    for (const n of log) {
      const next = advance(f, t, n);
      if (next === t) break;
      t = next;
    }
    return t;
  }
  function layout(f) {
    const pairs = f.cells.map(xy),
      xs = pairs.map((p) => p[0]),
      ys = pairs.map((p) => p[1]);
    const [l, r, a, b] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
    const pitch = Math.min(124, 666 / (r - l + 1.12), 470 / (b - a + 1.25));
    return {
      pitch,
      pos(n) {
        const [x, y] = xy(n);
        return [350 + pitch * (x - (l + r) / 2), 283 + pitch * (y - (a + b) / 2)];
      },
    };
  }
  function clue(f, t) {
    const i = t.findIndex((n, i) => f.path[i] !== n);
    if (i < 0) return { next: f.path[t.length], back: 0 };
    return { next: t[i - 1], back: t.length - i };
  }
  function pollen(u) {
    const { s, button, canvas, metrics, hotkeys, say, score, guide } = u;
    const { rect, text, line, dot, c, ctx, point } = canvas(
      'Honeycomb Trail. Trace a route from the bee past every flower in order to the hive. Use Q W, A D, Z X for the six compass directions.',
      700,
      536,
    );
    const ink = '#142838',
      jade = '#1c494a',
      cream = '#fff1c0',
      gold = '#ffd364',
      mint = '#8cf2b1',
      pink = '#ffadcc',
      violet = '#c7a5ff';
    let f,
      t,
      map,
      tip = null,
      dragging = false,
      prev = -1;
    function load() {
      f = fields[s.page];
      map = layout(f);
      t = restore(f, s.logs[s.page]);
      s.logs[s.page].length = t.length - 1 - (f.holes.some((n) => t.includes(n)) ? 1 : 0);
      tip = null;
      dragging = false;
      refresh();
    }
    function hex(x, y, r, col) {
      ctx.beginPath();
      for (let i = 0; i < 6; i++) {
        const a = (i * Math.PI) / 3,
          px = x + Math.sin(a) * r,
          py = y - Math.cos(a) * r;
        if (!i) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fillStyle = col;
      ctx.fill();
    }
    function bee(x, y, r) {
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(r / 50, r / 50);
      for (const d of [-1, 1]) {
        dot(15 * d, -13, 14, cream);
        dot(15 * d, -13, 9, '#9ddfea');
      }
      dot(0, 5, 24, ink);
      dot(0, 5, 20, gold);
      rect(-12, -11, 7, 32, ink);
      rect(1, -14, 6, 37, ink);
      dot(16, 3, 13, ink);
      dot(20, 1, 4, cream);
      dot(21, 1, 2, ink);
      ctx.restore();
    }
    function draw() {
      const r = map.pitch * 0.54,
        pos = map.pos,
        at = t.at(-1),
        choices = options(f, t),
        next = f.gates.find((i) => !t.includes(i));
      rect(0, 0, 700, 536, ink);
      rect(0, 0, 700, 45, '#1e3d43');
      text(f.name, 20, 24, 25, cream, 'left');
      text(
        at === f.home
          ? 'HOME SAFE'
          : next !== undefined
            ? 'NEXT   ' + (1 + f.gates.indexOf(next))
            : t.length === f.cells.length - 1
              ? 'TO THE HIVE'
              : 'FILL THE GAPS',
        680,
        24,
        24,
        gold,
        'right',
      );
      for (let i = 0; i < 70; i++)
        dot((257 * i + 64) % 700, 55 + ((421 * i) % 478), 1 + (i % 3), '#275057');
      for (const n of f.cells) {
        const [x, y] = pos(n),
          seen = t.includes(n),
          open = choices.includes(n),
          num = f.gates.indexOf(n) + 1;
        hex(x, y + 4, r, '#091e2c');
        hex(
          x,
          y,
          r,
          n === tip?.next ? pink : n === at ? gold : open ? mint : seen ? '#937549' : '#476e71',
        );
        hex(x, y, r - (n === tip?.next ? 9 : 4), seen ? '#674931' : open ? '#276053' : jade);
        if (seen) continue;
        if (n === f.home) {
          for (let j = 0; j < 4; j++) {
            const w = (0.22 + 0.1 * j) * r,
              h = y + r * (j * 0.23 - 0.4);
            line(x - w, h, x + w, h, gold, r * 0.22);
          }
          dot(x, y + r * 0.22, r * 0.17, ink);
        } else if (f.holes.includes(n)) {
          dot(x, y, r * 0.58, violet);
          dot(x, y, r * 0.44, ink);
          dot(x, y, r * 0.27, violet);
          dot(x, y, r * 0.18, ink);
        } else if (f.gusts.has(n)) {
          const idx = around(n).indexOf(f.gusts.get(n));
          text(arrows[idx], x, y, r * 0.94, '#a0eaff');
        } else {
          const scale = num ? 1 : 0.62;
          for (let j = 0; j < 6; j++) {
            const a = (j * Math.PI) / 3;
            dot(
              x + Math.cos(a) * r * 0.43 * scale,
              y + Math.sin(a) * r * 0.43 * scale,
              r * 0.23 * scale,
              num ? (n === next ? gold : pink) : cream,
            );
          }
          dot(x, y, r * (num ? 0.43 : 0.19), num ? ink : gold);
          if (num) text(num, x, y + 1, r * 0.63, cream);
        }
      }
      for (let i = 1; i < t.length; i++) {
        const [x, y] = pos(t[i - 1]),
          [a, b] = pos(t[i]);
        if (f.holes.includes(t[i]) && f.holes.includes(t[i - 1])) continue;
        line(x, y, a, b, ink, 14);
        line(x, y, a, b, gold, 7);
      }
      for (const n of t) {
        const [x, y] = pos(n);
        if (f.holes.includes(n)) {
          dot(x, y, r * 0.38, violet);
          dot(x, y, r * 0.23, ink);
        } else {
          dot(x, y, 10, ink);
          dot(x, y, 6, cream);
        }
        if (tip?.next === n) dot(x, y, 13, pink);
      }
      bee(...pos(at), r);
      if (at === f.home)
        for (let i = 0; i < 16; i++) {
          const [x, y] = pos(at);
          dot(
            x + r * 0.78 * Math.cos((i * Math.PI) / 8),
            y + r * 0.78 * Math.sin((i * Math.PI) / 8),
            3,
            cream,
          );
        }
    }
    function refresh(msg = '', act = 0) {
      const k = s.page,
        won = t.at(-1) === f.home,
        opts = options(f, t),
        next = f.gates.findIndex((n) => !t.includes(n));
      if (won) s.best[k] = Math.max(s.best[k], s.help[k] ? 1 : 2);
      score(
        s.best.reduce((a, b) => a + b, 0),
        act,
      );
      metrics(
        ['Garden', k + 1 + ' / 18'],
        ['Visited', t.length + ' / ' + f.cells.length],
        ['Hints', s.help[k]],
        ['Gold', s.best.filter((n) => n === 2).length + ' / 18'],
      );
      undo.disabled = t.length === 1;
      hint.disabled = won;
      for (const [i, b] of directions.entries()) b.disabled = !opts.includes(around(t.at(-1))[i]);
      say(
        msg ||
          (won
            ? s.help[k]
              ? 'One star! Retry without hints for gold.'
              : 'Gold honey! Two stars for a hint-free flight.'
            : !opts.length
              ? 'No way forward. Tap an earlier cell to rewind or ask for a hint.'
              : f.gusts.has(t.at(-1))
                ? 'The wind carries you in just one direction. Take the highlighted exit.'
                : (next >= 0
                    ? 'Find flower ' + (next + 1) + ' in order. '
                    : t.length === f.cells.length - 1
                      ? 'Fly into the hive! '
                      : 'Visit every open cell before the hive. ') +
                  (f.holes.includes(t.at(-1))
                    ? 'Start a new stroke at the far ring.'
                    : 'Mint edges show your moves.')),
      );
      draw();
    }
    function go(n) {
      if (n === -1 || n === t.at(-1) || t.at(-1) === f.home) return;
      tip = null;
      if (t.includes(n)) {
        const dest = f.holes.includes(n) ? t.findLast((i) => f.holes.includes(i)) : n;
        while (dest !== t.at(-1)) {
          t = rewind(f, t);
          s.logs[s.page].pop();
        }
        refresh();
        return;
      }
      const next = advance(f, t, n);
      if (next === t) {
        refresh(
          n === f.home
            ? 'Leave the hive for last.'
            : f.gates.includes(n)
              ? 'Visit adjacent flowers in number order.'
              : 'Choose a touching cell with a mint border.',
        );
        return;
      }
      if (next.length > t.length + 1) dragging = false;
      s.logs[s.page].push(n);
      t = next;
      refresh('', 1);
    }
    const directions = keys.map((key, i) =>
      button(arrows[i] + ' ' + key.toUpperCase(), () => go(around(t.at(-1))[i])),
    );
    const undo = button('Undo', () => {
        if (t.length > 1) {
          tip = null;
          t = rewind(f, t);
          s.logs[s.page].pop();
          refresh();
        }
      }),
      hint = button('Hint', () => {
        if (t.at(-1) === f.home) return;
        tip = clue(f, t);
        s.help[s.page] = Math.min(99, s.help[s.page] + 1);
        const idx = around(t.at(-1)).indexOf(tip.next);
        refresh(
          tip.back
            ? 'This trail cuts off the hive. Rewind to the pink dot to try a different turn.'
            : 'Try ' + arrows[idx] + ' (' + keys[idx].toUpperCase() + ') toward the pink outline.',
        );
      });
    function page(d) {
      s.page = (s.page + d + fields.length) % fields.length;
      load();
    }
    button('Previous', () => page(-1));
    button('Retry garden', () => {
      s.logs[s.page] = [];
      s.help[s.page] = 0;
      load();
    });
    button('Next garden', () => page(1));
    hotkeys({
      ...Object.fromEntries(keys.map((key, i) => [key, () => directions[i].click()])),
      Backspace: () => undo.click(),
      h: () => hint.click(),
      ArrowRight: () => page(1),
      ArrowLeft: () => page(-1),
    });
    function touch(e) {
      const [x, y] = point(e),
        n = f.cells.find((i) => {
          const [a, b] = map.pos(i);
          return Math.hypot(x - a, y - b) < map.pitch * 0.48;
        });
      if (n === undefined || n === prev) return;
      prev = n;
      go(n);
    }
    c.style.touchAction = 'none';
    c.onpointerdown = (e) => {
      prev = -1;
      dragging = true;
      c.setPointerCapture?.(e.pointerId);
      touch(e);
    };
    c.onpointermove = (e) => {
      if (dragging) touch(e);
    };
    c.onpointerup =
      c.onpointercancel =
      c.onlostpointercapture =
        () => {
          dragging = false;
        };
    guide(
      'Visit every hex once and reach the striped hive last. Take numbered flowers in order. Tap or drag along mint edges, or use the six direction keys. Tap your trail to rewind. Blue arrows force your next exit. Purple rings jump to each other in one move. H gives a hint. Each garden awards one star, or two for a hint-free flight.',
    );
    load();
  }
  if (typeof module !== 'undefined')
    module.exports = { pollen, fields, around, advance, options, clue, rewind, restore, layout, keys };
  else root.Cabinets.games.pollen = pollen;
})(globalThis);
