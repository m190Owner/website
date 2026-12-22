const { test } = require('node:test');
const assert = require('node:assert/strict');
const A = (global.Arcade = require('../arcade/pass.js'));
const M = (global.Cabinets = require('../arcade/models.js'));
global.ByteDunes = require('../arcade/dunes/game.js');
global.CacheEconomy = require('../arcade/reload/economy.js');
global.MicroChess = require('../arcade/chess/engine.js');
require('../arcade/backups.js');
for (const group of ['sim', 'physics', 'puzzle', 'action']) require('../arcade/' + group + '.js');
test('every catalogue link has an implementation', () => {
  assert.equal(A.games.length, 61);
  for (const key of ['name', 'id', 'url'])
    assert.equal(new Set(A.games.map((g) => g[key])).size, A.games.length, key);
  assert.equal(A.games.filter((g) => g.type === 'Secret').length, 2);
  for (const g of A.games.slice(3)) {
    const entry = g.pack ? require('../arcade/packs/' + g.pack + '.js')[g.id] : M.games[g.id];
    assert.equal(typeof entry, 'function', g.name);
  }
  for (const [id, start] of Object.entries(M.start)) assert.ok(M.valid(id, start()), id);
});
test('daily rewards once, distinguishes new moves from restored scores and resets at UTC midnight', () => {
  const p = A.fresh();
  A.advance(p, 'mines', 100, 0, false, 1200, 1);
  const base = A.xp(p);
  A.advance(p, 'mines', 100, 16, false, 100, 1);
  A.advance(p, 'mines', 100, 30, false, 0, 1);
  assert.equal(A.xp(p), base + 75);
  assert.equal(p.days, 1);
  assert.equal(p.records.mines.ms, 1300);
  A.advance(p, 'dunes', 30, 8, false, 0, 2);
  assert.equal(p.count, 8);
  assert.ok(A.valid(p));
  assert.equal(A.daily(1).id, A.daily(11).id);
});
test('both secrets unlock through play, badges and best scores persist across lower scores', () => {
  const p = A.fresh();
  A.advance(p, 'pulse', 12, 1);
  assert.equal(A.xp(p), 0);
  for (const id of ['button', 'dungeon', 'golf']) A.advance(p, id, 1, 1);
  assert.ok(A.unlocked(p, 'echo'));
  assert.ok(!A.unlocked(p, 'pulse'));
  for (const id of ['button', 'dungeon', 'golf']) A.advance(p, id, A.get(id).target, 1);
  A.advance(p, 'golf', 0);
  assert.equal(A.badges(p), 3);
  assert.equal(p.records.golf.best, 6);
  assert.ok(A.unlocked(p, 'pulse'));
  A.advance(p, 'chess', 32);
  assert.equal(A.badges(p), 3);
  A.advance(p, 'chess', 12, 1, true);
  assert.equal(A.badges(p), 4);
  assert.equal(A.percent(p, A.get('chess')), 100);
});
test('opening is safe, limited and stable at negative coordinates', () => {
  for (const x of [-100, -4, 0, 2, 99]) {
    const s = M.start.mines();
    const n = M.reveal(s, x, -x);
    assert.ok(n >= 9 && n <= 14);
    assert.equal(M.nearby(s, x, -x), 0);
    for (const key of Object.keys(s.map)) assert.equal(M.bomb(s, ...key.split(',').map(Number)), false);
    assert.equal(M.reveal(s, x, -x), 0);
    let i = 0;
    while (!M.bomb(s, i, 0)) i++;
    assert.equal(M.reveal(s, i, 0), -1);
    assert.equal(M.reveal(s, i, 0), 0);
    assert.equal(s.blasts, 1);
    assert.ok(M.valid('mines', s));
  }
});
test('server bottlenecks, heat penalties and capped offline income', () => {
  const s = M.start.server();
  s.cpu = 2;
  s.sites = 4;
  assert.equal(M.hosting(s).capacity, 4);
  const hot = M.hosting(s);
  s.cooling = 2;
  const cool = M.hosting(s);
  assert.ok(hot.profit < cool.profit);
  const now = s.last + 86400 * 3000;
  M.settle('server', s, now);
  M.settle('server', s, now);
  assert.equal(s.cash, 25 + 86400 * cool.profit);
  assert.ok(M.valid('server', s));
});
test('download stops on interruption, resumes with a manager and caps at one terabyte', () => {
  const s = M.start.download();
  M.settle('download', s, s.last + 70000);
  assert.ok(s.fault);
  assert.equal(s.credits, 45);
  const mb = s.mb;
  M.settle('download', s, s.last + 50000);
  assert.equal(s.mb, mb);
  s.manager = 2;
  s.fault = 0;
  s.line = 5;
  M.settle('download', s, s.last + 300000);
  assert.equal(s.mb, 1e6);
  assert.ok(M.valid('download', s));
});
test('settlements expand over time and pets consume exponentially more RAM', () => {
  const s = M.start.planet();
  s.tiles = s.tiles.map((_, i) => (i < 100 ? (i % 4) + 1 : 0));
  M.settle('planet', s, s.last + 900000);
  assert.ok(s.people >= 500);
  assert.ok(s.tiles.filter(Boolean).length > 100);
  assert.ok(M.valid('planet', s));
  const r = M.start.ranch();
  r.pets = [3, 1];
  assert.equal(M.usage(r), 40);
  assert.ok(!M.valid('ranch', r));
  r.ram = 48;
  assert.ok(M.valid('ranch', r));
});
function storage() {
  const store = new Map();
  return {
    getItem: (k) => store.get(k) ?? null,
    setItem: (k, v) => store.set(k, v),
    removeItem: (k) => store.delete(k),
  };
}
test('save transfer covers legacy games, new games and pass but leaves other keys untouched', () => {
  const from = storage(),
    to = storage();
  from.setItem('personal', 'abc');
  to.setItem('personal', 'def');
  from.setItem(A.key, JSON.stringify(A.fresh()));
  from.setItem(
    'm190.pocket-gambit.v1',
    JSON.stringify({
      version: 1,
      moves: [MicroChess.legal(MicroChess.initial())[0]],
      depth: 1,
      flipped: false,
    }),
  );
  from.setItem('m190.cache-money.v1', JSON.stringify(CacheEconomy.initial()));
  from.setItem('m190.byte-dunes.v1', JSON.stringify(ByteDunes.create()));
  for (const id of Object.keys(M.start)) from.setItem(A.file(id), JSON.stringify(M.start[id]()));
  const raw = Backups.collect(from);
  assert.ok(!raw.includes('personal'));
  Backups.restore(to, raw);
  assert.equal(Backups.collect(to), raw);
  assert.equal(to.getItem('personal'), 'def');
});
test('reject damaged backups and restore prior contents if storage fills during import', () => {
  const to = storage(),
    from = storage();
  to.setItem(A.file('button'), '{"presses":6}');
  const valid = Backups.collect(to);
  for (const [key, value] of [
    ['personal', 'value'],
    [A.file('server'), {}],
    [A.file('planet'), { tiles: [] }],
    [A.key, { version: 1 }],
    ['m190.pocket-gambit.v1', { version: 1, depth: 1, moves: [{ from: 2, to: 46 }], flipped: false }],
  ]) {
    const data = JSON.parse(valid);
    data.saves[key] = value;
    assert.throws(() => Backups.restore(to, JSON.stringify(data)));
    assert.equal(Backups.collect(to), valid);
  }
  const set = to.setItem;
  let failed = false;
  to.setItem = (k, v) => {
    if (!failed) {
      failed = true;
      throw Error('quota');
    }
    set(k, v);
  };
  assert.throws(() => Backups.restore(to, Backups.collect(from)));
  assert.equal(Backups.collect(to), valid);
});
