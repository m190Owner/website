const { test } = require('node:test'),
  assert = require('node:assert/strict');
const A = (global.Arcade = require('../arcade/pass.js')),
  M = (global.Cabinets = require('../arcade/models.js'));
const D = require('../arcade/packs/museum.js'),
  C = (global.MicroChess = require('../arcade/chess/engine.js'));
global.ByteDunes = require('../arcade/dunes/game.js');
global.CacheEconomy = require('../arcade/reload/economy.js');
require('../arcade/backups.js');
test('all sculptures have distinct projections and no single cube can be skipped', () => {
  assert.equal(new Set(D.projections.map(JSON.stringify)).size, 12);
  for (const [i, model] of D.originals.entries()) {
    assert.ok(D.solved(i, model));
    assert.ok(!D.solved(i, 0));
    for (let j = 0; j < 27; j++) assert.ok(!D.solved(i, model ^ (1 << j)));
  }
  assert.deepEqual(
    D.rays(1).flatMap((v, i) => (v ? [i] : [])),
    [0, 15, 24],
  );
  assert.deepEqual(
    D.rays(1 << 26).flatMap((v, i) => (v ? [i] : [])),
    [8, 11, 20],
  );
  const s = M.start.museum();
  s.drafts[0] = 1 << 27;
  assert.ok(!M.valid('museum', s));
});
test('legacy scores stay undated and new milestone dates are written exactly once', () => {
  const p = A.fresh();
  p.records.server = { played: true, best: 1, won: false, ms: 4000 };
  A.advance(p, 'server', 2, 1, false, 10, 5, false, 1100);
  assert.equal(p.records.server.first, undefined);
  A.advance(p, 'dunes', 0, 0, false, 5, 5, false, 1200);
  assert.equal(p.records.dunes.first, undefined);
  A.advance(p, 'dunes', 1, 1, false, 5, 5, false, 1300);
  A.advance(p, 'dunes', 1e6, 0, false, 5, 5, false, 1600);
  A.advance(p, 'dunes', 1e6, 0, false, 5, 5, false, 1700);
  assert.deepEqual(
    D.history(A, p).map((e) => e.at),
    [1600, 1300, undefined],
  );
  assert.ok(A.valid(p));
  p.records.dunes.medal = -1;
  assert.ok(!A.valid(p));
});
test('the collection follows every unlocked game and secret rooms require earned badges', () => {
  const p = A.fresh(),
    s = M.start.museum(),
    halls = () => D.rooms(A, p, s);
  assert.ok(!halls().some((h) => h.name.startsWith('Vault')));
  A.advance(p, 'button', A.get('button').target);
  assert.equal(halls().find((h) => h.name === 'Vault 1').items[0].g.id, 'button');
  assert.ok(!halls().some((h) => h.name === 'Starlight'));
  for (const id of ['dunes', 'npc']) A.advance(p, id, A.get(id).target);
  assert.equal(halls().find((h) => h.name === 'Starlight').items.length, 3);
  assert.deepEqual(
    halls()
      .filter((h) => h.name.startsWith('Collection'))
      .flatMap((h) => h.items.map((v) => v.g.id)),
    A.games.map((g) => g.id),
  );
});
test('a legal winning chess position and first dune scoop survive a backup round trip', () => {
  const p = A.fresh();
  let state = C.initial();
  const keys = [C.key(state)];
  for (const code of ['e2e4', 'e7e5', 'f1c4', 'b8c6', 'd1h5', 'g8f6', 'h5f7']) {
    const move = C.legal(state).find((m) => C.name(m.from) + C.name(m.to) === code);
    assert.ok(move);
    state = C.apply(state, move);
    keys.push(C.key(state));
  }
  assert.equal(C.outcome(state, keys).winner, 'w');
  const board = state.board.map((v) => v || '.').join('');
  A.advance(p, 'chess', 4, 1, true);
  A.preserve(p, 'chess', board);
  A.preserve(p, 'chess', board);
  assert.deepEqual(p.records.chess.boards, [board]);
  const dune = ByteDunes.create();
  let grain;
  ByteDunes.dig(dune, 37, (x, h) => (grain = [x, h]));
  A.advance(p, 'dunes', 1, 1);
  A.preserve(p, 'dunes', grain);
  A.preserve(p, 'dunes', [1, 2]);
  assert.deepEqual(p.records.dunes.grain, grain);
  assert.equal(grain[0], 37);
  const data = new Map([
    [A.key, JSON.stringify(p)],
    [A.file('museum'), JSON.stringify({ ...M.start.museum(), pieces: D.originals })],
  ]);
  const storage = {
    getItem: (k) => data.get(k) ?? null,
    setItem: (k, v) => data.set(k, v),
    removeItem: (k) => data.delete(k),
  };
  const backup = Backups.collect(storage);
  data.clear();
  Backups.restore(storage, backup);
  assert.deepEqual(JSON.parse(data.get(A.key)), p);
  p.records.chess.boards = ['bad'];
  assert.ok(!A.valid(p));
});
