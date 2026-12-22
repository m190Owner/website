const { test } = require('node:test');
const assert = require('node:assert/strict');
const T = require('../arcade/packs/tilt'),
  J = require('../arcade/packs/janitor'),
  L = require('../arcade/packs/liquid'),
  P = require('../arcade/packs/elements');
test('all 24 gravity rooms are solvable and hints remain legal along the shortest route', () => {
  assert.equal(new Set(T.rooms).size, 24);
  T.rooms.forEach((map, i) => {
    assert.equal(map.length, 99);
    let s = T.initial(map),
      path = T.solve(map);
    assert.equal(path.length, 3 + Math.floor(i / 2));
    for (const dir of path) {
      assert.equal(T.solve(map, s)[0], dir);
      s = T.slide(map, s, dir);
      assert.ok(!s.dead);
    }
    assert.ok(s.won);
  });
});
test('desktop puzzles require intervention, conserve water and allow perfect routing', () => {
  const plans = [
    [[7, 1]],
    [
      [26, -1],
      [11, -1],
    ],
    [
      [7, 1],
      [22, 1],
    ],
    [
      [26, -1],
      [11, -1],
      [30, 1],
    ],
    [
      [6, 1],
      [21, 1],
      [28, -1],
    ],
    [
      [27, -1],
      [12, -1],
      [28, 1],
      [28, -1],
    ],
  ];
  for (let i = 0; i < plans.length; i++)
    for (const solve of [false, true]) {
      const s = L.create(i);
      if (solve)
        s.windows.forEach((w, j) => {
          [w[0], w[3]] = plans[i][j];
          assert.ok(w[0] + w[2] <= 47);
        });
      while (!s.done) {
        L.advance(s);
        assert.ok(s.tick < 400);
        assert.equal(s.lost + s.caught + s.drops.length, s.sent);
      }
      if (solve) assert.equal(s.caught, 100);
      else assert.ok(s.caught < 80);
    }
});
test('all eight reactions can be triggered in the sandbox', () => {
  const recipes = [
    [
      [4, 5, 6],
      [3, 5, 5],
    ],
    [
      [4, 5, 6],
      [2, 5, 5],
    ],
    [
      [7, 5, 6],
      [6, 5, 5],
    ],
    [
      [7, 5, 6],
      [5, 5, 5],
      [3, 5, 8],
    ],
    [
      [8, 5, 5],
      [1, 5, 4],
    ],
    [
      [11, 5, 6],
      [10, 5, 5],
    ],
    [
      [11, 5, 6],
      [5, 5, 5],
    ],
    [
      [7, 5, 6],
      [2, 5, 5],
      [1, 5, 4],
    ],
  ];
  recipes.forEach((items, i) => {
    const lab = P.field(12, 12, [], () => 0.9);
    if (i === 3 || i === 6 || i === 4) {
      for (let y = 1; y <= 10; y++) {
        lab.paint(4, y, 1);
        lab.paint(6, y, 1);
      }
      lab.paint(5, 9, 1);
      if (i === 6) lab.paint(5, 7, 1);
    }
    for (const [t, x, y] of items) lab.paint(x, y, t);
    let discovered = 0;
    for (let j = 0; j < 50; j++) discovered = lab.step();
    assert.ok(discovered & (1 << i), P.recipes[i][0]);
  });
});
test('inert matter cannot vanish or multiply', () => {
  const p = P.field(60, 48);
  p.paint(18, 15, 2, 8);
  p.paint(28, 31, 3, 6);
  p.paint(40, 20, 5, 8);
  const counts = () => [2, 3, 5].map((t) => p.cells.filter((x) => x === t).length);
  const a = counts();
  for (let i = 0; i < 300; i++) p.step();
  assert.deepEqual(counts(), a);
});
test('ships damage the hole, a shield saves it, and timeouts stop scoring', () => {
  const s = J.game(0),
    ship = s.items.at(-1);
  ship.x = s.x;
  ship.y = s.y;
  J.step(s, 0.01, [400, 220]);
  assert.equal(s.life, 2);
  s.inv = 0;
  J.pulse(s);
  J.step(s, 0.01, [400, 220]);
  assert.equal(s.life, 2);
  s.time = 0.005;
  J.step(s, 0.01, [400, 220]);
  assert.ok(s.lost);
  const after = JSON.stringify(s);
  J.step(s, 0.1, [10, 15]);
  assert.equal(JSON.stringify(s), after);
});
test('all five salvage contracts are beatable with steering and pulse', () => {
  for (let i = 0; i < 5; i++) {
    let seed = 193;
    const s = J.game(i, () => (seed = (seed * 48271) % 2147483647) / 2147483647);
    const d = (b) => Math.hypot(s.x - b.x, s.y - b.y);
    while (!s.won && !s.lost) {
      if (s.items.some((b) => b.type === 'ship' && d(b) < 70)) J.pulse(s);
      const pick = s.items
        .filter((b) => b.type === 'junk' && b.size <= J.radius(s))
        .sort((a, b) => d(a) - d(b))[0];
      assert.ok(pick);
      J.step(s, 1 / 90, [pick.x, pick.y]);
    }
    assert.ok(s.won, 'contract ' + i);
    assert.equal(s.caught, 18 + 4 * i);
  }
});
