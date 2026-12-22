// Drive the same game loops as the browser with a deterministic clock and no DOM.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const M = (global.Cabinets = require('../arcade/models.js'));
require('../arcade/action.js');
require('../arcade/physics.js');
function round(id) {
  const noop = () => {},
    buttons = [],
    keys = {},
    canvas = {},
    u = {
      id,
      score: (n) => (u.best = Math.max(n, u.best || 0)),
      s: M.start[id]?.(),
      guide: noop,
      say: (t) => (u.status = t),
      metrics: (...pairs) => (u.values = Object.fromEntries(pairs)),
      button: (textContent, click) => {
        const b = {
          textContent,
          click,
          style: {},
          getAttribute: (k) => b[k],
          setAttribute: (k, v) => (b[k] = String(v)),
        };
        buttons.push(b);
        return b;
      },
      hotkeys: (map) => Object.assign(keys, map),
      loop: (fn) => (u.frame = fn),
      canvas: () => ({
        bg: noop,
        text: noop,
        rect: noop,
        line: noop,
        dot: noop,
        c: canvas,
        ctx: {
          beginPath: noop,
          arc: noop,
          stroke: noop,
          closePath: noop,
          fill: noop,
          moveTo: noop,
          lineTo: noop,
        },
        point: (e) => e,
      }),
    };
  M.games[id](u);
  u.run = (frames, each = noop) => {
    for (let i = 0; i < frames; i++) {
      u.frame(0.05);
      each();
    }
  };
  u.keys = keys;
  u.buttons = buttons;
  u.canvasNode = canvas;
  return u;
}
test('packet routing can win, lose and restart', (t) => {
  t.mock.method(Math, 'random', () => 0);
  const r = round('packet');
  r.buttons[0].click();
  r.run(220);
  assert.equal(r.status, 'Network overloaded.');
  r.keys.a();
  r.buttons[0].click();
  r.run(1800);
  assert.equal(r.best, 30);
  assert.equal(r.status, 'All 30 packets delivered!');
});
test('battery drains while idle and reaches the full minute with active switches', () => {
  const r = round('battery');
  r.buttons[0].click();
  r.run(400);
  assert.match(r.status, /Out of power/);
  r.buttons[0].click();
  r.run(1250, () => {
    for (const b of r.buttons.slice(1)) if (b['aria-pressed'] === 'true') b.click();
  });
  assert.equal(r.best, 60);
  assert.match(r.status, /Call connected/);
});
test('binary rain recognizes all eight characters without losing a life', () => {
  const r = round('rain');
  r.buttons[0].click();
  const bits = [...'MICROFUN'].map((c) => c.charCodeAt(0).toString(2).padStart(8, '0')).join('');
  r.run(2000, () => {
    const n = parseInt(r.values.Bits);
    if (n < bits.length) r.keys[bits[n]]();
  });
  assert.equal(r.best, 8);
  assert.equal(r.values.Lives, 5);
  assert.equal(r.status, 'MICROFUN decoded!');
});
test('pulse stop accepts accurate hits and ends at twelve', (t) => {
  t.mock.method(Math, 'random', () => 0.5);
  const r = round('pulse');
  r.buttons[0].click();
  for (let i = 0; i < 12; i++) {
    r.frame((i ? 3 : 4) / (1.9 + i * 0.14));
    r.buttons[1].click();
  }
  assert.equal(r.best, 12);
  assert.equal(r.status, 'Perfect timing.');
});
test('the starter orbit remains stable through a complete challenge and respects pause', () => {
  const r = round('gravity');
  r.buttons[0].click();
  r.run(920);
  assert.ok(r.best >= 45);
  assert.equal(r.values.Asteroids, 1);
  const before = r.best;
  r.buttons[2].click();
  r.run(40);
  assert.equal(r.best, before);
  r.buttons[3].click();
  r.run(1);
  assert.equal(r.values.Asteroids, 0);
});
test('desktop bots cost credits, waves can be cleared, and shield loss allows replay', (t) => {
  t.mock.method(Math, 'random', () => 0);
  const r = round('defence');
  r.buttons[1].click();
  r.buttons[4].click();
  r.buttons[0].click();
  r.run(360);
  assert.equal(r.best, 1);
  assert.match(r.status, /Wave cleared/);
  t.mock.restoreAll();
  t.mock.method(Math, 'random', () => 0.9);
  r.buttons[0].click();
  r.run(450);
  assert.equal(r.status, 'Desktop overrun.');
  r.buttons[0].click();
  r.run(1);
  assert.equal(r.values.Shields, 5);
});
test('all six golf holes are reachable with drag shots', () => {
  const old = global.document;
  try {
    global.document = { addEventListener: () => {} };
    const r = round('golf'),
      c = r.canvasNode;
    c.setPointerCapture = () => {};
    const routes = [
      [
        [74, 210],
        [726, 210],
      ],
      [
        [74, 320],
        [260, 85],
        [726, 85],
      ],
      [
        [74, 85],
        [158, 320],
        [407, 320],
        [407, 100],
        [690, 100],
        [726, 350],
      ],
      [
        [74, 345],
        [371, 345],
        [371, 90],
        [726, 90],
      ],
      [
        [74, 150],
        [97, 350],
        [311, 350],
        [311, 70],
        [500, 70],
        [500, 351],
        [693, 351],
        [726, 285],
      ],
      [
        [74, 330],
        [97, 376],
        [461, 376],
        [461, 126],
        [689, 126],
        [726, 330],
      ],
    ];
    for (const [i, route] of routes.entries()) {
      for (let j = 1; j < route.length; j++) {
        const dx = route[j][0] - route[j - 1][0],
          dy = route[j][1] - route[j - 1][1];
        const factor = (1.116 + 12 / Math.hypot(dx, dy)) / 4;
        c.onpointerdown(Object.assign([0, 0], { isPrimary: true }));
        c.onpointerup([dx * factor, dy * factor]);
        r.run(90);
      }
      assert.equal(r.s.hole, i + 1);
    }
    assert.equal(r.best, 6);
  } finally {
    global.document = old;
  }
});
test('dungeon time windows allow all ten floors', (t) => {
  const previous = global.document,
    win = global.window;
  try {
    global.document = global.window = { addEventListener: () => {} };
    const r = round('dungeon'),
      b = r.buttons[0];
    b.setPointerCapture = () => {};
    for (let n = 0; n < 10; n++) {
      for (let hp = 1 + Math.floor(n / 3); hp > 0; hp--) {
        b.onpointerdown({ isPrimary: true });
        r.frame((0.3 + ((n * 13 + hp * 5) % 48) / 100) / (0.77 + n * 0.07));
        b.onpointerup();
      }
    }
    assert.equal(r.best, 10);
    assert.match(r.status, /All ten/);
  } finally {
    global.document = previous;
    global.window = win;
  }
});
