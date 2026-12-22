const { test } = require('node:test');
const assert = require('node:assert/strict');
const M = require('../arcade/models.js');
const U = require('../arcade/packs/undo.js');
const R = require('../arcade/packs/resize.js');
const solutions = [
  'llzrrrr',
  'rrruullllllzwwwwwwwwwwwlll',
  'luurrzrrwwwruurr',
  'luuzruuzdwwdrrr',
  'luullzrwwwwuurrzwwwwwwwwwddlll',
  'llllzrwwwrr',
  'llrzrwrrr',
  'uullllzrruurrzlwwwwwwlll',
  'luullrzrwwwwuurrzlwwwwwwwwllll',
  'luullzruuwwrrrrzrrwwwwwwwrrrzwwwwwwwwwwwwddlll',
  'uullwwwwwrzrrwwuurrzwwwwwwwwddwlll',
  'uulllwwwwwwwwwwwrzrruuwrrrrrzrrrwwwwwwwrrrrzwwwwwwwwwwwwwrddwllll',
];
test('all echo rooms have playable, turn-limited solutions', () => {
  assert.equal(solutions.length, U.rooms.length);
  for (const [i, r] of U.rooms.entries()) {
    const p = U.start(r);
    assert.ok(r.rows.every((row) => row.length === r.w));
    for (const cmd of solutions[i]) assert.ok(U.act(r, p, cmd), r.name);
    assert.equal(p.echoes.length, r.limit);
    assert.equal(r.map[p.path.at(-1)], 'G');
    assert.ok(p.echoes.concat([p.path]).every((path) => path.length <= r.time + 1));
    assert.ok(!U.act(r, p, 'w'));
  }
});
test('a recorded route moves one step per turn, freezes and can be recalled and edited', () => {
  const r = U.rooms[0],
    s = U.start(r);
  assert.equal(U.act(r, s, 'z'), false);
  for (const k of 'llzr') assert.ok(U.act(r, s, k));
  assert.equal(U.plates(r, s).includes('a'), false);
  assert.equal(U.act(r, s, 'z'), false);
  for (const k of 'rr') assert.ok(U.act(r, s, k));
  assert.ok(U.plates(r, s).includes('a'));
  assert.ok(U.act(r, s, 'cancel'));
  assert.equal(s.echoes.length, 0);
  assert.ok(U.act(r, s, 'back'));
  assert.equal(s.path.length, 2);
  assert.equal(U.plates(r, s).includes('a'), false);
});
test('every folding grid requires a width change and offers a shortest route to the folder', () => {
  assert.equal(new Set(R.levels).size, 16);
  for (const m of R.levels) {
    assert.equal(m.length, 36);
    let s = R.initial(m);
    assert.equal(R.solve(m, s, 'lrud'), null);
    const route = R.solve(m);
    assert.ok(route.length >= 6);
    for (const d of route) {
      const prev = s;
      s = R.move(m, s, d);
      assert.ok(s);
      if ('+-'.includes(d)) assert.deepEqual([s.x, s.y], [prev.x, prev.y]);
    }
    assert.equal(m[s.y * s.w + s.x], 'G');
    assert.equal(s.bits, 7);
  }
});
test('pins, direction arrows, width limits and incomplete folders block movement', () => {
  const p = { x: 0, y: 0, w: 4, bits: 0 };
  for (const [m, d] of [
    ['!...', '+'],
    ['>...', 'd'],
    ['.G..', 'r'],
    ['....', '-'],
    ['....', 'l'],
    ['.#..', 'r'],
  ])
    assert.equal(R.move(m, p, d), null);
  assert.ok(R.move('.G..', { ...p, bits: 7 }, 'r'));
});
test('progress import validates earned pages and turn totals', () => {
  assert.ok(!M.valid('resize', { cleared: 1, room: 1, perfect: 2 }));
  assert.ok(M.valid('resize', { cleared: 16, room: 15, perfect: 65535 }));
  assert.ok(!M.valid('undo', { cleared: 0, room: 1, best: Array(12).fill(0) }));
  assert.ok(!M.valid('undo', { cleared: 12, room: 11, best: Array(12).fill(85) }));
});
