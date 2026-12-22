const { test } = require('node:test'),
  assert = require('node:assert/strict');
const T = require('../arcade/packs/sculpt.js'),
  B = require('../arcade/packs/blink.js'),
  M = require('../arcade/models.js');
const scores = [
  [['RRRRRRRR', 2]],
  [
    ['RRRRRRRR', 2],
    ['RRRR', 1],
  ],
  [
    ['RRRRRRRR', 3],
    ['RRRR', 2],
  ],
  [
    ['DDDDDD', 2],
    ['RRRRRR', 2],
  ],
  [
    ['RRRDDRRRRR', 3],
    ['RRRRR', 2],
  ],
  [
    ['RRURRRRRDDRU', 3],
    ['UULDLLLDLLLL', 3],
  ],
  [
    ['RRRRRRRR', 3],
    ['RRRR', 2],
    ['RR', 1],
  ],
  [
    ['RRDRRRRU', 3],
    ['RRURRRRD', 3],
    ['LLLL', 2],
  ],
  [
    ['RRRRRRRR', 3],
    ['RDDDDDDL', 3],
    ['RUUUUUUL', 3],
  ],
  [
    ['RDRRRRRRUL', 3],
    ['RULLLLDLLL', 3],
    ['RRRURRRRRD', 3],
  ],
  [
    ['RDRRRRRRRU', 3],
    ['RRRRR', 2],
    ['RRRURRRRRD', 3],
  ],
  [
    ['RRDRRRRRURDD', 3],
    ['RRRURRRRUURD', 3],
    ['UUULDDLLLDLL', 3],
  ],
];
test('all twelve kinetic studies arrive without colliding using drawable paths and legal clock settings', () => {
  assert.equal(scores.length, T.scenes.length);
  for (const [i, entries] of scores.entries()) {
    const scene = T.scenes[i];
    const paths = entries.map(([letters], j) => {
      const p = [scene[1][j]];
      for (const d of letters) {
        const [x, y] = p.at(-1),
          [dx, dy] = { R: [1, 0], L: [-1, 0], U: [0, -1], D: [0, 1] }[d];
        assert.ok(T.extend(scene, p, [x + dx, y + dy]));
      }
      return p;
    });
    const result = T.run(
      scene,
      paths,
      entries.map(([_, g]) => g),
    );
    assert.ok(result.ok, scene[0]);
    assert.deepEqual(result.points, scene[2]);
  }
});
test('stones and diagonal jumps are blocked, retracing erases, and inter-beat collisions are caught', () => {
  const path = [[3, 0]];
  assert.ok(!T.extend(T.scenes[4], path, [4, 0]));
  assert.ok(!T.extend(T.scenes[4], path, [2, 1]));
  assert.ok(T.extend(T.scenes[4], path, [2, 0]));
  T.extend(T.scenes[4], path, [3, 0]);
  assert.equal(path.length, 1);
  const result = T.run(
    [
      'Swap',
      [],
      [
        [1, 0],
        [0, 0],
      ],
      1,
    ],
    [
      [
        [0, 0],
        [1, 0],
      ],
      [
        [1, 0],
        [0, 0],
      ],
    ],
    [2, 2],
  );
  assert.ok(!result.ok && result.clash);
  assert.ok(result.f > 0 && result.f < 16);
});
test('free drawings validate anchors, speed settings and every segment', () => {
  const s = M.start.sculpt();
  s.studio[1].push([4, 4]);
  assert.ok(M.valid('sculpt', s));
  s.studio[1].push([6, 4]);
  assert.ok(!M.valid('sculpt', s));
  s.studio[1].pop();
  s.gears[0] = 5;
  assert.ok(!M.valid('sculpt', s));
  s.gears[0] = 0;
  s.studio[2][0] = [7, 6];
  assert.ok(!M.valid('sculpt', s));
});
test('independent drawing clocks allow one frozen, one reversing and one bouncing', () => {
  const path = [
    [0, 0],
    [1, 0],
    [1, 1],
  ];
  assert.deepEqual(T.sample([path, path, path], [0, 1.5, 3]).points, [
    [0, 0],
    [1, 0.5],
    [1, 0],
  ]);
  assert.deepEqual(T.pos(path, -0.5), [0.5, 0]);
  assert.deepEqual(T.pos(path, 402), [1, 1]);
});
test('one focus trip produces one blink despite duplicate browser notifications', () => {
  let n = 0;
  const focus = B.watcher(() => n++);
  focus(false);
  focus(true);
  focus(true);
  focus(true);
  assert.equal(n, 1);
  focus(false);
  focus(false);
  focus(true);
  assert.equal(n, 2);
});
test('all 12 watches have lantern paths that survive a reload after each turn', () => {
  for (let i = 0; i < 12; i++) {
    const b = B.design(i),
      route = B.solve(b);
    assert.ok(route.length >= 12);
    let p = B.init,
      history = '';
    for (const t of route) {
      p = B.next(b, p, t);
      history += 'LFR'[t + 1];
      assert.deepEqual(B.restore(b, history), p);
      assert.ok(M.valid('blink', { room: i, cleared: i, history, gold: 0 }));
    }
    assert.equal(B.end(b, p), 1);
    assert.equal(B.restore(b, history + 'F'), null);
  }
});
test('a red eye and early exit end the run, while walls and board edges block movement', () => {
  const b = B.design(0);
  assert.equal(B.next(b, B.init, -1), null);
  assert.equal(B.end(b, { ...B.init, at: 48 }), -1);
  assert.equal(B.end(b, { ...B.init, at: b.indexOf('!') }), -1);
  assert.equal(B.next(b, { ...B.init, at: 6 }, 0), null);
  assert.ok(!M.valid('blink', { ...M.start.blink(), history: 'FR!' }));
});
