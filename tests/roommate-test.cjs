const { test } = require('node:test'),
  assert = require('node:assert/strict');
const R = require('../arcade/packs/roommate.js'),
  M = require('../arcade/models.js');
test('every visitor folder starts scrambled and its clues identify exactly one arrangement', () => {
  assert.equal(R.all.length, 24);
  for (let round = 0; round < 24; round++)
    for (let i = 0; i < 6; i++) {
      const f = R.design(round, i);
      assert.equal(new Set(f.filesHere).size, 4);
      const good = R.all.filter((v) => f.rules.every((r) => R.fits(r, v)));
      assert.equal(good.length, 1);
      assert.notDeepEqual(good[0], f.initial);
      for (const rule of f.rules) assert.doesNotMatch(R.describe(rule, f.filesHere), /undefined/);
    }
});
test('personality follows the majority and favors neither side in a tie', () => {
  assert.deepEqual(['000012', '111120', '222201', '012012', '112122'].map(R.nature), [0, 1, 2, 3, 3]);
  for (const order of ['3231', '2', '0124', 4])
    assert.ok(!M.valid('roommate', { ...M.start.roommate(), order }));
});
test('virtual app learning is off by default and groups games without storing game titles', () => {
  let saved = null;
  global.localStorage = { getItem: () => saved, setItem: (_, v) => (saved = v) };
  R.remember('zoom');
  assert.equal(saved, null);
  assert.equal(R.favorite(), 'Memory off');
  saved = '[0,0,0,0,0,0,0]';
  R.remember('roommate');
  R.remember('terminal');
  assert.equal(R.favorite(), 'Favorite · Terminal');
  R.remember('dunes');
  R.remember('npc');
  assert.equal(R.favorite(), 'Favorite · Micro Arcade');
  assert.equal(saved, '[0,0,0,0,1,2,0]');
  delete global.localStorage;
});
