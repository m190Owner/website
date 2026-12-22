const { test } = require('node:test'),
  assert = require('node:assert/strict');
const A = require('../arcade/packs/aquarium.js'),
  T = require('../arcade/packs/tower.js'),
  M = require('../arcade/models.js');
test('every reef combination can reach every other without a visitor in at most four generations', () => {
  for (let f = 0; f < 256; f++) {
    const paths = A.routes(f);
    assert.equal(paths.size, 256);
    for (const [target, p] of paths) {
      assert.ok(p.length <= 4);
      assert.equal(
        p.reduce((a, [d, i]) => A.cross(a, d, i), f),
        target,
      );
    }
  }
});
test('fish retain their individual signature, advance the adjacent trait and save between crosses', () => {
  let s = { ...M.start.aquarium(), fish: 0xd4ff, start: 0xd4ff, born: true };
  assert.equal(A.cross(255, 0, 3), 60);
  assert.equal(A.cross(255, 255, 3), 255);
  for (let n = 0; n < 35; n++) {
    const target = A.order(s.start, n),
      path = A.routes(s.start).get(target);
    assert.equal(path.length, Math.min(4, 1 + Math.floor((n + 2) / 3)));
    for (const [d, i] of path) {
      A.hatch(s, d, i);
      s = JSON.parse(JSON.stringify(s));
      assert.ok(M.valid('aquarium', s));
    }
    assert.equal(s.done, n + 1);
    assert.equal(s.perfect, s.done);
    assert.equal(s.fish, 0xd400 | target);
  }
  assert.ok(!M.valid('aquarium', { ...s, history: [-1] }));
});
test('500 tower designs balance within limits, respect reserved bays and round-trip through public format', () => {
  const designs = new Set();
  for (let n = 0; n < 500; n++) {
    const j = T.job(n),
      o = T.solve(j),
      b = T.place(j, o);
    assert.ok(T.balanced(j, b));
    assert.equal(new Set(b).size, 7);
    const code = T.pack(b, n % 8);
    designs.add(code);
    assert.deepEqual(T.read(code), { bays: b, style: n % 8 });
    assert.equal(T.place(j, [2, 2]), null);
    assert.equal(T.place(j, [-1]), null);
    if (n >= 2) assert.equal(T.place(j, [j.locks.findIndex(Boolean)]), null);
    if (n >= 5) assert.equal(T.moment(b) + j.wind, 0);
  }
  assert.ok(designs.size > 400);
});
test('tower rejects duplicated bays in saves and impossible continuations', () => {
  assert.ok(!M.valid('tower', { ...M.start.tower(), order: [2, 2] }));
  const j = T.job(0);
  assert.ok(!T.balanced(j, T.place(j, [0, 1, 2])));
  const bad = [0, 1, 2, 3, 4, 5, 6];
  assert.equal(T.solve(j, bad), null);
});
