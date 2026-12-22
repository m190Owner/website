const { test } = require('node:test');
const assert = require('node:assert/strict');
const A = require('../arcade/packs/melt.js'),
  B = require('../arcade/packs/still.js');
test('all five sites can be repaired with a human-scale delay between grabs and drops', () => {
  let n = 274;
  for (const [i, page] of A.pages.entries()) {
    const a = A.start(i);
    for (let frame = 0; frame < 1500 && !a.won; frame++) {
      A.tick(a, 0.05, () => (n = (n * 16807) % 2147483647) / 2147483647);
      if (frame % 8) continue;
      if (a.held) {
        assert.ok(A.place(a, a.held.id));
        continue;
      }
      const item = a.parts.find((p) => !p.bug && p.warn <= 0);
      if (item) assert.ok(A.take(a, item.id));
    }
    assert.ok(a.won);
    assert.equal(a.hp, 3);
    assert.equal(a.fixed, page[3]);
    assert.ok(a.points > 0 && a.points <= 10000);
    const before = a.points;
    A.tick(a, 0.1);
    assert.equal(a.points, before);
  }
});
test('frozen time, held blocks, mismatches, bonus catches and collapse have different effects', () => {
  const a = A.start(3);
  for (let i = 0; i < 28; i++) A.tick(a, 0.05, () => 0);
  assert.ok(A.take(a, 0));
  assert.ok(!A.place(a, 1));
  assert.equal(a.fixed, 0);
  const y = a.held.y;
  assert.ok(A.chill(a));
  assert.ok(!A.chill(a));
  const clock = a.clock;
  for (let i = 0; i < 40; i++) A.tick(a, 0.05);
  assert.equal(a.clock, clock);
  assert.equal(a.held.y, y);
  assert.ok(A.place(a, 0));
  assert.ok(!A.place(a, 0));
  assert.equal(a.fixed, 1);
  for (let i = 0; i < 120 && !a.parts.some((p) => p.bug); i++) A.tick(a, 0.05, () => 0);
  assert.ok(A.take(a, 8));
  assert.equal(a.ice, 2);
  for (let i = 0; i < 500; i++) A.tick(a, 0.05);
  assert.ok(a.lost);
  assert.equal(a.hp, 0);
  assert.ok(!A.chill(a));
});
test('all skies award gold with a half-second shutter response and no drift', () => {
  for (const [level, [, duration, , cues]] of B.scenes.entries()) {
    const a = B.start(level);
    for (let i = 0; i < duration * 20 + 5; i++) {
      B.event(a, 'tick', 0.05);
      if (a.t >= cues[a.hit] + 0.5) {
        B.event(a, 'up');
        B.event(a, 'down');
      }
    }
    assert.equal(a.hit, cues.length);
    assert.equal(a.misses, 0);
    assert.ok(a.won);
  }
});
test('holding through cues, releasing on decoys or drifting cannot produce a free win', () => {
  for (const fail of ['late', 'early', 'drift']) {
    const a = B.start(0);
    for (let n = 0; n < 3; n++) {
      if (fail === 'late') for (let j = 0; j < 110; j++) B.event(a, 'tick', 0.05);
      if (fail === 'early') B.event(a, 'up');
      if (fail === 'drift') {
        B.event(a, 'drift', 30);
        B.event(a, 'tick', 0.05);
      }
      assert.ok(!a.locked);
      assert.equal(a.misses, n + 1);
      B.event(a, 'down');
    }
    assert.ok(a.lost);
    assert.ok(!a.won);
  }
});
test('release pauses the exposure and focus loss cancels it', () => {
  const a = B.start(0);
  B.event(a, 'tick', 3.3);
  B.event(a, 'up');
  B.event(a, 'tick', 9);
  assert.equal(a.t, 3.3);
  B.event(a, 'abort');
  B.event(a, 'down');
  assert.ok(a.lost);
});
