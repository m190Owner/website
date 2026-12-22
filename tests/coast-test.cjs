const { test } = require('node:test');
const assert = require('node:assert/strict');
const { execFileSync } = require('node:child_process');
const path = require('node:path');
const I = require('../arcade/packs/island.js'),
  T = require('../arcade/packs/tree.js'),
  B = require('../arcade/packs/bottles.js');
const M = require('../arcade/models.js');
test('shared world storage, recovery and visitor rules run on PHP', () => {
  const lines = execFileSync('php', [path.join(__dirname, 'coast-test.php')], { encoding: 'utf8' });
  assert.equal(lines.match(/^PASS /gm)?.length, 5);
});
test('a private six-edit island survey has a route above badge level', () => {
  const grid = I.initial();
  assert.ok(!I.legal(grid, 60, 1));
  assert.ok(!I.legal(grid, 0, 1));
  assert.ok(I.legal(grid, 27, 1));
  assert.ok(!I.legal(grid, 27, 2));
  for (const [i, k] of [
    [49, 2],
    [50, 2],
    [59, 2],
    [61, 4],
    [70, 2],
    [71, 4],
  ]) {
    assert.ok(I.legal(grid, i, k));
    grid[i] = k;
  }
  assert.equal(I.census(grid).points, 19);
  assert.equal(I.initial()[49], 1);
});
test('500 root networks are scrambled and solvable through actual rotations', () => {
  for (let n = 1; n <= 500; n++) {
    const b = T.grove(n);
    assert.ok(T.reach(b).size < b.cells.length);
    for (let i = 0; i < b.cells.length; i++) {
      for (let j = 0; j < 3 && b.cells[i] !== b.goal[i]; j++) b.cells[i] = T.turns(b.cells[i]);
      assert.equal(b.cells[i], b.goal[i]);
    }
    assert.equal(T.reach(b).size, b.cells.length);
  }
});
test('each of 250 voyages can reach the bottle and get back within the stroke allowance', () => {
  for (let n = 0; n < 250; n++) {
    const { map, par } = B.tides(n);
    const route = B.solve(map);
    let boat = { i: 42, cargo: false };
    assert.equal(route.length, par);
    for (const d of route) {
      boat = B.sail(map, boat, d);
      assert.ok(boat);
    }
    assert.deepEqual(boat, { i: 42, cargo: true });
  }
});
test('read and self-authored bottles are skipped and saved credits cannot be negative', () => {
  const records = [
    [5, 2, 1, 0],
    [4, 3, 0, 0],
    [3, 2, 3, 0],
  ];
  assert.equal(B.pick(records, 5, [4])[0], 3);
  assert.ok(!B.pick(records, 5, [3, 4]));
  assert.equal(B.letters.length, 24);
  assert.ok(!M.valid('bottles', { ...M.start.bottles(), credits: 1 }));
  assert.ok(!M.valid('tree', { ...M.start.tree(), seeds: 1 }));
});
