const { test } = require('node:test');
const assert = require('node:assert/strict');
const M = require('../arcade/models.js'),
  W = require('../arcade/packs/walker.js'),
  K = require('../arcade/packs/keepsake.js');
test('all 14 desks need at least one slide and have reversible doorways and attainable gold routes', () => {
  assert.equal(W.rooms.length, 14);
  for (const r of W.rooms) {
    const path = W.solve(r);
    assert.equal(path.length, r.par);
    assert.ok(path.some((k) => k < 16));
    let a = W.initial(r);
    for (const cmd of path) {
      const b = W.move(r, a, cmd);
      assert.ok(b);
      if (cmd >= 16) assert.ok(W.bridges(r, b).some(([j]) => j === a.at));
      const cells = b.pos.flatMap(W.spaces);
      assert.equal(new Set(cells).size, 16);
      assert.ok(cells.every((v) => v >= 0 && v < 35 && !r.holes.includes(v)));
      a = b;
    }
    assert.equal(a.keys, 3);
    assert.equal(a.at, 3);
  }
});
test('a locked exit and pinned windows cannot be moved through', () => {
  const r = W.rooms[0],
    a = W.initial(r);
  assert.equal(W.move(r, a, 4), null);
  assert.equal(W.move(r, a, 1), null);
  assert.equal(W.move(r, { ...a, at: 1, keys: 1 }, 19), null);
  assert.ok(W.move(r, { ...a, at: 1, keys: 3 }, 19));
});
test('the keeper recognizes past choices, delayed visits, and a clock moving backwards', () => {
  const s = M.start.keepsake();
  K.visit(s, 1000);
  K.choose(s, 1);
  assert.match(K.visit(s, 86401000), /1 day.*sea itself.*letter/);
  assert.match(K.visit(s, 999), /a moment/);
  assert.equal(s.longest, 86400000);
  assert.equal(s.last, 86401000);
  assert.ok(M.valid('keepsake', s));
  assert.equal(K.choose(s, 0), false);
});
test('all three shores finish 12 crossings, including a reload after every single response', () => {
  for (let i = 0; i < 3; i++) {
    let s = M.start.keepsake();
    K.visit(s, 1000);
    for (let n = 0; n < 12; n++) {
      if (n < 8) assert.ok(K.choose(s, (i + n) % 3));
      for (const id of K.rounds[n]) {
        assert.ok(K.match(s, id, (i + id) % 3));
        s = JSON.parse(JSON.stringify(s));
        assert.ok(M.valid('keepsake', s));
      }
    }
    assert.equal(s.round, 12);
    assert.equal(s.stars, 4095);
    assert.equal(K.title(s), ['The summer keeper', 'The tide keeper', 'The midnight keeper'][i]);
  }
});
test('mistakes reset the current crossing without erasing the keepsakes', () => {
  const s = M.start.keepsake();
  K.choose(s, 2);
  K.match(s, 0, 2);
  K.choose(s, 0);
  K.match(s, 1, 0);
  assert.equal(K.match(s, 0, 1), false);
  assert.equal(s.step, 0);
  assert.deepEqual(s.choices, [2, 0]);
  K.match(s, 1, 0);
  K.match(s, 0, 2);
  assert.equal(s.stars, 1);
  assert.equal(s.round, 2);
  assert.ok(!M.valid('keepsake', { ...s, choices: [2] }));
  assert.ok(!M.valid('walker', { page: 14, cleared: 14, gold: 0 }));
});
