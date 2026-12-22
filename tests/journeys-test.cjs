const { test } = require('node:test'),
  assert = require('node:assert/strict');
const C = require('../arcade/packs/charter.js'),
  R = require('../arcade/packs/rail.js'),
  M = require('../arcade/models.js');
function restored(id, s) {
  const copy = JSON.parse(JSON.stringify(s));
  assert.ok(M.valid(id, copy));
  return copy;
}
test('all six river city endings can be reached through policy and council choices', () => {
  const routes = [
    '5215522521011222',
    '20554510164661135',
    '046140145373672543753100',
    '744042100744071360774026',
    '000000000000000000000000',
    '075602462450542025707653',
  ];
  routes.forEach((path, i) => {
    let s = M.start.charter();
    for (const v of path) {
      s.policy = Number(v) % 4;
      C.decade(s, i === 4 ? -1 : Math.floor(Number(v) / 4));
      if (i === 3) C.build(s, 4);
      s = restored('charter', s);
    }
    assert.equal(s.end, i + 1);
    assert.equal(s.legacy, 1 << i);
    assert.ok(!s.running);
    const final = JSON.stringify(s);
    C.decade(s);
    assert.equal(JSON.stringify(s), final);
  });
});
test('a council runs only when enabled and catches up identically across many saves', () => {
  for (let policy = 0; policy < 4; policy++) {
    const s = { ...M.start.charter(), policy, last: 0 };
    C.settle(s, 15000);
    assert.equal(s.turn, 0);
    s.running = true;
    const away = { ...s, news: [] };
    C.settle(s, 20000);
    C.settle(s, 19000);
    assert.equal(s.elapsed, 5000);
    for (let i = 21000; i <= 420000; i += 1000) C.settle(s, i);
    C.settle(away, 420000);
    assert.deepEqual(s, away);
    assert.ok(s.end);
    assert.ok(M.valid('charter', s));
    assert.equal(C.settle(s, 999999999), 0);
  }
});
test('all public works charge once and a new city cannot immediately fund them', () => {
  const s = M.start.charter();
  assert.ok(!C.build(s, 0));
  s.ideas = 100;
  for (let i = 0; i < 5; i++) {
    assert.ok(C.build(s, i));
    assert.ok(!C.build(s, i));
  }
  assert.equal(s.ideas, 2);
  assert.equal(s.works, 31);
});
test('the train stops for loading and pays exactly once on an offline trip', () => {
  let s = M.start.rail();
  assert.ok(R.take(s, 0));
  assert.ok(!R.take(s, 0));
  assert.ok(R.take(s, 2));
  assert.ok(!R.take(s, 1));
  const now = s.last;
  R.dispatch(s, now);
  assert.ok(!R.dispatch(s, now));
  assert.ok(!R.take(s, 1));
  R.advance(s, now + 18000);
  R.advance(s, now - 6000);
  assert.equal(s.elapsed, 18000);
  s = restored('rail', s);
  assert.ok(R.advance(s, now + 1e8));
  assert.equal(s.stop, 1);
  assert.equal(s.shipped, 1);
  assert.deepEqual(s.receipt, [1, 26]);
  assert.equal(s.loads.length, 1);
  assert.ok(!R.advance(s, now + 2e8));
  assert.equal(s.coins, 36);
  assert.ok(R.engine(s));
  assert.equal(R.speed(s), 20);
  assert.ok(!R.add(s, 2));
});
test('adjacency doubles or triples the right fares and boosts cannot skip a station', () => {
  const s = M.start.rail();
  s.coins = 100;
  const l = R.offer(0, 0);
  assert.equal(R.fare(s, l), 24);
  assert.ok(R.add(s, 2));
  assert.ok(!R.add(s, 2));
  s.cars = [0, 2, 1];
  assert.equal(R.fare(s, l), 16);
  R.dispatch(s, s.last);
  assert.ok(!R.add(s, 3));
  assert.ok(!R.engine(s));
  for (let i = 0; i < 5; i++) R.advance(s, s.last, 5000);
  assert.equal(s.stop, 1);
});
test('a 100 stop railway can complete the album, fit every car and explore all five eras', () => {
  let s = M.start.rail();
  const eras = new Set();
  for (let n = 0; n < 100; n++) {
    eras.add(R.era(s.stop));
    for (let k = 0; k < 3; k++) R.take(s, k);
    R.add(s, s.cars.length);
    R.engine(s);
    R.dispatch(s, s.last);
    s = restored('rail', s);
    assert.ok(R.advance(s, s.last + 30000));
    s = restored('rail', s);
  }
  assert.equal(s.album, 63);
  assert.equal(eras.size, 5);
  assert.equal(s.cars.length, 6);
  assert.equal(R.speed(s), 8);
  assert.ok(s.shipped > 100);
  assert.ok(!M.valid('rail', { ...s, loads: [[0, s.stop, 9]] }));
});
