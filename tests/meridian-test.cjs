const { test } = require('node:test');
const assert = require('node:assert/strict');
const M = require('../arcade/models.js'),
  A = require('../arcade/pass.js'),
  W = require('../arcade/packs/walk.js'),
  C = require('../arcade/packs/century.js'),
  L = require('../arcade/packs/moon.js');
function resume(id, s) {
  const saved = JSON.parse(JSON.stringify(s));
  assert.ok(M.valid(id, saved));
  return saved;
}
test('both routes around the meridian stop for every decision and collect all 48 journal entries', () => {
  let s = M.start.walk();
  for (let i = 0; i < 2; i++) {
    for (let n = 0; n < 24; n++) {
      assert.equal(s.leg, n);
      assert.ok(!W.discover(s, i));
      const before = W.distance(s);
      s.walking = true;
      s = resume('walk', s);
      assert.ok(W.advance(s, s.last + 86400000 * 365));
      assert.ok(!s.walking);
      assert.equal(W.distance(s) - before, W.lengths[n]);
      assert.ok(!W.advance(s, s.last + 1e6));
      assert.ok(W.discover(s, i));
      s = resume('walk', s);
      if (W.unlocks.includes(s.leg)) assert.equal(s.ride, W.unlocks.indexOf(s.leg));
      if (W.bonds.includes(s.leg)) assert.equal(s.pet, W.bonds.indexOf(s.leg));
    }
    assert.equal(W.distance(s), A.get('walk').target);
    assert.equal(W.count(s), 24 * (i + 1));
    s = { ...M.start.walk(), album: s.album, laps: i + 1 };
  }
});
test('stride runs for its actual duration including partial offline travel and ignores repeated feet', () => {
  const s = M.start.walk();
  assert.ok(!W.beat(s, 0));
  s.walking = true;
  assert.ok(W.beat(s, 0));
  assert.ok(!W.beat(s, 0));
  assert.ok(W.beat(s, 1));
  const now = s.last;
  W.advance(s, now + 5000);
  assert.equal(s.meters, 17 * 1.6);
  assert.equal(s.boost, 0);
  W.advance(s, now);
  assert.equal(s.last, now + 5000);
  assert.ok(!M.valid('walk', { ...s, ride: 4 }));
});
for (const mode of [0, 1, 2])
  test('capsule ' + mode + ' reaches all 800 patches including both poles and the seam', () => {
    let s = { ...M.start.moon(), mode };
    while (s.best < 800) {
      assert.ok(L.locate(s));
      assert.equal(L.map(L.X, L.Y, s.yaw, s.pitch), s.grid.indexOf(0));
      const [x] = L.trajectory(s, L.X, L.Y, 1);
      const before = s.best;
      const gain = L.launch(s, 2 * L.X - x, L.Y);
      assert.ok(gain > 0);
      assert.equal(s.best, before + gain);
      assert.equal(L.count(s), s.best);
      s = resume('moon', s);
    }
    assert.ok(!L.locate(s));
    assert.ok(s.shots < 350);
  });
test('cloud preserves existing artwork, misses are counted, new colors do not inflate coverage', () => {
  const s = M.start.moon();
  assert.equal(L.launch(s, 300, 20), 0);
  assert.equal(s.shots, 1);
  const n = L.splash(s, 0);
  s.mode = 1;
  s.color = 3;
  L.splash(s, 0);
  assert.equal(s.grid[0], 1);
  s.mode = 0;
  assert.equal(L.splash(s, 0), 0);
  assert.equal(s.grid[0], 3);
  assert.ok(L.count(s) >= n);
});
test('a century of UTC anniversaries handles leap years, skipped visits and backwards clocks', () => {
  const s = M.start.century();
  assert.equal(C.advance(s, Date.now()), 0);
  s.born = s.last = Date.UTC(2024, 1, 29, 20, 17);
  assert.equal(C.when(s.born, 6), Date.UTC(2025, 1, 28, 20, 17));
  assert.equal(C.when(s.born, 17), Date.UTC(2124, 1, 29, 20, 17));
  for (let n = 1; n < 18; n++) {
    const at = C.when(s.born, n);
    assert.equal(C.advance(s, at - 1), 0);
    assert.equal(C.advance(s, at), 1);
    assert.equal(s.era, n);
    assert.equal(C.advance(s, at - 1), 0);
    assert.equal(s.last, at);
    resume('century', s);
  }
  const late = { ...M.start.century(), born: s.born, last: s.born };
  assert.equal(C.advance(late, s.last), 17);
  assert.equal(late.era, 17);
});
test('a fresh town can earn its badge today, later attempts preserve earlier plans and gifts', () => {
  let s = M.start.century();
  assert.ok(!C.put(s, 1));
  s.last = s.born = Date.now();
  s.gifts[0] = 1;
  const grid = Array.from({ length: 36 }, (_, i) => [1, 2, 4, 3][(i % 2) + 2 * (Math.floor(i / 6) % 2)]);
  assert.ok(!C.neighbors(5).includes(6));
  for (let n = 0; n < 36; n++) {
    const i = grid.findIndex((v, i) => v === C.hand(s, n) && !s.grid[i]);
    assert.ok(C.put(s, i));
    assert.ok(!C.put(s, i));
    s = resume('century', s);
  }
  assert.ok(C.seal(s));
  assert.deepEqual(s.city, grid);
  assert.equal(s.best, 63);
  assert.ok(s.best >= A.get('century').target);
  assert.equal(s.gifts[0], 1);
  assert.ok(!C.seal(s));
  assert.ok(M.valid('century', s));
});
