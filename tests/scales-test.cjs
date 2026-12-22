const { test } = require('node:test'),
  assert = require('node:assert/strict');
const M = require('../arcade/models.js'),
  N = require('../arcade/packs/nested.js'),
  P = require('../arcade/packs/cosmos.js');
test('all twelve houses have routes including return journeys and undoable shared switches', () => {
  const sizes = [18, 30, 34, 46, 34, 42, 52, 68, 64, 72, 94, 106];
  for (let i = 0; i < sizes.length; i++) {
    const h = N.design(i),
      answer = N.solve(h);
    assert.equal(answer.length, sizes[i]);
    let p = N.begin;
    const visited = new Set();
    for (let j = 0; j < answer.length; j++) {
      assert.deepEqual(N.replay(h, answer.slice(0, j)), p);
      assert.ok(!N.complete(h, p));
      const q = N.move(h, p, +answer[j]);
      if (q.z !== p.z) {
        assert.equal(answer[j], '4');
        assert.equal(q.on, p.on);
        assert.equal(q.stars, p.stars);
        assert.equal(q.at, q.z > p.z ? 42 : h.frame);
      }
      visited.add(q.z);
      p = q;
    }
    assert.equal(visited.size, h.levels);
    assert.ok(N.complete(h, p));
    assert.equal(N.replay(h, answer + '0'), null);
    const middle = N.replay(h, answer.slice(0, Math.floor(sizes[i] / 2)));
    assert.equal(N.solve(h, middle).length, Math.ceil(sizes[i] / 2));
  }
});
test('no shrinking without a frame, wrapping through a wall, or opening a locked house from a bad save', () => {
  const h = N.design(0);
  assert.equal(N.move(h, N.begin, 4), null);
  assert.equal(N.move(h, N.begin, 3), null);
  assert.ok(!M.valid('nested', { ...M.start.nested(), plan: 9 }));
  assert.ok(!M.valid('nested', { ...M.start.nested(), path: '1025' }));
});
test('one reproducible pocket universe reaches life through exactly 22 successful launches', () => {
  let s = M.start.cosmos();
  const route = [
    [0, 95],
    [-5, 95],
    [5, 95],
    [5, 95],
    [-5, 95],
    [5, 95],
    [-5, 95],
    [5, 95],
    [-5, 95],
    [5, 95],
    [20, 95],
    [-5, 95],
    [5, 95],
    [-5, 95],
    [5, 95],
    [-10, 95],
    [5, 100],
    [-10, 95],
    [5, 100],
    [-10, 95],
    [5, 100],
    [-90, 75],
  ];
  for (const [angle, thrust] of route) {
    s.angle = angle;
    s.thrust = thrust;
    const forecast = P.run(s),
      actual = P.seed(s);
    while (!actual.result) P.tick(s, actual);
    assert.equal(actual.result, forecast.result);
    assert.equal(actual.x, forecast.x);
    if (s.age === 6) assert.ok(actual.sweep >= 2 * Math.PI);
    assert.ok(P.complete(s, actual.result));
    assert.ok(M.valid('cosmos', s));
    s = JSON.parse(JSON.stringify(s));
  }
  assert.equal(s.age, 7);
  assert.equal(s.shots, 22);
  assert.ok(!P.complete(s, 'caught'));
});
test('collision, wrong-side and escaped launches all fail without granting matter', () => {
  const s = M.start.cosmos();
  for (const [age, angle, thrust, result] of [
    [0, -90, 185, 'lost'],
    [1, 0, 95, 'shield'],
    [4, 0, 95, 'debris'],
    [6, 0, 95, 'impact'],
  ]) {
    Object.assign(s, { age, angle, thrust });
    const b = P.run(s);
    assert.equal(b.result, result);
    assert.ok(!P.complete(s, b.result));
    assert.equal(s.age, age);
    assert.equal(s.dust, 0);
  }
});
