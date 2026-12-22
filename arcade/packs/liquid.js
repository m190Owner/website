(function (root) {
  'use strict';
  // Water flows through the cells above the windows, following each title bar's slope.
  // Every drop is either in flight, collected, or lost.
  const stages = [
    [9, 23, [[33, 9, 15, 1]], []],
    [
      37,
      9,
      [
        [26, 7, 15, -1],
        [8, 15, 15, -1],
      ],
      [],
    ],
    [
      9,
      37,
      [
        [22, 8, 15, 1],
        [6, 14, 15, 1],
      ],
      [[3, 11, 11, 1]],
    ],
    [
      38,
      10,
      [
        [5, 6, 15, -1],
        [28, 12, 15, -1],
        [20, 17, 9, 1],
      ],
      [[31, 10, 11, 1]],
    ],
    [
      8,
      27,
      [
        [25, 5, 15, 1],
        [4, 12, 15, -1],
        [36, 18, 9, -1],
      ],
      [
        [5, 10, 9, -1],
        [33, 16, 9, -1],
      ],
    ],
    [
      39,
      11,
      [
        [13, 4, 15, -1],
        [3, 11, 15, -1],
        [27, 17, 9, 1],
        [10, 20, 9, -1],
      ],
      [
        [35, 9, 10, 1],
        [3, 18, 8, -1],
      ],
    ],
  ];
  function create(n) {
    const [source, bin, windows, fixed] = stages[n];
    return {
      source,
      bin,
      windows: windows.map((w) => w.slice()),
      fixed,
      drops: [],
      caught: 0,
      lost: 0,
      tick: 0,
      sent: 0,
      done: false,
    };
  }
  function advance(s) {
    if (s.done) return;
    const bars = s.windows.concat(s.fixed);
    if (s.tick++ % 2 === 0 && s.sent < 100) {
      const drift = [0, 0, 1, -1, 1, 0, -1, 0, 2, -2][s.sent % 10];
      s.drops.push([s.source + drift, 0, 0]);
      s.sent++;
    }
    const held = new Set();
    const next = [];
    for (let [x, y, age] of s.drops) {
      const roof = bars.find(([a, b, w]) => x >= a && x < a + w && b === y + 1);
      if (roof) {
        const dx = roof[3];
        if (!held.has(x + dx + ',' + y)) x += dx;
      } else if (!held.has(x + ',' + (y + 1))) y++;
      else if (!held.has(x + 1 + ',' + y)) x++;
      else if (!held.has(x - 1 + ',' + y)) x--;
      if (x < 0 || x >= 48 || age > 150) s.lost++;
      else if (y >= 24) {
        if (Math.abs(x - s.bin) <= 3) s.caught++;
        else s.lost++;
      } else {
        held.add(x + ',' + y);
        next.push([x, y, age + 1]);
      }
    }
    s.drops = next;
    s.done = s.sent === 100 && !next.length;
  }
  function liquid(u) {
    const { guide, score, button, s, metrics, canvas, say, loop, hotkeys } = u;
    guide(
      'Before opening the tap, drag the colored windows horizontally. Arrows on each bar show the flow. Double-click or use Flip to reverse a slope. Gray windows stay fixed. Catch at least 80 of 100 drops in the green bin. Use Tab to reach controls or press 1–4 to select a window, then ← or →.',
    );
    const { bg, rect, line, dot, text, point, c } = canvas('Water routing desktop', 768, 448);
    let board,
      selected = 0,
      anchor = null,
      run = false,
      elapsed = 0;
    const start = button(
      'Open tap',
      () => {
        if (board.done) {
          reset(false);
          return;
        }
        if (run) {
          reset(false);
          return;
        }
        run = true;
        start.textContent = 'Stop tap';
        say('Watch for spills. You can reposition windows while water flows.');
      },
      u.keys,
      'primary',
    );
    function select() {
      selected = (selected + 1) % board.windows.length;
      update();
    }
    const focus = button('Select window', select);
    function move(delta) {
      const w = board.windows[selected];
      w[0] = Math.min(47 - w[2], Math.max(1, w[0] + delta));
    }
    function flip() {
      board.windows[selected][3] *= -1;
    }
    button('←', () => move(-1));
    button('→', () => move(1));
    button('Flip', flip);
    const prev = button('Previous', () => change(-1)),
      next = button('Next desktop', () => change(1));
    function change(d) {
      s.stage += d;
      reset(true);
    }
    function update() {
      metrics(
        ['Desktop', s.stage + 1 + ' / 6'],
        ['Saved', board.caught + ' / 100'],
        ['Spilled', board.lost],
        ['Best', s.records[s.stage] + '%'],
      );
      focus.textContent = 'Window ' + (selected + 1) + ' / ' + board.windows.length;
      prev.disabled = s.stage === 0;
      next.disabled = s.stage >= s.cleared || s.stage === 5;
    }
    function reset(fresh) {
      const old = board;
      board = create(s.stage);
      if (!fresh && old) board.windows = old.windows;
      if (fresh) selected = 0;
      start.textContent = 'Open tap';
      anchor = null;
      run = false;
      elapsed = 0;
      say('Move the windows to lead water from the blue tap to the green bin.');
      update();
      score(s.cleared);
    }
    reset(true);
    hotkeys({
      ArrowLeft: () => move(-1),
      ArrowRight: () => move(1),
      f: flip,
      ...Object.fromEntries(
        [1, 2, 3, 4].map((n) => [
          n,
          () => {
            if (board.windows[n - 1]) {
              selected = n - 1;
              update();
            }
          },
        ]),
      ),
    });
    c.onpointerdown = (e) => {
      const [x, y] = point(e);
      const k = board.windows.findIndex(
        ([a, b, w]) => x >= a * 16 && x < (a + w) * 16 && y >= b * 16 + 6 && y < b * 16 + 61,
      );
      if (k < 0) return;
      selected = k;
      anchor = x / 16 - board.windows[k][0];
      c.setPointerCapture(e.pointerId);
      update();
    };
    c.onpointermove = (e) => {
      if (anchor !== null) move(Math.round(point(e)[0] / 16 - anchor) - board.windows[selected][0]);
    };
    c.onlostpointercapture = c.onpointercancel = c.onpointerup = () => (anchor = null);
    c.ondblclick = flip;
    loop((dt) => {
      if (run) elapsed += dt;
      if (run && elapsed >= 1 / 22) {
        while (elapsed >= 1 / 22) {
          elapsed -= 1 / 22;
          advance(board);
        }
        if (board.done) {
          run = false;
          start.textContent = 'Try again';
          s.records[s.stage] = Math.max(s.records[s.stage], board.caught);
          if (board.caught >= 80) {
            s.cleared = Math.max(s.cleared, s.stage + 1);
            say(
              s.stage === 5
                ? 'All six desktops drained.'
                : 'Desktop saved! Try the next one or aim for 100%.',
            );
          } else say('Too much water escaped. Adjust the last window above the spill.');
          score(s.cleared, 1);
        }
        update();
      }
      bg('#182243');
      for (let i = 0; i < 48; i++) line(i * 16, 0, i * 16, 420, '#6689e317', 1);
      const tx = board.source * 16 + 8,
        bx = board.bin * 16 + 8;
      rect(tx - 32, 0, 64, 22, '#5cb8ff');
      rect(tx - 11, 20, 22, 11, '#bafaff');
      rect(bx - 56, 404, 112, 44, '#2b695a');
      rect(bx - 56, 444 - board.caught * 0.36, 112, board.caught * 0.36, '#62e8ad');
      text('BIN', bx, 427, 23);
      board.windows.concat(board.fixed).forEach(([a, b, w, d], i) => {
        const x = a * 16,
          y = b * 16 + 16,
          locked = i >= board.windows.length;
        rect(x, y, 16 * w, 38, locked ? '#575979' : i === selected ? '#a2e7ff' : '#6689ec');
        rect(x + 3, y + 24, 16 * w - 6, 12, '#2c3356');
        text(locked ? '▣' : String(i + 1), x + 14, y + 12, 17, '#131731');
        for (let j = 37; j < w * 16 - 12; j += 27)
          text(d === 1 ? '→' : '←', x + j, y + 11, 21, '#121836');
      });
      for (const [x, y] of board.drops) {
        dot(x * 16 + 8, y * 16 + 23, 7, '#319af9');
        dot(x * 16 + 6, y * 16 + 21, 3, '#beffff');
      }
    });
  }
  const api = { stages, create, advance, liquid };
  if (typeof module !== 'undefined') module.exports = api;
  else root.Cabinets.games.liquid = liquid;
})(globalThis);
