const { test } = require('node:test');
const assert = require('node:assert/strict');
const M = require('../arcade/models.js'),
  I = require('../arcade/packs/interview.js'),
  A = require('../arcade/packs/archive.js');
test('all interview routes end, preserve valid progress, and the seventh file requires three endings', () => {
  for (const previous of [0, 3, 7, 127]) {
    const seen = new Set();
    function visit(s) {
      assert.ok(M.valid('interview', s));
      const scene = I.scene(s);
      assert.ok(scene);
      if (scene.end !== -1) {
        assert.ok(s.ends & (1 << scene.end));
        seen.add(scene.end);
        return;
      }
      assert.ok(scene.choices.length > 0);
      scene.choices.forEach((label, i) => {
        const next = { ...s };
        assert.ok(label);
        assert.ok(I.choose(next, i));
        visit(next);
      });
    }
    visit({ ends: previous, path: '' });
    assert.equal(seen.size, previous < 7 ? 6 : 7);
    assert.equal(seen.has(6), previous >= 7);
  }
});
test('a second interview remembers endings but does not carry the badge into the next run', () => {
  const s = M.start.interview();
  for (const v of '00000') I.choose(s, +v);
  assert.equal(s.ends, 1);
  assert.equal(I.scene(s).end, 0);
  s.path = '';
  I.choose(s, 1);
  assert.deepEqual(I.scene(s).props, ['Sealed minute']);
  assert.equal(s.ends, 1);
  assert.ok(!I.choose(s, 9));
});
test('the album captions, mic order, recording and station log restore all four files', () => {
  let s = M.start.archive();
  const word = A.pages[2][2].map((p) => p.split(' • ')[1][0]).join('');
  assert.ok(!A.repair(s, 'FAKE'));
  assert.equal(s.fixed, 0);
  assert.equal(s.mistakes, 1);
  s.entry = word.slice(0, 2);
  assert.ok(M.valid('archive', s));
  s = JSON.parse(JSON.stringify(s));
  assert.ok(A.repair(s, s.entry + word.slice(2)));
  assert.ok(A.repair(s, '3102'));
  assert.ok(!A.repair(s, 'SYNC'));
  const matches = [];
  for (s.offset = 0; s.offset < 8; s.offset++)
    for (s.invert of [true, false])
      if (A.signal(s).every((v, i) => A.target[i] === v)) matches.push([s.offset, s.invert]);
  assert.deepEqual(matches, [[5, true]]);
  [s.offset, s.invert] = matches[0];
  assert.ok(A.repair(s));
  assert.ok(M.valid('archive', s));
  assert.ok(!A.repair(s, '121'));
  assert.ok(A.repair(s, '120'));
  assert.equal(s.fixed, 4);
  assert.ok(!A.repair(s, '120'));
  assert.equal(s.mistakes, 3);
});
test('corrupted saves cannot inject text or invalid signal settings', () => {
  for (const patch of [
    { entry: 'X' },
    { fixed: 1, entry: '11113' },
    { offset: 8 },
    { invert: 1 },
    { fixed: 3, entry: '300' },
  ])
    assert.ok(!M.valid('archive', { ...M.start.archive(), ...patch }));
  assert.ok(!M.valid('interview', { ends: 128, path: '' }));
  assert.ok(!M.valid('interview', { ends: 1, path: '<b>' }));
  assert.equal(I.scene({ path: '333', ends: 0 }), null);
});
