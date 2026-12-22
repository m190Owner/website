const { test } = require('node:test');
const assert = require('node:assert/strict');
const G = require('../arcade/dunes/game.js');
const total = (s) => s.columns.reduce((a, b) => a + b, 0);
test('the scoop leaves a depression and upgrades preserve collected grains', () => {
  const s = G.create(0);
  const before = s.columns[100];
  assert.equal(G.buy(s, 'scoop', 0), false);
  for (let i = 0; i < 24; i++) G.dig(s, 100);
  assert.ok(s.columns[100] < before);
  assert.equal(G.buy(s, 'scoop', 0), true);
  assert.equal(s.balance, 0);
  assert.equal(G.dig(s, 100), 2);
  assert.equal(s.total, 26);
  assert.equal(total(s), 9974);
  assert.ok(G.valid(JSON.parse(JSON.stringify(s))));
  s.columns[30]++;
  assert.equal(G.valid(s), false);
});
test('a rich seam gives exactly 12 double scoops, including after reload', () => {
  let s = G.create(0);
  for (let i = 0; i < 100; i++) assert.equal(G.dig(s, 199), 1);
  s = JSON.parse(JSON.stringify(s));
  for (let i = 0; i < 12; i++) assert.equal(G.dig(s, 199), 2);
  assert.equal(G.dig(s, 199), 1);
  assert.equal(s.total, 125);
});
test('wind uses the previous rate before a purchase and caps offline time', () => {
  const s = G.create(0);
  for (let i = 0; i < 1500; i++) G.dig(s, 0);
  G.buy(s, 'wind', 100000);
  const before = s.total;
  for (let t = 1; t < 5; t++) assert.equal(G.harvest(s, 100000 + t * 1000), 0);
  G.buy(s, 'wind', 105000);
  assert.equal(s.total, before + 1);
  assert.equal(G.harvest(s, 105000 + 86400000), 7200);
  assert.equal(G.harvest(s, 105000 + 86400000), 0);
  assert.equal(G.harvest(s, 0), 0);
  assert.ok(G.valid(s));
});
test('wind alone can cross multiple dunes and collect the final grain exactly once', () => {
  const s = G.create(0);
  for (let i = 0; i < 160; i++) G.dig(s, i);
  assert.ok(G.buy(s, 'wind', 0));
  for (let visit = 1; visit <= 20 && s.total < G.GOAL; visit++) {
    const now = G.OFFLINE * visit;
    const expected = Math.min((G.value(s, 'wind') * G.OFFLINE) / 1000, G.GOAL - s.total);
    assert.equal(G.harvest(s, now), expected);
    assert.equal(G.harvest(s, now), 0);
    assert.ok(G.valid(s));
    while (s.balance >= G.price(s, 'wind') && s.total < G.GOAL) assert.ok(G.buy(s, 'wind', now));
  }
  assert.equal(s.total, G.GOAL);
  assert.equal(total(s), 0);
});
test('a full crossing conserves grains through all 100 dunes and stops at 1,000,000', () => {
  let s = G.create(0),
    time = 0,
    seen = 1,
    manual = 0,
    wind = 0;
  while (s.total < G.GOAL) {
    const order = ['scoop', 'speed', 'wind'].sort(
      (a, b) => (G.price(s, a) ?? Infinity) - (G.price(s, b) ?? Infinity),
    );
    for (const id of order) G.buy(s, id, time);
    time += Math.ceil(1000 / G.value(s, 'speed'));
    wind += G.harvest(s, time);
    manual += G.dig(s, (s.manual * 7) % G.WIDTH);
    if (G.dune(s) !== seen) {
      assert.equal(G.dune(s), ++seen);
      s = JSON.parse(JSON.stringify(s));
      assert.ok(G.valid(s));
    }
  }
  assert.equal(seen, 100);
  assert.equal(manual + wind, 1000000);
  assert.equal(s.total, 1000000);
  assert.equal(total(s), 0);
  assert.equal(G.dig(s, 4), 0);
  assert.equal(G.harvest(s, time + 86400000), 0);
  assert.equal(G.buy(s, 'scoop', time + 86400000), false);
  assert.ok(G.valid(s));
  console.log(
    'Continuous digging, cheapest upgrades first:',
    (time / 3600000).toFixed(2),
    'hours,',
    s.manual,
    'scoops',
  );
});
