const { test } = require('node:test');
const assert = require('node:assert/strict');
const T = require('../arcade/packs/tabs.js'),
  L = require('../arcade/packs/loading.js');
test('a guest cannot take the host turn, resubmit an order, or spend power twice', () => {
  const a = T.start(),
    packet = { turn: 0, lane: 1, id: 0 };
  assert.equal(T.accept(a, packet), null);
  const b = T.order(a, 0, 1, 0);
  assert.equal(T.accept(b, packet), null);
  packet.turn = 1;
  const c = T.accept(b, packet);
  assert.ok(c);
  assert.equal(c.turn, 2);
  assert.equal(T.accept(c, packet), null);
  assert.equal(T.order(c, 0, 1, 0), null);
  assert.equal(T.order(c, 0, 1, 123), null);
  assert.deepEqual(a, T.start());
});
test('an army must survive its attack before claiming a sector and siege damage follows territory', () => {
  const a = T.start();
  let b = T.order(a, 0, 1, 1);
  assert.equal(b.units[0][1], 1);
  assert.equal(b.units[1][1], 0);
  assert.equal(b.front[1], 0);
  a.turn = 10;
  a.units[0][1] = 8;
  b = T.order(a, 0, 1, 1);
  assert.equal(b.front[1], 1);
  b = T.order(b, 1, 1, 4);
  assert.equal(b.hp[1], 6);
  a.front[1] = 2;
  b = T.order(a, 0, 1, 1);
  assert.equal(b.hp[1], 3);
  assert.equal(b.front[1], 0);
  assert.equal(b.units[1][1], 2);
});
test('both solo opponents make legal choices, can be beaten and win against an idle player', () => {
  for (const hard of [true, false]) {
    const wins = new Set();
    for (let seed = 1; seed <= 15; seed++) {
      let x = seed,
        a = T.start();
      const rng = () => (x = (x * 16807) % 2147483647) / 2147483647;
      while (a.winner === null) {
        const b =
          a.turn % 2 === 0 && seed === 1
            ? T.order(a, 0, 0, 4)
            : T.computer(a, a.turn % 2 ? hard : true, rng).next;
        assert.equal(b.turn, a.turn + 1);
        assert.ok(b.turn <= 48);
        assert.ok(b.power.every((n) => n >= 0 && n <= 9));
        assert.ok(b.units.flat().every((n) => n >= 0 && n <= 9));
        a = b;
      }
      wins.add(a.winner);
      if (seed === 1) assert.equal(a.winner, 1);
      assert.equal(T.moves(a).length, 0);
    }
    assert.ok(wins.has(0));
  }
});
test('all nine mechanical jams have solutions, then the train stops for three passengers', () => {
  assert.equal(L.breaks.length, 10);
  const routes = [
    [20, 20, 20, 20, 20],
    [2, 4, 1, 3],
    ['mail', 'drafts', 'UP', 'sent', 'signal'],
    [2, 1, 3, 3, 0],
    [0, 1],
    [1, 3, 2, 0, 2],
    [0, 0, 1, 1, 2, 2, 2, 5, 5],
    [2],
    [8, 4, 6, 5].flatMap((n, i) => Array(n).fill(i)),
  ];
  for (const [n, route] of routes.entries()) {
    const a = L.fresh(n);
    for (const key of route) assert.ok(L.step(a, key), n + ' / ' + key);
    assert.ok(a.won, n);
    assert.equal(L.step(a, 0), false);
  }
  assert.equal(L.breaks.at(-1), 99);
});
test('incorrect notes reset the sequence and loops on the conveyor are bounded', () => {
  const a = L.fresh(5);
  L.step(a, 1);
  assert.equal(L.step(a, 0), false);
  assert.deepEqual(a.entry, []);
  assert.deepEqual(L.route([1, 3]), [0, 1]);
  assert.equal(L.step(L.fresh(7), 0), false);
});
