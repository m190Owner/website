const { test } = require('node:test');
const assert = require('node:assert/strict');
const A = require('../arcade/pass.js'),
  M = require('../arcade/models.js'),
  B = require('../arcade/packs/boil.js'),
  P = require('../arcade/packs/mural.js');
test('power windows and overpressure are distinct and capped', () => {
  const s = M.start.boil();
  assert.equal(B.fire(s, 100), 0.25);
  assert.equal(B.fire(s, 61), 4);
  assert.equal(B.fire(s, 72), 5);
  assert.equal(B.fire(s, 0), 1);
  assert.equal(s.streak, 0);
  assert.ok(B.buy(s, 'coil'));
  assert.ok(!B.buy(s, 'coil'));
  assert.ok(!B.expand(s));
  assert.ok(!B.buy(s, 'unknown'));
});
test('nine reservoirs can be completed without perfect timing and retain all progress', () => {
  let s = M.start.boil();
  for (let i = 0; i < 9; i++) {
    const base = B.total(s);
    while (s.heat < B.capacity(s)) {
      B.fire(s, 20);
      B.buy(s, 'coil');
      assert.ok(s.pumps < 1000);
    }
    const final = B.total(s);
    assert.equal(final - base, B.capacity(s));
    assert.ok(M.valid('boil', s));
    assert.equal(B.expand(s), i < 8);
    s = JSON.parse(JSON.stringify(s));
    assert.equal(B.total(s), final);
  }
  assert.equal(B.total(s), A.get('boil').target);
  assert.equal(B.target, B.total(s));
  assert.equal(B.fire(s, 60), 0);
});
test('heat does not spill across builds or accrue twice after clock reversal', () => {
  const s = M.start.boil();
  B.fire(s, 61);
  assert.ok(B.buy(s, 'rotor'));
  const now = s.last;
  B.settle(s, now + 1000);
  assert.equal(s.heat, 4.09);
  B.settle(s, now);
  assert.equal(s.last, now + 1000);
  B.settle(s, now + 1e8);
  assert.equal(s.heat, 24);
  assert.ok(B.expand(s));
  assert.equal(B.settle(s, now + 1e8), 0);
  assert.ok(!M.valid('boil', { ...s, heat: 116 }));
});
test('the pixel order visits each position once per section even at a nonzero origin', () => {
  const seen = new Uint8Array(1e6);
  for (let i = 0; i < 1e6; i++) {
    const offset = (799221 + i * 7919) % 1e6;
    seen[offset]++;
    if (P.rank(offset % 1000, Math.floor(offset / 1000), 799221) !== i)
      assert.fail('wrong exposure order');
  }
  assert.ok(seen.every((x) => x === 1));
  for (let i = 0; i < 1000; i++) assert.equal(P.tile(...P.center(i)), i);
  assert.equal(P.tile(39999, 24999), 999);
});
test('lenses require clues and a full active run reaches one billion exactly with a small save', () => {
  const s = M.start.mural();
  assert.equal(P.paint(s, 20123, 12456), 1);
  assert.equal(P.rank(20123, 12456, s.origins[500]), 0);
  let steps = 0;
  while (s.lens < 15) {
    P.paint(s, ...P.center(500));
    P.buy(s, 0);
    assert.ok(++steps < 300);
  }
  const dust = s.dust;
  s.dust = 999;
  assert.ok(!P.buy(s, 0));
  s.dust = dust;
  for (const [i] of P.stars) {
    while (s.tiles[i] < 250000) {
      P.paint(s, ...P.center(i));
      P.buy(s, 0);
    }
    assert.ok(M.valid('mural', s));
  }
  assert.equal(s.found, 1023);
  while (s.lens < 20 || s.scanners < 6) {
    P.paint(s, ...P.center(499));
    P.buy(s, 0);
    P.buy(s, 1);
    assert.ok(++steps < 600);
  }
  P.auto(s, s.last + 1e8);
  assert.ok(s.tiles.every((x) => x === 1000000));
  assert.equal(P.sum(s), P.MAX);
  assert.equal(P.MAX, A.get('mural').target);
  assert.equal(P.paint(s, 0, 0), 0);
  assert.ok(JSON.stringify(s).length < 16500);
  assert.ok(M.valid('mural', s));
});
test('scanners keep fractional work, cap unattended time, and wrap safely from the last tile', () => {
  const s = M.start.mural();
  s.scanners = 1;
  s.focus = 999;
  s.tiles[999] = 999999;
  const now = s.last;
  assert.equal(P.auto(s, now + 1000), 0);
  assert.equal(P.auto(s, now + 2000), 1);
  assert.equal(P.auto(s, now + 1e8), 28080);
  assert.equal(s.tiles[0], 28080);
  assert.equal(P.auto(s, now), 0);
  s.tiles[2] = 1e6 + 1;
  assert.ok(!M.valid('mural', s));
});
test('all ten miniature designs are visible inside the real mural at pixel scale', () => {
  const marks = P.stars.map(([i]) => {
    const [x, y] = P.center(i);
    return Array.from({ length: 49 }, (_, j) =>
      P.pigment(x - 120 + (j % 7) * 40, y - 120 + Math.floor(j / 7) * 40),
    ).join(',');
  });
  assert.equal(new Set(marks).size, 10);
});
