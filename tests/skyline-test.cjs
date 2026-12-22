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
test('feeding attracts a school, neighbors keep their distance and all positions stay in the reef', () => {
  const tank = Array.from({ length: 32 }, (_, i) => i);
  let flock = [];
  for (let n = 0; n < 550; n++) flock = A.swim(flock, tank, n * 0.04, 0.04, [[600, 110]]);
  const x = flock.reduce((sum, b) => sum + b.x, 0) / flock.length;
  assert.ok(x > 450);
  assert.ok(flock.every((b) => b.x >= 54 && b.x <= 706 && b.y >= 52 && b.y <= 199));
  const [a, b] = A.swim(
    [
      { f: 1, x: 300, y: 100, vx: 0, vy: 0 },
      { f: 2, x: 303, y: 100, vx: 0, vy: 0 },
    ],
    [1, 2],
    0,
    0.06,
    [],
  );
  assert.ok(a.vx < 0 && b.vx > 0);
});
test('the event clock and echo chambers work without a connected world', () => {
  assert.deepEqual(A.tide(null, 1), { food: 0, bloom: false });
  assert.deepEqual(A.tide({ meal: 29, food: 3, bloom: 0 }, 28), { food: 3, bloom: false });
  assert.deepEqual(A.tide({ meal: 29, food: 3, bloom: 0 }, 29), { food: 0, bloom: false });
  assert.equal(A.tide({ bloom: 40 }, 39).bloom, true);
  assert.equal(A.tide({ bloom: 40 }, 40).bloom, false);
  for (const [i, g] of A.grottoes.entries()) {
    assert.equal(A.echo(i, 0, (g.notes[0] % 3) + 1), -1);
    assert.equal(
      g.notes.reduce((j, n) => A.echo(i, j, n), 0),
      g.notes.length,
    );
  }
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
test('all 256 lighting, furniture, decoration and resident combinations preserve the seven rooms', () => {
  const code = T.pack([0, 1, 2, 3, 4, 5, 6], 7),
    designs = new Set();
  for (let d = 0; d < 256; d++) {
    const local = T.localPlan(code, d);
    assert.equal(local >>> 24, d);
    assert.deepEqual(T.read(local), T.read(code));
    designs.add(T.settings(d).join());
    for (let i = 0; i < 4; i++) {
      let v = d;
      for (let j = 0; j < 4; j++) v = T.cycle(v, i);
      assert.equal(v, d);
    }
    assert.ok(M.valid('tower', { ...M.start.tower(), built: 1, local: [local], decor: d }));
  }
  assert.equal(designs.size, 256);
  assert.ok(!M.valid('tower', { ...M.start.tower(), decor: 256 }));
});
test('tower rejects duplicated bays in saves and impossible continuations', () => {
  assert.ok(!M.valid('tower', { ...M.start.tower(), order: [2, 2] }));
  const j = T.job(0);
  assert.ok(!T.balanced(j, T.place(j, [0, 1, 2])));
  const bad = [0, 1, 2, 3, 4, 5, 6];
  assert.equal(T.solve(j, bad), null);
});
