const { test } = require('node:test');
const assert = require('node:assert/strict');
const M = require('../arcade/models.js'),
  F = require('../arcade/packs/foundry.js'),
  R = require('../arcade/packs/ridge.js');
test('the actual three-gate wiring implements XOR for every input', () => {
  const solutions = [];
  for (let i = 0; i < 64; i++) {
    const wire = [i & 3, (i >> 2) & 3, i >> 4];
    if (F.wired(wire)) solutions.push(wire);
  }
  assert.deepEqual(solutions, [
    [2, 1, 0],
    [1, 2, 0],
    [3, 0, 3],
    [0, 3, 3],
  ]);
  assert.equal(F.wired(M.start.foundry().wire), false);
});
test('six processor tasks execute in four bits for all 16 register values', () => {
  const programs = [
    [1, 0],
    [2, 4],
    [3, 0, 1],
    [4, 1],
    [4, 4, 4],
    [2, 0, 2],
  ];
  assert.equal(programs.length, F.tasks.length);
  for (const [i, code] of programs.entries()) {
    assert.ok(F.verify(i, code), F.tasks[i][0]);
    assert.ok(!F.verify(i, []));
    assert.ok(!F.verify(i, code.concat(0, 0)));
    for (let v = 0; v < 16; v++) assert.ok(F.execute(v, code).every((n) => n >= 0 && n <= 15));
  }
  assert.deepEqual(F.execute(15, [0, 2, 1]), [15, 0, 15, 14]);
});
test('progression from sand to universe and back requires gates and boot, with production kept on return', () => {
  const s = M.start.foundry();
  let t = s.last;
  for (let i = 0; i < 9; i++) {
    assert.equal(s.tier, i);
    assert.ok(!F.act(s, 'advance', t));
    if (i === 0) for (let j = 0; j < 8; j++) F.act(s, 'tap', t, true);
    else F.settle(s, (t += 3600000));
    if (i === 3) {
      assert.ok(!F.act(s, 'advance', t));
      s.wire = [1, 2, 0];
      s.soldered = F.wired(s.wire);
    }
    if (i === 4) {
      assert.ok(!F.act(s, 'advance', t));
      s.programs = 63;
    }
    assert.ok(F.act(s, 'advance', t));
    assert.ok(M.valid('foundry', s));
  }
  assert.ok(!F.act(s, 'tap', t));
  assert.equal(F.rate(s), 0);
  assert.ok(F.act(s, 'enter', t));
  assert.equal(s.depth, 1);
  assert.equal(s.tier, 0);
  assert.equal(F.power(s), 1.5 * 2.25);
  assert.ok(!s.soldered);
  assert.ok(M.valid('foundry', s));
});
test('machine upgrades increase production, bound inventory and never double count offline time', () => {
  const s = M.start.foundry(),
    t = s.last;
  assert.ok(!F.act(s, 'auto', t));
  for (let i = 0; i < 4; i++) {
    while (s.stock < F.upgrade(s)) F.act(s, 'tap', t);
    const before = F.rate(s);
    assert.ok(F.act(s, 'auto', t));
    assert.ok(F.rate(s) > before);
  }
  assert.ok(!F.act(s, 'auto', t));
  F.settle(s, t + 100000000);
  assert.equal(s.stock, F.costs[0] * 2);
  assert.equal(F.settle(s, t), 0);
  assert.equal(F.settle(s, t + 100000000), 0);
  assert.ok(!M.valid('foundry', { ...s, code: [8] }));
});
test('a wide meadow and a focused summit achieve all six landmarks without losing grains', () => {
  const s = M.start.ridge();
  s.width = 2;
  for (let i = 0; i < 900; i++) {
    if (i === 95) s.width = 0;
    R.rain(s, 12);
    R.record(s);
  }
  assert.ok(M.valid('ridge', s));
  assert.equal(R.count(s), 6);
  assert.equal(R.amount(s), s.grains);
  assert.ok(R.profile(s).peak >= 140);
  assert.ok(s.rock.some((x) => x > 0));
  assert.ok(s.trees.some((x) => x > 0));
  const prior = R.amount(s);
  const removed = R.erode(s);
  assert.ok(removed);
  assert.equal(prior, R.amount(s) + removed);
  assert.ok(M.valid('ridge', s));
  assert.equal(R.count(s), 6);
});
test('wind collects four hours away once, handles fractional time, and carries no debt across clock changes', () => {
  const s = M.start.ridge();
  let t = s.last;
  assert.ok(!R.buy(s));
  R.rain(s, 60);
  assert.ok(R.buy(s));
  assert.equal(R.wind(s, (t += 2000)), 0);
  assert.equal(R.wind(s, (t += 2000)), 1);
  assert.equal(R.wind(s, (t += 86400000)), 3600);
  assert.equal(R.wind(s, t - 4000), 0);
  assert.equal(R.wind(s, t), 0);
  assert.equal(R.amount(s), 3661);
  assert.ok(M.valid('ridge', s));
});
test('raking and carving cannot create soil, even at the map edges', () => {
  const s = M.start.ridge();
  s.x = 0;
  assert.ok(!R.shift(s, -1));
  R.drop(s, 0);
  s.grains++;
  assert.ok(R.shift(s, 1));
  assert.equal(R.amount(s), 1);
  assert.equal(R.erode(s), 1);
  assert.ok(M.valid('ridge', s));
  s.rock[0] = 1;
  assert.ok(!M.valid('ridge', s));
});
