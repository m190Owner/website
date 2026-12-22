const { test } = require('node:test'),
  assert = require('node:assert/strict');
const N = require('../arcade/packs/npc.js'),
  M = require('../arcade/models.js');
// Each character encodes the workplace and action selected for one visit.
const weeks = [
  [
    'aadeijfacbagjedabhlmk',
    'aaheilnmkfadaagjnlfip',
    'aeleaabadgjhinlfbadcd',
    'aaceifbahinlnmkfadaah',
    'eacabdafhijleacbadafl',
    'eadahhaflinkeadfahafl',
    'aahejlnigabdaahjijeac',
    'aelnigaadafhinlnjgaba',
    'eaaejgaddaahjilfjgbad',
    'aeknigaahaflnppifdaaf',
    'eadabaejlhigabdaagjmk',
    'eaafeafipjnkhahaaginp',
    'eahaacelgbadadhjmlhac',
    'aaeinpjfdaahinkfacead',
    'aaeinkmjhabgijgafdabh',
    'eadaahfilpnkfadaehahl',
  ],
  [
    'aadelgaaaebaaeabahaac',
    'aaheilgaaafdaacaelfaa',
    'eacaaabadgjhifaababad',
    'eacaadhahinkfaaaadfah',
    'eacabdaahijlfaabadaac',
    'eadahhaaginkfadfahafl',
    'aahejgaacaddaahjilhba',
    'eacacaeadafhaaaeaaead',
    'aacejgaadabhijlfaabad',
    'eaaeadaahafcaeaaadafh',
    'eadabcaaaeacabdaahaea',
    'eahafaaagjpkhaaahlppp',
    'eaaaacflgbadadhaeaaad',
    'aaaeipjnkfahaacafaead',
    'eaaaadgjhabaeaaeacadh',
    'eadaahaflnigaadhcaafl',
  ],
  [
    'acdelhadaedabaceaheda',
    'aeknplihaahceahbaeahb',
    'adcedaflkmkgadaedbaad',
    'aekmkfachbacahijhfbae',
    'adceddaagjllfdaaehilh',
    'ahdehcaglfaejhdahhael',
    'acaellfdcaddaehaeafda',
    'aeleaaehdahcbacadflhd',
    'eaeaaaeddfdcaeaeabadc',
    'eaeacdahcahleabafdahh',
    'adcedafllmkgadcadheaa',
    'ahkmkeacaeacahhbheaab',
    'adhedaeaaefdachedaaec',
    'eacahkmpkhcabhljhaaad',
    'aekmlgadcadefacaedadh',
    'aekmkhahcahecaafehbha',
  ],
];
test('all 48 village schedules can be survived with legal actions and a reload on each turn', () => {
  const endings = new Set();
  for (const [season, group] of weeks.entries())
    for (const [seed, path] of group.entries()) {
      const s = { season, seed, moves: '', won: 0 };
      let p = N.init();
      for (const move of path) {
        s.moves += move;
        p = N.step(p, season, seed, move);
        assert.ok(p?.trust);
        assert.ok(M.valid('npc', s));
        assert.deepEqual(N.replay(s), p);
        assert.ok(p.hp.every((h) => h >= 0 && h <= 3));
      }
      assert.equal(p.t, 21);
      assert.equal(N.step(p, season, seed, 'd'), null);
      endings.add(N.ending(p).split(' · ')[0]);
    }
  assert.deepEqual(endings, new Set(['Mayor', 'Innkeeper', 'Local legend']));
  assert.match(
    N.ending(N.replay({ season: 0, seed: 1, moves: 'eacaglmmkfadachinlmkp' })),
    /^Guildmaster/,
  );
});
test('side quests cancel splash damage but guarding saves only one roof', () => {
  const p = { ...N.init(), t: 2, at: 0 };
  const v = N.visit(2, 0, 2);
  assert.equal(v.site, 0);
  assert.equal(v.other, 1);
  const guard = N.step(p, 2, 0, 'd'),
    divert = N.step(p, 2, 0, 'c');
  assert.deepEqual(guard.hp, [3, 2, 3, 3]);
  assert.deepEqual(divert.hp, p.hp);
  assert.equal(divert.stars, p.stars - 1);
  assert.equal(divert.food, 1);
  assert.equal(N.step({ ...p, stars: 0 }, 2, 0, 'c'), null);
});
test('the village can starve, repairs cost boards, and movement is local', () => {
  const p = N.replay({ season: 0, seed: 0, moves: 'hhhhhh' });
  assert.match(N.ending(p), /^Ghost town/);
  assert.equal(N.step(p, 0, 0, 'h'), null);
  assert.equal(N.step(N.init(), 0, 0, 'm'), null);
  assert.equal(N.step(N.init(), 0, 0, 'b'), null);
  const s = { ...N.init(), hp: [0, 3, 3, 3] };
  assert.equal(N.step(s, 0, 1, 'a'), null);
  const q = N.step(s, 0, 1, 'b');
  assert.equal(q.wood, 1);
  assert.equal(q.hp[0], 2);
  assert.ok(!M.valid('npc', { ...M.start.npc(), moves: '?' }));
  assert.equal(N.replay({ ...M.start.npc(), moves: 'm' }), null);
});
