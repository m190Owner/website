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
  assert.equal(A.games.length, 254);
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
test('an established pass and seven in-progress games survive export and restore together', () => {
  const from = storage(),
    to = storage(),
    pass = A.fresh();
  A.advance(pass, 'dunes', 1, 1);
  A.preserve(pass, 'dunes', [31, 18]);
  A.advance(pass, 'museum', 12, 1);
  const data = {};
  for (const id of ['brass', 'ice', 'beats', 'lantern', 'loom', 'grove', 'rally']) {
    pass.installed.push(id);
    A.advance(pass, id, 1, 1);
    data[id] = M.start[id]();
  }
  data.rally.logs[0] = '939';
  data.rally.best[0] = '93999';
  data.grove.logs[0] = '2888';
  data.brass.records[0] = 3;
  data.brass.level = 1;
  data.brass.moves = '53';
  data.lantern.best[0] = 2;
  data.lantern.page = 1;
  data.lantern.log[0] = [1, 25];
  data.lantern.log[1] = [1, 9];
  data.ice.mode = 1;
  data.ice.drills = 1;
  data.ice.logs[0] = [
    [-6, 79, 1, [0, 1, 2, 3]],
    [1, 82, 0, []],
  ];
  data.beats.bpm = 110;
  data.beats.song[3] = '0010000100000010';
  data.beats.logs[0] = 'F';
  data.beats.tuning[0][1] = 1;
  data.beats.records[0] = 1;
  data.loom.records[0] = 2;
  data.loom.logs[0] = 'ABDL';
  data.loom.page = 1;
  data.loom.logs[1] = 'CD';
  const old = M.start.post();
  old.drafts[0].route = '3100';
  from.setItem(A.file('post'), JSON.stringify(old));
  from.setItem(A.key, JSON.stringify(pass));
  for (const [id, s] of Object.entries(data)) from.setItem(A.file(id), JSON.stringify(s));
  const raw = Backups.collect(from);
  Backups.restore(to, raw);
  assert.deepEqual(JSON.parse(to.getItem(A.key)), pass);
  assert.deepEqual(JSON.parse(to.getItem(A.file('post'))), old);
  const states = {};
  for (const id of Object.keys(data)) {
    states[id] = JSON.parse(to.getItem(A.file(id)));
    assert.deepEqual(states[id], data[id]);
  }
  const { brass, lantern, ice, beats, loom } = states;
  const B = require('../arcade/packs/brass.js'),
    L = require('../arcade/packs/lantern.js'),
    I = require('../arcade/packs/ice.js'),
    N = require('../arcade/packs/beats.js'),
    W = require('../arcade/packs/loom.js');
  assert.equal(B.replay(brass.level, brass.rig, brass.moves).turn, 2);
  assert.equal(L.replay(L.designs[1], lantern.log[1]).stack.length, 2);
  assert.equal(I.restore(ice.logs[0]).stones.length, 2);
  assert.ok(N.matches(N.tracks[0], beats.tuning[0]));
  assert.equal(W.replay(W.boards[0], loom.logs[0]), W.boards[0].solution);
  assert.equal(Backups.collect(to), raw);
});
test('Arcade Pass transfers coupled cars, a sealed duel, a wildlife print and a time-loop discovery with older saves', () => {
  const from = storage(),
    to = storage(),
    pass = A.fresh();
  const ids = ['shunt', 'foil', 'hide', 'orbit', 'dunes'];
  pass.installed = ids;
  for (const id of ids) A.advance(pass, id, 1, 1);
  const shunt = M.start.shunt(),
    foil = M.start.foil(),
    hide = M.start.hide(),
    orbit = M.start.orbit();
  shunt.logs[0] = '"';
  foil.local = true;
  foil.ready[0] = 1;
  foil.drafts[8] = '4423';
  hide.album[0] = [0, 421, 288, 0];
  orbit.log = 'MADGHN';
  orbit.context = [0, 3, 3, 3, 19, 83];
  orbit.notes = 211;
  from.setItem(A.key, JSON.stringify(pass));
  from.setItem('m190.byte-dunes.v1', JSON.stringify(ByteDunes.create()));
  for (const [id, state] of Object.entries({ shunt, foil, hide, orbit }))
    from.setItem(A.file(id), JSON.stringify(state));
  const raw = Backups.collect(from);
  Backups.restore(to, raw);
  assert.equal(Backups.collect(to), raw);
  const read = (id) => JSON.parse(to.getItem(A.file(id)));
  const train = require('../arcade/packs/shunt.js');
  assert.deepEqual(train.replay(train.yard(0), read('shunt').logs[0]).tracks, ['A', 'BB', 'A']);
  assert.equal(read('foil').drafts[8], '4423');
  assert.equal(read('foil').ready[0], 1);
  assert.equal(require('../arcade/packs/hide.js').grade(0, read('hide').album[0]).points, 100);
  const save = read('orbit');
  assert.equal(
    require('../arcade/packs/orbit.js').replay(save.log, save.base, save.context).history.at(-1),
    'Decode reply',
  );
});
test('Arcade Pass transfers fossil marks, lightning replays, a live trick and a radio draft alongside Byte Dunes', () => {
  const from = storage(),
    to = storage(),
    pass = A.fresh();
  pass.installed = ['dunes', 'fossil', 'spark', 'trick', 'radio'];
  const saves = Object.fromEntries(pass.installed.slice(1).map((id) => [id, M.start[id]()]));
  saves.fossil.boards[0] = '11111' + '0'.repeat(20);
  saves.spark.records[0] = [-28];
  saves.trick.logs[0] = [21, 10];
  saves.radio.page = 11;
  saves.radio.mixes[11] = [-2, 3, 1, -1, 1];
  for (const [id, s] of Object.entries(saves)) {
    from.setItem(A.file(id), JSON.stringify(s));
    A.advance(pass, id, +(id === 'spark'), 1);
  }
  from.setItem(A.key, JSON.stringify(pass));
  const dune = ByteDunes.create();
  from.setItem('m190.byte-dunes.v1', JSON.stringify(dune));
  const backup = Backups.collect(from);
  Backups.restore(to, backup);
  assert.equal(Backups.collect(to), backup);
  const get = (id) => JSON.parse(to.getItem(A.file(id)));
  assert.equal(get('fossil').boards[0].slice(0, 5), '11111');
  assert.equal(require('../arcade/packs/spark.js').replay(0, get('spark').records[0]).left, 0);
  const T = require('../arcade/packs/trick.js');
  assert.equal(T.replay(T.contracts[0], get('trick').logs[0]).tricks.length, 2);
  const R = require('../arcade/packs/radio.js');
  assert.equal(R.estimate(get('radio').mixes[11], R.stations[11][3]).index, 4);
  assert.deepEqual(JSON.parse(to.getItem('m190.byte-dunes.v1')), dune);
  assert.deepEqual(JSON.parse(to.getItem(A.key)).installed, pass.installed);
});
test('an arcade backup restores robot cards, an active storm, a reef layout, gate progress and an older radio save', () => {
  const src = storage(),
    dest = storage(),
    pass = A.fresh();
  pass.installed = ['patrol', 'halo', 'reef', 'hundred', 'radio'];
  const saves = Object.fromEntries(pass.installed.map((id) => [id, M.start[id]()]));
  saves.patrol.cards[0] = saves.patrol.best[0] = 'FP';
  saves.halo.runs[0] = '0'.repeat(80) + '2'.repeat(28);
  saves.reef.logs[0] = [146, 83];
  saves.hundred.page = 9;
  saves.hundred.logs[9] = 'RFFFF';
  saves.radio.mixes[0] = [1];
  for (const [id, v] of Object.entries(saves)) {
    A.advance(pass, id, +(id === 'patrol'), 1);
    src.setItem(A.file(id), JSON.stringify(v));
  }
  src.setItem(A.key, JSON.stringify(pass));
  const data = Backups.collect(src);
  Backups.restore(dest, data);
  assert.equal(Backups.collect(dest), data);
  const read = (id) => JSON.parse(dest.getItem(A.file(id)));
  const P = require('../arcade/packs/patrol.js');
  assert.equal(P.run(P.boards[0], read('patrol').best[0]).reason, 'won');
  assert.equal(require('../arcade/packs/halo.js').replay(0, read('halo').runs[0]).points, 23);
  assert.equal(require('../arcade/packs/reef.js').replay(0, 0, read('reef').logs[0]).turn, 2);
  assert.equal(require('../arcade/packs/hundred.js').replay(9, read('hundred').logs[9]).phase, 1);
  assert.equal(read('radio').mixes[0][0], 1);
});
test('Arcade Pass restores traffic control, both word banks, a flight and a local farm alongside the gallery', () => {
  const src = storage(),
    dest = storage(),
    pass = A.fresh();
  pass.installed = ['scope', 'rungs', 'winch', 'fence', 'hundred'];
  const saves = Object.fromEntries(pass.installed.map((id) => [id, M.start[id]()]));
  saves.scope.logs[0] = saves.scope.best[0] = '0030000';
  const R = require('../arcade/packs/rungs.js');
  saves.rungs.page = 2;
  saves.rungs.logs[2] = [R.words.indexOf('CORD'), R.words.length + R.words.indexOf('WARD')];
  saves.winch.logs[0] = Array(23).fill(54000 + 390);
  saves.fence.local = true;
  saves.fence.logs[8] = [0, 1, 2];
  saves.hundred.logs[0] = 'FFF';
  for (const [id, v] of Object.entries(saves)) {
    A.advance(pass, id, +(id === 'scope'), 1);
    src.setItem(A.file(id), JSON.stringify(v));
  }
  src.setItem(A.key, JSON.stringify(pass));
  const data = Backups.collect(src);
  Backups.restore(dest, data);
  assert.equal(Backups.collect(dest), data);
  const read = (id) => JSON.parse(dest.getItem(A.file(id)));
  const T = require('../arcade/packs/scope.js');
  assert.ok(T.complete(T.replay(T.charts[0], read('scope').logs[0]).planes));
  assert.deepEqual(R.bridge(R.chapters[2], read('rungs').logs[2]).endpoints, ['CORD', 'WARD']);
  assert.equal(require('../arcade/packs/winch.js').replay(0, read('winch').logs[0]).time, 138);
  const farm = read('fence');
  assert.equal(require('../arcade/packs/fence.js').match(0, farm.logs[8], farm.local).v.turn, 2);
  assert.equal(require('../arcade/packs/hundred.js').replay(0, read('hundred').logs[0]).mask, 1);
});
test('Arcade Pass restores a balance, a spare, a fragile bridge and stacked frogs alongside Fence Fair', () => {
  const src = storage(),
    dest = storage(),
    pass = A.fresh();
  pass.installed = ['mint', 'bowl', 'pip', 'toads', 'fence'];
  const saves = Object.fromEntries(pass.installed.map((id) => [id, M.start[id]()]));
  saves.mint.logs[0] = ['1200'];
  saves.mint.pans[0] = '0012';
  saves.bowl.logs[0] = [[0, -20, 0, 300]];
  saves.pip.page = 3;
  saves.pip.logs[3] = 'rrr';
  saves.toads.logs[0] = '33';
  saves.fence.logs[0] = [0, 1];
  for (const [id, v] of Object.entries(saves)) {
    A.advance(pass, id, 0, 1);
    src.setItem(A.file(id), JSON.stringify(v));
  }
  src.setItem(A.key, JSON.stringify(pass));
  const data = Backups.collect(src);
  Backups.restore(dest, data);
  assert.equal(Backups.collect(dest), data);
  assert.deepEqual(JSON.parse(dest.getItem(A.key)).installed, pass.installed);
  const read = (id) => JSON.parse(dest.getItem(A.file(id)));
  const m = read('mint');
  assert.equal(require('../arcade/packs/mint.js').solve(0, m.seeds[0], m.logs[0]).a.length, 2);
  assert.equal(m.pans[0], '0012');
  const lane = require('../arcade/packs/bowl.js').match(false, read('bowl').logs[0]);
  assert.deepEqual(lane.cards[0].frames[0], [9]);
  assert.equal(require('../arcade/packs/pip.js').replay(3, read('pip').logs[3]).broken, 4);
  const T = require('../arcade/packs/toads.js');
  assert.equal(T.landing(T.replay(0, read('toads').logs[0]), 1).stack, '02');
  assert.deepEqual(read('fence').logs[0], [0, 1]);
});
test('Arcade Pass restores a fire front, a purchased module, an arrow, a floor shift and a frog race', () => {
  const src = storage(),
    dest = storage(),
    pass = A.fresh();
  pass.installed = ['ember', 'haul', 'archery', 'inn', 'toads'];
  const saves = Object.fromEntries(pass.installed.map((id) => [id, M.start[id]()]));
  saves.ember.page = 1;
  saves.ember.logs[1] = [89];
  saves.haul.logs[0] = [19];
  saves.archery.logs[0] = [[0, 24, 75]];
  saves.inn.logs[0] = '1';
  saves.toads.logs[0] = '33';
  for (const [id, v] of Object.entries(saves)) {
    A.advance(pass, id, 0, 1);
    src.setItem(A.file(id), JSON.stringify(v));
  }
  src.setItem(A.key, JSON.stringify(pass));
  const data = Backups.collect(src);
  Backups.restore(dest, data);
  assert.equal(Backups.collect(dest), data);
  assert.deepEqual(JSON.parse(dest.getItem(A.key)).installed, pass.installed);
  const read = (id) => JSON.parse(dest.getItem(A.file(id)));
  const E = require('../arcade/packs/ember.js');
  assert.equal(E.trees(E.replay(1, read('ember').logs[1])), 43);
  assert.equal(require('../arcade/packs/haul.js').replay(0, read('haul').logs[0]).hand[0], 6);
  assert.equal(require('../arcade/packs/archery.js').total(0, read('archery').logs[0]), 10);
  assert.equal(require('../arcade/packs/inn.js').replay(0, read('inn').logs[0]), '746302815');
  assert.deepEqual(read('toads').logs[0], '33');
});
test('Arcade Pass restores climbing, juggling, spliced film, seeds and an older inn save', () => {
  const src = storage(),
    dest = storage(),
    pass = A.fresh();
  pass.installed = ['crag', 'circus', 'reel', 'sowing', 'inn'];
  const saves = Object.fromEntries(pass.installed.map((id) => [id, M.start[id]()]));
  saves.crag.logs[0] = [22, 88];
  saves.circus.slow = true;
  saves.circus.logs[12] = [350, 350, 0];
  saves.reel.orders[0] = '314';
  saves.sowing.local = true;
  saves.sowing.logs[8] = '5';
  saves.inn.logs[0] = '1';
  for (const [id, v] of Object.entries(saves)) {
    A.advance(pass, id, 0, 1);
    src.setItem(A.file(id), JSON.stringify(v));
  }
  src.setItem(A.key, JSON.stringify(pass));
  const data = Backups.collect(src);
  Backups.restore(dest, data);
  assert.equal(Backups.collect(dest), data);
  assert.deepEqual(JSON.parse(dest.getItem(A.key)).installed, pass.installed);
  const read = (id) => JSON.parse(dest.getItem(A.file(id)));
  assert.equal(require('../arcade/packs/crag.js').replay(0, read('crag').logs[0]).mask, 1);
  assert.equal(require('../arcade/packs/circus.js').replay(0, read('circus').logs[12]).points, 6);
  const R = require('../arcade/packs/reel.js');
  assert.equal(R.cut(0, R.arrange(0, read('reel').orders[0])).state, 4);
  assert.equal(require('../arcade/packs/sowing.js').replay(0, read('sowing').logs[8]).stores[0], 6);
  assert.equal(require('../arcade/packs/inn.js').replay(0, read('inn').logs[0]), '746302815');
});
test('Arcade Pass restores a bridge, dice hand, half-full hourglass, sailplane and seed match', () => {
  const src = storage(),
    dest = storage(),
    pass = A.fresh();
  pass.installed = ['span', 'bluff', 'chime', 'soar', 'sowing'];
  const saves = Object.fromEntries(pass.installed.map((id) => [id, M.start[id]()]));
  saves.span.logs[0] = [2, 7, 12];
  saves.bluff.logs[0] = [3, 5, 0];
  saves.chime.logs[1] = [3];
  saves.soar.logs[0] = '0111';
  saves.soar.records[0] = '0'.repeat(48);
  saves.sowing.logs[0] = '5';
  for (const [id, v] of Object.entries(saves)) {
    A.advance(pass, id, 0, 1);
    src.setItem(A.file(id), JSON.stringify(v));
  }
  src.setItem(A.key, JSON.stringify(pass));
  const data = Backups.collect(src);
  Backups.restore(dest, data);
  assert.equal(Backups.collect(dest), data);
  assert.deepEqual(JSON.parse(dest.getItem(A.key)).installed, pass.installed);
  const read = (id) => JSON.parse(dest.getItem(A.file(id)));
  assert.equal(require('../arcade/packs/span.js').replay(0, read('span').logs[0]).pass, true);
  assert.equal(
    require('../arcade/packs/bluff.js').replay(0, read('bluff').seeds[0], read('bluff').logs[0]).result
      .loser,
    1,
  );
  const G = require('../arcade/packs/chime.js');
  assert.deepEqual(G.replay(G.levels[1], read('chime').logs[1]).upper, [0, 2]);
  assert.equal(require('../arcade/packs/soar.js').replay(0, read('soar').records[0]).status, 'Home');
  assert.equal(require('../arcade/packs/sowing.js').replay(0, read('sowing').logs[0]).stores[0], 6);
});
test('Arcade Pass restores towers, riders, net throws, constellation angles and an older flight', () => {
  const src = storage(),
    dest = storage(),
    pass = A.fresh();
  pass.installed = ['vista', 'velo', 'glade', 'orrery', 'soar'];
  const saves = Object.fromEntries(pass.installed.map((id) => [id, M.start[id]()]));
  saves.vista.logs[0] = [7, 14];
  saves.velo.logs[0] = '20032223';
  saves.glade.logs[0] = [
    [4, 500, 240, 2],
    [20, 140, 130, 1],
  ];
  saves.orrery.angles[0] = [35, 0, 0];
  saves.orrery.fine = true;
  saves.soar.records[0] = '0'.repeat(48);
  for (const [id, v] of Object.entries(saves)) {
    A.advance(pass, id, 0, 1);
    src.setItem(A.file(id), JSON.stringify(v));
  }
  src.setItem(A.key, JSON.stringify(pass));
  const data = Backups.collect(src);
  Backups.restore(dest, data);
  assert.equal(Backups.collect(dest), data);
  assert.deepEqual(JSON.parse(dest.getItem(A.key)).installed, pass.installed);
  const read = (id) => JSON.parse(dest.getItem(A.file(id)));
  const V = require('../arcade/packs/vista.js');
  assert.deepEqual(V.replay(V.levels[0], read('vista').logs[0]).slice(0, 3), [3, 1, 2]);
  assert.equal(require('../arcade/packs/velo.js').replay(0, read('velo').logs[0]).field[0].x, 80);
  assert.equal(require('../arcade/packs/glade.js').replay(0, read('glade').logs[0]).score, 12);
  assert.equal(require('../arcade/packs/orrery.js').view(0, read('orrery').angles[0]).pass, true);
  assert.equal(require('../arcade/packs/soar.js').replay(0, read('soar').records[0]).status, 'Home');
});
test('Arcade Pass restores witness marks, fishing modes, circuits, a local hex duel and an old star map', () => {
  const src = storage(),
    dest = storage(),
    pass = A.fresh();
  pass.installed = ['alibi', 'angler', 'marquee', 'shoves', 'orrery'];
  const saves = Object.fromEntries(pass.installed.map((id) => [id, M.start[id]()]));
  saves.alibi.logs[0] = [0, 6, 10];
  saves.angler.timed = true;
  saves.angler.logs[10] = [7, 7];
  saves.marquee.logs[4] = [65, 24];
  saves.shoves.local = true;
  saves.shoves.logs[8] = [77];
  saves.orrery.angles[0] = [35, 0, 0];
  for (const [id, v] of Object.entries(saves)) {
    A.advance(pass, id, 0, 1);
    src.setItem(A.file(id), JSON.stringify(v));
  }
  src.setItem(A.key, JSON.stringify(pass));
  const data = Backups.collect(src);
  Backups.restore(dest, data);
  assert.equal(Backups.collect(dest), data);
  assert.deepEqual(JSON.parse(dest.getItem(A.key)).installed, pass.installed);
  const read = (id) => JSON.parse(dest.getItem(A.file(id)));
  assert.ok(require('../arcade/packs/alibi.js').replay(0, read('alibi').logs[0]).closed);
  assert.equal(require('../arcade/packs/angler.js').replay(0, read('angler').logs[10]).distance, 6);
  assert.equal(require('../arcade/packs/marquee.js').build(read('marquee').logs[4]).at(-1), 63);
  assert.equal(require('../arcade/packs/shoves.js').replay(0, read('shoves').logs[8]).turn, 2);
  assert.ok(require('../arcade/packs/orrery.js').view(0, read('orrery').angles[0]).pass);
});
test('Arcade Pass restores pinball, light mixes, caravan trades, needlework and a local duel', () => {
  const src = storage(),
    dest = storage(),
    pass = A.fresh();
  pass.installed = ['pinball', 'radiance', 'bazaar', 'stitch', 'shoves'];
  const saves = Object.fromEntries(pass.installed.map((id) => [id, M.start[id]()]));
  saves.pinball.logs[0] = [2];
  saves.pinball.age[0] = 15;
  saves.radiance.logs[0] = [0];
  saves.bazaar.logs[0] = [28, 20, 27, 20];
  saves.stitch.logs[0] = [18, 16];
  saves.shoves.local = true;
  saves.shoves.logs[8] = [77];
  for (const [id, v] of Object.entries(saves)) {
    A.advance(pass, id, 0, 1);
    src.setItem(A.file(id), JSON.stringify(v));
  }
  src.setItem(A.key, JSON.stringify(pass));
  const data = Backups.collect(src);
  Backups.restore(dest, data);
  assert.equal(Backups.collect(dest), data);
  assert.deepEqual(JSON.parse(dest.getItem(A.key)).installed, pass.installed);
  const read = (id) => JSON.parse(dest.getItem(A.file(id)));
  assert.equal(
    require('../arcade/packs/pinball.js').replay(0, read('pinball').logs[0], read('pinball').age[0]).age,
    15,
  );
  assert.equal(require('../arcade/packs/radiance.js').replay(0, read('radiance').logs[0]).won, true);
  assert.equal(require('../arcade/packs/bazaar.js').replay(0, read('bazaar').logs[0]).cash, 47);
  const G = require('../arcade/packs/stitch.js');
  assert.equal(G.replay(G.pattern(0), read('stitch').logs[0]).at, 16);
  assert.equal(require('../arcade/packs/shoves.js').replay(0, read('shoves').logs[8]).turn, 2);
});
test('Arcade Pass restores a lineup, pending flick, dye notes, garden swap and older embroidery', () => {
  const src = storage(),
    dest = storage(),
    pass = A.fresh();
  pass.installed = ['dugout', 'ripple', 'pigments', 'balcony', 'stitch'];
  const saves = Object.fromEntries(pass.installed.map((id) => [id, M.start[id]()]));
  saves.dugout.logs[0] = [0, 0, 0];
  saves.ripple.logs[0] = [0, 113];
  saves.ripple.age[0] = 37;
  saves.pigments.tiles[0][0] = 40;
  saves.pigments.history[0] = [0, 8];
  saves.pigments.pencil = true;
  saves.balcony.logs[0] = [3];
  saves.stitch.logs[0] = [18, 16];
  for (const [id, v] of Object.entries(saves)) {
    A.advance(pass, id, 0, 1);
    src.setItem(A.file(id), JSON.stringify(v));
  }
  src.setItem(A.key, JSON.stringify(pass));
  const data = Backups.collect(src);
  Backups.restore(dest, data);
  assert.equal(Backups.collect(dest), data);
  assert.deepEqual(JSON.parse(dest.getItem(A.key)).installed, pass.installed);
  const read = (id) => JSON.parse(dest.getItem(A.file(id)));
  const D = require('../arcade/packs/dugout.js');
  assert.equal(D.replay(D.deck(0), read('dugout').logs[0]).bases, 1);
  assert.equal(
    require('../arcade/packs/ripple.js').replay(0, read('ripple').logs[0], read('ripple').age[0]).armed,
    2,
  );
  const P = require('../arcade/packs/pigments.js');
  assert.equal(P.restore(P.atlas(0), read('pigments').tiles[0]).notes[0], 5);
  assert.equal(require('../arcade/packs/balcony.js').replay(0, read('balcony').logs[0]).types, 'LBF');
  const G = require('../arcade/packs/stitch.js');
  assert.equal(G.replay(G.pattern(0), read('stitch').logs[0]).at, 16);
});
test('Arcade Pass restores solitaire, a clock, a local swarm turn, mid-spin and an older garden', () => {
  const src = storage(),
    dest = storage(),
    pass = A.fresh();
  pass.installed = ['quay', 'escapement', 'firewind', 'halfpipe', 'balcony'];
  const saves = Object.fromEntries(pass.installed.map((id) => [id, M.start[id]()]));
  saves.quay.logs[0] = [5, 5, 6];
  saves.escapement.logs[0] = [2];
  saves.firewind.local = true;
  saves.firewind.logs[8] = [26];
  saves.halfpipe.age[0] = 110;
  saves.halfpipe.logs[0] = [150, 301];
  saves.balcony.logs[0] = [3];
  for (const [id, v] of Object.entries(saves)) {
    A.advance(pass, id, 0, 1);
    src.setItem(A.file(id), JSON.stringify(v));
  }
  src.setItem(A.key, JSON.stringify(pass));
  const data = Backups.collect(src);
  Backups.restore(dest, data);
  assert.equal(Backups.collect(dest), data);
  assert.deepEqual(JSON.parse(dest.getItem(A.key)).installed, pass.installed);
  const read = (id) => JSON.parse(dest.getItem(A.file(id)));
  const Q = require('../arcade/packs/quay.js');
  assert.equal(Q.replay(Q.deal(0), read('quay').logs[0]).points, 4);
  const E = require('../arcade/packs/escapement.js');
  assert.ok(E.calc(E.levels[0], E.replay(E.levels[0], read('escapement').logs[0])).won);
  assert.equal(require('../arcade/packs/firewind.js').replay(0, read('firewind').logs[8]).turn, 1);
  assert.equal(
    require('../arcade/packs/halfpipe.js').replay(0, read('halfpipe').logs[0], read('halfpipe').age[0])
      .angle,
    100,
  );
  assert.equal(require('../arcade/packs/balcony.js').replay(0, read('balcony').logs[0]).types, 'LBF');
});
test('Arcade Pass restores word clues, a checkout, a domino tray, a sushi order and an older halfpipe run', () => {
  const src = storage(),
    dest = storage(),
    pass = A.fresh();
  pass.installed = ['hinges', 'bullseye', 'dominoes', 'kaiten', 'halfpipe'];
  const saves = Object.fromEntries(pass.installed.map((id) => [id, M.start[id]()]));
  saves.hinges.words[0][0] = 'BAG';
  saves.bullseye.logs[0] = [250];
  saves.dominoes.moves[0] = [2, 1];
  saves.kaiten.logs[0] = [0, 0, 1];
  saves.halfpipe.age[0] = 110;
  saves.halfpipe.logs[0] = [150, 301];
  for (const [id, v] of Object.entries(saves)) {
    A.advance(pass, id, 0, 1);
    src.setItem(A.file(id), JSON.stringify(v));
  }
  src.setItem(A.key, JSON.stringify(pass));
  const data = Backups.collect(src);
  Backups.restore(dest, data);
  assert.equal(Backups.collect(dest), data);
  assert.deepEqual(JSON.parse(dest.getItem(A.key)).installed, pass.installed);
  const read = (id) => JSON.parse(dest.getItem(A.file(id)));
  const H = require('../arcade/packs/hinges.js');
  assert.equal(H.count(H.issue(0), read('hinges').words[0]), 1);
  assert.equal(require('../arcade/packs/bullseye.js').replay(0, read('bullseye').logs[0]).win, true);
  const D = require('../arcade/packs/dominoes.js');
  assert.equal(D.used(D.board(D.layouts[0]), read('dominoes').moves[0]).busy.size, 4);
  const G = require('../arcade/packs/kaiten.js');
  assert.equal(G.replay(G.service(0), read('kaiten').logs[0]).score, 10);
  assert.equal(
    require('../arcade/packs/halfpipe.js').replay(0, read('halfpipe').logs[0], read('halfpipe').age[0])
      .angle,
    100,
  );
});
test('Arcade Pass restores hockey in motion, island marks, cited sources, a marble on the rail and a sushi order', () => {
  const src = storage(),
    dest = storage(),
    pass = A.fresh();
  pass.installed = ['portals', 'shoals', 'pressroom', 'marbles', 'kaiten'];
  const saves = Object.fromEntries(pass.installed.map((id) => [id, M.start[id]()]));
  const P = require('../arcade/packs/portals.js');
  P.launch(0, saves.portals.matches[0]);
  P.update(0, saves.portals.matches[0], [140, 220]);
  saves.shoals.logs[0] = [2, 5];
  Object.assign(saves.pressroom.files[0], { notes: [1, 5], pair: [1, 5], head: 2 });
  saves.marbles.track[0] = [3, 4, 4, 5];
  saves.marbles.age[0] = 60;
  saves.kaiten.logs[0] = [0, 0, 1];
  for (const [id, v] of Object.entries(saves)) {
    A.advance(pass, id, 0, 1);
    src.setItem(A.file(id), JSON.stringify(v));
  }
  src.setItem(A.key, JSON.stringify(pass));
  const data = Backups.collect(src);
  Backups.restore(dest, data);
  assert.equal(Backups.collect(dest), data);
  assert.deepEqual(JSON.parse(dest.getItem(A.key)).installed, pass.installed);
  const read = (id) => JSON.parse(dest.getItem(A.file(id)));
  const puck = read('portals').matches[0];
  P.update(0, puck, [140, 220]);
  assert.ok(puck.x > saves.portals.matches[0].x);
  const H = require('../arcade/packs/shoals.js');
  assert.deepEqual(H.replay(H.charts[0], read('shoals').logs[0]).slice(0, 2), [2, 2]);
  const E = require('../arcade/packs/pressroom.js'),
    file = read('pressroom').files[0];
  assert.equal(E.review(E.lead(0), file.notes, file.pair, file.head), '');
  const D = require('../arcade/packs/marbles.js'),
    s = read('marbles'),
    v = D.run(D.courses[0], s.track[0]);
  assert.equal(v.score, 4);
  assert.ok(v.path[s.age[0]][0] > 40);
  const G = require('../arcade/packs/kaiten.js');
  assert.equal(G.replay(G.service(0), read('kaiten').logs[0]).score, 10);
});
test('Arcade Pass restores a flock, arcade repairs, moving balls, a custom music roll and old rails', () => {
  const src = storage(),
    dest = storage(),
    pass = A.fresh();
  pass.installed = ['sheepdog', 'midnight', 'carom', 'cylinder', 'marbles'];
  const saves = Object.fromEntries(pass.installed.map((id) => [id, M.start[id]()]));
  saves.sheepdog.logs[0] = [4, 1, 2];
  saves.midnight.logs[0] = [5, 3];
  saves.carom.cues[0] = [317, 4, 1];
  saves.carom.ages[0] = 70;
  saves.cylinder.page = 12;
  saves.cylinder.rolls[12][5] = 4;
  saves.cylinder.rolls[0] = [1, 3, 5, 3, 2, 0];
  saves.marbles.track[0] = [3, 4, 4, 5];
  saves.marbles.age[0] = 60;
  for (const [id, v] of Object.entries(saves)) {
    A.advance(pass, id, 0, 1);
    src.setItem(A.file(id), JSON.stringify(v));
  }
  src.setItem(A.key, JSON.stringify(pass));
  const data = Backups.collect(src);
  Backups.restore(dest, data);
  assert.equal(Backups.collect(dest), data);
  assert.deepEqual(JSON.parse(dest.getItem(A.key)).installed, pass.installed);
  const read = (id) => JSON.parse(dest.getItem(A.file(id)));
  const D = require('../arcade/packs/sheepdog.js'),
    b = D.boards[0];
  assert.ok(D.won(b, D.move(b, D.replay(b, read('sheepdog').logs[0]), 5)));
  const Mnt = require('../arcade/packs/midnight.js');
  assert.equal(Mnt.count(Mnt.replay(Mnt.deal(31), read('midnight').logs[0])), 4);
  const C = require('../arcade/packs/carom.js'),
    v = read('carom');
  assert.equal(C.shot(0, ...v.cues[0]).frames[v.ages[0]].hits, 3);
  const E = require('../arcade/packs/cylinder.js'),
    r = read('cylinder');
  assert.equal(E.play(E.chart(r.page), r.rolls[12])[5], 8);
  assert.ok(E.diff(E.chart(0), r.rolls[0]).won);
  const G = require('../arcade/packs/marbles.js');
  assert.equal(G.run(G.courses[0], read('marbles').track[0]).score, 4);
});
test('Arcade Pass restores a wildlife season, local draft, gravity clear, postcard and a studio tune', () => {
  const src = storage(),
    dest = storage(),
    pass = A.fresh();
  pass.installed = ['meadow', 'inlay', 'geodes', 'vowels', 'cylinder'];
  const saves = Object.fromEntries(pass.installed.map((id) => [id, M.start[id]()]));
  saves.meadow.logs[0] = [4, 2];
  saves.inlay.level = 3;
  saves.inlay.logs[24] = [0];
  saves.geodes.steps[0] = [0, 6];
  saves.geodes.records[0] = [0, 6, 4];
  saves.geodes.best[0] = 62;
  saves.vowels.drafts[0] = 'AAE---';
  saves.vowels.history[0] = ['AA----'];
  saves.cylinder.page = 12;
  saves.cylinder.rolls[12][5] = 4;
  for (const [id, v] of Object.entries(saves)) {
    A.advance(pass, id, 0, 1);
    src.setItem(A.file(id), JSON.stringify(v));
  }
  src.setItem(A.key, JSON.stringify(pass));
  const data = Backups.collect(src);
  Backups.restore(dest, data);
  assert.equal(Backups.collect(dest), data);
  assert.deepEqual(JSON.parse(dest.getItem(A.key)).installed, pass.installed);
  const read = (id) => JSON.parse(dest.getItem(A.file(id)));
  const W = require('../arcade/packs/meadow.js');
  assert.deepEqual(W.replay(W.season(0), read('meadow').logs[0]).pop, [11, 7, 2]);
  const I = require('../arcade/packs/inlay.js');
  assert.equal(I.replay(I.fair(0), read('inlay').logs[24]).turn, 1);
  const G = require('../arcade/packs/geodes.js');
  assert.equal(G.replay(G.caves[0], read('geodes').records[0]).score, 62);
  assert.equal(G.replay(G.caves[0], read('geodes').steps[0]).turn, 2);
  const V = require('../arcade/packs/vowels.js');
  assert.deepEqual(V.tray(V.letter(0), read('vowels').drafts[0]), [1, 1, 0, 1, 0]);
  const C = require('../arcade/packs/cylinder.js'),
    r = read('cylinder');
  assert.equal(C.play(C.chart(r.page), r.rolls[12])[5], 8);
});
test('Arcade Pass restores a crane grab, tunnel exit, knife, fox search and older postcard', () => {
  const src = storage(),
    dest = storage(),
    pass = A.fresh();
  pass.installed = ['claw', 'pollen', 'icing', 'fox', 'vowels'];
  const saves = Object.fromEntries(pass.installed.map((id) => [id, M.start[id]()]));
  saves.claw.logs[0] = [36];
  saves.claw.spot = true;
  saves.pollen.page = 17;
  saves.pollen.logs[17] = [39, 40, 34, 26, 19, 12, 11, 18];
  saves.icing.knives[0] = [0, 73];
  saves.icing.best[0] = [0, 73];
  saves.icing.tries[0] = 1;
  saves.fox.logs[0] = [2, 4];
  saves.vowels.drafts[0] = 'AAE---';
  saves.vowels.history[0] = ['AA----'];
  for (const [id, v] of Object.entries(saves)) {
    A.advance(pass, id, 0, 1);
    src.setItem(A.file(id), JSON.stringify(v));
  }
  src.setItem(A.key, JSON.stringify(pass));
  const data = Backups.collect(src);
  Backups.restore(dest, data);
  assert.equal(Backups.collect(dest), data);
  assert.deepEqual(JSON.parse(dest.getItem(A.key)).installed, pass.installed);
  const read = (id) => JSON.parse(dest.getItem(A.file(id)));
  const C = require('../arcade/packs/claw.js');
  assert.equal(C.read(0, read('claw').logs[0]).stars, 1);
  assert.ok(read('claw').spot);
  const P = require('../arcade/packs/pollen.js');
  assert.equal(P.restore(P.fields[17], read('pollen').logs[17]).at(-1), 30);
  const I = require('../arcade/packs/icing.js');
  assert.equal(I.cut(I.recipes[0], ...read('icing').best[0]).stars, 3);
  const F = require('../arcade/packs/fox.js'),
    f = F.maps[0];
  assert.equal(F.history(f, read('fox').logs[0], F.planner(f)).at(-1).pos, 5);
  const V = require('../arcade/packs/vowels.js');
  assert.deepEqual(V.tray(V.letter(0), read('vowels').drafts[0]), [1, 1, 0, 1, 0]);
});
test('Arcade Pass restores a pearl harvest, live word, rotating rings, sonar run and older fox search', () => {
  const src = storage(),
    dest = storage(),
    pass = A.fresh();
  pass.installed = ['nacre', 'squall', 'orbits', 'batlight', 'fox'];
  const saves = Object.fromEntries(pass.installed.map((id) => [id, M.start[id]()]));
  const N = require('../arcade/packs/nacre.js');
  N.settle(saves.nacre, saves.nacre.last + 8000);
  N.deliver(saves.nacre);
  saves.squall.rounds[0].typed = 'ba';
  saves.squall.rounds[0].clock = 50;
  saves.orbits.logs[0] = [14, 14, 20, 25, 51, 52];
  saves.batlight.logs[0] = [5, 2, 2];
  saves.batlight.records[10] = [1, 2, 2, 1, 0, 1, 2, 3, 2, 1, 0, 1];
  saves.fox.logs[0] = [2, 4];
  for (const [id, v] of Object.entries(saves)) {
    A.advance(pass, id, 0, 1);
    src.setItem(A.file(id), JSON.stringify(v));
  }
  src.setItem(A.key, JSON.stringify(pass));
  const data = Backups.collect(src);
  Backups.restore(dest, data);
  assert.equal(Backups.collect(dest), data);
  assert.deepEqual(JSON.parse(dest.getItem(A.key)).installed, pass.installed);
  const read = (id) => JSON.parse(dest.getItem(A.file(id)));
  const n = read('nacre');
  assert.equal(N.ready(n), 1);
  assert.equal(n.cash, 2);
  assert.equal(N.settle(n, n.last), 0);
  const S = require('../arcade/packs/squall.js'),
    r = read('squall').rounds[0];
  S.type(S.front(0, 0), r, 'y');
  assert.equal(r.points, 35);
  const O = require('../arcade/packs/orbits.js');
  assert.equal(O.replay(O.boards[0], read('orbits').logs[0]).brakes, 0);
  const B = require('../arcade/packs/batlight.js');
  assert.equal(B.replay(B.caverns[0], read('batlight').logs[0]).echoes, 2);
  assert.equal(B.replay(B.caverns[0], read('batlight').records[10]).points, 245);
  const F = require('../arcade/packs/fox.js'),
    f = F.maps[0];
  assert.equal(F.history(f, read('fox').logs[0], F.planner(f)).at(-1).pos, 5);
});
test('Arcade Pass restores a convoy, the night market, fireworks, rain and a sonar flight', () => {
  const src = storage(),
    dest = storage(),
    pass = A.fresh();
  pass.installed = ['sluice', 'nightfair', 'wick', 'dew', 'batlight'];
  const saves = Object.fromEntries(pass.installed.map((id) => [id, M.start[id]()]));
  saves.sluice.records[0] = [8, 10, 3, 11, 5, 12];
  saves.nightfair.log = [4, 7, 21];
  saves.nightfair.seen = 8;
  saves.nightfair.paths[3] = [4, 7, 21];
  saves.wick.pins[11] = [9, 3, 2, 7];
  saves.wick.cleared = 2048;
  saves.dew.logs[0] = [30, 30, 30, 91, 30];
  saves.dew.best[10] = [30, 23, 18, 23, 34, 42, 37, 30].flatMap((v) => Array(36).fill(v));
  saves.batlight.logs[0] = [5, 2, 2];
  for (const [id, v] of Object.entries(saves)) {
    A.advance(pass, id, 0, 1);
    src.setItem(A.file(id), JSON.stringify(v));
  }
  src.setItem(A.key, JSON.stringify(pass));
  const data = Backups.collect(src);
  Backups.restore(dest, data);
  assert.equal(Backups.collect(dest), data);
  assert.deepEqual(JSON.parse(dest.getItem(A.key)).installed, pass.installed);
  const read = (id) => JSON.parse(dest.getItem(A.file(id)));
  const S = require('../arcade/packs/sluice.js');
  assert.equal(S.replay(S.contracts[0], read('sluice').records[0]).cost, 8);
  const N = require('../arcade/packs/nightfair.js');
  assert.equal(N.walk(read('nightfair').paths[3], 8).end, 3);
  const W = require('../arcade/packs/wick.js');
  assert.ok(W.won(W.shows[11], read('wick').pins[11]));
  const D = require('../arcade/packs/dew.js');
  assert.equal(D.replay(D.gardens[0], read('dew').logs[0]).mass, 2);
  assert.equal(D.scoreRun(D.replay(D.gardens[0], read('dew').best[10])), 130);
  const B = require('../arcade/packs/batlight.js');
  assert.equal(B.replay(B.caverns[0], read('batlight').logs[0]).echoes, 2);
});
test('Arcade Pass restores bundles, marked changes, badminton, puppet records and a greenhouse run', () => {
  const src = storage(),
    dest = storage(),
    pass = A.fresh();
  pass.installed = ['parcel', 'twins', 'shuttle', 'puppet', 'dew'];
  const saves = Object.fromEntries(pass.installed.map((id) => [id, M.start[id]()]));
  saves.parcel.logs[0] = [3, 3, 7, 11, 11, 12];
  saves.parcel.wins = 1;
  saves.parcel.drafts[24] = 27;
  saves.twins.rounds[0].found = 35074;
  saves.twins.best[0] = 3;
  saves.shuttle.logs[0] = [6, 8, 8, 6, 27, 8];
  saves.shuttle.logs[8] = [9];
  saves.puppet.records[0] = [0, 1, 2];
  saves.puppet.logs[6] = [4];
  saves.dew.logs[0] = [30, 30, 30, 91, 30];
  for (const [id, v] of Object.entries(saves)) {
    A.advance(pass, id, 0, 1);
    src.setItem(A.file(id), JSON.stringify(v));
  }
  src.setItem(A.key, JSON.stringify(pass));
  const data = Backups.collect(src);
  Backups.restore(dest, data);
  assert.equal(Backups.collect(dest), data);
  assert.deepEqual(JSON.parse(dest.getItem(A.key)).installed, pass.installed);
  const read = (id) => JSON.parse(dest.getItem(A.file(id)));
  const P = require('../arcade/packs/parcel.js'),
    port = P.routes[0];
  assert.equal(P.gap(port, P.replay(P.manifest(port, 0), read('parcel').logs[0])), 15);
  assert.equal(read('parcel').drafts[24], 27);
  const T = require('../arcade/packs/twins.js');
  assert.equal(T.grade(T.scenes[0], read('twins').rounds[0]), 3);
  const B = require('../arcade/packs/shuttle.js');
  assert.deepEqual(B.replay(read('shuttle').logs[0]).r.points, [1, 0]);
  assert.equal(B.replay(read('shuttle').logs[8]).r.turn, 1);
  const Mnt = require('../arcade/packs/puppet.js');
  assert.equal(Mnt.stars(Mnt.acts[0], read('puppet').records[0]), 3);
  assert.ok(Mnt.replay(Mnt.acts[6], read('puppet').logs[6]).flipped);
  const D = require('../arcade/packs/dew.js');
  assert.equal(D.replay(D.gardens[0], read('dew').logs[0]).mass, 2);
});
test('Arcade Pass restores a weather project, tram track, sugar replay, ore and puppet records', () => {
  const src = storage(),
    dest = storage(),
    pass = A.fresh();
  pass.installed = ['cloudbank', 'loopline', 'sugar', 'seam', 'puppet'];
  const saves = Object.fromEntries(pass.installed.map((id) => [id, M.start[id]()]));
  const C = require('../arcade/packs/cloudbank.js');
  C.pulse(saves.cloudbank, 1);
  assert.ok(C.deliver(saves.cloudbank));
  saves.loopline.logs[0] = [1, 7, 13, 20];
  saves.loopline.hints[0] = 1;
  saves.sugar.best[0] = [72];
  saves.sugar.logs[1] = [184];
  saves.sugar.page = 1;
  saves.seam.logs[0] = [1, 1, 2, 1];
  saves.seam.logs[12] = [1];
  saves.seam.best[0] = [1, 1, 2, 1, 0, 1, 1];
  saves.puppet.records[0] = [0, 1, 2];
  saves.puppet.logs[6] = [4];
  for (const [id, v] of Object.entries(saves)) {
    A.advance(pass, id, 0, 1);
    src.setItem(A.file(id), JSON.stringify(v));
  }
  src.setItem(A.key, JSON.stringify(pass));
  const data = Backups.collect(src);
  Backups.restore(dest, data);
  assert.equal(Backups.collect(dest), data);
  assert.deepEqual(JSON.parse(dest.getItem(A.key)).installed, pass.installed);
  const read = (id) => JSON.parse(dest.getItem(A.file(id)));
  const cloud = read('cloudbank');
  assert.equal(C.count(cloud), 1);
  assert.equal(C.deliver(cloud), false);
  assert.equal(C.settle(cloud, cloud.last + 5000), 1);
  const L = require('../arcade/packs/loopline.js'),
    map = L.maps[0],
    marks = map.edges.map(() => 0);
  for (const code of read('loopline').logs[0]) marks[Math.floor(code / 3)] = code % 3;
  assert.equal(L.inspect(map, marks).served, 1);
  const S = require('../arcade/packs/sugar.js');
  assert.equal(S.replay(S.trays[0], read('sugar').best[0]).status, 'Clear');
  assert.equal(S.replay(S.trays[1], read('sugar').logs[1]).fallen, 4);
  const D = require('../arcade/packs/seam.js');
  assert.deepEqual(D.replay(D.mines[0], read('seam').logs[0]).hold, [1, 1, 1]);
  assert.equal(D.take(D.replay(D.mines[0], read('seam').best[0])), 52);
  assert.equal(D.replay(D.wild(1), read('seam').logs[12]).steps, 1);
  const Mnt = require('../arcade/packs/puppet.js');
  assert.equal(Mnt.stars(Mnt.acts[0], read('puppet').records[0]), 3);
  assert.ok(Mnt.replay(Mnt.acts[6], read('puppet').logs[6]).flipped);
});
test('Arcade Pass restores a shifted mask, a tuned car, a packed tray, suspended rail brakes and a mining run', () => {
  const src = storage(),
    dest = storage(),
    pass = A.fresh();
  pass.installed = ['parade', 'derby', 'bento', 'railflip', 'seam'];
  const saves = Object.fromEntries(pass.installed.map((id) => [id, M.start[id]()]));
  saves.parade.page = 11;
  saves.parade.logs[11] = [0, 1, 24, 2];
  saves.parade.seen[5] = 1;
  saves.derby.parts[11] = 541;
  saves.derby.best[0] = 16;
  saves.bento.logs[0] = [2, 265, 544, 804];
  saves.bento.best[0] = 3;
  saves.bento.logs[11] = [96, 466];
  saves.railflip.practice = true;
  saves.railflip.logs[12] = Array(25).fill(0).concat(1, 0, 0, 0, 2);
  saves.railflip.best[0] = Array.from({ length: 306 }, (_, i) =>
    [81, 129, 177, 273].includes(i + 1) ? 1 : 0,
  );
  saves.seam.logs[0] = [1, 1, 2, 1];
  saves.seam.best[0] = [1, 1, 2, 1, 0, 1, 1];
  for (const [id, v] of Object.entries(saves)) {
    A.advance(pass, id, 0, 1);
    src.setItem(A.file(id), JSON.stringify(v));
  }
  src.setItem(A.key, JSON.stringify(pass));
  const data = Backups.collect(src);
  Backups.restore(dest, data);
  assert.equal(Backups.collect(dest), data);
  assert.deepEqual(JSON.parse(dest.getItem(A.key)).installed, pass.installed);
  const read = (id) => JSON.parse(dest.getItem(A.file(id)));
  const P = require('../arcade/packs/parade.js'),
    r = P.replay(P.stages[11], read('parade').seeds[11], read('parade').logs[11]);
  assert.equal(r.miss, 1);
  assert.equal(P.cast[r.board[r.held[0]]][0], 'Toad');
  const D = require('../arcade/packs/derby.js');
  assert.equal(D.race(D.races[0], read('derby').best[0]).time, 741);
  assert.equal(D.race(D.races[11], read('derby').parts[11]).time, 1605);
  const B = require('../arcade/packs/bento.js');
  assert.ok(B.replay(B.boxes[0], read('bento').logs[0]).board.every(Boolean));
  assert.equal(B.replay(B.boxes[11], read('bento').logs[11]).board.filter(Boolean).length, 2);
  const F = require('../arcade/packs/railflip.js');
  assert.equal(F.replay(F.strips[0], read('railflip').logs[12]).brake, 7);
  assert.equal(F.stars(F.strips[0], F.replay(F.strips[0], read('railflip').best[0])), 3);
  const G = require('../arcade/packs/seam.js');
  assert.deepEqual(G.replay(G.mines[0], read('seam').logs[0]).hold, [1, 1, 1]);
  assert.equal(G.take(G.replay(G.mines[0], read('seam').best[0])), 52);
});
test('Arcade Pass restores a local ferry game, two stories, a free kick, twin loops and a rail run', () => {
  const src = storage(),
    dest = storage(),
    pass = A.fresh();
  pass.installed = ['ferries', 'operator', 'freekick', 'tethers', 'railflip'];
  const saves = Object.fromEntries(pass.installed.map((id) => [id, M.start[id]()]));
  saves.ferries.page = 9;
  saves.ferries.local = true;
  saves.ferries.logs[19] = [1, 2, 26];
  saves.operator.goal = 9;
  saves.operator.records[2] = [0, 1, 4, 5, 6, 7, 22];
  saves.operator.records[9] = [3, 14, 11, 12, 15, 13, 16];
  saves.operator.log = [2, 8, 9];
  saves.freekick.page = 5;
  saves.freekick.shots[5] = 23778;
  saves.freekick.best[5] = 23778;
  saves.freekick.best[0] = 17225;
  saves.tethers.page = 5;
  saves.tethers.active[5] = 1;
  saves.tethers.drafts[5] = [4, 5, 69, 2097221];
  saves.tethers.best[13] = 71827611;
  saves.railflip.practice = true;
  saves.railflip.logs[12] = Array(25).fill(0).concat(1, 0, 0, 0, 2);
  for (const [id, v] of Object.entries(saves)) {
    A.advance(pass, id, 0, 1);
    src.setItem(A.file(id), JSON.stringify(v));
  }
  src.setItem(A.key, JSON.stringify(pass));
  const data = Backups.collect(src);
  Backups.restore(dest, data);
  assert.equal(Backups.collect(dest), data);
  assert.deepEqual(JSON.parse(dest.getItem(A.key)).installed, pass.installed);
  const read = (id) => JSON.parse(dest.getItem(A.file(id)));
  const F = require('../arcade/packs/ferries.js');
  assert.equal(F.replay(F.charts[9], read('ferries').logs[19]).turn, 2);
  const O = require('../arcade/packs/operator.js');
  for (const i of [2, 9]) assert.equal(O.read(read('operator').records[i]).end, i);
  assert.equal(O.read(read('operator').log).t, 3);
  const K = require('../arcade/packs/freekick.js');
  assert.ok(K.kick(K.pitches[5], read('freekick').shots[5]).under);
  assert.equal(K.kick(K.pitches[0], read('freekick').best[0]).stars, 3);
  const T = require('../arcade/packs/tethers.js');
  assert.deepEqual(T.unpack(T.sheets[5], read('tethers').drafts[5].at(-1)), [[5, 14, 29], [31]]);
  assert.equal(T.judge(T.sheets[13], T.unpack(T.sheets[13], read('tethers').best[13])).stars, 3);
  const R = require('../arcade/packs/railflip.js');
  assert.equal(R.replay(R.strips[0], read('railflip').logs[12]).brake, 7);
});
test('Arcade Pass restores a drilling roll, a whale route, separate ink strokes, a mobile and a pegboard', () => {
  const src = storage(),
    dest = storage(),
    pass = A.fresh();
  pass.installed = ['burrow', 'whaleway', 'afterglow', 'poise', 'tethers'];
  const saves = Object.fromEntries(pass.installed.map((id) => [id, M.start[id]()]));
  saves.burrow.page = 1;
  saves.burrow.rows[1] = [7, 0, 7, 2, 7];
  saves.burrow.rows[0] = [7, 0, 7, 0, 7, 1, 7, 2, 7, 0, 7, 4, 7, 0, 6];
  saves.whaleway.page = 11;
  saves.whaleway.logs[11] = [1, 16, 116, 366];
  saves.whaleway.best[0] = 127;
  saves.afterglow.page = 1;
  saves.afterglow.practice = true;
  saves.afterglow.best[0] = [180072, 55584, 138768, 83472, 180552];
  saves.afterglow.pages[17] = [124680, 83080, 83214];
  saves.poise.page = 13;
  saves.poise.logs[13] = [14, 23, 29];
  saves.poise.records[0] = [19];
  saves.poise.best[0] = 1;
  saves.tethers.best[13] = 71827611;
  for (const [id, v] of Object.entries(saves)) {
    A.advance(pass, id, 0, 1);
    src.setItem(A.file(id), JSON.stringify(v));
  }
  src.setItem(A.key, JSON.stringify(pass));
  const data = Backups.collect(src);
  Backups.restore(dest, data);
  assert.equal(Backups.collect(dest), data);
  assert.deepEqual(JSON.parse(dest.getItem(A.key)).installed, pass.installed);
  const read = (id) => JSON.parse(dest.getItem(A.file(id)));
  const B = require('../arcade/packs/burrow.js'),
    cart = B.replay(B.fields[1], B.seeds[1], read('burrow').rows[1]).state;
  assert.equal(cart.haul, 8);
  assert.equal(B.moves(B.fields[1], cart, cart.pending)[0].j, 2);
  assert.equal(B.replay(B.fields[0], B.seeds[0], read('burrow').rows[0]).state.total, 30);
  const W = require('../arcade/packs/whaleway.js');
  assert.equal(W.sail(W.bays[0], W.unpack(W.bays[0], read('whaleway').best[0])).food, 3);
  assert.deepEqual(W.guideTo(W.bays[11], W.unpack(W.bays[11], read('whaleway').logs[11].at(-1))), {
    i: 5,
    d: 3,
  });
  const I = require('../arcade/packs/afterglow.js');
  assert.equal(I.grade(I.cards[0], read('afterglow').best[0].map(I.decode)).value, 100);
  assert.deepEqual(I.decode(read('afterglow').pages[17][0]), I.cards[1].points[0]);
  const P = require('../arcade/packs/poise.js');
  assert.ok(P.level(P.rigs[0], P.replay(P.rigs[0], read('poise').records[0]).row));
  assert.equal(P.replay(P.rigs[13], read('poise').logs[13]).used, 3);
  const T = require('../arcade/packs/tethers.js');
  assert.equal(T.judge(T.sheets[13], T.unpack(T.sheets[13], read('tethers').best[13])).stars, 3);
});
test('Arcade Pass restores a garden, skating replay, cliff history, boomerang throw and mobile', () => {
  const src = storage(),
    dest = storage(),
    pass = A.fresh();
  pass.installed = ['roots', 'skates', 'poise', 'boomerang', 'strata'];
  const saves = Object.fromEntries(pass.installed.map((id) => [id, M.start[id]()]));
  saves.roots.page = 3;
  saves.roots.logs[3] = [2];
  saves.roots.logs[13] = [0, 6];
  saves.roots.local = true;
  saves.skates.speed = 0;
  saves.skates.page = 2;
  saves.skates.logs[2] = [0, 0, 0, 2, 6];
  saves.skates.best[0] = Array.from('00000000111122222222', Number);
  saves.boomerang.page = 11;
  saves.boomerang.plans[11] = [5, 8, 0, 8, 5];
  saves.boomerang.best[11] = [5, 8, 0, 8, 4];
  saves.boomerang.points[11] = 93;
  saves.strata.page = 13;
  saves.strata.paths[13] = [4, 1, 0, 3];
  saves.strata.paths[0] = [2, 1, 0];
  saves.strata.medals[0] = 2;
  saves.poise.page = 13;
  saves.poise.logs[13] = [14, 23, 29];
  saves.poise.records[0] = [19];
  saves.poise.best[0] = 1;
  for (const [id, v] of Object.entries(saves)) {
    A.advance(pass, id, 0, 1);
    src.setItem(A.file(id), JSON.stringify(v));
  }
  src.setItem(A.key, JSON.stringify(pass));
  const data = Backups.collect(src);
  Backups.restore(dest, data);
  assert.equal(Backups.collect(dest), data);
  assert.deepEqual(JSON.parse(dest.getItem(A.key)).installed, pass.installed);
  const read = (id) => JSON.parse(dest.getItem(A.file(id)));
  const R = require('../arcade/packs/roots.js'),
    S = require('../arcade/packs/skates.js');
  assert.ok(R.replay(R.boards[3], read('roots').logs[3]).r.bonus);
  assert.equal(R.replay(R.boards[3], read('roots').logs[13]).history.length, 2);
  assert.equal(S.replay(S.fields[0], read('skates').best[0]).end, 'win');
  assert.equal(S.replay(S.fields[2], read('skates').logs[2]).spent, 1);
  const B = require('../arcade/packs/boomerang.js'),
    C = require('../arcade/packs/strata.js');
  assert.equal(B.judge(B.bays[11], read('boomerang').best[11]).points, 93);
  assert.equal(C.advice(C.cliffs[13], read('strata').paths[13]).pick, 6);
  assert.deepEqual(C.rewind(C.cliffs[0], read('strata').paths[0]).row, C.cliffs[0].goal);
  const P = require('../arcade/packs/poise.js');
  assert.ok(P.level(P.rigs[0], P.replay(P.rigs[0], read('poise').records[0]).row));
  assert.equal(P.replay(P.rigs[13], read('poise').logs[13]).used, 3);
});
test('Arcade Pass restores an alien order, harp, balloon route, vault and windy bay across saves', () => {
  const src = storage(),
    dest = storage(),
    pass = A.fresh();
  pass.installed = ['boomerang', 'saucer', 'harp', 'atlasair', 'vaulting'];
  const saves = Object.fromEntries(pass.installed.map((id) => [id, M.start[id]()]));
  saves.saucer.tests[0] = [4, 9];
  saves.saucer.trays[0] = 16;
  saves.harp.ear = true;
  saves.harp.logs[12] = [1, 1, 2];
  saves.harp.best[0] = [1, 1, 2, 4];
  saves.harp.medals[0] = 3;
  saves.atlasair.page = 11;
  saves.atlasair.logs[11] = [0, 1, 1, 3, 2, 2, 3, 2];
  saves.vaulting.page = 9;
  saves.vaulting.logs[9] = [44, 23];
  saves.vaulting.ticks[9] = 36;
  saves.vaulting.records[0] = [52, 19];
  saves.vaulting.points[0] = 99;
  saves.boomerang.page = 11;
  saves.boomerang.best[11] = [5, 8, 0, 8, 4];
  saves.boomerang.points[11] = 93;
  for (const [id, v] of Object.entries(saves)) {
    A.advance(pass, id, 0, 1);
    src.setItem(A.file(id), JSON.stringify(v));
  }
  src.setItem(A.key, JSON.stringify(pass));
  const data = Backups.collect(src);
  Backups.restore(dest, data);
  assert.equal(Backups.collect(dest), data);
  assert.deepEqual(JSON.parse(dest.getItem(A.key)).installed, pass.installed);
  const read = (id) => JSON.parse(dest.getItem(A.file(id)));
  const S = require('../arcade/packs/saucer.js'),
    H = require('../arcade/packs/harp.js');
  assert.equal(S.grade(S.diners[0], S.first[0], read('saucer').tests[0], read('saucer').trays[0], 0), 3);
  assert.deepEqual(H.replay(H.songs[0], read('harp').best[0]).pegs, H.solve(H.songs[0]));
  assert.equal(H.replay(H.songs[0], read('harp').logs[12]).used, 3);
  const B = require('../arcade/packs/boomerang.js'),
    V = require('../arcade/packs/vaulting.js'),
    F = require('../arcade/packs/atlasair.js');
  assert.equal(B.judge(B.bays[11], read('boomerang').best[11]).points, 93);
  const v = read('vaulting');
  assert.equal(V.evaluate(V.meets[0], v.records[0]).points, 99);
  assert.equal(V.evaluate(V.meets[9], [...v.logs[9], v.ticks[9]]).points, 100);
  const flight = F.replay(F.fields[11], read('atlasair').logs[11]).at(-1);
  assert.equal(F.solve(F.fields[11], flight).length, 9);
});
test('Arcade Pass restores tour bookings, rhythm scores, stamps, type and a vault', () => {
  const src = storage(),
    dest = storage(),
    pass = A.fresh();
  pass.installed = ['vaulting', 'ribbon', 'tidemail', 'quartet', 'showfloor'];
  const saves = Object.fromEntries(pass.installed.map((id) => [id, M.start[id]()]));
  saves.vaulting.page = 9;
  saves.vaulting.logs[9] = [44, 23];
  saves.vaulting.ticks[9] = 36;
  saves.ribbon.logs[0] = [0, 10, 2];
  saves.ribbon.best[0] = [1, 0, 2, 3];
  saves.ribbon.stars[0] = 3;
  saves.tidemail.page = 19;
  saves.tidemail.grids[19] = '2' + '0'.repeat(80);
  saves.tidemail.books[19] = ['0'.repeat(81)];
  saves.tidemail.stars[0] = 3;
  saves.tidemail.grids[0] = '0010000100111110111011011';
  saves.quartet.best[0] = 100;
  saves.quartet.best[19] = 88;
  saves.quartet.slow = true;
  saves.quartet.page = 9;
  saves.showfloor.logs[0] = [16, 6, 39];
  saves.showfloor.orders[0] = 20;
  saves.showfloor.best[9] = [37, 18, 33, 61];
  for (const [id, v] of Object.entries(saves)) {
    A.advance(pass, id, 0, 1);
    src.setItem(A.file(id), JSON.stringify(v));
  }
  src.setItem(A.key, JSON.stringify(pass));
  const data = Backups.collect(src);
  Backups.restore(dest, data);
  assert.equal(Backups.collect(dest), data);
  assert.deepEqual(JSON.parse(dest.getItem(A.key)).installed, pass.installed);
  const read = (id) => JSON.parse(dest.getItem(A.file(id)));
  const R = require('../arcade/packs/ribbon.js'),
    T = require('../arcade/packs/tidemail.js'),
    V = require('../arcade/packs/vaulting.js');
  const Q = require('../arcade/packs/quartet.js'),
    F = require('../arcade/packs/showfloor.js'),
    stops = F.tour(A.games),
    sf = read('showfloor');
  assert.equal(F.replay(stops[0], [...sf.logs[0], sf.orders[0]]).total, 160);
  assert.equal(F.replay(stops[9], sf.best[9]).total, 166);
  assert.equal(Q.medal(read('quartet').best[0]), 3);
  assert.equal(Q.medal(read('quartet').best[19]), 2);
  const v = read('vaulting');
  assert.equal(V.evaluate(V.meets[9], [...v.logs[9], v.ticks[9]]).points, 100);
  assert.deepEqual(R.replay(R.rolls[0], read('ribbon').logs[0]), [1, 0, 2]);
  assert.equal(R.measure(R.rolls[0], read('ribbon').best[0]).used, 17);
  assert.equal(T.solved(T.stamps[0], [...read('tidemail').grids[0]].map(Number)), true);
  assert.equal(read('tidemail').books[19][0], '0'.repeat(81));
});
test('Arcade Pass restores an arcade season, a growing garden and a knight, a seesaw and a gem draft', () => {
  const src = storage(),
    dest = storage(),
    pass = A.fresh();
  pass.installed = ['showfloor', 'almanac', 'crosskeep', 'teeter', 'quarry'];
  const saves = Object.fromEntries(pass.installed.map((id) => [id, M.start[id]()]));
  saves.showfloor.logs[0] = [16, 6, 39];
  saves.showfloor.orders[0] = 20;
  saves.showfloor.best[9] = [37, 18, 33, 61];
  saves.almanac.age[1] = 12;
  saves.almanac.visits[2] = 1;
  saves.almanac.pollen = 98;
  saves.crosskeep.page = 15;
  saves.crosskeep.best[0] = [1, 0, 0, 0, 0];
  saves.crosskeep.logs[15] = [4, 1, 1, 0, 0, 0, 0, 2, 1, 3, 0, 3, 3, 3, 1, 3, 0];
  saves.teeter.logs[0] = [22, 33];
  saves.teeter.plans[0] = 7;
  saves.teeter.best[11] = [0, 10, 26, 11, 0, 32, 28];
  saves.quarry.best[0] = [4, 1, 3, 8, 6, 9, 0, 13, 5, 2, 7, 11, 10, 14, 17, 12, 16, 19, 15, 18, 20];
  saves.quarry.logs[0] = [4, 1, 3, 8];
  for (const [id, v] of Object.entries(saves)) {
    A.advance(pass, id, 0, 1);
    src.setItem(A.file(id), JSON.stringify(v));
  }
  src.setItem(A.key, JSON.stringify(pass));
  const data = Backups.collect(src);
  Backups.restore(dest, data);
  assert.equal(Backups.collect(dest), data);
  assert.deepEqual(JSON.parse(dest.getItem(A.key)).installed, pass.installed);
  const read = (id) => JSON.parse(dest.getItem(A.file(id)));
  const Q = require('../arcade/packs/quarry.js'),
    T = require('../arcade/packs/teeter.js'),
    mine = Q.deal(Q.pits[0]);
  assert.equal(Q.margin(mine, Q.replay(mine, read('quarry').best[0])), 8);
  assert.equal(Q.replay(mine, read('quarry').logs[0]).turn, 4);
  assert.equal(T.replay(T.tents[11], read('teeter').best[11]).stars, 14);
  assert.equal(T.replay(T.tents[0], read('teeter').logs[0]).stars, 4);
  const F = require('../arcade/packs/showfloor.js'),
    stops = F.tour(A.games),
    sf = read('showfloor');
  assert.equal(F.replay(stops[0], [...sf.logs[0], sf.orders[0]]).total, 160);
  const K = require('../arcade/packs/crosskeep.js'),
    G = require('../arcade/packs/almanac.js'),
    s = read('almanac');
  assert.deepEqual(K.solve(K.fields[15], K.replay(K.fields[15], read('crosskeep').logs[15])), [2]);
  assert.equal(G.settle(s, s.last + 5000), 1);
  assert.equal(s.visits[0], 1);
  assert.equal(s.pollen, 100);
});
test('Arcade Pass transfers a reversing trailer and a half-finished ghost seating swap', () => {
  const src = storage(),
    dest = storage(),
    pass = A.fresh(),
    truck = M.start.hitch(),
    dinner = M.start.toast();
  pass.installed = ['hitch', 'toast'];
  truck.logs[0] = [4, 4, 4];
  truck.best[0] = [4, 4, 4, 4, 4, 4];
  truck.page = 11;
  const H = require('../arcade/packs/hitch.js'),
    T = require('../arcade/packs/toast.js');
  truck.logs[11] = H.lots[11].route.slice(0, 18);
  truck.gears[11] = 0;
  dinner.logs[15] = [7, 10, 20];
  dinner.best[0] = [4, 10];
  dinner.page = 15;
  dinner.mark[15] = 4;
  for (const [id, v] of Object.entries({ hitch: truck, toast: dinner })) {
    A.advance(pass, id, 3, 1);
    src.setItem(A.file(id), JSON.stringify(v));
  }
  src.setItem(A.key, JSON.stringify(pass));
  const data = Backups.collect(src);
  Backups.restore(dest, data);
  assert.equal(Backups.collect(dest), data);
  const read = (id) => JSON.parse(dest.getItem(A.file(id)));
  const restored = read('hitch'),
    guests = read('toast');
  assert.equal(H.stars(H.lots[0], restored.best[0]), 3);
  assert.equal(Math.ceil(H.replay(H.lots[11], restored.logs[11]).dist), 183);
  assert.equal(T.replay(T.dinners[15], guests.logs[15]).a[guests.mark[15] - 1], 2);
  assert.equal(T.replay(T.dinners[0], guests.best[0]).done, true);
});
test('Arcade Pass restores a wave, a theater cast, a tied bird match and a soda pour', () => {
  const src = storage(),
    dest = storage(),
    pass = A.fresh();
  pass.installed = ['swell', 'understudy', 'roost', 'decant'];
  const saves = Object.fromEntries(pass.installed.map((id) => [id, M.start[id]()]));
  saves.swell.page = 11;
  saves.swell.logs[11] = [0, 0, 2, 2, 2, 2, 0, 0, 0, 1, 2, 2, 2, 0, 0, 2, 0, 1, 0, 1, 2, 2, 1];
  saves.swell.best[0] = [1, 0, 1, 0, 1, 2, 2, 2, 2, 0, 1, 2, 0, 0, 0, 2, 2, 0, 0, 1, 1, 2, 2, 0, 0, 0];
  saves.understudy.path = [2, 2, 0, 0, 1, 1];
  saves.understudy.ends[0] = [0, 1, 1, 3, 2, 3, 2, 0];
  saves.roost.page = 9;
  saves.roost.logs[9] = [5, 31, 140, 291, 83, 467, 265, 158];
  saves.roost.best[0] = [56, 30, 164, 132, 212, 82, 261, 100, 334, 314, 386, 236];
  saves.decant.best[0] = [3, 4, 16];
  saves.decant.logs[0] = [3];
  saves.decant.pick[0] = 2;
  for (const [id, v] of Object.entries(saves)) {
    A.advance(pass, id, 1, 1);
    src.setItem(A.file(id), JSON.stringify(v));
  }
  src.setItem(A.key, JSON.stringify(pass));
  const data = Backups.collect(src);
  Backups.restore(dest, data);
  assert.equal(Backups.collect(dest), data);
  const read = (id) => JSON.parse(dest.getItem(A.file(id)));
  assert.deepEqual(JSON.parse(dest.getItem(A.key)).installed, pass.installed);
  const W = require('../arcade/packs/swell.js'),
    U = require('../arcade/packs/understudy.js'),
    B = require('../arcade/packs/roost.js'),
    D = require('../arcade/packs/decant.js');
  assert.equal(W.replay(W.beaches[11], read('swell').logs[11]).gap, 33.4);
  assert.equal(U.play([...read('understudy').path, 3, 3]).result, 9);
  assert.deepEqual(B.replay(B.rivals[9], read('roost').logs[9]).r.score, [4, 4]);
  const soda = read('decant');
  assert.ok(D.replay(D.racks[0], [...soda.logs[0], (soda.pick[0] - 1) * 4, 16]).done);
});
test('Arcade Pass restores linked beams, a partially built word, a moving wire and a loaded dive', () => {
  const src = storage(),
    dest = storage(),
    pass = A.fresh();
  pass.installed = ['nestfall', 'vanishing', 'highwire', 'tandem'];
  const saves = Object.fromEntries(pass.installed.map((id) => [id, M.start[id]()]));
  saves.nestfall.page = 13;
  saves.nestfall.logs[13] = [0, 1, 4, 6];
  saves.nestfall.best[0] = [0, 1, 3];
  saves.vanishing.page = 23;
  saves.vanishing.logs[23] = [4, 4, 4, 4, 0, 3];
  saves.vanishing.best[0] = [5, 5, 0, 2, 2, 2, 0, 0];
  saves.vanishing.medals[0] = 3;
  saves.highwire.page = 11;
  saves.highwire.logs[11] = [2, 1, 0, 0, 1, 1, 1, 2, 2, 2, 0, 0];
  saves.highwire.best[0] = [2, 1, 0, 0, 1, 0, 1, 2, 2, 2, 0, 0];
  saves.tandem.page = 11;
  saves.tandem.logs[11] = [0, 1, 6, 1, 6, 1, 6, 1, 4];
  saves.tandem.best[0] = [0, 4, 6, 6, 9, 8, 2, 9, 8, 10];
  for (const [id, v] of Object.entries(saves)) {
    A.advance(pass, id, 3, 1);
    src.setItem(A.file(id), JSON.stringify(v));
  }
  src.setItem(A.key, JSON.stringify(pass));
  const data = Backups.collect(src);
  Backups.restore(dest, data);
  assert.equal(Backups.collect(dest), data);
  const read = (id) => JSON.parse(dest.getItem(A.file(id)));
  assert.deepEqual(JSON.parse(dest.getItem(A.key)).installed, pass.installed);
  const N = require('../arcade/packs/nestfall.js'),
    V = require('../arcade/packs/vanishing.js'),
    H = require('../arcade/packs/highwire.js'),
    T = require('../arcade/packs/tandem.js');
  assert.ok(N.replay(N.trees[13], [...read('nestfall').logs[13], 3, 7, 10, 11]).done);
  assert.equal(V.replay(V.pages[23], read('vanishing').logs[23]).built, 'S');
  assert.equal(H.replay(H.stages[11], read('highwire').logs[11]).angle, 7);
  assert.equal(T.solve(T.sites[11], T.replay(T.sites[11], read('tandem').logs[11])).value, 46);
});
test('Arcade Pass restores snow trails, a midair frog, pending bell changes and camped sled dogs', () => {
  const src = storage(),
    dest = storage(),
    pass = A.fresh();
  pass.installed = ['snowroll', 'wipers', 'belfry', 'mush'];
  const saves = Object.fromEntries(pass.installed.map((id) => [id, M.start[id]()]));
  const S = require('../arcade/packs/snowroll.js'),
    W = require('../arcade/packs/wipers.js'),
    B = require('../arcade/packs/belfry.js'),
    D = require('../arcade/packs/mush.js');
  const route = Array.from('wwddwsddddwsaaaaaawwddddssddww', (k) => 'wdsa'.indexOf(k));
  saves.snowroll.page = 13;
  saves.snowroll.logs[13] = route.slice(0, 14);
  saves.snowroll.best[0] = [1, 1, 1, 1, 1];
  const f = W.trips[11],
    r = W.start(f);
  W.launch(f, r, 1);
  for (let i = 0; i < 7; i++) W.tick(f, r);
  saves.wipers.page = 11;
  saves.wipers.runs[11] = r;
  saves.wipers.slow = true;
  saves.wipers.best[0] = 60;
  saves.belfry.page = 11;
  saves.belfry.logs[11] = [10, 21];
  saves.belfry.pending[11] = 10;
  saves.belfry.best[0] = [5, 18];
  saves.mush.page = 11;
  saves.mush.logs[11] = [1, 14, 6, 8, 13, 4, 16];
  saves.mush.best[0] = [1, 6, 11, 12];
  saves.mush.leads[11] = 3;
  for (const [id, v] of Object.entries(saves)) {
    A.advance(pass, id, 3, 1);
    src.setItem(A.file(id), JSON.stringify(v));
  }
  src.setItem(A.key, JSON.stringify(pass));
  const data = Backups.collect(src);
  Backups.restore(dest, data);
  assert.equal(Backups.collect(dest), data);
  const read = (id) => JSON.parse(dest.getItem(A.file(id)));
  assert.deepEqual(JSON.parse(dest.getItem(A.key)).installed, pass.installed);
  assert.ok(S.replay(S.fields[13], [...read('snowroll').logs[13], ...route.slice(14)]).done);
  const air = read('wipers').runs[11];
  assert.equal(air.jump, 8);
  for (let i = 0; i < 8; i++) W.tick(f, air);
  assert.equal(air.pos, 32);
  assert.equal(air.hit, false);
  const tune = read('belfry');
  assert.ok(B.replay(B.songs[11], [...tune.logs[11], tune.pending[11], 21, 10, 21]).done);
  const team = read('mush');
  assert.equal(D.medals(11, [...team.logs[11], team.leads[11] * 4, 2, 9, 7, 12, 11, 4, 2]), 3);
});
test('Arcade Pass restores a negative, a drifting ring, a spent seal and piped decorations', () => {
  const src = storage(),
    dest = storage(),
    pass = A.fresh();
  pass.installed = ['darkroom', 'hoopjet', 'tribute', 'icingwheel'];
  const saves = Object.fromEntries(pass.installed.map((id) => [id, M.start[id]()]));
  const D = require('../arcade/packs/darkroom.js'),
    H = require('../arcade/packs/hoopjet.js'),
    G = require('../arcade/packs/tribute.js'),
    I = require('../arcade/packs/icingwheel.js');
  saves.darkroom.page = 13;
  saves.darkroom.logs[13] = [1, 8, 13];
  saves.darkroom.frames[13] = 13;
  saves.darkroom.album[0] = [0, 2];
  const path = Array.from('112222220000122202000011220000000000201000', Number);
  saves.hoopjet.page = 11;
  saves.hoopjet.logs[11] = path.slice(0, 24);
  saves.hoopjet.best[0] = [3, 0, 0, 0, 0, 0];
  saves.tribute.page = 11;
  saves.tribute.logs[11] = [23, 14, 40];
  saves.tribute.best[0] = [5, 4, 6];
  saves.icingwheel.page = 12;
  saves.icingwheel.last = 11;
  saves.icingwheel.logs[11] = [1, 2, 3, 0];
  saves.icingwheel.best[0] = I.cakes[0].plan;
  saves.icingwheel.history = [[0, Array(24).fill(0)]];
  saves.icingwheel.custom[6] = 2;
  saves.icingwheel.cursor = 7;
  for (const [id, v] of Object.entries(saves)) {
    A.advance(pass, id, 3, 1);
    src.setItem(A.file(id), JSON.stringify(v));
  }
  src.setItem(A.key, JSON.stringify(pass));
  const data = Backups.collect(src);
  Backups.restore(dest, data);
  assert.equal(Backups.collect(dest), data);
  const read = (id) => JSON.parse(dest.getItem(A.file(id)));
  assert.deepEqual(JSON.parse(dest.getItem(A.key)).installed, pass.installed);
  assert.ok(D.negative(D.plates[13], [...read('darkroom').logs[13], 20, 25, 26]).done);
  const f = H.tanks[11],
    ring = read('hoopjet').logs[11];
  assert.equal(Math.round(H.replay(f, ring).x), 627);
  assert.ok(H.full(f, H.replay(f, ring.concat(path.slice(24)))));
  const coins = G.replay(G.tables[11], read('tribute').logs[11]);
  assert.equal(coins.seal, false);
  assert.equal(G.solve(G.tables[11], coins).gain + coins.bank, 185);
  const cake = read('icingwheel');
  assert.equal(cake.custom[6], 2);
  assert.equal(cake.history[0][1][6], 0);
  assert.equal(
    I.rate(I.cakes[cake.last], cake.logs[cake.last].concat(I.cakes[cake.last].plan.slice(4))).stars,
    3,
  );
});
test('Arcade Pass restores a planted garden, pogo momentum, separate mill games and a partial transmission', () => {
  const src = storage(),
    dest = storage(),
    pass = A.fresh();
  pass.installed = ['daylight', 'pogo', 'crossgrain', 'northend'];
  const saves = Object.fromEntries(pass.installed.map((id) => [id, M.start[id]()]));
  const S = require('../arcade/packs/daylight.js'),
    P = require('../arcade/packs/pogo.js'),
    C = require('../arcade/packs/crossgrain.js'),
    N = require('../arcade/packs/northend.js');
  saves.daylight.page = 15;
  saves.daylight.logs[15] = [1, 4, 7, 10, 14];
  saves.daylight.hour = 1;
  saves.daylight.won[0] = 1;
  saves.pogo.page = 11;
  saves.pogo.logs[11] = [3, 1, 1, 2];
  saves.pogo.best[0] = [3, 2, 2];
  saves.crossgrain.page = 11;
  saves.crossgrain.logs[11] = [5, 11, 13, 46];
  saves.crossgrain.local[11] = [0, 32];
  saves.crossgrain.duo = true;
  saves.crossgrain.best[0] = [4, 2, 10, 3, 0, 8];
  saves.northend.page = 14;
  saves.northend.logs[14] = [1, 1, 0, 1, 1];
  saves.northend.heard[0] = 1;
  for (const [id, v] of Object.entries(saves)) {
    A.advance(pass, id, 1, 1);
    src.setItem(A.file(id), JSON.stringify(v));
  }
  src.setItem(A.key, JSON.stringify(pass));
  const data = Backups.collect(src);
  Backups.restore(dest, data);
  assert.equal(Backups.collect(dest), data);
  const read = (id) => JSON.parse(dest.getItem(A.file(id)));
  assert.deepEqual(JSON.parse(dest.getItem(A.key)).installed, pass.installed);
  assert.ok(S.replay(S.gardens[15], [...read('daylight').logs[15], 20, 29]).done);
  const route = read('pogo').logs[11],
    park = P.parks[11];
  assert.equal(P.replay(park, route).v, 2);
  assert.equal(P.medals(park, P.replay(park, route.concat([3, 0, 2, 2]))), 3);
  const board = read('crossgrain'),
    f = C.mills[11];
  assert.deepEqual(C.replay(f, board.local[11]).score, [9, 2]);
  assert.equal(C.stars(f, C.replay(f, board.logs[11].concat([23, 4, 2, 15, 0, 17, 32]))), 3);
  assert.ok(N.decode(N.calls[14], read('northend').logs[14].concat([0, 1, 0, 1, 0, 0])).done);
});
test('Arcade Pass restores sliding dishes, pencilled joints, choir timing and both jackal modes', () => {
  const src = storage(),
    dest = storage(),
    pass = A.fresh();
  pass.installed = ['clothpull', 'brickbond', 'opera', 'jackal'];
  const saves = Object.fromEntries(pass.installed.map((id) => [id, M.start[id]()]));
  const G = require('../arcade/packs/clothpull.js'),
    B = require('../arcade/packs/brickbond.js'),
    O = require('../arcade/packs/opera.js'),
    J = require('../arcade/packs/jackal.js');
  saves.clothpull.page = 11;
  saves.clothpull.logs[11] = [2, 3, 1, 0];
  saves.clothpull.best[0] = [3, 3, 3, 3];
  saves.brickbond.logs[0] = [1, 13, 121];
  saves.brickbond.pen = true;
  saves.opera.page = 9;
  saves.opera.logs[9] = [24 * 32 + 1];
  saves.opera.best[0] = [3];
  saves.jackal.page = 11;
  saves.jackal.logs[11] = [13, 18, 23, 21];
  saves.jackal.local[11] = [17];
  saves.jackal.duo = true;
  for (const [id, v] of Object.entries(saves)) {
    A.advance(pass, id, 1, 1);
    src.setItem(A.file(id), JSON.stringify(v));
  }
  src.setItem(A.key, JSON.stringify(pass));
  const data = Backups.collect(src);
  Backups.restore(dest, data);
  assert.equal(Backups.collect(dest), data);
  const read = (id) => JSON.parse(dest.getItem(A.file(id)));
  assert.deepEqual(JSON.parse(dest.getItem(A.key)).installed, pass.installed);

  const f = G.settings[11],
    row = read('clothpull').logs[11];
  assert.equal(G.replay(f, row).plates[2].v, 1);
  assert.equal(G.grade(f, G.replay(f, row.concat([0, 2, 0, 2]))), 3);
  const a = read('brickbond').logs[0];
  assert.equal(B.inspect(B.walls[0], a).pencil[2], 2);
  assert.ok(B.inspect(B.walls[0], a.concat(21)).done);
  const song = O.songs[9];
  assert.equal(O.stars(song, O.unpack(song, read('opera').logs[9][0])), 3);
  const vault = J.ruins[11],
    r = read('jackal');
  assert.equal(J.replay(vault, r.local[11]).turn, 1);
  assert.deepEqual(J.replay(vault, r.logs[11]).loot, [14, 15]);
  assert.equal(J.medals(J.replay(vault, r.logs[11].concat([22, 17, 11, 15, 0, 2, 7, 6, 5, 10, 20]))), 3);
});
test('Arcade Pass restores a camera roll, buried type, spent reserve and partially trimmed hedge', () => {
  const src = storage(),
    dest = storage(),
    pass = A.fresh();
  pass.installed = ['fieldglass', 'leadtype', 'islandgrid', 'topiary'];
  const saves = Object.fromEntries(pass.installed.map((id) => [id, M.start[id]()]));
  const F = require('../arcade/packs/fieldglass.js'),
    L = require('../arcade/packs/leadtype.js'),
    I = require('../arcade/packs/islandgrid.js'),
    T = require('../arcade/packs/topiary.js');
  saves.fieldglass.page = 11;
  saves.fieldglass.logs[11] = [259, 619, 256, 2];
  saves.fieldglass.best[0] = [189, 236, 269, 2];
  saves.leadtype.page = 15;
  saves.leadtype.logs[15] = [0, 5, 0, 1, 3, 0, 4, 14, 12, 14];
  saves.islandgrid.page = 11;
  saves.islandgrid.logs[11] = [1, 4, 0, 0];
  saves.islandgrid.best[0] = [0, 0, 0, 1, 3, 0];
  saves.topiary.logs[0] = [
    [300, 65],
    [480, 425],
  ].map(T.encode);
  for (const [id, v] of Object.entries(saves)) {
    A.advance(pass, id, 1, 1);
    src.setItem(A.file(id), JSON.stringify(v));
  }
  src.setItem(A.key, JSON.stringify(pass));
  const data = Backups.collect(src);
  Backups.restore(dest, data);
  assert.equal(Backups.collect(dest), data);
  const read = (id) => JSON.parse(dest.getItem(A.file(id)));
  assert.deepEqual(JSON.parse(dest.getItem(A.key)).installed, pass.installed);

  assert.equal(F.rate(F.sites[11], read('fieldglass').logs[11]), 3);
  assert.equal(F.rate(F.sites[0], read('fieldglass').best[0]), 3);
  const f = L.packs[15],
    words = L.replay(f, read('leadtype').logs[15]);
  assert.deepEqual(words.words, ['LETTER', 'P', 'TYP']);
  assert.equal(words.changes + L.solve(f, words).cost, 5);
  const shift = I.shifts[11],
    row = read('islandgrid').logs[11];
  assert.equal(I.replay(shift, row).reserve, 0);
  assert.equal(I.stars(shift, I.replay(shift, row.concat([0, 1, 0, 0, 3, 3, 3, 1]))), 3);
  const hedge = read('topiary').logs[0];
  assert.equal(
    T.replay(
      T.plots[0],
      hedge.concat(
        [
          [480, 425],
          [120, 425],
          [120, 425],
          [300, 65],
        ].map(T.encode),
      ),
    ).fit,
    100,
  );
});
test('Arcade Pass preserves a moving dock, loom, two orchards, double exposure and ink layers', () => {
  const src = storage(),
    dest = storage(),
    pass = A.fresh();
  pass.installed = ['clockrace', 'swatch', 'windfall', 'fieldglass', 'penplot'];
  const saves = Object.fromEntries(pass.installed.map((id) => [id, M.start[id]()]));
  const O = require('../arcade/packs/clockrace.js'),
    S = require('../arcade/packs/swatch.js'),
    W = require('../arcade/packs/windfall.js'),
    F = require('../arcade/packs/fieldglass.js'),
    P = require('../arcade/packs/penplot.js');
  saves.clockrace.page = 11;
  saves.clockrace.logs[11] = [0, 3, 0, 0, 0, 1];
  saves.clockrace.best[0] = [1, 0, 2, 0, 0, 0, 1, 1, 0];
  saves.swatch.page = 13;
  saves.swatch.logs[13] = [2, 4, 3, 2, 1, 4, 1, 3].map((v, i) => 6 * i + v);
  saves.windfall.page = 11;
  saves.windfall.logs[11] = [1, 0, 8, 1];
  saves.windfall.local[11] = [9];
  saves.windfall.duo = true;
  saves.fieldglass.pairs[0] = [200, 420, 377, 2, 200];
  saves.fieldglass.best[0] = [189, 236, 269, 2];
  saves.penplot.page = 12;
  saves.penplot.back = 11;
  saves.penplot.layers = [
    [6, 2, 0],
    [0, 4, 2],
  ];
  saves.penplot.won[0] = 1;
  for (const [id, v] of Object.entries(saves)) {
    A.advance(pass, id, 1, 1);
    src.setItem(A.file(id), JSON.stringify(v));
  }
  src.setItem(A.key, JSON.stringify(pass));
  const data = Backups.collect(src);
  Backups.restore(dest, data);
  assert.equal(Backups.collect(dest), data);
  const read = (id) => JSON.parse(dest.getItem(A.file(id)));
  assert.deepEqual(JSON.parse(dest.getItem(A.key)).installed, pass.installed);

  const race = O.races[11],
    o = read('clockrace').logs[11];
  assert.equal(O.replay(race, o).boost, 1);
  assert.equal(O.stars(race, O.replay(race, o.concat([1, 0, 0, 0, 2, 3, 1]))), 3);
  const f = S.cloths[13],
    a = read('swatch').logs[13];
  assert.ok(S.replay(f, a.concat([2, 1, 5, 2, 1, 4, 3].map((v, i) => 6 * (8 + i) + v))).done);
  const g = W.orchards[11],
    w = read('windfall');
  assert.equal(W.replay(g, w.local[11]).ice, 2);
  assert.deepEqual(W.replay(g, w.logs[11]).score, [18, 6]);
  const pair = read('fieldglass').pairs[0];
  pair[0] = 243;
  assert.equal(F.doubleRate(F.sites[0], pair), 3);
  assert.equal(F.rate(F.sites[0], read('fieldglass').best[0]), 3);
  assert.ok(P.read(P.plates[11], P.trace(read('penplot').layers[1])).done);
});
test('Arcade Pass restores court replays, wet ice, translations and separate fleets', () => {
  const src = storage(),
    dest = storage(),
    pass = A.fresh();
  pass.installed = ['cleanhoops', 'icecrew', 'starlingo', 'twinwake'];
  const saves = Object.fromEntries(pass.installed.map((id) => [id, M.start[id]()]));
  const G = require('../arcade/packs/cleanhoops.js'),
    I = require('../arcade/packs/icecrew.js'),
    L = require('../arcade/packs/starlingo.js'),
    T = require('../arcade/packs/twinwake.js');
  saves.cleanhoops.page = 11;
  saves.cleanhoops.logs[11] = [G.code(34, 147)];
  saves.cleanhoops.best[0] = [G.code(66, 72) + 1, G.code(59, 77) + 1, 0];
  saves.icecrew.page = 1;
  saves.icecrew.logs[1] = [5, 2];
  saves.icecrew.best[0] = [1, 1, 1, 1, 3, 3, 3, 3];
  saves.starlingo.page = 22;
  saves.starlingo.logs[22] = [2, 7, 3];
  saves.starlingo.stamps[0] = 3;
  saves.starlingo.logs[0] = [3, 1, 4];
  saves.starlingo.sent[0] = 1;
  saves.twinwake.logs[0] = [62, 22];
  saves.twinwake.local[0] = [61, 16, 66, 27, 72];
  saves.twinwake.duo = true;
  for (const [id, v] of Object.entries(saves)) {
    A.advance(pass, id, 1, 1);
    src.setItem(A.file(id), JSON.stringify(v));
  }
  src.setItem(A.key, JSON.stringify(pass));
  const data = Backups.collect(src);
  Backups.restore(dest, data);
  assert.equal(Backups.collect(dest), data);
  const read = (id) => JSON.parse(dest.getItem(A.file(id)));
  assert.deepEqual(JSON.parse(dest.getItem(A.key)).installed, pass.installed);

  const x = read('cleanhoops');
  assert.equal(G.classify(G.courts[11], G.flight(G.courts[11], ...G.unpack(x.logs[11][0]))), 2);
  assert.deepEqual(G.unpack(x.best[0][1] - 1), [59, 77]);
  const r = read('icecrew');
  assert.deepEqual(I.replay(I.rinks[1], r.logs[1]).wet, [19, 21]);
  assert.ok(I.done(I.rinks[0], I.replay(I.rinks[0], r.best[0])));
  const l = read('starlingo');
  assert.equal(L.check(22, l.logs[22].concat([1, 5, 9, 0, 6, 8])), 9);
  assert.equal(l.sent[0], 1);
  const f = read('twinwake');
  assert.ok(f.duo);
  assert.deepEqual(T.replay(T.fields[0], f.local[0].concat(22)).ash, [18, 12]);
  assert.deepEqual(T.replay(T.fields[0], f.logs[0].concat(67)).points, [3, 1]);
});
test('Arcade Pass restores an approach, swapped boots, heated loaves and a studio phrase', () => {
  const src = storage(),
    dest = storage(),
    pass = A.fresh();
  pass.installed = ['shortstrip', 'bootbunny', 'allrise', 'knockback'];
  const saves = Object.fromEntries(pass.installed.map((id) => [id, M.start[id]()]));
  const F = require('../arcade/packs/shortstrip.js'),
    B = require('../arcade/packs/bootbunny.js'),
    A1 = require('../arcade/packs/allrise.js'),
    K = require('../arcade/packs/knockback.js');
  saves.shortstrip.page = 11;
  saves.shortstrip.logs[11] = [1, 1, 0, 0, 0, 0];
  saves.shortstrip.best[0] = [...F.lessons[0]].map(Number);
  saves.bootbunny.page = 15;
  saves.bootbunny.logs[15] = [8, 13, 12];
  saves.bootbunny.best[0] = [11, 14, 11, 10];
  saves.allrise.page = 11;
  saves.allrise.logs[11] = [2, 5, 1, 5, 5, 0, 3, 2, 1, 0, 4];
  saves.allrise.best[0] = [2, 1, 0, 5, 3];
  saves.knockback.page = 16;
  saves.knockback.pattern = [3, 2, 1, 1, 2];
  saves.knockback.best[16] = [600, 400, 200, 200, 400];
  saves.knockback.logs[0] = [201, 226, 209];
  for (const [id, v] of Object.entries(saves)) {
    A.advance(pass, id, 1, 1);
    src.setItem(A.file(id), JSON.stringify(v));
  }
  src.setItem(A.key, JSON.stringify(pass));
  const data = Backups.collect(src);
  Backups.restore(dest, data);
  assert.equal(Backups.collect(dest), data);
  const read = (id) => JSON.parse(dest.getItem(A.file(id)));
  assert.deepEqual(JSON.parse(dest.getItem(A.key)).installed, pass.installed);

  const x = read('shortstrip'),
    o = F.fields[11];
  assert.equal(
    F.grade(o, F.replay(o, x.logs[11].concat([2, 2, 2, 2, 2, 2, 2, 2, 0, 0, 1, 1, 2, 2]))),
    3,
  );
  const t = B.trails[15],
    q = B.replay(t, read('bootbunny').logs[15]);
  assert.equal(q.foot, 1);
  assert.equal(B.plan(t, q).length, 14);
  const g = A1.shifts[11],
    v = A1.replay(g, read('allrise').logs[11]);
  assert.equal(v.steam, 0);
  assert.equal(v.score + A1.plan(g, v).gain, 60);
  const k = read('knockback');
  assert.equal(K.rate({ rhythm: k.pattern }, k.best[16]).pct, 100);
  assert.equal(K.rate(K.songs[0], k.logs[0]).stars, 3);
});
test('Arcade Pass restores a wire crossing, jewelry duel, compass heading and rolling quarter', () => {
  const src = storage(),
    dest = storage(),
    pass = A.fresh();
  pass.installed = ['wirewalk', 'gemtime', 'truenorth', 'quarter'];
  const saves = Object.fromEntries(pass.installed.map((id) => [id, M.start[id]()]));
  const W = require('../arcade/packs/wirewalk.js'),
    C = require('../arcade/packs/gemtime.js'),
    T = require('../arcade/packs/truenorth.js'),
    Q = require('../arcade/packs/quarter.js');
  const f = W.circuits[0];
  saves.wirewalk.logs[0] = W.pack(W.move(f, W.start(f), f.nodes[1], false));
  saves.gemtime.logs[0] = [2, 2];
  saves.gemtime.local[0] = [5, 1];
  saves.gemtime.duo = true;
  saves.truenorth.page = 15;
  saves.truenorth.fixes[15] = 353;
  saves.truenorth.stamps[0] = 3;
  saves.truenorth.fixes[0] = 28;
  saves.truenorth.solved[0] = 1;
  const track = [
    [2, 1, 9],
    [3, 1, 7],
    [4, 1, 7],
    [3, 1, 10],
    [2, 1, 7],
    [2, 2, 9],
    [2, 3, 7],
    [2, 4, 7],
    [3, 5, 10],
    [4, 4, 11],
    [5, 3, 10],
    [6, 3, 8],
    [7, 2, 10],
    [8, 1, 9],
    [9, 0, 10],
    [10, 1, 11],
    [10, 2, 8],
    [10, 3, 7],
    [10, 4, 7],
    [9, 5, 8],
  ].flatMap(([x, y, t]) => Array(t).fill(Q.target(x * 256 + 128, y * 256 + 128)));
  saves.quarter.best[0] = track;
  saves.quarter.logs[0] = track.slice(0, 79);
  saves.quarter.slow = true;
  for (const [id, v] of Object.entries(saves)) {
    A.advance(pass, id, 1, 1);
    src.setItem(A.file(id), JSON.stringify(v));
  }
  src.setItem(A.key, JSON.stringify(pass));
  const data = Backups.collect(src);
  Backups.restore(dest, data);
  assert.equal(Backups.collect(dest), data);
  const read = (id) => JSON.parse(dest.getItem(A.file(id)));
  assert.deepEqual(JSON.parse(dest.getItem(A.key)).installed, pass.installed);

  let q = W.unpack(f, read('wirewalk').logs[0]);
  for (const p of f.nodes.slice(2)) q = W.move(f, q, p, false);
  assert.equal(W.stars(f, q), 3);
  const v = read('gemtime');
  assert.deepEqual(C.replay(C.shops[0], v.logs[0].concat([0, 1, 1, 2, 0, 3, 2])).points, [34, 27]);
  assert.equal(C.replay(C.shops[0], v.local[0]).turn, 1);
  assert.ok(T.match(T.maps[15], read('truenorth').fixes[15]));
  const r = read('quarter'),
    g = Q.trays[0];
  assert.equal(Q.value(g, Q.replay(g, r.logs[0].concat(r.best[0].slice(79)))), 25);
  assert.ok(r.slow);
});
test('Arcade Pass restores the paint belt, hat shuffle, orchard plots and two council matches', () => {
  const src = storage(),
    dest = storage(),
    pass = A.fresh();
  pass.installed = ['tinparade', 'hatpass', 'deeds', 'council'];
  const saves = Object.fromEntries(pass.installed.map((id) => [id, M.start[id]()]));
  const T = require('../arcade/packs/tinparade.js'),
    H = require('../arcade/packs/hatpass.js'),
    D = require('../arcade/packs/deeds.js'),
    C = require('../arcade/packs/council.js');
  const t = saves.tinparade;
  t.page = 12;
  t.last = 100;
  t.belts[12] = [0, 2, 2, 2, 2, 2, 2, 1];
  T.run(t, 1);
  const h = saves.hatpass;
  h.page = 11;
  h.rounds[11] = { seed: 44, index: 9, picks: H.answer(H.show(H.acts[11], 44)).slice(0, 1), help: 1 };
  saves.deeds.page = 15;
  saves.deeds.logs[15] = [2, 197, 391];
  saves.deeds.tips[15] = 1;
  saves.council.logs[0] = [29, 27, 16, 18];
  saves.council.local[0] = [4, 1, 10];
  saves.council.duo = true;
  for (const [id, v] of Object.entries(saves)) {
    A.advance(pass, id, 1, 1);
    src.setItem(A.file(id), JSON.stringify(v));
  }
  src.setItem(A.key, JSON.stringify(pass));
  const data = Backups.collect(src);
  Backups.restore(dest, data);
  assert.equal(Backups.collect(dest), data);
  const read = (id) => JSON.parse(dest.getItem(A.file(id)));
  assert.deepEqual(JSON.parse(dest.getItem(A.key)).installed, pass.installed);
  const belt = read('tinparade');
  assert.equal(T.settle(belt, 100 + 31 * T.period(belt)), 217);
  assert.equal(T.grade(belt, 12), 3);
  const r = read('hatpass').rounds[11],
    g = H.show(H.acts[11], r.seed);
  r.picks.push(...H.answer(g).slice(1));
  assert.equal(H.result(g, r), 2);
  const f = D.farms[15],
    q = D.replay(f, read('deeds').logs[15]);
  assert.equal(D.solve(f, q.plots)[0].length, 10);
  const c = read('council');
  assert.equal(C.replay(c.local[0]).turn, 1);
  assert.deepEqual(C.count(C.houses[0], C.replay(c.logs[0].concat([14, 12, 1, 7]))), [15, 12]);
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
