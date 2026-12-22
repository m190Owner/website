const { test } = require('node:test');
const assert = require('node:assert/strict');
const M = require('../arcade/models.js');
const { release, tick, lift, sites, grade } = require('../arcade/packs/diver.js');
function run(r, p, t) {
  const a = release(p);
  for (let i = 0; i < 720 && !a.end; i++) {
    if (i === t) {
      assert.ok(lift(a));
      assert.equal(lift(a), false);
    }
    tick(a, r);
  }
  assert.ok(a.end);
  return a;
}
test('each dive has a range of viable lift times and release angles', () => {
  for (const r of sites) {
    let robust = false;
    for (let p = 0; p < 6.29 && !robust; p += 0.025) {
      let streak = 0;
      for (let t = 114; t <= 276; t += 6) {
        if (grade(run(r, p, t), r) === 2 && grade(run(r, p + 0.015, t), r) === 2) streak++;
        else streak = 0;
        if (streak >= 3) {
          robust = true;
          break;
        }
      }
    }
    assert.ok(robust, r.name);
  }
});
test('failed dives cannot be revived or claimed and pearl hunting is optional', () => {
  const outcomes = new Set();
  for (const r of sites)
    for (let p = 0; p < 6.29; p += 0.15)
      for (const t of [16, 100, 165, 222, 248, 500]) {
        const a = run(r, p, t);
        outcomes.add(a.end);
        if (a.end !== 'Home' || !a.hit) assert.equal(grade(a, r), 0);
        assert.equal(lift(a), false);
        const frozen = { ...a };
        tick(a, r);
        assert.deepEqual(a, frozen);
      }
  assert.deepEqual(outcomes, new Set(['Home', 'Urchin', 'Miss', 'Sand']));
  assert.equal(grade({ hit: 1, end: 'Home', rare: false }, sites[0]), 1);
  assert.equal(grade({ hit: 1, end: 'Home', rare: true }, sites[1]), 0);
});
test('diving logs reject holes, impossible stamps and unavailable sites', () => {
  const s = M.start.diver();
  s.stamps[2] = 1;
  assert.ok(!M.valid('diver', s));
  s.stamps[0] = 3;
  s.stamps[1] = 2;
  assert.ok(!M.valid('diver', s));
  s.stamps[0] = 1;
  s.site = 3;
  assert.ok(M.valid('diver', s));
  s.site = 4;
  assert.ok(!M.valid('diver', s));
});
