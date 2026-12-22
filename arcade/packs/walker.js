(function (root) {
  'use strict';
  // Desktops are seven by five slots. Each window spans two slots in both directions.
  // Edges clockwise from top left, numbered 0–7, are the doorway locations.
  const edges = [
    [0, -1],
    [1, -1],
    [2, 0],
    [2, 1],
    [1, 2],
    [0, 2],
    [-1, 1],
    [-1, 0],
  ];
  const opposite = [5, 4, 7, 6, 1, 0, 3, 2];
  const delta = [-7, 1, 7, -1];
  const initial = (r) => ({ pos: r.boxes.map((b) => b[0]), at: 0, keys: 0 });
  function spaces(p) {
    return [p, p + 1, p + 7, p + 8];
  }
  function slide(r, s, i, d) {
    const axis = r.boxes[i][2];
    if ((axis === 'x' && !(d % 2)) || (axis === 'y' && d % 2) || axis === '!') return null;
    const a = s.pos[i],
      b = a + delta[d];
    if (b < 0 || b >= 28 || b % 7 > 5 || Math.abs((a % 7) - (b % 7)) > 1) return null;
    const cells = spaces(b);
    if (cells.some((c) => r.holes.includes(c))) return null;
    for (const [j, n] of s.pos.entries())
      if (j !== i && spaces(n).some((c) => cells.includes(c))) return null;
    const pos = s.pos.slice();
    pos[i] = b;
    return { ...s, pos };
  }
  function bridges(r, s, i = s.at) {
    const results = [];
    for (const char of r.boxes[i][1]) {
      const k = +char,
        [dx, dy] = edges[k],
        x = (s.pos[i] % 7) + dx,
        y = Math.floor(s.pos[i] / 7) + dy;
      if (x < 0 || x >= 7 || y < 0 || y >= 5) continue;
      const dest = x + 7 * y,
        back = opposite[k];
      const j = s.pos.findIndex((p, n) => n !== i && spaces(p).includes(dest));
      if (j < 0 || !r.boxes[j][1].includes(String(back))) continue;
      const [bx, by] = edges[back];
      if (
        (s.pos[j] % 7) + bx !== x - [0, 1, 0, -1][Math.floor(k / 2)] ||
        Math.floor(s.pos[j] / 7) + by !== y - [-1, 0, 1, 0][Math.floor(k / 2)]
      )
        continue;
      results.push([j, k]);
    }
    return results;
  }
  function move(r, s, cmd) {
    if (cmd < 16) return slide(r, s, cmd >> 2, cmd % 4);
    const j = cmd - 16;
    if (!bridges(r, s).some(([v]) => v === j)) return null;
    const keys = s.keys | (j === 1 ? 1 : j === 2 ? 2 : 0);
    if (j === 3 && keys !== 3) return null;
    return { ...s, at: j, keys };
  }
  function solve(r, state = initial(r)) {
    const queue = [[state, []]],
      seen = new Set();
    for (const [s, path] of queue) {
      if (s.at === 3) return path;
      const key = s.pos.reduce((a, v) => a * 28 + v, s.at * 4 + s.keys);
      if (seen.has(key)) continue;
      seen.add(key);
      for (let i = 0; i < 20; i++) {
        const next = move(r, s, i);
        if (next) queue.push([next, path.concat(i)]);
      }
    }
    return null;
  }
  const rooms = [
    {
      boxes: [
        [23, '01', 'y'],
        [4, '467', '!'],
        [2, '2354', '!'],
        [18, '1', '!'],
      ],
      holes: [],
      par: 4,
    },
    {
      boxes: [
        [23, '0123467', 'x'],
        [2, '24567', 'y'],
        [11, '01234567', 'x'],
        [7, '01234567', 'x'],
      ],
      holes: [27],
      par: 5,
    },
    {
      boxes: [
        [1, '123457', 'x'],
        [25, '0134567', '*'],
        [16, '0247', 'x'],
        [11, '01234567', '*'],
      ],
      holes: [],
      par: 6,
    },
    {
      boxes: [
        [10, '01234567', 'x'],
        [24, '0234567', 'y'],
        [1, '0134567', '*'],
        [12, '01234567', 'x'],
      ],
      holes: [3, 22],
      par: 6,
    },
    {
      boxes: [
        [15, '12347', 'x'],
        [25, '01234567', 'x'],
        [2, '01247', 'y'],
        [11, '01345', 'x'],
      ],
      holes: [34],
      par: 7,
    },
    {
      boxes: [
        [22, '04567', 'y'],
        [3, '0134567', '*'],
        [17, '012367', 'y'],
        [19, '01234567', '!'],
      ],
      holes: [],
      par: 8,
    },
    {
      boxes: [
        [3, '012356', 'x'],
        [12, '02467', 'y'],
        [14, '012457', '*'],
        [23, '0123467', 'y'],
      ],
      holes: [26],
      par: 9,
    },
    {
      boxes: [
        [19, '0134567', '*'],
        [24, '2456', 'y'],
        [22, '24567', 'y'],
        [5, '01234567', 'y'],
      ],
      holes: [15, 28],
      par: 10,
    },
    {
      boxes: [
        [5, '013567', 'x'],
        [24, '023456', 'x'],
        [9, '1236', 'y'],
        [21, '01234567', 'y'],
      ],
      holes: [],
      par: 10,
    },
    {
      boxes: [
        [12, '012456', 'x'],
        [24, '1236', '*'],
        [22, '14567', 'x'],
        [0, '013457', 'y'],
      ],
      holes: [],
      par: 11,
    },
    {
      boxes: [
        [16, '1256', 'x'],
        [4, '013456', 'y'],
        [14, '24567', 'y'],
        [2, '467', '*'],
      ],
      holes: [30],
      par: 12,
    },
    {
      boxes: [
        [25, '4567', 'y'],
        [22, '12356', '*'],
        [0, '123567', 'x'],
        [9, '0345', '*'],
      ],
      holes: [14, 20],
      par: 13,
    },
    {
      boxes: [
        [24, '01456', 'y'],
        [12, '0345', 'x'],
        [9, '02356', 'x'],
        [22, '12567', 'x'],
      ],
      holes: [4],
      par: 14,
    },
    {
      boxes: [
        [16, '0257', 'x'],
        [12, '46', '*'],
        [14, '123456', 'x'],
        [2, '2347', 'y'],
      ],
      holes: [],
      par: 14,
    },
  ];
  function walker(u) {
    const { s, guide, metrics, button, say, canvas, hotkeys, score, keys } = u;
    const { c, rect, line, bg, text, dot, point } = canvas(
      'Window Walker. Slide windows to join pairs of doors.',
      700,
      490,
    );
    const colors = ['#9ecaff', '#ffbe79', '#e499ff', '#8ff5b8'],
      labels = ['A', 'B', 'C', 'D'],
      directions = ['Up', 'Right', 'Down', 'Left'];
    let r,
      a,
      history,
      selected,
      drag = null,
      hints = 0,
      walk = null;
    const boxes = labels.map((label, i) =>
      button(label, () => {
        selected = i;
        show();
      }),
    );
    const arrows = ['↑', '→', '↓', '←'].map((label, i) => {
      const b = button(label, () => step(selected * 4 + i));
      b.setAttribute('aria-label', directions[i]);
      return b;
    });
    const transfers = labels.map((name, i) =>
      button('Walk to ' + name, () => step(16 + i), keys, 'primary'),
    );
    const undo = button('Undo', back);
    button('Retry', () => load(s.page));
    button('Hint', () => {
      if (a.at === 3) return;
      const path = solve(r, a);
      if (!path) {
        say('No route from here. Undo or retry.');
        return;
      }
      const k = path[0];
      hints++;
      say(
        (k < 16
          ? 'Move ' + labels[k >> 2] + ' ' + directions[k % 4].toLowerCase()
          : 'Walk to ' + labels[k - 16]) +
          '. ' +
          path.length +
          ' moves left on this route.',
      );
    });
    const prev = button('‹ Desk', () => load(s.page - 1)),
      next = button('Next desk ›', () => load(s.page + 1));
    guide(
      'The little walker starts in A. Slide whole windows, including the one you are in, by dragging or selecting A–D and using arrows. Match door tabs on touching sides. A bright bridge means you can walk across. Tap that window or choose Walk to. Collect both keys in B and C before entering D. Pinned windows and red blocks stay fixed. Z undoes one move. Match par without hints for a gold desk.',
    );
    function load(n) {
      s.page = n;
      r = rooms[n];
      a = initial(r);
      selected = 0;
      history = [];
      walk = null;
      hints = 0;
      drag = null;
      say(!n ? 'Move A up once. Walk to C, then B, then D.' : 'Collect both keys and reach D.');
      show();
    }
    function back() {
      if (!history.length) return;
      a = history.pop();
      walk = null;
      selected = a.at;
      say('One move undone.');
      show();
    }
    function step(k) {
      if (a.at === 3) return false;
      const b = move(r, a, k);
      if (!b) {
        say(k === 19 && a.keys !== 3 ? 'D needs both keys.' : 'No connection. Align two door tabs.');
        return false;
      }
      if (k >= 16) {
        selected = b.at;
        walk = { from: a.pos[a.at], to: b.pos[b.at], t: 0 };
      } else walk = null;
      history.push(a);
      a = b;
      if (a.at === 3) {
        s.cleared = Math.max(s.cleared, s.page + 1);
        const gold = history.length === r.par && !hints;
        if (gold) s.gold |= 1 << s.page;
        say(
          (gold ? '★ Perfect desk! ' : 'Exit reached! ') +
            (s.page === rooms.length - 1 ? 'All desktops cleared.' : 'Try the next desktop.'),
        );
      } else
        say(
          a.keys === 3
            ? 'Both keys in hand. Head for D.'
            : k >= 16
              ? 'Now in ' + labels[a.at] + '.'
              : 'Window ' + labels[k >> 2] + ' moved.',
        );
      show();
      return true;
    }
    function show() {
      const done = a.at === 3;
      boxes.forEach((b, i) => b.setAttribute('aria-pressed', selected === i));
      arrows.forEach((b, d) => (b.disabled = done || !slide(r, a, selected, d)));
      transfers.forEach((b, i) => (b.hidden = done || !move(r, a, 16 + i)));
      undo.disabled = !history.length;
      prev.disabled = !s.page;
      next.disabled = s.page >= Math.min(s.cleared, rooms.length - 1);
      metrics(
        ['Desk', s.page + 1 + ' / ' + rooms.length],
        ['Walker', labels[a.at]],
        ['Moves', history.length + ' · par ' + r.par],
        ['Gold', s.gold.toString(2).replaceAll('0', '').length],
      );
      score(s.cleared);
      draw(0);
    }
    const shortcuts = { z: back };
    directions.forEach((name, d) => (shortcuts['Arrow' + name] = () => step(selected * 4 + d)));
    labels.forEach((name, i) => {
      shortcuts[name.toLowerCase()] = () => {
        selected = i;
        show();
      };
      shortcuts[String(i + 1)] = () => step(16 + i);
    });
    hotkeys(shortcuts);
    const center = (p) => [125 + (p % 7) * 90, 110 + Math.floor(p / 7) * 90];
    c.onpointerdown = (e) => {
      if (a.at === 3) return;
      const [x, y] = point(e);
      const i = a.pos.findIndex((p) => {
        const [cx, cy] = center(p);
        return Math.abs(x - cx) < 88 && Math.abs(y - cy) < 88;
      });
      if (i === -1) return;
      selected = i;
      drag = { i, x, y, moved: false };
      c.setPointerCapture(e.pointerId);
      show();
    };
    c.onpointermove = (e) => {
      if (!drag) return;
      const [x, y] = point(e),
        dx = x - drag.x,
        dy = y - drag.y;
      if (Math.max(Math.abs(dx), Math.abs(dy)) < 52) return;
      const d = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 1 : 3) : dy > 0 ? 2 : 0;
      drag.moved = true;
      if (step(drag.i * 4 + d)) {
        drag.x += [0, 90, 0, -90][d];
        drag.y += [-90, 0, 90, 0][d];
      }
    };
    c.onpointerup = () => {
      if (drag && !drag.moved && bridges(r, a).some(([j]) => j === drag.i)) step(16 + drag.i);
      drag = null;
    };
    c.onlostpointercapture = c.onpointercancel = () => (drag = null);
    function draw(dt) {
      bg('#171830');
      for (let i = 0; i < 35; i++) {
        const x = 35 + (i % 7) * 90,
          y = 20 + Math.floor(i / 7) * 90;
        rect(x + 2, y + 2, 86, 86, r.holes.includes(i) ? '#753654' : '#202344');
        if (r.holes.includes(i)) text('×', x + 45, y + 45, 58, '#f885a5');
      }
      for (const [i, p] of a.pos.entries()) {
        const [x, y] = center(p),
          col = colors[i],
          axis = r.boxes[i][2];
        rect(x - 85, y - 85, 170, 170, selected === i ? '#fff' : col);
        rect(x - 80, y - 80, 160, 160, '#191b35');
        rect(x - 80, y - 80, 160, 39, col);
        text(labels[i], x - 58, y - 60, 27, '#11122d');
        text(
          { x: '↔', y: '↕', '!': 'PIN', '*': '✥' }[axis],
          x + 36,
          y - 60,
          axis === '!' ? 20 : 31,
          '#11122d',
        );
        for (const d of r.boxes[i][1]) {
          const [dx, dy] = edges[+d];
          const side = dx < 0 || dx > 1;
          const hx = x + Math.max(-83, Math.min(83, (dx - 0.5) * 90)),
            hy = y + Math.max(-83, Math.min(83, (dy - 0.5) * 90));
          rect(hx - (side ? 8 : 17), hy - (side ? 17 : 8), side ? 16 : 34, side ? 34 : 16, '#111126');
          rect(hx - (side ? 6 : 12), hy - (side ? 12 : 6), side ? 12 : 24, side ? 24 : 12, col);
        }
        if (i === 3) {
          rect(x - 31, y - 23, 62, 91, col);
          rect(x - 24, y - 16, 48, 84, '#222b3b');
          text(a.keys === 3 ? '→' : '×', x, y + 25, 40, col);
        } else if (i && !(a.keys & i)) {
          dot(x - 22, y + 11, 19, '#ffe677');
          dot(x - 22, y + 11, 9, '#191b35');
          rect(x - 8, y + 6, 46, 11, '#ffe677');
          rect(x + 28, y + 16, 10, 15, '#ffe677');
          rect(x + 10, y + 16, 9, 11, '#ffe677');
        } else text(i ? '✓' : 'HOME', x, y + 50, 20, col);
      }
      for (const [j, d] of bridges(r, a)) {
        const [x, y] = center(a.pos[a.at]),
          [dx, dy] = edges[d];
        const hx = x + Math.max(-90, Math.min(90, (dx - 0.5) * 90)),
          hy = y + Math.max(-90, Math.min(90, (dy - 0.5) * 90));
        const open = j !== 3 || a.keys === 3;
        dot(hx, hy, 23, open ? '#fff683' : '#fa798c');
        text(open ? ['↑', '→', '↓', '←'][Math.floor(d / 2)] : '×', hx, hy, 31, '#151834');
      }
      let [x, y] = center(a.pos[a.at]);
      if (walk) {
        walk.t = Math.min(1, walk.t + dt * 5);
        const [ox, oy] = center(walk.from);
        x = ox + (x - ox) * walk.t;
        y = oy + (y - oy) * walk.t - 30 * Math.sin(walk.t * Math.PI);
        if (walk.t === 1) walk = null;
      }
      rect(x - 22, y - 19, 44, 42, '#fbf9eb');
      rect(x - 17, y - 10, 34, 20, '#34315e');
      for (let k of [-1, 1]) {
        rect(x + 9 * k - 3, y - 6, 6, 9, '#8fffe6');
        rect(x + 11 * k - 6, y + 24, 12, 9, '#b3b7e7');
      }
    }
    load(s.page);
    u.loop(draw);
  }
  if (typeof module !== 'undefined')
    module.exports = { walker, rooms, move, solve, initial, spaces, bridges };
  else root.Cabinets.games.walker = walker;
})(globalThis);
