const test = require('node:test');
const assert = require('node:assert/strict');
const M = require('../multiverse/model.js');
const catalogue = require('../arcade/pass.js');
test('all thirteen worlds have working exits and one stamp each', () => {
  assert.equal(M.entries.length, 13);
  assert.equal(new Set(M.entries.map((e) => e.id)).size, 13);
  let route = M.entries[0];
  for (const entry of M.entries) {
    assert.equal(entry.id, route.id);
    route = M.byId(route.next);
  }
  assert.equal(route.id, M.entries[0].id);
  assert.equal(
    M.entries.reduce((mask, e) => mask | (1 << (e.n - 1)), 0),
    8191,
  );
});
test('passport recovers safely and combines finds across windows', () => {
  const p = M.load('not saved', 34);
  assert.deepEqual(M.load('{"last":"__proto__","stamps":-1,"tuned":99,"seed":null}', 34), p);
  assert.deepEqual(M.combine(p, M.load('{"tuned":3,"era":16,"visited":1}', 7)), {
    ...M.load(null, 34),
    tuned: 3,
    era: 16,
    visited: 1,
  });
  M.combine(p, M.load('{"tuned":6,"visited":2}', 0));
  assert.equal(M.count(p.tuned), 3);
  assert.equal(p.visited, 3);
});
test('courier grows from actual Arcade Pass record fields', () => {
  let p = M.load('', 157);
  const record = JSON.stringify({
    records: { chess: { played: true, won: true }, reload: { played: false } },
  });
  const a = M.achievements(record, Object.fromEntries(catalogue.games.map((g) => [g.id, g.type])));
  assert.deepEqual(a, { games: 1, badges: 1, action: 0, puzzles: 1 });
  const bird = M.companion(p, a);
  assert.equal(bird.form, 'Scholar');
  p.stamps = 8191;
  assert.equal(M.companion(p, a).rare, true);
  assert.equal(M.companion(p, a).name, bird.name);
});
test('receiver has six nonoverlapping bands and two ways to unlock the far shore', () => {
  for (let i = 0; i < 6; i++) {
    for (const delta of [-3, 0, 3])
      assert.deepEqual(M.station(M.slots[i] + delta, 2, 2026), { index: i, open: true });
    assert.equal(M.station(M.slots[i] + 4, 2, 2026).index, -1);
  }
  assert.equal(M.station(917, 11, 2026).open, false);
  assert.equal(M.station(917, 11, 9999).open, true);
});
test('bells detect fast strokes between samples, stationary taps and cooperative paths', () => {
  assert.equal(
    M.touches([
      [0, 300],
      [800, 300],
    ]),
    5,
  );
  assert.equal(
    M.touches([
      [398, 132],
      [398, 132],
    ]),
    2,
  );
  assert.equal(M.touches(M.bells), 7);
  assert.equal(
    M.touches([
      [0, 0],
      [800, 0],
    ]),
    0,
  );
});
test('residents stay on schedule across reloads and offline days', () => {
  for (let i = 0; i < 48; i++) {
    let a = M.dayPhase(1500, i),
      b = M.dayPhase(91500, i);
    assert.equal(a.label, b.label);
    assert.ok(Math.abs(a.t - b.t) < 1e-10);
  }
});
