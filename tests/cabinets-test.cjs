// Run the actual game entry points with a minimal stand-in for the shared play page.
// Browser checks still cover layout and pointer capture.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const A = (global.Arcade = require('../arcade/pass.js'));
const M = (global.Cabinets = require('../arcade/models.js'));
M.coast = require('../arcade/coast.js');
const noop = () => {};
global.document = { addEventListener: noop, hidden: false, getElementById: noop };
global.window = { addEventListener: noop };
function element(tag, parent, textContent = '') {
  const result = {
    tag,
    textContent,
    children: [],
    style: {},
    classList: { toggle: noop, add: noop, remove: noop },
    setAttribute(k, v) {
      this[k] = String(v);
    },
    append(...items) {
      this.children.push(...items);
    },
    replaceChildren(...items) {
      this.children = items;
    },
    click() {
      if (!this.disabled) this.onclick?.();
    },
  };
  if (parent) parent.append(result);
  return result;
}
function cabinet(g, s = M.start[g.id]?.() || {}, bindings = {}, frames = [], surfaces = []) {
  const keys = element('div'),
    stage = element('div');
  const ctx = {
    beginPath: noop,
    closePath: noop,
    moveTo: noop,
    lineTo: noop,
    fill: noop,
    drawImage: noop,
    ellipse: noop,
    stroke: noop,
    arc: noop,
    save: noop,
    restore: noop,
    rotate: noop,
    scale: noop,
    translate: noop,
    putImageData: noop,
    createImageData: (w, h) => ({ data: new Uint8ClampedArray(w * h * 4) }),
    createLinearGradient: () => ({ addColorStop: noop }),
  };
  const u = {
    g,
    id: g.id,
    color: g.color,
    s,
    keys,
    stage,
    el: element,
    guide: (message) => (u.guideText = message),
    hotkeys: (map) => Object.assign(bindings, map),
    say: (msg) => (u.message = msg),
    loop: (f) => frames.push(f),
    fmt: String,
    metrics: (...items) => (u.values = Object.fromEntries(items)),
    score: (n) => {
      assert.ok(Number.isFinite(n), g.name);
      if (M.start[g.id]) assert.ok(M.valid(g.id, s), g.name + ' save');
    },
    button: (label, fn, parent = keys) => {
      const b = element('button', parent, label);
      b.onclick = fn;
      return b;
    },
    canvas: () => ({
      c: (surfaces[surfaces.length] = element('canvas', stage)),
      ctx,
      point: (e) => e,
      rect: noop,
      dot: noop,
      bg: noop,
      line: noop,
      text: (value) => assert.doesNotMatch(String(value), /\b(?:undefined|NaN)\b/, g.name + ' display'),
    }),
  };
  require('../arcade/packs/' + g.pack + '.js')[g.id](u);
  for (let i = 0; i < 8; i++) for (const frame of frames) frame(0.05, 3000 + i * 50);
  assert.ok(u.guideText, g.id + ' instructions');
  assert.ok(u.values, g.id + ' metrics');
  function flatten(el) {
    return el.hidden ? [] : [el, ...el.children.flatMap(flatten)];
  }
  return (label) => {
    const b = [...flatten(stage), ...flatten(keys)].find(
      (el) => el.tag === 'button' && el.textContent === label,
    );
    assert.ok(b && !b.disabled, label);
    b.click();
    if (g.id === 'museum' || g.id === 'aquarium' || g.id === 'tower')
      for (const frame of frames) frame(0.05, 3500);
  };
}
for (const g of A.games.filter((g) => g.pack)) test('start and render ' + g.name, () => cabinet(g));
test('ten courier sites have gold landings through flight controls with mid-flight restores', () => {
  const C = require('../arcade/packs/crater.js');
  const plans = [
    '0000000000001111111100',
    '3333001140222200011111',
    '2222200005130333511454',
    '5555300000000140220222111',
    '2222220200503155541',
    '3333555010100105202020220000511111',
    '44423000011301033333303011151',
    '222222330002101141111',
    '5555550030000300003402022230115111',
    '444442000002001012101330303320011411',
  ];
  let s = M.start.crater();
  const keys = {},
    frames = [];
  let click = cabinet(A.get('crater'), s, keys, frames);
  for (const [i, p] of plans.entries()) {
    const t = C.stageFor(i);
    let a = t.start;
    for (const [j, c] of [...p].entries()) {
      const expected = C.project(t, a, +c, 1)[1];
      keys[+c + 1]();
      keys.x();
      assert.equal(s.logs[i], p.slice(0, j + 1));
      a = C.replay(t, s.logs[i]).at(-1);
      assert.deepEqual(a, expected);
      if (j === 5) {
        s = JSON.parse(JSON.stringify(s));
        click = cabinet(A.get('crater'), s, keys, frames);
      }
    }
    assert.equal(a.status, 'landed', t.name);
    assert.ok(C.reserve(a) >= C.gold[i]);
    assert.equal(s.best[i], C.reserve(a) + 1);
    const before = JSON.stringify(s);
    click('Replay');
    keys.r();
    keys.z();
    keys.x();
    for (let frame = 0; frame < 200; frame++) frames.at(-1)(0.08);
    assert.equal(JSON.stringify(s), before);
    click('Undo');
    assert.equal(s.logs[i], p.slice(0, -1));
    keys.x();
    assert.equal(JSON.stringify(s), before);
    if (i < 9) click('Site ›');
  }
});
test('courier landing distinguishes a skid, missed pad, impact, boundary and timeout', () => {
  const C = require('../arcade/packs/crater.js'),
    t = C.stageFor(0);
  const arrive = (patch) => C.advance(t, { ...t.start, y: t.alt - 13, vy: 12, ...patch }, 0).status;
  assert.equal(arrive({ vx: 17.1 }), 'drift');
  assert.equal(arrive({ vx: 16.9 }), 'landed');
  assert.equal(arrive({ y: 409, x: 312 }), 'rock');
  assert.equal(arrive({ vy: 28 }), 'impact');
  assert.equal(arrive({ y: 120, x: 10 }), 'boundary');
  assert.equal(arrive({ y: 125, tick: 1799 }), 'timeout');
});
test('courier engine applies only the available fuel and winds still accelerate the craft', () => {
  const C = require('../arcade/packs/crater.js'),
    t = C.stageFor(4);
  const dry = { ...t.start, fuel: 0 };
  assert.deepEqual(C.burn(t, dry, 5), C.burn(t, dry, 0));
  const b = C.advance(t, { ...t.start, fuel: 37 / 120 }, 5);
  assert.equal(b.fuel, 0);
  assert.ok(Math.abs(b.vx - (10 + 35) / 60) < 1e-9);
  assert.ok(Math.abs(b.vy - (32 - 39) / 60) < 1e-9);
  const s = M.start.crater(),
    keys = {};
  cabinet(A.get('crater'), s, keys);
  keys.t();
  keys.t();
  keys.x();
  assert.equal(s.logs[0], '0000');
  keys.z();
  assert.equal(s.logs[0], '000');
  s.logs[0] = '6';
  assert.equal(M.valid('crater', s), false);
});
test('rainkeeper controls reach four endings with all items, clues and a reload during each puzzle', () => {
  let s = M.start.attic();
  const keys = {},
    surfaces = [];
  let click;
  function restore() {
    s = JSON.parse(JSON.stringify(s));
    click = cabinet(A.get('attic'), s, keys, [], surfaces);
  }
  function play(sequence) {
    for (const k of sequence) keys[{ '>': 'ArrowRight', '<': 'ArrowLeft', '!': 'Escape' }[k] || k]();
  }
  restore();
  surfaces[0].onpointerdown([122, 249]);
  play('23>123>13111111');
  restore();
  play('32222334>231312');
  restore();
  play('1113>1321');
  assert.equal(s.story.room, 4);
  assert.equal(s.story.journal, 255);
  assert.equal(s.story.bag, 63);
  for (let i = 0; i < 2; i++) surfaces.at(-1).onpointerdown([85, 88]);
  restore();
  play('122244');
  assert.deepEqual(s.story.valves, [0, 0, 0, 0]);
  for (const [i, ending] of ['414', '424', '434', '<3>3434'].entries()) {
    play(ending);
    assert.equal(s.story.end, i);
    restore();
    assert.equal(s.endings, (2 << i) - 1);
    click('Journal');
    click('Close journal');
    click('Rewind');
    assert.equal(s.story.end, -1);
  }
  assert.equal(s.story.bag, 127);
  click('New story');
  click('Confirm new story');
  assert.equal(s.endings, 15);
  assert.deepEqual(s.story, M.start.attic().story);
});
test('rainkeeper locks, wrong tunes, inaccessible tools and jammed pipes cannot skip puzzles', () => {
  const K = require('../arcade/packs/attic.js');
  let a = K.initial();
  const play = (str) => {
    for (const k of str.split(' ')) a = K.action(a, k).a;
  };
  play('r4 0b r1 1a r2 2a');
  assert.equal(a.room, 1);
  assert.equal(a.bag, 0);
  play('r0 0a 0b r1 1a r2 check r3');
  assert.equal(a.room, 2);
  play('d0 d0 d0 d0 d0 d0 d1 d1 d1 d1 d2 d2 check r3 3b m0 m0 m0 m0 m0 m0 r4');
  assert.equal(a.room, 3);
  assert.equal(a.song, '');
  play('m2 m0 m1 m0 m0 m2 r4 4a 4a o1 release');
  assert.equal(a.room, 4);
  assert.equal(a.end, -1);
  assert.equal(a.flags & 16, 0);
  play('o0 release');
  assert.equal(a.end, 0);
  const s = M.start.attic();
  s.story.song = '222222';
  assert.equal(M.valid('attic', s), false);
});
test('every valve arrangement can recover by turning each dial from top to bottom', () => {
  const K = require('../arcade/packs/attic.js');
  for (let j = 0; j < 256; j++) {
    let a = {
      ...K.initial(),
      room: 4,
      bag: 32,
      journal: 64,
      valves: [0, 1, 2, 3].map((i) => (j >> (i * 2)) & 3),
    };
    for (let i = 0; i < 4; i++) for (let n = 0; n < 3 && a.valves[i]; n++) a = K.action(a, 'v' + i).a;
    assert.ok(a.valves.every((n) => !n));
  }
});
test('Magnet League awards gold on all ten rinks using pointer aim, keys and both playback speeds', () => {
  const R = require('../arcade/packs/rink.js');
  let s = M.start.rink();
  const keys = {},
    frames = [],
    surfaces = [];
  cabinet(A.get('rink'), s, keys, frames, surfaces);
  for (const [i, [a, p, d]] of R.solutions.entries()) {
    let theta = (a * Math.PI) / 180;
    surfaces.at(-1).onpointerdown([84 + 60 * Math.cos(theta), 210 + 60 * Math.sin(theta)]);
    for (let j = 0; j < Math.abs(p - 6); j++) keys[p > 6 ? 'ArrowRight' : 'ArrowLeft']();
    for (let j = 0; j < d; j++) keys.d();
    assert.deepEqual(s.aim[i], [a, p, d]);
    keys.h();
    keys.t();
    keys.x();
    if (i % 2) keys.f();
    else for (let j = 0; j < 90; j++) frames.at(-1)(0.08);
    assert.equal(s.gold, (2 << i) - 1);
    assert.equal(s.won, s.gold);
    assert.equal(s.best[i], R.simulate(i, a, p, d).score);
    s = JSON.parse(JSON.stringify(s));
    cabinet(A.get('rink'), s, keys, frames, surfaces);
    if (i < 9) keys.n();
  }
});
test('Magnet League local rounds wrap, reject copied shots and resume without changing solo medals', () => {
  const R = require('../arcade/packs/rink.js'),
    keys = {};
  let s = M.start.rink();
  s.page = 9;
  let click = cabinet(A.get('rink'), s, keys);
  click('Local match');
  const totals = [0, 0];
  for (let j = 0; j < 6; j++) {
    if (j % 2) {
      keys.x();
      keys.f();
      assert.equal(s.match.shots.length, j);
      keys.ArrowUp();
    }
    keys.x();
    keys.f();
    keys.f();
    assert.equal(s.match.shots.length, j + 1);
    assert.deepEqual(s.match.aim, [0, 6, 0]);
    totals[j % 2] += R.simulate((9 + Math.floor(j / 2)) % 10, j % 2 ? -2 : 0, 6, 0).score;
    assert.deepEqual(R.standings(s.match), totals);
    if (!j) {
      click('New match');
      assert.equal(s.match.shots.length, 1);
      click('Next shot');
    }
    s = JSON.parse(JSON.stringify(s));
    click = cabinet(A.get('rink'), s, keys);
  }
  keys.x();
  keys.f();
  assert.equal(s.match.shots.length, 6);
  assert.equal(s.won, 0);
  assert.equal(s.gold, 0);
  click('Solo');
  keys.b();
  click('Local match');
  assert.equal(s.match.home, 9);
  click('New match');
  assert.equal(s.match.home, 8);
  assert.deepEqual(s.match.shots, []);
});
test('Magnet League gate markers use the same clock as the puck and reject invalid saves', () => {
  const R = require('../arcade/packs/rink.js');
  for (const [i, shot] of R.solutions.entries()) {
    const f = R.simulate(i, ...shot);
    for (const [x, y] of f.path) assert.ok(x >= 36 && x <= 700 && y >= 48 && y <= 372);
    for (const [j, h] of f.crossings.entries())
      assert.ok(Math.abs(h.y - h.delta - R.gateY(R.arenas[i][1][j], h.n / 120 + shot[2] / 4)) < 1e-8);
  }
  const s = M.start.rink();
  for (const shot of [[1, 6, 1], [70, 6, 0], [0, 11, 2], [0, 0, 0], [0, 2, 8], null]) {
    s.match.shots = [shot];
    assert.equal(M.valid('rink', s), false);
  }
  s.match.shots = [];
  s.gold = 1;
  assert.equal(M.valid('rink', s), false);
});
test('The Velvet Job has ten clean escape routes and ten optional crowns through the play controls', () => {
  const V = require('../arcade/packs/velvet.js'),
    keys = {},
    surfaces = [];
  let s = M.start.velvet(),
    click = cabinet(A.get('velvet'), s, keys, [], surfaces);
  for (const [i, h] of V.halls.entries()) {
    for (const all of [false, true]) {
      const plan = V.solve(h, V.start(h), all);
      assert.ok(plan, h.title);
      assert.equal(
        plan.length,
        (all ? [17, 30, 33, 40, 33, 33, 23, 23, 33, 33] : [13, 20, 21, 20, 15, 25, 17, 18, 24, 21])[i],
      );
      for (const [j, c] of [...plan].entries()) {
        if (c.toUpperCase() === c) keys.x();
        keys[
          { u: 'ArrowUp', d: 'ArrowDown', r: 'ArrowRight', l: 'ArrowLeft', w: 'w' }[c.toLowerCase()]
        ]();
        assert.equal(s.logs[i], plan.slice(0, j + 1));
        if (j === 6) {
          s = JSON.parse(JSON.stringify(s));
          click = cabinet(A.get('velvet'), s, keys, [], surfaces);
        }
      }
      assert.equal(V.replay(h, s.logs[i]).status, 'out');
      if (!all) {
        assert.equal(s.best[i], plan.length);
        assert.equal(s.crown[i], 0);
        click('Retry');
      } else {
        assert.equal(s.crown[i], plan.length);
        assert.ok(s.best[i] < plan.length);
        keys.n();
      }
    }
  }
});
test('Patrol forecasts never cross walls, collide or step off the map, even at closing time', () => {
  const V = require('../arcade/packs/velvet.js');
  for (const h of V.halls) {
    assert.equal(h.board.length, 63);
    assert.ok(!h.scan(0).watch.has(h.start));
    for (let t = 0; t < 80; t++) {
      const cur = h.scan(t),
        next = h.scan(t + 1);
      assert.equal(new Set(cur.patrol).size, cur.patrol.length);
      cur.patrol.forEach((q, i) => {
        assert.ok(h.floor(q));
        assert.equal(V.neighbour(q, cur.look[i]), next.patrol[i]);
      });
      for (const p of cur.watch) assert.ok(h.floor(p));
    }
  }
  const h = V.halls[0];
  assert.equal(V.replay(h, 'w'.repeat(80)).status, 'late');
  const a = { ...V.start(h), q: h.scan(1).patrol[0], power: 1 };
  assert.equal(V.move(h, a, 'U').status, 'guard');
  assert.equal(V.move(h, a, 'W').status, 'guard');
});
test('The Velvet Job supports undo after alarm, pointer waits, mid-hall hints, safe retries and save validation', () => {
  const V = require('../arcade/packs/velvet.js'),
    s = M.start.velvet(),
    keys = {},
    surfaces = [];
  const click = cabinet(A.get('velvet'), s, keys, [], surfaces);
  const tap = surfaces[0].onpointerdown;
  tap([44, 267]);
  assert.equal(s.logs[0], 'w');
  keys.z();
  keys.ArrowLeft();
  assert.equal(s.logs[0], '');
  for (let i = 0; i < 6; i++) keys.ArrowRight();
  assert.equal(V.replay(V.halls[0], s.logs[0]).status, 'light');
  keys.z();
  keys.h();
  keys.r();
  assert.equal(s.logs[0], 'rrrrr');
  click('Confirm retry');
  assert.equal(s.logs[0], '');
  keys.n();
  keys.n();
  keys.ArrowRight();
  keys.ArrowRight();
  keys.ArrowRight();
  keys.h();
  keys.ArrowDown();
  assert.equal(s.logs[2], 'rrrD');
  keys.z();
  keys.ArrowDown();
  assert.equal(V.replay(V.halls[2], s.logs[2]).status, 'light');
  for (const log of ['w'.repeat(81), '?', 'Q', false]) {
    s.logs[2] = log;
    assert.equal(M.valid('velvet', s), false);
  }
  s.logs[2] = '';
  s.crown[0] = 1;
  assert.equal(M.valid('velvet', s), false);
});
test('Clockwork Koi reaches gold in twelve ponds with pointer joints, previews and saved poses', () => {
  const K = require('../arcade/packs/koi.js'),
    keys = {},
    frames = [],
    surfaces = [];
  let s = M.start.koi();
  cabinet(A.get('koi'), s, keys, frames, surfaces);
  for (const [i, p] of K.ponds.entries()) {
    const solution = K.route(p, p.body);
    assert.equal(solution.length, p.par);
    assert.ok(!K.goal(p, p.body));
    const pt = (q) => [56 + 76 * (q % 7), 74 + 76 * Math.floor(q / 7)];
    for (const [j, c] of [...solution].entries()) {
      const { b } = K.replay(p, s.paths[i]),
        [k, right, front] = K.decode(c),
        tap = surfaces.at(-1).onpointerdown;
      tap(pt(front ? b[0] : b.at(-1)));
      tap(pt(b[k]));
      keys.p();
      assert.equal(s.paths[i].length, j);
      keys[right ? 'ArrowRight' : 'ArrowLeft']();
      assert.equal(s.paths[i], solution.slice(0, j + 1));
      for (let t = 0; t < 5; t++) frames.at(-1)(0.05);
      s = JSON.parse(JSON.stringify(s));
      cabinet(A.get('koi'), s, keys, frames, surfaces);
    }
    assert.equal(s.best[i], p.par);
    keys.p();
    keys.ArrowRight();
    assert.equal(s.paths[i], solution);
    keys.n();
  }
});
test('Koi rotations clear rocks, preserve link length, reverse exactly and respect fixed heads', () => {
  const K = require('../arcade/packs/koi.js');
  for (const p of K.ponds) {
    const sol = K.route(p, p.body);
    for (let j = 0; j <= p.par; j++) {
      const { b } = K.replay(p, sol.slice(0, j));
      for (let k = 1; k < b.length - 1; k++)
        for (const right of [false, true])
          for (const front of [true, false]) {
            const dest = K.bend(p, b, k, right, front);
            if (front && !p.free) assert.equal(dest, null);
            if (!dest) continue;
            assert.equal(dest[k], b[k]);
            assert.equal(new Set(dest).size, b.length);
            assert.deepEqual(K.bend(p, dest, k, !right, front), b);
            dest.forEach((q, i) => {
              assert.ok(q >= 0 && q < 49 && !p.reef.has(q));
              if (i)
                assert.equal(
                  Math.abs((q % 7) - (dest[i - 1] % 7)) +
                    Math.abs(Math.floor(q / 7) - Math.floor(dest[i - 1] / 7)),
                  1,
                );
            });
          }
    }
  }
});
test('Clockwork Koi handles a blocked preview, hint, undo, rewind and malformed imports', () => {
  const s = M.start.koi(),
    keys = {};
  s.page = 4;
  const click = cabinet(A.get('koi'), s, keys);
  keys[1]();
  keys.p();
  keys.ArrowLeft();
  assert.equal(s.paths[4], '');
  keys.h();
  keys.ArrowLeft();
  assert.equal(s.paths[4], 'g');
  click('Rewind');
  assert.equal(s.paths[4], 'g');
  click('Confirm rewind');
  assert.equal(s.paths[4], '');
  keys.h();
  keys.ArrowLeft();
  keys.h();
  keys.ArrowLeft();
  assert.equal(s.best[4], 2);
  keys.z();
  assert.equal(s.paths[4], 'g');
  assert.equal(s.best[4], 2);
  for (const bad of [null, 'a'.repeat(151), 'u', '&']) {
    s.paths[4] = bad;
    assert.equal(M.valid('koi', s), false);
  }
});
test('Skyline Auction wins all 24 deals with finite scores, spent cards and resumable bidding', () => {
  const B = require('../arcade/packs/bids.js'),
    keys = {},
    surfaces = [];
  const plans = [
    '940ad8c',
    'bc06938',
    '948c03d',
    '08956b3',
    '10c9436',
    '05268a4',
    'a694715',
    '59ab016',
    'a0b152d',
    '024c386',
    '21c03db',
    '179cabd',
    'ab01cd9',
    '01256b3',
    '8237c46',
    '3487c62',
    'c02683b',
    '0859a4d',
    '7382cb6',
    '7b859a6',
    '2a748cd',
    '7a41596',
    '30c6124',
    '09d14ac',
  ];
  let s = M.start.bids();
  cabinet(A.get('bids'), s, keys, [], surfaces);
  for (const [i, plan] of plans.entries()) {
    const city = Math.floor(i / 3),
      deal = i % 3;
    assert.equal(s.page, city);
    assert.equal(s.deal, deal);
    let r = B.opening(city, deal);
    for (const [j, c] of [...plan].entries()) {
      const n = parseInt(c, 16),
        k = +(n >= 7),
        v = n % 7,
        proj = B.projection(r),
        forecast = B.rival(r);
      assert.ok(forecast.bid >= forecast.min && forecast.bid <= forecast.max);
      surfaces.at(-1).onpointerdown([80 + k * 340, 303]);
      keys[v]();
      keys.x();
      assert.equal(s.logs[i], plan.slice(0, j + 1));
      const before = r;
      r = B.play(r, k, v);
      assert.equal(B.result(r) - B.result(before), proj[0][r.last.ours] - proj[1][1 - r.last.ours]);
      assert.equal(B.play(r, k, v), null);
      assert.ok(!r.other.includes(forecast.bid));
      if (j === 3) {
        s = JSON.parse(JSON.stringify(s));
        cabinet(A.get('bids'), s, keys, [], surfaces);
        keys.s();
        keys.s();
      }
    }
    assert.equal(B.result(r), s.best[i]);
    assert.ok(s.best[i] > 0);
    assert.equal(r.hand.length, 0);
    keys.x();
    assert.equal(s.logs[i], plan);
    keys.d();
    if (deal === 2) keys.ArrowRight();
  }
});
test('Auction tie priority alternates and split picks spend cards without a contest', () => {
  const B = require('../arcade/packs/bids.js'),
    s = B.opening(0),
    r = B.rival(s),
    one = B.play(s, r.pick, r.bid);
  assert.equal(one.last.ours, r.pick);
  assert.equal(one.tie, false);
  const two = B.rival(one),
    t = B.play(one, two.pick, two.bid);
  assert.equal(t.last.ours, 1 - two.pick);
  assert.equal(t.tie, true);
  const split = B.play(s, 1 - r.pick, 0);
  assert.equal(split.last.split, true);
  assert.equal(split.last.ours, 1 - r.pick);
  assert.equal(split.hand.length, 6);
  const keys = {},
    v = M.start.bids();
  cabinet(A.get('bids'), v, keys);
  keys.x();
  assert.equal(v.logs[0], '');
  keys.b();
  keys[2]();
  keys.x();
  keys.z();
  assert.equal(v.logs[0], '');
  for (const log of ['07', '11', 'f', '12345678', 25]) {
    v.logs[0] = log;
    assert.equal(M.valid('bids', v), false);
  }
});
test('All eight skyline bonuses count only the correct neighbours, sets and record heights', () => {
  const B = require('../arcade/packs/bids.js');
  const r = [0, 5, 0, 11, 3, 4, 9];
  assert.deepEqual(B.tally(0, r).detail, [15, 12, 6, 6]);
  assert.deepEqual(
    B.districts.map((_, i) => B.tally(i, r).detail[3]),
    [6, 8, 6, 10, 4, 10, 12, 10],
  );
});
test('All ten Midnight Griddle shifts reach gold through timed pan inputs and resume in mid-service', () => {
  const G = require('../arcade/packs/griddle.js'),
    frames = [],
    surfaces = [],
    keys = {};
  let s = M.start.griddle();
  cabinet(A.get('griddle'), s, keys, frames, surfaces);
  for (let i = 0; i < 10; i++) {
    const a = G.kitchen(i);
    keys.x();
    let cd = 0;
    for (let t = 1; t <= 1800 && !G.done(a); t++) {
      frames.at(-1)(G.tick);
      G.advance(a, G.tick);
      cd--;
      const ready = [0, 1, 2]
        .filter((j) => G.status(a, j) === 'gold')
        .sort((x, y) => a.pans[y].elapsed - G.target(a, y) - a.pans[x].elapsed + G.target(a, x));
      if (cd <= 0 && ready.length) {
        const j = ready[0];
        if (t % 2) keys[j + 1]();
        else surfaces.at(-1).onpointerdown([115 + 230 * j, 200]);
        assert.equal(s.runs[i].hits.at(-1), t * 3 + j);
        G.resolve(a, j, true);
        cd = 5;
      }
      if (t === 79) {
        keys.p();
        frames.at(-1)(0.05);
        keys.s();
        assert.equal(s.runs[i].slow, false);
        s = JSON.parse(JSON.stringify(s));
        cabinet(A.get('griddle'), s, keys, frames, surfaces);
        assert.deepEqual(G.restore(i, s.runs[i]), a);
        keys.x();
      }
    }
    assert.equal(a.perfect, a.total);
    assert.equal(s.medals[i], 3);
    assert.equal(s.streak[i], a.total);
    assert.deepEqual(G.restore(i, s.runs[i]), a);
    keys.n();
  }
});
test('Practice halves the clock and earns no medal even with a perfect breakfast', () => {
  const G = require('../arcade/packs/griddle.js'),
    keys = {},
    frames = [],
    s = M.start.griddle();
  const click = cabinet(A.get('griddle'), s, keys, frames);
  click('Practice');
  click('Open diner');
  const tick = (n) => {
    for (let j = 0; j < n * 2; j++) frames[0](0.05);
  };
  tick(60);
  assert.equal(s.runs[0].t, 60);
  click('1 · ★Flip');
  tick(45);
  click('1 · ★Serve');
  tick(88);
  keys[1]();
  tick(45);
  keys[1]();
  assert.equal(G.restore(0, s.runs[0]).perfect, 2);
  assert.equal(s.medals[0], 0);
  assert.equal(s.streak[0], 0);
  click('Normal speed');
  assert.equal(s.runs[0].t, 0);
});
test('Griddle prevents double taps, pauses on blur, burns idle tickets and rejects malformed timing data', () => {
  const G = require('../arcade/packs/griddle.js'),
    keys = {},
    frames = [],
    s = M.start.griddle(),
    old = window.addEventListener;
  let blur;
  window.addEventListener = (name, fn) => {
    if (name === 'blur') blur = fn;
  };
  try {
    cabinet(A.get('griddle'), s, keys, frames);
  } finally {
    window.addEventListener = old;
  }
  keys.x();
  for (let j = 0; j < 60; j++) frames[0](0.05);
  keys[1]();
  keys[1]();
  assert.deepEqual(s.runs[0].hits, [180]);
  blur();
  for (let j = 0; j < 10; j++) frames[0](0.05);
  assert.equal(s.runs[0].t, 60);
  keys.x();
  for (let j = 0; j < 240; j++) frames[0](0.05);
  const a = G.restore(0, s.runs[0]);
  assert.ok(G.done(a));
  assert.equal(a.served, 0);
  assert.equal(s.medals[0], 0);
  for (const list of [[4, 2], [-1], [1.3], [99999], Array(91).fill(1)]) {
    s.runs[0].hits = list;
    assert.equal(M.valid('griddle', s), false);
  }
});
test('Every Moth Dictionary page has exactly one reading, including all ink stains', () => {
  const D = require('../arcade/packs/moth.js');
  for (const [i, entry] of D.pages.entries()) {
    const p = D.chapter(i),
      solutions = [];
    function attempt(a) {
      if (a.length === p.size) {
        if (p.notes.every((n) => n.cards.every((v) => v < 0 || n.signs.some((k) => a[k] === v))))
          solutions.push(a);
        return;
      }
      for (let v = 0; v < p.size; v++) if (!a.includes(v)) attempt([...a, v]);
    }
    attempt([]);
    assert.deepEqual(solutions, [p.answer]);
    assert.equal(D.sentence(p, p.answer).toLowerCase(), entry[1] + '.');
    assert.ok(D.check(p, p.answer).won);
  }
});
test('Translating through buttons preserves all twelve entries after swaps, undo, journal navigation and replay', () => {
  const D = require('../arcade/packs/moth.js'),
    keys = {},
    surfaces = [];
  let s = M.start.moth(),
    click = cabinet(A.get('moth'), s, keys, [], surfaces);
  for (let i = 0; i < 12; i++) {
    const p = D.chapter(i);
    click(p.words[p.answer[1]]);
    keys.x();
    keys.z();
    assert.equal(s.entries[i].map, '0'.repeat(p.size));
    for (let j = 0; j < p.size; j++) {
      surfaces.at(-1).onpointerdown([152 + 81 * p.line.indexOf(j), 432]);
      click(p.words[p.answer[j]]);
      if (j === 1) {
        s = JSON.parse(JSON.stringify(s));
        click = cabinet(A.get('moth'), s, keys, [], surfaces);
      }
    }
    assert.equal(s.medals[i], 2);
    click('Replay');
    assert.equal(s.medals[i], 2);
    keys.ArrowRight();
  }
  click('Journal');
  keys.ArrowLeft();
  assert.equal(s.page, 10);
  surfaces.at(-1).onpointerdown([101, 302]);
  assert.equal(s.page, 0);
  click('Field notes');
  assert.ok(s.medals.every((v) => v === 2));
});
test('Hints for stained strips, duplicate words and invalid Moth Dictionary imports', () => {
  const D = require('../arcade/packs/moth.js'),
    s = M.start.moth(),
    keys = {};
  s.page = 11;
  const p = D.chapter(11);
  cabinet(A.get('moth'), s, keys);
  const n = p.notes[0],
    a = Array(7).fill(-1),
    other = p.answer.filter((v) => !n.cards.includes(v));
  a[n.signs[0]] = other[0];
  a[n.signs[1]] = other[1];
  assert.ok(D.check(p, a).errors.includes(0));
  assert.deepEqual(D.assign([1, 0, 2], 0, 0), [0, 1, 2]);
  assert.deepEqual(D.assign([1, 0, 2], 0, 1), [-1, 0, 2]);
  for (let j = 0; j < p.size; j++) {
    const h = D.hint(
      p,
      [...s.entries[11].map].map((v) => +v - 1),
    );
    keys.h();
    keys['abcdefg'[p.answer[h.k]]]();
  }
  assert.equal(s.medals[11], 1);
  for (const map of ['123', '0500', '1122', '123x', 2]) {
    s.entries[0].map = map;
    assert.equal(M.valid('moth', s), false);
  }
});
test('Tack & Tide has ten fastest races via compass presses with mid-race saves and retained ghosts', () => {
  const G = require('../arcade/packs/regatta.js'),
    frames = [],
    surfaces = [],
    keys = {};
  let s = M.start.regatta();
  cabinet(A.get('regatta'), s, keys, frames, surfaces);
  for (let i = 0; i < 10; i++) {
    const p = G.chart(i),
      path = G.route(p);
    assert.equal(path.length, G.par[i]);
    for (const [j, c] of [...path].entries()) {
      const d = +c;
      const pt =
        d === 8
          ? [624, 221]
          : [624 + Math.sin((d * Math.PI) / 4) * 93, 221 - Math.cos((d * Math.PI) / 4) * 93];
      surfaces.at(-1).onpointerdown(pt);
      assert.equal(s.paths[i].length, j);
      keys.x();
      assert.equal(s.paths[i], path.slice(0, j + 1));
      for (let f = 0; f < 5; f++) frames.at(-1)(0.07);
      if (j === 4) {
        s = JSON.parse(JSON.stringify(s));
        cabinet(A.get('regatta'), s, keys, frames, surfaces);
      }
    }
    assert.equal(s.best[i], path);
    assert.equal(G.replay(p, path).mark, p.marks.length);
    keys.r();
    keys.g();
    keys.h();
    keys.x();
    assert.equal(s.paths[i], path[0]);
    keys.g();
    keys.z();
    assert.equal(s.best[i], path);
    keys.n();
  }
});
test('Tack & Tide honours wind, drifting waits, mid-leg buoys, momentum and island corners', () => {
  const G = require('../arcade/packs/regatta.js'),
    p = G.chart(0);
  assert.equal(G.sail(p, G.initial(p), 0), null);
  const b = G.sail(p, { ...G.initial(p), q: 71 }, 2);
  assert.equal(b.q, 73);
  const v = G.sail(p, b, 2);
  assert.equal(v.q, 76);
  assert.equal(v.momentum, true);
  const inland = { ...p, rocks: new Set([72, 61]) };
  assert.equal(G.shift(inland, 71, 1), -1);
  const q = G.chart(3),
    drift = G.replay(q, '60');
  assert.deepEqual(drift.track, [72, 62, 52, 53]);
  assert.equal(drift.carried, true);
  assert.equal(G.sail(q, drift, 8).q, 54);
  assert.equal(G.sail({ ...p, marks: [76, 1] }, G.initial(p), 2).mark, 1);
  assert.equal(G.sail({ ...p, marks: [76] }, G.initial(p), 2).q, 76);
  assert.equal(G.sail(p, { ...b, t: 99 }, 2), null);
});
test('Regatta rejects incomplete ghost records, never sails without a heading and confirms restart', () => {
  const s = M.start.regatta(),
    keys = {};
  s.best[0] = '111';
  const click = cabinet(A.get('regatta'), s, keys);
  assert.equal(s.best[0], '');
  keys.x();
  keys[8]();
  keys.x();
  assert.equal(s.paths[0], '');
  keys[9]();
  keys.x();
  click('Restart');
  assert.equal(s.paths[0], '1');
  click('Confirm restart');
  assert.equal(s.paths[0], '');
  for (const log of ['9', 'e', '1'.repeat(100), null]) {
    s.best[1] = log;
    assert.equal(M.valid('regatta', s), false);
  }
});
test('Print Run aligns all twelve posters with rotations, ink isolation, swipes and reloads', () => {
  const P = require('../arcade/packs/press.js'),
    keys = {},
    surfaces = [];
  let s = M.start.press();
  cabinet(A.get('press'), s, keys, [], surfaces);
  for (const [i, entry] of P.posters.entries()) {
    const p = P.design(i),
      moves = P.solution(p, p.initial);
    assert.ok(moves.length > 0, entry[0]);
    for (const [j, c] of [...moves].entries()) {
      const v = P.alphabet.indexOf(c),
        op = v % 6;
      if (j === 1) {
        s = JSON.parse(JSON.stringify(s));
        cabinet(A.get('press'), s, keys, [], surfaces);
      }
      keys[1 + Math.floor(v / 6)]();
      keys.i();
      if (op >= 4) keys[op === 4 ? 'e' : 'q']();
      else {
        const pad = surfaces.at(-1);
        pad.onpointerdown([512, 145]);
        pad.onpointerup([512 + [0, 40, 0, -40][op], 145 + [-40, 0, 40, 0][op]]);
      }
      assert.equal(s.paths[i], moves.slice(0, j + 1));
    }
    assert.equal(s.best[i], moves.length);
    assert.deepEqual(P.print(p.plates, P.replay(p, moves).poses), { grid: p.target, spill: 0 });
    keys.z();
    assert.equal(s.best[i], moves.length);
    keys.n();
  }
});
test('Studio mirrors, blends and restores custom art without awarding commission medals', () => {
  const keys = {},
    pads = [];
  let s = M.start.press(),
    click = cabinet(A.get('press'), s, keys, [], pads);
  click('Studio');
  click('Mirror');
  const tap = () => pads.at(-1).onpointerdown([205, 65]);
  tap();
  click('Rose');
  tap();
  click('Yellow');
  tap();
  assert.equal(s.canvases[0].slice(0, 8), '70000007');
  click('Clear');
  click('Clear');
  assert.equal(s.canvases[0], '0'.repeat(64));
  click('Undo');
  assert.equal(s.canvases[0].slice(0, 8), '70000007');
  click('Try puzzle');
  assert.equal(s.mode, 2);
  keys.e();
  s = JSON.parse(JSON.stringify(s));
  click = cabinet(A.get('press'), s, keys, [], pads);
  assert.equal(s.practice[0], 'e');
  click('Studio');
  click('Canvas 2 ›');
  tap();
  assert.equal(s.canvases[1].slice(0, 8), '10000001');
  click('Canvas 3 ›');
  click('Canvas 1 ›');
  click('Try puzzle');
  assert.equal(s.practice[0], 'e');
  keys.z();
  assert.equal(s.practice[0], '');
  assert.ok(s.best.every((x) => !x));
});
test('Ink masks mix by channel and invalid print data cannot load', () => {
  const P = require('../arcade/packs/press.js'),
    s = M.start.press();
  const cells = [[[0, 0]], [[0, 0]], [[0, 0]]],
    poses = [
      [0, 0, 0],
      [0, 0, 0],
      [0, 0, 0],
    ];
  for (let mask = 0; mask < 8; mask++) assert.equal(P.print(cells, poses, mask).grid[0], mask);
  assert.equal(P.shift([7, 0, 0], 1), null);
  let rotated = cells[0];
  for (let j = 0; j < 4; j++) rotated = P.project(rotated, [0, 0, 1]);
  assert.deepEqual(rotated, cells[0]);
  s.mode = 2;
  assert.equal(M.valid('press', s), false);
  s.canvases[0] = '7'.repeat(64);
  assert.ok(M.valid('press', s));
  s.practice[0] = 'r'.repeat(181);
  assert.equal(M.valid('press', s), false);
  s.practice[0] = '';
  s.canvases[1] = '9'.repeat(64);
  assert.equal(M.valid('press', s), false);
});
test('Bramble Crown wins all eight groves through the board with a reload and undo against each rival', () => {
  const B = require('../arcade/packs/bramble.js'),
    keys = {},
    surfaces = [],
    letters = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVW';
  const plans = [
    'imKPRiUNVAQWRQSRLMJhCFDEKJwxvw',
    'kTlnzNxvqrjSibjiqx',
    'RTbewzvyadbcpqwxDEKLRSQRJKCDvwophiov',
    'JPOmKDJoKOJMvwJvLESVURNGUNSULJKL',
    'VfAwBxWSBWABOPVTAVHIAmyFAyONAztOut',
    'vBywxcyxTUQTRS',
    'SLVfmkVWHIVStuVmHGABVTtsVUOVHOAH',
    'vxosQSoQacoapowbihpirkprwpvwJvKRJKCJ',
  ];
  let s = M.start.bramble();
  cabinet(A.get('bramble'), s, keys, [], surfaces);
  for (const [i, plan] of plans.entries()) {
    for (let j = 0; j < plan.length; j += 2) {
      const before = s.logs[i],
        tap = () => {
          for (const c of plan.slice(j, j + 2)) {
            const q = letters.indexOf(c);
            surfaces.at(-1).onpointerdown([53 + (q % 7) * 62, 67 + Math.floor(q / 7) * 62]);
          }
          keys.v();
          keys.x();
        };
      tap();
      assert.ok(s.logs[i].length > before.length);
      if (j === 2) {
        s = JSON.parse(JSON.stringify(s));
        cabinet(A.get('bramble'), s, keys, [], surfaces);
        keys.z();
        assert.equal(s.logs[i], before);
        tap();
      }
    }
    const final = B.replay(i, s.logs[i]);
    assert.equal(final.turn, 1);
    assert.equal(B.destinations(final).length, 0);
    assert.equal(s.won, (2 << i) - 1);
    keys.n();
  }
});
test('Local orchard games save separately, resume on Frost and never award solo wins', () => {
  const B = require('../arcade/packs/bramble.js'),
    keys = {},
    pads = [];
  let s = M.start.bramble();
  s.page = 7;
  let click = cabinet(A.get('bramble'), s, keys, [], pads);
  click('Local duel');
  keys.ArrowRight();
  keys.x();
  keys.ArrowRight();
  keys.x();
  keys.x();
  assert.equal(s.logs[15], 'RS');
  s = JSON.parse(JSON.stringify(s));
  click = cabinet(A.get('bramble'), s, keys, [], pads);
  assert.equal(B.replay(7, s.logs[15]).turn, 1);
  click('New game');
  assert.equal(s.logs[15], 'RS');
  click('Confirm reset');
  for (let j = 0; j < 48; j++) {
    const a = B.replay(7, s.logs[15]),
      m = B.pick(a, 0);
    if (!m) break;
    for (const q of m) pads.at(-1).onpointerdown([53 + (q % 7) * 62, 67 + Math.floor(q / 7) * 62]);
    keys.x();
  }
  assert.equal(B.destinations(B.replay(7, s.logs[15])).length, 0);
  click('Solo');
  assert.equal(s.logs[7], '');
  assert.equal(s.won, 0);
  keys.h();
  keys.x();
  assert.equal(s.logs[7].length, 4);
  click('Local duel');
  const old = s.logs[15];
  keys.z();
  assert.equal(s.logs[15], old.slice(0, -2));
});
test('Trees and gardeners block straight lines, planting back on the starting square is legal', () => {
  const B = require('../arcade/packs/bramble.js'),
    a = B.initial(7);
  assert.equal(B.plant(a, 36, 42), null);
  assert.equal(B.plant(a, 43, 45), null);
  assert.equal(B.plant(a, 43, 43), null);
  const b = B.plant(a, 43, 42);
  assert.ok(b.blocked.has(42));
  assert.ok(!a.blocked.has(42));
  assert.equal(B.steps(a, 4, 6).includes(6), false);
  const s = M.start.bramble();
  for (const v of ['a', 'XY', null, 'ab'.repeat(48)]) {
    s.logs[0] = v;
    assert.equal(M.valid('bramble', s), false);
  }
});
test('Ten Skyhook Express deliveries reach gold with pointer releases, frame controls and saved replays', () => {
  const G = require('../arcade/packs/skyhook.js'),
    plans = [
      [131],
      [137, 81],
      [136, 96],
      [144, 78, 81],
      [135, 90, 78],
      [148, 77, 84, 84],
      [127, 85, 82, 82],
      [140, 94, 65, 95, 74],
      [133, 68, 94, 86, 85],
      [142, 82, 87, 73, 96, 86],
    ];
  let s = M.start.skyhook();
  const keys = {},
    frames = [],
    surfaces = [];
  let click = cabinet(A.get('skyhook'), s, keys, frames, surfaces);
  for (const [i, plan] of plans.entries()) {
    for (const [j, t] of plan.entries()) {
      for (let k = 0; k < Math.floor(t / 10); k++) keys.ArrowUp();
      for (let k = 0; k < t % 10; k++) keys.ArrowRight();
      assert.equal(s.runs[i].wait, t);
      if (j === 0) {
        s = JSON.parse(JSON.stringify(s));
        click = cabinet(A.get('skyhook'), s, keys, frames, surfaces);
      }
      surfaces.at(-1).onpointerdown([220, 170]);
      for (let k = 0; k < 40; k++) frames.at(-1)(0.08);
      assert.deepEqual(s.runs[i].times, plan.slice(0, j + 1));
      assert.equal(s.runs[i].wait, 0);
    }
    assert.deepEqual(s.best[i], plan);
    const a = G.rebuild(i, plan);
    assert.equal(G.medal(a), 2);
    assert.equal(G.count(a), plan.length);
    const before = JSON.stringify(s);
    click('Replay best');
    for (let k = 0; k < 100; k++) frames.at(-1)(0.08);
    click('Return');
    assert.equal(JSON.stringify(s), before);
    keys.n();
  }
});
test('Skyhook Express predicts the full flight, enforces misses and bounds the swing timer', () => {
  const G = require('../arcade/packs/skyhook.js');
  for (let i = 0; i < 10; i++) {
    const a = G.start(i);
    for (let n = 0; n < 280; n++) {
      G.step(a);
      const [x, y, r] = a.hooks[0];
      assert.ok(Math.abs(Math.hypot(a.x - x, a.y - y) - r) < 1e-7);
      if (n % 11) continue;
      const b = { ...a };
      G.launch(b);
      const prediction = G.arc(a);
      while (b.mode === 'air') G.step(b);
      assert.deepEqual(prediction.b, b);
    }
  }
  const keys = {},
    frames = [],
    s = M.start.skyhook();
  cabinet(A.get('skyhook'), s, keys, frames);
  keys.x();
  frames[0](0.05);
  keys.x();
  for (let j = 0; j < 40; j++) frames[0](0.08);
  assert.equal(G.rebuild(0, s.runs[0].times).mode, 'out');
  keys.z();
  assert.equal(s.runs[0].times.length, 0);
  keys.x();
  for (let j = 0; j < 170; j++) frames[0](0.08);
  keys.p();
  frames[0](0.08);
  assert.equal(s.runs[0].wait, 1440);
});
test('A reload in the air keeps the landing, drops impossible ghosts and rejects malformed traces', () => {
  const s = M.start.skyhook(),
    keys = {};
  s.best[0] = [1];
  cabinet(A.get('skyhook'), s, keys);
  assert.deepEqual(s.best[0], []);
  for (let j = 0; j < 13; j++) keys.ArrowUp();
  keys.ArrowRight();
  keys.x();
  assert.deepEqual(s.best[0], []);
  cabinet(A.get('skyhook'), s, keys);
  assert.deepEqual(s.best[0], [131]);
  keys.z();
  assert.equal(s.runs[0].wait, 113);
  for (const times of [[-1], [1, 1], [1441], null, [0.5]]) {
    s.runs[0].times = times;
    assert.equal(M.valid('skyhook', s), false);
  }
});
test('beaver forecasts conserve all water and send odd fork remainders left', () => {
  const G = require('../arcade/packs/beaver.js'),
    sum = (row) => row.reduce((a, b) => a + b, 0);
  assert.deepEqual(
    G.flow({ source: [0, 0, 5, 0, 0], gates: [0, 0, 3, 0, 0] }, [0, 0, 0, 0, 0]).out,
    [0, 3, 0, 2, 0],
  );
  for (let i = 0; i < 10; i++) {
    const p = G.valley(i),
      empty = p.gates.map(() => 0),
      solution = G.solve(p, empty);
    assert.ok(G.report(p, solution).won);
    for (const board of [empty, solution, empty.map((_, j) => (j < p.budget ? 1 : 0))]) {
      const r = G.report(p, board);
      r.loss.forEach((n, y) =>
        assert.equal(sum(r.rows[y]), n + sum(r.rows[y + 1]) + sum(r.held.slice(y * 5, y * 5 + 5))),
      );
    }
  }
});
test('beaver builders can earn gold on all ten maps after reloading every dam and undo a release', () => {
  const G = require('../arcade/packs/beaver.js'),
    keys = {},
    surfaces = [],
    frames = [];
  let s = M.start.beaver();
  let click = cabinet(A.get('beaver'), s, keys, frames, surfaces);
  for (let i = 0; i < 10; i++) {
    const p = G.valley(i),
      b = G.solve(
        p,
        p.gates.map(() => 0),
      );
    for (const [j, d] of b.entries())
      if (d) {
        keys[d]();
        surfaces
          .at(-1)
          .onpointerdown([90 + (j % 5) * 112, 91 + (Math.floor(j / 5) * 354) / (p.gates.length / 5)]);
        s = JSON.parse(JSON.stringify(s));
        click = cabinet(A.get('beaver'), s, keys, frames, surfaces);
      }
    assert.equal(s.best[i], 0);
    keys.f();
    if (i % 2) keys.f();
    else for (let t = 0; t < 42; t++) frames.at(-1)(0.08);
    assert.equal(s.best[i], p.budget);
    assert.equal(s.finished[i], 1);
    keys.z();
    assert.equal(s.finished[i], 0);
    keys.h();
    keys.x();
    keys.f();
    keys.f();
    assert.equal(s.finished[i], 1);
    keys.n();
  }
  click('Rebuild');
  assert.equal(s.finished[9], 0);
  assert.equal(s.best.filter(Boolean).length, 10);
});
test('beaver inspection, dam limits, impossible plans, wrong turns and bad saves', () => {
  const G = require('../arcade/packs/beaver.js'),
    keys = {},
    s = M.start.beaver(),
    click = cabinet(A.get('beaver'), s, keys);
  keys.i();
  keys.x();
  assert.equal(s.logs[0], '');
  keys[2]();
  keys.x();
  keys.ArrowLeft();
  keys.x();
  assert.equal(s.logs[0].length, 1);
  assert.equal(G.solve(G.valley(0), G.replay(G.valley(0), s.logs[0]).board), null);
  keys.f();
  keys.n();
  keys.z();
  keys.f();
  assert.equal(s.page, 0);
  assert.equal(s.best[0], 0);
  keys.h();
  keys.x();
  keys.h();
  keys.x();
  keys.f();
  keys.f();
  assert.equal(s.best[0], 3);
  click('Rebuild');
  keys.x();
  click('Clear');
  assert.ok(s.logs[0]);
  click('Confirm clear');
  assert.equal(s.logs[0], '');
  for (const bad of ['x'.repeat(121), '!', null]) {
    s.logs[0] = bad;
    assert.equal(M.valid('beaver', s), false);
  }
});
test('all sixteen pantry orders reach exact gold with pointer controls, saved mid-order, then replayed', () => {
  const G = require('../arcade/packs/pantry.js'),
    keys = {},
    surfaces = [];
  let s = M.start.pantry();
  const boot = () => cabinet(A.get('pantry'), s, keys, [], surfaces);
  const tap = (x, y) => surfaces.at(-1).onpointerdown([x, y]);
  const gold = [43, 44, 46, 46, 42, 45, 41, 45, 40, 37, 42, 40, 42, 43, 43, 44];
  boot();
  for (let i = 0; i < 16; i++) {
    const p = G.market(i),
      plan = G.planner(p);
    let state = G.start(p);
    assert.equal(plan(state).value, gold[i]);
    for (let turn = 0; turn < 6; turn++) {
      const m = G.options(p, state).find((x) => x.code === plan(state).code);
      assert.notEqual(m.k, 3);
      for (const j of m.pair) tap(83 + 158 * j, 115);
      tap(180, 235 + m.k * 65);
      if (turn < 5) tap(83 + 158 * m.i, 115);
      keys.x();
      assert.equal(s.logs[i].at(-1), m.code);
      state = m.next;
      s = JSON.parse(JSON.stringify(s));
      boot();
    }
    assert.equal(s.best[i], gold[i]);
    keys.v();
    keys.v();
    keys.z();
    assert.equal(s.logs[i].length, 5);
    keys.h();
    keys.x();
    assert.equal(s.best[i], gold[i]);
    keys.r();
    assert.equal(s.logs[i], '');
    keys.n();
  }
  assert.deepEqual(s.best, gold);
});
test('pantry charm arithmetic, bonus chains, always available broth, and wild rolls', () => {
  const G = require('../arcade/packs/pantry.js');
  assert.equal(G.charm(1, '-2'), 5);
  assert.equal(G.charm(5, '+2'), 1);
  assert.equal(G.charm(5, 'flip'), 2);
  assert.equal(G.charm(5, 'keep'), 5);
  for (let seed = 0; seed < 40; seed++) {
    const p = G.market(16, seed);
    let state = G.start(p);
    while (state.turn < 6) {
      const moves = G.options(p, state),
        broth = moves.filter((m) => m.k === 3);
      assert.equal(broth.length, state.turn === 5 ? 6 : 12);
      for (const m of moves) {
        assert.ok(!m.pair.includes(m.i));
        assert.ok(m.next.carry > 0 && m.next.carry <= 6);
        assert.equal(m.bonus, state.last !== -1 && m.k !== state.last && m.k < 3 ? 2 : 0);
        if (m.k === 3) {
          assert.equal(m.gain, 1);
          assert.equal(m.next.last, -1);
        }
      }
      state = moves[0].next;
    }
  }
});
test('pantry mistakes, retry confirmation, practice and damaged saves preserve records', () => {
  const s = M.start.pantry(),
    keys = {},
    click = cabinet(A.get('pantry'), s, keys);
  keys[1]();
  keys.x();
  keys[1]();
  keys[2]();
  keys.x();
  assert.equal(s.logs[0], '');
  keys[1]();
  keys.f();
  keys.v();
  keys.x();
  assert.equal(s.logs[0], '');
  keys.v();
  keys.x();
  keys.r();
  assert.equal(s.logs[0].length, 1);
  click('Confirm retry');
  for (let t = 0; t < 6; t++) {
    keys[1]();
    keys[2]();
    keys.f();
    keys.x();
  }
  assert.equal(s.best[0], 0);
  click('Wild deal');
  assert.equal(s.page, 16);
  for (let t = 0; t < 6; t++) {
    keys.h();
    keys.x();
  }
  assert.equal(s.logs[16].length, 6);
  assert.equal(s.best.filter(Boolean).length, 0);
  s.logs[16] = 'ww';
  assert.equal(M.valid('pantry', s), false);
  s.logs[16] = 'AAAAAAA';
  assert.equal(M.valid('pantry', s), false);
  s.page = 0;
  s.logs[16] = '';
  s.logs[0] = 'Q';
  cabinet(A.get('pantry'), s, keys);
  assert.equal(s.logs[0], '');
});
test('sing all twelve charts using touch and keys across frame rates, resume mid-note and replay each recording', () => {
  const G = require('../arcade/packs/choir.js'),
    keys = {},
    frames = [],
    surfaces = [];
  let s = M.start.choir();
  const boot = () => cabinet(A.get('choir'), s, keys, frames, surfaces);
  let click = boot();
  for (let i = 0; i < 12; i++) {
    const song = G.chart(i),
      dt = 1 / [20, 30, 60][i % 3],
      target = song.notes.map((n) => String(n.pitch).repeat(n.len * 20)).join('');
    const advance = () => frames.at(-1)(dt);
    keys.x();
    let resumed = false;
    for (let f = 0; f < 4000 && s.runs[i].length < target.length; f++) {
      const n = s.runs[i].length;
      if (!resumed && n > 47) {
        keys.x();
        advance();
        assert.equal(s.runs[i].length, n);
        s = JSON.parse(JSON.stringify(s));
        click = boot();
        keys.x();
        resumed = true;
      }
      const v = Number(target[n]);
      if (i % 2) surfaces.at(-1).onpointerdown([215, 461 - 62 * v]);
      else keys[v]();
      advance();
    }
    assert.equal(s.runs[i].length, target.length);
    assert.equal(G.judge(song, s.records[i]).pct, 100);
    const saved = JSON.stringify(s);
    click('My best');
    for (let j = 0; j < 600; j++) frames.at(-1)(0.08);
    assert.equal(JSON.stringify(s), saved);
    click('Back to song');
    keys.n();
  }
  assert.equal(s.records.filter(Boolean).length, 12);
});
test('cloud choir demo and slow practice never replace a performance, even on reload', () => {
  const G = require('../arcade/packs/choir.js'),
    s = M.start.choir(),
    keys = {},
    frames = [];
  const click = cabinet(A.get('choir'), s, keys, frames);
  const run = () => {
    for (let i = 0; i < 600; i++) frames.at(-1)(0.08);
  };
  keys.d();
  run();
  assert.equal(s.runs[0], '');
  click('Back to song');
  keys.x();
  run();
  assert.equal(s.records[0], '');
  const original = s.runs[0];
  keys.p();
  keys.x();
  const target = G.chart(0)
    .notes.map((n) => String(n.pitch).repeat(n.len * 20))
    .join('');
  for (let i = 0; i < 1500 && !s.runs[12].endsWith(target); i++) {
    keys[target[s.runs[12].length] || 0]();
    frames.at(-1)(0.04);
  }
  assert.equal(G.judge(G.chart(0), s.runs[12]).pct, 100);
  assert.equal(s.records[0], '');
  assert.equal(s.runs[0], original);
  keys.p();
  keys.r();
  assert.equal(s.runs[0], '');
  assert.equal(s.runs[12].length, 640);
});
test('cloud choir demands rests and rejects out of range notes and partial replays', () => {
  const G = require('../arcade/packs/choir.js'),
    song = G.chart(2),
    s = M.start.choir();
  const target = song.notes.map((n) => String(n.pitch).repeat(n.len * 20)).join('');
  assert.ok(G.judge(song, target.replaceAll('0', '6')).pct < 100);
  for (let i = 0; i < 12; i++)
    for (let v = 0; v < 7; v++) assert.ok(G.judge(G.chart(i), String(v).repeat(1600)).pct < 75);
  for (const bad of ['0', '6'.repeat(641), '7'.repeat(640), false]) {
    s.records[0] = bad;
    assert.equal(M.valid('choir', s), false);
  }
});
test('choir silences a sustained pitch and pauses the run when scrolled away', () => {
  const oldAudio = global.AudioContext,
    oldObserver = global.IntersectionObserver,
    volume = [],
    freq = [];
  let visible,
    stops = 0;
  try {
    global.IntersectionObserver = class {
      constructor(cb) {
        visible = cb;
      }
      observe() {}
    };
    global.AudioContext = class {
      currentTime = 0;
      resume() {}
      createGain() {
        return {
          connect: noop,
          gain: { cancelScheduledValues: noop, setTargetAtTime: (v) => volume.push(v) },
        };
      }
      createOscillator() {
        return {
          connect: noop,
          start: noop,
          stop: () => stops++,
          frequency: { setTargetAtTime: (v) => freq.push(v) },
        };
      }
    };
    const keys = {},
      s = M.start.choir(),
      frames = [];
    cabinet(A.get('choir'), s, keys, frames);
    keys.m();
    keys.x();
    for (let i = 0; i < 25; i++) frames[0](0.08);
    assert.equal(freq.at(-1), 261.63);
    keys[0]();
    assert.equal(volume.at(-1), 0);
    keys[3]();
    assert.ok(volume.at(-1) > 0);
    visible([{ isIntersecting: false }]);
    assert.equal(volume.at(-1), 0);
    const prior = s.runs[0];
    assert.ok(prior.length);
    frames[0](0.08);
    assert.equal(prior, s.runs[0]);
    keys.m();
    assert.equal(stops, 1);
  } finally {
    if (oldAudio) global.AudioContext = oldAudio;
    else delete global.AudioContext;
    if (oldObserver) global.IntersectionObserver = oldObserver;
    else delete global.IntersectionObserver;
  }
});
test('silk checks crossings, tangencies and thorns, allowing shared endpoints', () => {
  const G = require('../arcade/packs/silk.js');
  assert.ok(G.cross(0, 16, 2, 14));
  assert.ok(!G.cross(0, 16, 0, 14));
  assert.ok(G.on(16, 0, 8));
  assert.ok(!G.on(16, 0, 24));
  const p = {
    edges: [
      [0, 1],
      [0, 2],
    ],
    thorns: [],
  };
  assert.equal(G.report(p, [0, 16, 2]).won, true);
  assert.deepEqual(G.report(p, [0, 16, 8]).snags, [[0, 1, 2]]);
  p.thorns = [8];
  assert.equal(G.report(p, [0, 16, 2]).won, false);
});
test('twelve silk webs have complete distance maps, attainable gold scores and resumable moves', () => {
  const G = require('../arcade/packs/silk.js'),
    keys = {},
    surfaces = [];
  let s = M.start.silk();
  const boot = () => cabinet(A.get('silk'), s, keys, [], surfaces);
  boot();
  for (let page = 0; page < 12; page++) {
    const p = G.level(page),
      r = G.routes(p);
    assert.equal(r.size, [120, 120, 720, 120, 120, 720, 720, 5040, 5040, 720, 5040, 5040][page]);
    assert.equal(r.par, [1, 2, 2, 2, 3, 3, 3, 4, 4, 4, 5, 5][page]);
    let at = p.start;
    for (let j = 0; j < r.par; j++) {
      const [i, v] = r.hint(at),
        peg = (x) => (p.pegs.indexOf(x) + 1) % 10;
      if (page % 2) {
        keys.h();
        keys.x();
      } else {
        keys[peg(at[i])]();
        keys[peg(v)]();
      }
      at = G.apply(p, at, i, v);
      assert.equal(r.distance(at), r.par - j - 1);
      s = JSON.parse(JSON.stringify(s));
      boot();
      assert.deepEqual(G.replay(p, s.logs[page]).at, at);
    }
    assert.equal(s.best[page], r.par);
    keys.z();
    assert.equal(s.logs[page].length, r.par - 1);
    keys.h();
    keys.x();
    keys.n();
  }
  assert.equal(s.best.filter(Boolean).length, 12);
});
test('silk drag preview and cancellation do not change saves, locked posts and trace are read-only', () => {
  const keys = {},
    s = M.start.silk(),
    surfaces = [];
  cabinet(A.get('silk'), s, keys, [], surfaces);
  const c = surfaces[0],
    pos = (v) => Object.assign([58 + (v % 7) * 94, 92 + Math.floor(v / 7) * 86], { pointerId: 1 });
  keys[1]();
  keys.i();
  keys[2]();
  keys[3]();
  keys.i();
  c.onpointerdown(pos(34));
  c.onpointermove(pos(32));
  c.onpointercancel();
  c.onpointerup(pos(32));
  assert.equal(s.logs[0], '');
  keys.Escape();
  c.onpointerdown(pos(34));
  c.onpointermove(pos(32));
  c.onpointerup(pos(32));
  assert.equal(s.best[0], 1);
  keys.r();
  assert.equal(s.logs[0], '');
  assert.equal(s.best[0], 1);
  s.logs[0] = '!';
  cabinet(A.get('silk'), s);
  assert.equal(s.logs[0], '');
  s.logs[0] = '?'.repeat(100);
  assert.equal(M.valid('silk', s), false);
});
test('all ten Gemblade Vaults have verified top scores and playable saved gold routes', () => {
  const G = require('../arcade/packs/vault.js'),
    keys = {},
    surfaces = [];
  let s = M.start.vault(),
    click;
  const boot = () => {
    click = cabinet(A.get('vault'), s, keys, [], surfaces);
  };
  boot();
  for (let i = 0; i < 10; i++) {
    const p = G.deal(i),
      plan = G.planner(p),
      max = [61, 63, 65, 50, 55, 52, 52, 57, 53, 53][i];
    let a = G.initial(p);
    function search(state) {
      if (!state.hp) return 0;
      if (state.room === 7) return state.hp + state.gold;
      let score = 0;
      for (const m of G.moves(p, state)) score = Math.max(score, search(m.next));
      return score;
    }
    assert.equal(search(a), max);
    assert.equal(plan(a).value, max);
    for (let j = 0; j < 14; j++) {
      const n = plan(a).i;
      if (i % 2) {
        keys.h();
        keys.x();
      } else {
        const c = surfaces.at(-1);
        c.onpointerdown([114 + n * 216, 230]);
        assert.equal(s.logs[i].length, j);
        c.onpointerdown([114 + n * 216, 230]);
      }
      a = G.moves(p, a).find((m) => m.i === n).next;
      s = JSON.parse(JSON.stringify(s));
      boot();
      assert.deepEqual(G.replay(p, s.logs[i]).at(-1), a);
    }
    assert.equal(G.value(a), max);
    assert.equal(s.best[i], s.logs[i]);
    keys.v();
    keys.v();
    keys.z();
    assert.equal(s.best[i].length, 14);
    keys.h();
    keys.x();
    click('Retry');
    assert.equal(s.logs[i], '');
    assert.equal(s.best[i].length, 14);
    keys.n();
  }
  assert.equal(s.best.filter(Boolean).length, 10);
});
test('gemblade damage, healing, forge, fatal traps and the mandatory crown', () => {
  const G = require('../arcade/packs/vault.js'),
    p = G.deal(0),
    a = G.initial(p);
  const [frost, ember, spring] = G.moves(p, a);
  assert.equal(frost.next.hp, 9);
  assert.equal(frost.next.blade, 2);
  assert.equal(ember.next.hp, 14);
  assert.equal(spring.next.hp, 14);
  const forge = G.moves(p, { ...a, room: 2 }).find((m) => m.kind === 5);
  assert.equal(forge.next.guard, 2);
  assert.equal(forge.next.blade, 1);
  const hit = G.moves(p, forge.next).find((m) => m.kind === 2);
  assert.equal(hit.block, 4);
  assert.equal(hit.next.guard, 0);
  const loss = G.moves(p, { ...a, hp: 2, room: 1 }).find((m) => m.kind === 4);
  assert.equal(loss.next.hp, 0);
  assert.deepEqual(G.moves(p, loss.next), []);
  const boss = p.rooms[6].findIndex((c) => c.boss);
  for (const m of G.moves(p, { ...a, room: 6 })) {
    const choices = G.moves(p, m.next);
    if (m.i === boss) assert.equal(choices.length, 2);
    else
      assert.deepEqual(
        choices.map((v) => v.i),
        [boss],
      );
  }
});
test('gemblade prevents duplicate picks, confirms resets, protects saved routes and keeps shuffle separate', () => {
  const G = require('../arcade/packs/vault.js'),
    s = M.start.vault(),
    keys = {};
  const click = cabinet(A.get('vault'), s, keys);
  keys.m();
  keys[1]();
  keys.x();
  assert.equal(s.logs[0], '');
  keys.m();
  keys[1]();
  keys.x();
  keys[1]();
  keys.x();
  assert.equal(s.logs[0], '0');
  keys.r();
  assert.equal(s.logs[0], '0');
  click('Confirm retry');
  assert.equal(s.logs[0], '');
  keys[2]();
  keys.x();
  click('Shuffle');
  assert.equal(s.page, 10);
  const p = G.deal(10, s.seed);
  assert.ok(G.planner(p)(G.initial(p)).value > 0);
  for (let i = 0; i < 14; i++) {
    keys.h();
    keys.x();
  }
  assert.equal(s.logs[10].length, 14);
  assert.equal(s.logs[0], '1');
  assert.equal(s.best.filter(Boolean).length, 0);
  for (const bad of ['00', '5', '010101010101010', null]) {
    s.logs[0] = bad;
    assert.equal(M.valid('vault', s), false);
  }
});
test('all ten Powder Dash courses can be skied under gold with a reload at the second flag and saved ghosts', () => {
  const G = require('../arcade/packs/piste.js'),
    keys = {},
    frames = [],
    surfaces = [];
  let s = M.start.piste();
  const boot = () => cabinet(A.get('piste'), s, keys, frames, surfaces);
  boot();
  for (let i = 0; i < 10; i++) {
    const p = G.slope(i);
    let a = G.start(),
      resumed = false,
      aim = null;
    keys[3]();
    keys.x();
    for (let j = 0; j < 650 && !G.result(p, a); j++) {
      if (a.gate === 2 && !resumed) {
        keys.x();
        s = JSON.parse(JSON.stringify(s));
        boot();
        keys.x();
        resumed = true;
        aim = null;
      }
      const x = p.gates[a.gate]?.x ?? a.x;
      if (aim !== x) {
        aim = x;
        surfaces.at(-1).onpointerdown([320 + 27 * x, 405]);
      }
      frames.at(-1)(1 / 30);
      if (s.runs[i].length > a.tick) a = G.step(p, a, +s.runs[i].at(-1));
    }
    assert.ok(G.qualified(p, a));
    assert.ok(G.result(p, a) <= p.gold);
    assert.equal(a.centers, p.gates.length);
    assert.equal(s.best[i], s.runs[i]);
    const before = JSON.stringify(s);
    keys.v();
    for (let j = 0; j < 240; j++) frames.at(-1)(0.08);
    assert.equal(JSON.stringify(s), before);
    keys.x();
    keys.n();
  }
  assert.equal(s.best.filter(Boolean).length, 10);
});
test('Powder Dash practice, missed gates, quicker dirty runs and cancellation protect best times', () => {
  const G = require('../arcade/packs/piste.js'),
    s = M.start.piste(),
    keys = {},
    frames = [],
    surfaces = [];
  const click = cabinet(A.get('piste'), s, keys, frames, surfaces),
    p = G.slope(0);
  const finish = () => {
    for (let j = 0; j < 600; j++) frames[0](0.08);
  };
  keys.p();
  keys[3]();
  keys.x();
  finish();
  assert.equal(s.best[0], '');
  assert.equal(s.runs[0], '');
  assert.ok(s.runs[10]);
  keys.p();
  keys[1]();
  keys.x();
  let a = G.start();
  for (let j = 0; j < 950 && !G.result(p, a); j++) {
    const x = p.gates[a.gate]?.x ?? 0;
    surfaces[0].onpointerdown([320 + 27 * x, 370]);
    frames[0](1 / 30);
    if (s.runs[0].length > a.tick) a = G.step(p, a, +s.runs[0].at(-1));
  }
  const best = s.best[0];
  assert.ok(best);
  keys.r();
  keys[3]();
  keys.x();
  finish();
  const b = G.replay(p, s.runs[0]).at(-1);
  assert.ok(b.miss);
  assert.ok(b.tick < a.tick);
  assert.equal(s.best[0], best);
  keys.r();
  keys.x();
  for (let j = 0; j < 35; j++) frames[0](0.08);
  keys.x();
  keys.r();
  assert.ok(s.runs[0]);
  click('Confirm retry');
  assert.equal(s.runs[0], '');
  assert.equal(s.best[0], best);
});
test('Powder Dash tests crossing coordinates, pine collisions and malformed saves', () => {
  const G = require('../arcade/packs/piste.js'),
    p = G.slope(1),
    s = M.start.piste();
  const tree = p.trees[0],
    hit = G.step(p, { ...G.start(), x: tree.x, z: tree.z - 0.1, boost: 10 }, 7);
  assert.equal(hit.hits, 1);
  assert.equal(hit.v, 8);
  assert.equal(hit.boost, 0);
  assert.equal(G.step(p, hit, 7).hits, 1);
  const g = p.gates[0],
    a = G.step(p, { ...G.start(), x: g.x + p.width - 0.01, z: g.z - 0.001, dx: 8 }, 8);
  assert.equal(a.miss, 0);
  assert.ok(a.x > g.x + p.width);
  for (const bad of ['9', '7'.repeat(1501), null]) {
    s.runs[0] = bad;
    assert.equal(M.valid('piste', s), false);
  }
});
test('all alpine hazards lie on the trail and every slope requires active steering', () => {
  const G = require('../arcade/packs/piste.js');
  for (let i = 0; i < 10; i++) {
    const p = G.slope(i);
    for (const tree of p.trees) assert.ok(Math.abs(tree.x) <= 7 && tree.z > 0 && tree.z < p.finish);
    const a = G.replay(p, '7'.repeat(1500)).at(-1);
    assert.ok(a.miss > 0);
  }
});
test('all twelve Rook Court verdicts require unique evidence and recover notes and testimony after each interview', () => {
  const G = require('../arcade/packs/rook.js'),
    keys = {},
    surfaces = [];
  let s = M.start.rook();
  const boot = () => cabinet(A.get('rook'), s, keys, [], surfaces);
  boot();
  for (let i = 0; i < 12; i++) {
    const p = G.trial(i);
    let r = G.replay(p, '');
    assert.ok(r.left.length > 1);
    assert.ok(!G.check(p, r, p.answer.cast, p.answer.culprit).won);
    for (let j = 0; j < G.targets[i]; j++) {
      keys.h();
      keys.x();
      s = JSON.parse(JSON.stringify(s));
      boot();
      r = G.replay(p, s.logs[i]);
      assert.ok(r.left.includes(p.answer));
      assert.equal(r.prior.length, j + 2);
    }
    assert.deepEqual(r.left, [p.answer]);
    keys.v();
    keys.x();
    assert.equal(s.closed[i], 0);
    p.answer.cast.forEach((type, j) => {
      for (let k = 0; k < type; k++) surfaces.at(-1).onpointerdown([((j + 0.5) * 680) / p.n, 91]);
    });
    for (let j = 0; j < p.answer.culprit; j++) keys.ArrowRight();
    s = JSON.parse(JSON.stringify(s));
    boot();
    keys.v();
    keys.x();
    assert.equal(s.closed[i], 1);
    assert.equal(s.best[i], G.targets[i]);
    keys.z();
    assert.equal(s.closed[i], 0);
    keys.h();
    keys.x();
    keys.v();
    keys.x();
    assert.equal(s.closed[i], 1);
    keys.n();
  }
  assert.equal(s.best.filter(Boolean).length, 12);
});
test('every possible witness lineup and culprit can be distinguished using the available questions', () => {
  const G = require('../arcade/packs/rook.js');
  for (let i = 0; i < 12; i++) {
    const p = G.trial(i);
    for (const w of p.worlds) {
      p.answer = w;
      let log = '',
        r = G.replay(p, log);
      while (r.left.length > 1 && log.length < 24) {
        const h = G.advise(p, r);
        assert.ok(h.cut || h.setup);
        log += String.fromCharCode(h.q + 33);
        r = G.replay(p, log);
      }
      assert.deepEqual(r.left, [w]);
      assert.ok(G.check(p, r, w.cast, w.culprit).won);
      assert.ok(!G.check(p, r, w.cast, (w.culprit + 1) % p.n).won);
    }
  }
});
test('court alternation follows each individual witness, including the opener, and contradictory notes point to testimony', () => {
  const G = require('../arcade/packs/rook.js'),
    p = G.trial(11),
    w = p.answer;
  assert.equal(w.cast[0], 2);
  assert.equal(G.reply(p, w, 0, []), false);
  assert.equal(G.reply(p, w, 0, [1, 0, 1]), true);
  assert.equal(G.reply(p, w, 0, [0, 0]), false);
  const r = G.replay(p, '');
  assert.equal(G.check(p, r, w.cast, 0).j, 0);
  const s = M.start.rook(),
    keys = {};
  cabinet(A.get('rook'), s, keys);
  keys[1]();
  keys.x();
  assert.equal(s.logs[0], '');
  keys[2]();
  keys.x();
  keys.x();
  assert.equal(s.logs[0].length, 1);
  for (const v of ['000004', '200000', '1111111', null]) {
    s.notes[0] = v;
    assert.equal(M.valid('rook', s), false);
  }
});
test('the court role button edits the named witness and preserves the written verdict', () => {
  const s = M.start.rook(),
    keys = {};
  const click = cabinet(A.get('rook'), s, keys);
  keys.v();
  click('Change Ash');
  assert.equal(s.notes[0], '010000');
  keys.ArrowLeft();
  assert.equal(s.notes[0], '010002');
  const restored = cabinet(A.get('rook'), s, keys);
  keys.v();
  restored('File verdict');
  assert.equal(s.closed[0], 0);
});
test('all twelve rail manifests can be assembled on schedule with taps, engine changes and a save after each move', () => {
  const G = require('../arcade/packs/shunt.js'),
    keys = {},
    surfaces = [];
  let s = M.start.shunt();
  const boot = () => cabinet(A.get('shunt'), s, keys, [], surfaces);
  boot();
  for (let i = 0; i < 12; i++) {
    const p = G.yard(i),
      r = G.timetable(p);
    assert.equal(r.par, [2, 5, 7, 8, 6, 7, 8, 8, 10, 10, 12, 14][i]);
    let a = G.replay(p, '');
    while (!a.won) {
      const m = r.suggest(a.tracks, a.side);
      const y = (j) => 114 + (j * 315) / (p.start.length - 1);
      if (m.side !== a.side) keys.f();
      const j = m.side ? a.tracks[m.from].length - m.n : m.n - 1;
      surfaces.at(-1).onpointerdown([112 + j * 83, y(m.from)]);
      surfaces.at(-1).onpointerdown([112, y(m.to)]);
      assert.equal(s.logs[i].length, a.moves.length + 1);
      assert.equal(s.logs[i].at(-1), m.code);
      s = JSON.parse(JSON.stringify(s));
      boot();
      a = G.replay(p, s.logs[i]);
      assert.equal(a.cost + r.left(a.tracks, a.side), r.par);
    }
    assert.equal(s.best[i], r.par);
    keys.z();
    keys.h();
    keys.x();
    assert.equal(G.replay(p, s.logs[i]).won, true);
    keys.n();
  }
  assert.equal(s.best.filter(Boolean).length, 12);
});
test('shunting preserves order and car inventory and never moves a fixed car', () => {
  const G = require('../arcade/packs/shunt.js');
  for (let i = 0; i < 12; i++) {
    const p = G.yard(i),
      cars = (t) => t.join('').split('').sort().join('');
    assert.equal(cars(p.start), cars(p.goal));
    for (const m of G.choices(p, p.start)) {
      assert.equal(cars(p.start), cars(m.next));
      assert.ok(!m.cars.includes('X'));
      assert.ok(m.next[m.to].length <= p.capacity[m.to]);
      assert.equal(m.next[m.to], m.side ? p.start[m.to] + m.cars : m.cars + p.start[m.to]);
      assert.ok(G.choices(p, m.next).some((v) => v.next.join('/') === p.start.join('/')));
    }
  }
});
test('shunt yard ignores full destinations and bad logs, confirms retries and preserves records', () => {
  const keys = {},
    s = M.start.shunt();
  let click = cabinet(A.get('shunt'), s, keys);
  keys[3]();
  keys[1]();
  assert.equal(s.logs[0], '');
  keys.Escape();
  keys[1]();
  keys[2]();
  keys.r();
  assert.ok(s.logs[0]);
  click('Confirm retry');
  keys[1]();
  keys[2]();
  keys[3]();
  keys[1]();
  assert.equal(s.best[0], 2);
  keys.r();
  assert.equal(s.best[0], 2);
  assert.equal(s.logs[0], '');
  s.logs[0] = '!';
  cabinet(A.get('shunt'), s);
  assert.equal(s.logs[0], '');
  for (const v of [' '.repeat(5), '?'.repeat(121), null]) {
    s.logs[0] = v;
    assert.equal(M.valid('shunt', s), false);
  }
});
test('Three Beats supports eight unscouted shutouts, saves drafts and replays every point', () => {
  const G = require('../arcade/packs/foil.js'),
    keys = {},
    frames = [];
  const lines = [
    '442330',
    '033022140032',
    '054442012040',
    '024052020053',
    '040031304213',
    '303241014423',
    '045024104252',
    '044033300241',
  ];
  let s = M.start.foil();
  const boot = () => cabinet(A.get('foil'), s, keys, frames);
  boot();
  for (let i = 0; i < 8; i++) {
    const route = lines[i];
    for (let j = 0; j < route.length; j += 6) {
      const rival = G.opponent(i, G.replay(i, s.logs[i]));
      assert.equal(rival, route.slice(j + 3, j + 6));
      for (const code of route.slice(j, j + 3)) {
        keys[Number(code) + 1]();
        s = JSON.parse(JSON.stringify(s));
        boot();
      }
      keys.x();
      assert.equal(s.logs[i], route.slice(0, j + 6));
      if (j % 2 || i % 2) keys.x();
      else for (let n = 0; n < 36; n++) frames.at(-1)(0.08);
    }
    assert.equal(s.medals[i], 3);
    const copy = JSON.stringify(s);
    keys.v();
    keys.x();
    assert.equal(JSON.stringify(s), copy);
    keys.r();
    assert.equal(s.medals[i], 3);
    keys.n();
  }
});
test('fencing uses simultaneous footwork, correct attack ranges, energy and clash priorities', () => {
  const G = require('../arcade/packs/foil.js'),
    s = G.start(0);
  assert.equal(G.beat(s, '3', '4').winner, 1);
  assert.equal(G.beat(s, '3', '3').winner, -1);
  assert.equal(G.beat(s, '5', '4').winner, -1);
  const close = G.beat(s, '0', '3').s;
  assert.equal(G.beat(close, '2', '3').winner, 0);
  assert.equal(G.beat(close, '5', '4').winner, 0);
  assert.equal(G.beat(close, '0', '0').s.x[1] - G.beat(close, '0', '0').s.x[0], 2);
  assert.equal(G.beat(G.beat(close, '0', '4').s, '3', '4').winner, -1);
  assert.equal(G.room(4, '333'), -1);
  assert.equal(G.room(0, '112'), 1);
  assert.equal(G.exchange(s, '333', '000'), null);
  assert.equal(G.outcome({ ...s, round: 9 }), 2);
});
test('local fencing seals the opening plan until both commit, resumes behind the handoff and awards no solo medal', () => {
  const keys = {};
  let s = M.start.foil();
  let click = cabinet(A.get('foil'), s, keys);
  keys[1]();
  keys.l();
  keys[5]();
  keys[5]();
  keys[3]();
  click('Seal plan');
  assert.equal(s.ready[0], 1);
  keys[4]();
  assert.equal(s.drafts[8], '442');
  click('Ready, Rose');
  keys[4]();
  s = JSON.parse(JSON.stringify(s));
  click = cabinet(A.get('foil'), s, keys);
  keys.z();
  assert.equal(s.drafts[8], '4423');
  click('Ready, Rose');
  keys[4]();
  keys[1]();
  keys.x();
  keys.x();
  assert.equal(s.logs[8], '442330');
  assert.equal(s.medals[0], 0);
  keys.l();
  assert.equal(s.drafts[0], '0');
  for (const bad of ['0004', '04593', null]) {
    s.drafts[0] = bad;
    assert.equal(M.valid('foil', s), false);
  }
});
test('scouting caps medals for the entire bout and rematch restores the gold opportunity', () => {
  const keys = {},
    s = M.start.foil();
  s.page = 2;
  const click = cabinet(A.get('foil'), s, keys);
  click('Scout');
  for (const seq of ['054', '012']) {
    for (const v of seq) keys[+v + 1]();
    keys.x();
    keys.x();
  }
  assert.equal(s.medals[2], 1);
  keys.r();
  assert.equal(s.scouted[2], 0);
});
test('all Marshlight photography briefs score 100 with timeline, aim, lens and album controls', () => {
  const G = require('../arcade/packs/hide.js'),
    keys = {},
    surfaces = [];
  const shots = [
    [0, 421, 288, 0],
    [97, 417, 167, 0],
    [201, 157, 307, 0],
    [0, 362, 252, 0],
    [135, 565, 163, 0],
    [86, 191, 301, 0],
    [477, 548, 281, 0],
    [48, 547, 262, 1],
    [340, 276, 184, 1],
    [391, 264, 250, 2],
  ];
  let s = M.start.hide();
  const boot = () => cabinet(A.get('hide'), s, keys, [], surfaces);
  boot();
  for (const [i, [t, x, y, l]] of shots.entries()) {
    const c = surfaces.at(-1);
    c.onpointerdown([29 + (t * 662) / 719, 466]);
    c.onpointerup();
    for (let j = 0; j < l; j++) keys.z();
    c.onpointerdown([x, y]);
    c.onpointerup();
    assert.deepEqual(s.drafts[i], shots[i]);
    s = JSON.parse(JSON.stringify(s));
    boot();
    keys.x();
    assert.equal(G.grade(i, s.album[i]).points, 100);
    keys.v();
    keys.p();
    keys.d();
    keys.x();
    keys.z();
    keys.v();
    assert.deepEqual(s.drafts[i], shots[i]);
    keys.k();
    keys.ArrowLeft();
    keys.x();
    assert.deepEqual(s.album[i], shots[i]);
    keys.n();
  }
  assert.deepEqual(s.album, shots);
});
test('marsh camera rejects incomplete subjects, occlusion, incorrect poses and forbidden extras', () => {
  const G = require('../arcade/packs/hide.js'),
    reasons = new Set();
  for (let i = 0; i < 10; i++)
    for (let t = 0; t < 720; t++) {
      const { x, y, l } = G.compose(i, t);
      const g = G.grade(i, [t, x, y, l]);
      if (!g.points) reasons.add(g.reason);
    }
  assert.ok(reasons.has('Wait for separation'));
  assert.ok(reasons.has('Wait for clear reeds'));
  assert.ok(reasons.has('Wait for diving'));
  assert.ok(reasons.has('Keep Heron out'));
  assert.equal(G.grade(0, [0, 110, 140, 0]).points, 0);
});
test('marsh playback wraps, scrubbing pauses, lens bounds hold and bad negatives stay out of albums', () => {
  const s = M.start.hide(),
    keys = {},
    frames = [],
    surfaces = [];
  cabinet(A.get('hide'), s, keys, frames, surfaces);
  keys.a();
  assert.equal(s.drafts[0][0], 719);
  keys.p();
  frames[0](0.08);
  assert.equal(s.drafts[0][0], 1);
  surfaces[0].onpointerdown([691, 466]);
  frames[0](0.08);
  assert.equal(s.drafts[0][0], 719);
  keys.z();
  keys.z();
  surfaces[0].onpointerdown([0, 0]);
  assert.deepEqual(s.drafts[0], [719, 250, 230, 2]);
  for (const bad of [[720, 0, 0, 0], [0, 0, 0, 3], [0, 0, null, 0], null]) {
    s.album[0] = bad;
    assert.equal(M.valid('hide', s), false);
  }
});
test('Six Minutes to June reaches all five endings by station controls and preserves every discovery across reloads', () => {
  const G = require('../arcade/packs/orbit.js'),
    keys = {},
    surfaces = [];
  let s = M.start.orbit();
  const boot = () => cabinet(A.get('orbit'), s, keys, [], surfaces);
  const walk = (path) => {
    for (const code of path) {
      const n = code.charCodeAt(0) - 65;
      surfaces.at(-1).onpointerdown([72 + 144 * Math.floor(n / 3), 144]);
      keys['asd'[n % 3]]();
      s = JSON.parse(JSON.stringify(s));
      boot();
      assert.equal(s.log.at(-1), code);
    }
  };
  boot();
  for (const [i, path] of ['JK', 'JAEK', 'FB', 'MADGHC'].entries()) {
    walk(path);
    assert.equal(s.found, (1 << (i + 1)) - 1);
    keys.r();
    assert.equal(s.log, '');
  }
  walk('MADGHN');
  assert.equal(s.notes, 255);
  assert.equal(s.found, 15);
  const before = G.replay(s.log, s.base, s.context);
  assert.equal(before.a.ending, -1);
  assert.equal(before.history.at(-1), 'Decode reply');
  assert.equal(G.replay(s.log, s.notes).a.ending, 4);
  keys.j();
  keys[8]();
  keys.j();
  keys.v();
  keys[4]();
  keys.v();
  keys.z();
  walk('N');
  assert.equal(s.found, 31);
  assert.equal(G.replay(s.log, s.base, s.context).a.ending, 4);
  keys.r();
  assert.equal(s.loop, 6);
  assert.equal(s.notes, 255);
});
test('orbital clock enforces the beam window, inventory prerequisites and six-minute limit', () => {
  const G = require('../arcade/packs/orbit.js');
  assert.equal(G.replay('DDDDDD', 0).a.items.includes('Prism'), true);
  assert.deepEqual(G.replay('DD', 255).a.items, []);
  assert.equal(G.replay('AADGHN', 0).a.ending, -1);
  assert.equal(G.replay('AADGHN', 255).a.ending, 4);
  const expired = G.replay('AAAAAAJ', 255);
  assert.equal(expired.history.length, 6);
  assert.equal(G.options(expired.a, 255, 0).length, 0);
  assert.equal(G.replay('AAAJK', 255).a.ending, -1);
  assert.equal(G.replay('JKFB', 0).a.ending, 0);
});
test('orbital map and journal never spend time, retries require confirmation and bad logs are refused', () => {
  const keys = {},
    s = M.start.orbit(),
    click = cabinet(A.get('orbit'), s, keys);
  keys[3]();
  keys.j();
  keys.a();
  keys.v();
  keys.d();
  keys.v();
  assert.equal(s.log, '');
  keys[1]();
  keys.a();
  keys.r();
  assert.equal(s.log, 'A');
  click('Confirm loop');
  assert.equal(s.notes, 1);
  assert.equal(s.log, '');
  assert.equal(s.loop, 2);
  for (const log of ['X', 'AAA', 'AAAAAAA']) {
    s.log = log;
    assert.equal(M.valid('orbit', s), false);
  }
});
test('all twelve fossil beds solve by line deductions alone, including after a mid-dig reload', () => {
  const F = require('../arcade/packs/fossil.js'),
    keys = {},
    surfaces = [];
  let s = M.start.fossil();
  const start = () => cabinet(A.get('fossil'), s, keys, [], surfaces);
  start();
  for (const [page, a] of F.sites.entries()) {
    const { n, answer } = a;
    assert.equal(n * n, answer.length);
    const o = 15 + 27 * Math.max(3, ...a.lines.map((r) => r.runs.length));
    const d = (547 - o) / n;
    for (let t = 0; t < n * n && !s.medals[page]; t++) {
      if (t === 6) {
        s = JSON.parse(JSON.stringify(s));
        start();
      }
      const h = F.analyze(a, [...s.boards[page]].map(Number));
      assert.ok(h && !h.error, a.name);
      assert.equal(h.v, answer[h.k]);
      keys[h.v]();
      const c = surfaces.at(-1);
      c.onpointerdown([o + ((h.k % n) + 0.5) * d, o + (Math.floor(h.k / n) + 0.5) * d]);
      c.onpointerup();
    }
    assert.equal(s.medals[page], 2, a.name);
    keys.n();
  }
  assert.equal(s.page, 0);
});
test('one drag is one undo, stone and dig toggle independently and checks mark the attempt', () => {
  const s = M.start.fossil(),
    keys = {},
    surfaces = [];
  const click = cabinet(A.get('fossil'), s, keys, [], surfaces);
  const c = surfaces[0];
  c.onpointerdown([113, 112]);
  c.onpointermove([521, 112]);
  c.onpointerup();
  assert.ok(s.boards[0].startsWith('11111'));
  click('Undo');
  assert.equal(+s.boards[0], 0);
  click('Redo');
  keys[2]();
  keys.x();
  assert.equal(s.boards[0][4], '2');
  keys.h();
  keys.z();
  assert.equal(s.assist[0], 1);
  keys.r();
  assert.equal(s.assist[0], 0);
  keys.z();
  assert.equal(s.assist[0], 1);
  keys.n();
  keys.p();
  assert.equal(s.boards[0].slice(0, 5), '11111');
});
test('assisted finds can be upgraded, and malformed fossil marks fail validation', () => {
  const s = M.start.fossil(),
    keys = {};
  cabinet(A.get('fossil'), s, keys);
  keys.h();
  const F = require('../arcade/packs/fossil.js');
  for (let i = 0; i < 25 && !s.medals[0]; i++) {
    const h = F.analyze(F.sites[0], [...s.boards[0]].map(Number));
    keys.h();
    keys[h.v]();
    keys.x();
  }
  assert.equal(s.medals[0], 1);
  keys.r();
  assert.equal(s.medals[0], 1);
  for (let i = 0; i < 25; i++) {
    if (F.sites[0].answer[i] === 1) keys.x();
    keys.ArrowRight();
    if (i % 5 === 4) keys.ArrowDown();
  }
  assert.equal(s.medals[0], 2);
  s.boards[0] = '3'.repeat(25);
  assert.ok(!M.valid('fossil', s));
  s.boards[0] = '0'.repeat(49);
  assert.ok(!M.valid('fossil', s));
});
test('all lightning tables award gold through the launcher, save shots and replay independently', () => {
  const G = require('../arcade/packs/spark.js'),
    keys = {},
    frames = [],
    surfaces = [];
  let s = M.start.spark();
  const mount = () => cabinet(A.get('spark'), s, keys, frames, surfaces);
  const play = (n) => {
    for (let i = 0; i < n; i++) frames.at(-1)(0.08);
  };
  const routes = [
    [-28],
    [-23, -11],
    [-53, -49],
    [-61, 5, -33],
    [-19, 55, -59],
    [-41, 33, -37],
    [-55, -41],
    [-61, 63, -19],
    [-25, 23, -37],
    [-45, -29, -17, -61],
    [-7, -23, 35, -65, 19],
    [-25, 15, -15, 3],
  ];
  mount();
  for (const [j, route] of routes.entries()) {
    for (const angle of route) {
      surfaces.at(-1).onpointerdown([320 + 130 * Math.tan((angle * Math.PI) / 180), 165]);
      assert.equal(s.angles[j], angle);
      keys.x();
      keys.x();
      play(90);
      s = JSON.parse(JSON.stringify(s));
      mount();
    }
    assert.deepEqual(s.records[j], route);
    assert.ok(route.length <= G.par[j]);
    assert.equal(G.replay(j, route).left, 0);
    keys.r();
    const before = structuredClone(s);
    keys.b();
    play(90 * route.length);
    assert.deepEqual(s, before);
    keys.n();
  }
  assert.equal(s.page, 0);
});
test('lightning has finite trajectories and functional splitters, links and drains at every table', () => {
  const G = require('../arcade/packs/spark.js');
  let split = false,
    link = false,
    drain = false;
  for (let t = 0; t < 12; t++)
    for (let a = -65; a <= 65; a++) {
      const f = G.launch(G.start(t), a);
      while (G.advance(f)) {
        if (f.balls.length > 1) split = true;
        assert.ok(f.balls.every((b) => Number.isFinite(b.x + b.y)));
      }
      assert.ok(f.age <= 840);
      assert.equal(new Set(f.lit).size, f.lit.length);
      link ||= f.events.some((e) => e.to);
      drain ||= f.events.some((e) => e.from.kind === 'x');
    }
  assert.ok(split && link && drain);
});
test('a paused shot holds, missed shots can run out and bad angles or broken replays are rejected', () => {
  const s = M.start.spark(),
    keys = {},
    frames = [];
  const click = cabinet(A.get('spark'), s, keys, frames);
  const wait = () => {
    for (let i = 0; i < 92; i++) frames[0](0.08);
  };
  click('Fire');
  keys.p();
  wait();
  assert.deepEqual(s.logs[0], []);
  keys.p();
  wait();
  assert.deepEqual(s.logs[0], [0]);
  for (let i = 0; i < 5; i++) {
    keys.x();
    wait();
  }
  assert.equal(s.logs[0].length, 4);
  assert.deepEqual(s.records[0], []);
  keys.r();
  assert.deepEqual(s.logs[0], []);
  s.records[0] = [0];
  cabinet(A.get('spark'), s);
  assert.deepEqual(s.records[0], []);
  s.logs[0] = [-66];
  assert.ok(!M.valid('spark', s));
  s.logs[0] = [1, 2, 3, 4, 5];
  assert.ok(!M.valid('spark', s));
});
test('all weather bids win exactly through the hand controls, including after every card is restored', () => {
  const T = require('../arcade/packs/trick.js'),
    keys = {};
  let s = M.start.trick();
  const mount = () => cabinet(A.get('trick'), s, keys);
  mount();
  for (const [i, row] of [
    '7544321',
    '7643321',
    '7254221',
    '7653321',
    '2513211',
    '5424221',
    '7653221',
    '7634321',
    '7644321',
    '6233121',
    '4432321',
    '6114321',
  ].entries()) {
    for (let j = 0; j < 7; j++) {
      keys[row[j]]();
      assert.equal(s.logs[i].length, j + 1);
      s = JSON.parse(JSON.stringify(s));
      mount();
      keys.c();
      keys.c();
    }
    const v = T.replay(T.contracts[i], s.logs[i]);
    assert.ok(T.exact(v));
    assert.equal(new Set([...v.sky, ...v.seen]).size, 28);
    assert.equal(s.medals[i], 2);
    for (let j = 0; j < 8; j++) keys.t();
    keys.n();
  }
});
test('trump beats the lead, off-suit plays are blocked and computer choices do not depend on hidden hands', () => {
  const T = require('../arcade/packs/trick.js');
  const v = T.open(T.contracts[0]);
  assert.equal(T.high(v, [13, 20, 1]), 2);
  assert.equal(T.high(v, [7, 20, 9]), 2);
  assert.ok(T.put(v, 1));
  const before = structuredClone(v);
  assert.equal(T.put(v, 13), false);
  assert.deepEqual(v, before);
  const c = T.choose(v);
  [v.hands[0], v.hands[2]] = [v.hands[2], v.hands[0]];
  assert.equal(T.choose(v), c);
});
test('rewound forecasts earn a separate mark, free deals lock bids and protect campaign progress', () => {
  const keys = {},
    s = M.start.trick(),
    surfaces = [];
  const click = cabinet(A.get('trick'), s, keys, [], surfaces);
  surfaces[0].onpointerdown([636, 392]);
  assert.deepEqual(s.logs[0], [21]);
  click('Undo');
  for (const k of '7544321') keys[k]();
  assert.equal(s.medals[0], 1);
  click('Retry');
  for (const k of '7544321') keys[k]();
  assert.equal(s.medals[0], 2);
  click('Free play');
  keys.b();
  assert.equal(s.bid, 4);
  keys[1]();
  keys.b();
  assert.equal(s.bid, 4);
  const seed = s.seed;
  click('Shuffle');
  assert.notEqual(seed, s.seed);
  assert.deepEqual(s.logs[12], []);
  keys.n();
  assert.equal(s.logs[0].length, 7);
  s.logs[0] = [1, 1];
  assert.ok(!M.valid('trick', s));
  s.logs[0] = [28];
  assert.ok(!M.valid('trick', s));
});
test('all twelve radio calls recover with minimum moves, restoring between frequency changes', () => {
  const R = require('../arcade/packs/radio.js'),
    keys = {};
  let s = M.start.radio();
  const mount = () => cabinet(A.get('radio'), s, keys);
  mount();
  for (const [j, station] of R.stations.entries()) {
    const target = station[3];
    for (const [i, v] of target.entries()) {
      for (let k = 0; k < i; k++) keys.ArrowRight();
      for (let k = 0; k < Math.abs(v); k++) keys[v > 0 ? 'ArrowUp' : 'ArrowDown']();
      s = JSON.parse(JSON.stringify(s));
      mount();
    }
    assert.equal(s.medals[j], 2);
    assert.deepEqual(s.mixes[j], target);
    keys.m();
    keys.m();
    keys.n();
  }
  assert.equal(s.page, 0);
});
test('radio analysis always improves the match from silence and comparison audio fades in and out', () => {
  const R = require('../arcade/packs/radio.js');
  for (const [, , , target] of R.stations) {
    const mix = target.map(() => 0);
    for (let n = 0; n < 16 && R.match(mix, target) < 100; n++) {
      const { index, step } = R.estimate(mix, target);
      const prior = R.match(mix, target);
      mix[index] += step;
      assert.ok(R.match(mix, target) > prior);
    }
    assert.deepEqual(mix, target);
    const buf = R.synth(mix, 24000);
    assert.equal(buf.length, 19200);
    assert.ok(buf.every((x) => Math.abs(x) < 0.23));
    assert.ok(buf.some((x) => Math.abs(x) > 0.02));
    assert.ok(buf[0] === 0 && buf.at(-1) === 0);
  }
});
test('radio taps, analysis, retries and stored messages work without audio support', () => {
  const s = M.start.radio(),
    keys = {},
    surfaces = [];
  const click = cabinet(A.get('radio'), s, keys, [], surfaces);
  click('Compare');
  click('Analyze');
  surfaces[0].onpointerdown([340, 350]);
  assert.equal(s.medals[0], 1);
  click('Retune');
  assert.equal(s.mixes[0][0], 0);
  click('Message');
  keys.ArrowUp();
  assert.equal(s.mixes[0][0], 0);
  keys.m();
  keys.ArrowUp();
  keys.ArrowUp();
  assert.equal(s.medals[0], 2);
  s.mixes[4] = [0];
  assert.ok(!M.valid('radio', s));
  s.mixes[4] = [0, -4];
  assert.ok(!M.valid('radio', s));
});
test('radio cancels a pending preview on band change and plays both waves at the same gain', async () => {
  const previous = global.AudioContext,
    played = [];
  global.AudioContext = class {
    sampleRate = 24000;
    resume() {
      return Promise.resolve();
    }
    createBuffer(_, n) {
      const data = new Float32Array(n);
      return { getChannelData: () => data };
    }
    createBufferSource() {
      return {
        connect() {},
        start() {
          played.push(this.buffer.getChannelData(0));
        },
        stop() {
          assert.ok(this.buffer);
        },
      };
    }
  };
  try {
    const keys = {};
    cabinet(A.get('radio'), M.start.radio(), keys);
    keys.x();
    keys.n();
    await Promise.resolve();
    assert.equal(played.length, 0);
    keys.p();
    keys.ArrowUp();
    keys.x();
    await Promise.resolve();
    assert.equal(played.length, 1);
    const buf = played[0];
    assert.ok(Math.abs(buf[881]) > 0.01);
    assert.equal(buf[881], 2 * buf[22800 + 881]);
    assert.ok(buf.slice(19200, 22800).every((v) => v === 0));
    keys.n();
  } finally {
    if (previous) global.AudioContext = previous;
    else delete global.AudioContext;
  }
});
test('all robot yards meet par through the card editor and retain a working program after clearing', () => {
  const G = require('../arcade/packs/patrol.js'),
    keys = {},
    frames = [];
  let s = M.start.patrol();
  const mount = () => cabinet(A.get('patrol'), s, keys, frames);
  mount();
  keys.v();
  for (const [j, b] of G.boards.entries()) {
    assert.equal(b.tiles.length, 35);
    for (const op of b.solution.toLowerCase()) keys[op]();
    s = structuredClone(s);
    mount();
    keys.s();
    keys.z();
    keys.x();
    for (let i = 0; i < 124; i++) frames.at(-1)(0.08);
    assert.equal(s.best[j], b.solution);
    keys.c();
    assert.equal(s.cards[j], '');
    keys.g();
    assert.equal(s.cards[j], b.solution);
    keys.n();
  }
});
test('robot par is minimal and every shorter card halts without triggering all the lights', () => {
  const G = require('../arcade/packs/patrol.js');
  for (const b of G.boards) {
    function search(code) {
      if (code.length >= b.solution.length) return;
      if (code.includes('F') && code.includes('P'))
        assert.notEqual(G.run(b, code).reason, 'won', b.name + code);
      for (const c of 'FLRP') search(code + c);
    }
    search('');
    assert.equal(G.run(b, b.solution).reason, 'won');
  }
});
test('robot turn plates, simultaneous pulses, slot replacement and bad punchcards', () => {
  const G = require('../arcade/packs/patrol.js'),
    s = M.start.patrol(),
    keys = {},
    surfaces = [];
  const click = cabinet(A.get('patrol'), s, keys, [], surfaces);
  keys.r();
  keys.p();
  surfaces[0].onpointerdown([245, 28]);
  click('F · Walk');
  assert.equal(s.cards[0], 'FP');
  keys.s();
  keys.s();
  click('Back');
  keys.s();
  assert.equal(s.best[0], '');
  for (let i = 0; i < 8; i++) keys.s();
  assert.equal(s.best[0], 'FP');
  assert.equal(G.run(G.boards[0], 'F').reason, 'loop');
  assert.equal(G.run(G.boards[2], 'F').frames[6].bots[0].d, 2);
  assert.equal(G.run(G.boards[6], 'P').frames[1].lit.toString(2).split('1').length - 1, 2);
  s.cards[0] = 'FRPP';
  assert.ok(!M.valid('patrol', s));
  s.cards[0] = 'Z';
  assert.ok(!M.valid('patrol', s));
});
test('every orbit and the century storm allow a flawless run by touch, even after a midstorm reload', () => {
  const G = require('../arcade/packs/halo.js'),
    keys = {},
    frames = [],
    surfaces = [];
  let s = M.start.halo();
  const mount = () => cabinet(A.get('halo'), s, keys, frames, surfaces);
  mount();
  for (let j = 0; j <= 10; j++) {
    const wave = G.chart(j);
    let aim = 0;
    keys.x();
    for (let t = 0; t < wave.end; t++) {
      if (t === 122) {
        s = structuredClone(s);
        mount();
        keys.x();
      }
      const u = wave.units.find((x) => x.when > t);
      if (!u.warm) aim = u.slot;
      else if (Math.abs(G.gap(u.slot, aim)) <= 1) aim = (u.slot + 2) % 16;
      const a = (aim * Math.PI) / 8;
      surfaces.at(-1).onpointerdown([310 + 155 * Math.sin(a), 265 - 155 * Math.cos(a)]);
      frames.at(-1)(1 / 30);
    }
    assert.equal(s.records[j].length, wave.end, wave.name);
    const v = G.replay(j, s.records[j]);
    assert.equal(v.health, 3);
    assert.equal(v.events.length, wave.units.length);
    keys.n();
  }
  keys.r();
  keys.x();
  frames.at(-1)(0.08);
  keys.p();
  const snapshot = structuredClone(s);
  keys.b();
  for (let i = 0; i < 190; i++) frames.at(-1)(0.08);
  assert.deepEqual(s, snapshot);
});
test('the shield lets gold through, blocks blue and spends exactly one full flare', () => {
  const G = require('../arcade/packs/halo.js');
  const v = G.start(1);
  const sun = v.wave.units.find((u) => u.warm);
  v.time = sun.when - 1;
  v.angle = sun.slot;
  G.frame(v, v.angle, false);
  assert.equal(v.health, 2);
  const ice = v.wave.units[3];
  v.time = ice.when - 1;
  v.energy = 5;
  v.angle = (ice.slot + 8) % 16;
  G.frame(v, v.angle, true);
  assert.equal(v.health, 2);
  assert.equal(v.energy, 1);
  assert.equal(v.flare, 12);
  G.frame(v, v.angle, true);
  assert.equal(v.flare, 11);
  assert.equal(G.gap(0, 15), 1);
});
test('orbital pause, practice and defeat preserve the normal save and discard broken films', () => {
  const s = M.start.halo(),
    keys = {},
    frames = [];
  s.records[1] = '001';
  cabinet(A.get('halo'), s, keys, frames);
  assert.equal(s.records[1], '');
  const tick = () => frames[0](1 / 30);
  keys.x();
  tick();
  tick();
  keys.p();
  tick();
  assert.equal(s.runs[0].length, 2);
  keys.v();
  keys.x();
  tick();
  tick();
  assert.equal(s.runs[11].length, 1);
  keys.v();
  assert.equal(s.runs[0].length, 2);
  keys.x();
  for (let i = 0; i < 400; i++) tick();
  assert.equal(s.records[0], '');
  assert.equal(s.runs[0].length, 164);
  s.runs[0] = 'w';
  assert.ok(!M.valid('halo', s));
});
test('gold in ten pools using tray swaps, rotated touch placements, passes and restored tide forecasts', () => {
  const R = require('../arcade/packs/reef.js'),
    keys = {},
    surfaces = [];
  let s = M.start.reef();
  const mount = () => cabinet(A.get('reef'), s, keys, [], surfaces);
  mount();
  for (const [j, path] of [
    [146, 83, 232, 18, 248, 141, 59, 93, 0],
    [14, 146, 49, 62, 141, 227, 59, 120, 160],
    [3, 191, 158, 280, 223, 107, 156, 24, 288],
    [144, 2, 4, 105, 203, 126, 282, 7, 160],
    [164, 248, 120, 18, 107, 39, 197, 4, 288],
    [0, 192, 50, 103, 287, 129, 77, 197, 288],
    [236, 247, 230, 148, 95, 107, 288, 74, 201],
    [144, 281, 171, 105, 39, 138, 41, 288, 42],
    [62, 237, 270, 147, 80, 141, 288, 191, 251],
    [146, 37, 8, 58, 168, 53, 126, 288, 288],
  ].entries()) {
    for (const [t, m] of path.entries()) {
      s = structuredClone(s);
      mount();
      keys.f();
      keys.f();
      if (m === 288) keys.p();
      else {
        const v = R.replay(j, s.seed, s.logs[j]),
          choices = R.legal(v),
          slot = Math.floor(m / 144),
          first = choices.find((c) => Math.floor(c.m / 144) === slot);
        if (slot !== Number(!choices.some((q) => q.m < 144))) keys.a();
        const initial = R.place(v.board, v.map.market[t][slot], 14) ? 0 : Math.floor(first.m / 36) % 4;
        for (let n = 0; n < (4 + (Math.floor(m / 36) % 4) - initial) % 4; n++) keys.t();
        surfaces.at(-1).onpointerdown([47 + (m % 6) * 73, 53 + Math.floor((m % 36) / 6) * 73]);
        keys.x();
      }
      assert.deepEqual(s.logs[j], path.slice(0, t + 1));
    }
    assert.ok(s.best[j] >= R.gold[j]);
    keys.n();
  }
});
test('neighbor scoring accounts for shell crowding, fed crabs, kelp pairs, water and rocks', () => {
  const R = require('../arcade/packs/reef.js'),
    board = Array(36).fill(-2);
  board[0] = board[1] = 0;
  board[3] = 1;
  board[4] = 2;
  board[14] = 3;
  board[30] = 3;
  assert.deepEqual(R.grade(board, 0).detail.slice(0, 5), [3, 3, 0, 4, 5]);
  assert.equal(R.grade(board, 0).detail[14], 1);
  assert.equal(R.grade(board, 0).detail[30], 3);
  board[9] = 1;
  board[15] = -1;
  assert.equal(R.grade(board, 0).detail[3], 1);
  assert.equal(R.grade(board, 0).detail[14], 3);
  assert.equal(
    R.place(
      Array(36).fill(-1),
      [
        [0, 0, 0],
        [1, 0, 1],
      ],
      5,
    ),
    null,
  );
});
test('reef previews never plant over stone, undo restores trays and wild pools keep campaign scores', () => {
  const keys = {},
    surfaces = [],
    s = M.start.reef(),
    click = cabinet(A.get('reef'), s, keys, [], surfaces);
  surfaces[0].onpointerdown([120, 126]);
  keys.x();
  assert.equal(s.logs[0].length, 0);
  keys.p();
  keys.v();
  keys.u();
  assert.equal(s.logs[0].length, 0);
  keys.x();
  assert.equal(s.logs[0].length, 1);
  click('Wild pool');
  const seed = s.seed;
  keys.p();
  click('Reseed');
  assert.notEqual(s.seed, seed);
  assert.deepEqual(s.logs[10], []);
  assert.equal(s.logs[0].length, 1);
  s.logs[3] = [289];
  assert.ok(!M.valid('reef', s));
});
test('all ten keepsakes can be collected at par, including mid-floor reloads and compass checks', () => {
  const H = require('../arcade/packs/hundred.js'),
    keys = {},
    surfaces = [];
  let s = M.start.hundred();
  const mount = () => cabinet(A.get('hundred'), s, keys, [], surfaces);
  mount();
  for (let j = 0; j < 10; j++) {
    const start = H.start(j),
      path = H.guidePath(start);
    assert.equal(path.length, H.par[j]);
    assert.equal(start.b.map.length, 100);
    keys.m();
    for (const [index, d] of [...path].entries()) {
      if (index === 9) {
        s = structuredClone(s);
        mount();
        keys.h();
      }
      const v = H.replay(j, s.logs[j]);
      assert.equal(v.cost, index);
      const k = v.pos + [-10, 1, 10, -1][Number(d)];
      surfaces.at(-1).onpointerdown([40 + (k % 10) * 44, 40 + Math.floor(k / 10) * 44]);
    }
    assert.equal(s.best[j], H.par[j]);
    keys.m();
    keys.u();
    assert.equal(H.replay(j, s.logs[j]).won, false);
    keys.n();
  }
  keys.g();
  surfaces.at(-1).onpointerdown([598, 284]);
  assert.equal(s.page, 9);
  assert.equal(s.best.filter(Boolean).length, 10);
});
test('arcade walls, sealed doors, switch changes and mirrors respect facing and reversible saves', () => {
  const H = require('../arcade/packs/hundred.js'),
    s = M.start.hundred(),
    keys = {};
  s.page = 9;
  cabinet(A.get('hundred'), s, keys);
  keys.s();
  assert.equal(s.logs[9], '');
  for (const k of 'dwwww') keys[k]();
  assert.equal(H.replay(9, s.logs[9]).phase, 1);
  keys.u();
  assert.equal(H.replay(9, s.logs[9]).phase, 0);
  const v = H.start(4);
  v.pos = 33;
  assert.ok(H.move(v, 'F'));
  assert.equal(v.pos, 67);
  assert.equal(v.d, 1);
  const door = H.start(0);
  door.pos = 17;
  assert.equal(H.move(door, 'F'), false);
  assert.equal(door.cost, 0);
  s.logs[0] = 'LZ';
  assert.ok(!M.valid('hundred', s));
  s.logs[0] = 'R'.repeat(901);
  assert.ok(!M.valid('hundred', s));
});
test('the corridor renderer has a finite wall depth in every direction for every reachable tile and gate phase', () => {
  const H = require('../arcade/packs/hundred.js');
  for (let j = 0; j < 10; j++) {
    const v = H.start(j);
    for (v.phase = 0; v.phase < 2; v.phase++)
      for (v.pos = 0; v.pos < 100; v.pos++) {
        if (H.solid(v, v.pos)) continue;
        for (v.d = 0; v.d < 4; v.d++)
          for (let i = -9; i <= 9; i++) {
            const hit = H.ray(v, i / 10);
            assert.ok(
              hit.dist >= 0.5 && hit.dist < 14 && hit.tex >= 0 && hit.tex < 1 && H.solid(v, hit.k),
            );
          }
      }
  }
});
test('all twelve control tower sectors land every flight at par with restores after each tick', () => {
  const G = require('../arcade/packs/scope.js'),
    keys = {},
    frames = [];
  let s = M.start.scope();
  const mount = () => cabinet(A.get('scope'), s, keys, frames);
  mount();
  for (const [j, b] of G.charts.entries()) {
    const path = G.solve(b);
    assert.equal(path.length, G.par[j]);
    for (const token of path) {
      const cmd = parseInt(token, 16);
      if (cmd) {
        keys[Math.ceil(cmd / 3)]();
        keys['ads'[(cmd - 1) % 3]]();
      }
      keys.x();
      frames.at(-1)(0.08);
      s = structuredClone(s);
      mount();
    }
    assert.equal(s.best[j], path);
    assert.ok(G.complete(G.replay(b, s.logs[j]).planes));
    keys.n();
  }
});
test('a runway is occupied until the end of the tick and head-on swaps and weather block advances', () => {
  const G = require('../arcade/packs/scope.js');
  const preview = (flights, clouds = []) => G.preview({ flights, clouds }, G.initial({ flights }), 0);
  assert.equal(
    preview([
      [1, 1, 2],
      [3, 3, 4],
    ]).error,
    'traffic conflict',
  );
  assert.equal(
    preview([
      [1, 1, 2],
      [2, 3, 1],
    ]).error,
    'traffic conflict',
  );
  assert.equal(preview([[6, 1, 7]]).error, 'leaves the sector');
  assert.equal(preview([[21, 1, 25]], [22]).error, 'enters a storm');
  assert.ok(
    !preview([
      [1, 1, 3],
      [2, 1, 4],
    ]).error,
  );
});
test('controller advice changes the proposed order only, touch holds resolve conflicts, undo keeps records', () => {
  const s = M.start.scope(),
    keys = {},
    surfaces = [];
  const click = cabinet(A.get('scope'), s, keys, [], surfaces);
  keys.x();
  keys.x();
  keys.x();
  assert.equal(s.logs[0], '00');
  click('Advisor');
  assert.equal(s.logs[0], '00');
  surfaces[0].onpointerdown([184, 255]);
  keys.x();
  assert.equal(s.logs[0], '003');
  for (let n = 0; n < 4; n++) keys.x();
  assert.equal(s.best[0].length, 7);
  keys.u();
  assert.equal(s.logs[0].length, 6);
  assert.equal(s.best[0].length, 7);
  keys.r();
  assert.equal(s.logs[0], '');
  s.logs[0] = 'd';
  assert.ok(!M.valid('scope', s));
});
test('all 20 word bridges meet par by alternating banks and restoring after every clue', () => {
  const R = require('../arcade/packs/rungs.js'),
    keys = {};
  let s = M.start.rungs();
  const mount = () => cabinet(A.get('rungs'), s, keys);
  mount();
  for (const [j, pair] of R.chapters.entries()) {
    const trail = R.path(...pair);
    for (let t = 0; t < trail.length - 2; t++) {
      const state = R.bridge(pair, s.logs[j]),
        side = t % 2;
      if (side) keys.x();
      const list = R.graph[state.endpoints[side]].filter((w) => !state.used.includes(w));
      const goal = side ? state.route.at(-2) : state.route[1];
      const choice = list.indexOf(goal);
      assert.ok(choice >= 0 && choice < 10);
      keys.h();
      keys[(choice + 1) % 10]();
      s = structuredClone(s);
      mount();
    }
    assert.equal(s.best[j], trail.length - 2);
    assert.ok(R.bridge(pair, s.logs[j]).done);
    keys.n();
  }
});
test('letter tile entry, dead ends and undo keep the original two banks intact', () => {
  const R = require('../arcade/packs/rungs.js'),
    keys = {},
    surfaces = [],
    s = M.start.rungs();
  cabinet(A.get('rungs'), s, keys, [], surfaces);
  const tap = (x, y) => surfaces.at(-1).onpointerdown([x, y]);
  tap(102, 78);
  tap(614, 230);
  assert.equal(s.best[0], 1);
  keys.r();
  for (const word of ['DOVE', 'DOTE', 'NOTE', 'VOTE']) {
    const v = R.bridge(R.chapters[0], s.logs[0]);
    const choices = R.graph[v.endpoints[0]].filter((w) => !v.used.includes(w));
    keys[(choices.indexOf(word) + 1) % 10]();
  }
  assert.equal(R.bridge(R.chapters[0], s.logs[0]).route, null);
  keys.h();
  keys.u();
  assert.ok(R.bridge(R.chapters[0], s.logs[0]).route);
  keys.t();
  keys.t();
  keys.v();
  assert.ok(s.show);
  s.logs[0] = [2, 251];
  assert.ok(!M.valid('rungs', s));
});
test('the entire 249-word book is connected with distinct hints and bounded, playable shuffle routes', () => {
  const R = require('../arcade/packs/rungs.js');
  assert.equal(R.words.length, 249);
  assert.equal(new Set(Object.values(R.clues)).size, 249);
  for (const [i, w] of R.words.entries()) {
    assert.match(w, /^[A-Z]{4}$/);
    assert.ok(R.graph[w].length <= 10);
    assert.ok(R.path('COLD', w));
    const p = R.path(...R.scramble(i));
    assert.ok(p.length >= 5 && p.length <= 13);
  }
});
test('ten alpine rescues land at gold pace through actual peak buttons and resume with climbers aboard', () => {
  const G = require('../arcade/packs/winch.js'),
    keys = {},
    frames = [];
  let s = M.start.winch();
  const mount = () => cabinet(A.get('winch'), s, keys, frames);
  const run = (n) => {
    for (let i = 0; i < 2 * n; i++) frames.at(-1)(0.05);
  };
  mount();
  for (const [j, m] of G.missions.entries()) {
    keys.x();
    for (let i = 0; i < m.ledges.length; i++) {
      for (const pad of [i + 1, 0]) {
        run(15);
        keys[pad]();
        run(33);
        keys[pad]();
        let n = 0;
        do {
          run(1);
          n++;
        } while (n < 60 && G.replay(j, s.logs[j]).aboard === (pad ? -1 : i));
        if (pad) {
          s = structuredClone(s);
          mount();
          assert.equal(G.replay(j, s.logs[j]).aboard, i);
          keys.x();
        }
      }
    }
    const v = G.replay(j, s.records[j]);
    assert.equal(v.status, 'clear', m.name);
    assert.equal(v.hits, 0);
    assert.ok(v.time <= 60 * G.par[j]);
    keys.n();
  }
  keys.r();
  const snapshot = structuredClone(s);
  keys.b();
  run(140);
  assert.deepEqual(s, snapshot);
});
test('running out of fuel, crossing a spire and a replay without a rescue do not count', () => {
  const G = require('../arcade/packs/winch.js'),
    s = M.start.winch();
  let v = G.start(0);
  for (let i = 0; i < 270; i++) G.tick(v, 75, 54);
  assert.equal(v.status, 'fuel');
  v = G.start(2);
  for (let i = 0; i < 120; i++) G.tick(v, 215, 54);
  for (let i = 0; i < 75; i++) G.tick(v, 215, 300);
  assert.equal(v.status, 'crash');
  assert.equal(v.hits, 3);
  s.records[0] = [54075];
  cabinet(A.get('winch'), s);
  assert.equal(s.records[0].length, 0);
  s.logs[1] = [54039];
  assert.ok(!M.valid('winch', s));
  s.logs[1] = [381150];
  assert.ok(!M.valid('winch', s));
});
test('drag targets clamp to the range and pause preserves the current flight', () => {
  const s = M.start.winch(),
    keys = {},
    frames = [],
    surfaces = [];
  cabinet(A.get('winch'), s, keys, frames, surfaces);
  surfaces[0].onpointerdown([305, 500]);
  frames[0](0.05);
  frames[0](0.05);
  assert.equal(s.logs[0][0], 380305);
  keys.x();
  frames[0](0.2);
  assert.equal(s.logs[0].length, 1);
  keys.n();
  keys.p();
  assert.deepEqual(s.logs[0], [380305]);
});
test('the eight solo farms can be won through the fence controls, with resumable opponent turns', () => {
  const G = require('../arcade/packs/fence.js'),
    keys = {},
    surfaces = [];
  let s = M.start.fence();
  const mount = () => cabinet(A.get('fence'), s, keys, [], surfaces);
  const paths = [
    [0, 2, 4, 6, 8, 10, 12, 14, 15, 16],
    [0, 3, 17, 8, 19, 14, 13, 12, 11, 16, 9, 21, 22, 23],
    [0, 4, 9, 20, 7, 22, 21, 16, 13, 14, 15],
    [19, 0, 4, 9, 11, 25, 26, 16, 7, 24, 23, 21, 29, 28, 13],
    [4, 3, 7, 11, 26, 24, 23, 22, 8, 27, 28, 14, 15, 18, 19, 20],
    [7, 2, 12, 16, 18, 30, 9, 8, 31, 32, 10, 6, 22, 21, 20, 3, 11, 15, 38, 37, 36, 35],
    [1, 9, 12, 15, 17, 30, 22, 2, 19, 8, 26, 27, 28, 7, 24, 32, 33, 34, 0, 37, 36, 35],
    [1, 4, 7, 14, 17, 5, 35, 29, 33, 32, 13, 37, 39, 23, 22, 21, 20],
  ];
  mount();
  for (const [j, path] of paths.entries()) {
    for (const [index, i] of path.entries()) {
      const [x, y, u, w] = G.coords(G.farms[j], i);
      surfaces.at(-1).onpointerdown([(x + u) / 2, (y + w) / 2]);
      if (s.logs[j].length === index) keys.x();
      assert.equal(s.logs[j][index], i);
      if (index % 4 === 1) {
        s = structuredClone(s);
        mount();
      }
    }
    const { v, moves } = G.match(j, path, false);
    assert.ok(s.medals[j] > 0);
    assert.equal(G.result(v), 1);
    assert.deepEqual(G.replay(j, moves), v);
    assert.ok(v.owners.every(Boolean));
    assert.equal(
      v.score[0] + v.score[1],
      v.farm.cells.reduce((a, b) => a + b.value, 0),
    );
    keys.n();
  }
});
test('enclosing adjacent fields claims both and a pond still grants a turn', () => {
  const G = require('../arcade/packs/fence.js');
  let v = G.replay(0, [0, 1, 3, 4, 9, 11]);
  const turn = v.turn;
  assert.deepEqual(G.lay(v, 10).boxes, [0, 1]);
  assert.equal(v.turn, turn);
  assert.equal(v.score[turn - 1], 3);
  assert.equal(G.lay(v, 10), null);
  v = G.start(1);
  const pond = v.farm.cells[4];
  assert.equal(pond.value, 0);
  const sides = pond.sides.filter((i) => !v.rails[i]);
  for (const i of sides.slice(0, -1)) G.lay(v, i);
  const who = v.turn;
  assert.equal(G.consequences(v, sides.at(-1)).gain, 0);
  G.lay(v, sides.at(-1));
  assert.equal(v.turn, who);
});
test('local parcel games, replays and solo undo preserve the other board', () => {
  const keys = {},
    s = M.start.fence(),
    click = cabinet(A.get('fence'), s, keys);
  keys.x();
  assert.deepEqual(s.logs[0], [0]);
  keys.t();
  keys.x();
  keys.x();
  assert.deepEqual(s.logs[8], [0, 1]);
  keys.b();
  keys.ArrowRight();
  keys.x();
  keys.u();
  assert.equal(s.logs[8].length, 2);
  click('Return');
  keys.t();
  keys.u();
  assert.deepEqual(s.logs[0], []);
  assert.equal(s.logs[8].length, 2);
  assert.ok(!s.medals.some(Boolean));
  s.logs[8] = [0, 0];
  assert.ok(!M.valid('fence', s));
});
test('mint balance proves every forgery within budget through coin controls', () => {
  const G = require('../arcade/packs/mint.js');
  let runs = 0;
  for (const [k, [, n, , limit]] of G.cases.entries())
    for (const [i, p] of G.suspects(k).entries()) {
      const s = M.start.mint(),
        keys = {};
      s.page = k;
      s.seeds[k] = i;
      cabinet(A.get('mint'), s, keys);
      while (!s.medals[k]) {
        assert.ok(s.logs[k].length < limit);
        const a = G.solve(k, i, s.logs[k]).a,
          w = G.plan(a, n);
        for (let j = 0; j < n; j++) for (let m = 0; m < +w[j]; m++) keys['abcdefghijkl'[j]]();
        assert.equal(s.pans[k], w);
        keys.x();
      }
      assert.deepEqual(G.solve(k, i, s.logs[k]).a, [p]);
      assert.equal(s.medals[k], 2);
      runs++;
    }
  assert.equal(runs, 226);
});
test('mint restores both trays and recovers from a wasted weighing without spoiling the answer', () => {
  let s = M.start.mint();
  const keys = {},
    surfaces = [];
  let click = cabinet(A.get('mint'), s, keys, [], surfaces);
  surfaces[0].onpointerdown([167, 176]);
  keys.x();
  assert.equal(s.logs[0].length, 0);
  keys.b();
  keys.b();
  keys.x();
  keys.a();
  keys.b();
  keys.b();
  s = JSON.parse(JSON.stringify(s));
  click = cabinet(A.get('mint'), s, keys);
  assert.equal(s.pans[0], '1200');
  keys.x();
  assert.deepEqual(s.logs[0], ['1200', '1200']);
  assert.equal(s.medals[0], 0);
  keys.z();
  click('Suggest split');
  keys.x();
  assert.equal(s.medals[0], 1);
  click('Fresh case');
  assert.notEqual(s.seeds[0], 3);
  assert.equal(s.hints[0], 0);
  assert.deepEqual(s.logs[0], []);
  assert.equal(s.medals[0], 1);
  for (const w of ['2200', '120', '1234', '0000', null]) {
    s.logs[0] = [w];
    assert.equal(M.valid('mint', s), false);
  }
});
test('mint opposite forgeries can cancel on the same pan or reinforce across pans', () => {
  const G = require('../arcade/packs/mint.js');
  assert.equal(G.tilt('1122', [1, -2]), 1);
  assert.equal(G.tilt('1122', [1, -3]), 2);
  assert.equal(G.tilt('1122', [3, -1]), 0);
  const s = M.start.mint(),
    keys = {};
  cabinet(A.get('mint'), s, keys);
  keys.a();
  keys.ArrowLeft();
  keys['?']();
  keys.x();
  keys.ArrowRight();
  assert.equal(s.pans[0], '1000');
  assert.equal(s.logs[9].length, 1);
});
test('bowling perfect game through all five lane surfaces restores after every roll', () => {
  const G = require('../arcade/packs/bowl.js');
  let s = M.start.bowl(),
    keys = {},
    frames = [],
    surfaces = [];
  let click = cabinet(A.get('bowl'), s, keys, frames, surfaces);
  for (const [j, [aim, hook]] of [
    [-10, 0],
    [-10, 1],
    [-10, 0],
    [-40, 0],
    [-10, 0],
    [-10, 0],
    [-10, 0],
  ].entries()) {
    surfaces.at(-1).onpointerdown([165 + aim, 150]);
    while (s.drafts[0][2] !== hook) keys[s.drafts[0][2] < hook ? 'e' : 'q']();
    click('Roll');
    keys.m();
    keys.x();
    keys.s();
    for (let i = 0; i < 22; i++) frames.at(-1)(0.08);
    assert.equal(s.logs[0].length, j + 1);
    assert.equal(s.mode, 0);
    s = JSON.parse(JSON.stringify(s));
    frames = [];
    click = cabinet(A.get('bowl'), s, keys, frames, surfaces);
  }
  assert.deepEqual(G.tally(G.match(false, s.logs[0]).cards[0]), [30, 60, 90, 120, 150]);
  assert.equal(s.best, 150);
  click('New game');
  assert.equal(s.logs[0].length, 0);
  assert.equal(s.best, 150);
});
test('bowling spare club has eleven achievable racks and stores duel turns separately', () => {
  const s = M.start.bowl(),
    keys = {},
    frames = [],
    surfaces = [];
  const click = cabinet(A.get('bowl'), s, keys, frames, surfaces);
  const roll = () => {
    keys.x();
    for (let i = 0; i < 23; i++) frames[0](0.08);
  };
  keys.m();
  keys.ArrowLeft();
  roll();
  keys.a();
  assert.deepEqual(s.drafts[2], [-10, 0, 0, 300]);
  keys.m();
  for (const [j, [aim, hook]] of [
    [0, 0],
    [-10, 0],
    [20, -1],
    [0, -1],
    [-10, -1],
    [30, 0],
    [0, 1],
    [-10, -1],
    [-10, 2],
    [60, -1],
    [50, -3],
  ].entries()) {
    click('Reset aim');
    surfaces[0].onpointerdown([165 + aim, 203]);
    for (let i = 0; i < Math.abs(hook); i++) keys[hook > 0 ? 'e' : 'q']();
    roll();
    assert.ok(s.clear & (1 << j), 'Rack ' + j);
    keys[']']();
  }
  assert.equal(s.clear, 2047);
  assert.equal(s.logs[0].length, 0);
  assert.deepEqual(s.logs[1], [[0, -10, 0, 300]]);
  for (const bad of [[0, 130, 0, 240], [null, 0, 0, 300], [0, 0, 0, 0], true]) {
    s.drafts[0] = bad;
    assert.equal(M.valid('bowl', s), false);
  }
});
test('bowling scores pending bonuses, split racks, gutters and final spares', () => {
  const G = require('../arcade/packs/bowl.js'),
    card = G.sheet();
  G.record(card, 0);
  G.record(card, 3);
  assert.deepEqual(G.tally(card), []);
  G.record(card, 0);
  assert.deepEqual(G.tally(card), [20]);
  G.record(card, 1023);
  G.record(card, 1023);
  G.record(card, 7);
  G.record(card, 1);
  G.record(card, 1);
  G.record(card, 0);
  assert.equal(card.mask, 1023);
  G.record(card, 0);
  assert.deepEqual(G.tally(card), [20, 30, 30, 39, 59]);
  assert.equal(G.symbols(card.frames[4]), '9 / X');
  assert.equal(G.symbols([10, 0, 10]), 'X – /');
  assert.equal(G.simulate(1023, 2, [100, 120, 3, 240]), 1023);
});
test('pip pilgrim reaches par through every trail with midpoint restores', () => {
  const G = require('../arcade/packs/pip.js'),
    keys = {},
    frames = [];
  let s = M.start.pip();
  cabinet(A.get('pip'), s, keys, frames);
  for (const [j, path] of G.routes.entries()) {
    for (const [i, ch] of [...path].entries()) {
      if (i === Math.floor(path.length / 2)) {
        s = JSON.parse(JSON.stringify(s));
        cabinet(A.get('pip'), s, keys, frames);
      }
      keys.h();
      keys[['ArrowUp', 'ArrowRight', 'ArrowDown', 'ArrowLeft']['urdl'.indexOf(ch)]]();
      frames.at(-1)(0.08);
      frames.at(-1)(0.08);
    }
    assert.equal(s.best[j], path.length);
    assert.equal(s.logs[j], path);
    assert.ok(G.win(G.replay(j, path)));
    keys[']']();
  }
  assert.equal(s.page, 0);
});
test('pip glass collapses behind the pilgrim while undo repairs it and ice consumes a single move', () => {
  const G = require('../arcade/packs/pip.js'),
    s = M.start.pip(),
    surfaces = [],
    keys = {};
  s.page = 3;
  cabinet(A.get('pip'), s, keys, [], surfaces);
  for (let i = 0; i < 3; i++) surfaces[0].onpointerdown([420, 60]);
  assert.equal(s.logs[3], 'rrr');
  assert.equal(G.replay(3, s.logs[3]).broken, 4);
  keys.ArrowLeft();
  assert.equal(s.logs[3], 'rrr');
  keys.z();
  assert.equal(G.replay(3, s.logs[3]).broken, 0);
  keys[']']();
  keys[']']();
  keys.ArrowRight();
  assert.equal(G.replay(5, s.logs[5]).pos, 3);
  assert.equal(s.logs[5], 'r');
  for (const bad of ['x', 'r'.repeat(251), null]) {
    s.logs[0] = bad;
    assert.equal(M.valid('pip', s), false);
  }
});
test('pip die keeps 24 orientations and each standard move reverses cleanly', () => {
  const G = require('../arcade/packs/pip.js'),
    set = new Set(['123']);
  for (const id of set) {
    const a = [...id].map(Number);
    for (let i = 0; i < 4; i++) {
      const b = G.roll(a, i);
      set.add(b.join(''));
      assert.deepEqual(G.roll(b, (i + 2) % 4), a);
    }
  }
  assert.equal(set.size, 24);
  assert.equal(G.win(G.replay(0, 'dddrrr')), false);
  assert.equal(G.replay(0, 'l').pos, 0);
});
test('toads win all eight ponds against computer jumps, including reload during its turn', () => {
  const G = require('../arcade/packs/toads.js'),
    plans = [
      '3306615437220510',
      '6247143154012637',
      '5104336245137660',
      '2301167015073624',
      '6036435145136670',
      '6251007377214016',
      '6150063773455664',
      '5137006261160033',
    ],
    keys = {};
  let frames = [],
    s = M.start.toads();
  cabinet(A.get('toads'), s, keys, frames);
  for (const [k, path] of plans.entries()) {
    for (let i = 0; i < 16; i += 2) {
      const m = +path[i];
      keys[m < 4 ? 'a' : 'd']();
      keys[(m % 4) + 1]();
      keys.x();
      keys.x();
      assert.equal(s.logs[k], path.slice(0, i + 1));
      if (i === 8) {
        s = JSON.parse(JSON.stringify(s));
        frames = [];
        cabinet(A.get('toads'), s, keys, frames);
      }
      for (let j = 0; j < 10; j++) frames.at(-1)(0.08);
      assert.equal(s.logs[k], path.slice(0, i + 2));
    }
    assert.ok(s.best[k] > 0);
    assert.equal(s.best[k], G.margin(G.replay(k, path)));
    keys.ArrowRight();
  }
});
test('toads ride only when stacked and score the trailing frog twice', () => {
  const G = require('../arcade/packs/toads.js');
  let a = G.start(0);
  assert.equal(G.landing(a, 0).stack, '0');
  a = G.replay(0, '33');
  assert.equal(G.landing(a, 1).stack, '02');
  a = G.play(a, 1);
  assert.deepEqual(a.p, [6, 0, 6, 0]);
  assert.equal(G.landing(a, 2).stack, '2');
  a = G.play(a, 2);
  assert.deepEqual(a.p, [6, 0, 9, 0]);
  assert.equal(G.landing(G.start(1), 2).pos, 5);
  assert.equal(G.landing(G.start(3), 2).pos, 2);
  assert.equal(G.scoreTeam(G.play(a, 6), 0), 12);
});
test('toads switch between local and CPU games, guard spent cards and undo a pending jump', () => {
  const s = M.start.toads(),
    keys = {},
    surfaces = [],
    frames = [];
  cabinet(A.get('toads'), s, keys, frames, surfaces);
  const tap = surfaces[0].onpointerdown;
  tap([170, 432]);
  tap([590, 438]);
  keys.x();
  assert.equal(s.logs[0], '7');
  keys.z();
  for (let i = 0; i < 15; i++) frames[0](0.08);
  assert.equal(s.logs[0], '');
  keys.m();
  keys.x();
  keys.x();
  keys[1]();
  keys.x();
  keys.z();
  assert.equal(s.logs[8], '001');
  keys.m();
  assert.equal(s.logs[0], '');
  assert.equal(s.logs[8], '001');
  for (const bad of ['004', 'x', '01230123012301230', false]) {
    s.logs[0] = bad;
    assert.equal(M.valid('toads', s), false);
  }
});
test('ember watch saves every valley at gold through taps and tool switches with restores', () => {
  const G = require('../arcade/packs/ember.js'),
    plans = [
      [73],
      [89, 59],
      [45, 85, 19, 59],
      [11, 98],
      [73, 98, 35, 36],
      [88, 84, 23, 13, 5, 112],
      [81, 14, 5, 76],
      [73, 66, 70],
      [49, 65],
      [85, 98, 67, 36, 112],
      [70, 101, 69],
      [79, 83, 57, 19, 52],
    ],
    keys = {},
    surfaces = [];
  let s = M.start.ember();
  cabinet(A.get('ember'), s, keys, [], surfaces);
  for (const [k, path] of plans.entries()) {
    for (const [j, m] of path.entries()) {
      if (m === 112) keys.t();
      else {
        keys[m < 56 ? 'f' : 'w']();
        const i = m % 56;
        surfaces.at(-1).onpointerdown([46 + 67 * (i % 8), 92 + 64 * (i >> 3)]);
      }
      keys.x();
      assert.deepEqual(s.logs[k], path.slice(0, j + 1));
      s = JSON.parse(JSON.stringify(s));
      cabinet(A.get('ember'), s, keys, [], surfaces);
    }
    assert.equal(s.best[k], G.par[k] + 1);
    assert.equal(G.grade(G.replay(k, path)), s.best[k]);
    keys[']']();
  }
});
test('ember watch forecasts do not wrap the map or ignite a second generation in the same turn', () => {
  const G = require('../arcade/packs/ember.js'),
    a = G.start(0);
  assert.deepEqual(G.area(a, 56), [0, 8]);
  assert.deepEqual([...G.spread(a).danger], [18, 26, 34]);
  const b = G.play(a, 112);
  assert.equal(b.map[25], 'x');
  assert.equal(b.map[26], 'F');
  assert.equal(b.map[27], '.');
  assert.equal(G.play(a, 26).map[26], '#');
  assert.equal(G.valid(a, 25), false);
  const c = G.play(a, 82);
  assert.equal(c.tank, 1);
  assert.equal(G.done(c), true);
  assert.equal(G.trees(c), 50);
  assert.ok(!G.valid(c, 112));
});
test('ember watch cabin loss, undo, supply exhaustion and save limits', () => {
  const s = M.start.ember(),
    G = require('../arcade/packs/ember.js'),
    keys = {};
  let click = cabinet(A.get('ember'), s, keys);
  for (let i = 0; i < 5; i++) {
    keys.t();
    keys.x();
  }
  assert.ok(G.replay(0, s.logs[0]).lost > 0);
  keys.z();
  assert.equal(G.done(G.replay(0, s.logs[0])), false);
  click('Retry');
  keys.x();
  assert.equal(s.best[0], 51);
  keys.z();
  assert.equal(s.best[0], 51);
  assert.equal(G.valid({ ...G.start(0), tank: 0 }, 73), false);
  for (const bad of [[113], [1.5], [-1], null, Array(6).fill(112)]) {
    s.logs[0] = bad;
    assert.equal(M.valid('ember', s), false);
  }
});
test('haul delivers gold to all ten ports through real module selections and restores', () => {
  const G = require('../arcade/packs/haul.js'),
    paths = [
      [5, 41, 57, 35, 9, 5],
      [19, 57, 21, 25, 19, 5, 9, 9],
      [35, 25, 54, 51, 3, 21, 5, 3],
      [22, 3, 53, 53, 3, 42, 3, 9],
      [54, 41, 3, 38, 41, 41, 5, 12],
      [41, 9, 21, 25, 19, 5, 53, 9, 5],
      [53, 3, 5, 60, 35, 53, 57, 19, 3],
      [22, 3, 51, 19, 12, 6, 28, 5],
      [21, 35, 5, 5, 60, 37, 9, 6, 9],
      [22, 3, 3, 51, 25, 9, 10, 19, 5, 12],
    ],
    keys = {};
  let s = M.start.haul();
  cabinet(A.get('haul'), s, keys);
  for (const [k, p] of paths.entries()) {
    for (const [i, m] of p.entries()) {
      const needed = [0, 1, 2, 3].filter((j) => m & (1 << j));
      for (const j of [0, 1])
        if (!needed.includes(j)) {
          keys[j + 1]();
          keys[needed.filter((v) => v > 1).shift() + 1]();
          needed.splice(
            needed.findIndex((v) => v > 1),
            1,
          );
        }
      if (m >= 16) keys[4 + Math.floor(m / 16)]();
      keys.x();
      assert.deepEqual(s.logs[k], p.slice(0, i + 1));
      s = JSON.parse(JSON.stringify(s));
      cabinet(A.get('haul'), s, keys);
    }
    assert.ok(s.best[k] >= G.goldGoals[k]);
    assert.equal(G.result(G.replay(k, p)), s.best[k]);
    keys.ArrowRight();
  }
});
test('haul deck installs purchases first, recycles the discard and prevents overspending', () => {
  const G = require('../arcade/packs/haul.js'),
    a = G.start(0),
    b = G.play(a, 19);
  assert.equal(b.hand[0], a.shop[0]);
  assert.equal(b.ore, 0);
  assert.equal(b.deck.length, 1);
  assert.equal(b.bin.length, 4);
  const c = G.play(b, 3);
  assert.equal(c.hand.length + c.deck.length + c.bin.length, 9);
  assert.equal(c.bin.length, 0);
  assert.equal(G.play(b, 19), b);
  assert.deepEqual(G.replay(0, [19, 3]), c);
  const v = { ...a, hand: [10, 9, 1, 2] };
  assert.equal(G.forecast(v, 3).skip, 4);
  assert.equal(G.forecast(v, 3).pos, 5);
  assert.equal(G.forecast(v, 3).hit, 2);
  assert.equal(G.forecast({ ...a, hand: [11, 1, 0, 0] }, 3).hit, 3);
});
test('haul pointer swaps, inspector locks, failure, undo and save limits', () => {
  const s = M.start.haul(),
    keys = {},
    surfaces = [];
  const click = cabinet(A.get('haul'), s, keys, [], surfaces);
  const tap = surfaces[0].onpointerdown;
  tap([96, 190]);
  tap([440, 182]);
  tap([125, 355]);
  keys.d();
  keys.x();
  assert.deepEqual(s.logs[0], []);
  keys.d();
  keys.x();
  assert.deepEqual(s.logs[0], [22]);
  click('Undo');
  assert.deepEqual(s.logs[0], []);
  const G = require('../arcade/packs/haul.js');
  const loss = G.replay(9, Array(11).fill(3));
  assert.ok(G.over(loss));
  assert.equal(G.result(loss), 0);
  for (const bad of [[0], [7], [64], null, Array(10).fill(3)]) {
    s.logs[0] = bad;
    assert.equal(M.valid('haul', s), false);
  }
});
test('archery clears twelve ranges with 36 distinct in-round draws, moving targets and restores', () => {
  const G = require('../arcade/packs/archery.js'),
    plans = [
      [
        [0, 36, 65],
        [0, 29, 70],
        [0, 24, 75],
      ],
      [
        [0, 40, 75],
        [0, 35, 80],
        [0, 32, 85],
      ],
      [
        [0, 38, 70],
        [0, 23, 75],
        [0, 16, 80],
      ],
      [
        [0, 26, 80],
        [0, 22, 85],
        [0, 18, 90],
      ],
      [
        [0, 33, 65],
        [20, 32, 70],
        [40, 31, 75],
      ],
      [
        [0, 29, 70],
        [0, 21, 75],
        [0, 16, 80],
      ],
      [
        [0, 40, 70],
        [0, 31, 75],
        [20, 25, 80],
      ],
      [
        [0, 27, 75],
        [0, 21, 80],
        [0, 18, 85],
      ],
      [
        [0, 28, 80],
        [0, 20, 85],
        [30, 53, 70],
      ],
      [
        [0, 49, 60],
        [0, 40, 65],
        [0, 34, 70],
      ],
      [
        [90, 38, 70],
        [120, 21, 75],
        [140, 21, 80],
      ],
      [
        [40, 35, 70],
        [50, 31, 75],
        [60, 28, 80],
      ],
    ],
    keys = {},
    surfaces = [];
  let s = M.start.archery(),
    frames = [];
  cabinet(A.get('archery'), s, keys, frames, surfaces);
  for (const [k, shots] of plans.entries()) {
    for (const [j, [t, angle, power]] of shots.entries()) {
      const tap = surfaces.at(-1).onpointerdown;
      tap([105 + (524 * t) / (G.events[k][3] - 1), 524]);
      tap([131 + (61 * (power - 60)) / 5, 470]);
      tap([62 + 210 * Math.cos((angle * Math.PI) / 180), 312 - 210 * Math.sin((angle * Math.PI) / 180)]);
      assert.deepEqual(s.aim[k], [t, angle, power]);
      keys.x();
      keys.z();
      keys[']']();
      keys.x();
      for (let n = 0; n < 54; n++) frames.at(-1)(0.08);
      assert.equal(s.logs[k].length, j + 1);
      assert.equal(G.total(k, s.logs[k]), 10 * (j + 1));
      s = JSON.parse(JSON.stringify(s));
      frames = [];
      cabinet(A.get('archery'), s, keys, frames, surfaces);
    }
    assert.equal(s.best[k], 30);
    keys[']']();
  }
});
test('archery preview, undo and spent draw controls restore the original aim', () => {
  let s = M.start.archery();
  const keys = {},
    frames = [],
    surfaces = [];
  const click = cabinet(A.get('archery'), s, keys, frames, surfaces);
  keys.h();
  keys.ArrowDown();
  keys.ArrowRight();
  keys.x();
  for (let i = 0; i < 40; i++) frames[0](0.08);
  surfaces[0].onpointerdown([375, 460]);
  assert.notEqual(s.aim[0][2], 80);
  click('Undo');
  assert.deepEqual(s.aim[0], [10, 24, 80]);
  for (const bad of [
    [
      [0, 30, 80],
      [5, 10, 80],
    ],
    [[200, 30, 75]],
    [[0, 25, 64]],
    [[1, 4, 85]],
    null,
  ]) {
    s.logs[0] = bad;
    assert.equal(M.valid('archery', s), false);
  }
});
test('archery gate and boundary misses stay reproducible across timing changes', () => {
  const G = require('../arcade/packs/archery.js');
  assert.equal(G.flight(4, 0, 25, 80).reason, 'gate');
  assert.equal(G.flight(0, 0, 60, 100).reason, 'bounds');
  assert.equal(G.flight(11, 40, 35, 70).points, 10);
  assert.notEqual(G.flight(11, 0, 35, 70).points, 10);
});
test('inn has exactly one solution per night among all potentially reachable room arrangements', () => {
  const G = require('../arcade/packs/inn.js');
  const queue = ['012345678'],
    seen = new Set(queue);
  for (const v of queue)
    for (let i = 0; i < 12; i++) {
      const next = G.slide(v, i);
      if (!seen.has(next)) {
        seen.add(next);
        queue.push(next);
      }
    }
  assert.equal(queue.length, 181440);
  for (const [name, rules, p, limit, end] of G.nights) {
    assert.ok(G.check(end, rules).every(Boolean));
    const unique = queue.filter((v) => G.check([...v].map((i) => p[i]).join(''), rules).every(Boolean));
    assert.equal(unique.length, 1, name);
    assert.equal(G.route(p, end).length, limit);
  }
});
test('inn shifts solve every night at par with guest inspections, hints and saved positions', () => {
  const G = require('../arcade/packs/inn.js'),
    keys = {},
    surfaces = [];
  let s = M.start.inn();
  cabinet(A.get('inn'), s, keys, [], surfaces);
  for (const [i, [name, rules, p, par, end]] of G.nights.entries()) {
    const path = G.route(p, end);
    surfaces.at(-1).onpointerdown([106, 121]);
    keys.h();
    for (const [j, ch] of [...path].entries()) {
      keys['qawsedrftgyu'[parseInt(ch, 12)]]();
      if (j === 0) {
        s = JSON.parse(JSON.stringify(s));
        cabinet(A.get('inn'), s, keys, [], surfaces);
      }
    }
    assert.equal(s.best[i], par);
    assert.equal(G.replay(i, s.logs[i]), end);
    keys.ArrowRight();
  }
});
test('inn uses wall distance without wrapping and a three-shift cycle restores the floor', () => {
  const G = require('../arcade/packs/inn.js'),
    p = '012345678';
  assert.deepEqual(G.check(p, 'BCaH').slice(0, 4), [true, true, false, false]);
  assert.equal(G.check(p, 'i')[0], true);
  assert.equal(G.check(p, 'C')[0], false);
  for (let i = 0; i < 12; i++) {
    const a = G.slide(p, i);
    assert.equal(G.slide(a, i ^ 1), p);
    assert.equal(G.slide(G.slide(a, i), i), p);
  }
  const s = M.start.inn(),
    keys = {},
    surfaces = [];
  cabinet(A.get('inn'), s, keys, [], surfaces);
  surfaces[0].onpointerdown([417, 120]);
  assert.equal(s.logs[0], '1');
  keys.z();
  assert.equal(s.logs[0], '');
  s.logs[0] = 'c';
  assert.equal(M.valid('inn', s), false);
});
test('crag gold ascents move each limb through the canvas with saved holds and star detours', () => {
  const G = require('../arcade/packs/crag.js'),
    paths = [
      [22, 88, 165, 225, 8, 158, 67, 2],
      [89, 173, 239, 17, 160, 226, 69, 4],
      [23, 90, 165, 223, 83, 74, 157, 1, 66],
      [22, 89, 165, 223, 75, 156, 2, 68],
      [24, 90, 231, 159, 9, 226, 69, 3],
      [24, 90, 231, 157, 15, 82, 216, 0, 79, 65],
      [36, 23, 90, 231, 159, 84, 226, 3, 69],
      [35, 23, 90, 165, 224, 10, 77, 151, 68, 1],
      [98, 237, 95, 22, 165, 14, 81, 223, 150, 68, 2],
      [29, 24, 90, 231, 159, 84, 226, 4, 70],
      [24, 91, 165, 224, 84, 82, 22, 156, 1, 66],
      [30, 89, 165, 231, 84, 81, 14, 150, 217, 68, 2],
    ],
    keys = {},
    surfaces = [];
  let s = M.start.crag(),
    frames = [];
  cabinet(A.get('crag'), s, keys, frames, surfaces);
  for (const [k, path] of paths.entries()) {
    const init = G.start(k);
    assert.equal(init.map.length, 56);
    assert.ok(init.pos.every((i) => init.map[i] === 'o'));
    assert.equal(G.advice(init, G.par[k] + 6).cost, G.par[k]);
    assert.equal(G.advice(init, G.par[k] - 1), undefined);
    for (const [j, cmd] of path.entries()) {
      const i = cmd % 64;
      keys[(cmd >> 6) + 1]();
      surfaces.at(-1).onpointerdown([39 + (i % 7) * 69, 43 + Math.floor(i / 7) * 70]);
      frames.at(-1)(0.08);
      assert.deepEqual(s.logs[k], path.slice(0, j + 1));
      if (j === 4) {
        s = JSON.parse(JSON.stringify(s));
        frames = [];
        cabinet(A.get('crag'), s, keys, frames, surfaces);
      }
    }
    assert.ok(G.won(G.replay(k, path)));
    assert.equal(s.best[k], G.par[k]);
    keys[']']();
  }
});
test('crag rejects crossed limbs, occupied holds, restricted grips and a missed star', () => {
  const G = require('../arcade/packs/crag.js'),
    a = G.start(0);
  assert.equal(G.reach(a, 0, 39), undefined);
  assert.equal(G.reach(a, 0, 26), undefined);
  assert.equal(G.reach(a, 2, 24), undefined);
  assert.equal(G.reach(G.start(4), 0, 31), undefined);
  assert.equal(G.won({ ...a, pos: [2, 3, 23, 24] }), false);
  assert.equal(G.reach(a, 0, 22).cost, 1);
  assert.equal(G.reach(a, 0, 16), undefined);
  assert.equal(G.reach(a, 0, 25).cost, 2);
});
test('crag hints, undo and saved energy survive changing walls', () => {
  let s = M.start.crag();
  const keys = {},
    surfaces = [];
  const click = cabinet(A.get('crag'), s, keys, [], surfaces);
  keys.h();
  keys.x();
  assert.deepEqual(s.logs[0], [22]);
  keys[']']();
  keys['[']();
  click('Undo');
  assert.deepEqual(s.logs[0], []);
  surfaces[0].onpointerdown([585, 135]);
  keys.ArrowUp();
  keys.ArrowUp();
  keys.x();
  assert.deepEqual(s.logs[0], [89]);
  for (const bad of [[56], [248], [null], [-1], Array(21).fill(1)]) {
    s.logs[0] = bad;
    assert.equal(M.valid('crag', s), false);
  }
});
test('circus hits every beat at both tempos and restores in the middle of all twelve acts', () => {
  const G = require('../arcade/packs/circus.js'),
    keys = {},
    surfaces = [];
  let s = M.start.circus(),
    frames = [];
  cabinet(A.get('circus'), s, keys, frames, surfaces);
  for (let mode = 0; mode < 2; mode++) {
    for (let k = 0; k < 12; k++) {
      const r = G.routine(k),
        id = k + 12 * mode,
        dt = r.pace / 60 / (mode ? 0.65 : 1);
      keys.x();
      for (let i = 0; i < r.length; i++) {
        if (i === 6) {
          s = JSON.parse(JSON.stringify(s));
          frames = [];
          cabinet(A.get('circus'), s, keys, frames, surfaces);
          assert.equal(s.logs[id].length, 6);
          keys.x();
        }
        for (let j = 0; j < 25; j++) frames.at(-1)((dt * (i === 0 || i === 6 ? 1.3 : 1)) / 25);
        if (i % 2) keys[r.sequence[i]]();
        else
          surfaces
            .at(-1)
            .onpointerdown([
              20 + ((r.choices.indexOf(r.sequence[i]) + 0.5) * 600) / r.choices.length,
              450,
            ]);
        assert.equal(s.logs[id][i], +r.sequence[i] * 100 + 50);
      }
      assert.equal(s.best[id], r.length * 3);
      keys.ArrowRight();
    }
    keys.m();
  }
});
test('circus patterns conserve the props and have exactly one catch on each beat', () => {
  const G = require('../arcade/packs/circus.js');
  for (let k = 0; k < 12; k++) {
    let a = G.start(k);
    assert.equal(a.arcs.length, a.n);
    for (const ch of a.sequence) {
      const incoming = a.arcs.filter((p) => p.beat + p.height === a.step);
      assert.equal(incoming.length, 1);
      const [x, y] = G.location(incoming[0], a.step);
      assert.equal(x, a.step % 2 === 0 ? 138 : 502);
      assert.equal(y, 340);
      a = G.play(a, +ch * 100 + 50);
      assert.equal(new Set(a.arcs.map((p) => p.id)).size, a.n);
    }
  }
});
test('circus drops mistimed catches and locks a failed act until encore', () => {
  const s = M.start.circus(),
    keys = {},
    frames = [];
  const click = cabinet(A.get('circus'), s, keys, frames);
  keys.x();
  keys[3]();
  assert.equal(s.logs[0].length, 0);
  for (let j = 0; j < 12; j++) frames[0](0.08);
  keys[1]();
  keys[3]();
  assert.deepEqual(s.logs[0], [150]);
  keys.x();
  for (let j = 0; j < 50; j++) frames[0](0.08);
  assert.equal(s.logs[0].length, 1);
  keys.x();
  for (let j = 0; j < 55; j++) frames[0](0.08);
  assert.deepEqual(s.logs[0], [150, 0, 0]);
  assert.equal(s.best[0], 0);
  click('Encore');
  assert.deepEqual(s.logs[0], []);
  for (const bad of [[1], [799], null, Array(14).fill(0)]) {
    s.logs[0] = bad;
    assert.equal(M.valid('circus', s), false);
  }
});
test('reel has one continuous cut for each short and awards gold after screening through the controls', () => {
  const G = require('../arcade/packs/reel.js'),
    keys = {};
  let s = M.start.reel(),
    frames = [];
  cabinet(A.get('reel'), s, keys, frames);
  for (let k = 0; k < 12; k++) {
    const answers = G.continuations(k);
    assert.equal(answers.length, 1);
    const path = [...answers[0]].map((c) => G.layouts[k].indexOf(c)).join('');
    assert.equal(path.length, G.films[k][3].length);
    for (const [j, c] of [...path].entries()) {
      keys[+c + 1]();
      keys.x();
      assert.equal(s.orders[k], path.slice(0, j + 1));
      if (j === 3) {
        s = JSON.parse(JSON.stringify(s));
        frames = [];
        cabinet(A.get('reel'), s, keys, frames);
      }
    }
    assert.equal(s.awards[k], 0);
    keys[' ']();
    assert.equal(s.awards[k], 2);
    keys[' ']();
    keys.z();
    assert.equal(s.orders[k], path);
    keys[' ']();
    for (let t = 0; t < 180; t++) frames.at(-1)(0.08);
    keys.ArrowRight();
  }
});
test('reel identifies missing props, swaps slots and saves assisted clears independently', () => {
  const G = require('../arcade/packs/reel.js'),
    s = M.start.reel(),
    keys = {},
    surfaces = [];
  const click = cabinet(A.get('reel'), s, keys, [], surfaces);
  const tap = surfaces[0].onpointerdown;
  tap([215, 453]);
  keys.x();
  keys.x();
  assert.equal(s.orders[0], '10');
  keys[' ']();
  assert.equal(s.tries[0], 1);
  keys.z();
  keys[4]();
  keys.x();
  tap([70, 40]);
  tap([209, 43]);
  assert.equal(s.orders[0], '31');
  assert.equal(G.cut(0, G.arrange(0, s.orders[0])).frames.length, 2);
  for (let i = 0; i < 3; i++) {
    keys.h();
    keys.x();
  }
  click('Screen cut');
  assert.equal(s.awards[0], 1);
  click('Rewind');
  click('Rewind');
  assert.equal(s.tries[0], 0);
  assert.equal(s.awards[0], 1);
});
test('reel cuts respect off-screen props, partial dead ends and reject duplicated clips', () => {
  const G = require('../arcade/packs/reel.js'),
    s = M.start.reel();
  assert.equal(G.cut(2, '4').frames.length, 1);
  assert.deepEqual(G.continuations(2, '4'), []);
  assert.equal(G.details(0, 'aC'), '−Key +Cake');
  for (const bad of ['00', '5', 'b', null]) {
    s.orders[0] = bad;
    assert.equal(M.valid('reel', s), false);
  }
});
test('sowing wins against all eight computer gardeners through the controls with mid-turn restores', () => {
  const G = require('../arcade/packs/sowing.js'),
    plans = [
      '003250223102154050110214051304155',
      '001150305020354050020501022504050304',
      '02142511224030011302133405200',
      '1001145133215114200115020',
      '00302422105022435431032215140324102',
      '120440233511554021433405225531221433250415500',
      '332035220015022113021325',
      '1124134330511021441314355405425025540305013153122413243550011',
    ],
    keys = {};
  let s = M.start.sowing(),
    frames = [];
  cabinet(A.get('sowing'), s, keys, frames);
  for (const [k, path] of plans.entries()) {
    for (let j = 0; j < path.length; j += 2) {
      keys[+path[j] + 1]();
      keys.x();
      assert.equal(s.logs[k], path.slice(0, j + 1));
      keys.x();
      if (j === 4) {
        s = JSON.parse(JSON.stringify(s));
        frames = [];
        cabinet(A.get('sowing'), s, keys, frames);
      }
      for (let n = 0; n < 35; n++) frames.at(-1)(0.08);
      assert.equal(s.logs[k], path.slice(0, j + 2));
    }
    const a = G.replay(k, path);
    assert.ok(a.done && s.best[k] > 0);
    assert.equal(s.best[k], a.stores[0] - a.stores[1]);
    assert.equal(
      a.cups.concat(a.stores).reduce((n, i) => n + i),
      2 * (a.target - 1),
    );
    keys.ArrowRight();
  }
});
test('sowing protects a bare row, chains captures and skips the source on long laps', () => {
  const G = require('../arcade/packs/sowing.js'),
    a = G.start(0);
  const b = G.sow(a, 5);
  assert.equal(b.stores[0], 6);
  assert.deepEqual(b.chain, [7, 6]);
  const bare = { ...a, cups: [1, 2, 2, 2, 2, 2, 0, 0, 0, 0, 0, 0] };
  assert.deepEqual(G.legal(bare), [4, 5]);
  bare.cups[6] = 1;
  const keep = G.sow(bare, 4);
  assert.ok(keep.spared);
  assert.equal(keep.stores[0], 0);
  assert.equal(keep.cups[6], 2);
  const lap = G.sow({ ...a, cups: [14, 0, 0, 0, 0, 0, 1, 1, 1, 1, 1, 1] }, 0);
  assert.equal(lap.path.length, 14);
  assert.equal(lap.cups[0], 0);
  assert.equal(lap.cups[1], 2);
  assert.ok(G.sow({ ...a, dry: 15 }, 0).sweep);
  assert.ok(G.sow({ ...a, turn: 99 }, 0).sweep);
});
test('sowing local board uses opposite rows, cancels pending AI and rejects broken records', () => {
  const s = M.start.sowing(),
    keys = {},
    frames = [],
    surfaces = [];
  cabinet(A.get('sowing'), s, keys, frames, surfaces);
  const tap = surfaces[0].onpointerdown;
  tap([627, 296]);
  keys.x();
  keys.z();
  for (let i = 0; i < 35; i++) frames[0](0.08);
  assert.equal(s.logs[0], '');
  keys.m();
  tap([92, 296]);
  keys.x();
  for (let i = 0; i < 10; i++) frames[0](0.08);
  tap([628, 158]);
  keys.x();
  keys.z();
  assert.equal(s.logs[8], '00');
  keys.m();
  assert.equal(s.logs[0], '');
  for (const bad of ['7', '1'.repeat(101), false]) {
    s.logs[0] = bad;
    assert.equal(M.valid('sowing', s), false);
  }
});
test('span gold bridges cross every site after a mid-build reload', () => {
  const G = require('../arcade/packs/span.js');
  let s = M.start.span();
  for (const [k, plan] of G.plans.entries()) {
    const b = G.site(k),
      keys = {},
      frames = [],
      surfaces = [];
    cabinet(A.get('span'), s, keys, frames, surfaces);
    const tap = (i) => {
      const { x, y } = b.nodes[i];
      surfaces.at(-1).onpointerdown([350 + (x - b.n / 2) * Math.min(142, 558 / b.n), 231 + y * 115]);
    };
    for (const [t, m] of plan.log.entries()) {
      if (t === 2) {
        s = JSON.parse(JSON.stringify(s));
        cabinet(A.get('span'), s, keys, frames, surfaces);
      }
      keys.h();
      tap(b.bars[m].i);
      tap(b.bars[m].j);
    }
    keys.r();
    for (let i = 0; i < 50; i++) frames.at(-1)(0.08);
    assert.equal(s.best[k], plan.price);
    keys.n();
  }
  assert.equal(s.page, 0);
  assert.ok(s.best.every(Boolean));
});
test('span trusses distinguish loose joints from overload, ignore dangling steel and model load reversal', () => {
  const G = require('../arcade/packs/span.js'),
    b = G.site(0),
    a = G.replay(0, [2, 7, 12, 18]);
  assert.equal(G.inspect(b, []).tests[0].peak, Infinity);
  assert.equal(a.tests[0].forces[2], -4 / 9);
  assert.ok(a.tests[0].forces[7] > 0);
  b.load = 10;
  const weak = G.inspect(b, a.build);
  assert.ok(!weak.pass && Number.isFinite(weak.tests[0].peak));
  a.build[2] = a.build[12] = 2;
  assert.ok(G.inspect(b, a.build).pass);
  assert.equal(G.replay(0, [4, 10, 14]).pass, true);
});
test('span keyboard cycles reinforced braces, undoes, clears and rejects excess cost', () => {
  const keys = {},
    s = M.start.span(),
    frames = [];
  let click = cabinet(A.get('span'), s, keys, frames);
  for (const k of ['x', 'ArrowUp', 'ArrowRight', 'x', 'x', 'ArrowDown', 'ArrowLeft', 'x']) keys[k]();
  assert.deepEqual(s.logs[0], [2, 2]);
  keys.z();
  assert.deepEqual(s.logs[0], [2]);
  click('Clear');
  assert.deepEqual(s.logs[0], []);
  s.logs[0] = [2, 7, 12, 18, 18, 19];
  cabinet(A.get('span'), s, keys, frames);
  keys.r();
  for (let i = 0; i < 20; i++) frames.at(-1)(0.08);
  assert.equal(s.best[0], 0);
  s.logs[0].push(46);
  assert.ok(!M.valid('span', s));
});
test('bluff rivals can all be beaten with real bids and mid-hand restores', () => {
  const G = require('../arcade/packs/bluff.js'),
    plans = [
      [[3, 5, 0, -2, 2, -1, -2, 5, 0, -2, 5, 0], 1],
      [[1, -2, 12, 0, -2, 3, -2, 3, -2, -1, -2, 4], 1],
      [[1, 5, 8, 0, -2, 2, -1, -2, 2, 0, -2, 2, 0, -2, 6], 2],
      [[2, 12, 18, -2, 2, 8, 14, -2, 4, 10, 0, -2, 2, 14, 0, -2, 5, 10, 0, -2, 0, -2, 6], 1],
      [[1, 13, -2, 6, 12, -2, 5, -1, -2, 4, -2, 6], 3],
      [
        [
          1, 15, -2, 1, 15, 27, 0, -2, 3, 9, 15, -2, 10, 16, 0, -2, 1, 11, 17, -2, 5, 0, -2, 3, 10, -2,
          5, 0,
        ],
        2,
      ],
      [[1, 11, 23, 0, -2, 1, 3, 21, -2, 13, -2, 5, 9, -2, 4, 10, -2, 1, 4, 12, -2, 2], 3],
      [[1, 15, 0, -2, 1, 11, 17, 0, -2, 1, 11, 17, -2, 2, 4, 10, 16, -2, 3, 10, -2, 8, -2, 3, 0], 3],
    ];
  let s = M.start.bluff();
  for (const [k, [moves, wins]] of plans.entries()) {
    const keys = {};
    cabinet(A.get('bluff'), s, keys);
    for (const [i, m] of moves.entries()) {
      if (i === 1) {
        s = JSON.parse(JSON.stringify(s));
        cabinet(A.get('bluff'), s, keys);
      }
      if (m <= 0) keys[['x', 'e', 'h'][-m]]();
      else {
        const last = G.replay(k, s.seeds[k], s.logs[k]).bids.at(-1)?.bid || 0;
        for (let b = last + 1; b < m; b++) keys.ArrowRight();
        keys.b();
      }
      assert.deepEqual(s.logs[k], moves.slice(0, i + 1));
    }
    assert.equal(s.best[k], wins);
    keys.n();
  }
  assert.equal(s.page, 0);
});
test('bluff wilds count once, blind odds match enumeration and failed exact calls cost two dice', () => {
  const G = require('../arcade/packs/bluff.js');
  assert.equal(G.odds([1, 1, 3], 0, 7, 1).exact, 1);
  assert.equal(G.odds([1, 1, 3], 0, 15, 1).exact, 1);
  const p = G.odds([2], 2, 8, 6);
  assert.ok(Math.abs(p.atLeast - 5 / 9) < 1e-9 && Math.abs(p.exact - 4 / 9) < 1e-9);
  const t = G.replay(0, 87932, []);
  assert.ok(!G.play(t, 0) && !G.play(t, 37));
  G.play(t, 1);
  assert.ok(!G.play(t, t.bids.at(-1).bid));
  t.dice = [
    [6, 6, 6],
    [6, 6, 6],
  ];
  G.play(t, -1);
  assert.deepEqual(t.left, [1, 3]);
  assert.ok(!G.play(t, 5));
  assert.ok(G.play(t, -2));
  assert.equal(t.dice[0].length, 1);
});
test('bluff face picker, coach, repeat and shuffled hands keep their saves separate', () => {
  const s = M.start.bluff(),
    keys = {},
    surfaces = [],
    click = cabinet(A.get('bluff'), s, keys, [], surfaces);
  surfaces[0].onpointerdown([270, 410]);
  click('Bid 1 × 3');
  click('Show odds');
  keys.n();
  keys.b();
  keys.p();
  assert.ok(s.coach);
  assert.deepEqual(s.logs[0], [3]);
  click('Replay deal');
  assert.equal(s.seeds[0], 87932);
  keys.b();
  click('New deal');
  assert.deepEqual(s.logs.slice(0, 2), [[], [1]]);
  s.seeds[0] = 0;
  assert.ok(!M.valid('bluff', s));
});
test('chime every score reaches the minimum flips through controls after resuming', () => {
  const G = require('../arcade/packs/chime.js'),
    costs = [2, 5, 6, 7, 9, 11, 12, 11, 14, 17, 18, 22];
  let s = M.start.chime();
  for (const [k, l] of G.levels.entries()) {
    const keys = {},
      frames = [],
      path = G.solve(l).path;
    cabinet(A.get('chime'), s, keys, frames);
    for (const [i, m] of path.entries()) {
      if (i === 1) {
        s = JSON.parse(JSON.stringify(s));
        cabinet(A.get('chime'), s, keys, frames);
        keys.h();
      }
      for (let j = 0; j < 3; j++) if ((m >> j) & 1) keys['abc'[j]]();
      keys.r();
      frames.at(-1)(0.08);
    }
    assert.equal(s.best[k], costs[k]);
    assert.deepEqual(s.logs[k], path);
    assert.equal(G.replay(l, path).step, l.bells.length);
    keys.n();
  }
});
test('chime no time passes on an empty run, simultaneous drains count and partial flips conserve sand', () => {
  const G = require('../arcade/packs/chime.js'),
    l = G.levels[1];
  assert.equal(G.advance(l, G.begin(l), 0), undefined);
  const a = G.replay(l, [3]);
  assert.deepEqual(a.upper, [0, 2]);
  const b = G.advance(l, a, 3);
  assert.deepEqual(b.upper, [0, 0]);
  assert.equal(b.time, 6);
  assert.equal(G.solve(l, b), undefined);
  assert.equal(G.replay({ caps: [2, 4], bells: [[4, 0]] }, [3, 1]).step, 1);
  assert.ok(G.replay({ caps: [2, 4], bells: [[4, 0]] }, [3, 0]).missed);
});
test('chime touch preview cancels, overshooting blocks moves and undo recovers', () => {
  const G = require('../arcade/packs/chime.js'),
    s = M.start.chime(),
    keys = {},
    surfaces = [],
    click = cabinet(A.get('chime'), s, keys, [], surfaces);
  const tap = () => surfaces[0].onpointerdown([434, 160]);
  tap();
  tap();
  keys.r();
  assert.deepEqual(s.logs[0], []);
  tap();
  click('Run');
  keys.b();
  keys.r();
  keys.h();
  assert.ok(G.replay(G.levels[0], s.logs[0]).missed);
  keys.r();
  assert.deepEqual(s.logs[0], [2, 2]);
  keys.z();
  assert.deepEqual(s.logs[0], [2]);
  click('Rewind');
  assert.deepEqual(s.logs[0], []);
  s.logs[0] = [8];
  assert.ok(!M.valid('chime', s));
});
test('soar ten gold flights survive reloads and keep a personal ghost across restarts', () => {
  const G = require('../arcade/packs/soar.js'),
    routes = [
      '111111110000000000000000111111111111',
      '00000000000033333333000000000000000000001111111111110000111',
      '111111111111000033330000000011110000000000000000111111111111',
      '11110000333333333333000000001111111111111111000033333333333300001111111111111111',
      '000000000000111111111111000033333333000000000000000000001111000000000000111111111111',
      '1111000033333333333300001111111100003333000011111111111111111111000000003333000011111111111',
      '11111111111111110000333333333333000011111111000000001111111100003333000011111111111111110000',
      '0000000000003333000000001111111111113333333333333333111111111111111111111111000033333333000000001111111111111111',
      '111111111111111100003333333333330000111111111111000011111111111100003333333311111111111111111111111111110',
      '000000003333000000000000111111111111333333333333111111111111111111113333333333331111111111111111111111111111333333330000111111110000',
    ];
  let s = M.start.soar();
  for (const [k, plan] of routes.entries()) {
    const keys = {};
    cabinet(A.get('soar'), s, keys);
    for (const [i, m] of [...plan].entries()) {
      if (i === 10) {
        s = JSON.parse(JSON.stringify(s));
        cabinet(A.get('soar'), s, keys);
      }
      keys[Number(m) + 1]();
      keys.x();
    }
    assert.equal(s.records[k], plan);
    assert.ok(plan.length <= G.limits[k]);
    assert.equal(G.replay(k, plan).gate, G.hills[k][4].length);
    keys.r();
    assert.equal(s.logs[k], '');
    assert.equal(s.records[k], plan);
    keys.n();
  }
});
test('soar misses a gate, rewinds, completes on cruise and rejects corrupted inputs', () => {
  const G = require('../arcade/packs/soar.js'),
    s = M.start.soar(),
    keys = {},
    surfaces = [];
  const click = cabinet(A.get('soar'), s, keys, [], surfaces);
  surfaces[0].onpointerdown([260, 487]);
  for (let j = 0; j < 30; j++) keys.x();
  assert.equal(G.replay(0, s.logs[0]).status, 'Below gate');
  assert.equal(s.records[0], '');
  keys.z();
  assert.equal(s.logs[0].length, 11);
  click('Restart leg');
  for (let j = 0; j < 50; j++) keys.x();
  assert.equal(s.records[0], '0'.repeat(48));
  click('Hide ghost');
  assert.equal(s.ghost, false);
  s.logs[0] = '4';
  assert.ok(!M.valid('soar', s));
});
test('soar live controls pause without drift, circles catch lift and cloud limits apply', () => {
  const G = require('../arcade/packs/soar.js'),
    s = M.start.soar(),
    keys = {},
    frames = [],
    surfaces = [];
  cabinet(A.get('soar'), s, keys, frames, surfaces);
  surfaces[0].onpointerdown([240, 315]);
  for (let i = 0; i < 120; i++) frames[0](0.075);
  keys.f();
  const prior = s.logs[0];
  assert.ok(prior.length >= 17);
  frames[0](0.08);
  assert.equal(s.logs[0], prior);
  const start = { ...G.launch(1), x: 265 };
  assert.ok(G.tick(1, start, 3).y > start.y);
  assert.equal(G.tick(1, { ...start, y: 399 }, 3).status, 'In the clouds');
  assert.equal(G.replay(1, '3'.repeat(300)).status, 'In the clouds');
  assert.equal(G.replay(4, '3'.repeat(300)).status, 'Landed short');
});
test('vista all sixteen surveys have unique skylines and can be built after reloading', () => {
  const G = require('../arcade/packs/vista.js'),
    keys = {},
    surfaces = [];
  let s = M.start.vista();
  for (const [k, l] of G.levels.entries()) {
    const options = G.solutions(l, l.given);
    assert.equal(options.length, 1);
    const a = options[0];
    assert.ok(G.evaluate(l, a).won);
    cabinet(A.get('vista'), s, keys, [], surfaces);
    for (let j = 0; j < a.length; j++) {
      if (j === 4) {
        s = JSON.parse(JSON.stringify(s));
        cabinet(A.get('vista'), s, keys, [], surfaces);
      }
      if (l.given[j]) continue;
      const size = 396 / l.n;
      surfaces
        .at(-1)
        .onpointerdown([60 + ((j % l.n) + 0.5) * size, 60 + (Math.floor(j / l.n) + 0.5) * size]);
      keys[a[j]]();
    }
    assert.deepEqual(G.replay(l, s.logs[k]), a);
    assert.equal(s.cleared[k], 1);
    keys.n();
  }
  assert.equal(s.page, 0);
});
test('vista sightlines reverse from opposite edges, blanks never count and incorrect full views fail', () => {
  const G = require('../arcade/packs/vista.js'),
    l = G.levels[0];
  assert.equal(G.count([0, 2, 1, 3, 0, 5]), 3);
  assert.deepEqual(G.sight(3, 0), [0, 3, 6]);
  assert.deepEqual(G.sight(3, 6), [6, 3, 0]);
  assert.deepEqual(G.sight(3, 3), [2, 1, 0]);
  const a = G.evaluate(l, [1, 2, 3, 2, 3, 1, 3, 1, 2]);
  assert.ok(!a.won && a.status.includes(-1) && !a.conflicts.size);
  assert.ok(G.evaluate(l, [3, 3, 2, 1, 2, 3, 2, 3, 1]).conflicts.has(1));
});
test('vista fixed towers resist edits, hints flag mistakes and undo retains medals', () => {
  const G = require('../arcade/packs/vista.js'),
    s = M.start.vista(),
    keys = {},
    surfaces = [];
  const click = cabinet(A.get('vista'), s, keys, [], surfaces);
  keys.ArrowLeft();
  keys[2]();
  assert.deepEqual(s.logs[0], []);
  keys.ArrowRight();
  keys[3]();
  keys.v();
  keys.h();
  keys[1]();
  keys.h();
  keys[2]();
  keys.h();
  keys[1]();
  keys.h();
  keys[2]();
  assert.equal(s.cleared[0], 1);
  click('Undo');
  assert.ok(!G.evaluate(G.levels[0], G.replay(G.levels[0], s.logs[0])).won);
  assert.equal(s.cleared[0], 1);
  click('Rebuild');
  assert.deepEqual(s.logs[0], []);
  s.logs[0].push(150);
  assert.ok(!M.valid('vista', s));
});
test('velo coach finds winning rides for ten stages and resumed controls repeat them', () => {
  const G = require('../arcade/packs/velo.js'),
    keys = {};
  let s = M.start.velo();
  for (let k = 0; k < 10; k++) {
    const solution = G.coach(G.start(k));
    assert.ok(solution.margin > 0);
    assert.equal(solution.log.length, G.tours[k][1].length);
    cabinet(A.get('velo'), s, keys);
    for (const [j, m] of [...solution.log].entries()) {
      if (j === 2) {
        s = JSON.parse(JSON.stringify(s));
        cabinet(A.get('velo'), s, keys);
      }
      keys[+m + 1]();
    }
    const finish = G.replay(k, s.logs[k]);
    assert.equal(s.best[k], finish.field[0].x);
    assert.equal(G.margin(finish), solution.margin);
    keys[1]();
    assert.equal(s.logs[k], solution.log);
    keys.n();
  }
  assert.equal(s.page, 0);
});
test('velo drafting changes in the wind, ends on climbs and only triggers within five metres', () => {
  const G = require('../arcade/packs/velo.js'),
    t = G.start(3);
  t.field[2].x = 5;
  assert.equal(G.effect(t, 0, 1).gain, 8);
  t.field[2].x = 6;
  assert.equal(G.effect(t, 0, 1).gain, 4);
  t.field[2].x = 1;
  t.k = 4;
  assert.equal(G.effect(t, 0, 1).gain, 3);
  assert.equal(G.effect(t, 0, 1).energy, 9);
  t.k = 0;
  t.lap = 4;
  assert.equal(G.effect(t, 0, 0).energy, 14);
  assert.equal(G.effect(t, 0, 0).gain, 5);
});
test('velo touch sprint has a cooldown, rewind retains records and bad input fails', () => {
  const s = M.start.velo(),
    keys = {},
    surfaces = [],
    frames = [],
    click = cabinet(A.get('velo'), s, keys, frames, surfaces);
  surfaces[0].onpointerdown([670, 450]);
  frames[0](0.08);
  keys[4]();
  assert.equal(s.logs[0], '3');
  click('Coach');
  click('Restart stage');
  for (const m of '20032223') keys[+m + 1]();
  keys.z();
  assert.equal(s.best[0], 80);
  assert.equal(s.logs[0], '2003222');
  s.logs[0] = '12A';
  assert.equal(M.valid('velo', s), false);
});
test('glade complete firefly catches across twelve gardens with a mid-session restore', () => {
  const G = require('../arcade/packs/glade.js'),
    plans = [
      [
        12,
        [
          [4, 500, 240, 2],
          [20, 140, 130, 1],
        ],
      ],
      [
        18,
        [
          [18, 180, 250, 2],
          [34, 490, 140, 2],
        ],
      ],
      [
        18,
        [
          [28, 480, 270, 2],
          [48, 290, 250, 2],
        ],
      ],
      [
        24,
        [
          [4, 450, 250, 2],
          [26, 460, 190, 2],
          [50, 380, 380, 2],
        ],
      ],
      [
        24,
        [
          [6, 170, 230, 2],
          [50, 120, 180, 2],
          [66, 250, 330, 2],
        ],
      ],
      [
        24,
        [
          [12, 130, 240, 1],
          [33, 210, 110, 2],
          [67, 290, 100, 2],
        ],
      ],
      [
        30,
        [
          [20, 270, 110, 2],
          [46, 350, 160, 2],
          [62, 550, 250, 1],
          [87, 170, 270, 1],
          [98, 530, 120, 0],
        ],
      ],
      [
        30,
        [
          [10, 540, 240, 2],
          [48, 300, 90, 2],
          [76, 520, 190, 1],
        ],
      ],
      [
        30,
        [
          [10, 220, 310, 2],
          [26, 270, 300, 2],
          [58, 140, 370, 2],
          [76, 550, 290, 1],
        ],
      ],
      [
        36,
        [
          [14, 200, 270, 2],
          [56, 70, 220, 2],
          [90, 490, 290, 2],
          [106, 390, 80, 1],
          [117, 270, 260, 1],
        ],
      ],
      [
        36,
        [
          [12, 290, 290, 2],
          [36, 270, 350, 2],
          [62, 220, 290, 2],
          [78, 600, 160, 1],
          [115, 320, 150, 1],
        ],
      ],
      [
        36,
        [
          [26, 430, 180, 1],
          [45, 420, 310, 2],
          [79, 390, 370, 2],
          [95, 170, 350, 0],
          [102, 250, 160, 0],
        ],
      ],
    ],
    keys = {},
    frames = [],
    surfaces = [];
  let s = M.start.glade();
  for (const [k, [total, log]] of plans.entries()) {
    let time = 0;
    cabinet(A.get('glade'), s, keys, frames, surfaces);
    for (const [i, [at, x, y, n]] of log.entries()) {
      if (i === 1) {
        s = JSON.parse(JSON.stringify(s));
        cabinet(A.get('glade'), s, keys, frames, surfaces);
      }
      for (let j = time; j < at; j++) keys['.']();
      const c = surfaces.at(-1);
      c.onpointerdown([50, 200]);
      c.onpointermove([x, y]);
      c.onpointerup();
      keys[n + 1]();
      keys.x();
      keys.x();
      for (let b = 0; b < 17; b++) frames.at(-1)(0.08);
      time = at + G.delay[n];
      assert.deepEqual(s.logs[k][i], [at, x, y, n]);
    }
    assert.equal(s.best[k], total);
    assert.equal(total, G.gardens[k][1] * 6);
    keys.n();
  }
});
test('glade moths spoil all hits, a repeated catch scores nothing and short throws finish sooner', () => {
  const G = require('../arcade/packs/glade.js'),
    t = G.begin(0),
    s = [4, 500, 240, 2];
  G.cast(t, s);
  assert.equal(t.time, 16);
  assert.ok(t.score > 0);
  assert.equal(G.tally(t.bugs, t.caught, s).score, 0);
  const b = G.begin(0);
  b.bugs.push({ ...b.bugs[t.last.hits[0]], moth: true });
  G.cast(b, s);
  assert.equal(b.last.moths.length, 1);
  assert.ok(b.last.hits.length);
  assert.equal(b.score, 0);
  assert.equal(b.caught.size, 0);
  assert.ok(!G.cast(b, [2, 500, 240, 0]));
  G.cast(b, [16, 500, 240, 0]);
  assert.equal(b.time, 19);
});
test('glade live clock, optional paths, cancel and retry from the last aiming point', () => {
  const keys = {},
    frames = [],
    surfaces = [],
    s = M.start.glade(),
    click = cabinet(A.get('glade'), s, keys, frames, surfaces);
  click('Hide paths');
  assert.equal(s.forecast, false);
  keys.f();
  for (let j = 0; j < 5; j++) frames[0](0.08);
  keys.f();
  surfaces[0].onpointerdown([580, 450]);
  surfaces[0].onpointerdown([500, 240]);
  keys.x();
  keys.z();
  assert.deepEqual(s.logs[0], []);
  keys.x();
  for (let j = 0; j < 18; j++) frames[0](0.08);
  assert.deepEqual(s.logs[0], [[4, 500, 240, 2]]);
  keys.z();
  assert.deepEqual(s.logs[0], []);
  assert.ok(s.best[0]);
  s.logs[0] = [[4, 500, 240, 3]];
  assert.equal(M.valid('glade', s), false);
});
test('orrery every constellation reaches perfect registration on three axes with a mid-turn restore', () => {
  const G = require('../arcade/packs/orrery.js'),
    keys = {};
  let s = M.start.orrery();
  for (let k = 0; k < 12; k++) {
    const click = cabinet(A.get('orrery'), s, keys);
    click('Hint');
    for (let j = 0; j < 40 && s.awards[k] !== 2; j++) {
      if (j === 1) {
        s = JSON.parse(JSON.stringify(s));
        cabinet(A.get('orrery'), s, keys);
      }
      const { i, d } = G.hint(k, s.angles[k]);
      if (Math.abs(d) < 15 !== s.fine) keys.f();
      for (let n = 0; n < Math.abs(d); n += s.fine ? 5 : 15)
        keys[['ArrowLeft', 'ArrowDown', 'q', 'ArrowRight', 'ArrowUp', 'e'][i + (d > 0 ? 3 : 0)]]();
    }
    assert.equal(s.awards[k], 2);
    assert.ok(G.view(k, s.angles[k]).error < 1e-6);
    keys.n();
  }
});
test('orrery 3D rotations preserve distances and invert exactly with all map edges defined', () => {
  const G = require('../arcade/packs/orrery.js');
  G.skies.forEach(({ links, cloud }, k) => {
    assert.ok(!G.view(k, [0, 0, 0]).pass);
    for (const [i, j] of links) assert.ok(cloud[i] && cloud[j]);
    for (const a of cloud) {
      const r = G.turn(a, [155, -50, 80]),
        b = G.turn(r, [155, -50, 80], true);
      assert.ok(Math.abs(Math.hypot(...a) - Math.hypot(...r)) < 1e-8);
      assert.ok(b.every((v, i) => Math.abs(v - a[i]) < 1e-8));
    }
  });
});
test('orrery drag and dial controls distinguish a close match from perfect, and recenter keeps medals', () => {
  const s = M.start.orrery(),
    keys = {},
    surfaces = [],
    click = cabinet(A.get('orrery'), s, keys, [], surfaces);
  const c = surfaces[0];
  c.onpointerdown([100, 210]);
  c.onpointermove([154, 210]);
  c.onpointerup();
  assert.equal(s.awards[0], 1);
  click('Link targets');
  assert.ok(s.tethers);
  keys.f();
  c.onpointerdown([676, 302]);
  assert.equal(s.awards[0], 2);
  click('Recenter');
  assert.equal(s.awards[0], 2);
  assert.deepEqual(s.angles[0], [0, 0, 0]);
  s.angles[0][1] = 7;
  assert.ok(!M.valid('orrery', s));
});
test('alibi twelve unique assignments close the cases after a saved interrogation', () => {
  const G = require('../arcade/packs/alibi.js'),
    keys = {};
  let s = M.start.alibi();
  for (const [k, l] of G.cases.entries()) {
    const sol = G.solve(l);
    assert.equal(sol.length, 1);
    const [{ who, lies }] = sol;
    cabinet(A.get('alibi'), s, keys);
    for (let i = 0; i < l.lines.length; i++) if ((lies >> i) & 1) keys[i + 1]();
    s = JSON.parse(JSON.stringify(s));
    cabinet(A.get('alibi'), s, keys);
    for (let i = 0; i < who; i++) keys.ArrowDown();
    keys.a();
    keys.f();
    assert.ok(G.replay(k, s.logs[k]).closed);
    assert.equal(s.best[k], 1);
    keys.n();
  }
  assert.equal(s.page, 0);
});
test('alibi lying and stealing are independent, with paired claims and double negatives', () => {
  const G = require('../arcade/packs/alibi.js');
  assert.ok(G.truth('!02', 1, 1));
  assert.ok(!G.truth('=02', 1, 1));
  assert.ok(G.truth('?23', 2, 0));
  assert.ok(!G.truth('b', 1, 1));
  assert.ok(G.truth('5', 1, 1));
  const v = G.check(G.cases[0], 0, 1);
  assert.deepEqual(v.bad[0], [true, false]);
  assert.ok(!v.pass);
  assert.ok(G.check(G.cases[0], 1, 1).pass);
  assert.ok(G.check(G.cases[2], 2, 6).pass);
});
test('alibi wrong filings cost an attempt, undo and reopen retain the record', () => {
  const s = M.start.alibi(),
    keys = {},
    surfaces = [],
    click = cabinet(A.get('alibi'), s, keys, [], surfaces);
  keys.f();
  assert.deepEqual(s.logs[0], []);
  const tap = (x, y) => surfaces[0].onpointerdown([x, y]);
  tap(40, 220);
  tap(600, 220);
  keys.f();
  assert.equal(s.best[0], 0);
  tap(600, 300);
  keys.f();
  assert.equal(s.best[0], 2);
  click('Undo');
  click('Reopen');
  assert.deepEqual(s.logs[0], []);
  assert.equal(s.best[0], 2);
  for (let i = 0; i < 242; i++) keys[1]();
  assert.ok(M.valid('alibi', s));
  s.logs[0].push(11);
  assert.ok(!M.valid('alibi', s));
});
test('angler all ten fish can be landed in timed and step modes, restoring between moves', () => {
  const G = require('../arcade/packs/angler.js'),
    keys = {},
    frames = [];
  let s = M.start.angler();
  for (const timed of [false, true]) {
    if (timed) keys.m();
    for (let k = 0; k < 10; k++) {
      const plan = G.route(G.start(k));
      assert.ok(plan);
      const i = k + 10 * Number(timed);
      cabinet(A.get('angler'), s, keys, frames);
      keys.h();
      for (const [j, m] of plan.entries()) {
        if (j === 2) {
          s = JSON.parse(JSON.stringify(s));
          cabinet(A.get('angler'), s, keys, frames);
        }
        keys['asd'[m >> 2]]();
        keys[(m % 4) + 1]();
        if (timed) {
          if (!j || j === 2) keys.x();
          for (let f = 0; f < 30 && s.logs[i].length === j; f++) frames.at(-1)(0.08);
        } else keys.x();
        assert.equal(s.logs[i][j], m);
      }
      assert.equal(s.best[i], plan.length);
      assert.equal(G.replay(k, s.logs[i]).status, 'Landed');
      keys.n();
    }
  }
  assert.ok(s.best.every(Boolean));
});
test('angler drag, grip, tension limits and escape resolve before a record', () => {
  const G = require('../arcade/packs/angler.js'),
    t = G.start(0);
  assert.equal(G.step(t, 4).status, 'Slack line');
  assert.equal(G.step({ ...t, tension: 10, distance: 1 }, 7).status, 'Line snapped');
  assert.equal(G.step({ ...t, stamina: 2 }, 7), null);
  assert.equal(G.step({ ...t, beat: 15 }, 6).status, 'Escaped');
  assert.equal(G.step(t, 2).distance, G.step(t, 6).distance + 1);
  assert.equal(G.step(t, 2).tension, G.step(t, 6).tension + 1);
});
test('angler touch choices and undo resume separately from the timed clock', () => {
  const keys = {},
    surfaces = [],
    frames = [],
    s = M.start.angler(),
    click = cabinet(A.get('angler'), s, keys, frames, surfaces);
  const tap = (x, y) => surfaces[0].onpointerdown([x, y]);
  tap(110, 200);
  tap(641, 390);
  tap(320, 488);
  assert.deepEqual(s.logs[0], [3]);
  keys.m();
  click('Start');
  frames[0](0.06);
  click('Pause');
  for (let i = 0; i < 40; i++) frames[0](0.08);
  assert.deepEqual(s.logs[10], []);
  keys.m();
  assert.deepEqual(s.logs[0], [3]);
  keys.z();
  assert.deepEqual(s.logs[0], []);
  s.logs[0].push(12);
  assert.ok(!M.valid('angler', s));
});
test('marquee all eighteen shows hit par through gate and input controls after reloading', () => {
  const G = require('../arcade/packs/marquee.js'),
    keys = {};
  let s = M.start.marquee();
  for (const [j, [, target, allowed, par]] of G.shows.entries()) {
    const path = G.solve(j);
    assert.equal(path.length, par);
    cabinet(A.get('marquee'), s, keys);
    for (const [i, m] of path.entries()) {
      if (i === 1) {
        s = JSON.parse(JSON.stringify(s));
        cabinet(A.get('marquee'), s, keys);
      }
      const [g, a, b] = G.unpack(m);
      keys[allowed.indexOf(g) + 1]();
      keys['abcdefgh'[a]]();
      if (g) keys['abcdefgh'[b]]();
      keys.x();
    }
    assert.equal(s.best[j], par);
    assert.equal(G.build(s.logs[j]).at(-1), target);
    keys.n();
  }
});
test('marquee one bit truth tables extend to eight lights and wire addresses obey availability', () => {
  const G = require('../arcade/packs/marquee.js');
  assert.deepEqual(
    [0, 1, 2, 3, 4].map((g) => G.combine(g, 240, 170)),
    [15, 160, 250, 90, 95],
  );
  const s = M.start.marquee();
  s.logs[0] = [G.pack(4, 2, 3)];
  assert.ok(!M.valid('marquee', s));
  s.logs[0] = [G.pack(3, 1, 2), G.pack(4, 2, 3)];
  assert.ok(M.valid('marquee', s));
  s.logs[0].push(320);
  assert.ok(!M.valid('marquee', s));
});
test('marquee pointer input, duplicate rejection, chase and shortest hints work together', () => {
  const keys = {},
    s = M.start.marquee(),
    frames = [],
    surfaces = [];
  s.page = 1;
  const click = cabinet(A.get('marquee'), s, keys, frames, surfaces);
  const tap = (x, y) => surfaces[0].onpointerdown([x, y]);
  tap(100, 490);
  tap(70, 73);
  tap(70, 73);
  tap(350, 439);
  assert.deepEqual(s.logs[1], []);
  tap(70, 73);
  tap(70, 151);
  tap(350, 439);
  assert.equal(s.best[1], 1);
  click('Light chase');
  frames[0](0.08);
  assert.equal(s.playing, true);
  keys.z();
  keys.p();
  keys.p();
  for (let j = 0; j < 5; j++) {
    keys.y();
    keys.x();
  }
  assert.equal(s.best[17], 5);
});
test('shoves all eight computer opponents lose to two ring outs after mid-bout saves', () => {
  const G = require('../arcade/packs/shoves.js'),
    keys = {},
    surfaces = [],
    plans = [
      [77, 82, 19, 48, 88, 58],
      [111, 89, 78, 107, 39, 31],
      [88, 48, 72, 63],
      [107, 89, 38, 63, 47, 18, 88, 8, 26],
      [63, 72, 83, 32],
      [106, 42, 93, 83, 88, 24, 39, 59],
      [93, 83, 72, 88, 83, 33],
      [83, 89, 113, 47, 93, 20, 43, 63, 56, 87, 77],
    ];
  let s = M.start.shoves();
  for (const [k, plan] of plans.entries()) {
    cabinet(A.get('shoves'), s, keys, [], surfaces);
    for (const [i, m] of plan.entries()) {
      if (i === 2) {
        s = JSON.parse(JSON.stringify(s));
        cabinet(A.get('shoves'), s, keys, [], surfaces);
      }
      const [x, y] = G.hex[Math.floor(m / 6)];
      surfaces.at(-1).onpointerdown([222 + x * 84 + y * 42, 246 + y * 73]);
      keys[(m % 6) + 1]();
      keys.x();
    }
    const t = G.replay(k, s.logs[k]);
    assert.equal(t.winner, 1);
    assert.equal(t.score[0], 2);
    assert.equal(s.best[k], plan.length);
    keys.n();
  }
});
test('shoves line strength, pits, edge safety and forty turn limit', () => {
  const G = require('../arcade/packs/shoves.js'),
    t = G.start(0);
  t.board.fill(0);
  t.board[7] = t.board[8] = 1;
  t.board[9] = t.board[10] = 2;
  assert.equal(G.move(t, 42), undefined);
  assert.equal(G.move(t, 45), undefined);
  t.board[10] = -1;
  const win = G.move(t, 42);
  assert.equal(win.score[0], 1);
  assert.equal(win.board[10], -1);
  assert.equal(win.board[9], 1);
  const final = G.move({ ...G.start(0), ply: 39 }, 77);
  assert.equal(final.winner, 3);
  assert.equal(G.moves(final).length, 0);
});
test('shoves duel has separate moves, directional taps and single turn undo', () => {
  const s = M.start.shoves(),
    keys = {},
    surfaces = [],
    click = cabinet(A.get('shoves'), s, keys, [], surfaces);
  keys.h();
  keys.x();
  assert.equal(s.logs[0].length, 2);
  click('Local duel');
  const tap = (x, y) => surfaces[0].onpointerdown([x, y]);
  tap(96, 319);
  tap(626, 167);
  tap(580, 247);
  assert.deepEqual(s.logs[8], [77]);
  keys.h();
  keys.x();
  keys.z();
  assert.deepEqual(s.logs[8], [77]);
  keys.m();
  keys.z();
  assert.deepEqual(s.logs[0], []);
  assert.deepEqual(s.logs[8], [77]);
  s.logs[8].push(114);
  assert.ok(!M.valid('shoves', s));
});
test('pinball four complete three-ball victories with active flippers, resume and best-run replay', () => {
  const G = require('../arcade/packs/pinball.js'),
    keys = {},
    frames = [],
    plans = [
      { power: 1, y: 445, hits: [9543, 14950, 15558], age: 985, points: 782 },
      { power: 5, y: 435, hits: [3782, 10103, 16695, 17398], age: 1102, points: 1233 },
      { power: 5, y: 445, hits: [4743, 12950, 14422], age: 914, points: 768 },
      { power: 2, y: 420, hits: [1399, 2534, 12455, 12839], age: 813, points: 1098 },
    ];
  let s = M.start.pinball();
  for (const [k, { power, age, hits }] of plans.entries()) {
    cabinet(A.get('pinball'), s, keys, frames);
    while (s.power !== power) keys.v();
    const run = (n) => {
      for (let j = 0; j < n; j++) frames.at(-1)(1 / 120);
    };
    for (let i = 0; i < 3; i++) {
      keys.x();
      let at = 0;
      for (const m of hits) {
        const a = Math.floor(m / 16);
        run(a - at);
        at = a;
        keys[m % 16 === 6 ? 'a' : 'd']();
        if (i === 0 && m === hits[0]) {
          s = JSON.parse(JSON.stringify(s));
          cabinet(A.get('pinball'), s, keys, frames);
          keys.x();
        }
      }
      run(age - at);
    }
    const t = G.replay(k, s.logs[k], s.age[k]);
    assert.ok(t.over);
    assert.ok(t.points >= G.tables[k][2]);
    assert.equal(t.points, s.best[k]);
    assert.equal(G.replay(k, s.record[k][1], s.record[k][0]).points, t.points);
    const before = JSON.stringify(s);
    keys.b();
    run(3 * age + 2);
    keys.x();
    assert.equal(JSON.stringify(s), before);
    keys.n();
  }
});
test('pinball impacts, score multipliers, all-lamp award and timer limit', () => {
  const G = require('../arcade/packs/pinball.js'),
    t = G.start(0);
  G.action(t, 2);
  for (const [x, y] of G.tables[0][1]) {
    Object.assign(t, { x, y: y - 39, vx: 0, vy: 480 });
    G.frame(t);
    assert.ok(t.vy < 0);
  }
  assert.equal(t.lamps, 0);
  assert.equal(t.points, 525);
  assert.equal(t.tilts, 3);
  t.frame = 7199;
  G.frame(t);
  assert.equal(t.lives, 2);
  assert.equal(t.waiting, true);
});
test('pinball touch flippers and nudges preserve a paused run across practice mode', () => {
  const keys = {},
    surfaces = [],
    frames = [],
    s = M.start.pinball();
  cabinet(A.get('pinball'), s, keys, frames, surfaces);
  const tap = (x) => surfaces[0].onpointerdown([x, 520]);
  tap(320);
  tap(64);
  tap(614);
  keys.q();
  keys.e();
  keys.q();
  assert.deepEqual(s.logs[0], [2, 6, 7, 9, 10]);
  keys.x();
  frames[0](0.08);
  assert.equal(s.age[0], 0);
  keys.m();
  tap(300);
  tap(300);
  assert.deepEqual(s.logs[4], [2, 8]);
  keys.m();
  assert.equal(s.logs[0].length, 5);
  s.logs[0].push(15);
  assert.equal(M.valid('pinball', s), false);
});
test('pinball no sequence of three unattended launches can clear a table', () => {
  const G = require('../arcade/packs/pinball.js');
  for (const [k, table] of G.tables.entries()) {
    const seen = new Map();
    function max(t) {
      const id = t.lives * 128 + t.lamps;
      if (seen.has(id)) return seen.get(id);
      let best = 0;
      for (let p = 1; p <= 5; p++) {
        const a = structuredClone(t);
        a.points = 0;
        G.action(a, p);
        while (!a.waiting) G.frame(a);
        best = Math.max(best, a.points + (a.over ? 0 : max(a)));
      }
      seen.set(id, best);
      return best;
    }
    const n = max(G.start(k));
    assert.ok(n < table[2], table[0] + ' ' + n);
  }
});
test('radiance every arrangement of every bench has a shortest path and all fourteen can be resumed', () => {
  const G = require('../arcade/packs/radiance.js'),
    keys = {};
  let s = M.start.radiance();
  for (const [k, l] of G.levels.entries()) {
    const solutions = G.solutions(l);
    assert.ok(solutions.length > 0);
    for (let m = 0; m < 1 << l.tiles.length; m++) {
      const hint = G.nearest(k, m);
      assert.ok(solutions.includes(hint));
      assert.equal(G.distance(m, hint), Math.min(...solutions.map((v) => G.distance(v, m))));
    }
    const par = G.distance(l.mask, G.nearest(k, l.mask));
    assert.ok(par > 0);
    cabinet(A.get('radiance'), s, keys);
    for (let i = 0; i < par; i++) {
      if (i === 1) {
        s = JSON.parse(JSON.stringify(s));
        cabinet(A.get('radiance'), s, keys);
      }
      keys.h();
      keys.x();
    }
    assert.equal(s.best[k], par);
    assert.ok(G.replay(k, s.logs[k]).won);
    keys.n();
  }
});
test('radiance receives additive colors, rejects extra light and terminates on a splitter loop', () => {
  const G = require('../arcade/packs/radiance.js');
  const mix = {
    sources: [
      [0, 0, 1],
      [2, 2, 2],
      [8, 3, 4],
    ],
    tiles: [],
    goals: [[1, 3]],
    blocks: [],
  };
  assert.equal(G.trace(mix, 0).received[0], 7);
  assert.ok(!G.trace(mix, 0).won);
  mix.sources.pop();
  assert.ok(G.trace(mix, 0).won);
  const loop = {
    sources: [[7, 0, 1]],
    tiles: [
      [8, 1],
      [10, 0],
      [24, 0],
      [22, 0],
    ],
    goals: [[1, 1]],
    blocks: [],
  };
  const t = G.trace(loop, 10);
  assert.equal(t.hit.size, 4);
  assert.ok(t.won);
  assert.ok(t.segments.size < 20);
});
test('radiance taps, color tracing, undo, long edits and malformed saves', () => {
  const keys = {},
    surfaces = [],
    s = M.start.radiance();
  const click = cabinet(A.get('radiance'), s, keys, [], surfaces);
  surfaces[0].onpointerdown([40, 74]);
  assert.equal(s.best[0], 1);
  click('Trace color');
  keys.z();
  assert.equal(s.best[0], 1);
  keys.n();
  for (let j = 0; j < 189; j++) keys[1]();
  assert.equal(s.logs[1].length + s.extra[1], 189);
  keys.r();
  assert.equal(s.extra[1], 0);
  s.logs[1] = [9];
  assert.equal(M.valid('radiance', s), false);
});
test('bazaar all ten contracts and ten practice markets reach their optimum after a saved stop', () => {
  const G = require('../arcade/packs/bazaar.js'),
    keys = {};
  let s = M.start.bazaar();
  for (const free of [false, true]) {
    if (free) keys.m();
    for (let k = 0; k < 10; k++) {
      const seed = free ? s.seeds[k] : 0,
        plan = G.solve(G.start(k, seed));
      if (!free) assert.equal(plan.t.cash, G.optima[k]);
      cabinet(A.get('bazaar'), s, keys);
      for (const [i, m] of plan.path.entries()) {
        if (i === 2) {
          s = JSON.parse(JSON.stringify(s));
          cabinet(A.get('bazaar'), s, keys);
        }
        if (m === 28) keys.x();
        else if (m >= 24) {
          keys[m - 23]();
          keys.s();
        } else {
          keys[1 + Math.floor(m / 6)]();
          for (let j = 0; j < m % 6; j++) keys.q();
          keys.b();
        }
      }
      const slot = k + (free ? 10 : 0);
      assert.deepEqual(s.logs[slot], plan.path);
      assert.equal(s.best[slot], plan.t.cash);
      keys.n();
    }
  }
});
test('bazaar dates expire on the third travel day, silk consumes two spaces and purchase costs include tolls', () => {
  const G = require('../arcade/packs/bazaar.js'),
    t = G.start(0);
  assert.deepEqual(G.replay(0, [0, 28]).cargo, [1, 0, 0, 0]);
  assert.equal(G.replay(0, [0, 28, 28]).loss, 1);
  assert.equal(G.trade(t, 12).space, 1);
  assert.equal(G.trade(t, 13), undefined);
  const shop = G.market(3, 0);
  assert.ok(shop.toll > 0);
  assert.equal(G.trade({ ...G.start(3), cash: shop.price[0] }, 0), undefined);
  assert.equal(G.trade({ ...G.start(2), cash: 50 }, 1), undefined);
});
test('bazaar scout does not trade and advice accounts for final automatic sales', () => {
  const keys = {},
    s = M.start.bazaar(),
    surfaces = [],
    click = cabinet(A.get('bazaar'), s, keys, [], surfaces);
  surfaces[0].onpointerdown([325, 45]);
  assert.deepEqual(s.logs[0], []);
  keys.x();
  keys.h();
  click('Buy');
  assert.deepEqual(s.logs[0], [28, 20]);
  keys.s();
  keys.h();
  keys.b();
  assert.equal(s.best[0], 47);
  keys.z();
  assert.equal(s.best[0], 47);
  keys.m();
  click('New prices');
  assert.equal(s.logs[0].length, 3);
  s.logs[0].push(29);
  assert.ok(!M.valid('bazaar', s));
});
test('stitch all fourteen patterns at par with taps and mid-design restores', () => {
  const G = require('../arcade/packs/stitch.js'),
    keys = {},
    surfaces = [],
    frames = [];
  let s = M.start.stitch(),
    click = cabinet(A.get('stitch'), s, keys, frames, surfaces);
  const costs = [7, 10, 10, 20, 13, 22, 24, 23, 22, 34, 24, 28, 25, 26];
  for (let i = 0; i < 14; i++) {
    const l = G.pattern(i),
      p = G.solve(l);
    assert.equal(p.cost, costs[i]);
    assert.equal(p.path.length, 2 * l.edges.length - 1);
    for (const [j, to] of p.path.entries()) {
      surfaces.at(-1).onpointerdown([58 + 88 * (to % 5), 75 + 88 * Math.floor(to / 5)]);
      if (j === 2) {
        s = JSON.parse(JSON.stringify(s));
        click = cabinet(A.get('stitch'), s, keys, frames, surfaces);
      }
    }
    assert.deepEqual(s.logs[i], p.path);
    assert.equal(s.best[i], p.cost);
    assert.equal(G.replay(l, s.logs[i]).mask, (1 << l.edges.length) - 1);
    keys.n();
  }
  assert.deepEqual(s.best, costs);
  assert.equal(s.page, 0);
  click('Undo');
  click('Clear design');
  assert.equal(s.best[0], 7);
});
test('stitch alternating sides enforce distance, cost, fresh thread and no return to the same hole', () => {
  const G = require('../arcade/packs/stitch.js'),
    l = G.pattern(3),
    v = G.replay(l, [11]);
  assert.equal(v.back, true);
  assert.equal(v.cost, 1);
  assert.equal(G.step(l, v, 11), null);
  assert.equal(G.step(l, v, 9), null);
  assert.equal(G.step(l, G.step(l, v, 5), 11), null);
  assert.equal(G.step(l, v, 6), null);
  const w = G.step(l, v, 2);
  assert.equal(w.cost, 4);
  assert.equal(w.back, false);
  assert.equal(G.step(l, w, 5), null);
  const s = M.start.stitch();
  s.logs[0] = [0, 18, 18, 4];
  cabinet(A.get('stitch'), s);
  assert.deepEqual(s.logs[0], [18]);
  s.logs[0] = [25];
  assert.equal(M.valid('stitch', s), false);
});
test('stitch recover a stranded needle on Crown with undo and take hints to finish', () => {
  const G = require('../arcade/packs/stitch.js'),
    l = G.pattern(3),
    s = M.start.stitch(),
    keys = {};
  s.page = 3;
  s.logs[3] = [11, 2, 11, 2, 13, 9, 13, 9];
  const click = cabinet(A.get('stitch'), s, keys);
  assert.equal(G.solve(l, G.replay(l, s.logs[3])), undefined);
  keys.h();
  keys.z();
  const route = G.solve(l, G.replay(l, s.logs[3]));
  assert.ok(route);
  keys.ArrowLeft();
  keys.ArrowRight();
  for (const to of route.path) {
    keys.h();
    keys.x();
    assert.equal(s.logs[3].at(-1), to);
  }
  assert.equal(s.best[3], G.replay(l, s.logs[3]).cost);
  click('Thread color');
  assert.equal(s.hue, 1);
  keys.p();
  assert.equal(s.page, 2);
});
test('dugout wins all twelve parks at maximum score through the dice and keeps runners on reload', () => {
  const G = require('../arcade/packs/dugout.js'),
    keys = {},
    frames = [],
    surfaces = [];
  let s = M.start.dugout(),
    click = cabinet(A.get('dugout'), s, keys, frames, surfaces);
  const best = [7, 7, 6, 7, 8, 7, 8, 8, 8, 10, 9, 8];
  for (let k = 0; k < 12; k++) {
    const d = G.deck(k),
      p = G.solve(d);
    assert.equal(p.runs, best[k]);
    assert.ok(best[k] >= G.targets[k]);
    for (const [j, m] of p.path.entries()) {
      keys[['q', 'a', 'd', 'b'][m >> 1]]();
      surfaces.at(-1).onpointerdown([m % 2 ? 500 : 150, 425]);
      for (let i = 0; i < 8; i++) frames.at(-1)(0.08);
      if (j === 3) {
        const snapshot = G.replay(d, s.logs[k]);
        s = JSON.parse(JSON.stringify(s));
        click = cabinet(A.get('dugout'), s, keys, frames, surfaces);
        assert.deepEqual(G.replay(d, s.logs[k]), snapshot);
      }
    }
    assert.deepEqual(s.logs[k], p.path);
    assert.ok(G.replay(d, s.logs[k]).done);
    keys.n();
  }
  assert.deepEqual(s.best.slice(0, 12), best);
  click('Replay');
  assert.equal(s.best[0], 7);
});
test('dugout sacrifices, catches, grand slams and third outs obey base and focus rules', () => {
  const G = require('../arcade/packs/dugout.js'),
    d = {
      pitch: 4,
      bunt: true,
      focus: 1,
      walls: 3,
      pairs: [
        [3, 1],
        [2, 4],
      ],
    },
    v = G.start(d),
    full = { ...v, bases: 7 };
  assert.equal(G.play(d, v, 6), undefined);
  assert.equal(G.play(d, full, 0).hit, 'Caught');
  assert.equal(G.play(d, full, 0).bases, 7);
  assert.equal(G.play(d, full, 3), undefined);
  const homer = G.play(d, full, 4);
  assert.equal(homer.runs, 4);
  assert.equal(homer.bases, 0);
  assert.equal(homer.pitch, 1);
  assert.equal(G.play(d, homer, 4), undefined);
  const bunt = G.play(d, full, 7);
  assert.equal(bunt.runs, 1);
  assert.equal(bunt.bases, 6);
  assert.equal(bunt.outs, 1);
  assert.equal(G.play(d, bunt, 6), undefined);
  const late = { ...full, outs: 2 };
  assert.equal(G.play(d, late, 7), undefined);
  assert.ok(G.play(d, late, 1).done);
  for (const k of [3, 7, 11]) {
    const park = G.deck(k);
    assert.ok(G.solve(park).runs > G.solve({ ...park, bunt: false }).runs);
  }
});
test('dugout practice, coaching, undo and park selection preserve separate games', () => {
  const G = require('../arcade/packs/dugout.js'),
    s = M.start.dugout(),
    keys = {};
  const click = cabinet(A.get('dugout'), s, keys);
  keys[1]();
  keys[2]();
  keys.z();
  assert.deepEqual(s.logs[0], [0]);
  keys.n();
  keys.m();
  const p = G.solve(G.deck(1, s.seed));
  for (const m of p.path) {
    keys.h();
    keys[(m % 2) + 1]();
  }
  assert.equal(s.best[12], p.runs);
  assert.equal(s.best[1], 0);
  keys.p();
  keys.m();
  assert.deepEqual(s.logs[12], p.path);
  assert.equal(s.park, 1);
  click('New lineup');
  assert.deepEqual(s.logs[12], []);
  assert.deepEqual(s.logs[0], [0]);
  s.logs[12] = [8];
  assert.equal(M.valid('dugout', s), false);
});
test('ripple earns gold across all lakes with taps, saves a pending flick and watches each record', () => {
  const G = require('../arcade/packs/ripple.js'),
    keys = {},
    frames = [],
    surfaces = [],
    plans = [
      [247, 0, 113, 304, 419, 610],
      [268, 1, 178, 293, 485, 676],
      [234, 0, 112, 227, 418, 533],
      [319, 1, 179, 371, 562, 676, 791],
      [360, 0, 113, 304, 419, 611, 802, 917],
      [359, 1, 178, 292, 407, 598, 713, 905],
      [410, 1, 179, 370, 485, 676, 790, 905, 1096],
      [400, 0, 112, 227, 419, 611, 802, 916, 1031],
      [436, 0, 113, 304, 419, 610, 724, 839, 1030, 1145],
      [471, 1, 179, 370, 485, 677, 868, 982, 1097, 1288],
      [527, 0, 113, 305, 496, 611, 803, 995, 1186, 1300, 1415],
      [588, 1, 178, 293, 485, 676, 791, 982, 1097, 1289, 1480, 1595],
    ];
  let s = M.start.ripple();
  const run = (n) => {
    for (let j = 0; j < n; j++) frames.at(-1)(1 / 48);
  };
  const tap = (m) => surfaces.at(-1).onpointerdown([m === 1 ? 80 : 600, 420]);
  for (const [k, [age, first, ...moves]] of plans.entries()) {
    cabinet(A.get('ripple'), s, keys, frames, surfaces);
    tap(first + 1);
    let at = 0;
    for (const m of moves) {
      const next = Math.floor(m / 3);
      run(next - at);
      at = next;
      tap(m % 3);
      if (m === moves[0]) {
        s = JSON.parse(JSON.stringify(s));
        cabinet(A.get('ripple'), s, keys, frames, surfaces);
        assert.equal(G.replay(k, s.logs[k], at).armed, m % 3);
        keys.x();
      }
    }
    run(age - at);
    assert.equal(s.age[k], age);
    assert.equal(s.best[k], 3);
    assert.deepEqual(s.records[k], [first, ...moves]);
    assert.equal(G.rank(G.replay(k, s.logs[k], age)), 3);
    const before = JSON.stringify(s);
    keys.b();
    run(age + 10);
    keys.x();
    assert.equal(JSON.stringify(s), before);
    keys.n();
  }
});
test('ripple spinning, early and late input, low bridges and tall reeds', () => {
  const G = require('../arcade/packs/ripple.js'),
    t = G.launch(0, 0);
  assert.equal(G.flick(t, 2), false);
  while (G.drop(t) > 16) G.step(t);
  assert.ok(G.flick(t, 1));
  assert.equal(G.flick(t, 2), false);
  assert.equal(G.replay(0, [1], 800).reason, 'Sank');
  assert.equal(G.replay(2, [0, 113], 800).reason, 'Bridge');
  assert.equal(G.replay(1, [0, 112, 226, 340, 454], 800).reason, 'Reeds');
});
test('ripple practice waits, rewinds a decision and never overwrites a live throw', () => {
  const G = require('../arcade/packs/ripple.js'),
    s = M.start.ripple(),
    keys = {},
    frames = [];
  cabinet(A.get('ripple'), s, keys, frames);
  keys.d();
  keys.m();
  keys.a();
  const run = () => {
    for (let i = 0; i < 40; i++) frames[0](0.08);
  };
  run();
  const a = s.age[12];
  assert.equal(G.drop(G.replay(0, s.logs[12], a)), 16);
  run();
  assert.equal(s.age[12], a);
  keys.d();
  run();
  assert.ok(s.age[12] > a);
  keys.z();
  assert.equal(s.age[12], a);
  assert.deepEqual(s.logs[12], [0]);
  for (const m of 'dada') {
    keys[m]();
    run();
  }
  assert.equal(s.best[12], 3);
  keys.m();
  run();
  assert.equal(s.age[0], 0);
  assert.deepEqual(s.logs[0], [1]);
  assert.equal(s.best[0], 0);
  s.logs[0].push(108);
  assert.equal(M.valid('ripple', s), false);
});
test('pigments all sixteen maps are connected, unique, balanced and playable through taps after a reload', () => {
  const G = require('../arcade/packs/pigments.js'),
    keys = {},
    surfaces = [],
    frames = [];
  let s = M.start.pigments();
  cabinet(A.get('pigments'), s, keys, frames, surfaces);
  for (let k = 0; k < 16; k++) {
    const l = G.atlas(k),
      sol = G.solutions(l, l.givens);
    assert.equal(sol.length, 1);
    assert.equal(l.cells.length, l.side * l.side);
    assert.ok(G.check(l, sol[0]).won);
    for (const [i, land] of l.land.entries()) {
      const seen = new Set([land[0]]);
      for (const j of seen)
        for (const a of land)
          if (
            Math.abs((a % l.side) - (j % l.side)) +
              Math.abs(Math.floor(j / l.side) - Math.floor(a / l.side)) ===
            1
          )
            seen.add(a);
      assert.equal(seen.size, land.length);
      const p = land[0],
        d = 442 / l.side;
      surfaces.at(-1).onpointerdown([540, 130 + 62 * (sol[0][i] - 1)]);
      surfaces
        .at(-1)
        .onpointerdown([18 + d * ((p % l.side) + 0.5), 26 + d * (Math.floor(p / l.side) + 0.5)]);
      if (i === 3) {
        s = JSON.parse(JSON.stringify(s));
        cabinet(A.get('pigments'), s, keys, frames, surfaces);
      }
    }
    assert.equal(s.done[k], 1);
    assert.deepEqual(G.restore(l, s.tiles[k]).b, sol[0]);
    keys.n();
  }
  assert.equal(
    s.done.reduce((a, b) => a + b),
    16,
  );
});
test('pigments fixed regions, shared borders, corner contacts, budget and undo', () => {
  const G = require('../arcade/packs/pigments.js'),
    l = G.atlas(0),
    s = M.start.pigments(),
    keys = {};
  const click = cabinet(A.get('pigments'), s, keys);
  keys.ArrowLeft();
  keys.x();
  assert.equal(s.history[0].length, 0);
  keys.ArrowRight();
  keys.x();
  keys.ArrowRight();
  keys.x();
  const v = G.check(l, G.restore(l, s.tiles[0]).b);
  assert.ok(v.left[0] < 0);
  assert.equal(v.bad.size, 0);
  keys.ArrowRight();
  keys.x();
  assert.equal(G.check(l, G.restore(l, s.tiles[0]).b).bad.size, 3);
  keys.z();
  click('Clear map');
  assert.ok(s.tiles[0].every((x) => !x));
  keys.z();
  assert.equal(s.tiles[0][1], 1);
  s.history[0].push(6 * 128);
  assert.equal(M.valid('pigments', s), false);
});
test('pigments pencil marks persist and clues recover from a locally legal dead end', () => {
  const G = require('../arcade/packs/pigments.js'),
    l = G.atlas(0),
    s = M.start.pigments(),
    keys = {};
  cabinet(A.get('pigments'), s, keys);
  keys.m();
  keys.x();
  keys[3]();
  keys.x();
  assert.equal(G.restore(l, s.tiles[0]).notes[0], 5);
  assert.equal(G.restore(l, s.tiles[0]).b[0], 0);
  keys.m();
  keys.x();
  assert.ok(!G.check(l, G.restore(l, s.tiles[0]).b).bad.size);
  keys.h();
  keys[0]();
  keys.x();
  assert.equal(s.tiles[0][0], 0);
  for (let j = 0; j < 4; j++) {
    keys.h();
    keys.x();
  }
  assert.equal(s.done[0], 1);
  keys.z();
  assert.equal(s.done[0], 1);
});
test('balcony ten perfect seasons from pot taps, neighbor swaps and mid-season saves', () => {
  const G = require('../arcade/packs/balcony.js'),
    keys = {},
    frames = [],
    surfaces = [];
  let s = M.start.balcony();
  cabinet(A.get('balcony'), s, keys, frames, surfaces);
  const best = [28, 30, 28, 26, 38, 40, 40, 44, 44, 38];
  for (let k = 0; k < 10; k++) {
    const v = G.start(k),
      p = G.solve(v),
      n = v.size.length;
    assert.equal(p.score, best[k]);
    assert.ok(p.score >= G.targets[k]);
    for (const [i, m] of p.path.entries()) {
      const d = 740 / n;
      surfaces.at(-1).onpointerdown([10 + d * (m < n ? m + 0.5 : m - n + 1), m < n ? 290 : 246]);
      assert.equal(s.logs[k].length, i);
      keys.x();
      assert.equal(s.logs[k].at(-1), m);
      if (i === 2) {
        s = JSON.parse(JSON.stringify(s));
        cabinet(A.get('balcony'), s, keys, frames, surfaces);
      }
    }
    assert.ok(G.replay(k, s.logs[k]).done);
    assert.equal(G.value(G.replay(k, s.logs[k])), p.score);
    keys.n();
  }
  assert.deepEqual(s.best, best);
});
test('balcony shade reaches one pot per height, reverses with the sun and rain wets every pot', () => {
  const G = require('../arcade/packs/balcony.js'),
    t = { ...G.start(0), size: [3, 1, 1], wet: [0, 0, 0], sun: 'LRB' };
  assert.deepEqual(G.light(t), [true, false, false]);
  assert.deepEqual(G.light({ ...t, day: 1 }), [true, true, true]);
  const rain = G.tend({ ...t, day: 2 }, 4);
  assert.deepEqual(rain.lit, [false, false, false]);
  assert.deepEqual(rain.grew, [false, true, true]);
  assert.equal(rain.types, 'BFL');
  const v = G.tend(t, 0);
  assert.equal(v.wet[0], 1);
  assert.equal(v.blooms[0], 1);
  assert.equal(G.value(v) - G.value(t), 2);
  assert.deepEqual(t.wet, [0, 0, 0]);
});
test('balcony advice handles a detour, undo and restart while keeping the best score', () => {
  const G = require('../arcade/packs/balcony.js'),
    keys = {},
    s = M.start.balcony();
  s.page = 8;
  const click = cabinet(A.get('balcony'), s, keys);
  keys[4]();
  keys.x();
  keys.ArrowLeft();
  keys.x();
  keys.z();
  const p = G.solve(G.replay(8, s.logs[8]));
  for (const m of p.path) {
    keys.h();
    keys.x();
  }
  assert.equal(s.best[8], p.score);
  click('Play again');
  assert.equal(s.best[8], p.score);
  assert.equal(s.logs[8].length, 0);
  s.logs[1] = [5];
  assert.equal(M.valid('balcony', s), false);
});
test('quay clears every deal at the best score with taps, tide turns and reloads', () => {
  const G = require('../arcade/packs/quay.js'),
    keys = {},
    surfaces = [],
    frames = [];
  let s = M.start.quay();
  cabinet(A.get('quay'), s, keys, frames, surfaces);
  const gold = [22, 23, 28, 28, 36, 32, 37, 33, 34, 45, 46, 47];
  for (let k = 0; k < 12; k++) {
    const d = G.deal(k),
      p = G.solve(d);
    assert.equal(p.points, gold[k]);
    if (d.turns) assert.equal(G.solve({ ...d, turns: d.turns - 1 }), undefined);
    for (const [i, m] of p.path.entries()) {
      const tap = (x, y) => surfaces.at(-1).onpointerdown([x, y]);
      if (m === 10) keys.t();
      else {
        tap(10 + (((m >> 1) + 0.5) * 700) / d.cols.length, 300);
        tap(m % 2 ? 520 : 120, 100);
      }
      if (i === 7) {
        s = JSON.parse(JSON.stringify(s));
        cabinet(A.get('quay'), s, keys, frames, surfaces);
      }
    }
    assert.deepEqual(s.logs[k], p.path);
    assert.equal(G.replay(d, s.logs[k]).count, d.n);
    keys.n();
  }
  assert.deepEqual(s.best.slice(0, 12), gold);
});
test('quay undo restores a stranded voyage and every generated practice hand can finish', () => {
  const G = require('../arcade/packs/quay.js'),
    s = M.start.quay(),
    keys = {};
  s.logs[0] = [5, 5, 3, 1, 7];
  const click = cabinet(A.get('quay'), s, keys);
  const d = G.deal(0);
  assert.equal(G.solve(d, G.replay(d, s.logs[0])), undefined);
  keys.z();
  const p = G.solve(d, G.replay(d, s.logs[0]));
  for (const m of p.path) {
    keys.h();
    keys[m % 2 ? 'd' : 'a']();
  }
  assert.ok(s.best[0] > 0);
  const best = s.best[0];
  keys.m();
  keys.h();
  keys.a();
  if (!s.logs[12].length) keys.d();
  assert.equal(s.logs[12].length, 1);
  click('New deal');
  assert.equal(s.logs[12].length, 0);
  keys.m();
  assert.equal(s.best[0], best);
  for (let k = 0; k < 12; k++)
    for (const seed of [1, 42, 9003]) {
      const v = G.deal(k, seed);
      assert.equal(G.replay(v, G.solve(v).path).count, v.n);
    }
});
test('quay reversals reset the alternating bonus and ranks wrap in either direction', () => {
  const G = require('../arcade/packs/quay.js'),
    d = { cols: [[1, 9, 1, 2]], ports: [9, 1], n: 4, turns: 2 };
  assert.equal(G.move(d, G.start(d), 10), undefined);
  const v = G.replay(d, [0, 1]);
  assert.equal(v.points, 3);
  const w = G.move(d, v, 10);
  assert.equal(G.move(d, w, 10), undefined);
  assert.equal(G.move(d, w, 1).points, 4);
  const s = M.start.quay();
  s.logs[0] = [11];
  assert.equal(M.valid('quay', s), false);
});
test('escapement repairs every clock in the fewest moves with wheel taps and belt crossings', () => {
  const G = require('../arcade/packs/escapement.js'),
    keys = {},
    frames = [],
    surfaces = [];
  const par = [1, 2, 2, 3, 3, 4, 3, 4, 5, 5, 4, 5, 5, 6];
  let s = M.start.escapement();
  cabinet(A.get('escapement'), s, keys, frames, surfaces);
  for (const [k, l] of G.levels.entries()) {
    const p = G.solve(l);
    assert.equal(p.length, par[k]);
    const tap = (x, i) =>
      surfaces.at(-1).onpointerdown([x, 62 + (462 / l.goals.length) * (Math.floor(i / 2) + 0.5)]);
    const wheel = (i) => tap([102, 346][(i % 2) ^ (Math.floor(i / 2) % 2)], i);
    for (const [i, m] of p.entries()) {
      if (m >= 80) tap(224, 2 * (m - 80));
      else {
        wheel(Math.floor(m / 10));
        wheel(m % 10);
      }
      frames.at(-1)(0.08);
      if (i === 0) {
        s = JSON.parse(JSON.stringify(s));
        cabinet(A.get('escapement'), s, keys, frames, surfaces);
      }
    }
    assert.deepEqual(s.logs[k], p);
    assert.ok(G.calc(l, G.replay(l, p)).won);
    keys.n();
  }
  assert.deepEqual(s.best, par);
});
test('escapement handles fractions, shaft coupling, locked belts and repeated undo', () => {
  const G = require('../arcade/packs/escapement.js'),
    l = G.levels[12];
  assert.deepEqual(G.calc(l, l.b).rates, [3, 0.75, 0.5, 0.1875]);
  assert.deepEqual(G.replay(l, [81, 3, 6]), l.b);
  const toggled = G.change(l.b, 80);
  assert.deepEqual(G.calc(l, toggled).rates, [-3, -0.75, -0.5, -0.1875]);
  const s = M.start.escapement(),
    keys = {};
  s.page = 12;
  cabinet(A.get('escapement'), s, keys);
  keys.d();
  keys.g();
  keys[2]();
  assert.deepEqual(s.logs[12], []);
  keys.a();
  keys.b();
  keys[1]();
  keys.z();
  keys.z();
  assert.equal(s.logs[12].length, 0);
  s.logs[0].push(78);
  assert.equal(M.valid('escapement', s), false);
});
test('escapement current-position advice, motion preference and reset preserve the medal', () => {
  const G = require('../arcade/packs/escapement.js'),
    s = M.start.escapement(),
    keys = {};
  const click = cabinet(A.get('escapement'), s, keys);
  keys.m();
  keys.b();
  keys.d();
  keys.q();
  const l = G.levels[0];
  for (const m of G.solve(l, G.replay(l, s.logs[0]))) {
    keys['abcdefgh'[Math.floor(m / 10)]]();
    keys['abcdefgh'[m % 10]]();
  }
  assert.ok(s.best[0] > 1);
  click('Reset clock');
  keys.a();
  keys.c();
  assert.equal(s.best[0], 1);
  keys.n();
  assert.equal(s.still, true);
});
test('firewind wins all eight AI fields via taps, including reloads and an animated reply', () => {
  const G = require('../arcade/packs/firewind.js'),
    keys = {},
    frames = [],
    surfaces = [],
    plans = [
      [26, 4, 35, 33, 26, 6, 14, 26, 32, 38, 10],
      [18, 22, 14, 19, 35, 32, 42, 40, 42, 32, 35, 24, 34, 32, 23],
      [25, 27, 23, 24, 34, 33, 34, 45, 46, 37, 38],
      [30, 18, 16, 14, 24, 13, 3, 0, 2, 13, 15, 12, 2, 4, 14, 24],
      [18, 30, 24, 19, 22, 30, 40, 42, 33, 22, 32, 30, 32, 43, 44, 34],
      [22, 26, 38, 37, 38, 48, 6, 17, 46, 36, 19, 40, 31],
      [22, 26, 17, 14, 10, 37, 46, 36, 39, 48, 47, 44, 34, 24, 14, 16],
      [38, 10, 22, 26, 26, 16, 18, 17, 26, 25, 27, 16, 18, 8, 6, 8],
    ];
  let s = M.start.firewind();
  cabinet(A.get('firewind'), s, keys, frames, surfaces);
  for (const [k, log] of plans.entries()) {
    const tap = (x, y) => surfaces.at(-1).onpointerdown([x, y]);
    for (let j = 0; j < log.length; j += 2) {
      const i = log[j] >> 1;
      tap(58 + 98 * (i % 5), 59 + 98 * Math.floor(i / 5));
      tap(log[j] % 2 ? 650 : 550, 300);
      tap(600, 450);
      for (let a = 0; a < 15; a++) frames.at(-1)(0.08);
      if (j === 2) {
        s = JSON.parse(JSON.stringify(s));
        cabinet(A.get('firewind'), s, keys, frames, surfaces);
      }
    }
    assert.deepEqual(s.logs[k], log);
    assert.equal(G.replay(k, log).winner, 1);
    assert.equal(s.won[k], 1);
    keys.n();
  }
});
test('firewind rebounds at all four walls, merges, locks a vane and conserves each firefly', () => {
  const G = require('../arcade/packs/firewind.js');
  assert.deepEqual([G.hop(1, 0), G.hop(9, 1), G.hop(23, 2), G.hop(15, 3)], [6, 8, 18, 16]);
  const t = G.start(0);
  t.bugs.fill(0);
  t.bugs[2] = 1;
  t.bugs[1] = 2;
  t.bugs[24] = 3;
  t.board[2] = 0;
  t.board[1] = 1;
  const v = G.step(t, 5);
  assert.equal(v.bugs[2], 2);
  assert.equal(G.step(v, 4), undefined);
  v.bugs.fill(0);
  v.bugs[2] = 2;
  assert.ok(G.step(v, 4));
  for (let k = 0; k < 8; k++) {
    let a = G.start(k);
    const total = (u) => [...u.bugs, ...u.score].reduce((x, y) => x + y);
    while (!a.winner) {
      const next = G.step(a, G.cpu(a, k));
      assert.equal(total(next), total(a));
      a = next;
    }
    assert.ok(a.turn <= 16);
  }
});
test('firewind local turns undo individually and never award a campaign win', () => {
  const s = M.start.firewind(),
    keys = {},
    frames = [];
  cabinet(A.get('firewind'), s, keys, frames);
  keys.h();
  keys.x();
  assert.equal(s.logs[0].length, 2);
  keys.m();
  for (let j = 0; j < 4; j++) {
    keys.q();
    keys.d();
    keys.x();
  }
  assert.equal(s.logs[8].length, 4);
  keys.z();
  assert.equal(s.logs[8].length, 3);
  keys.m();
  keys.z();
  assert.equal(s.logs[0].length, 0);
  assert.equal(s.won[0], 0);
  s.logs[0] = [50];
  assert.equal(M.valid('firewind', s), false);
});
test('halfpipe ten complete trick lines, paused mid-spin resumes and view-only record replays', () => {
  const G = require('../arcade/packs/halfpipe.js'),
    keys = {},
    frames = [],
    surfaces = [];
  let s = M.start.halfpipe();
  const goals = [
    '122333',
    '122333',
    '121333',
    '112333',
    '122333',
    '121333',
    '121233',
    '121233',
    '122313',
    '122321',
  ];
  for (const [k, seq] of goals.entries()) {
    cabinet(A.get('halfpipe'), s, keys, frames, surfaces);
    const t = G.start(k);
    keys.x();
    while (!t.done) {
      const aim = +seq[t.run];
      let m = -1;
      if (!t.air && t.phase === Math.floor(G.travel(t) / 2)) m = 0;
      if (t.air === 1 || (t.spin && t.angle >= aim * 360)) m = 1;
      if (t.air === (aim === 3 ? 90 : 10)) m = 2;
      if (m !== -1) {
        assert.ok(G.action(t, m));
        surfaces.at(-1).onpointerdown([130 + m * 260, 490]);
        if (t.run === 1 && t.air === 1) {
          s = JSON.parse(JSON.stringify(s));
          cabinet(A.get('halfpipe'), s, keys, frames, surfaces);
          assert.equal(G.replay(k, s.logs[k], s.age[k]).spin, 1);
          keys.x();
        }
      }
      G.step(t);
      frames.at(-1)(1 / 45);
    }
    assert.ok(G.won(t));
    assert.equal(s.best[k], t.points);
    assert.equal(s.won[k], 1);
    assert.deepEqual(G.replay(k, s.record[k], 1500), t);
    const before = JSON.stringify(s);
    keys.b();
    for (let i = 0; i < t.age + 2; i++) frames.at(-1)(1 / 45);
    keys.x();
    assert.equal(JSON.stringify(s), before);
    keys.n();
  }
});
test('halfpipe early pump, spin brakes, grabs, bail and signature requirements', () => {
  const G = require('../arcade/packs/halfpipe.js'),
    t = G.start(9);
  assert.equal(G.action(t, 0), false);
  t.phase = 50;
  assert.ok(G.action(t, 0));
  assert.equal(G.action(t, 0), false);
  while (!t.air) G.step(t);
  assert.equal(t.power, 1);
  G.action(t, 1);
  G.action(t, 2);
  for (let i = 0; i < 20; i++) G.step(t);
  assert.equal(t.angle, 150);
  G.action(t, 1);
  while (t.air) G.step(t);
  assert.equal(t.power, 0);
  assert.equal(t.history[0].success, false);
  const mock = {
    ...t,
    done: true,
    points: 1400,
    rotations: 3,
    grabs: 5,
    history: [1, 2, 3].map((turns) => ({ turns, success: true })),
  };
  assert.equal(G.won(mock), false);
  mock.history.reverse();
  assert.ok(G.won(mock));
  mock.history[1].success = false;
  assert.equal(G.won(mock), false);
});
test('halfpipe half speed and rewind respect the live recording', () => {
  const s = M.start.halfpipe(),
    keys = {},
    frames = [];
  cabinet(A.get('halfpipe'), s, keys, frames);
  const run = (n) => {
    for (let j = 0; j < n; j++) frames.at(-1)(1 / 45);
  };
  keys.x();
  run(50);
  keys.a();
  run(50);
  keys.d();
  run(36);
  keys.d();
  run(100);
  keys.x();
  assert.equal(s.age[0], 236);
  keys.z();
  assert.equal(s.age[0], 193);
  assert.equal(s.logs[0].length, 3);
  keys.m();
  keys.x();
  run(100);
  keys.a();
  keys.x();
  assert.equal(s.age[10], 50);
  keys.m();
  run(5);
  assert.equal(s.age[0], 193);
  s.logs[0].push(1);
  assert.equal(M.valid('halfpipe', s), false);
});
test('hinges all ninety pairs yield the correct fifteen anagrams through keyboard input with mid-word restores', () => {
  const G = require('../arcade/packs/hinges.js'),
    keys = {},
    seen = new Set();
  let s = M.start.hinges();
  cabinet(A.get('hinges'), s, keys);
  for (let k = 0; k < 15; k++) {
    const l = G.issue(k);
    assert.notEqual(l.bank, l.word);
    assert.deepEqual([...l.bank].sort(), [...l.word].sort());
    for (const [a, b, c, h, j] of l.rows) {
      assert.ok(h.length > 8 && b[j]);
      seen.add(a + '/' + c);
      for (const [i, ch] of [...b].entries()) {
        keys[ch.toLowerCase()]();
        if (i === 1) {
          s = JSON.parse(JSON.stringify(s));
          cabinet(A.get('hinges'), s, keys);
        }
      }
    }
    assert.equal(G.count(l, s.words[k]), 6);
    for (const ch of l.word) keys[ch]();
    assert.equal(s.best[k], 3);
    keys.ArrowRight();
  }
  assert.equal(seen.size, 90);
});
test('hinges touch keyboard, skipping, hints and replacing a wrong anagram preserve records', () => {
  const keys = {},
    surfaces = [],
    s = M.start.hinges();
  const click = cabinet(A.get('hinges'), s, keys, [], surfaces);
  const tap = (x, y) => surfaces[0].onpointerdown([x, y]);
  tap(430, 468);
  tap(90, 406);
  tap(370, 406);
  assert.equal(s.words[0][0], 'BAG');
  tap(672, 468);
  keys.x();
  tap(59, 465);
  assert.equal(s.words[0][2], '');
  keys['?']();
  keys['?']();
  assert.equal(s.hints[0], 1);
  keys.f();
  click('Letter');
  assert.equal(s.words[0][2], 'A');
  for (const w of ['PPLE', 'HEART', 'PAPER', 'CUP', 'PHONE']) for (const ch of w) keys[ch]();
  keys.l();
  keys.l();
  assert.equal(s.words[0][6], 'L');
  keys.Backspace();
  for (const ch of 'PLATENPLANET') keys[ch]();
  assert.equal(s.best[0], 2);
  click('Replay issue');
  assert.equal(s.best[0], 2);
  assert.equal(s.hints[0], 0);
});
test('hinges repeated letters, hint cap, duplicate clue use and invalid drafts', () => {
  const G = require('../arcade/packs/hinges.js'),
    l = G.issue(13);
  assert.ok(G.allowed(l, 6, 'LL'));
  assert.ok(!G.allowed(l, 6, 'LLL'));
  const s = M.start.hinges(),
    keys = {};
  s.hints[0] = 99;
  cabinet(A.get('hinges'), s, keys);
  keys['?']();
  assert.equal(s.hints[0], 99);
  s.words[1][2] = 'abc';
  assert.equal(M.valid('hinges', s), false);
});
test('bullseye timed pointer throws finish all twelve boards at par with paused reloads', () => {
  const G = require('../arcade/packs/bullseye.js'),
    keys = {},
    frames = [],
    surfaces = [];
  let s = M.start.bullseye();
  cabinet(A.get('bullseye'), s, keys, frames, surfaces);
  const par = [1, 2, 2, 2, 3, 2, 2, 3, 3, 4, 4, 4];
  const run = (n) => {
    for (let i = 0; i < n; i++) frames.at(-1)(1 / 36);
  };
  const tap = () => surfaces.at(-1).onpointerdown([640, 433]);
  for (let k = 0; k < 12; k++) {
    const t = G.start(k),
      p = G.plan(t, G.menu(k), 0);
    assert.equal(p.length, par[k]);
    assert.ok(G.plan(t).every((a) => a.width >= 4));
    tap();
    let prev = 0;
    for (const [j, a] of p.entries()) {
      run((a.time - prev + 720) % 720);
      prev = a.time;
      tap();
      assert.equal(s.logs[k].at(-1), a.time);
      if (j === 0 && p.length > 1) {
        s = JSON.parse(JSON.stringify(s));
        cabinet(A.get('bullseye'), s, keys, frames, surfaces);
        run(100);
        assert.equal(s.clock[k], prev);
        keys.x();
      } else run(17);
    }
    assert.equal(s.best[k], p.length);
    assert.equal(G.replay(k, s.logs[k]).win, true);
    keys.n();
  }
});
test('bullseye blocked sectors, overshoot, one left and wrong finishing ring all spend a dart', () => {
  const G = require('../arcade/packs/bullseye.js');
  const t = G.play(G.start(2), 60);
  assert.equal(t.left, 4);
  for (const time of [18, 496, 136]) {
    const v = G.play(t, time);
    assert.ok(v.bust);
    assert.equal(v.left, 4);
    assert.equal(v.log.length, 2);
  }
  assert.equal(G.play(t, 0).hit.value, 0);
  for (let i = 0; i < 720; i++) {
    const a = G.aim(3, i);
    if (a.base === 2) assert.equal(a.value, 0);
  }
  const lost = G.replay(2, [60, 18, 496, 136]);
  assert.ok(lost.done && !lost.win);
  assert.equal(G.plan(lost), undefined);
});
test('bullseye practice ticks, checkout advice and undo stay separate from timed records', () => {
  const s = M.start.bullseye(),
    keys = {},
    frames = [];
  cabinet(A.get('bullseye'), s, keys, frames);
  keys.x();
  frames[0](0.08);
  keys.c();
  keys.m();
  keys.h();
  for (let i = 0; i < 8; i++) keys.ArrowUp();
  for (let i = 0; i < 10; i++) keys.ArrowRight();
  frames[0](0.08);
  assert.equal(s.clock[12], 250);
  keys.x();
  assert.equal(s.best[12], 1);
  keys.z();
  assert.equal(s.logs[12].length, 0);
  assert.equal(s.best[12], 1);
  keys.m();
  assert.equal(s.best[0], 0);
  assert.equal(s.clock[0], 2);
  s.logs[0] = [720];
  assert.equal(M.valid('bullseye', s), false);
});
test('dominoes sixteen uniquely solvable trays cover every cell and pair once after pointer play and restores', () => {
  const G = require('../arcade/packs/dominoes.js'),
    keys = {},
    frames = [],
    surfaces = [];
  let s = M.start.dominoes();
  cabinet(A.get('dominoes'), s, keys, frames, surfaces);
  for (const [k, digits] of G.layouts.entries()) {
    const l = G.board(digits),
      sol = G.solve(l),
      d = 470 / l.w;
    assert.equal(sol.length, 1);
    assert.equal(l.h * l.w, digits.length);
    const tap = (i) =>
      surfaces
        .at(-1)
        .onpointerdown([
          17 + d * ((i % l.w) + 0.5),
          248 - (l.h * d) / 2 + d * (Math.floor(i / l.w) + 0.5),
        ]);
    for (const [j, m] of sol[0].entries()) {
      const { a, b } = l.edges[m];
      tap(b);
      tap(a);
      if (j === 2) {
        s = JSON.parse(JSON.stringify(s));
        cabinet(A.get('dominoes'), s, keys, frames, surfaces);
      }
    }
    const v = G.used(l, s.moves[k]);
    assert.equal(v.busy.size, digits.length);
    assert.deepEqual(v.spent, new Set(l.all));
    assert.equal(s.best[k], 2);
    keys.n();
  }
});
test('dominoes lift and undo, rack browsing, duplicate tile protection and saved notes', () => {
  const keys = {},
    s = M.start.dominoes(),
    surfaces = [];
  const click = cabinet(A.get('dominoes'), s, keys, [], surfaces);
  keys.x();
  keys.ArrowRight();
  keys.x();
  assert.deepEqual(s.moves[0], [0]);
  keys.ArrowRight();
  keys.x();
  keys.ArrowRight();
  keys.x();
  assert.deepEqual(s.moves[0], [0]);
  keys.h();
  keys.m();
  assert.equal(s.pips, true);
  surfaces[0].onpointerdown([554, 87]);
  keys.ArrowLeft();
  keys.ArrowLeft();
  keys.x();
  assert.deepEqual(s.moves[0], []);
  cabinet(A.get('dominoes'), s, keys);
  keys.z();
  assert.deepEqual(s.moves[0], [0]);
  keys.z();
  assert.deepEqual(s.moves[0], []);
  assert.equal(s.help[0], 1);
  s.history[0] = [17];
  assert.equal(M.valid('dominoes', s), false);
});
test('dominoes forced pair and forced cell deductions agree with every solution', () => {
  const G = require('../arcade/packs/dominoes.js');
  const kinds = new Set();
  for (const digits of G.layouts) {
    const l = G.board(digits),
      path = G.solve(l)[0];
    path.forEach((j, k) => {
      const v = G.used(l, path.slice(0, k)),
        a = G.branch(l, v);
      assert.ok(a.options.includes(j));
      if (a.options.length === 1) kinds.add(a.kind);
    });
  }
  assert.equal(kinds.size, 2);
});
test('kaiten perfect shifts work through the counter, including a reload in each shop', () => {
  const G = require('../arcade/packs/kaiten.js'),
    keys = {},
    surfaces = [],
    frames = [];
  let s = M.start.kaiten();
  const open = () => cabinet(A.get('kaiten'), s, keys, frames, surfaces);
  open();
  for (const [k, max] of [144, 132, 192, 192, 182, 186, 192, 234, 234, 228].entries()) {
    const l = G.service(k),
      p = G.solve(l);
    assert.equal(p.score, max);
    assert.ok(p.score >= G.targets[k]);
    const tap = (x, y) => surfaces.at(-1).onpointerdown([x, y]);
    for (const [i, m] of p.path.entries()) {
      if (i === 4) {
        s = JSON.parse(JSON.stringify(s));
        open();
      }
      if (m >= 4) tap(600, 450);
      if (m === 0) keys.x();
      else if (m !== 7) tap(132 + 246 * ((m - 1) % 3), 170);
      for (let j = 0; j < 3; j++) frames.at(-1)(0.08);
    }
    assert.deepEqual(s.logs[k], p.path);
    assert.equal(s.best[k], max);
    assert.deepEqual(G.replay(l, s.logs[k]).at, Array(3).fill(l.len));
    keys.n();
  }
  assert.equal(s.page, 0);
});
test('kaiten uses one action per plate, resets chains on saving and never spends a reserve twice', () => {
  const G = require('../arcade/packs/kaiten.js'),
    l = G.service(2);
  const t = G.replay(l, [0, 0, 7]);
  assert.equal(t.tray, 1);
  assert.equal(t.holds, 0);
  assert.equal(t.belt[2], 2);
  assert.equal(G.move(l, t, 7), undefined);
  const v = G.replay(l, [0, 0, 7, 3, 1, 3, 2]);
  assert.equal(v.score, 52);
  assert.equal(v.chain, 4);
  const w = G.move(l, v, 4);
  assert.equal(w.score, 68);
  assert.equal(w.tray, -1);
  assert.equal(G.move(l, w, 4), undefined);
  assert.equal(G.move(l, w, 0).chain, 0);
  const miss = G.replay(l, Array(18).fill(0));
  assert.equal(miss.clock, 14);
  assert.equal(miss.score, 0);
  assert.equal(G.move(l, miss, 0), undefined);
});
test('kaiten pauses rush on return and keeps records and undo separate from planning', () => {
  const keys = {},
    frames = [],
    s = M.start.kaiten(),
    open = () => cabinet(A.get('kaiten'), s, keys, frames);
  let click = open();
  click('Advice');
  click('Pass');
  click('Rush mode');
  const time = () => {
    for (let i = 0; i < 48; i++) frames.at(-1)(0.08);
  };
  time();
  assert.deepEqual(s.logs[10], []);
  click('Start rush');
  time();
  assert.deepEqual(s.logs[10], [0]);
  click = open();
  time();
  keys.x();
  assert.deepEqual(s.logs[10], [0]);
  keys[' ']();
  keys.x();
  for (const m of '131322') keys[m]();
  assert.equal(s.best[10], 144);
  click('Undo');
  assert.equal(s.logs[10].length, 7);
  click('Restart shift');
  assert.equal(s.best[10], 144);
  click('Plan mode');
  assert.deepEqual(s.logs[0], [0]);
  assert.equal(s.best[0], 0);
  s.logs[0] = [7, 6, 0];
  open();
  assert.deepEqual(s.logs[0], [0]);
  s.logs[10] = [8];
  assert.ok(!M.valid('kaiten', s));
  s.logs[10] = Array(12).fill(0);
  assert.ok(!M.valid('kaiten', s));
});
test('portals can beat every rink in a full first-to-five with limited paddle speed', () => {
  const G = require('../arcade/packs/portals.js');
  for (let k = 0; k < 8; k++) {
    const s = M.start.portals(),
      t = s.matches[k];
    let y = 220;
    for (let j = 0; j < 30000 && !G.over(t); j++) {
      if (!t.vx) {
        if (!t.side) t.aim = ((7 + t.points[0] * 5 + t.points[1] * 3) % 11) - 5;
        G.launch(k, t);
      }
      if (j % 14 === 0) {
        y = 220;
        if (t.vx < 0) {
          const p = { ...t };
          for (let n = 0; n < 65 && p.x > 73; n++) G.glide(k, p);
          y = p.py + Math.sin(j + 1) * 30;
        }
      }
      const ev = G.update(k, t, [y, 220]);
      if (ev || j % 120 === 0) assert.ok(M.valid('portals', s));
    }
    assert.equal(t.points[0], 5, 'rink ' + k);
    assert.ok(!t.vx);
    G.launch(k, t);
    assert.ok(!t.vx);
  }
});
test('portals suspends each ring pair after one jump, then unlocks them on a boosted return', () => {
  const G = require('../arcade/packs/portals.js'),
    t = G.fresh();
  Object.assign(t, { x: 227, py: 122, vx: 310 });
  const trace = G.trail(0, t);
  assert.ok(trace[0][2]);
  assert.equal(t.x, 227);
  assert.equal(G.update(0, t, [220, 220], true), 'warp');
  assert.equal(t.x, 488);
  assert.equal(t.py, 318);
  for (let i = 0; i < 12; i++) G.update(0, t, [220, 220], true);
  assert.equal(t.warps, 1);
  Object.assign(t, { x: 500, py: 220 });
  G.rush(t, 1);
  for (let i = 0; i < 50 && !t.hits; i++) G.update(0, t, [220, 220], true);
  assert.equal(t.hits, 1);
  assert.ok(t.vx < -410);
  assert.equal(t.used, false);
  const old = t.timer[1];
  G.rush(t, 1);
  assert.equal(t.timer[1], old);
});
test('portals separates two paddles, records a win, pauses on reload and keeps solo progress', () => {
  const s = M.start.portals(),
    keys = {},
    frames = [],
    surfaces = [],
    open = () => cabinet(A.get('portals'), s, keys, frames, surfaces);
  let click = open();
  click('Aim down');
  click('Serve');
  let frame = () => frames.at(-1)(0.08);
  frame();
  click('Lunge');
  frame();
  const snapshot = JSON.stringify(s);
  frames.length = 0;
  click = open();
  frame();
  assert.equal(JSON.stringify(s), snapshot);
  click('Resume');
  frame();
  assert.notEqual(JSON.stringify(s), snapshot);
  click('Two players');
  const c = surfaces.at(-1);
  c.onpointerdown([75, 80]);
  c.onpointerdown([630, 360]);
  for (let i = 0; i < 5; i++) frame();
  assert.deepEqual(s.matches[8].y, [80, 360]);
  click('Serve');
  keys['/']();
  frame();
  assert.ok(s.matches[8].timer[1] > 1);
  click('Solo');
  click('Show path');
  const t = s.matches[0];
  Object.assign(t, { points: [4, 3], x: 719, py: 120, vx: 500, vy: 0 });
  click('Resume');
  frame();
  assert.equal(s.won[0], 1);
  click('Rematch');
  assert.deepEqual(s.matches[0].points, [0, 0]);
  assert.ok(s.matches[8].vx);
  assert.equal(s.won[0], 1);
  s.matches[8].timer[0] = Infinity;
  assert.ok(!M.valid('portals', s));
});
test('shoals maps all have one solution and clues lead to it tile by tile', () => {
  const G = require('../arcade/packs/shoals.js');
  assert.equal(G.charts.length, 16);
  const ids = new Set();
  for (const b of G.charts) {
    const sol = G.solutions(b);
    assert.equal(sol.length, 1);
    ids.add(sol[0].join(''));
    const a = G.base(b);
    for (let step = 0; step < b.n - b.roots.length; step++) {
      const [i, v, why] = G.suggest(b, a, sol[0]);
      assert.equal(a[i], 0);
      assert.equal(sol[0][i], v);
      assert.ok(why.length > 20);
      a[i] = v;
    }
    assert.ok(G.check(b, a).won);
    const j = b.cells.find((i) => !b.clues[i]);
    a[j] = 3 - a[j];
    assert.ok(!G.check(b, a).won);
    assert.equal(G.solutions(b, a).length, 0);
    assert.deepEqual(G.suggest(b, a, sol[0]).slice(0, 2), [j, 0]);
  }
  assert.equal(ids.size, 16);
});
test('shoals catches crowded lights, stranded sea and solid squares before the last tile', () => {
  const G = require('../arcade/packs/shoals.js'),
    b = G.charts[0];
  const state = (indices, v) => {
    const a = G.base(b);
    indices.forEach((i) => (a[i] = v));
    return G.check(b, a);
  };
  assert.match(state([4, 8], 1).message, /Separate/);
  assert.match(state([2, 3, 6, 7], 2).message, /2 × 2/);
  const a = G.base(b);
  a[1] = a[4] = 1;
  a[0] = a[15] = 2;
  assert.ok(G.check(b, a).bad.has(15));
  assert.match(state([4], 1).message, /too much/);
});
test('shoals supports dragging, undo, saved marks and full chart completion via clues', () => {
  const G = require('../arcade/packs/shoals.js'),
    keys = {},
    surfaces = [];
  let s = M.start.shoals();
  const open = () => cabinet(A.get('shoals'), s, keys, [], surfaces);
  let click = open();
  const c = surfaces[0];
  c.onpointerdown([150, 135]);
  c.onpointermove([260, 135]);
  c.onpointerup();
  assert.deepEqual(s.logs[0], [2, 5]);
  click('Undo');
  assert.deepEqual(s.logs[0], [2]);
  s = JSON.parse(JSON.stringify(s));
  click = open();
  click('Land');
  keys.ArrowRight();
  keys.Enter();
  assert.deepEqual(s.logs[0], [2, 1]);
  click('Clue');
  click('Apply clue');
  assert.equal(s.logs[0].at(-1), 0);
  for (const [k, b] of G.charts.entries()) {
    const blank = G.check(b, G.replay(b, s.logs[k])).blank;
    for (let i = 0; i < blank; i++) {
      keys.h();
      keys.c();
    }
    assert.equal(s.won[k], 1);
    keys.n();
  }
  assert.equal(s.page, 0);
  click('Clear chart');
  assert.equal(s.won[0], 1);
  s.logs[0] = [48];
  assert.ok(!M.valid('shoals', s));
});
test('pressroom has independent routes and accepts exactly one headline per assignment', () => {
  const G = require('../arcade/packs/pressroom.js'),
    seen = new Set();
  for (let k = 0; k < 12; k++) {
    const l = G.lead(k),
      ok = G.routes(l);
    assert.ok(ok.length >= 3);
    for (const item of l.items) {
      assert.ok(item[3].length > 38);
      seen.add(item[3]);
    }
    for (const pair of ok) {
      assert.ok(G.expense(l, pair) <= l.budget);
      assert.notEqual(l.items[pair[0]][1], l.items[pair[1]][1]);
      for (let h = 0; h < 3; h++) assert.equal(!G.review(l, pair, pair, h), h === l.truth);
      assert.ok(G.review(l, [], pair, l.truth));
      assert.ok(G.review(l, pair, [pair[0], pair[0]], l.truth));
    }
  }
  assert.equal(seen.size, 72);
});
test('pressroom lets a reporter resume all twelve gold drafts and pin the correct notes', () => {
  const G = require('../arcade/packs/pressroom.js'),
    keys = {};
  let s = M.start.pressroom();
  const open = () => cabinet(A.get('pressroom'), s, keys);
  open();
  for (const [k, route] of [
    '26c',
    '14a',
    '12b',
    '25c',
    '13a',
    '14b',
    '15c',
    '24a',
    '13b',
    '14a',
    '34c',
    '45b',
  ].entries()) {
    keys[route[0]]();
    keys.q();
    s = JSON.parse(JSON.stringify(s));
    open();
    keys[route[1]]();
    keys.q();
    keys[route[2]]();
    keys.x();
    assert.equal(s.best[k], 3);
    assert.ok(s.files[k].done);
    keys.z();
    assert.equal(G.rating(G.lead(k), s.files[k]), 3);
    keys.n();
  }
  assert.equal(s.page, 0);
  assert.ok(s.best.every((v) => v === 3));
});
test('pressroom blocks overspending, discards background and handles editor corrections', () => {
  const s = M.start.pressroom(),
    keys = {},
    click = cabinet(A.get('pressroom'), s, keys);
  const t = s.files[0];
  keys[1]();
  keys.q();
  keys[3]();
  keys.q();
  keys.c();
  keys.x();
  assert.equal(t.corrections, 1);
  assert.ok(!t.done);
  keys[6]();
  keys.q();
  keys[2]();
  assert.deepEqual(t.notes, [0, 2, 5]);
  assert.deepEqual(t.pair, [2, 5]);
  keys.z();
  assert.deepEqual(t.pair, [2]);
  keys[2]();
  keys.q();
  keys.x();
  assert.equal(s.best[0], 1);
  click('Replay story');
  assert.equal(s.best[0], 1);
  s.files[0].pair = [1];
  assert.ok(!M.valid('pressroom', s));
  s.files[0].notes = [1, 1];
  assert.ok(!M.valid('pressroom', s));
});
test('marbles all twelve tracks have multiple perfect routes, with wind and misses', () => {
  const G = require('../arcade/packs/marbles.js');
  for (const [k, l] of G.courses.entries()) {
    const best = G.bests(k);
    assert.ok(best.length >= 2);
    assert.equal(G.run(l, G.initial()).score, 0);
    const suggested = G.advice(k, G.initial());
    assert.deepEqual(G.layout(k, suggested), suggested);
    for (const p of best) {
      const t = G.run(l, p);
      assert.ok(t.caught);
      assert.equal(t.score, 4);
      assert.ok(Math.abs(t.impact - l.cup) <= l.width);
      assert.deepEqual(
        t.events.map((e) => e[1]),
        [0, 1, 2],
      );
      assert.ok(t.path.every(([x, y]) => Number.isFinite(x + y)));
    }
    if (l.wind) assert.notEqual(G.run({ ...l, wind: 0 }, suggested).impact, G.run(l, suggested).impact);
  }
  assert.equal(G.run(G.courses[11], [7, 1, 8, 8]).status, 'Stalled');
});
test('marbles every course plays to gold with keyboard adjustments, pause, reload and best replay', () => {
  const G = require('../arcade/packs/marbles.js'),
    keys = {},
    frames = [];
  let s = M.start.marbles();
  const open = () => {
    frames.length = 0;
    return cabinet(A.get('marbles'), s, keys, frames);
  };
  let click = open();
  for (const [k, l] of G.courses.entries()) {
    const p = G.advice(k, s.track[k]);
    keys.h();
    for (let i = 0; i < 4; i++) {
      keys['abcd'[i]]();
      const d = p[i] - s.track[k][i];
      for (let j = 0; j < Math.abs(d); j++) keys[d > 0 ? 'ArrowDown' : 'ArrowUp']();
    }
    assert.deepEqual(s.track[k], p);
    click('Release');
    frames[0](0.08);
    click('Pause');
    const age = s.age[k];
    assert.ok(age > 0);
    s = JSON.parse(JSON.stringify(s));
    click = open();
    assert.equal(s.age[k], age);
    click('Resume');
    for (let i = 0; i < 100; i++) frames[0](0.08);
    assert.equal(s.best[k], 4);
    assert.deepEqual(s.record[k], p);
    click('Reset rails');
    click('Replay best');
    for (let i = 0; i < 100; i++) frames[0](0.08);
    assert.deepEqual(s.track[k], G.initial());
    assert.equal(s.age[k], 0);
    click('Undo');
    assert.deepEqual(s.track[k], p);
    keys.n();
  }
  assert.equal(s.page, 0);
});
test('marbles batches a drag into one undo, clamps impossible saved heights and leaves half speed on', () => {
  const s = M.start.marbles(),
    keys = {},
    surfaces = [],
    frames = [];
  s.track[0][0] = 8;
  const click = cabinet(A.get('marbles'), s, keys, frames, surfaces);
  const c = surfaces[0];
  assert.equal(s.track[0][0], 3);
  c.onpointerdown([158, 209]);
  c.onpointermove([158, 260]);
  c.onpointermove([158, 800]);
  c.onpointerup();
  assert.equal(s.track[0][0], 5);
  assert.equal(s.undo[0].length, 1);
  click('Undo');
  assert.equal(s.track[0][0], 3);
  click('Half speed');
  click('Release');
  frames[0](0.08);
  assert.equal(s.age[0], 4);
  keys.e();
  assert.equal(s.age[0], 0);
  assert.ok(s.slow);
  s.undo[0] = [[1, 2, 3, 9]];
  assert.ok(!M.valid('marbles', s));
});
test('sheepdog shortest pars are reachable by walking and calling across fourteen saved fields', () => {
  const G = require('../arcade/packs/sheepdog.js'),
    keys = {},
    frames = [],
    surfaces = [];
  let s = M.start.sheepdog();
  const open = () => {
    frames.length = 0;
    return cabinet(A.get('sheepdog'), s, keys, frames, surfaces);
  };
  open();
  for (const [k, b] of G.boards.entries()) {
    const path = G.solve(b);
    assert.equal(path.length, G.par[k]);
    assert.ok(!G.won(b, b.initial));
    for (const [j, m] of path.entries()) {
      if (j === 2) {
        s = JSON.parse(JSON.stringify(s));
        open();
      }
      if (m >= 4) {
        keys[m - 3]();
        assert.equal(s.logs[k].length, j);
      }
      keys[['ArrowUp', 'ArrowRight', 'ArrowDown', 'ArrowLeft', 'b', 'r'][m]]();
      for (let i = 0; i < 4; i++) frames[0](0.08);
    }
    assert.equal(s.best[k], path.length);
    assert.deepEqual(s.logs[k], path);
    keys.z();
    assert.ok(!G.won(b, G.replay(b, s.logs[k])));
    assert.equal(s.best[k], path.length);
    keys.n();
  }
  assert.equal(s.page, 0);
});
test('sheepdog resolves follow chains, competing destinations, rocks and radius before motion', () => {
  const G = require('../arcade/packs/sheepdog.js');
  const call = (rows, m) => {
    const b = G.field(rows);
    return G.move(b, b.initial, m);
  };
  assert.deepEqual(call(['Dss..'], 4).sheep, [2, 3]);
  assert.equal(call(['Dss#.'], 4), undefined);
  assert.equal(call(['Dss..'], 5), undefined);
  assert.equal(call(['s.s', '...', '.D.'], 5), undefined);
  assert.equal(call(['D..', '..#', '.s.'], 4), undefined);
  assert.equal(call(['D..', '.#.', '.s.'], 5), undefined);
  assert.deepEqual(call(['D.s.s.'], 4).sheep, [3, 4]);
  assert.equal(call(['Ds..'], 1), undefined);
  assert.equal(call(['D..', 'ss.', '##.'], 4), undefined);
});
test('sheepdog previews are free, taps can finish a field, and corrupt input cannot add invalid steps', () => {
  const G = require('../arcade/packs/sheepdog.js'),
    keys = {},
    surfaces = [],
    s = M.start.sheepdog();
  s.logs[0] = [1, 2];
  const click = cabinet(A.get('sheepdog'), s, keys, [], surfaces);
  assert.deepEqual(s.logs[0], [2]);
  click('Undo');
  click('Hint');
  const tap = (x, y) => surfaces[0].onpointerdown([x, y]);
  tap(125, 530);
  assert.deepEqual(s.logs[0], []);
  click('Bark');
  tap(425, 315);
  tap(425, 395);
  tap(550, 520);
  click('Bell');
  assert.ok(G.won(G.boards[0], G.replay(G.boards[0], s.logs[0])));
  assert.equal(s.best[0], 4);
  click('Restart field');
  assert.equal(s.best[0], 4);
  s.logs[0] = [6];
  assert.ok(!M.valid('sheepdog', s));
});
test('midnight reaches every one of the 150 cabinets at par with restored campaign shifts', () => {
  const G = require('../arcade/packs/midnight.js'),
    keys = {},
    frames = [],
    ids = new Set();
  let s = M.start.midnight();
  const open = () => {
    frames.length = 0;
    return cabinet(A.get('midnight'), s, keys, frames);
  };
  let click = open();
  for (const [k, seed] of G.seeds.entries()) {
    const l = G.deal(seed),
      p = G.resolve(l);
    assert.equal(p.length, G.pars[k]);
    assert.deepEqual(l.flat().sort(), [0, 0, 0, 1, 1, 1, 2, 2, 2, 3, 3, 3, 4, 4, 4]);
    for (let j = 0; j < 15; j++) ids.add(A.games[15 * k + j].id);
    for (const [j, m] of p.entries()) {
      if (j === 4) {
        s = JSON.parse(JSON.stringify(s));
        click = open();
      }
      keys['abc123s'[m]]();
      keys.x();
      frames[0](0.08);
      assert.equal(s.logs[k][j], m);
    }
    assert.equal(s.best[k], p.length);
    assert.equal(G.count(G.replay(l, s.logs[k])), 15);
    click('Undo');
    assert.equal(s.best[k], p.length);
    click('Advice');
    keys.x();
    keys.n();
  }
  assert.equal(ids.size, 150);
  assert.ok(ids.has('midnight'));
  assert.equal(s.page, 0);
});
test('midnight pairs share materials and obey power, heat and restock limits', () => {
  const G = require('../arcade/packs/midnight.js'),
    l = [[2], [2], [0]],
    t = G.first();
  assert.deepEqual(G.act(l, t, 3), { at: [1, 1, 0], power: 2, parts: 1, heat: 6, turn: 1 });
  assert.match(G.why(l, t, 4), /matching/);
  for (const [changes, re] of [
    [{ power: 3 }, /power/],
    [{ parts: 1 }, /parts/],
    [{ heat: 4 }, /hot/],
  ]) {
    const v = { ...t, ...changes };
    assert.equal(G.act(l, v, 3), undefined);
    assert.match(G.why(l, v, 3), re);
  }
  const charged = G.act(l, G.act(l, t, 6), 6);
  assert.equal(G.act(l, charged, 6), undefined);
  assert.equal(G.act(l, { ...t, heat: 8 }, 2).heat, 5);
  assert.equal(G.act(l, { ...t, turn: 32 }, 2), undefined);
});
test('midnight keeps separate overtime progress, rejects illegal actions and supports fresh deals', () => {
  const G = require('../arcade/packs/midnight.js'),
    keys = {},
    s = M.start.midnight();
  s.logs[0] = [3, 4];
  const click = cabinet(A.get('midnight'), s, keys);
  assert.deepEqual(s.logs[0], []);
  keys.h();
  keys.x();
  assert.deepEqual(s.logs[0], [5]);
  click('Overtime');
  const p = G.resolve(G.deal(150));
  for (const m of p) {
    keys['abc123s'[m]]();
    keys.x();
  }
  assert.equal(s.best[10], p.length);
  assert.equal(s.best[0], 0);
  click('Shuffle');
  assert.equal(s.seed, 151);
  assert.deepEqual(s.logs[10], []);
  click('Campaign');
  assert.deepEqual(s.logs[0], [5]);
  s.logs[1] = Array(33).fill(0);
  assert.ok(!M.valid('midnight', s));
});
test('carom every gold line wins after both contacts and the required cushions', () => {
  const G = require('../arcade/packs/carom.js');
  for (const [k, line] of G.goldLines.entries()) {
    const v = G.shot(k, ...line);
    assert.ok(v.won);
    assert.equal(v.hits, 3);
    assert.ok(v.end > v.first);
    assert.ok(v.rails >= G.rooms[k][4]);
    assert.ok(v.bounces.every(([j]) => j <= v.end));
    assert.ok(v.frames.every((f) => f.xy.flat().every(Number.isFinite)));
    assert.deepEqual(v, G.shot(k, ...line));
  }
  const short = G.shot(8, 7, 10, 0);
  assert.equal(short.order, '21');
  assert.equal(short.rails, 1);
  assert.ok(!short.won);
  assert.ok(!G.shot(1, 10, 6, 0).won);
  assert.ok(G.shot(1, 10, 6, -1).won);
});
test('carom clears all twelve tables via the aiming surface, paused restores and replay controls', () => {
  const G = require('../arcade/packs/carom.js'),
    frames = [],
    keys = {},
    surfaces = [];
  let s = M.start.carom();
  const open = () => {
    frames.length = 0;
    return cabinet(A.get('carom'), s, keys, frames, surfaces);
  };
  let click = open();
  for (const [k, [a, p, spin]] of G.goldLines.entries()) {
    const c = surfaces.at(-1),
      [x, y] = G.rooms[k][1],
      r = (a * Math.PI) / 180;
    c.onpointerdown([x, y]);
    c.onpointermove([x + 35 * Math.cos(r), y + 35 * Math.sin(r)]);
    c.onpointerup();
    c.onpointerdown([54 + (p - 4) * 103, 490]);
    for (let n = 0; n < (spin === 1 ? 1 : 2); n++) keys.s();
    assert.deepEqual(s.cues[k], [a, p, spin]);
    click('Shoot');
    frames[0](0.08);
    click('Pause');
    const age = s.ages[k];
    s = JSON.parse(JSON.stringify(s));
    click = open();
    assert.equal(s.ages[k], age);
    click('Resume');
    for (let j = 0; j < 120; j++) frames[0](0.08);
    assert.deepEqual(s.best[k], [a, p, spin]);
    keys.e();
    keys.ArrowRight();
    click('Replay best');
    for (let j = 0; j < 120; j++) frames[0](0.08);
    assert.equal(s.cues[k][0], (a + 1) % 360);
    assert.equal(s.ages[k], 0);
    keys.n();
  }
  assert.equal(s.page, 0);
  assert.equal(s.best.filter((a) => a.length).length, 12);
});
test('carom prevents empty replays, clamps strength and keeps misses out of the records', () => {
  const frames = [],
    keys = {},
    s = M.start.carom();
  const click = cabinet(A.get('carom'), s, keys, frames);
  keys.r();
  keys.ArrowLeft();
  assert.equal(s.cues[0][0], 359);
  keys.ArrowRight();
  for (let i = 0; i < 8; i++) {
    keys.ArrowDown();
    keys.h();
  }
  assert.equal(s.cues[0][1], 4);
  assert.equal(s.clues[0], 3);
  click('Half speed');
  keys[' ']();
  frames[0](0.08);
  assert.equal(s.ages[0], 2);
  for (let i = 0; i < 140; i++) frames[0](0.08);
  assert.deepEqual(s.best[0], []);
  s.cues[0] = [360, 5, 0];
  assert.ok(!M.valid('carom', s));
});
test('cylinder uniquely solves every score and can advise from a wrong pin', () => {
  const G = require('../arcade/packs/cylinder.js');
  for (const [k, [, , melody]] of G.layouts.entries()) {
    const l = G.chart(k),
      p = [...melody].map(Number);
    assert.deepEqual(G.solve(l), [p]);
    assert.ok(G.diff(l, p).won);
    const a = Array(l.n).fill(0);
    a[0] = (p[0] % 5) + 1;
    assert.equal(G.solve(l, a).length, 0);
    for (let n = 0; n <= l.n && !G.diff(l, a).won; n++) {
      const [i, v] = G.clue(l, a);
      a[i] = v;
    }
    assert.deepEqual(a, p);
  }
  assert.deepEqual(G.strike(G.chart(2), 7, 5), [
    [7, 5],
    [0, 1],
  ]);
  assert.deepEqual(G.strike(G.chart(3), 7, 1), [
    [7, 1],
    [0, 5],
  ]);
});
test('cylinder enters twelve complete music rolls through pointer and keys and resumes from storage', () => {
  const G = require('../arcade/packs/cylinder.js'),
    keys = {},
    surfaces = [],
    frames = [];
  let s = M.start.cylinder(),
    open = () => cabinet(A.get('cylinder'), s, keys, frames, surfaces);
  let click = open();
  for (const [k, [, , melody]] of G.layouts.entries()) {
    const c = surfaces.at(-1),
      x = (i) => 68 + ((i + 0.5) * 678) / melody.length;
    for (const [j, q] of [...melody].entries()) {
      if (!q) continue;
      c.onpointerdown([x(j), 113]);
      c.onpointermove([x(j), 113 + (5 - q) * 60]);
      c.onpointerup([x(j), 113 + (5 - q) * 60]);
    }
    assert.equal(s.won[k], 1);
    click('Play score');
    frames.at(-1)(0.65);
    click('Stop score');
    s = JSON.parse(JSON.stringify(s));
    click = open();
    assert.deepEqual(s.rolls[k], [...melody].map(Number));
    keys.n();
  }
  assert.equal(s.page, 0);
  click('Clear roll');
  keys.h();
  keys.c();
  assert.equal(s.rolls[0][0], 1);
  keys.z();
  assert.equal(s.rolls[0][0], 0);
});
test('cylinder studio layers wrap, keep separate saved pins and tolerate missing audio', () => {
  const s = M.start.cylinder(),
    keys = {},
    frames = [],
    click = cabinet(A.get('cylinder'), s, keys, frames);
  keys.p();
  keys.s();
  keys.m();
  click('Mirror pins');
  keys[3]();
  keys[1]();
  keys[0]();
  keys[5]();
  click('Play roll');
  frames[0](0.68);
  click('Slower');
  click('Stop roll');
  keys.s();
  assert.equal(s.page, 11);
  assert.ok(s.rolls[11].every((v) => !v));
  keys.s();
  assert.ok(s.layer);
  assert.deepEqual(s.rolls[12].slice(0, 4), [3, 1, 0, 5]);
  s.rolls[12][2] = 6;
  assert.ok(!M.valid('cylinder', s));
});
test('cylinder sound is opt-in and each new beat triggers the correct pitches until muted', () => {
  const previous = global.AudioContext,
    notes = [],
    stops = [];
  global.AudioContext = class {
    currentTime = 0;
    resume() {}
    createOscillator() {
      return {
        frequency: {},
        connect: noop,
        start() {
          notes.push(this.frequency.value);
        },
        stop(t) {
          stops.push(t);
        },
      };
    }
    createGain() {
      return { gain: { setValueAtTime: noop, exponentialRampToValueAtTime: noop }, connect: noop };
    }
  };
  try {
    const keys = {},
      frames = [],
      click = cabinet(A.get('cylinder'), M.start.cylinder(), keys, frames);
    keys.t();
    assert.deepEqual(notes, []);
    keys.t();
    click('Sound on');
    click('Play score');
    for (let i = 0; i < 7; i++) frames[0](0.08);
    assert.deepEqual(notes, [261.63, 261.63, 261.63, 329.63]);
    assert.ok(stops.every((t) => t === 0.51));
    assert.equal(stops.length, 4);
    click('Mute');
    for (let i = 0; i < 14; i++) frames[0](0.08);
    assert.equal(notes.length, 4);
  } finally {
    if (previous) global.AudioContext = previous;
    else delete global.AudioContext;
  }
});
test('meadow all ten seasons require intervention and have attainable gold scores', () => {
  const G = require('../arcade/packs/meadow.js'),
    used = new Set();
  for (let k = 0; k < 10; k++) {
    const l = G.season(k),
      v = G.solve(l),
      t = G.replay(l, v.path);
    assert.equal(v.path.length, l.days.length);
    assert.ok(t.done && t.alive);
    assert.equal(t.points, G.medal[k]);
    assert.ok(t.points > G.goals[k]);
    const idle = G.replay(l, Array(l.days.length).fill(0));
    assert.ok(!idle.alive || idle.points < G.goals[k]);
    assert.equal(t.funds, l.funds - v.path.filter(Boolean).length);
    for (const m of v.path) used.add(m);
  }
  assert.equal(used.size, 5);
});
test('meadow protects foxes from frost, permits no overdraft and stops after a collapse', () => {
  const G = require('../arcade/packs/meadow.js'),
    l = { start: [6, 4, 3], days: [3, 4], funds: 1 },
    t = G.initial(l);
  const idle = G.next(l, t, 0),
    safe = G.next(l, t, 3);
  assert.ok(safe.pop[2] > idle.pop[2]);
  assert.ok(safe.pop[1] > idle.pop[1]);
  assert.equal(G.next(l, safe, 2), undefined);
  const dry = G.next(l, { ...t, pop: [1, 10, 3] }, 0);
  assert.ok(dry.done && !dry.alive);
  assert.equal(G.next(l, dry, 1), undefined);
  assert.equal(dry.points, 0);
});
test('meadow planning, weather, undo and saved field journals work through the controls', () => {
  const G = require('../arcade/packs/meadow.js'),
    keys = {},
    surfaces = [];
  let s = M.start.meadow();
  const open = () => cabinet(A.get('meadow'), s, keys, [], surfaces);
  let click = open();
  for (let k = 0; k < 10; k++) {
    const l = G.season(k);
    surfaces.at(-1).onpointerdown([741, 60]);
    click('History');
    click('Forecast');
    click('Advice');
    assert.deepEqual(s.logs[k], []);
    keys.x();
    keys.z();
    assert.deepEqual(s.logs[k], []);
    for (let i = 0; i < l.days.length; i++) {
      if (i === 2) {
        s = JSON.parse(JSON.stringify(s));
        click = open();
      }
      keys.h();
      keys.x();
    }
    assert.equal(s.best[k], G.medal[k]);
    click('Undo');
    assert.equal(s.best[k], G.medal[k]);
    keys.n();
  }
  assert.equal(s.page, 0);
  s.logs[0] = Array(9).fill(0);
  assert.ok(!M.valid('meadow', s));
});
test('inlay every market is winnable against the first rival through rotation and placement controls', () => {
  const G = require('../arcade/packs/inlay.js'),
    keys = {},
    surfaces = [];
  let s = M.start.inlay(),
    open = () => cabinet(A.get('inlay'), s, keys, [], surfaces);
  let click = open();
  const paths = [
    [28, 5, 0, 210, 243, 216, 222],
    [16, 226, 128, 68, 20, 29, 1],
    [101, 136, 153, 280, 33, 18, 215],
    [33, 100, 27, 16, 210, 123, 301],
    [176, 290, 19, 23, 13, 230, 2],
    [1, 20, 2, 233, 205, 107, 217],
    [11, 126, 202, 125, 118, 240, 282],
    [100, 128, 223, 212, 220, 238, 280],
  ];
  for (const [k, path] of paths.entries()) {
    for (const [i, m] of path.entries()) {
      if (i === 3) {
        s = JSON.parse(JSON.stringify(s));
        click = open();
      }
      const slot = m >= 300 ? m - 300 : Math.floor(m / 100);
      keys[slot + 1]();
      if (m < 300) {
        for (let r = 0; r < Math.floor((m % 100) / 25); r++) keys.r();
        const a = m % 25;
        surfaces.at(-1).onpointerdown([54 + (a % 5) * 68, 98 + Math.floor(a / 5) * 68]);
      }
      keys.x();
      assert.equal(s.logs[k][2 * i], m);
    }
    const l = G.fair(k),
      t = G.replay(l, s.logs[k]);
    assert.equal(t.turn, 14);
    assert.ok(G.points(l, t, 0) > G.points(l, t, 1));
    assert.equal(s.won[k], 1);
    click('Undo');
    assert.equal(s.logs[k].length, 12);
    keys.n();
  }
  assert.equal(s.page, 0);
});
test('inlay scoring, holes, rejects, market refill and mandatory scraps are enforced', () => {
  const G = require('../arcade/packs/inlay.js'),
    l = G.fair(0),
    t = G.start(l);
  assert.equal(G.place(l, t, 300), undefined);
  assert.equal(G.place(l, t, 24), undefined);
  const v = G.place(l, t, 0);
  assert.equal(v.market[0], l.bag[3]);
  assert.equal(G.points(l, v, 0), 6);
  const full = { ...v, boards: [31, 33554431] };
  assert.deepEqual(G.moves(l, full), [300, 301, 302]);
  const after = G.place(l, full, 302);
  assert.equal(G.points(l, after, 1), G.points(l, full, 1) - 2);
  assert.equal(G.points(l, full, 0), 13);
  assert.equal(G.place(l, after, 100), undefined);
  const b = G.fair(1);
  assert.equal(G.place(b, G.start(b), 12), undefined);
  for (let k = 0; k < 8; k++) {
    const f = G.fair(k);
    let q = G.start(f);
    while (q.turn < 14) {
      const m = G.think(f, q, q.turn % 2 ? 1 : 2);
      assert.ok(G.moves(f, q).includes(m));
      q = G.place(f, q, m);
      assert.ok(q.boards.every((n) => !(n & f.blocked)));
    }
  }
});
test('inlay local play undoes one move and never awards solo wins or overwrites another mode', () => {
  const s = M.start.inlay(),
    keys = {};
  const click = cabinet(A.get('inlay'), s, keys);
  keys.x();
  const prev = s.logs[0].slice();
  assert.equal(prev.length, 2);
  keys.m();
  keys.m();
  keys.m();
  for (let i = 0; i < 14; i++) {
    keys.h();
    keys.x();
  }
  assert.equal(s.logs[24].length, 14);
  assert.equal(s.won[0], 0);
  click('Undo');
  assert.equal(s.logs[24].length, 13);
  keys.m();
  assert.deepEqual(s.logs[0], prev);
  s.logs[0] = [303];
  assert.ok(!M.valid('inlay', s));
});
test('geodes sixteen gold routes can be selected, inspected and replayed through the controls', () => {
  const G = require('../arcade/packs/geodes.js'),
    keys = {},
    frames = [],
    surf = [];
  let s = M.start.geodes();
  const open = () => {
    frames.length = 0;
    return cabinet(A.get('geodes'), s, keys, frames, surf);
  };
  let click = open();
  for (const [k, b] of G.caves.entries()) {
    const p = G.solve(b);
    assert.equal(p.points, b.gold);
    const side = Math.min(122, Math.floor(437 / b.h), Math.floor(658 / b.w));
    for (const [j, i] of p.path.entries()) {
      if (j === 2) {
        s = JSON.parse(JSON.stringify(s));
        click = open();
      }
      const tap = () =>
        surf
          .at(-1)
          .onpointerdown([
            344 + ((i % b.w) + 0.5 - b.w / 2) * side,
            282 + (Math.floor(i / b.w) + 0.5 - b.h / 2) * side,
          ]);
      tap();
      click('Preview');
      assert.equal(s.steps[k].length, j);
      click('Return');
      tap();
      for (let f = 0; f < 4; f++) frames[0](0.08);
    }
    assert.equal(s.best[k], b.gold);
    assert.deepEqual(s.records[k], p.path);
    click('Undo');
    const draft = s.steps[k].slice();
    click('Replay best');
    for (const i of p.path) click('Step');
    click('Exit replay');
    assert.deepEqual(s.steps[k], draft);
    keys.h();
    keys.x();
    assert.ok(G.replay(b, s.steps[k]).won);
    keys.n();
  }
  assert.equal(s.page, 0);
});
test('geodes compaction preserves order and population for all four gravity directions', () => {
  const G = require('../arcade/packs/geodes.js'),
    b = G.caves[6];
  assert.deepEqual(b.pattern, [0, 1, 2, 3]);
  for (let d = 0; d < 4; d++)
    for (const g of G.choices(b, b.start)) {
      const { next, from, score } = G.fall(b, b.start, d, g);
      assert.equal(score, g.length ** 2);
      assert.equal(next.filter(Boolean).length, b.start.length - g.length);
      for (const lane of b.lanes[d]) {
        const order = lane.filter((i) => !g.includes(i));
        assert.deepEqual(
          lane.filter((i) => next[i]).map((i) => from[i]),
          order,
        );
        assert.deepEqual(
          lane.slice(0, order.length).map((i) => next[i]),
          order.map((i) => b.start[i]),
        );
      }
    }
});
test('geodes detects an impossible branch and keeps undo available', () => {
  const G = require('../arcade/packs/geodes.js'),
    keys = {},
    s = M.start.geodes();
  s.page = 2;
  const b = G.caves[2],
    bad = G.choices(b, b.start).find((g) => !G.solve(b, G.fall(b, b.start, 0, g).next, 1));
  s.steps[2] = [bad[0], bad[0]];
  const click = cabinet(A.get('geodes'), s, keys);
  assert.equal(s.steps[2].length, 1);
  click('Hint');
  click('Undo');
  assert.deepEqual(s.steps[2], []);
  click('Hint');
  click('Break');
  assert.deepEqual(s.steps[2], [4]);
  s.steps[2] = [12];
  assert.ok(!M.valid('geodes', s));
});
test('vowels restores all twenty-four handwritten postcards from keyboard input with mid-card reloads', () => {
  const G = require('../arcade/packs/vowels.js'),
    keys = {};
  let s = M.start.vowels();
  const open = () => cabinet(A.get('vowels'), s, keys);
  open();
  assert.equal(new Set(G.mail.map((a) => a[1])).size, 24);
  for (let k = 0; k < G.mail.length; k++) {
    const l = G.letter(k),
      layout = G.layout(l);
    assert.ok(layout.length <= 4);
    assert.equal(l.n, s.drafts[k].length);
    for (const [i, c] of l.answer.entries()) {
      if (i === 3) {
        s = JSON.parse(JSON.stringify(s));
        open();
      }
      keys[c.toLowerCase()]();
    }
    assert.equal(s.best[k], 2);
    assert.ok(G.mark(l, s.drafts[k]).won);
    assert.deepEqual(G.tray(l, s.drafts[k]), [0, 0, 0, 0, 0]);
    keys.n();
  }
  assert.equal(s.page, 0);
});
test('vowels can recover any reversed full tray without stealing confirmed letters', () => {
  const G = require('../arcade/packs/vowels.js');
  for (let i = 0; i < 24; i++) {
    const l = G.letter(i);
    let a = l.answer.slice().reverse().join('');
    for (let j = 0; j < l.n && !G.mark(l, a).won; j++) {
      const v = G.mend(l, a, j);
      assert.ok(v);
      l.answer.forEach((c, k) => {
        if (c === a[k]) assert.equal(v[k], c);
      });
      assert.ok(G.tray(l, v).every((n) => !n));
      a = v;
    }
    assert.ok(G.mark(l, a).won);
  }
});
test('vowels pointer input, swapping, assists and replay respect stock and clean scores', () => {
  const s = M.start.vowels(),
    keys = {},
    surfaces = [],
    click = cabinet(A.get('vowels'), s, keys, [], surfaces);
  const tap = (x, y) => surfaces[0].onpointerdown([x, y]);
  tap(218, 445);
  keys.a();
  keys.a();
  keys.o();
  keys.e();
  keys.a();
  assert.equal(s.drafts[0], 'EAAOEA');
  tap(60, 178);
  click('Swap');
  tap(306, 178);
  assert.equal(s.drafts[0], 'AAEOEA');
  assert.equal(s.best[0], 2);
  click('Undo');
  click('Check');
  click('Clue');
  click('Restore one');
  assert.equal(s.drafts[0], 'AAEOEA');
  assert.equal(s.help[0], 3);
  assert.equal(s.best[0], 2);
  click('Replay card');
  keys.u();
  assert.equal(s.drafts[0], '------');
  keys.a();
  keys.Backspace();
  assert.equal(s.drafts[0], '------');
  s.history[0] = ['BROKEN'];
  assert.ok(!M.valid('vowels', s));
});
test('claw shows can all be packed at full marks with frozen aiming and a reload during every drop', () => {
  const G = require('../arcade/packs/claw.js'),
    keys = {},
    surfaces = [],
    frames = [];
  let s = M.start.claw(),
    click;
  function mount() {
    frames.length = 0;
    click = cabinet(A.get('claw'), s, keys, frames, surfaces);
  }
  mount();
  for (let k = 0; k < 10; k++) {
    if (k) click('Next show');
    let tick = k ? 0 : 24;
    for (const ch of G.shows[k][6]) {
      const id = +ch,
        lane = id >> 2;
      keys.p();
      if (s.logs[k].length) tick = (tick + 24) % G.cycle;
      let i = 0;
      while (!G.shot(k, id, tick, lane).center) {
        keys.ArrowRight();
        tick = (tick + 2) % G.cycle;
        assert.ok(++i < 600);
      }
      keys[lane + 1]();
      keys[lane + 1]();
      assert.equal(s.logs[k].at(-1), tick + G.cycle * lane);
      tick = (tick + G.travel(lane) + 56) % G.cycle;
      s = JSON.parse(JSON.stringify(s));
      mount();
    }
    assert.equal(s.best[k], 160);
    keys[1]();
    assert.equal(s.logs[k].length, 4);
    click('Retry show');
    assert.equal(s.logs[k].length, 0);
    assert.equal(s.best[k], 160);
  }
});
test('claw timing offers multiple catch windows, centered hits and an accurate lead forecast for each prize', () => {
  const G = require('../arcade/packs/claw.js');
  for (const [k, show] of G.shows.entries()) {
    assert.equal(new Set(show[6]).size, 4);
    for (const ch of show[6]) {
      const id = +ch,
        lane = id >> 2;
      let run = 0,
        longest = 0,
        starts = 0,
        centers = 0;
      for (let t = 0; t < G.cycle; t++) {
        const a = G.shot(k, id, t, lane);
        assert.ok(Math.abs(a.gap - (a.end - G.prize(k, id, t + G.travel(lane)))) < 1e-6);
        assert.equal(a.hit, Math.abs(a.gap) <= show[5]);
        assert.ok(!G.shot(k, id, t, 1 - lane).hit);
        if (a.center) centers++;
        if (a.hit) {
          if (!run) starts++;
          longest = Math.max(longest, ++run);
        } else run = 0;
      }
      assert.ok(starts >= 4 && longest >= 12 && centers >= 12);
    }
  }
});
test('claw shelf taps resolve once, respect the six drop cap and keep separate show saves', () => {
  const G = require('../arcade/packs/claw.js'),
    keys = {},
    surfaces = [],
    frames = [],
    s = M.start.claw(),
    click = cabinet(A.get('claw'), s, keys, frames, surfaces),
    tap = (y) => surfaces[0].onpointerdown([347, y]);
  keys.s();
  keys.f();
  keys.p();
  assert.ok(s.spot && s.slow);
  tap(35);
  assert.equal(s.logs[0].length, 0);
  for (let i = 0; i < 6; i++) {
    tap(360);
    tap(211);
    for (let j = 0; j < 26; j++) frames[0](0.08);
    assert.equal(s.logs[0].length, i + 1);
  }
  tap(220);
  assert.equal(s.logs[0].length, 6);
  assert.equal(s.best[0], 0);
  assert.ok(G.read(0, s.logs[0]).last.wrong);
  click('Previous');
  tap(210);
  click('Next show');
  assert.equal(s.logs[9].length, 1);
  assert.equal(s.logs[0].length, 6);
  click('Retry show');
  tap(225);
  assert.ok(G.read(0, s.logs[0]).last.gap < 0);
  s.logs[0][0] = 2400;
  assert.ok(!M.valid('claw', s));
});
test('pollen gardens have one complete route each and hints recover every wrong turn', () => {
  const G = require('../arcade/packs/pollen.js');
  assert.equal(G.fields.length, 18);
  for (const f of G.fields) {
    let wins = 0,
      wrong = 0;
    const { pitch, pos } = G.layout(f);
    for (const i of f.cells) {
      const [x, y] = pos(i);
      assert.ok(
        x > pitch * 0.48 && 700 - x > pitch * 0.48 && y - 45 > pitch * 0.54 && 536 - y > pitch * 0.54,
      );
    }
    function visit(t) {
      assert.equal(t.length, new Set(t).size);
      if (t.at(-1) === f.home) {
        wins++;
        assert.deepEqual(t, f.path);
        return;
      }
      const clue = G.clue(f, t),
        moves = G.options(f, t);
      if (clue.back) {
        wrong++;
        let shorter = t;
        while (shorter.at(-1) !== clue.next) {
          assert.ok(shorter.length > 1);
          shorter = G.rewind(f, shorter);
        }
        assert.deepEqual(shorter, f.path.slice(0, shorter.length));
      } else assert.ok(moves.includes(clue.next));
      for (const n of moves) {
        const step = G.advance(f, t, n);
        assert.deepEqual(G.rewind(f, step), t);
        visit(step);
      }
    }
    visit([f.start]);
    assert.equal(wins, 1);
    assert.ok(wrong > 0);
  }
});
test('pollen gardens award gold through controls, resuming even on tunnel exits and forced turns', () => {
  const G = require('../arcade/packs/pollen.js'),
    keys = {};
  let s = M.start.pollen();
  for (const [i, f] of G.fields.entries()) {
    s.page = i;
    let t = [f.start];
    while (t.length < f.path.length) {
      s = JSON.parse(JSON.stringify(s));
      cabinet(A.get('pollen'), s, keys);
      const n = f.path[t.length],
        dir = G.around(t.at(-1)).indexOf(n);
      if (f.gusts.has(t.at(-1))) assert.deepEqual(G.options(f, t), [n]);
      keys[G.keys[dir]]();
      t = G.advance(f, t, n);
      assert.deepEqual(G.restore(f, s.logs[i]), t);
    }
    assert.equal(s.best[i], 2);
  }
  assert.equal(
    s.best.reduce((a, b) => a + b),
    36,
  );
  s.logs[0].push(s.logs[0][0]);
  assert.ok(!M.valid('pollen', s));
});
test('pollen drags reject early hive visits and out of order blooms, rewind and distinguish assisted finishes', () => {
  const G = require('../arcade/packs/pollen.js'),
    keys = {},
    surfaces = [],
    s = M.start.pollen(),
    click = cabinet(A.get('pollen'), s, keys, [], surfaces),
    c = surfaces[0],
    f = G.fields[0],
    { pos } = G.layout(f);
  c.onpointerdown(pos(f.home));
  assert.deepEqual(s.logs[0], []);
  for (const n of [24, 18, 25, 24]) c.onpointermove(pos(n));
  assert.deepEqual(s.logs[0], [24]);
  c.onpointerup();
  c.onpointermove(pos(25));
  assert.equal(s.logs[0].length, 1);
  keys.h();
  c.onpointerdown(pos(25));
  for (const n of f.path.slice(3)) c.onpointermove(pos(n));
  assert.equal(s.best[0], 1);
  click('Retry garden');
  for (const key of 'wdwaaz') keys[key]();
  assert.equal(s.best[0], 2);
  keys.ArrowLeft();
  assert.equal(s.page, 17);
  keys.ArrowRight();
  assert.equal(s.logs[0].length, 6);
});
test('pollen ends the drag at a tunnel so moving back over the entry cannot erase the jump', () => {
  const G = require('../arcade/packs/pollen.js'),
    s = M.start.pollen(),
    surfaces = [];
  s.page = 17;
  const f = G.fields[s.page],
    { pos } = G.layout(f);
  const click = cabinet(A.get('pollen'), s, {}, [], surfaces),
    c = surfaces[0];
  c.onpointerdown(pos(f.start));
  for (const n of f.path.slice(1, 9)) c.onpointermove(pos(n));
  c.onpointermove(pos(f.start));
  assert.deepEqual(G.restore(f, s.logs[17]), f.path.slice(0, 10));
  click('Undo');
  assert.deepEqual(G.restore(f, s.logs[17]), f.path.slice(0, 8));
});
test('icing all twelve orders can earn three stars with a freehand stroke, then a saved knife and best overlay', () => {
  const G = require('../arcade/packs/icing.js'),
    keys = {},
    surfaces = [];
  let s = M.start.icing();
  for (const [i, cake] of G.recipes.entries()) {
    s.page = i;
    let click = cabinet(A.get('icing'), s, keys, [], surfaces);
    click('Angle tip');
    const a = G.coach(cake, 0),
      r = (a * Math.PI) / 180;
    const b = Array.from({ length: 421 }, (_, i) => i - 210).find((b) => G.cut(cake, a, b).stars === 3);
    assert.ok(Number.isInteger(b));
    const p = (t) => [360 + b * Math.sin(r) + t * Math.cos(r), 267 - b * Math.cos(r) + t * Math.sin(r)],
      c = surfaces.at(-1);
    c.onpointerdown(p(-45));
    c.onpointermove(p(45));
    keys.s();
    assert.equal(s.tries[i], 0);
    c.onpointerup(p(45));
    assert.deepEqual(s.knives[i], [a, b]);
    s = JSON.parse(JSON.stringify(s));
    click = cabinet(A.get('icing'), s, keys);
    keys.s();
    keys.s();
    assert.equal(s.tries[i], 1);
    assert.deepEqual(s.best[i], [a, b]);
    click('Show best');
    click('Center');
    click('Hide best');
    assert.deepEqual(s.best[i], [a, b]);
  }
  assert.equal(
    s.best.reduce((sum, v, i) => sum + G.cut(G.recipes[i], ...v).stars, 0),
    36,
  );
});
test('icing flipped cuts conserve area, crossed fruit never serves and each order has multiple winning angles', () => {
  const G = require('../arcade/packs/icing.js');
  for (const cake of G.recipes) {
    const angles = new Set();
    for (let a = 0; a < 360; a += 7)
      for (const b of [-210, -91, 0, 21, 164, 210]) {
        const r = G.cut(cake, a, b),
          rev = G.cut(cake, (a + 180) % 360, -b);
        assert.ok(Math.abs(r.percent + rev.percent - 100) < 1e-8);
        assert.deepEqual(r.hits, rev.hits);
        if (r.hits.length) assert.equal(r.stars, 0);
      }
    for (let a = 0; a < 360 && angles.size < 4; a++)
      for (let b = -210; b <= 210; b++) {
        if (G.cut(cake, a, b).stars === 3) {
          angles.add(a);
          break;
        }
      }
    assert.equal(angles.size, 4, cake.name);
  }
  assert.equal(G.cut(G.recipes[1], 0, -28).legal, false);
  assert.equal(G.cut(G.recipes[1], 0, -100).stars, 0);
  assert.equal(G.stroke([0, 0], [1, 1]), undefined);
});
test('icing keyboard precision reaches an exact quarter and keeps it over inferior servings', () => {
  const s = M.start.icing(),
    keys = {},
    click = cabinet(A.get('icing'), s, keys);
  for (let i = 0; i < 7; i++) keys.ArrowDown();
  keys.x();
  for (let i = 0; i < 3; i++) click('Less');
  click('Serve');
  assert.deepEqual(s.best[0], [0, 73]);
  keys.f();
  assert.deepEqual(s.knives[0], [180, -73]);
  keys.s();
  keys.f();
  keys.ArrowUp();
  keys.s();
  assert.deepEqual(s.best[0], [0, 73]);
  assert.equal(s.tries[0], 3);
  click('Previous');
  assert.equal(s.page, 11);
  keys.n();
  assert.deepEqual(s.knives[0], [0, 72]);
  s.knives[0][1] = -211;
  assert.ok(!M.valid('icing', s));
  s.knives[0][1] = 0;
  s.best[1] = [360, 0];
  assert.ok(!M.valid('icing', s));
});
test('fox guaranteed plans cover every terrain answer and no shorter first search is safe', () => {
  const G = require('../arcade/packs/fox.js');
  for (const [k, f] of G.maps.entries()) {
    const plan = G.planner(f),
      first = G.begin(f);
    const tree = (state, budget) => {
      const { n, move } = plan(state);
      assert.ok(n <= budget);
      assert.ok(G.choices(f, state).includes(move));
      const moves = G.branches(f, state, move);
      if (!moves.length) {
        assert.equal(n, 1);
        return;
      }
      let reachable = 0;
      for (const i of f.ids) if (state.pos & ~move & (1 << i)) reachable |= f.adj[i];
      assert.equal(
        moves.reduce((a, b) => a | b.pos, 0),
        reachable,
      );
      for (const b of moves) {
        if (b.noise >= 0) assert.equal(b.pos, reachable & f.masks[b.noise]);
        tree(b, n - 1);
      }
    };
    tree(first, G.pars[k]);
    for (const move of G.choices(f, first)) {
      assert.ok(G.branches(f, first, move).some((b) => plan(b).n >= G.pars[k] - 1));
    }
  }
});
test('fox hunts finish on par through saved controls and replay a legal path with no earlier capture', () => {
  const G = require('../arcade/packs/fox.js'),
    keys = {};
  let s = M.start.fox();
  for (const [k, f] of G.maps.entries()) {
    s.page = k;
    let click;
    for (let n = 0; n < G.pars[k]; n++) {
      s = JSON.parse(JSON.stringify(s));
      click = cabinet(A.get('fox'), s, keys);
      keys.t();
      keys.s();
      assert.equal(s.logs[k].length, n + 1);
    }
    assert.equal(s.best[k], G.pars[k]);
    const log = s.logs[k],
      states = G.history(f, log, G.planner(f)),
      path = G.trail(f, states, log);
    assert.equal(path.length, log.length);
    click('Fox trail');
    path.forEach((at, i) => {
      assert.equal(!!(log[i] & (1 << at)), i === log.length - 1);
      if (i) assert.ok(f.adj[path[i - 1]] & (1 << at));
      if (states[i].noise >= 0) assert.equal(+f.ground[at], states[i].noise);
      keys.ArrowRight();
      assert.equal(s.page, k);
    });
    click('End replay');
    keys.Backspace();
    assert.equal(log.length, G.pars[k] - 1);
    assert.equal(s.best[k], G.pars[k]);
  }
});
test('fox ranger pairs require two distinct sites and cannot revisit impossible positions', () => {
  const G = require('../arcade/packs/fox.js'),
    keys = {},
    surfaces = [],
    s = M.start.fox();
  s.page = 11;
  const click = cabinet(A.get('fox'), s, keys, [], surfaces),
    tap = (i) => surfaces[0].onpointerdown(G.maps[11].points[i]);
  tap(0);
  keys.s();
  assert.equal(s.logs[11].length, 0);
  tap(0);
  tap(1);
  tap(2);
  click('Search');
  assert.deepEqual(s.logs[11], [6]);
  click('Next wood');
  keys.b();
  keys.s();
  keys.a();
  keys.s();
  assert.deepEqual(s.logs[0], [2]);
  click('Previous');
  click('Retry wood');
  assert.deepEqual(s.logs[11], []);
  s.logs[0] = [1, 0];
  assert.ok(!M.valid('fox', s));
  s.logs[0] = Array(21).fill(1);
  assert.ok(!M.valid('fox', s));
});
test('nacre fills sixteen gallery orders through the rack controls with repeated offline harvests', () => {
  const G = require('../arcade/packs/nacre.js'),
    keys = {},
    surfaces = [];
  let s = M.start.nacre(),
    click;
  function mount() {
    s = JSON.parse(JSON.stringify(s));
    click = cabinet(A.get('nacre'), s, keys, [], surfaces);
  }
  mount();
  for (let i = 0; i < 16; i++) {
    assert.equal(s.page, i);
    let tries = 0;
    while (G.bill(s, i).missing.length) {
      assert.ok(++tries < 8);
      G.bill(s, i)
        .missing.slice(0, G.slots(s))
        .forEach((id, j) => {
          keys[j + 1]();
          surfaces.at(-1).onpointerdown([30 + 60 * id, 480]);
          keys.g();
          assert.equal(s.crop[j], id);
        });
      s.last -= 300000;
      mount();
    }
    keys.s();
    assert.equal(G.ready(s), i + 1);
    let before = s.cash;
    keys.s();
    assert.equal(s.cash, before);
    if (s.cash >= G.price(s, 'pump')) click('Pump · ' + G.price(s, 'pump'));
    if (s.cash >= G.price(s, 'rack')) click('Rack · ' + G.price(s, 'rack'));
    keys.ArrowDown();
  }
  mount();
  assert.equal(s.page, 0);
  assert.equal(s.rack, 3);
  assert.equal(G.ready(s), 16);
  assert.equal(A.get('nacre').target, 16);
});
test('nacre harvests are independent of visit frequency and cap at 24 hours with no duplicate credit', () => {
  const G = require('../arcade/packs/nacre.js'),
    s = M.start.nacre();
  s.rack = 3;
  s.pump = 5;
  s.crop = [0, 0, 1, 3, 4, 11];
  const clone = structuredClone(s),
    base = s.last;
  for (let i = 1; i <= 503; i++) G.settle(s, base + i * 35941);
  G.settle(clone, s.last);
  assert.deepEqual(s, clone);
  assert.equal(G.settle(s, s.last - 9000), 0);
  const elapsed = s.last;
  G.settle(s, elapsed + 86400000);
  G.settle(clone, elapsed + 864000000);
  assert.equal(G.settle(clone, clone.last), 0);
  s.last = clone.last;
  assert.deepEqual(s, clone);
  assert.ok(M.valid('nacre', s));
  assert.equal(G.buy(s, 'rack'), false);
  assert.equal(G.buy(s, 'pump'), false);
});
test('nacre outer layers boost neighbors, changing crops cannot mint pearls, and duplicate beads consume stock once', () => {
  const G = require('../arcade/packs/nacre.js'),
    s = M.start.nacre();
  assert.equal(G.gain(s, 0), 1.5);
  G.plant(s, 1, 4);
  assert.equal(G.gain(s, 0), 1.25);
  G.plant(s, 0, 6);
  G.settle(s, s.last + 120000);
  const stock = s.box.slice();
  G.plant(s, 0, 0);
  assert.deepEqual(s.box, stock);
  assert.equal(s.growth[0], G.need(s, 0) - 1);
  G.wave(s);
  assert.equal(s.box[0], stock[0] + 1);
  assert.equal(s.tide, 1);
  s.page = 1;
  s.box[2] = 1;
  assert.equal(G.deliver(s), 0);
  s.box[2] = 2;
  assert.equal(G.deliver(s), 3);
  assert.equal(s.box[2], 0);
  assert.equal(G.sell(s), 0);
  assert.equal(G.plant(s, 4, 11), false);
  assert.equal(G.buy(s, 'pick'), false);
  s.growth[0] = G.need(s, 0);
  assert.ok(!M.valid('nacre', s));
});
test('nacre tap selection, tide cycle and selling spares fund the first pump', () => {
  const s = M.start.nacre(),
    keys = {},
    surfaces = [],
    click = cabinet(A.get('nacre'), s, keys, [], surfaces);
  for (let i = 0; i < 42; i++) keys.w();
  assert.equal(s.tide, 0);
  click('String piece');
  assert.equal(s.cash, 2);
  click('Sell 1 · +1');
  click('Sell 1 · +1');
  click('Pump · 4');
  assert.equal(s.pump, 1);
  keys.ArrowUp();
  surfaces[0].onpointerdown([360, 90]);
  assert.equal(s.pick, 8);
  surfaces[0].onpointerdown([600, 215]);
  keys.g();
  assert.equal(s.crop[2], 8);
});
test('squall completes every timed front with a mid-word reload, exact clean scores and separate drills', () => {
  const G = require('../arcade/packs/squall.js'),
    keys = {},
    frames = [];
  let s = M.start.squall(),
    click;
  const mount = () => {
    frames.length = 0;
    click = cabinet(A.get('squall'), s, keys, frames);
  };
  for (const [k, f] of G.fronts.entries()) {
    s.page = k;
    mount();
    click('Start');
    let saved = false;
    for (let i = 0; i < 250 && G.status(s.rounds[k]) === 'flying'; i++) {
      const r = s.rounds[k],
        n = G.airborne(f, r)[0];
      if (n !== undefined) keys[f.words[n][r.typed.length]]();
      if (!saved && r.typed.length === 2) {
        saved = true;
        s = JSON.parse(JSON.stringify(s));
        mount();
        assert.deepEqual(s.rounds[k], r);
        click('Resume');
      }
      for (let j = 0; j < 5; j++) frames[0](0.08);
    }
    assert.equal(G.status(s.rounds[k]), 'won');
    assert.equal(s.rounds[k].miss, 0);
    const total = f.words.reduce((sum, w, i) => sum + w.length * 10 + Math.min(i + 1, 5) * 5, 0);
    assert.equal(s.best[k], total);
    click('Practice');
    for (const word of f.words) for (const ch of word) keys[ch.toUpperCase()]();
    assert.equal(s.best[k + 10], total);
    click('Live storms');
    click('Retry');
    assert.equal(s.best[k], total);
    assert.equal(s.rounds[k].clock, 0);
  }
});
test('squall matching allows simultaneous prefixes, backtracking, chain breaks, a freeze and a repair', () => {
  const G = require('../arcade/packs/squall.js'),
    f = G.front(1, 0),
    r = G.fresh();
  const write = (word) => {
    for (const ch of word) G.type(f, r, ch);
  };
  G.tick(f, r, f.gap);
  write('win');
  assert.equal(G.type(f, r, 'z'), 'wrong');
  assert.equal(r.typed, 'win');
  G.type(f, r, 'Backspace');
  write('ng');
  assert.equal(r.mask, 2);
  assert.equal(r.chain, 1);
  write('z');
  assert.equal(r.chain, 0);
  G.tick(f, r, f.gap);
  write('wave');
  assert.equal(r.ice, 200);
  const clock = r.clock;
  G.tick(f, r, 200);
  assert.equal(r.clock, clock);
  G.tick(f, r, 3 * f.gap);
  assert.equal(r.miss, 1);
  write('sail');
  assert.equal(r.miss, 0);
  G.tick(f, r, 6000);
  assert.equal(G.status(r), 'lost');
  const copy = structuredClone(r);
  write('wind');
  G.tick(f, r, 30);
  assert.deepEqual(r, copy);
});
test('squall touch keyboard, pause, shuffles and retries maintain the right active front', () => {
  const G = require('../arcade/packs/squall.js'),
    s = M.start.squall(),
    keys = {},
    surfaces = [],
    frames = [],
    click = cabinet(A.get('squall'), s, keys, frames, surfaces);
  for (const pos of [
    [430, 600],
    [80, 535],
    [395, 470],
  ])
    surfaces[0].onpointerdown(pos);
  assert.equal(s.rounds[0].points, 35);
  keys.Escape();
  const t = s.rounds[0].clock;
  frames[0](0.08);
  assert.equal(s.rounds[0].clock, t);
  click('Shuffle');
  const seed = s.rounds[0].seed,
    f = G.front(0, seed);
  assert.ok(seed);
  assert.deepEqual(f.words.slice().sort(), G.fronts[0].words.slice().sort());
  keys[f.words[0][0]]();
  click('Retry');
  assert.equal(s.rounds[0].seed, seed);
  click('Original');
  assert.deepEqual(s.rounds[0], G.fresh());
  s.rounds[0].typed = 'ABC';
  assert.equal(M.valid('squall', s), false);
});
test('squall hidden keys expand the field without losing a prefix or blocking the next wave', () => {
  const s = M.start.squall(),
    keys = {},
    surfaces = [],
    frames = [];
  const click = cabinet(A.get('squall'), s, keys, frames, surfaces);
  keys.b();
  click('Hide keys');
  assert.equal(surfaces[0].height, 436);
  assert.equal(s.rounds[0].typed, 'b');
  keys.a();
  keys.y();
  keys.Escape();
  const time = s.rounds[0].clock;
  frames[0](0.08);
  assert.equal(s.rounds[0].clock, time);
  click('Show keys');
  assert.equal(surfaces[0].height, 636);
  click('Resume');
  for (let i = 0; i < 13; i++) frames[0](0.08);
  keys.f();
  assert.equal(s.rounds[0].typed, 'f');
});
test('orbits defeats every captain through saved moves, keeps victories on undo and replays the final turns', () => {
  const G = require('../arcade/packs/orbits.js'),
    keys = {};
  let s = M.start.orbits();
  s.level = 2;
  for (let i = 0; i < 8; i++) {
    s.page = i;
    let click;
    for (let j = 0; j < 18 && !s.wins[i]; j++) {
      s = JSON.parse(JSON.stringify(s));
      click = cabinet(A.get('orbits'), s, keys);
      keys.h();
      assert.equal(s.logs[16 + i].length, j * 2);
      click('Place');
    }
    const log = s.logs[16 + i];
    assert.equal(G.replay(G.boards[i], log).win, 1);
    assert.equal(s.wins[i], 3);
    const before = log.slice();
    click('Replay');
    for (let j = 0; j < before.length; j++) keys.ArrowRight();
    keys.Enter();
    keys.ArrowLeft();
    click('End replay');
    assert.deepEqual(log, before);
    keys.u();
    assert.deepEqual(log, before.slice(0, -1));
    assert.equal(s.wins[i], 3);
  }
});
test('orbits moving rings skip obelisks, preserve stones, and brake once per player', () => {
  const G = require('../arcade/packs/orbits.js');
  for (const b of G.boards) {
    assert.equal(new Set(b.dest).size, 36);
    const start = G.start(b);
    for (const i of b.blocks) {
      assert.equal(b.dest[i], i);
      assert.equal(G.play(b, start, i), start);
    }
    const first = b.tracks[0][0],
      a = G.play(b, start, first),
      second = G.play(b, a, first);
    assert.equal(second.cells[b.dest[first]], 2);
    assert.equal(second.cells[b.dest[b.dest[first]]], 1);
    let r = G.play(b, start, first + 36);
    assert.equal(r.cells[first], 1);
    assert.equal(r.brakes, 2);
    r = G.play(b, r, 36 + b.tracks[1][0]);
    assert.equal(r.brakes, 0);
    assert.equal(G.play(b, r, 36 + b.tracks[2][0]), r);
  }
});
test('orbits detects a gift to the other side and simultaneous lines on a single rotation', () => {
  const G = require('../arcade/packs/orbits.js'),
    b = G.boards[0];
  const gift = G.replay(
    b,
    [70, 28, 5, 30, 30, 42, 15, 29, 16, 26, 14, 16, 11, 22, 10, 18, 1, 18, 33, 22, 14, 25],
  );
  assert.equal(gift.win, 1);
  assert.equal(gift.turn, 1);
  assert.deepEqual(G.moves(gift), []);
  const tied = G.replay(
    b,
    [2, 42, 53, 13, 27, 11, 16, 6, 25, 14, 22, 7, 2, 23, 14, 33, 31, 17, 14, 14, 8, 12],
  );
  assert.equal(tied.win, 3);
  assert.ok(tied.lines.length >= 2);
});
test('orbits touch preview and brake work in local duels without disturbing any solo game', () => {
  const s = M.start.orbits(),
    keys = {},
    surfaces = [],
    click = cabinet(A.get('orbits'), s, keys, [], surfaces);
  keys.Enter();
  keys.Enter();
  assert.equal(s.logs[0].length, 2);
  click('Mode · Scout');
  click('Mode · Pilot');
  click('Mode · Captain');
  const tap = () => surfaces[0].onpointerdown([69, 94]);
  tap();
  keys.b();
  assert.equal(s.logs[24].length, 0);
  tap();
  assert.deepEqual(s.logs[24], [36]);
  keys.ArrowRight();
  keys.Enter();
  assert.deepEqual(s.logs[24], [36, 1]);
  click('Undo');
  assert.deepEqual(s.logs[24], [36]);
  click('Mode · Local duel');
  assert.equal(s.logs[0].length, 2);
  s.logs[0][0] = 72;
  assert.ok(!M.valid('orbits', s));
});
test('batlight flies every timed cave without a hit and collects every moth through lane controls', () => {
  const G = require('../arcade/packs/batlight.js'),
    keys = {},
    frames = [];
  let s = M.start.batlight(),
    click;
  const mount = () => {
    frames.length = 0;
    click = cabinet(A.get('batlight'), s, keys, frames);
  };
  for (const [k, f] of G.caverns.entries()) {
    s.page = k;
    mount();
    const best = G.route(f);
    keys.f();
    for (const [i, lane] of best.log.entries()) {
      if (i === 4) {
        s = JSON.parse(JSON.stringify(s));
        mount();
        click('Resume');
      }
      keys[lane + 1]();
      let t = 0;
      while (s.logs[k].length <= i && t++ < 27) frames[0](0.08);
      assert.equal(s.logs[k].length, i + 1);
    }
    assert.deepEqual(s.records[k], best.log);
    const end = G.replay(f, s.records[k]);
    assert.equal(end.hearts, 3);
    assert.equal(end.points, best.gain);
    assert.equal(end.moths, f.gates.filter((g) => g.includes('*')).length);
    click('Retry');
    click('Best route');
    click('Hide route');
    assert.equal(s.logs[k].length, 0);
    assert.deepEqual(s.records[k], best.log);
  }
});
test('batlight keeps a pending pulse across a reload and scout switch and spends it only once', () => {
  const G = require('../arcade/packs/batlight.js'),
    keys = {},
    frames = [],
    surfaces = [];
  let s = M.start.batlight();
  cabinet(A.get('batlight'), s, keys, frames, surfaces);
  keys.p();
  keys.p();
  assert.equal(s.pending[0], 1);
  s = JSON.parse(JSON.stringify(s));
  frames.length = 0;
  const click = cabinet(A.get('batlight'), s, keys, frames, surfaces);
  click('Scout');
  click('Flight tip');
  click('Advance');
  assert.deepEqual(s.logs[10], [1]);
  click('Undo');
  click('Live flight');
  keys.p();
  surfaces.at(-1).onpointerdown([90, 490]);
  for (let i = 0; i < 25; i++) frames[0](0.08);
  keys.f();
  frames[0](0.08);
  assert.deepEqual(s.logs[0], [5]);
  assert.equal(s.pending[0], 0);
  const r = G.replay(G.caverns[0], s.logs[0]);
  assert.equal(r.echoes, 2);
  assert.equal(r.lit, 3);
  keys.p();
  click('Retry');
  assert.equal(s.pending[0], 0);
  s.logs[0] = [8];
  assert.ok(!M.valid('batlight', s));
});
test('batlight scouting hints navigate all ten caves on a separate save with a turn per gate', () => {
  const G = require('../arcade/packs/batlight.js'),
    s = M.start.batlight(),
    keys = {},
    surfaces = [],
    click = cabinet(A.get('batlight'), s, keys, [], surfaces);
  click('Scout');
  for (const [k, f] of G.caverns.entries()) {
    for (const col of f.gates) {
      assert.equal(col.length, 4);
      click('Flight tip');
      keys.f();
    }
    assert.deepEqual(s.records[10 + k], G.route(f).log);
    assert.equal(s.records[k].length, 0);
    click('Next cave');
  }
  click('Retry');
  surfaces[0].onpointerdown([200, 405]);
  keys.f();
  assert.deepEqual(s.logs[10], [2]);
});
test('batlight legal shifts, spider hits, lost hearts and energy caps are deterministic', () => {
  const G = require('../arcade/packs/batlight.js'),
    c = { gates: ['#*..', '!.**', '.++.', '##..', '##..', '##..', '##..'] },
    r = G.fresh();
  assert.equal(G.cross(c, r, 3), r);
  assert.equal(G.gate(c, 1)[1], '!');
  const hit = G.replay(c, [5, 5]);
  assert.equal(hit.hearts, 2);
  assert.equal(hit.chain, 0);
  assert.equal(hit.echoes, 1);
  const boosted = G.cross(c, hit, 5);
  assert.equal(boosted.echoes, 1);
  const lost = G.replay(c, [5, 5, 5, 1, 1, 1]);
  assert.equal(lost.step, 5);
  assert.equal(lost.hearts, 0);
  assert.equal(G.cross(c, lost, 2), lost);
  const empty = G.replay(c, [5, 6, 7]);
  assert.equal(empty.echoes, 0);
  assert.equal(G.cross(c, empty, 6), empty);
});
test('sluice dispatches every contract at minimum cost through controls, replay and a mid-run save', () => {
  const G = require('../arcade/packs/sluice.js'),
    keys = {},
    letters = 'qawsedzxlr123b';
  let s = M.start.sluice(),
    click;
  for (const [i, f] of G.contracts.entries()) {
    s.page = i;
    const plan = G.solve(f, G.fresh(f));
    assert.equal(plan.cost, G.targets[i]);
    assert.deepEqual(s.logs[i], []);
    for (const [j, m] of plan.log.entries()) {
      if (j === 0 || j === Math.floor(plan.log.length / 2)) {
        s = JSON.parse(JSON.stringify(s));
        click = cabinet(A.get('sluice'), s, keys);
        keys.h();
      }
      keys[letters[m]]();
      assert.equal(s.logs[i].length, j + 1);
    }
    assert.deepEqual(s.records[i], plan.log);
    const end = G.replay(f, s.records[i]);
    assert.ok(G.won(f, end.r));
    assert.equal(end.cost, G.targets[i]);
    click('Retry canal');
    click('Best route');
    for (const m of plan.log) keys.ArrowRight();
    keys.ArrowLeft();
    click('End replay');
    assert.deepEqual(s.logs[i], []);
    assert.deepEqual(s.records[i], plan.log);
  }
});
test('sluice balance conserves levels and a side dock holds a pair of boats without splitting the convoy', () => {
  const G = require('../arcade/packs/sluice.js'),
    f = G.contracts[6];
  const r = G.replay(f, [8, 8, 1, 10, 13]).r;
  assert.equal(r.berth, 3);
  assert.equal(r.boats[1], 0);
  assert.equal(r.queue[0], 2);
  const resume = G.move(f, r, 13);
  assert.equal(resume.r.boats[1], 3);
  assert.equal(resume.r.berth, 0);
  const end = G.replay(f, [8, 8, 1, 10, 13, 13, 11, 5, 12]);
  assert.equal(end.r.delivered, 2);
  const b = G.contracts[8],
    n = G.fresh(b);
  assert.equal(G.move(b, n, 1), undefined);
  const z = G.move(b, n, 6);
  assert.equal(z.cost, 1);
  assert.deepEqual(z.r.level, [1, 1, 0]);
  assert.deepEqual(n.level, [0, 2, 0]);
  assert.equal(G.move(b, z.r, 7), undefined);
});
test('sluice detects a blocked canal, rejects a second large launch and undoes touch commands', () => {
  const G = require('../arcade/packs/sluice.js'),
    s = M.start.sluice(),
    keys = {},
    surfaces = [];
  s.page = 3;
  const click = cabinet(A.get('sluice'), s, keys, [], surfaces),
    tap = (x, y) => surfaces[0].onpointerdown([x, y]);
  tap(63, 482);
  tap(63, 482);
  assert.deepEqual(s.logs[3], [8]);
  tap(216, 482);
  assert.deepEqual(s.logs[3], [8]);
  keys.w();
  tap(216, 482);
  assert.deepEqual(s.logs[3], [8, 2, 10]);
  click('Undo');
  assert.deepEqual(s.logs[3], [8, 2]);
  const f = G.contracts[11];
  const jam = G.replay(f, [0, 8, 10, 13, 8, 9, 9, 10, 8]);
  assert.equal(jam.used, 9);
  assert.equal(G.solve(f, jam.r), null);
  s.logs[3].push(14);
  assert.equal(M.valid('sluice', s), false);
});
test('nightfair explores all exchanges and hints give shortest legal routes', () => {
  const G = require('../arcade/packs/nightfair.js');
  const lengths = Array(9).fill(Infinity),
    used = new Set();
  function visit(r) {
    for (const i of G.doors(r, 255)) lengths[i] = Math.min(lengths[i], r.turn);
    for (const [id, o] of G.offers.entries()) {
      const next = G.trade(r, id);
      if (next === r) continue;
      assert.equal(G.trade(next, id), next);
      assert.equal(next.bag.length, 3);
      assert.ok(next.bag.includes(o.get));
      used.add(id);
      visit(next);
    }
  }
  visit(G.fresh());
  assert.equal(used.size, 18);
  assert.deepEqual(lengths, [0, 3, 2, 2, 2, 4, 5, 5, 6]);
  const paths = G.paths(G.fresh(), 15);
  assert.deepEqual(
    paths.map((p) => p.length),
    lengths,
  );
  assert.equal(G.paths(G.fresh(), 7)[8], undefined);
  for (const [i, route] of paths.entries()) {
    for (let n = 0; n <= route.length; n++) {
      const state = G.walk(route.slice(0, n), 15);
      const hint = G.paths(state, 15)[i];
      assert.equal(hint.length, route.length - n);
      assert.equal(G.walk([...route.slice(0, n), ...hint, 18 + i], 15).end, i);
    }
  }
});
test('nightfair all nine endings survive reload, the album and undo', () => {
  const G = require('../arcade/packs/nightfair.js'),
    keys = {};
  let s = M.start.nightfair();
  function restore() {
    s = JSON.parse(JSON.stringify(s));
    return cabinet(A.get('nightfair'), s, keys);
  }
  let click = restore();
  for (const [i, path] of G.paths(G.fresh(), 255).entries()) {
    for (const id of path) {
      const r = G.walk(s.log, s.seen),
        base = id - (id % 3);
      keys[1 + base / 3]();
      const selected = [0, 1, 2].find((j) => G.trade(r, base + j) !== r);
      for (let j = 0; j < (id - base - selected + 3) % 3; j++) keys.ArrowRight();
      keys.t();
      assert.equal(s.log.at(-1), id);
      click = restore();
    }
    if (path.length < 6) keys.g();
    click(i ? G.endings[i].title : 'Side gate');
    assert.deepEqual(s.paths[i], [...path, 18 + i]);
    click = restore();
    click('Read album');
    click('Trade list');
    keys.u();
    assert.deepEqual(s.log, path);
    assert.equal(s.seen, (2 << i) - 1);
    if (path.length < 6) keys.g();
    click('Side gate');
    click('Another night');
  }
  assert.deepEqual(s.paths[0], [18]);
  assert.equal(s.seen, 511);
});
test('nightfair browsing costs nothing, invalid exchanges and damaged histories cannot block new trades', () => {
  const keys = {},
    surfaces = [],
    s = M.start.nightfair();
  const click = cabinet(A.get('nightfair'), s, keys, [], surfaces);
  surfaces[0].onpointerdown([60, 120]);
  keys.ArrowLeft();
  keys.t();
  assert.deepEqual(s.log, []);
  keys.ArrowRight();
  keys.t();
  keys[1]();
  keys.t();
  assert.deepEqual(s.log, [0]);
  click('Album');
  click('Next page ›');
  click('Route hint');
  keys.u();
  keys.g();
  click('Side gate');
  assert.deepEqual(s.paths[0], [18]);
  assert.ok(!M.valid('nightfair', { ...s, seen: 0 }));
  assert.ok(!M.valid('nightfair', { ...s, log: [27] }));
  s.log = [0, 1, 19];
  s.paths[0] = [18, 18];
  cabinet(A.get('nightfair'), s, keys);
  assert.deepEqual(s, M.start.nightfair());
  keys[2]();
  keys.t();
  assert.deepEqual(s.log, [3]);
});
test('wick validates twelve unique shows against independent beat-by-beat propagation', () => {
  const G = require('../arcade/packs/wick.js');
  for (const f of G.shows) {
    const winners = [];
    for (const pins of G.plans(f)) {
      const pulses = f.times.map((beat, i) => [pins[i], beat]),
        actual = new Map();
      for (let t = 0; t < 60; t++) {
        for (const [q, when] of pulses) {
          if (when !== t || actual.has(q)) continue;
          actual.set(q, t);
          for (const [a, b, w] of f.edges) if (a === q || b === q) pulses.push([q === a ? b : a, t + w]);
        }
      }
      assert.equal(actual.size, f.nodes.length);
      const hits = f.targets.map((q) => actual.get(q));
      assert.deepEqual(G.results(f, pins), hits);
      if (hits.join() === f.goal.join()) winners.push(pins);
    }
    assert.equal(winners.length, 1, f.name);
    assert.deepEqual(
      G.solve(
        f,
        f.times.map(() => 0),
      ),
      winners[0],
    );
    for (const p of G.plans(f)) assert.ok(G.help(f, p).length > 8);
  }
});
test('wick place, reload, pause and play every perfect show with the actual controls', () => {
  const G = require('../arcade/packs/wick.js'),
    keys = {},
    frames = [];
  let s = M.start.wick();
  function restore() {
    s = JSON.parse(JSON.stringify(s));
    frames.length = 0;
    return cabinet(A.get('wick'), s, keys, frames);
  }
  let click = restore();
  for (const [i, f] of G.shows.entries()) {
    const path = G.solve(f, s.pins[i]);
    click('Hint');
    click('Forecast');
    for (const q of path) {
      keys[q]();
      click = restore();
    }
    assert.deepEqual(s.pins[i], path);
    keys.f();
    frames[0](0.08);
    keys.f();
    for (let k = 0; k < 100; k++) frames[0](0.08);
    assert.equal(s.cleared, (1 << i) - 1);
    keys.ArrowRight();
    keys.f();
    for (let k = 0; k < 100; k++) frames[0](0.08);
    assert.equal(s.cleared, (2 << i) - 1);
    click('Replay');
    click('Finish');
    click('Clear rig');
    assert.ok(s.pins[i].every((x) => !x));
    keys.u();
    assert.deepEqual(s.pins[i], path);
    click('Next show');
  }
  assert.equal(s.page, 0);
  assert.equal(s.cleared, 4095);
});
test('wick wrong beats, duplicate matches, touch selection and reversible swaps', () => {
  const keys = {},
    surfaces = [],
    s = M.start.wick();
  const click = cabinet(A.get('wick'), s, keys, [], surfaces),
    tap = (x, y) => surfaces[0].onpointerdown([x, y]);
  tap(330, 92);
  click('Finish');
  assert.equal(s.cleared, 0);
  click('Hint');
  keys.u();
  assert.deepEqual(s.pins[0], [0]);
  click('Next show');
  click('Next show');
  tap(330, 440);
  tap(545, 266);
  assert.deepEqual(s.pins[2], [8, 6]);
  tap(250, 547);
  tap(545, 266);
  assert.deepEqual(s.pins[2], [6, 8]);
  keys.u();
  click('Finish');
  assert.equal(s.cleared, 4);
  s.pins[2] = [1, 1];
  assert.equal(M.valid('wick', s), false);
  s.pins[2] = [2, 5];
  cabinet(A.get('wick'), s);
  assert.deepEqual(s.pins[2], [0, 0]);
  assert.equal(s.cleared, 4);
});
test('dew drives all ten panes to gold through touch, splitting, pause and restored runs', () => {
  const G = require('../arcade/packs/dew.js'),
    keys = {},
    frames = [],
    surfaces = [];
  let s = M.start.dew();
  function restore() {
    frames.length = 0;
    s = JSON.parse(JSON.stringify(s));
    return cabinet(A.get('dew'), s, keys, frames, surfaces);
  }
  let click = restore();
  for (const [i, f] of G.gardens.entries()) {
    keys.p();
    for (const [j, row] of f.rows.entries()) {
      const tap = (x) => surfaces.at(-1).onpointerdown([x, 400]);
      tap(row.x);
      let r = G.replay(f, s.logs[i]);
      while (row.space && G.radius(r.mass) > row.space - 2 && r.mass > 1) {
        keys.s();
        r = G.replay(f, s.logs[i]);
      }
      for (let n = r.tick; n < (j + 1) * f.ticks; n++) frames[0](0.05);
      if (j === 2) {
        keys.p();
        frames[0](0.05);
        assert.equal(s.logs[i].length, 3 * f.ticks);
        click = restore();
        keys.p();
      }
    }
    const r = G.replay(f, s.best[i]);
    assert.equal(r.status, 'Home', f.name);
    assert.equal(r.picked, f.rows.length);
    assert.equal(G.grade(G.scoreRun(r), i), 3);
    click('Best ghost');
    assert.deepEqual(s.logs[i], []);
    click('Hide ghost');
    click('Next pane');
  }
  assert.equal(s.page, 0);
});
test('dew practice rewind, thorn loss and mode switches protect the scored run', () => {
  const s = M.start.dew(),
    keys = {},
    frames = [],
    click = cabinet(A.get('dew'), s, keys, frames);
  keys.p();
  frames[0](0.05);
  keys.u();
  assert.deepEqual(s.logs[0], [30]);
  click('Practice');
  keys.p();
  for (let j = 0; j < 216; j++) frames[0](0.05);
  const G = require('../arcade/packs/dew.js');
  assert.equal(G.replay(G.gardens[0], s.logs[10]).status, 'Burst');
  assert.equal(s.logs[10].length, 108);
  keys.u();
  assert.equal(s.logs[10].length, 72);
  click('Normal speed');
  assert.deepEqual(s.logs[0], [30]);
  assert.deepEqual(s.best[0], []);
  s.logs[0] = [122];
  assert.ok(!M.valid('dew', s));
});
test('dew wind, mass, edge bonuses, loss of water and bypass geometry', () => {
  const G = require('../arcade/packs/dew.js'),
    f = G.gardens[2],
    row = f.rows[2];
  assert.equal(G.snap(f, { tick: 64 }, 46), 47);
  assert.ok(!G.pass(row, row.x, 10));
  assert.ok(G.pass(row, row.side, 10));
  assert.ok(G.pass(row, row.x, 9));
  const edge = G.move(f, { ...G.start(), x: 470, mass: 9, tick: 95 }, 47);
  assert.equal(edge.grazes, 1);
  assert.equal(edge.mass, 10);
  const burst = G.move(f, { ...G.start(), x: 470, mass: 10, tick: 95 }, 47);
  assert.equal(burst.status, 'Burst');
  assert.equal(G.move(f, burst, 108), burst);
  const x = G.move(f, { ...G.start(), x: 470, mass: 10, tick: 95 }, 108);
  assert.equal(x.mass, 9);
  assert.equal(x.shed, 2);
  assert.equal(x.grazes, 1);
  assert.ok(G.move(G.gardens[3], G.start(), 30).v > 0);
  assert.ok(G.move(f, G.start(), 60).v > G.move(f, { ...G.start(), mass: 10 }, 60).v);
});
test('parcel every deal is winnable and losable, with optimal advice checked against every complete line', () => {
  const G = require('../arcade/packs/parcel.js');
  for (const f of G.routes)
    for (let e = 0; e < 3; e++) {
      const deck = G.manifest(f, e),
        brain = G.planner(f, deck);
      let min = Infinity,
        max = -Infinity,
        count = 0;
      function check(r, bags) {
        if (r === 6) {
          count++;
          const lead = G.gap(f, bags);
          min = Math.min(min, lead);
          max = Math.max(max, lead);
          return;
        }
        const options = G.choices(r, bags, brain);
        assert.equal(options.length, r % 2 ? 2 : 7);
        for (const m of options) check(r + 1, G.deal(deck, r, bags, m));
      }
      check(0, G.empty());
      assert.equal(count, 2744);
      assert.ok(max > 0 && min < 0, f.name);
      assert.equal(G.advice(0, G.empty(), brain, f).value, max);
    }
});
test('parcel all twenty-four solo victories survive undo, manifest view, device switches and reloads', () => {
  const G = require('../arcade/packs/parcel.js'),
    keys = {};
  let s = M.start.parcel();
  function restore() {
    s = JSON.parse(JSON.stringify(s));
    return cabinet(A.get('parcel'), s, keys);
  }
  let click = restore();
  for (const [i, f] of G.routes.entries()) {
    for (let e = 0; e < 3; e++) {
      const deck = G.manifest(f, e),
        b = G.planner(f, deck),
        k = i * 3 + e;
      let row = G.empty();
      for (let r = 0; r < 6; r++) {
        const { mask } = G.advice(r, row, b, f);
        keys.m();
        keys.o();
        keys.a();
        assert.equal(s.logs[k].length, r);
        keys.m();
        if (r % 2) keys[b.divide(row, r) === mask ? 'a' : 'b']();
        else {
          const required = mask & 1 ? mask : 15 - mask;
          for (let j = 0; j < 4; j++) if (((3 ^ required) >> j) & 1) keys[j + 1]();
          keys.o();
        }
        row = G.deal(deck, r, row, mask);
        assert.deepEqual(G.replay(deck, s.logs[k]), row);
        click = restore();
      }
      assert.ok(G.gap(f, row) > 0);
      assert.ok(s.wins & (1 << k));
      keys.u();
      assert.equal(s.logs[k].length, 5);
      click('Advice');
      assert.ok(s.wins & (1 << k));
      click('Deal ' + 'ABC'[e] + ' ↻ ✓');
    }
    click('Next port');
  }
  assert.equal(s.wins, 16777215);
  assert.equal(s.page, 0);
});
test('parcel local draft alternates roles, an empty bundle cannot be offered and records are isolated', () => {
  const G = require('../arcade/packs/parcel.js'),
    keys = {},
    surfaces = [],
    s = M.start.parcel(),
    click = cabinet(A.get('parcel'), s, keys, [], surfaces);
  click('Two players');
  keys[1]();
  keys[2]();
  keys.o();
  keys.b();
  assert.equal(s.logs[24].length, 0);
  surfaces[0].onpointerdown([111, 371]);
  keys.o();
  keys.u();
  keys.o();
  keys.b();
  assert.deepEqual(s.logs[24], [1]);
  keys.o();
  keys.b();
  assert.deepEqual(s.logs[24], [1, 12]);
  for (let j = 0; j < 4; j++) {
    keys.o();
    keys.a();
  }
  assert.equal(s.wins, 0);
  assert.equal(s.logs[24].length, 6);
  click('Solo');
  assert.equal(s.logs[0].length, 0);
  assert.equal(G.tally(G.routes[0], 0, [2, 2, 2, 2]).total, 26);
  assert.equal(G.tally(G.routes[1], 0, [4, 3, 2, 1]).extra, 10);
  assert.equal(G.tally(G.routes[2], 0, [4, 3, 2, 1]).extra, 8);
  s.logs[0] = [15];
  assert.ok(!M.valid('parcel', s));
});
test('parcel restores an offered local split and unfinished solo draft separately', () => {
  const s = M.start.parcel(),
    keys = {};
  let click = cabinet(A.get('parcel'), s, keys);
  keys[4]();
  click('Two players');
  keys[1]();
  keys.o();
  click = cabinet(A.get('parcel'), s, keys);
  click('Take A');
  assert.deepEqual(s.logs[24], [13]);
  click('Solo');
  assert.equal(s.drafts[0], 11);
  keys.o();
  assert.ok([4, 11].includes(s.logs[0][0]));
  click('Rematch');
  assert.equal(s.drafts[0], 3);
});
test('twins every changed detail draws differently and every street has three distinct comparisons', () => {
  const G = require('../arcade/packs/twins.js');
  function render(id, alt) {
    const ops = [],
      draw = (...args) => ops.push(args),
      g = {
        rect: draw,
        line: draw,
        dot: draw,
        ctx: {
          beginPath: noop,
          moveTo: draw,
          lineTo: draw,
          fill: noop,
          save: noop,
          restore: noop,
          translate: draw,
        },
      };
    G.paint(g, id, 0, 0, alt, '#ef9', '#567');
    return ops;
  }
  const seen = new Set();
  for (const [i, f] of G.scenes.entries()) {
    const masks = new Set();
    for (let e = 0; e < 3; e++) {
      const bits = G.differences(i, e);
      assert.equal(G.count(bits), f.need);
      masks.add(bits);
      for (let j = 0; j < 3; j++) assert.ok(bits & (63 << (6 * j)));
      f.tiles.forEach((id, n) => {
        if (bits & (1 << n)) seen.add(id);
      });
    }
    assert.equal(masks.size, 3);
  }
  assert.equal(seen.size, 24);
  for (const id of seen) assert.notDeepEqual(render(id, true), render(id, false));
});
test('twins clean clears of all thirty pictures with alternating touch views and mid-scene restores', () => {
  const G = require('../arcade/packs/twins.js'),
    keys = {},
    surfaces = [];
  let s = M.start.twins();
  function restore() {
    s = JSON.parse(JSON.stringify(s));
    return cabinet(A.get('twins'), s, keys, [], surfaces);
  }
  let click = restore();
  for (let i = 0; i < 10; i++) {
    for (let e = 0; e < 3; e++) {
      const bits = G.differences(i, e),
        k = 3 * i + e;
      for (let n = 0; n < 18; n++) {
        if (!(bits & (1 << n))) continue;
        const x = 45 + (n % 6) * 90,
          y = 45 + Math.floor(n / 6) * 90;
        if (e === 2) {
          keys.z();
          if (x >= 270) keys.z();
          if (n % 2) keys.v();
          surfaces.at(-1).onpointerdown([(x % 270) * 2, (y * 560) / 270]);
        } else {
          if (n % 2) keys.v();
          surfaces.at(-1).onpointerdown([x, n % 2 ? (y * 560) / 270 : y + 290]);
        }
        assert.ok(s.rounds[k].found & (1 << n));
        click = restore();
      }
      assert.equal(s.best[k], 3);
      click('Replay');
      assert.equal(s.best[k], 3);
      click('Set ' + 'ABC'[e] + ' ↻');
    }
    click('Next street');
  }
  assert.equal(
    s.best.reduce((a, b) => a + b),
    90,
  );
});
test('twins keyboard, misses, hints and switching views do not duplicate penalties', () => {
  const G = require('../arcade/packs/twins.js'),
    s = M.start.twins(),
    keys = {};
  let click = cabinet(A.get('twins'), s, keys);
  keys.f();
  keys.f();
  keys.f();
  assert.equal(s.rounds[0].errors, 1);
  keys.h();
  keys.h();
  keys.v();
  keys.v();
  keys.b();
  click = cabinet(A.get('twins'), s, keys);
  keys.h();
  assert.equal(s.rounds[0].hints, 1);
  keys.ArrowRight();
  keys.f();
  assert.equal(s.rounds[0].found, 2);
  let r = s.rounds[0];
  while (!G.grade(G.scenes[0], r)) r = G.mark(0, 0, r, G.clue(0, 0, r));
  assert.equal(G.grade(G.scenes[0], r), 2);
  assert.equal(G.grade(G.scenes[0], { ...r, hints: 2 }), 1);
  assert.equal(G.mark(0, 0, r, 2), r);
  s.rounds[0].missed = 2;
  assert.ok(!M.valid('twins', s));
});
test('shuttle beats every rival from both service orders through the controls and reloads at each point', () => {
  const G = require('../arcade/packs/shuttle.js'),
    keys = {},
    frames = [];
  let s = M.start.shuttle();
  function restore() {
    frames.length = 0;
    s = JSON.parse(JSON.stringify(s));
    return cabinet(A.get('shuttle'), s, keys, frames);
  }
  let click = restore();
  for (let i = 0; i < 8; i++) {
    let r = G.serve();
    for (let j = 0; j < 5; j++) {
      const path = G.coach(r, i);
      assert.ok(path);
      for (const m of path) {
        if (!r.turn) {
          keys[1 + Math.floor(m / 9)]();
          if (m >= 30) keys.d();
          if (m % 3 !== 1) keys[m % 3 ? 'ArrowRight' : 'ArrowLeft']();
          keys.f();
          for (let k = 0; k < 11; k++) frames[0](0.075);
        } else assert.equal(G.reply(r, i), m);
        r = G.flight(r, m);
      }
      assert.equal(r.points[0], j + 1);
      // A rival on serve immediately starts the next point.
      if (r.turn && j < 4) r = G.flight(r, G.reply(r, i));
      assert.deepEqual(G.replay(s.logs[i]).r, r);
      click = restore();
    }
    assert.equal(s.wins, (2 << i) - 1);
    click('Replay');
    click('Step');
    click('Back');
    click('Return');
    click('Undo');
    assert.equal(s.wins, (2 << i) - 1);
    click('Next club');
  }
  assert.equal(s.wins, 255);
});
test('shuttle serve, reach, recovery and exhaustion change the available strokes', () => {
  const G = require('../arcade/packs/shuttle.js'),
    r = G.serve();
  assert.equal(G.flight(r, 21), r);
  assert.equal(G.flight(r, 27), r);
  const a = G.flight(r, 6);
  assert.deepEqual(a.energy, [4, 3]);
  assert.ok(!G.options(a).includes(27));
  const b = G.flight(a, 8);
  assert.deepEqual(b.pos, [8, 3]);
  assert.ok(G.options(b).includes(27));
  const c = G.flight(b, 27);
  assert.deepEqual(c.energy, [1, 2]);
  assert.ok(c.stretched);
  assert.equal(c.high, false);
  const loss = G.flight({ ...b, energy: [4, 0] }, 27);
  assert.equal(loss.winner, 0);
  const tie = G.flight({ ...b, beat: 13, energy: [4, 4] }, 6);
  assert.equal(tie.reason, 'Endurance');
  assert.equal(tie.winner, 0);
  assert.equal(G.replay([6, 0, 4]).used, 1);
});
test('shuttle local and solo games have independent undo, coaching and touch targets', () => {
  const s = M.start.shuttle(),
    keys = {},
    surfaces = [],
    click = cabinet(A.get('shuttle'), s, keys, [], surfaces);
  keys.h();
  keys.f();
  assert.deepEqual(s.logs[0], [6, 8]);
  click('Local duel');
  const tap = (x, y) => surfaces[0].onpointerdown([x, y]);
  tap(210, 86);
  tap(210, 86);
  assert.deepEqual(s.logs[8], [6]);
  tap(470, 458);
  keys.f();
  assert.deepEqual(s.logs[8], [6, 8]);
  keys.u();
  assert.deepEqual(s.logs[8], [6]);
  click('Club games');
  keys.u();
  assert.deepEqual(s.logs[0], []);
  assert.deepEqual(s.logs[8], [6]);
  s.logs[8].push(100);
  assert.ok(!M.valid('shuttle', s));
});
test('puppet completes each shortest play, restores every cue and runs the saved performance', () => {
  const G = require('../arcade/packs/puppet.js'),
    keys = {},
    frames = [],
    surfaces = [];
  let s = M.start.puppet();
  function restore() {
    s = JSON.parse(JSON.stringify(s));
    frames.length = 0;
    return cabinet(A.get('puppet'), s, keys, frames, surfaces);
  }
  let click = restore();
  for (const [i, f] of G.acts.entries()) {
    const path = G.route(f, G.fresh(f));
    assert.equal(path.length, f.par);
    let cues = 0,
      flips = 0;
    for (const [j, m] of path.entries()) {
      const before = G.replay(f, s.logs[i]);
      assert.equal(G.route(f, before).length, path.length - j);
      keys.h();
      keys['abcde'[m]]();
      assert.equal(s.logs[i].length, j + 1);
      const after = G.replay(f, s.logs[i]);
      assert.equal(after.used, j + 1);
      flips += Number(after.flipped !== before.flipped);
      if (after.cue !== before.cue) {
        cues++;
        assert.ok(G.matches(after.pos, f.cues[cues - 1]));
        click = restore();
      }
    }
    assert.equal(cues, f.cues.length);
    assert.equal(flips > 0, i >= 6);
    assert.equal(G.stars(f, s.records[i]), 3);
    click('Best play');
    click('Step');
    click('Back');
    click('Watch');
    for (let j = 0; j < 350; j++) frames[0](0.06);
    click('Back');
    click('Return');
    keys.u();
    assert.equal(s.logs[i].length, path.length - 1);
    assert.deepEqual(s.records[i], path);
    click('Next play');
  }
  assert.equal(s.page, 0);
  assert.equal(
    s.records.reduce((a, p, i) => a + G.stars(G.acts[i], p), 0),
    36,
  );
});
test('puppet blocks collisions and edge crossings, flips on entry and never lets a missed cue advance', () => {
  const G = require('../arcade/packs/puppet.js'),
    f = G.acts[0],
    begin = G.fresh(f);
  const a = G.pull(f, begin, 0);
  assert.equal(G.pull(f, a, 0), a);
  assert.equal(G.pull(f, begin, 1).cue, 0);
  const b = G.pull(f, G.pull(f, begin, 2), 2);
  assert.equal(G.pull(f, b, 2), b);
  const mirror = G.acts[6],
    enter = G.pull(mirror, G.fresh(mirror), 4);
  assert.ok(enter.flipped);
  const exit = G.pull(mirror, enter, 4);
  assert.ok(exit.flipped);
  assert.deepEqual(exit.pos, mirror.start);
  assert.equal(G.route(f, { pos: [3, 4, 6], cue: 0, flipped: false }), null);
});
test('puppet touch pulls, damaged logs, invalid records and undo', () => {
  const keys = {},
    surfaces = [],
    s = M.start.puppet();
  s.logs[0] = [0, 0, 1];
  s.records[0] = [1, 1, 0, 2];
  const click = cabinet(A.get('puppet'), s, keys, [], surfaces);
  assert.deepEqual(s.logs[0], [0]);
  assert.deepEqual(s.records[0], []);
  surfaces[0].onpointerdown([365, 450]);
  keys.c();
  assert.deepEqual(s.records[0], [0, 1, 2]);
  click('Reset play');
  assert.deepEqual(s.logs[0], []);
  s.logs[0] = [7];
  assert.equal(M.valid('puppet', s), false);
});
test('cloudbank all sixteen projects complete through the station controls with reloads and upgrades', () => {
  const G = require('../arcade/packs/cloudbank.js'),
    keys = {};
  let s = M.start.cloudbank();
  const restore = () => {
    s = JSON.parse(JSON.stringify(s));
    return cabinet(A.get('cloudbank'), s, keys);
  };
  let click = restore(),
    cycles = 0;
  for (let i = 0; i < 16; i++) {
    assert.equal(s.page, i);
    keys.p();
    let n = 0;
    while (!G.can(s) && n < 500) {
      const stock = s.stock.slice(),
        forecast = G.forecast(s);
      assert.deepEqual(s.stock, stock);
      G.settle(s, s.last + 5000);
      assert.deepEqual(
        s.stock,
        stock.map((v, j) => v + forecast[j]),
      );
      n++;
    }
    cycles += n;
    click = restore();
    assert.ok(G.can(s), G.jobs[i].name);
    keys.g();
    assert.equal(s.done[i], 1);
    const wallet = s.coins;
    keys.g();
    assert.equal(s.coins, wallet);
    for (const j of [i % 2, 1 - (i % 2)]) {
      const cost = G.cost(s, j);
      if (cost && cost <= s.coins) {
        click((j ? 'Motor' : 'Tanks') + ' · ' + cost);
        break;
      }
    }
    click('Next project');
  }
  assert.equal(G.count(s), 16);
  assert.equal(s.tank, 4);
  assert.equal(s.motor, 4);
  assert.equal(s.coins, 515);
  assert.equal(cycles, 593);
});
test('cloudbank offline production is chunk invariant, ignores backwards clocks and awards the project once', () => {
  const G = require('../arcade/packs/cloudbank.js'),
    s = M.start.cloudbank();
  s.auto = true;
  s.page = 4;
  G.plan(s);
  const b = structuredClone(s);
  const start = s.last;
  G.settle(s, start + 1200567);
  for (let t = 0; t < 1200567; t += 7123) G.settle(b, start + t);
  G.settle(b, start + 1200567);
  assert.deepEqual(s, b);
  assert.ok(s.done[4]);
  assert.equal(s.coins, 18);
  assert.equal(G.settle(b, start), 0);
  assert.equal(G.settle(b, start + 1200567), 0);
  assert.deepEqual(s, b);
  assert.equal(G.settle(b, start + 96005678), 8640);
  assert.equal(G.settle(b, start + 96005678), 0);
  assert.equal(b.coins, 18);
  assert.equal(b.last, start + 96005000);
  assert.ok(M.valid('cloudbank', b));
});
test('cloudbank reserve protection, touch valves, boosts and the illustrated journal', () => {
  const G = require('../arcade/packs/cloudbank.js'),
    s = M.start.cloudbank(),
    keys = {},
    surfaces = [],
    click = cabinet(A.get('cloudbank'), s, keys, [], surfaces);
  const tap = (x, y) => surfaces[0].onpointerdown([x, y]);
  tap(230, 505);
  assert.equal(s.valves[0], 2);
  keys.b();
  assert.equal(s.stock[1], 1);
  assert.equal(s.stock[0], 6);
  assert.equal(s.battery, 5);
  keys[1]();
  keys.r();
  keys.r();
  keys[2]();
  keys.b();
  assert.equal(s.battery, 5);
  assert.ok(!G.buy(s, 0));
  assert.ok(!G.buy(s, 1));
  keys.j();
  tap(410, 570);
  assert.equal(s.page, 15);
  click('Auto build');
  assert.equal(s.auto, true);
  keys.p();
  G.settle(s, s.last + 600000);
  assert.equal(s.stock[0], 30);
  assert.equal(s.done[15], 0);
  s.stock[0]++;
  assert.ok(!M.valid('cloudbank', s));
});
test('cloudbank forecasts include automatic construction without spending the real stock', () => {
  const G = require('../arcade/packs/cloudbank.js'),
    s = M.start.cloudbank();
  s.auto = true;
  const change = G.forecast(s);
  assert.equal(s.done[0], 0);
  assert.equal(s.coins, 0);
  const stock = s.stock.slice();
  G.settle(s, s.last + 5000);
  assert.deepEqual(
    s.stock,
    stock.map((v, i) => v + change[i]),
  );
  assert.equal(s.done[0], 1);
  assert.equal(s.coins, 4);
});
test('loopline stations and clues select exactly one of all simple circuits on every map', () => {
  const { maps, inspect } = require('../arcade/packs/loopline.js');
  function circuits(n) {
    const paths = [],
      route = [],
      seen = new Set();
    function travel(i) {
      if (seen.has(i)) {
        if (route[0] === i && route.length > 3 && route[1] < route.at(-1)) paths.push(route.slice());
        return;
      }
      if (i < route[0] || i < 0 || i >= n * n) return;
      route.push(i);
      seen.add(i);
      if (i % n !== 0) travel(i - 1);
      if (i % n !== n - 1) travel(i + 1);
      travel(i + n);
      travel(i - n);
      seen.delete(i);
      route.pop();
    }
    for (let i = 0; i < n * n; i++) travel(i);
    return paths.map((path) => {
      const links = path.map((a, j) => [a, path[(j + 1) % path.length]]);
      const numbers = Array.from({ length: (n - 1) ** 2 }, (_, j) => {
        const v = j + Math.floor(j / (n - 1)),
          corners = [v, v + 1, v + n, v + n + 1];
        return links.filter(([a, b]) => corners.includes(a) && corners.includes(b)).length;
      });
      return { path, numbers };
    });
  }
  const all = { 4: circuits(4), 5: circuits(5) };
  assert.equal(all[4].length, 213);
  assert.equal(all[5].length, 9349);
  assert.equal(maps.length, 12);
  for (const m of maps) {
    const valid = all[m.n].filter(
      ({ path, numbers }) =>
        m.stations.every((v) => path.includes(v)) &&
        m.cells.every(({ need }, i) => need === null || need === numbers[i]),
    );
    assert.deepEqual(
      valid.map((o) => o.path),
      [m.path],
      m.name,
    );
    const marks = m.edges.map((_, i) => (m.route.includes(i) ? 1 : 2));
    assert.ok(inspect(m, marks).won);
    for (const i of m.route) {
      marks[i] = 0;
      assert.ok(!inspect(m, marks).won);
      marks[i] = 1;
    }
  }
});
test('loopline draws twelve working tram lines with keyboard controls and resumes midway', () => {
  const { maps } = require('../arcade/packs/loopline.js'),
    keys = {},
    frames = [],
    g = A.get('loopline');
  let s = M.start.loopline(),
    click = cabinet(g, s, keys, frames);
  for (const m of maps) {
    function move(v) {
      for (let j = 0; j < Math.floor(v / m.n); j++) keys.ArrowDown();
      for (let j = 0; j < v % m.n; j++) keys.ArrowRight();
    }
    move(m.path[0]);
    for (let i = 0; i < m.path.length; i++) {
      if (i === m.path.length / 2) {
        s = JSON.parse(JSON.stringify(s));
        frames.length = 0;
        click = cabinet(g, s, keys, frames);
        move(m.path[i]);
      }
      const d = m.path[(i + 1) % m.path.length] - m.path[i];
      keys[d === 1 ? 'd' : d === -1 ? 'a' : d > 0 ? 's' : 'w']();
    }
    assert.equal(s.best[s.page], 3, m.name);
    for (let i = 0; i < 200; i++) frames[0](0.06);
    const previous = JSON.stringify(s);
    keys.d();
    assert.equal(JSON.stringify(s), previous);
    click('Undo');
    assert.equal(s.logs[s.page].length, m.path.length - 1);
    click('Next');
  }
  assert.equal(s.page, 0);
  assert.equal(
    s.best.reduce((a, b) => a + b),
    36,
  );
  click('Retry');
  assert.equal(s.best[0], 3);
  assert.equal(s.logs[0].length, 0);
});
test('loopline touch, exclusions, undo and the coach resolve mistakes on all twelve districts', () => {
  const { maps } = require('../arcade/packs/loopline.js'),
    keys = {},
    surfaces = [],
    s = M.start.loopline(),
    click = cabinet(A.get('loopline'), s, keys, [], surfaces);
  const tap = (x, y) => surfaces[0].onpointerdown([x, y]);
  tap(54, 82);
  assert.deepEqual(s.logs[0], []);
  click('Use ×');
  tap(126, 82);
  assert.deepEqual(s.logs[0], [2]);
  click('Hint');
  assert.deepEqual(s.logs[0], [2, 0]);
  click('Undo');
  click('Use track');
  tap(126, 82);
  assert.deepEqual(s.logs[0], [2, 1]);
  click('Next');
  click('Previous');
  assert.deepEqual(s.logs[0], [2, 1]);
  for (const m of maps) {
    const wrong = m.edges.findIndex((_, i) => !m.route.includes(i)),
      [a, b] = m.edges[wrong],
      step = 432 / (m.n - 1);
    tap(
      54 + (step * ((a % m.n) + (b % m.n))) / 2,
      82 + (step * (Math.floor(a / m.n) + Math.floor(b / m.n))) / 2,
    );
    keys.h();
    assert.equal(s.logs[s.page].at(-1), wrong * 3);
    for (let i = 0; i < 42 && !s.best[s.page]; i++) keys.h();
    assert.equal(s.best[s.page], 1, m.name);
    click('Next');
  }
});
test('loopline rejects impossible marks, disjoint circuits and blocked stations, and bounds undo storage', () => {
  const { maps, inspect } = require('../arcade/packs/loopline.js'),
    m = maps[0],
    track = m.edges.map(() => 0);
  for (const list of [
    [0, 1, 5, 4, 0],
    [10, 11, 15, 14, 10],
  ])
    for (let i = 1; i < list.length; i++) track[m.find(list[i - 1], list[i])] = 1;
  assert.ok(!inspect(m, track).won);
  track.fill(0);
  for (const e of m.nodes[1]) track[e] = 2;
  assert.ok(inspect(m, track).faults.has(1));
  for (const e of m.nodes[1]) track[e] = 1;
  assert.ok(inspect(m, track).faults.has(1));
  const s = M.start.loopline(),
    keys = {},
    surfaces = [];
  cabinet(A.get('loopline'), s, keys, [], surfaces);
  keys.s();
  for (let i = 0; i < 665; i++) surfaces[0].onpointerdown([126, 82]);
  assert.ok(s.logs[0].length <= 300);
  assert.equal(
    s.logs[0].findLast((code) => Math.floor(code / 3) === 1),
    4,
  );
  assert.equal(s.logs[0].at(-1), 1);
  keys.u();
  assert.ok(M.valid('loopline', s));
  s.logs[0].push(72);
  assert.ok(!M.valid('loopline', s));
  s.logs[0].pop();
  s.hints[2] = -1;
  assert.ok(!M.valid('loopline', s));
  s.hints[2] = 0;
  s.best[11] = 4;
  assert.ok(!M.valid('loopline', s));
});
test('sugar clears every tray at par through aim, swap, shoot, load and best replay controls', () => {
  const G = require('../arcade/packs/sugar.js'),
    plans = [
      [72],
      [184, 178],
      [192, 170, 66],
      [155, 207, 151],
      [192, 72, 38, 184],
      [181, 207, 155, 26],
      [45, 151, 76, 184],
      [181, 65, 38, 60, 63],
      [60, 60, 60, 56, 60, 185, 64, 189],
      [147, 182, 46, 40, 39, 182, 151, 135, 60, 184],
      [26, 95, 222, 146, 215, 140, 74, 155, 195, 151],
      [45, 86, 166, 26, 19, 60, 71, 198, 56, 147, 183, 60, 60, 60, 181, 181],
    ],
    keys = {},
    frames = [],
    surfaces = [];
  let s = M.start.sugar();
  const load = () => {
    frames.length = 0;
    s = JSON.parse(JSON.stringify(s));
    return cabinet(A.get('sugar'), s, keys, frames, surfaces);
  };
  const tick = (n) => {
    for (let i = 0; i < n; i++) frames[0](0.075);
  };
  let click = load(),
    banks = 0;
  for (const [k, t] of G.trays.entries()) {
    const plan = plans[k];
    let r = G.start(t);
    assert.deepEqual(G.floating(r.board), []);
    assert.equal(s.page, k);
    for (const code of plan) {
      click = load();
      const a = (code % 121) - 60;
      for (let i = 0; i < Math.abs(a); i++) keys[a < 0 ? 'ArrowLeft' : 'ArrowRight']();
      if (code >= 121) keys.x();
      keys.f();
      keys.f();
      tick(20);
      r = G.fire(r, code);
      assert.equal(s.logs[k].at(-1), code);
      assert.deepEqual(G.replay(t, s.logs[k]), r);
      assert.deepEqual(G.floating(r.board), []);
      if (r.path.length > 2) banks++;
    }
    assert.equal(G.stars(t, r), 3, t.name);
    assert.equal(t.par, plan.length);
    assert.deepEqual(s.best[k], plan);
    click('Undo');
    const previous = JSON.stringify(s);
    click('Best replay');
    tick(22 * plan.length);
    click('Stop replay');
    assert.equal(JSON.stringify(s), previous);
    click('Next');
  }
  assert.ok(banks >= 10);
});
test('sugar drag and queue touch, shot cancellation, suspended drops and scouting', () => {
  const G = require('../arcade/packs/sugar.js'),
    s = M.start.sugar(),
    keys = {},
    frames = [],
    surfaces = [];
  const click = cabinet(A.get('sugar'), s, keys, frames, surfaces),
    c = surfaces[0];
  const tick = () => {
    for (let i = 0; i < 22; i++) frames[0](0.075);
  };
  c.onpointerdown([32, 644]);
  c.onpointerdown([413, 625]);
  click('Undo');
  tick();
  assert.equal(s.logs[0].length, 0);
  c.onpointerdown([250, 100]);
  c.onpointermove([335, 157]);
  c.onpointerup();
  c.onpointerdown([413, 625]);
  tick();
  assert.deepEqual(s.best[0], [72]);
  const r = G.replay(G.trays[0], s.best[0]);
  assert.equal(r.fallen, 3);
  assert.equal(r.burst.length, 6);
  keys.n();
  click('Scout');
  click('Shoot');
  tick();
  click('Scout');
  click('Shoot');
  tick();
  assert.equal(s.best[1].length, 2);
});
test('sugar all 121 angles respect the rails, valid sockets and swap supply', () => {
  const G = require('../arcade/packs/sugar.js');
  for (const t of G.trays) {
    const r = G.start(t);
    for (let i = 0; i < 121; i++) {
      const a = G.fire(r, i),
        b = G.fire(r, i + 121);
      assert.equal(a.color, r.queue[0]);
      assert.equal(b.color, r.queue[1]);
      assert.equal(b.queue[0], r.queue[0]);
      assert.deepEqual(a.path, b.path);
      assert.ok(a.path.every(([x, y]) => x >= 49.999 && x <= 450.001 && y >= 61.999 && y <= 557));
      if (a.at !== -1) {
        assert.equal(t.board[a.at], 0);
        assert.ok(G.spots[a.at].x <= 450);
      }
      assert.deepEqual(G.floating(a.board), []);
    }
    assert.equal(G.fire({ ...r, queue: [1] }, 121), null);
    assert.equal(G.fire(r, 242), null);
  }
});
test('sugar handles an empty queue, a blocked shot and invalid records', () => {
  const G = require('../arcade/packs/sugar.js'),
    s = M.start.sugar();
  const r = G.start(G.trays[0]);
  assert.equal(G.fire({ ...r, queue: [1] }, 60).status, 'Empty');
  assert.equal(G.fire({ ...r, board: Array(90).fill(1) }, 60).status, 'Full');
  s.logs[0] = [1, 2, 3, 121];
  assert.equal(M.valid('sugar', s), false);
  s.logs[0][3] = 120;
  assert.ok(M.valid('sugar', s));
  s.best[11] = [242];
  assert.equal(M.valid('sugar', s), false);
});
test('seam all twelve optimal hauls reach lifts through actual controls and restored saves', () => {
  const G = require('../arcade/packs/seam.js'),
    plans = [
      [52, '1121011'],
      [63, '10112212121'],
      [71, '12212110000010121'],
      [93, '1221101100000112221'],
      [85, '01221111221000101'],
      [101, '121122221100001010121'],
      [79, '112101210000001111'],
      [89, '10121121122211101'],
      [122, '10011011222221211100001'],
      [120, '12221222101000001122121222111'],
      [120, '122111100010101011222221'],
      [168, '1000111122222110000011222222100001001'],
    ],
    keys = {};
  let s = M.start.seam();
  function load() {
    s = JSON.parse(JSON.stringify(s));
    return cabinet(A.get('seam'), s, keys);
  }
  let click = load();
  for (const [i, [max, path]] of plans.entries()) {
    const f = G.contract(G.mines[i]);
    assert.equal(f.max, max);
    assert.ok(f.rows.every((row) => row.length === 7));
    for (const [j, d] of [...path].entries()) {
      if (j === Math.floor(path.length / 2)) click = load();
      keys.h();
      keys['asd'[d]]();
    }
    assert.equal(s.page, i);
    const saved = s.best[i].slice(),
      r = G.replay(f, saved);
    assert.equal(saved.join(''), path);
    assert.equal(r.end, 'Lift');
    assert.equal(G.take(r), max);
    assert.equal(G.stars(f, G.take(r)), 3);
    assert.equal(new Set(G.trail(f, saved)).size, r.steps + 1);
    click('Undo');
    assert.equal(s.logs[i].length, path.length - 1);
    click('Best route');
    click('Retry');
    assert.deepEqual(s.best[i], saved);
    click('Next mine');
  }
});
test('seam a separate enumerator confirms optimal payouts from every opening on four mines', () => {
  const G = require('../arcade/packs/seam.js');
  for (const m of G.mines.slice(0, 4)) {
    const f = G.contract(m);
    function brute(r) {
      if (r.end) return G.take(r);
      return Math.max(
        ...[0, 1, 2, 3]
          .map((d) => G.dig(f, r, d))
          .filter(Boolean)
          .map(brute),
      );
    }
    for (const d of [0, 1, 2]) {
      const r = G.dig(f, G.init(f), d);
      if (r) assert.equal(r.bank + f.solve(r).profit, brute(r));
    }
  }
});
test('seam ore limits, crossing a belt, evacuation, coal, power limits and route closures', () => {
  const G = require('../arcade/packs/seam.js'),
    m = G.mines[0];
  assert.equal(G.value([1, 1, 1]), 33);
  assert.equal(G.value([0, 3, 0]), 27);
  const r = G.replay(m, [1, 1, 2, 1]);
  assert.deepEqual(r.hold, [1, 1, 1]);
  assert.equal(G.take(G.dig(m, r, 3)), 16);
  const sent = G.dig(m, r, 0);
  assert.equal(G.take(G.dig(m, sent, 3)), 33);
  assert.deepEqual(sent.hold, [0, 0, 0]);
  assert.equal(G.dig(m, sent, 2), null);
  assert.equal(G.dig(m, { ...r, power: 0 }, 0), null);
  const fake = { ...m, tiles: '.~o+d..' };
  let p = { ...G.init(m), at: 0, power: 1, hold: [0, 2, 2] };
  p = G.dig(fake, p, 2);
  assert.equal(p.power, 1);
  p = G.dig(fake, p, 2);
  assert.deepEqual(p.hold, [0, 2, 2]);
  assert.equal(p.power, 0);
  assert.equal(G.dig(fake, p, 2), null);
  assert.equal(G.dig(fake, { ...p, power: 10 }, 2).power, m.fuel);
});
test('seam wild layouts guarantee an exit and stay isolated from touch campaign runs', () => {
  const G = require('../arcade/packs/seam.js'),
    s = M.start.seam(),
    keys = {},
    surfaces = [],
    click = cabinet(A.get('seam'), s, keys, [], surfaces);
  for (let seed = 1; seed < 65; seed++) {
    const f = G.contract(G.wild(seed)),
      r = G.replay(f, Array(9).fill(1));
    assert.equal(r.end, 'Lift');
    assert.ok(f.max >= G.take(r));
    let a = G.init(f);
    while (!a.end) a = G.dig(f, a, f.solve(a).dir);
    assert.equal(G.take(a), f.max);
  }
  const tap = surfaces[0].onpointerdown;
  tap([280, 179]);
  tap([280, 614]);
  tap([451, 621]);
  assert.deepEqual(s.logs[0], [1, 1, 2]);
  click('Wild mine');
  keys.s();
  keys.e();
  click('Campaign');
  assert.deepEqual(s.logs[0], [1, 1, 2]);
  click('Wild mine');
  assert.deepEqual(s.logs[12], [1, 3]);
  click('New wild');
  assert.equal(s.seed, 2);
  assert.deepEqual(s.logs[12], []);
  s.seed = 0;
  assert.equal(M.valid('seam', s), false);
  s.seed = 1;
  s.best[2] = [4];
  assert.ok(!M.valid('seam', s));
});
test('parade every motion is a reversible permutation with correct edges and interior', () => {
  const P = require('../arcade/packs/parade.js'),
    reverse = { R: 'L', L: 'R', '>': '<', '<': '>', H: 'H', V: 'V', '-': '-', v: '^', '^': 'v' };
  for (const f of P.stages)
    for (const ch of f.pattern) {
      const p = P.slide(f, ch),
        inverse = P.slide(f, reverse[ch]);
      assert.equal(new Set(p).size, f.n);
      p.forEach((dest, i) => assert.equal(inverse[dest], i));
      if ('RL'.includes(ch)) {
        assert.equal(p[f.w + 1], f.w + 1);
        assert.equal(p[0], ch === 'R' ? 1 : f.w);
      }
      if (ch === '>') assert.equal(p[f.w - 1], 0);
      if (ch === 'H') assert.equal(p[f.w], 2 * f.w - 1);
      if (ch === 'V') assert.equal(p[0], f.n - f.w);
    }
});
test('parade every deal survives a miss, an animated shift and mid-pair restoration before earning gold', () => {
  const P = require('../arcade/packs/parade.js'),
    keys = {},
    frames = [],
    surfaces = [];
  let s = M.start.parade();
  function load() {
    frames.length = 0;
    s = JSON.parse(JSON.stringify(s));
    return cabinet(A.get('parade'), s, keys, frames, surfaces);
  }
  let click = load();
  for (const [i, f] of P.stages.entries()) {
    const g = Math.min(144, Math.floor(598 / f.w), Math.floor(428 / f.h));
    const tap = (j) =>
      surfaces
        .at(-1)
        .onpointerdown([
          310 + ((j % f.w) - (f.w - 1) / 2) * g,
          265 + (Math.floor(j / f.w) - (f.h - 1) / 2) * g,
        ]);
    const read = () => P.replay(f, 1, s.logs[i]);
    let r = read();
    tap(0);
    tap(r.board.findIndex((v) => v !== r.board[0]));
    click('Shift');
    for (let j = 0; j < 20; j++) frames[0](0.07);
    const dest = P.slide(f, f.pattern[0]);
    assert.equal(read().miss, 1);
    r.board.forEach((v, j) => assert.equal(read().board[dest[j]], v));
    for (let j = 0; j < f.n / 2; j++) {
      r = read();
      const a = r.board.findIndex((v) => v >= 0),
        b = r.board.lastIndexOf(r.board[a]);
      tap(a);
      if (!j) click = load();
      assert.deepEqual(read().held, [a]);
      tap(b);
      click('Collect');
    }
    assert.equal(s.best[i], 3);
    click('Play again');
    assert.equal(s.seeds[i], 2);
    assert.equal(s.best[i], 3);
    assert.equal(s.logs[i].length, 0);
    click('Next');
  }
  assert.ok(s.seen.every(Boolean));
  click('Album');
  click('Back to game');
});
test('parade keyboard, album, two timed peeks and a replayable pair cost', () => {
  const P = require('../arcade/packs/parade.js'),
    keys = {},
    s = M.start.parade(),
    frames = [];
  const click = cabinet(A.get('parade'), s, keys, frames);
  keys.h();
  keys.b();
  keys.f();
  assert.deepEqual(s.logs[0], [25]);
  keys.b();
  for (let j = 0; j < 50; j++) frames[0](0.07);
  click('Peek · 1');
  click('Hide');
  keys.h();
  keys.f();
  keys.f();
  keys.ArrowRight();
  keys.ArrowDown();
  keys.f();
  assert.deepEqual(s.logs[0], [25, 25, 0, 4]);
  click('Collect');
  assert.equal(s.seen[5], 1);
  const f = P.stages[0],
    r = P.replay(f, 1, s.logs[0].concat([1, 5, 24, 2, 3, 24]));
  assert.equal(P.stars(f, r), 1);
  assert.equal(P.advance(f, r, 0), null);
  s.logs[0].push(6);
  assert.ok(!M.valid('parade', s));
  s.logs[0].pop();
  s.seeds[2] = 0;
  assert.ok(!M.valid('parade', s));
});
test('parade shuffles always form distinct pairs and misses preserve already collected masks', () => {
  const P = require('../arcade/packs/parade.js');
  for (const f of P.stages) {
    for (let seed = 1; seed <= 100; seed++) {
      let r = P.deal(f, seed);
      assert.equal(new Set(r.board).size, f.n / 2);
      for (const id of new Set(r.board)) assert.equal(r.board.filter((v) => v === id).length, 2);
      const target = r.board[0];
      for (const c of [0, r.board.lastIndexOf(target), 24]) r = P.advance(f, r, c);
      const a = r.board.findIndex((v) => v !== -1),
        b = r.board.findIndex((v) => v !== -1 && v !== r.board[a]);
      for (const c of [a, b, 24]) r = P.advance(f, r, c);
      assert.deepEqual(r.found, [target]);
      assert.equal(r.board.filter((v) => v === -1).length, 2);
      assert.ok(!r.board.includes(target));
    }
  }
});
test('derby checks all 13500 car and track combinations and verifies every gold time', () => {
  const D = require('../arcade/packs/derby.js'),
    winners = new Set();
  for (const [i, f] of D.races.entries()) {
    assert.equal(f.heights.length, f.road.length + 1);
    let best,
      slow = 0;
    for (let code = 0; code < 1125; code++) {
      assert.equal(D.pack(D.tune(code)), code);
      const r = D.race(f, code);
      assert.ok(r.x >= 0 && r.x <= f.length && r.work >= 0 && r.work <= r.capacity && r.time >= 0);
      if (D.better(r, best)) best = r;
      if (D.grade(i, r) < 3) slow++;
    }
    assert.equal(D.grade(i, best), 3);
    assert.equal(best.time, [741, 938, 872, 1289, 900, 989, 1417, 1070, 1530, 1517, 1502, 1605][i]);
    assert.ok(slow > 900);
    winners.add(best.code);
  }
  assert.ok(winners.size >= 10);
});
test('derby earns all twelve gold medals from the keyboard and reloads the builds and ghosts', () => {
  const D = require('../arcade/packs/derby.js'),
    keys = {},
    frames = [];
  let s = M.start.derby(),
    click = cabinet(A.get('derby'), s, keys, frames);
  for (const [k, code] of [16, 441, 511, 661, 142, 588, 886, 517, 566, 1011, 886, 541].entries()) {
    for (const [part, value] of D.tune(code).entries())
      for (let j = 0; j < 5 && D.tune(s.parts[k])[part] !== value; j++) keys[part + 1]();
    assert.equal(s.parts[k], code);
    click('Race');
    for (let i = 0; i < 160; i++) frames[0](0.07);
    assert.equal(s.best[k], code);
    s = JSON.parse(JSON.stringify(s));
    frames.length = 0;
    click = cabinet(A.get('derby'), s, keys, frames);
    click('Hide ghost');
    keys[1]();
    click('Best build');
    assert.equal(s.parts[k], code);
    click('Next track');
  }
});
test('derby moving tyres, charge strips, shifts and single part suggestions agree with the simulation', () => {
  const D = require('../arcade/packs/derby.js');
  let charges = 0;
  for (const [k, f] of D.races.entries()) {
    const car = D.race(f, [16, 441, 511, 661, 142, 588, 886, 517, 566, 1011, 886, 541][k], true),
      p = D.tune(car.code);
    for (const [i, v] of car.frames.entries()) {
      assert.ok(v.v >= 0 && v.work >= 0 && Number.isFinite(v.x));
      assert.equal(v.gear, v.x < car.at ? p[0] : p[1]);
      if (i > 0) {
        const prev = car.frames[i - 1];
        assert.ok(v.x >= prev.x);
        if (v.work > prev.work) {
          charges++;
          assert.equal(v.tile, '+');
          assert.ok(Math.floor(prev.x / 12) < Math.floor(v.x / 12));
        }
      }
    }
    const tip = D.pit(f, 12);
    assert.ok(D.better(tip.best, D.race(f, 12)));
    assert.deepEqual(
      D.tune(tip.best.code).flatMap((n, i) => (D.tune(12)[i] === n ? [] : [i])),
      [tip.part],
    );
  }
  assert.ok(charges >= 6);
  assert.equal(D.race(D.races[3], 12).ended, 'Stalled');
});
test('derby profile taps, pause, fast finish and slower attempts keep the winning ghost', () => {
  const D = require('../arcade/packs/derby.js'),
    s = M.start.derby(),
    keys = {},
    surfaces = [],
    frames = [];
  const click = cabinet(A.get('derby'), s, keys, frames, surfaces);
  const tap = surfaces[0].onpointerdown;
  tap([700, 332]);
  assert.equal(D.tune(s.parts[0])[2], 4);
  tap([58, 501]);
  assert.equal(D.tune(s.parts[0])[0], 1);
  tap([105, 330]);
  assert.equal(s.parts[0], 11);
  tap([570, 580]);
  frames[0](0.08);
  keys[1]();
  assert.equal(s.parts[0], 11);
  click('Pause');
  for (let i = 0; i < 120; i++) frames[0](0.08);
  assert.equal(s.best[0], -1);
  click('Slow motion');
  click('Resume');
  click('Fast finish');
  assert.equal(s.best[0], 11);
  keys[1]();
  keys.f();
  click('Fast finish');
  assert.equal(s.best[0], 11);
  s.parts[0] = 1125;
  assert.ok(!M.valid('derby', s));
  s.parts[0] = 12;
  s.best[0] = -2;
  assert.ok(!M.valid('derby', s));
});
test('bento all twelve trays have a single exact cover including stamps and sauce cups', () => {
  const B = require('../arcade/packs/bento.js');
  const seen = new Set();
  for (const f of B.boxes) {
    const answers = B.solutions(f);
    assert.equal(answers.length, 1, f.name);
    const sol = answers[0];
    assert.deepEqual(
      sol
        .flatMap((o) => o.cells)
        .concat(f.holes)
        .sort((a, b) => a - b),
      Array.from({ length: f.n }, (_, i) => i),
    );
    for (const [p, c] of f.stamps) assert.ok(sol[p].cells.includes(c));
    for (const [i, set] of f.possible.entries()) {
      seen.add(f.ids[i]);
      assert.equal(set.length, new Set(set.map((o) => o.mask)).size);
      for (const o of set) {
        assert.ok(o.cells.every((c) => c >= 0 && c < f.n && !f.holes.includes(c)));
        for (const [p, c] of f.stamps) assert.equal(o.cells.includes(c), p === i);
      }
    }
  }
  assert.equal(seen.size, 12);
});
test('bento packs every box via rotate, flip and arrow keys with mid-tray restores', () => {
  const B = require('../arcade/packs/bento.js'),
    keys = {};
  let s = M.start.bento();
  const load = () => {
    s = JSON.parse(JSON.stringify(s));
    return cabinet(A.get('bento'), s, keys);
  };
  let click = load();
  for (const [k, f] of B.boxes.entries()) {
    const solution = B.solutions(f)[0];
    for (const { p, r, at } of solution) {
      if (p === 2) click = load();
      keys[p + 1]();
      if (r >= 4) keys.f();
      for (let i = 0; i < r % 4; i++) keys.r();
      for (let i = 0; i < at % f.w; i++) keys.ArrowRight();
      for (let i = 0; i < Math.floor(at / f.w); i++) keys.ArrowDown();
      keys[' ']();
      assert.equal(s.logs[k].length, p + 1);
    }
    assert.equal(s.best[k], 3);
    assert.deepEqual(s.logs[k], solution.map(B.encode));
    click('Undo');
    assert.equal(s.logs[k].length, solution.length - 1);
    click('Retry');
    assert.equal(s.best[k], 3);
    click('Next');
  }
});
test('bento highlights dead ends, avoids repeat hint charges and never traps a tray', () => {
  const B = require('../arcade/packs/bento.js'),
    s = M.start.bento(),
    keys = {},
    surfaces = [];
  const click = cabinet(A.get('bento'), s, keys, [], surfaces);
  const tap = surfaces[0].onpointerdown;
  tap([260, 155]);
  assert.deepEqual(s.logs[0], [1]);
  assert.equal(B.solutions(B.boxes[0], B.replay(B.boxes[0], s.logs[0]).board).length, 0);
  keys.h();
  assert.deepEqual(s.logs[0], [1, 31]);
  for (const [k, f] of B.boxes.entries()) {
    const count = s.hints[k];
    for (const _ of f.ids) {
      click('Hint');
      click('Hint');
      click('Place');
    }
    assert.equal(s.best[k], 1);
    assert.equal(s.hints[k], count + f.ids.length);
    click('Next');
  }
});
test('bento pointer removal and repeated edits preserve the last undo across compaction', () => {
  const B = require('../arcade/packs/bento.js'),
    s = M.start.bento(),
    surfaces = [];
  const click = cabinet(A.get('bento'), s, {}, [], surfaces);
  const tap = surfaces[0].onpointerdown;
  for (let i = 0; i < 161; i++) {
    tap([360, 155]);
    tap([360, 155]);
  }
  assert.ok(s.logs[0].length <= 150);
  click('Undo');
  assert.equal(B.replay(B.boxes[0], s.logs[0]).board[0].at, 2);
  assert.ok(M.valid('bento', s));
  s.logs[0].push(12);
  assert.ok(!M.valid('bento', s));
  s.logs[0].pop();
  s.hints[1] = 100;
  assert.ok(!M.valid('bento', s));
});
test('railflip full ring live routes with reloaded logs and independent best-run playback', () => {
  const G = require('../arcade/packs/railflip.js'),
    keys = {},
    frames = [],
    routes = [
      [
        [81, 1],
        [129, 1],
        [177, 1],
        [273, 1],
      ],
      [
        [29, 1],
        [117, 1],
        [205, 1],
        [249, 1],
        [293, 1],
        [337, 1],
      ],
      [
        [75, 1],
        [159, 1],
        [237, 1],
        [279, 1],
        [327, 1],
      ],
      [
        [25, 1],
        [71, 1],
        [151, 1],
        [271, 1],
        [351, 1],
        [385, 1],
      ],
      [
        [71, 1],
        [146, 1],
        [220, 1],
        [265, 1],
        [339, 1],
      ],
      [
        [22, 1],
        [57, 1],
        [101, 1],
        [179, 1],
        [248, 1],
        [295, 1],
        [373, 1],
      ],
      [
        [22, 1],
        [53, 1],
        [62, 2],
        [132, 1],
        [141, 2],
        [211, 1],
        [245, 1],
        [279, 1],
        [327, 1],
        [398, 1],
      ],
      [
        [56, 1],
        [65, 2],
        [131, 1],
        [140, 2],
        [198, 1],
        [211, 2],
        [272, 1],
        [285, 2],
        [357, 1],
        [425, 1],
      ],
      [
        [34, 1],
        [95, 1],
        [104, 2],
        [161, 1],
        [170, 2],
        [245, 1],
        [315, 1],
        [339, 1],
        [372, 1],
        [381, 2],
        [443, 1],
        [456, 2],
      ],
      [
        [18, 1],
        [52, 1],
        [65, 2],
        [116, 1],
        [129, 2],
        [196, 1],
        [267, 1],
        [322, 1],
        [331, 2],
        [370, 1],
        [404, 1],
        [465, 1],
      ],
      [
        [17, 1],
        [30, 2],
        [49, 1],
        [80, 1],
        [89, 2],
        [148, 1],
        [157, 2],
        [219, 1],
        [245, 1],
        [258, 2],
        [309, 1],
        [318, 2],
        [384, 1],
        [391, 2],
        [445, 1],
        [454, 2],
      ],
      [
        [10, 1],
        [19, 2],
        [44, 1],
        [70, 1],
        [83, 2],
        [140, 1],
        [149, 2],
        [203, 1],
        [212, 2],
        [263, 1],
        [276, 2],
        [333, 1],
        [342, 2],
        [400, 1],
        [407, 2],
        [457, 1],
        [466, 2],
        [528, 1],
      ],
    ];
  let s = M.start.railflip();
  const load = () => {
    frames.length = 0;
    s = JSON.parse(JSON.stringify(s));
    return cabinet(A.get('railflip'), s, keys, frames);
  };
  let click = load();
  for (const [i, f] of G.strips.entries()) {
    const cmds = new Map(routes[i]);
    keys.p();
    for (let tick = 1; tick <= f.end; tick++) {
      if (tick === 88) {
        click = load();
        keys.p();
      }
      const cmd = cmds.get(tick);
      if (cmd === 1) keys.f();
      else if (cmd === 2) keys.b();
      else frames[0](1 / 30);
      assert.equal(s.logs[i].length, tick, f.name + ' tick ' + tick);
    }
    const r = G.replay(f, s.best[i]);
    assert.equal(r.status, 'Home');
    assert.equal(r.rings, f.gates.length);
    assert.equal(G.stars(f, r), 3);
    assert.deepEqual(s.best[i], s.logs[i]);
    click('Retry');
    click('Show ghost');
    click('Replay best');
    const old = JSON.stringify(s);
    for (let j = 0; j < f.end + 2; j++) frames[0](1 / 30);
    assert.equal(JSON.stringify(s), old);
    click('Stop replay');
    click('Next tunnel');
  }
});
test('railflip coach has a perfect practice line through every static and moving gate', () => {
  const G = require('../arcade/packs/railflip.js'),
    keys = {},
    s = M.start.railflip();
  const click = cabinet(A.get('railflip'), s, keys);
  click('Practice');
  for (const [i, f] of G.strips.entries()) {
    let r = G.start();
    while (!r.status) {
      const plan = G.coach(f, r);
      if (r.cleared < f.gates.length) assert.ok(plan);
      const { r: a, trail } = G.forecast(f, r, plan?.cmds);
      const cmds = new Map(plan?.cmds);
      for (const item of trail) keys['sfb'[cmds.get(item.tick) || 0]]();
      assert.deepEqual(G.replay(f, s.logs[12 + i]), a);
      assert.ok(a.tick > r.tick);
      r = a;
    }
    assert.equal(G.stars(f, r), 3);
    assert.equal(s.best[i].length, 0);
    assert.equal(s.logs[i].length, 0);
    keys.n();
  }
});
test('railflip air brake holds eight ticks, can be released with a flip and recharges on landing', () => {
  const G = require('../arcade/packs/railflip.js'),
    f = G.strips[0];
  assert.equal(G.move(f, G.start(), 2), null);
  let r = G.replay(f, [1, 0, 0, 0, 2]);
  const y = r.y;
  assert.equal(r.brake, 7);
  assert.equal(G.move(f, r, 2), null);
  const release = G.move(f, r, 1);
  assert.equal(release.brake, 0);
  assert.ok(release.y > y);
  for (let i = 0; i < 7; i++) {
    r = G.move(f, r, 0);
    assert.equal(r.y, y);
  }
  assert.equal(r.ready, false);
  for (let i = 0; i < 20; i++) r = G.move(f, r, 0);
  assert.ok(r.ready);
  assert.equal(r.y, 12);
  assert.equal(G.center({ at: 20, y: 120, drift: -1 }, 18), 125);
});
test('railflip touch collisions, checkpoint recovery, invalid saves and no double scoring', () => {
  const G = require('../arcade/packs/railflip.js'),
    keys = {},
    s = M.start.railflip(),
    frames = [],
    surfaces = [];
  const click = cabinet(A.get('railflip'), s, keys, frames, surfaces),
    tap = surfaces[0].onpointerdown;
  tap([400, 412]);
  for (let i = 0; i < 110; i++) frames[0](1 / 30);
  assert.equal(G.replay(G.strips[0], s.logs[0]).status, 'Hit');
  tap([620, 420]);
  assert.equal(s.logs[0].length, 50);
  click('Practice');
  tap([80, 421]);
  tap([600, 421]);
  assert.deepEqual(s.logs[12], [1, 2]);
  click('Live mode');
  assert.equal(s.logs[0].length, 50);
  s.logs[12].push(3);
  assert.ok(!M.valid('railflip', s));
  s.logs[12].pop();
  s.best[0] = Array(307).fill(0);
  assert.ok(!M.valid('railflip', s));
});
test('ferries ten charts can be won from solo controls with restores, review, undo and rematches', () => {
  const G = require('../arcade/packs/ferries.js'),
    saves = [
      [5, 10, 4, 2, 6, 13, 3],
      [10, 6, 11, 4, 9, 0, 8],
      [8, 2, 9, 10, 13, 14, 7],
      [6, 13, 18, 3, 5, 22, 14],
      [13, 16, 1, 3, 12, 5, 11, 8, 23, 14, 24, 21, 17, 10, 15],
      [11, 13, 19, 5, 10],
      [3, 22, 15, 2, 21, 4, 8, 14, 9],
      [2, 25, 10, 8, 3, 27, 1, 32, 9, 22, 6, 5, 11],
      [6, 13, 22, 17, 23],
      [21, 9, 34, 26, 1, 15, 12, 3, 17, 22, 16],
    ],
    surfaces = [],
    keys = {};
  let s = M.start.ferries();
  const load = () => {
    s = JSON.parse(JSON.stringify(s));
    return cabinet(A.get('ferries'), s, keys, [], surfaces);
  };
  let click = load();
  for (const [i, f] of G.charts.entries()) {
    const seq = saves[i],
      pitch = Math.min(112, Math.floor(517 / f.n));
    for (let j = 0; j < seq.length; j += 2) {
      const tile = seq[j],
        row = Math.floor(tile / f.n);
      if (j === 2) click = load();
      surfaces
        .at(-1)
        .onpointerdown([
          330 + ((tile % f.n) - (f.n - 1) / 2 + ((row % 2) * 0.5 - 0.25)) * pitch,
          296 + (row - (f.n - 1) / 2) * pitch * 0.866,
        ]);
      click('Claim');
      assert.deepEqual(s.logs[i], seq.slice(0, j + 2));
    }
    const r = G.replay(f, s.logs[i]);
    assert.equal(r.winner, 1);
    assert.equal(s.wins[i], 1);
    click('Review');
    click('Move ▶');
    keys.c();
    assert.deepEqual(s.logs[i], seq);
    click('Return');
    click('Undo');
    assert.equal(s.logs[i].length, seq.length - 1);
    click('Claim');
    assert.equal(s.wins[i], 1);
    click('Rematch');
    assert.equal(s.logs[i].length, 0);
    click('Next chart');
  }
  assert.equal(
    s.wins.reduce((a, b) => a + b),
    10,
  );
});
test('ferries paths agree with independent flood fills on thousands of partial boards', () => {
  const G = require('../arcade/packs/ferries.js');
  let seed = 215;
  for (const f of G.charts) {
    for (const i of f.tiles) for (const j of f.links[i]) assert.ok(f.links[j].includes(i));
    for (let q = 0; q < 260; q++) {
      const b = f.tiles.map(() => {
        seed = (seed * 16807) % 2147483647;
        return q % 2 ? 1 + (seed % 2) : seed % 3;
      });
      let won = false;
      for (const side of [1, 2]) {
        const seen = new Set(f.ends[side - 1].filter((i) => b[i] === side));
        for (const i of seen) for (const j of f.links[i]) if (b[j] === side) seen.add(j);
        const path = G.path(f, b, side),
          connected = [...seen].some((i) => f.far[side - 1][i]);
        assert.equal(path.need === 0, connected);
        won ||= connected;
        if (path.need < 99) {
          assert.equal(path.route.filter((i) => !b[i]).length, path.need);
          assert.ok(
            path.route.every(
              (v, i) => b[v] !== 3 - side && (!i || f.links[path.route[i - 1]].includes(v)),
            ),
          );
        }
      }
      if (q % 2) assert.ok(won);
    }
  }
});
test('ferries rivals take winning flags and the coach blocks a lone crossing', () => {
  const G = require('../arcade/packs/ferries.js'),
    f = G.charts[0],
    r = G.replay(f, [0, 3, 4, 7, 14, 11]);
  assert.deepEqual(
    f.tiles.filter((i) => G.play(f, { ...r, turn: 2 }, i)?.winner === 2),
    [15],
  );
  assert.equal(G.choose(f, r, 2), 15);
  for (let depth = 0; depth < 3; depth++) assert.equal(G.rival(f, { ...r, turn: 2, ply: 5 }, depth), 15);
  const link = G.charts[5],
    jump = G.replay(link, [11, 13, 19, 5, 10]);
  assert.deepEqual(G.path(link, jump.board, 1).route, [10, 11, 19]);
  assert.equal(G.play(link, jump, 12), null);
});
test('ferries separate local keyboard rounds, turn history and malformed saves', () => {
  const s = M.start.ferries(),
    keys = {},
    click = cabinet(A.get('ferries'), s, keys);
  keys.h();
  keys.c();
  const original = s.logs[0].slice();
  click('Two players');
  click('Blue path');
  click('Coral path');
  click('Hide path');
  keys.c();
  keys.ArrowDown();
  keys.c();
  assert.deepEqual(s.logs[10], [0, 5]);
  click('Undo');
  assert.deepEqual(s.logs[10], [0]);
  click('Solo');
  assert.deepEqual(s.logs[0], original);
  click('Undo');
  assert.deepEqual(s.logs[0], []);
  s.logs[10].push(0);
  assert.ok(!M.valid('ferries', s));
  s.logs[10][1] = 16;
  assert.ok(!M.valid('ferries', s));
});
test('operator completes ten distinct stories via the switchboard with restores after each call', () => {
  const G = require('../arcade/packs/operator.js');
  let s = M.start.operator(),
    keys = {},
    click = cabinet(A.get('operator'), s, keys);
  for (let i = 0; i < 10; i++) {
    if (i) click('New shift');
    const plan = G.guideTo([], i);
    assert.equal(plan.length, 7);
    for (const n of plan) {
      if (n === 22) keys.w();
      else {
        const w = G.wires[n];
        keys[w.from + 1]();
        keys[w.to + 1]();
      }
      s = JSON.parse(JSON.stringify(s));
      click = cabinet(A.get('operator'), s, keys);
    }
    assert.equal(G.read(s.log).end, i);
    assert.deepEqual(s.records[i], plan);
    assert.equal(s.goal, i);
    click('Call log');
    click('Close log');
    click('Read saved shift');
    keys.w();
    keys.u();
    assert.deepEqual(s.log, plan);
    click('Back to switchboard');
  }
  assert.equal(s.records.filter((r) => r.length).length, 10);
});
test('operator refuses impossible patches and expired requests without spending a call', () => {
  const G = require('../arcade/packs/operator.js'),
    s = M.start.operator(),
    keys = {},
    surfaces = [];
  const click = cabinet(A.get('operator'), s, keys, [], surfaces);
  const tap = (x) => surfaces[0].onpointerdown([x, 159]);
  tap(540);
  tap(60);
  tap(180);
  assert.deepEqual(s.log, []);
  click('Hang up');
  for (let i = 0; i < 3; i++) click('Wait');
  assert.equal(G.guideTo(s.log, 2), null);
  tap(60);
  tap(540);
  assert.deepEqual(s.log, [22, 22, 22]);
  keys.Escape();
  click('Rewind');
  tap(60);
  tap(540);
  assert.deepEqual(s.log, [22, 22, 0]);
  click('5 Tower · Bo');
  click('1 Mill · Ask Eli to start the wheel. By call 5');
  assert.deepEqual(s.log, [22, 22, 0, 4]);
});
test('operator preserves both branches across rewinds and reading archived logs', () => {
  const s = M.start.operator(),
    keys = {};
  const click = cabinet(A.get('operator'), s, keys);
  for (const key of '1551wwwww') keys[key]();
  const first = s.log.slice();
  assert.deepEqual(s.records[1], first);
  for (const key of 'uu561') keys[key]();
  assert.equal(s.log.length, 6);
  keys[6]();
  keys[1]();
  assert.equal(s.goal, 7);
  assert.deepEqual(s.records[1], first);
  assert.deepEqual(s.records[7], s.log);
  click('New shift');
  click('2 Pier · Jo');
  keys[4]();
  for (let i = 0; i < 6; i++) click('‹ Page');
  click('Read saved shift');
  keys[1]();
  keys[5]();
  keys.w();
  keys.u();
  keys.Escape();
  assert.deepEqual(s.log, [1]);
  assert.deepEqual(s.records[1], first);
});
test('operator every connection is uniquely addressable and appears in a reachable story', () => {
  const G = require('../arcade/packs/operator.js');
  assert.equal(new Set(G.wires.map((w) => w.from * 6 + w.to)).size, 22);
  const used = new Set();
  G.endings.forEach((_, i) => {
    const log = G.guideTo([], i);
    for (let j = 0; j < log.length; j++) {
      used.add(log[j]);
      const prefix = log.slice(0, j);
      const plan = G.guideTo(prefix, i);
      assert.equal(G.read(prefix.concat(plan)).end, i);
    }
  });
  assert.equal(used.size, 23);
});
test('operator invalid history is isolated and cannot unlock a phantom ending', () => {
  const s = M.start.operator();
  s.log = [0, 4, 0, 7];
  s.records[2] = Array(7).fill(7);
  cabinet(A.get('operator'), s);
  assert.deepEqual(s.log, [0, 4]);
  assert.deepEqual(s.records[2], []);
  assert.ok(!M.valid('operator', { ...s, goal: 10 }));
  assert.ok(!M.valid('operator', { ...s, log: [23] }));
  assert.ok(!M.valid('operator', { ...s, records: [[]] }));
});
test('freekick scores every challenge with the actual aim, bend, power and shot controls', () => {
  const G = require('../arcade/packs/freekick.js'),
    keys = {},
    frames = [],
    g = A.get('freekick');
  let s = M.start.freekick(),
    click = cabinet(g, s, keys, frames);
  const plans = [17134, 17063, 8844, 12409, 7929, 23778, 19383, 26301, 15490, 12761, 14820, 19509];
  for (const [i, n] of plans.entries()) {
    const { x, z, spin, power } = G.decode(n);
    const steps = (d, neg, pos) => {
      for (let j = 0; j < Math.abs(d); j++) keys[d < 0 ? neg : pos]();
    };
    steps(x, 'ArrowLeft', 'ArrowRight');
    steps(z - 6, 'ArrowDown', 'ArrowUp');
    steps(spin, 'a', 'd');
    steps(power - 1, 's', 'w');
    assert.equal(s.shots[i], n);
    click('Shoot');
    keys.w();
    keys.ArrowLeft();
    assert.equal(s.shots[i], n);
    for (let j = 0; j < 65; j++) frames[0](0.05);
    assert.equal(s.best[i], n);
    assert.equal(G.kick(G.pitches[i], n).stars, 3);
    s = JSON.parse(JSON.stringify(s));
    frames.length = 0;
    click = cabinet(g, s, keys, frames);
    keys.n();
  }
  assert.deepEqual(s.best, plans);
});
test('freekick drag aim, replay, near misses and interruptions retain the best shot', () => {
  const g = A.get('freekick'),
    G = require('../arcade/packs/freekick.js'),
    s = M.start.freekick(),
    surfaces = [],
    keys = {};
  const click = cabinet(g, s, keys, [], surfaces),
    board = surfaces[0];
  board.onpointerdown([360, 141]);
  board.onpointermove([526, 116]);
  board.onpointerup();
  board.onpointermove([220, 130]);
  click('Faster');
  click('Trace');
  click('←');
  click('→');
  click('↓');
  click('↑');
  click('Shoot');
  click('Skip flight');
  assert.equal(s.best[0], 17225);
  board.onpointerdown([628, 103]);
  keys.f();
  keys.f();
  const wide = s.shots[0];
  assert.equal(G.kick(G.pitches[0], wide).result, 'Wide');
  click('Best shot');
  keys.f();
  click('Return to aim');
  assert.equal(s.shots[0], wide);
  assert.equal(s.best[0], 17225);
  keys.n();
  keys.f();
  keys.p();
  assert.equal(s.best[1], -1);
});
test('freekick trajectories land at the marker, clear a jumping wall or hit a defender', () => {
  const G = require('../arcade/packs/freekick.js');
  assert.equal(G.kick(G.pitches[0], 10237).result, 'Saved');
  const block = G.kick(G.pitches[1], 10237);
  assert.equal(block.result, 'Wall');
  assert.equal(block.stop, block.w);
  const low = G.kick(G.pitches[5], 23778);
  assert.ok(low.under && low.pass.z + 0.1 <= low.rise);
  const lob = G.kick(G.pitches[9], 12761);
  assert.ok(lob.over && lob.pass.z >= 1.94 + lob.rise);
  for (const f of G.pitches)
    for (const n of [10237, 40, 22011, 24750]) {
      const shot = G.kick(f, n),
        cfg = G.decode(n);
      assert.ok(Math.abs(shot.at(1).z - cfg.z / 5) < 1e-8);
      assert.ok(Math.abs(shot.at(1).x - cfg.x / 5) < 1e-8);
      assert.equal(shot.at(0).x, f.start);
    }
});
test('freekick coach can find a gold shot from both extremes on all twelve pitches', () => {
  const G = require('../arcade/packs/freekick.js');
  for (const f of G.pitches)
    for (const n of [0, 27539, 10237]) {
      const code = G.coach(f, n);
      assert.equal(G.kick(f, code).stars, 3);
      assert.equal(G.coach(f, code), code);
    }
});
test('freekick save bounds reject an invalid pitch, shot or missing record', () => {
  const s = M.start.freekick();
  assert.ok(!M.valid('freekick', { ...s, page: 12 }));
  s.shots[0] = 27540;
  assert.ok(!M.valid('freekick', s));
  s.shots[0] = 0;
  s.best.pop();
  assert.ok(!M.valid('freekick', s));
});
test('tethers completes fourteen unique minimum loops through letters and restores the active band', () => {
  const G = require('../arcade/packs/tethers.js'),
    keys = {},
    g = A.get('tethers');
  let s = M.start.tethers(),
    click = cabinet(g, s, keys);
  const routes = [
    'dbc',
    'abh',
    'dcgi',
    'cabg',
    'dcfjg',
    'cag hbi',
    'cdg iek',
    'iac ghkj',
    'ahkl bcig',
    'ebhg cli',
    'ablk mfgj',
    'abfd gemk',
    'aekj bfnm',
    'eabdh ifm',
  ];
  for (const [i, f] of G.sheets.entries()) {
    const all = G.plans(f);
    assert.equal(all[0].length, f.par);
    assert.equal(all.filter((sol) => sol.length === f.par).length, 1);
    for (const k of routes[i]) {
      keys[k]();
      if (k === ' ') {
        s = JSON.parse(JSON.stringify(s));
        click = cabinet(g, s, keys);
        assert.equal(s.active[i], 1);
      }
    }
    assert.equal(G.judge(f, G.unpack(f, s.best[i])).stars, 3, f.name);
    assert.equal(s.best[i], s.drafts[i].at(-1));
    keys.ArrowRight();
  }
  assert.equal(s.page, 0);
});
test('tethers one drag tightens a loop, cancelled drags and best view leave the draft intact', () => {
  const s = M.start.tethers(),
    surfaces = [],
    keys = {};
  const click = cabinet(A.get('tethers'), s, keys, [], surfaces),
    c = surfaces[0];
  click('A');
  click('C');
  click('D');
  assert.equal(s.best[0], 13);
  c.onpointerdown([85, 78]);
  c.onpointermove([171, 78]);
  c.onpointercancel();
  assert.equal(s.drafts[0].length, 3);
  c.onpointerdown([85, 78]);
  c.onpointermove([171, 78]);
  c.onpointerup([171, 78]);
  assert.equal(s.best[0], 14);
  click('Undo');
  click('Best loops');
  keys.a();
  keys.u();
  click('Back to draft');
  assert.equal(s.drafts[0].at(-1), 13);
  click('Clear');
  assert.equal(s.drafts[0].at(-1), 0);
  keys.u();
  assert.equal(s.drafts[0].at(-1), 13);
  assert.equal(s.best[0], 14);
});
test('tethers rejects sharing, redundant pegs, edge sparks and stars straddling a band', () => {
  const G = require('../arcade/packs/tethers.js'),
    f = G.sheets[1];
  assert.ok(!G.legal(G.sheets[5], 16385));
  assert.ok(!G.legal(f, 15));
  assert.ok(!G.legal(f, 1024));
  assert.deepEqual(G.hull([0, 3, 5, 7, 30]), [0, 5, 30]);
  const edge = G.loopInfo(
    {
      stars: [
        [0.5, 0.5],
        [2.5, 2.5],
      ],
      sparks: [[2.5, 2.5]],
    },
    [0, 5, 30],
  );
  assert.equal(edge.mask, 1);
  assert.equal(edge.red, 1);
  assert.equal(G.judge(f, [[0, 5, 30]]).stars, 0);
  const extra = { ...f, max: 4 };
  assert.equal(G.judge(extra, [[0, 4, 30, 7]]).stars, 0);
  assert.equal(G.adjust(f, [[0, 4, 30]], 0, 7), undefined);
});
test('tethers hints reverse a bad opening and recover the nearest gold fit without editing the input', () => {
  const G = require('../arcade/packs/tethers.js');
  for (const f of G.sheets) {
    let b = G.unpack(f, 1);
    for (let k = 0; k < 16; k++) {
      const original = JSON.stringify(b),
        step = G.suggest(f, b, true);
      assert.equal(JSON.stringify(b), original);
      if (!step) break;
      b = G.adjust(f, b, step.i, step.p);
      assert.ok(b);
    }
    assert.equal(G.judge(f, b).stars, 3);
  }
});
test('tethers bounds history, removes impossible boards and keeps earlier medals', () => {
  const s = M.start.tethers(),
    keys = {};
  s.drafts[0] = [14, 99999];
  s.best[0] = 14;
  cabinet(A.get('tethers'), s, keys);
  assert.deepEqual(s.drafts[0], [14]);
  for (let j = 0; j < 150; j++) keys.b();
  assert.equal(s.drafts[0].length, 128);
  assert.equal(s.best[0], 14);
  assert.equal(M.valid('tethers', { ...s, page: 14 }), false);
  s.drafts[1] = [-1];
  assert.equal(M.valid('tethers', s), false);
});
test('burrow clears all ten fixed contracts with drill and brace controls across a suspended roll', () => {
  const G = require('../arcade/packs/burrow.js'),
    g = A.get('burrow'),
    keys = {},
    frames = [];
  let s = M.start.burrow(),
    click = cabinet(g, s, keys, frames);
  const routes = [
    '707071672706747170670706706',
    '7072707267272717267571672717074672746',
    '7271716757167071671736716',
    '7172707167270717067171672756',
    '75673726717067070670706',
    '71717467170716727067270716',
    '7272706707267167267271736',
    '7072671726717070675716',
    '74727167170726737070671736',
    '707067270672706736',
  ];
  for (const [i, route] of routes.entries()) {
    const f = G.fields[i];
    for (const [j, v] of [...route].entries()) {
      const k = Number(v);
      keys[k === 7 ? 'r' : k === 6 ? 'b' : k + 1]();
      if (j === 0) {
        frames[0](0.05);
        s = JSON.parse(JSON.stringify(s));
        frames.length = 0;
        click = cabinet(g, s, keys, frames);
        click('Foreman');
      }
    }
    assert.deepEqual(s.rows[i], Array.from(route, Number));
    assert.ok(s.high[i] >= f.target, f.name);
    click('Ledger');
    click('Close ledger');
    const value = s.high[i];
    click('Retry contract');
    assert.equal(s.high[i], value);
    keys.n();
  }
  assert.equal(s.page, 0);
});
test('burrow fair dice odds agree with independent enumeration of ordered triples and brace rescues', () => {
  const G = require('../arcade/packs/burrow.js');
  const f = G.fields[0],
    r = G.replay(f, 104, Array.from('7070717270', Number)).state;
  let bust = 0,
    rescue = 0;
  for (let a = 1; a <= 6; a++)
    for (let b = 1; b <= 6; b++)
      for (let c = 1; c <= 6; c++) {
        const open = (x) => {
          const j = a + b + c - x - 2;
          return r.work[j] ? f.depth[j] - r.work[j] : 0;
        };
        if ([a, b, c].some((d) => open(d) * 2 >= d)) continue;
        if ([a, b, c].some((d) => open(d))) rescue++;
        else bust++;
      }
  assert.deepEqual({ bust, rescue }, { bust: 56, rescue: 40 });
  assert.deepEqual(G.odds(f, r), { bust, rescue });
  assert.deepEqual(G.odds(f, { ...r, brace: false }), { bust: 96, rescue: 0 });
});
test('burrow bust costs only unbanked points, restores rigs and prevents a second brace', () => {
  const G = require('../arcade/packs/burrow.js'),
    f = G.fields[0];
  const r = G.replay(f, 104, Array.from('707071727074707', Number)).state;
  assert.equal(r.lost, 30);
  assert.equal(r.shift, 1);
  assert.equal(r.haul, 0);
  assert.equal(r.brace, true);
  assert.ok(r.work.every((n) => n === 0));
  let now = G.replay(f, 104, [7, 0, 6]).state;
  assert.equal(now.total, 2);
  while (now.shift === 1) {
    const k = now.pending === undefined ? 7 : G.advice(f, now);
    now = G.step(f, now, 104, k);
  }
  assert.equal(now.total, 2);
  assert.equal(now.done[4], 2);
  const used = G.replay(f, 104, [7, 3, 7]).state;
  assert.equal(used.brace, false);
  assert.ok(G.moves(f, used, used.pending).every((m) => m.key < 3));
  assert.equal(G.step(f, used, 104, 6), undefined);
});
test('burrow shuffled mines keep independent rolls and enforce no undo', () => {
  const g = A.get('burrow'),
    s = M.start.burrow(),
    keys = {},
    surfaces = [];
  const click = cabinet(g, s, keys, [], surfaces);
  click('Roll dice');
  keys[1]();
  click('Bank 2');
  click('Shuffled play');
  keys.r();
  keys.u();
  assert.ok(s.seeds[0] > 0);
  assert.deepEqual(s.rows[10], [7]);
  surfaces[0].onpointerdown([280, 185]);
  keys.m();
  assert.deepEqual(s.rows[0], [7, 0, 6]);
  click('Undo');
  assert.deepEqual(s.rows[0], [7, 0]);
  assert.ok(!M.valid('burrow', { ...s, wild: 1 }));
  s.rows[0].push(8);
  assert.ok(!M.valid('burrow', s));
});
test('burrow 1200 shuffled expeditions obey the rig and depth limits and end in finite shifts', () => {
  const G = require('../arcade/packs/burrow.js');
  for (const f of G.fields)
    for (let seed = 1; seed <= 120; seed++) {
      let r = G.initial(),
        n = 0;
      while (r.shift < f.shifts) {
        assert.ok(n++ < 1024);
        const k =
          r.pending === undefined
            ? r.haul && (seed + n) % 5 === 0
              ? 6
              : 7
            : G.moves(f, r, r.pending)[0].key;
        r = G.step(f, r, seed, k);
        assert.ok(r.work.filter(Boolean).length <= f.slots);
        assert.ok(r.work.every((v, j) => v + r.done[j] <= f.depth[j]));
      }
      assert.ok(r.total <= 255);
    }
});
test('whaleway all twelve gold migrations play through direction controls with restored currents', () => {
  const G = require('../arcade/packs/whaleway.js'),
    g = A.get('whaleway'),
    keys = {},
    frames = [];
  let s = M.start.whaleway(),
    click = cabinet(g, s, keys, frames);
  const routes = [
    '2001',
    '3210',
    '022103',
    '330200',
    '330040',
    '241004',
    '33204300',
    '34034000',
    '32102000',
    '10010203',
    '11422000',
    '13420300',
  ];
  for (const [i, f] of G.bays.entries()) {
    const plan = Array.from(routes[i], Number);
    const gold = G.solve(f).filter((a) => a.food === 3 && G.used(a.plan) <= f.par);
    assert.deepEqual(
      gold.map((a) => a.plan),
      [plan],
    );
    for (const [j, n] of plan.entries())
      if (n) {
        keys[String.fromCharCode(97 + j)]();
        keys[['Backspace', 'ArrowRight', 'ArrowDown', 'ArrowLeft', 'ArrowUp'][n]]();
      }
    assert.equal(s.logs[i].at(-1), G.pack(plan));
    frames.length = 0;
    s = JSON.parse(JSON.stringify(s));
    click = cabinet(g, s, keys, frames);
    click('Trace');
    click('Step');
    click('Step back');
    click('Sail');
    for (let j = 0; j < 100; j++) frames[0](0.08);
    assert.equal(s.best[i], G.pack(plan));
    assert.equal(G.stars(f, plan, G.sail(f, plan)), 3);
    keys.n();
  }
});
test('whaleway eddies update once per visitor after simultaneous departures', () => {
  const G = require('../arcade/packs/whaleway.js'),
    f = G.bays[6];
  const r = G.sail(f, G.unpack(f, 11943));
  assert.deepEqual(
    r.frames[7].pod.map((w) => w.p),
    [16, 16],
  );
  assert.equal(r.frames[7].eddies[0], 1);
  assert.deepEqual(
    r.frames[8].pod.map((w) => w.p),
    [24, 24],
  );
  assert.equal(r.frames[8].eddies[0], 3);
  assert.equal(r.home, 2);
});
test('whaleway swipe, cancel, rewind and best voyage review preserve an unfinished draft', () => {
  const g = A.get('whaleway'),
    s = M.start.whaleway(),
    keys = {},
    frames = [],
    surfaces = [];
  const click = cabinet(g, s, keys, frames, surfaces),
    c = surfaces[0];
  c.onpointerdown([288, 81]);
  c.onpointercancel();
  c.onpointerup([288, 154]);
  assert.deepEqual(s.logs[0], []);
  c.onpointerdown([288, 81]);
  c.onpointerup([288, 154]);
  c.onpointerdown([288, 481]);
  c.onpointerup([361, 481]);
  assert.deepEqual(s.logs[0], [2, 127]);
  keys.s();
  frames[0](0.08);
  click('Pause');
  for (let j = 0; j < 12; j++) frames[0](0.08);
  assert.equal(s.best[0], -1);
  for (let j = 0; j < 11; j++) click('Step');
  assert.equal(s.best[0], 127);
  click('Undo');
  click('Best voyage');
  keys.a();
  keys.ArrowRight();
  keys.u();
  for (let j = 0; j < 100; j++) frames[0](0.08);
  click('Back to draft');
  assert.deepEqual(s.logs[0], [2]);
  assert.equal(s.best[0], 127);
});
test('whaleway awards optional fish, detects repeated paths and prevents edge wrapping', () => {
  const G = require('../arcade/packs/whaleway.js'),
    f = G.bays[0];
  for (const [row, n] of [
    ['0000', 0],
    ['0200', 1],
    ['2021', 2],
    ['2001', 3],
  ]) {
    const plan = Array.from(row, Number);
    assert.equal(G.stars(f, plan, G.sail(f, plan)), n);
  }
  assert.equal(G.sail(f, [3, 0, 0, 0]).end, 'Reef');
  assert.equal(G.sail(f, [1, 3, 0, 0]).end, 'Loop');
  assert.equal(G.move(7, 0), -1);
  assert.equal(G.move(8, 2), -1);
});
test('whaleway hints free a wasted arrow before painting a gold current', () => {
  const G = require('../arcade/packs/whaleway.js'),
    s = M.start.whaleway(),
    keys = {};
  cabinet(A.get('whaleway'), s, keys);
  for (const k of 'abc') {
    keys[k]();
    keys.ArrowRight();
  }
  keys.d();
  keys.ArrowRight();
  assert.equal(s.logs[0].length, 3);
  const f = G.bays[0],
    plan = G.unpack(f, s.logs[0].at(-1));
  assert.deepEqual(G.guideTo(f, plan), { i: 1, d: 0 });
  keys.i();
  keys.Backspace();
  assert.deepEqual(G.unpack(f, s.logs[0].at(-1)), [1, 0, 1, 0]);
  s.logs[0].push(625);
  assert.equal(M.valid('whaleway', s), false);
});
test('afterglow all sixteen drawings earn gold via pointer controls after the glow fades', () => {
  const G = require('../arcade/packs/afterglow.js'),
    s = M.start.afterglow(),
    keys = {},
    frames = [],
    surfaces = [];
  const click = cabinet(A.get('afterglow'), s, keys, frames, surfaces),
    canvas = surfaces[0];
  for (const [i, f] of G.cards.entries()) {
    click('Study');
    canvas.onpointerdown([70, 98]);
    assert.equal(s.pages[i].length, 1);
    for (let k = 0; k <= f.duration * 20; k++) frames[0](0.05);
    for (const [x, y] of f.points.slice(1)) {
      canvas.onpointerdown([x + 24, y + 68]);
      canvas.onpointerup([x + 24, y + 68]);
    }
    click('Check');
    assert.equal(G.badges(G.grade(f, s.best[i].map(G.decode)).value), 3, f.name);
    click('Ink only');
    click('Compare');
    click('Best ink');
    for (let k = 0; k < 42; k++) frames[0](0.08);
    click('Return to draft');
    click('Next card');
  }
  assert.equal(s.page, 0);
});
test('afterglow grade is stable across sampling rates, penalizes shortcuts and keeps direction', () => {
  const G = require('../arcade/packs/afterglow.js');
  for (const f of G.cards) {
    const p = f.points,
      dense = G.sample(p, 320);
    assert.equal(G.grade(f, p).value, 100);
    assert.ok(G.grade(f, dense).value >= 95);
    assert.ok(
      G.grade(
        f,
        p.flatMap((a) => [a, a, a]),
      ).value >= 99,
    );
    assert.ok(G.grade(f, p.slice().reverse()).value < 50);
    assert.ok(G.grade(f, [p[0], p.at(-1)]).value < 50);
    assert.equal(G.grade(f, [p[0], p[0]]).value, 0);
  }
  assert.deepEqual([49, 50, 67, 68, 84, 85].map(G.badges), [0, 1, 1, 2, 2, 3]);
});
test('afterglow drag undo, canceled strokes, keyboard steps and reload preserve the right draft', () => {
  const G = require('../arcade/packs/afterglow.js'),
    g = A.get('afterglow'),
    s = M.start.afterglow(),
    keys = {},
    surfaces = [];
  const click = cabinet(g, s, keys, [], surfaces),
    c = surfaces[0];
  click('Study');
  click('Draw now');
  c.onpointerdown([72, 380]);
  c.onpointermove([216, 164]);
  c.onpointerup([312, 308]);
  assert.deepEqual(s.pages[0], [180072, 55584, 138768]);
  click('Undo');
  assert.deepEqual(s.pages[0], [180072]);
  keys.ArrowRight();
  keys.f();
  keys.ArrowUp();
  assert.deepEqual(G.decode(s.pages[0].at(-1)), [72, 306]);
  c.onpointerdown([80, 125]);
  c.onpointermove([190, -8]);
  c.onpointercancel();
  assert.deepEqual(G.decode(s.pages[0].at(-1)), [166, 0]);
  const copy = JSON.parse(JSON.stringify(s));
  cabinet(g, copy, keys);
  keys.u();
  assert.deepEqual(copy.pages[0], s.pages[0].slice(0, -1));
});
test('afterglow practice records stay separate from memory and a worse attempt leaves the record alone', () => {
  const s = M.start.afterglow(),
    keys = {},
    surfaces = [];
  const click = cabinet(A.get('afterglow'), s, keys, [], surfaces),
    c = surfaces[0];
  keys.m();
  c.onpointerdown([216, 164]);
  c.onpointermove([312, 308]);
  c.onpointermove([408, 212]);
  c.onpointerup([552, 380]);
  keys.c();
  const record = [180072, 55584, 138768, 83472, 180552];
  assert.deepEqual(s.best[16], record);
  keys.d();
  click('Clear');
  c.onpointerdown([144, 220]);
  c.onpointerup([551, 381]);
  keys.c();
  keys.b();
  keys.m();
  assert.deepEqual(s.best[16], record);
  assert.equal(s.best[0].length, 0);
  assert.deepEqual(s.pages[0], [180072]);
});
test('afterglow long strokes resample to a bounded save without moving endpoints', () => {
  const s = M.start.afterglow(),
    keys = {},
    surfaces = [];
  cabinet(A.get('afterglow'), s, keys, [], surfaces);
  keys.m();
  const c = surfaces[0];
  c.onpointerdown([72, 380]);
  for (let i = 0; i < 805; i++) c.onpointermove([24 + (i % 144) * 4, 120 + (i % 28) * 6]);
  c.onpointerup([700, 900]);
  assert.ok(s.pages[16].length <= 768);
  assert.equal(s.pages[16][0], 180072);
  assert.equal(s.pages[16].at(-1), 222144);
  s.pages[16].push(222145);
  assert.equal(M.valid('afterglow', s), false);
});
test('poise fourteen sculptures reach level through the controls and replay the minimum swap count', () => {
  const G = require('../arcade/packs/poise.js'),
    g = A.get('poise'),
    keys = {},
    frames = [];
  let s = M.start.poise(),
    click = cabinet(g, s, keys, frames);
  const routes = [
    'cd',
    'accd',
    'adce',
    'aecede',
    'adbfcedfef',
    'abbddfef',
    'aebecedeef',
    'acbccfdf',
    'aebgcedgeffg',
    'abbccfdgfg',
    'adbgcgdfegfg',
    'agbecddeegfg',
    'abbgchdeeffhgh',
    'bgchdfehfhgh',
  ];
  for (const [j, f] of G.rigs.entries()) {
    const sol = G.solutions(f);
    assert.equal(sol.length, 1);
    assert.equal(G.repair(f, f.start, sol[0]).length, f.par);
    for (const [k, key] of [...routes[j]].entries()) {
      keys[key]();
      frames[0](0.08);
      if (k === 1) {
        s = JSON.parse(JSON.stringify(s));
        frames.length = 0;
        click = cabinet(g, s, keys, frames);
      }
    }
    assert.equal(s.best[j], f.par, f.name);
    assert.deepEqual(G.replay(f, s.records[j]).row, sol[0]);
    click('Best swaps');
    for (let k = 0; k < f.par; k++) click('Step');
    click('Back to draft');
    click('Next mobile');
  }
  assert.equal(s.page, 0);
});
test('poise independent permutation check counts solutions and minimum swaps using cycle lengths', () => {
  const G = require('../arcade/packs/poise.js');
  for (const f of G.rigs) {
    const idx = f.start.map((_, i) => i),
      ok = [];
    function enumerate(j) {
      if (j === idx.length) {
        const weights = idx.map((i) => f.start[i]),
          n = f.bars[0].length;
        const a = weights.slice(0, n),
          b = weights.slice(n);
        const mass = (row) => row.reduce((x, y) => x + y);
        if (mass(a) * f.top[0] !== mass(b) * f.top[1] + f.trim) return;
        if (f.bars.some((arm, i) => arm.reduce((t, v, k) => t + v * (i ? b : a)[k], 0))) return;
        const seen = new Set();
        let cycles = 0;
        for (let k = 0; k < idx.length; k++) {
          if (seen.has(k)) continue;
          cycles++;
          let l = k;
          while (!seen.has(l)) {
            seen.add(l);
            l = idx[l];
          }
        }
        ok.push(idx.length - cycles);
        return;
      }
      for (let k = j; k < idx.length; k++) {
        if (k !== j && (f.fixed.includes(j) || f.fixed.includes(k))) continue;
        [idx[k], idx[j]] = [idx[j], idx[k]];
        enumerate(j + 1);
        [idx[k], idx[j]] = [idx[j], idx[k]];
      }
    }
    enumerate(0);
    assert.deepEqual(ok, [f.par], f.name);
  }
});
test('poise canceled drags, previews, replays and undo do not overwrite the draft or best', () => {
  const s = M.start.poise(),
    surfaces = [],
    keys = {};
  const click = cabinet(A.get('poise'), s, keys, [], surfaces),
    c = surfaces[0];
  c.onpointerdown([414, 352]);
  c.onpointermove([609, 320]);
  c.onpointercancel();
  assert.deepEqual(s.logs[0], []);
  c.onpointerdown([414, 352]);
  c.onpointermove([609, 320]);
  c.onpointerup([609, 320]);
  assert.deepEqual(s.logs[0], [19]);
  assert.equal(s.best[0], 1);
  click('Show math');
  click('Undo');
  click('Hint');
  click('Best swaps');
  keys.a();
  keys.b();
  keys.u();
  keys.ArrowRight();
  keys.v();
  assert.deepEqual(s.logs[0], []);
  assert.deepEqual(s.records[0], [19]);
});
test('poise pinned ornaments, trim and damaged records are handled safely', () => {
  const G = require('../arcade/packs/poise.js'),
    f = G.rigs[13],
    s = M.start.poise(),
    keys = {};
  assert.deepEqual(
    G.balance(f, f.start).map((b) => b.delta),
    [-16, -4, 54],
  );
  s.page = 13;
  s.best[13] = 1;
  s.records[13] = [1];
  s.logs[13] = [14, 1];
  cabinet(A.get('poise'), s, keys);
  assert.equal(s.best[13], 0);
  assert.deepEqual(s.logs[13], [14]);
  keys.a();
  keys.b();
  assert.deepEqual(s.logs[13], [14]);
  s.logs[13].push(64);
  assert.equal(M.valid('poise', s), false);
});
test('poise late finishes allow a new gold score and keep the shortest replay', () => {
  const s = M.start.poise(),
    keys = {};
  cabinet(A.get('poise'), s, keys);
  for (const key of 'ababababcd') keys[key]();
  assert.equal(s.best[0], 5);
  keys.r();
  keys.c();
  keys.d();
  assert.equal(s.best[0], 1);
  assert.deepEqual(s.records[0], [19]);
});
test('roots all ten solo gardens have winning moves through the keyboard, including after restore', () => {
  const G = require('../arcade/packs/roots.js'),
    paths = [
      '3541102043',
      '4424001143',
      '4541022414',
      '2033350420',
      '4231205514',
      '1021043353',
      '4013511143',
      '1340115154',
      '3254542000',
      '2135451411',
    ];
  let s = M.start.roots(),
    k = {};
  cabinet(A.get('roots'), s, k);
  for (const [i, line] of paths.entries()) {
    for (const [j, c] of [...line].entries()) {
      if (j === 4) {
        s = JSON.parse(JSON.stringify(s));
        cabinet(A.get('roots'), s, k);
      }
      k[Number(c) + 1]();
      k.g();
    }
    const { r, history } = G.replay(G.boards[i], s.logs[i]);
    assert.equal(r.turn, -1);
    assert.equal(history.length, s.logs[i].length);
    assert.ok(r.scores[0] > r.scores[1]);
    assert.equal(s.wins[i], 1);
    k.n();
  }
  assert.equal(s.page, 0);
  assert.equal(
    s.wins.reduce((a, b) => a + b),
    10,
  );
});
test('roots selecting, previewing and cancelling do not spend a turn, review cannot edit a match', () => {
  const s = M.start.roots(),
    k = {},
    surfaces = [];
  const click = cabinet(A.get('roots'), s, k, [], surfaces),
    tap = surfaces[0].onpointerdown;
  tap([420, 479]);
  tap([340, 399]);
  click('Replies');
  k.Escape();
  k.g();
  assert.deepEqual(s.logs[0], []);
  tap([340, 399]);
  k.g();
  assert.equal(s.logs[0][0], 3);
  for (let i = 1; i < 10; i++) {
    k.h();
    k.g();
  }
  assert.equal(s.wins[0], 1);
  const log = s.logs[0].slice();
  k.v();
  k.ArrowRight();
  k.ArrowLeft();
  k.u();
  k.r();
  k.h();
  k.g();
  assert.deepEqual(s.logs[0], log);
  k.v();
  k.u();
  assert.ok(s.logs[0].length < log.length);
  k.r();
  assert.equal(s.wins[0], 1);
  assert.equal(s.logs[0].length, 0);
});
test('roots spring grants one extra move and undo unwinds the whole rival response', () => {
  const s = M.start.roots(),
    k = {};
  s.page = 3;
  cabinet(A.get('roots'), s, k);
  k[3]();
  k.g();
  assert.deepEqual(s.logs[3], [2]);
  k[1]();
  k.g();
  assert.ok(s.logs[3].length >= 4);
  k.u();
  assert.deepEqual(s.logs[3], [2]);
  k.u();
  assert.deepEqual(s.logs[3], []);
});
test('roots local players have a separate match without solo credit', () => {
  const G = require('../arcade/packs/roots.js'),
    s = M.start.roots(),
    k = {};
  cabinet(A.get('roots'), s, k);
  k.m();
  for (const code of '3541102043') {
    k[Number(code) + 1]();
    k.g();
    let r = G.replay(G.boards[0], s.logs[10]).r;
    while (r.turn === 1) {
      const a = G.rival(G.boards[0], r);
      k[a.code - 5]();
      k.g();
      r = G.play(G.boards[0], r, a);
    }
  }
  const result = G.replay(G.boards[0], s.logs[10]).r;
  assert.equal(result.turn, -1);
  assert.ok(result.scores[0] > result.scores[1]);
  assert.equal(s.wins[0], 0);
  const n = s.logs[10].length;
  k.u();
  assert.equal(s.logs[10].length, n - 1);
  k.m();
  assert.deepEqual(s.logs[0], []);
});
test('roots every move stays inside the bed and consumes new soil, invalid logs are bounded', () => {
  const G = require('../arcade/packs/roots.js');
  for (const f of G.boards)
    for (let seed = 0; seed < 50; seed++) {
      let r = G.start(),
        occupied = new Set(r.tips);
      while (r.turn >= 0) {
        const moves = G.options(f, r);
        for (const a of moves) {
          assert.ok(Math.abs((a.p % 6) - (a.q % 6)) <= 1);
          assert.ok(!occupied.has(a.q));
          assert.notEqual(f.cells[a.q], '#');
        }
        const m = moves[(seed * 13 + r.ply * 7) % moves.length];
        occupied.add(m.q);
        r = G.play(f, r, m);
        assert.ok(r.ply <= 20);
      }
    }
  const s = M.start.roots();
  s.logs[0] = [6, 7];
  cabinet(A.get('roots'), s);
  assert.deepEqual(s.logs[0], []);
  s.logs[0] = Array(21).fill(1);
  assert.equal(M.valid('roots', s), false);
});
function rinkClock(t) {
  let pending;
  window.setTimeout = (fn, ms) => (pending = { fn, ms });
  window.clearTimeout = () => {
    pending = null;
  };
  t.after(() => {
    delete window.setTimeout;
    delete window.clearTimeout;
  });
  return (seconds) => {
    if (!pending) return;
    assert.equal(pending.ms, seconds * 1000);
    const { fn } = pending;
    pending = null;
    fn();
  };
}
test('skates all ten gold lines work at both speeds and survive a paused reload', (t) => {
  const beat = rinkClock(t);
  const G = require('../arcade/packs/skates.js'),
    routes = [
      '00000000111122222222',
      '000110033222211221100000000003322330',
      '0002622222233300000000001112222222222',
      '003330000002111111223332333221111112000000000333',
      '03331011111233300003315000033312112221131732000011013303',
      '001000011223322333000000111111222222333000000300',
      '0332000300332222122322221111110000000000',
      '003001300332213112211112233300300001111202204733300330021101111377',
      '232222330011110011003332233300111100113733003322112212212211223300403001000011',
      '0300033001112203000313300261522222233220415211112003300003010110023303',
    ];
  let s = M.start.skates(),
    k = {},
    frames = [];
  cabinet(A.get('skates'), s, k, frames);
  for (let pace = 1; pace <= 2; pace++) {
    const dt = pace === 1 ? 0.48 : 0.26;
    for (const [i, path] of routes.entries()) {
      const slot = pace * 10 + i;
      const f = G.fields[i];
      assert.equal(f.cells.length, 77);
      assert.equal(path.length, G.par[i]);
      for (const [j, c] of [...path].entries()) {
        if (j === 9) {
          s = JSON.parse(JSON.stringify(s));
          cabinet(A.get('skates'), s, k, frames);
          window.clearTimeout();
          frames.at(-1)(dt);
          assert.equal(s.logs[slot].length, j);
        }
        if (+c >= 4) k.x();
        k['dsaw'[+c % 4]]();
        beat(dt);
        assert.equal(s.logs[slot][j], +c);
      }
      assert.equal(G.replay(f, s.logs[slot]).end, 'win');
      assert.deepEqual(s.best[slot - 10], s.logs[slot]);
      k.r();
      assert.equal(s.logs[slot].length, 0);
      k.b();
      for (let t = 0; t < path.length + 2; t++) beat(0.29);
      assert.equal(s.logs[slot].length, 0);
      assert.equal(s.best[slot - 10].length, path.length);
      k.n();
    }
    k.t();
  }
  assert.equal(s.best.filter((a) => a.length).length, 20);
});
test('skates collecting a later gate first never opens the exit, crossing a shadow costs a charge', () => {
  const G = require('../arcade/packs/skates.js'),
    f = G.fields[0];
  assert.equal(G.replay(f, [1, 1, 1, 1]).hits, 0);
  assert.equal(G.replay(f, [0, 0, 0, 2, 2, 2]).end, 'tag');
  const rink = G.fields[2];
  const crossing = G.replay(rink, [0, 0, 0, 2, 2]);
  assert.equal(crossing.end, 'tag');
  const clear = G.replay(rink, [0, 0, 0, 2, 6]);
  assert.equal(clear.end, '');
  assert.equal(clear.charge, 0);
  const swap = { ...f, delays: [3] };
  assert.equal(G.replay(swap, [0, 0, 2, 2]).end, 'tag');
  const bonus = G.fields[4];
  assert.equal(G.replay(bonus, [0, 0, 2, 4]).charge, 0);
});
test('skates walls still advance the shadows, borders never wrap and skating ends at 120 beats', () => {
  const G = require('../arcade/packs/skates.js'),
    f = G.fields[0];
  assert.equal(G.dest(f, 10, 0), 10);
  assert.equal(G.dest(f, 11, 2), 11);
  assert.equal(G.replay(f, Array(10).fill(2)).end, 'tag');
  const log = Array.from({ length: 121 }, (_, i) => [0, 1, 2, 3][Math.floor((i % 28) / 7)]);
  assert.equal(G.replay({ ...f, delays: [] }, log).end, 'time');
  assert.equal(G.replay({ ...f, delays: [] }, log).trail.length, 121);
  const s = M.start.skates();
  s.logs[0] = log;
  assert.equal(M.valid('skates', s), false);
  s.logs[0] = [8];
  assert.equal(M.valid('skates', s), false);
});
test('skates swipe, pause and queued turns coexist with separate untimed practice saves', (t) => {
  const s = M.start.skates(),
    k = {},
    frames = [],
    surfaces = [];
  cabinet(A.get('skates'), s, k, frames, surfaces);
  const c = surfaces[0],
    frame = rinkClock(t);
  c.onpointerdown([120, 130]);
  c.onpointerup([200, 130]);
  frame(0.48);
  k.s();
  k.a();
  k.w();
  frame(0.48);
  frame(0.48);
  assert.deepEqual(s.logs[10], [0, 1, 2]);
  k.p();
  frame(0.48);
  assert.equal(s.logs[10].length, 3);
  k.t();
  k.t();
  assert.equal(s.speed, 0);
  k.w();
  k.u();
  assert.deepEqual(s.logs[0], []);
  for (const d of 'ddddddddssssaaaaaaaa') k[d]();
  assert.equal(s.logs[0].length, 20);
  assert.ok(s.best.every((a) => !a.length));
  k.t();
  frame(0.48);
  assert.equal(s.logs[10].length, 3);
  k.p();
  frame(0.48);
  assert.equal(s.logs[10].length, 4);
});
test('strata all fourteen cliffs have exactly one reconstruction even if cards can be skipped', () => {
  const G = require('../arcade/packs/strata.js');
  const codes = [
    '321',
    '231',
    '4231',
    '4213',
    '45321',
    '45123',
    '43512',
    '543162',
    '413625',
    '245613',
    '3724615',
    '5473162',
    '5623174',
    '52147863',
  ];
  for (const [i, f] of G.cliffs.entries()) {
    const answers = [];
    function check(row, left, path) {
      if (G.match(row, f.goal)) answers.push(path);
      for (const j of left) {
        const next = G.apply(row, f.deck[j]);
        if (next)
          check(
            next,
            left.filter((k) => k !== j),
            path + (j + 1),
          );
      }
    }
    check(f.start, [...f.deck.keys()], '');
    assert.deepEqual(answers, [codes[i]], f.name);
    assert.deepEqual(G.solve(f, f.start, 0, 2), [[...codes[i]].map((v) => v - 1)]);
  }
});
test('strata keyboard earns every star after reloads, previews do not commit and review is reversible', () => {
  const codes = [
    '321',
    '231',
    '4231',
    '4213',
    '45321',
    '45123',
    '43512',
    '543162',
    '413625',
    '245613',
    '3724615',
    '5473162',
    '5623174',
    '52147863',
  ];
  let s = M.start.strata(),
    k = {};
  cabinet(A.get('strata'), s, k);
  for (const [i, line] of codes.entries()) {
    for (const [j, key] of [...line].entries()) {
      if (j === 2) {
        s = JSON.parse(JSON.stringify(s));
        cabinet(A.get('strata'), s, k);
      }
      k[key]();
      assert.equal(s.paths[i].length, j);
      k.g();
    }
    assert.equal(s.medals[i], 2);
    k.v();
    k.ArrowRight();
    k.r();
    k.g();
    k.u();
    k.v();
    assert.deepEqual(
      s.paths[i],
      [...line].map((n) => n - 1),
    );
    k.n();
  }
  assert.equal(s.page, 0);
  assert.equal(
    s.medals.reduce((a, b) => a + b),
    28,
  );
});
test('strata hints find the first divergence, and a new attempt can improve the record', () => {
  const s = M.start.strata(),
    k = {},
    surfaces = [];
  let click = cabinet(A.get('strata'), s, k, [], surfaces);
  click('3 · Lime 4–6');
  click('Apply');
  k[1]();
  k[1]();
  k.h();
  assert.deepEqual(s.paths[0], [2, 0]);
  k.k();
  assert.deepEqual(s.paths[0], [2]);
  k.h();
  k.g();
  k.h();
  k.g();
  assert.equal(s.medals[0], 1);
  k.r();
  for (const n of '321') {
    k[n]();
    k.g();
  }
  assert.equal(s.medals[0], 2);
  const tap = surfaces.at(-1).onpointerdown;
  tap([502, 200]);
  tap([385, 378]);
  k.k();
  assert.deepEqual(s.paths[0], [2, 1]);
  assert.equal(s.medals[0], 2);
  k.n();
  k.p();
  assert.equal(s.paths[0].length, 2);
});
test('strata surface erosion and basal subsidence act on opposite ends and flooding never cuts into peaks', () => {
  const G = require('../arcade/packs/strata.js'),
    row = ['BSC', 'B', 'S', 'L', 'AAA', '', 'CSCSCS'];
  const apply = (op) => G.apply(row, G.event(op));
  assert.deepEqual(apply('E01').slice(0, 2), ['BS', '']);
  assert.deepEqual(apply('D01').slice(0, 2), ['SC', '']);
  assert.deepEqual(apply('U01').slice(0, 2), ['BBSC', 'BB']);
  assert.deepEqual(apply('F2'), ['BSC', 'BF', 'SF', 'LF', 'AAA', 'FF', 'CSCSCS']);
  assert.equal(apply('S06'), null);
  assert.equal(G.apply(Array(7).fill(''), G.event('E06')), null);
  const s = M.start.strata();
  s.paths[0] = [7];
  cabinet(A.get('strata'), s);
  assert.deepEqual(s.paths[0], []);
  s.paths[0] = [1, 1];
  assert.equal(M.valid('strata', s), false);
});
test('boomerang every bay can earn gold through the dials, with the plan saved before launch', () => {
  const G = require('../arcade/packs/boomerang.js'),
    throws = [
      [0, 5, 4, 4, 4],
      [0, 3, 4, 4, 4],
      [6, 4, 4, 4, 4],
      [2, 8, 5, 3, 4],
      [6, 6, 4, 1, 6],
      [4, 9, 4, 2, 7],
      [1, 6, 1, 8, 1],
      [1, 9, 2, 4, 8],
      [2, 7, 5, 8, 0],
      [3, 9, 4, 3, 6],
      [0, 8, 8, 6, 0],
      [5, 8, 0, 8, 4],
    ];
  let s = M.start.boomerang(),
    k = {},
    frames = [];
  cabinet(A.get('boomerang'), s, k, frames);
  for (const [i, a] of throws.entries()) {
    const f = G.bays[i];
    assert.equal(G.judge(f, G.initial()).points, 0);
    for (let j = 0; j < f.open; j++) {
      k[j + 1]();
      const delta = a[j] - s.plans[i][j];
      for (let n = 0; n < Math.abs(delta); n++) k[delta < 0 ? 'ArrowLeft' : 'ArrowRight']();
    }
    s = JSON.parse(JSON.stringify(s));
    cabinet(A.get('boomerang'), s, k, frames);
    assert.deepEqual(s.plans[i], a);
    assert.equal(s.points[i], 0);
    k.g();
    k.ArrowLeft();
    k.r();
    for (let j = 0; j < 26; j++) frames.at(-1)(0.08);
    assert.equal(G.stars(s.points[i]), 3);
    assert.deepEqual(s.best[i], a);
    const record = s.points[i];
    k.r();
    k.v();
    k.b();
    k.g();
    assert.deepEqual(s.plans[i], G.initial());
    k.g();
    k.g();
    assert.equal(s.points[i], record);
    k.l();
    assert.deepEqual(s.plans[i], a);
    k.n();
  }
  assert.equal(
    s.points.map(G.stars).reduce((a, b) => a + b),
    36,
  );
});
test('boomerang catches alone and rings alone earn nothing, rocks and shoreline stop the throw', () => {
  const G = require('../arcade/packs/boomerang.js');
  for (const [i, a, reason] of [
    [0, [0, 0, 4, 4, 4], 'Missed a ring'],
    [0, [9, 11, 4, 4, 4], 'Out of bounds'],
    [1, [3, 0, 4, 4, 4], 'Hit a rock'],
    [4, [5, 8, 4, 4, 4], 'Out of reach'],
  ]) {
    const r = G.judge(G.bays[i], a);
    assert.equal(r.reason, reason);
    assert.equal(r.points, 0);
  }
  const f = { ...G.bays[8], rings: [[380, 408]] },
    run = G.judge(f, G.initial());
  assert.equal(run.count, 1);
  assert.equal(run.reason, 'Out of reach');
  assert.equal(run.points, 0);
  assert.deepEqual([0, 1, 74, 75, 89, 90, 100].map(G.stars), [0, 1, 1, 2, 2, 3, 3]);
});
test('boomerang bend changes only affect their own and later segments and calm courses mirror correctly', () => {
  const G = require('../arcade/packs/boomerang.js'),
    a = G.initial(),
    f = G.bays[0],
    path = G.arc(f, a),
    other = G.arc({ ...f, left: false }, a);
  for (let i = 0; i < path.length; i++) {
    assert.ok(Math.abs(path[i][0] + other[i][0] - 760) < 1e-8);
    assert.equal(path[i][1], other[i][1]);
  }
  for (let j = 0; j < 3; j++) {
    const b = a.slice();
    b[j + 2]++;
    const p = G.arc(f, b);
    assert.deepEqual(p.slice(0, j * 60 + 1), path.slice(0, j * 60 + 1));
    assert.notDeepEqual(p[j * 60 + 1], path[j * 60 + 1]);
  }
});
test('boomerang dragging is bounded and changing bay cancels pending credit', () => {
  const s = M.start.boomerang(),
    k = {},
    frames = [],
    surfaces = [];
  cabinet(A.get('boomerang'), s, k, frames, surfaces);
  const c = surfaces[0];
  c.onpointerdown([380, 408]);
  c.onpointermove([174, 408]);
  c.onpointerup();
  assert.deepEqual(s.plans[0], [0, 5, 4, 4, 4]);
  k.g();
  k.n();
  for (let i = 0; i < 35; i++) frames[0](0.08);
  assert.equal(s.points[0], 0);
  c.onpointerdown([381, 0]);
  c.onpointercancel();
  assert.deepEqual(s.plans[1], [12, 12, 4, 4, 4]);
  k[3]();
  k.ArrowRight();
  assert.equal(s.plans[1][2], 4);
  s.plans[1][2] = 3;
  assert.equal(M.valid('boomerang', s), false);
});
test('boomerang a dropped frame still resolves the catch once and restores the edited plan after replay', () => {
  const s = M.start.boomerang(),
    k = {},
    frames = [];
  s.plans[0] = [0, 5, 4, 4, 4];
  cabinet(A.get('boomerang'), s, k, frames);
  k.g();
  frames[0](0.08, performance.now() + 1700);
  assert.equal(s.points[0], 99);
  k.ArrowLeft();
  k.b();
  frames[0](0.08, performance.now() + 1700);
  assert.equal(s.plans[0][1], 4);
  assert.equal(s.best[0][1], 5);
  k.ArrowLeft();
  assert.equal(s.plans[0][1], 3);
});
test('saucer proves and serves all 106 rules for gold through the actual tray controls', () => {
  const G = require('../arcade/packs/saucer.js'),
    k = {};
  let s = M.start.saucer();
  cabinet(A.get('saucer'), s, k);
  let rounds = 0;
  function fill(n) {
    G.unpack(n).forEach((count, i) => {
      for (let j = 0; j < count; j++) k[i + 1]();
    });
    assert.equal(s.trays[s.page], n);
  }
  for (const [i, f] of G.diners.entries()) {
    const seen = new Set();
    for (let round = 0; round < f.rules.length; round++) {
      assert.equal(s.page, i);
      assert.equal(s.rounds[i], round);
      const secret = (G.first[i] + round) % f.rules.length;
      let group = G.live(f, secret, []);
      while (group.length > 1) {
        const n = G.sample(f, group);
        fill(n);
        k.t();
        k.g();
        const smaller = G.live(f, secret, s.tests[i]);
        assert.ok(smaller.length < group.length && smaller.includes(secret));
        group = smaller;
      }
      assert.ok(s.tests[i].length <= f.par);
      s = JSON.parse(JSON.stringify(s));
      cabinet(A.get('saucer'), s, k);
      const order = G.order(f, secret, s.tests[i]);
      assert.ok(order.allowed.length > 0);
      for (const n of order.allowed) {
        assert.ok(G.legal(n) && f.results[n][secret]);
        assert.equal(G.grade(f, secret, s.tests[i], n, 1), 1);
      }
      fill(order.allowed[0]);
      k.g();
      assert.equal(s.done[i], 3);
      seen.add(secret);
      rounds++;
      k.m();
      assert.equal(s.done[i], 0);
      assert.equal(s.tests[i].length, 0);
      assert.equal(s.stars[i], 3);
    }
    assert.equal(seen.size, f.rules.length);
    assert.equal(s.rounds[i], 0);
    k.n();
  }
  assert.equal(rounds, 106);
  assert.equal(
    s.stars.reduce((a, b) => a + b),
    36,
  );
});
test('saucer every rule has a distinct yes/no pattern, with singletons, ties and parity evaluated on zero counts', () => {
  const G = require('../arcade/packs/saucer.js');
  assert.equal(G.menu.length, 65);
  for (const f of G.diners) {
    const signatures = f.rules.map((rule, i) => G.menu.map((n) => Number(f.results[n][i])).join(''));
    assert.equal(new Set(signatures).size, signatures.length);
    assert.ok(signatures.every((str) => str.includes('1') && str.includes('0')));
  }
  assert.equal(G.diners[3].results[9][6], true);
  assert.equal(G.diners[5].results[4][0], false);
  assert.equal(G.diners[8].results[5][2], true);
  assert.equal(G.diners[4].results[13][7], true);
  assert.equal(G.diners[4].results[67][7], false);
});
test('saucer notebook protects a new tray and blocks repeated and uninformative tastings', () => {
  const s = M.start.saucer(),
    keys = {},
    surfaces = [];
  cabinet(A.get('saucer'), s, keys, [], surfaces);
  const tap = surfaces[0].onpointerdown;
  for (let i = 0; i < 4; i++) tap([291 + i * 117, 110]);
  keys.g();
  assert.equal(s.tests[0].length, 0);
  keys.c();
  tap([291, 180]);
  tap([408, 180]);
  keys.g();
  assert.deepEqual(s.tests[0], [4]);
  keys[1]();
  keys[2]();
  keys.g();
  assert.deepEqual(s.tests[0], [4]);
  keys.v();
  keys.c();
  keys[2]();
  keys.g();
  keys.ArrowLeft();
  keys.ArrowRight();
  assert.equal(s.trays[0], 4);
  keys.v();
  keys.c();
  keys[3]();
  keys.g();
  keys[3]();
  keys.g();
  assert.equal(s.done[0], 0);
  keys.c();
  for (const n of '1223') keys[n]();
  keys.g();
  assert.equal(s.done[0], 3);
  keys.r();
  assert.equal(s.stars[0], 3);
});
test('saucer assisted run can be improved and pantry validation rejects oversized plates', () => {
  const s = M.start.saucer(),
    k = {};
  cabinet(A.get('saucer'), s, k);
  for (let i = 0; i < 3; i++) {
    k.h();
    k.g();
  }
  assert.equal(s.done[0], 1);
  k.r();
  for (const v of '1g2g3g1223g') k[v]();
  assert.equal(s.done[0], 2);
  k.r();
  for (const v of '12g3g1223g') k[v]();
  assert.equal(s.done[0], 3);
  k.n();
  for (const n of '11223') k[n]();
  k[4]();
  assert.equal(s.trays[1], 17);
  s.trays[1] = 80;
  assert.equal(M.valid('saucer', s), false);
  s.trays[1] = 0;
  s.tests[1] = [1, 1];
  assert.equal(M.valid('saucer', s), false);
});
test('harp all 12 instruments have a unique reachable tuning and no shorter setting', () => {
  const G = require('../arcade/packs/harp.js');
  for (const f of G.songs) {
    const matches = [];
    function visit(a) {
      if (a.length === f.names.length) {
        if (G.errors(f, a).every((x) => x === 0)) matches.push(a);
        return;
      }
      for (let j = -4; j <= 4; j++) visit([...a, j]);
    }
    visit([]);
    assert.deepEqual(matches, [G.solve(f)]);
    assert.ok(
      G.dist(
        matches[0],
        f.hz.map(() => 0),
      ) >= 4,
    );
    assert.ok(f.phrase.every((i) => i >= 0 && i < f.names.length));
  }
});
test('harp earns all 72 stars, including by ear, after a reload and with independent best review', () => {
  const G = require('../arcade/packs/harp.js'),
    keys = {},
    frames = [];
  let s = M.start.harp();
  cabinet(A.get('harp'), s, keys, frames);
  for (let m = 0; m < 2; m++) {
    for (const [i, f] of G.songs.entries()) {
      const slot = i + 12 * m;
      const a = G.solve(f);
      for (const [j, n] of a.entries()) {
        if (j === 1) {
          s = JSON.parse(JSON.stringify(s));
          cabinet(A.get('harp'), s, keys, frames);
        }
        keys[j + 1]();
        for (let t = 0; t < Math.abs(n); t++) keys[n > 0 ? 'ArrowUp' : 'ArrowDown']();
      }
      assert.equal(s.medals[slot], 3);
      assert.deepEqual(G.replay(f, s.best[slot]).pegs, a);
      keys.r();
      keys.ArrowDown();
      const log = s.logs[slot].slice();
      keys.v();
      for (let j = 0; j < s.best[slot].length; j++) keys.ArrowRight();
      keys.g();
      frames.at(-1)(0.04);
      keys.u();
      keys.r();
      keys.ArrowUp();
      keys.ArrowLeft();
      keys.v();
      assert.deepEqual(s.logs[slot], log);
      assert.equal(s.medals[slot], 3);
      keys.n();
    }
    keys.m();
  }
  assert.equal(
    s.medals.reduce((a, b) => a + b),
    72,
  );
});
test('harp waveforms are bounded with quiet edges, reference A4 and beat periods match pitch', () => {
  const G = require('../arcade/packs/harp.js');
  assert.equal(G.pitch('A4'), 440);
  assert.equal(G.pitch('A3'), 220);
  assert.equal(G.shift(440, 300), 880);
  assert.equal(G.pulse(440, 0, 0.68), 1);
  const delta = G.shift(440, 4) - 440;
  assert.ok(G.pulse(440, 4, 0.5 / delta) < 1e-10);
  for (const f of G.songs) {
    const target = G.solve(f);
    for (const m of ['pair', 'duet', 'song']) {
      const out = G.render(f, target, m, 0, 12000);
      assert.ok(out.every((v) => Math.abs(v) < 1));
      assert.ok(out.some((v) => Math.abs(v) > 0.1));
      assert.equal(Math.abs(out[0]), 0);
      assert.equal(Math.abs(out.at(-1)), 0);
    }
  }
});
test('harp pointer drag, limits, retries, invalid inputs and assisted awards', () => {
  const s = M.start.harp(),
    k = {},
    surfaces = [];
  cabinet(A.get('harp'), s, k, [], surfaces);
  const c = surfaces[0];
  c.onpointerdown([242, 360]);
  c.onpointermove([242, 300]);
  c.onpointerup();
  assert.deepEqual(s.logs[0], [1, 1]);
  k.a();
  k.d();
  k.Escape();
  k.h();
  k.ArrowDown();
  k.h();
  k.ArrowDown();
  assert.equal(s.medals[0], 1);
  k.r();
  for (let i = 0; i < 8; i++) k.ArrowDown();
  assert.equal(s.logs[0].length, 4);
  s.logs[0].push(8);
  assert.equal(M.valid('harp', s), false);
});
test('harp cancels queued playback when changing instruments and stops a playing note on demand', async (t) => {
  let resumed,
    played = 0,
    stopped = 0;
  const old = global.AudioContext;
  global.AudioContext = class {
    sampleRate = 12000;
    resume() {
      return new Promise((resolve) => {
        resumed = resolve;
      });
    }
    createBuffer(n, size) {
      return { getChannelData: () => new Float32Array(size) };
    }
    createBufferSource() {
      return {
        connect() {},
        start() {
          played++;
        },
        stop() {
          stopped++;
        },
      };
    }
  };
  t.after(() => {
    if (old) global.AudioContext = old;
    else delete global.AudioContext;
  });
  const keys = {};
  cabinet(A.get('harp'), M.start.harp(), keys);
  keys.a();
  keys.n();
  resumed();
  await Promise.resolve();
  assert.equal(played, 0);
  keys.g();
  resumed();
  await Promise.resolve();
  assert.equal(played, 1);
  keys.Escape();
  assert.equal(stopped, 1);
});
test('atlasair all twelve gold deliveries survive a mid-route restore and best flight playback', () => {
  const G = require('../arcade/packs/atlasair.js'),
    routes = [
      '112002',
      '010112202',
      '3110220022',
      '0010132222',
      '310102222',
      '03030002222',
      '010010322202',
      '03112120020220',
      '033222010120202',
      '121003102220212',
      '0311202032200202',
      '01132232222112200',
    ];
  let s = M.start.atlasair(),
    k = {};
  cabinet(A.get('atlasair'), s, k);
  for (const [i, line] of routes.entries()) {
    const f = G.fields[i];
    for (const [j, v] of [...line].entries()) {
      if (j === 3) {
        s = JSON.parse(JSON.stringify(s));
        cabinet(A.get('atlasair'), s, k);
      }
      k[+v + 1]();
      assert.equal(s.logs[i].length, j);
      k.g();
    }
    assert.equal(s.stars[i], 3);
    assert.equal(s.logs[i].length, f.par);
    assert.deepEqual(s.best[i], s.logs[i]);
    assert.equal(G.replay(f, s.logs[i]).at(-1).ended, 'landed');
    k.r();
    k.v();
    for (let j = 0; j < line.length; j++) k.ArrowRight();
    k.u();
    k.g();
    k.h();
    k.ArrowLeft();
    k.v();
    assert.deepEqual(s.logs[i], []);
    assert.equal(s.best[i].length, line.length);
    k.n();
  }
  assert.equal(
    s.stars.reduce((a, b) => a + b),
    36,
  );
});
test('atlasair independent reachability layers rule out faster deliveries, with wind phase and remaining stores', () => {
  const G = require('../arcade/packs/atlasair.js');
  for (const f of G.fields) {
    assert.equal(G.solve(f).length, f.par);
    let layer = [G.start(f)];
    for (let t = 1; t <= f.par; t++) {
      const all = new Map();
      let landed = false;
      for (const r of layer)
        for (let i = 0; i < 4; i++) {
          const b = G.move(f, r, i);
          if (!b) continue;
          if (b.ended === 'landed') landed = true;
          if (!b.ended) all.set([b.x, b.h, b.sacks, b.gas, b.bags].join(','), b);
        }
      assert.equal(landed, t === f.par, f.name);
      layer = [...all.values()];
    }
  }
});
test('atlasair wind and sandbags check intermediate squares and never pass a storm', () => {
  const G = require('../arcade/packs/atlasair.js'),
    f = { ...G.fields[0], mail: [12, 13], bags: 1 },
    r = G.start(f);
  assert.equal(G.move(f, r, 1).sacks, 3);
  const b = G.move(f, r, 3);
  assert.equal(b.sacks, 1);
  assert.equal(b.gas, r.gas);
  assert.equal(b.bags, 0);
  assert.equal(G.move(f, b, 3), null);
  for (const code of [1, 3]) assert.equal(G.move({ ...f, storm: [12] }, r, code).ended, 'storm');
  assert.equal(G.move({ ...f, storm: [13] }, r, 1).ended, 'storm');
  assert.equal(G.move(f, { ...r, gas: 0 }, 1), null);
  assert.equal(G.move(f, r, 2), null);
  assert.equal(G.move(f, { ...r, x: 10 }, 0).ended, 'boundary');
  const end = { ...r, x: 8, t: f.limit - 1 };
  assert.equal(G.move(f, end, 0).ended, 'night');
  assert.equal(G.move(f, { ...end, sacks: 3 }, 0).ended, 'landed');
});
test('atlasair pointer previews, undo after drift, hints and retry cannot overwrite a better record', () => {
  const s = M.start.atlasair(),
    k = {},
    surfaces = [];
  cabinet(A.get('atlasair'), s, k, [], surfaces);
  const tap = surfaces[0].onpointerdown;
  tap([648, 267]);
  k.Escape();
  k.g();
  assert.deepEqual(s.logs[0], []);
  tap([400, 267]);
  tap([400, 267]);
  assert.deepEqual(s.logs[0], [1]);
  k.u();
  for (let i = 0; i < 10; i++) {
    k[1]();
    k.g();
  }
  k.h();
  k.g();
  assert.equal(s.logs[0].length, 10);
  k.r();
  for (let i = 0; i < 6; i++) {
    k.h();
    k.g();
  }
  assert.equal(s.stars[0], 1);
  k.r();
  for (const code of '223113') {
    k[code]();
    k.g();
  }
  assert.equal(s.stars[0], 3);
  s.logs[0] = [4];
  assert.equal(M.valid('atlasair', s), false);
});
test('vaulting gold on ten meets through timing controls including after restoring mid-swing', () => {
  const G = require('../arcade/packs/vaulting.js'),
    plans = [
      [52, 19, 33],
      [51, 24, 26],
      [52, 19, 34],
      [48, 24, 32],
      [48, 21, 36],
      [48, 22, 35],
      [44, 29, 29],
      [44, 23, 37],
      [44, 25, 35],
      [44, 23, 36],
    ];
  let s = M.start.vaulting(),
    keys = {};
  cabinet(A.get('vaulting'), s, keys);
  function step(n) {
    while (n >= 5) {
      keys.ArrowUp();
      n -= 5;
    }
    while (n-- > 0) keys.ArrowRight();
  }
  for (const [i, [a, b, k]] of plans.entries()) {
    const f = G.meets[i];
    step(a);
    keys.g();
    step(8);
    s = JSON.parse(JSON.stringify(s));
    cabinet(A.get('vaulting'), s, keys);
    step(b - 8);
    keys.g();
    step(k);
    keys.g();
    keys.g();
    assert.deepEqual(s.records[i], [a, b, k]);
    assert.ok(s.points[i] >= 90);
    assert.equal(G.evaluate(f, s.records[i]).result, 'clear');
    keys.r();
    keys.v();
    for (let j = 0; j < 4; j++) keys.ArrowRight();
    keys.g();
    keys.u();
    keys.v();
    assert.equal(s.ticks[i], 0);
    assert.deepEqual(s.logs[i], []);
    keys.n();
  }
  assert.equal(s.page, 0);
  assert.equal(s.points.reduce((a, b) => a + b) > 980, true);
});
test('vaulting higher bars demand tuck timing and landing unfolded', () => {
  const G = require('../arcade/packs/vaulting.js');
  const f = G.meets[9];
  assert.equal(G.evaluate(f, [44, 23]).result, 'bar');
  assert.equal(G.evaluate(f, [44, 23, 0]).result, 'bar');
  assert.equal(G.evaluate(f, [44, 23, 36]).points, 100);
  assert.equal(G.evaluate(G.meets[0], [52, 1]).result, 'short');
  assert.equal(G.evaluate(G.meets[0], [52, 19, 80]).result, 'roll');
  assert.equal(G.evaluate(G.meets[0], [30]).result, 'box');
  assert.equal(G.evaluate(G.meets[0], [52, 65]).result, 'late');
  assert.equal(G.evaluate({ ...G.meets[0], mat: 100 }, [52, 19]).result, 'mat');
});
test('vaulting ruler can correct a miss, finish with no tuck, and restore a two-input replay', () => {
  const s = M.start.vaulting(),
    keys = {},
    surfaces = [],
    G = require('../arcade/packs/vaulting.js');
  cabinet(A.get('vaulting'), s, keys, [], surfaces);
  function drag(t) {
    const max = G.stopAt(G.meets[0], s.logs[0]);
    const c = surfaces[0];
    c.onpointerdown([22, 459]);
    c.onpointermove([22 + (t / max) * 856, 459]);
    c.onpointerup();
  }
  drag(32);
  keys.g();
  keys.u();
  drag(52);
  keys.g();
  drag(19);
  keys.g();
  drag(84);
  assert.deepEqual(s.records[0], [52, 19]);
  assert.equal(s.points[0], 99);
  keys.r();
  keys.v();
  keys.ArrowRight();
  keys.ArrowRight();
  keys.ArrowRight();
  keys.v();
  assert.deepEqual(s.logs[0], []);
  s.ticks[0] = 161;
  assert.equal(M.valid('vaulting', s), false);
});
test('vaulting a real-time run pauses and does not keep advancing, bad partial saves recover', () => {
  const s = M.start.vaulting(),
    k = {},
    frames = [];
  s.logs[0] = [5, 47, 72];
  s.ticks[0] = 93;
  cabinet(A.get('vaulting'), s, k, frames);
  assert.deepEqual(s.logs[0], [5]);
  k.r();
  k.p();
  frames[0](0.05, performance.now() + 800);
  k.p();
  const t = s.ticks[0];
  assert.ok(t >= 18 && t <= 21);
  frames[0](0.08, performance.now() + 5000);
  assert.equal(s.ticks[0], t);
});
test('ribbon shortest prints agree with independent enumeration and hints work from the middle', () => {
  const G = require('../arcade/packs/ribbon.js');
  let branches = 0;
  for (const words of G.rolls) {
    const paths = [];
    function enumerate(path, len) {
      if (path.length === words.length) {
        paths.push({ path, len });
        return;
      }
      words.forEach((w, i) => {
        if (path.includes(i)) return;
        let k = 0;
        if (path.length) {
          const prev = words[path.at(-1)];
          for (let j = 1; j <= w.length; j++) if (prev.endsWith(w.slice(0, j))) k = j;
          if (!k) return;
        }
        enumerate([...path, i], len + w.length - k);
      });
    }
    enumerate([], 0);
    const target = Math.min(...paths.map((v) => v.len));
    assert.equal(G.measure(words, G.solve(words)).used, target);
    if (paths.some((v) => v.len > target)) branches++;
    for (const { path, len } of paths.filter((v) => v.len === target)) {
      for (const first of path) {
        const log = [first];
        while (log.length < words.length) {
          const move = G.hint(words, G.replay(words, log), len);
          assert.ok(move >= 0);
          log.push(move);
        }
        const final = G.replay(words, log);
        assert.equal(final.length, words.length);
        assert.equal(G.measure(words, final).used, len);
      }
    }
  }
  assert.ok(branches >= 14);
});
test('ribbon play all eighteen rolls with restored drafts, records and both ends', () => {
  const G = require('../arcade/packs/ribbon.js'),
    keys = {};
  let s = M.start.ribbon(),
    click = cabinet(A.get('ribbon'), s, keys);
  for (const [i, w] of G.rolls.entries()) {
    const path = G.solve(w);
    keys[path[1] + 1]();
    keys.f();
    keys[path[0] + 1]();
    s = JSON.parse(JSON.stringify(s));
    click = cabinet(A.get('ribbon'), s, keys);
    for (const n of path.slice(2)) keys[n + 1]();
    assert.deepEqual(s.best[i], path);
    assert.equal(s.stars[i], 3);
    click('Clear roll');
    click('Best print');
    keys[1]();
    assert.deepEqual(s.logs[i], []);
    click('My draft');
    keys.n();
  }
  assert.equal(s.page, 0);
  assert.equal(
    s.stars.reduce((a, b) => a + b),
    54,
  );
});
test('ribbon rejects gaps and duplicates and protects records after undo and longer reprints', () => {
  const G = require('../arcade/packs/ribbon.js'),
    keys = {},
    s = M.start.ribbon(),
    click = cabinet(A.get('ribbon'), s, keys);
  keys[2]();
  keys[2]();
  keys[4]();
  keys[8]();
  assert.deepEqual(s.logs[0], [1]);
  keys.n();
  keys.n();
  for (const k of '24513') keys[k]();
  assert.equal(s.stars[2], 1);
  keys.u();
  keys.h();
  assert.equal(G.hint(G.rolls[2], s.logs[2], 26), -1);
  keys.u();
  keys.u();
  keys[1]();
  keys[3]();
  keys[5]();
  assert.equal(s.stars[2], 3);
  click('Clear roll');
  for (const k of '24513') keys[k]();
  assert.deepEqual(s.best[2], [1, 3, 0, 2, 4]);
  keys.n();
  for (const k of '15432') keys[k]();
  assert.equal(s.stars[3], 2);
  keys.j();
  assert.deepEqual(s.logs[2], [1, 3, 4, 0, 2]);
});
test('ribbon validation and replay handle corrupt or truncated print jobs', () => {
  const G = require('../arcade/packs/ribbon.js'),
    s = M.start.ribbon();
  for (const row of [[0, 9], [4], [-1], [18], null, [3.1]]) {
    s.logs[0] = row;
    assert.equal(M.valid('ribbon', s), false);
  }
  s.logs[0] = [1, 3];
  cabinet(A.get('ribbon'), s);
  assert.deepEqual(s.logs[0], [1]);
  s.best[0] = [1, 2];
  assert.equal(M.valid('ribbon', s), false);
  assert.equal(G.solve(['COAT', 'HAT']), null);
});
test('tidemail every stamp is uniquely determined by line deductions without guessing', () => {
  const T = require('../arcade/packs/tidemail.js');
  assert.equal(new Set(T.stamps.map((f) => f.cells.join(''))).size, 20);
  for (const f of T.stamps) {
    assert.ok(f.art.every((row) => row.length === f.n));
    const grid = Array(f.n ** 2).fill(0);
    while (grid.includes(0)) {
      const before = grid.slice();
      for (const [i, line] of f.lines.entries()) {
        const possibilities = [];
        for (let mask = 0; mask < 1 << f.n; mask++) {
          const candidate = line.map((_, j) => (mask & (1 << j) ? 1 : 2));
          if (line.some((k, j) => grid[k] && grid[k] !== candidate[j])) continue;
          const groups = candidate.join('').match(/1+/g) || [];
          if (groups.map((g) => g.length).join() === f.clues[i].join()) possibilities.push(candidate);
        }
        assert.ok(possibilities.length);
        line.forEach((k, j) => {
          if (possibilities.every((row) => row[j] === possibilities[0][j]))
            grid[k] = possibilities[0][j];
        });
      }
      assert.notDeepEqual(grid, before, f.name);
    }
    assert.deepEqual(grid, f.cells);
    assert.equal(T.solved(f, grid), true);
  }
});
test('tidemail draw all twenty stamps, restore mid-picture and browse the complete album', () => {
  const T = require('../arcade/packs/tidemail.js'),
    keys = {},
    surfaces = [];
  let s = M.start.tidemail(),
    click = cabinet(A.get('tidemail'), s, keys, [], surfaces);
  for (const [i, f] of T.stamps.entries()) {
    const at = (x, y) => [146 + ((x + 0.5) * 450) / f.n, 146 + ((y + 0.5) * 450) / f.n];
    for (const [y, row] of f.art.entries()) {
      if (y === 2) {
        s = JSON.parse(JSON.stringify(s));
        click = cabinet(A.get('tidemail'), s, keys, [], surfaces);
      }
      for (const run of row.matchAll(/[^.]+/g)) {
        const c = surfaces.at(-1);
        c.onpointerdown(at(run.index, y));
        c.onpointerup(at(run.index + run[0].length - 1, y));
      }
    }
    assert.equal(s.stars[i], 3, f.name);
    assert.ok(s.books[i].length <= 12);
    assert.equal(s.grids[i], f.cells.join('').replaceAll('2', '0'));
    keys.n();
  }
  assert.equal(s.page, 0);
  click('Album');
  surfaces.at(-1).onpointerdown([560, 530]);
  assert.equal(s.page, 19);
  click('Retry');
  keys.h();
  assert.equal(s.help[19], 1);
  assert.equal(s.stars[19], 3);
});
test('tidemail cancels strokes, locks the drag axis and saves history across visits', () => {
  const keys = {},
    surfaces = [],
    s = M.start.tidemail(),
    click = cabinet(A.get('tidemail'), s, keys, [], surfaces);
  const c = surfaces[0];
  c.onpointerdown([40, 70]);
  c.onpointerdown([180, 190]);
  c.onpointermove([555, 291]);
  c.onpointercancel([555, 291]);
  assert.equal(s.grids[0], '');
  c.onpointerdown([555, 291]);
  c.onpointerup([180, 190]);
  assert.equal(s.grids[0], '0000011111000000000000000');
  keys.n();
  keys.j();
  click('Undo');
  assert.equal(s.grids[0], '0'.repeat(25));
  click('Redo');
  assert.equal(s.grids[0].slice(5, 10), '11111');
  keys.u();
  keys.x();
  keys.ArrowRight();
  keys.z();
  keys.y();
  assert.equal(s.grids[0].slice(0, 2), '21');
  keys.e();
  assert.equal(s.grids[0].slice(0, 2), '20');
});
test('tidemail hints explain forced moves and preserve a better album rating', () => {
  const T = require('../arcade/packs/tidemail.js'),
    s = M.start.tidemail(),
    keys = {},
    surfaces = [];
  const click = cabinet(A.get('tidemail'), s, keys, [], surfaces),
    f = T.stamps[0];
  keys.z();
  keys.h();
  keys.h();
  assert.equal(s.help[0], 1);
  keys.e();
  const g = Array(25).fill(0);
  while (!T.solved(f, g)) {
    const t = T.tip(f, g, T.inspect(f, g));
    assert.ok(t && !g[t.cell]);
    keys.h();
    if (f.cells[t.cell] === 1) keys.z();
    else keys.x();
    g[t.cell] = f.cells[t.cell];
  }
  assert.equal(s.stars[0], 1);
  click('Retry');
  for (const [i, v] of f.cells.entries()) {
    if (v === 1) keys.z();
    keys.ArrowRight();
    if (i % 5 === 4) keys.ArrowDown();
  }
  assert.equal(s.stars[0], 3);
  keys.u();
  keys.h();
  keys.y();
  assert.equal(s.stars[0], 3);
});
test('tidemail rejects damaged grids, misplaced histories and invalid help counts', () => {
  const s = M.start.tidemail();
  for (const v of ['0', '1'.repeat(81), 'X'.repeat(25), 11, null]) {
    s.grids[0] = v;
    assert.equal(M.valid('tidemail', s), false);
  }
  s.grids[0] = '';
  s.books[5] = ['1'.repeat(25)];
  assert.equal(M.valid('tidemail', s), false);
  s.books[5] = [];
  s.help[18] = 3;
  assert.equal(M.valid('tidemail', s), false);
});
test('quartet ten scores share their beat grid with the bass and the melody at both tempos', () => {
  const T = require('../arcade/packs/quartet.js');
  assert.equal(new Set(T.tracks.map((t) => t.pattern)).size, 10);
  for (const f of T.tracks)
    for (const slow of [true, false]) {
      const data = T.chart(f, slow),
        r = T.session(data);
      assert.equal(f.pattern.length, 64);
      assert.equal(new Set(data.notes.map((n) => n.lane)).size, 4);
      assert.ok(data.notes.length >= 28);
      for (let i = -8; i < 64; i++) {
        const sounds = T.music(f, i);
        for (const [hz, length, volume] of sounds)
          assert.ok(hz > 0 && hz < 10000 && length > 0 && volume > 0);
        if (i >= 0) {
          const note = data.notes.find((n) => n.time === (i * data.beat) / 2);
          assert.equal(
            !!note,
            sounds.some((v) => v[2] === 0.125),
          );
          if (note) T.strike(r, note.lane, note.time);
        }
      }
      T.expire(r, data.span);
      assert.equal(T.accuracy(r), 100);
      assert.equal(r.peak, data.notes.length);
    }
});
test('quartet timing boundaries, wrong lanes, misses and mashing affect the report', () => {
  const T = require('../arcade/packs/quartet.js'),
    data = T.chart(T.tracks[0]),
    r = T.session(data);
  T.strike(r, 0, -1);
  assert.equal(r.wrong, 0);
  T.strike(r, 0, -0.14);
  T.strike(r, 0, 0.03);
  assert.equal(r.wrong, 1);
  assert.equal(r.combo, 0);
  T.strike(r, 1, data.beat + 0.09);
  T.strike(r, 2, data.beat * 2 + 0.02);
  T.expire(r, 3.5 * data.beat);
  assert.deepEqual(r.marks.slice(0, 4), [45, 75, 100, 0]);
  assert.equal(r.peak, 2);
  assert.equal(r.combo, 0);
  assert.equal(T.accuracy(r), 6);
  const spam = T.session(data);
  for (const { time } of data.notes) for (let j = 0; j < 4; j++) T.strike(spam, j, time);
  assert.equal(T.accuracy(spam), 0);
  assert.deepEqual([54, 55, 74, 75, 89, 90].map(T.medal), [0, 1, 1, 2, 2, 3]);
});
test('quartet play actual controls on ten tracks, listen without credit and retain a separate practice record', (t) => {
  let now = 10000;
  t.mock.method(performance, 'now', () => now);
  const T = require('../arcade/packs/quartet.js'),
    s = M.start.quartet(),
    keys = {},
    frames = [],
    surfaces = [];
  let click = cabinet(A.get('quartet'), s, keys, frames, surfaces);
  function play(demo = false) {
    const { beat, notes, span } = T.chart(T.tracks[s.page], s.slow);
    const base = now + beat * 4000;
    if (demo) click('Listen');
    else keys.p();
    const until = (at) => {
      const target = base + at * 1000;
      while (now + 200 < target) {
        now += 200;
        frames[0]();
      }
      now = target;
      frames[0]();
    };
    for (const [i, n] of notes.entries()) {
      until(n.time);
      if (!demo) {
        if (i % 2) surfaces[0].onpointerdown([75 + 124 * n.lane, 430]);
        else keys['dfjk'[n.lane]]();
      }
    }
    until(span + 0.03);
  }
  play(true);
  assert.equal(s.best[0], 0);
  keys.t();
  play();
  assert.equal(s.best[10], 100);
  assert.equal(s.best[0], 0);
  keys.t();
  for (let i = 0; i < 10; i++) {
    play();
    assert.equal(s.best[i], 100);
    keys.n();
  }
  assert.equal(s.page, 0);
  const restored = JSON.parse(JSON.stringify(s));
  cabinet(A.get('quartet'), restored);
  assert.deepEqual(restored, s);
});
test('quartet pauses on stalls and prevents accidental track changes or scoring in a countdown', (t) => {
  let now = 2000;
  t.mock.method(performance, 'now', () => now);
  const keys = {},
    s = M.start.quartet(),
    frames = [];
  const click = cabinet(A.get('quartet'), s, keys, frames);
  click('Play');
  keys.n();
  keys.t();
  assert.equal(s.page, 0);
  assert.equal(s.slow, false);
  now += 2000;
  frames[0]();
  click('Resume');
  keys.d();
  keys.p();
  click('Resume');
  click('Reset track');
  keys.n();
  keys.m();
  assert.equal(s.page, 1);
  assert.equal(s.mute, true);
  assert.ok(s.best.every((n) => n === 0));
  s.slow = 1;
  assert.equal(M.valid('quartet', s), false);
  s.slow = false;
  s.best[19] = 101;
  assert.equal(M.valid('quartet', s), false);
});
test('showfloor uses the public catalogue and has verified optimal four-night schedules', () => {
  const T = require('../arcade/packs/showfloor.js'),
    tour = T.tour(A.games),
    pool = tour.flatMap((f) => f.cards);
  assert.equal(pool.length, 200);
  assert.deepEqual(
    new Set(pool.map((c) => c.name)),
    new Set(
      A.games
        .slice(0, 199)
        .filter((g) => g.type !== 'Secret')
        .map((g) => g.name),
    ),
  );
  for (const f of tour) {
    let states = new Map([['0,1,2,3', 0]]);
    for (let night = 0; night < 4; night++) {
      const next = new Map();
      for (const [code, total] of states) {
        const floor = code.split(',').map(Number);
        for (let i = 0; i <= 16; i++) {
          const layout = floor.slice();
          if (i) layout[Math.floor((i - 1) / 4)] = 4 + night * 4 + ((i - 1) % 4);
          const { total: base, uses } = T.opening(f, layout, night, 0);
          const gain = base - uses[0] + Math.max(...uses);
          next.set(layout.join(), Math.max(total + gain, next.get(layout.join()) || 0));
        }
      }
      states = next;
    }
    assert.equal(Math.max(...states.values()), f.gold);
    assert.ok(T.replay(f, [0, 0, 0, 0]).total < f.gold);
  }
});
test('showfloor play ten gold runs, restore each booking and review without overwriting the draft', () => {
  const routes = [
    [16, 6, 39, 20],
    [46, 71, 38, 12],
    [17, 13, 4, 12],
    [16, 23, 71, 3],
    [14, 9, 0, 21],
    [9, 36, 20, 36],
    [8, 71, 27, 16],
    [11, 77, 52, 67],
    [2, 11, 9, 1],
    [37, 18, 33, 61],
  ];
  const T = require('../arcade/packs/showfloor.js'),
    venues = T.tour(A.games),
    keys = {};
  let s = M.start.showfloor(),
    click = cabinet(A.get('showfloor'), s, keys);
  for (const [j, route] of routes.entries()) {
    for (const move of route) {
      const { pick, bay, spot } = T.decode(move);
      keys['kabcd'[pick]]();
      keys[bay + 1]();
      for (let z = 0; z < spot; z++) keys.s();
      s = JSON.parse(JSON.stringify(s));
      click = cabinet(A.get('showfloor'), s, keys);
      assert.equal(s.orders[j], move);
      keys.g();
    }
    assert.deepEqual(s.best[j], route);
    assert.equal(T.replay(venues[j], s.best[j]).total, venues[j].gold);
    keys.u();
    assert.deepEqual(s.logs[j], route.slice(0, 3));
    keys.v();
    click('Step');
    click('Step');
    keys.ArrowRight();
    keys.g();
    keys.u();
    keys.r();
    assert.deepEqual(s.logs[j], route.slice(0, 3));
    click('Return');
    keys.g();
    assert.deepEqual(s.logs[j], route);
    keys.r();
    assert.deepEqual(s.logs[j], []);
    assert.deepEqual(s.best[j], route);
    keys.n();
  }
  assert.equal(s.page, 0);
});
test('showfloor fills seats in queue order, handles wildcards, tips, spotlights and missed visits', () => {
  const T = require('../arcade/packs/showfloor.js');
  const f = {
    cards: [
      { cap: 2, genre: 0 },
      { cap: 3, genre: 1 },
      { cap: 2, genre: 0 },
      { cap: 3, genre: 2 },
    ],
    crowds: [['P*', 'AP', 'PAT', 'PA']],
  };
  const r = T.opening(f, [0, 1, 2, 3], 0, 1);
  assert.deepEqual(r.uses, [2, 3, 2, 1]);
  assert.deepEqual(
    r.paths.map((p) => p.path),
    [[0, 1], [1, 2], [0, 1, 3], [2]],
  );
  assert.deepEqual(
    r.paths.map((p) => p.coins),
    [11, 11, 13, 3],
  );
  assert.equal(r.total, 38);
  assert.deepEqual(
    [74, 75, 90, 100].map((n) => T.medal({ gold: 100 }, n)),
    [0, 1, 2, 3],
  );
});
test('showfloor pointer choices, forecast, undo and save validation', () => {
  const s = M.start.showfloor(),
    keys = {},
    surfaces = [];
  const click = cabinet(A.get('showfloor'), s, keys, [], surfaces),
    c = surfaces[0];
  c.onpointerdown([284, 460]);
  c.onpointerdown([716, 140]);
  assert.equal(s.orders[0], 16);
  c.onpointerdown([45, 245]);
  click('Forecast');
  keys.g();
  keys.s();
  assert.deepEqual(s.logs[0], []);
  assert.equal(s.orders[0], 16);
  c.onpointerdown([234, 78]);
  click('Open +35');
  assert.deepEqual(s.logs[0], [16]);
  keys.u();
  assert.deepEqual(s.logs[0], []);
  assert.equal(s.orders[0], 16);
  s.orders[0] = 80;
  assert.equal(M.valid('showfloor', s), false);
  s.orders[0] = 0;
  s.best[0] = [16];
  assert.equal(M.valid('showfloor', s), false);
  s.best[0] = [];
  s.logs[0] = [1, 2, 3, 4, 5];
  assert.equal(M.valid('showfloor', s), false);
});
test('almanac attracts all sixteen butterflies through controls, including delayed visits and garden restores', (t) => {
  let now = 500000;
  t.mock.method(Date, 'now', () => now);
  const T = require('../arcade/packs/almanac.js'),
    routes = [
      [0, 1],
      [1, 2],
      [2, 5],
      [5, 8],
      [6, 3, 4],
      [4, 1, 2],
      [8, 5, 4, 7],
      [0, 3, 6, 7],
      [4, 3, 0, 1, 2],
      [8, 7, 4, 5, 2],
      [3, 0, 1, 4, 7, 8],
      [1, 2, 5, 8, 7, 4],
      [2, 5, 4, 1, 0, 3, 6],
      [3, 0, 1, 2, 5, 8, 7, 4],
      [5, 8, 7, 6, 3, 4, 1, 0],
      [6, 7, 8, 5, 2, 1, 4, 3, 0],
    ],
    keys = {};
  let s = M.start.almanac();
  cabinet(A.get('almanac'), s, keys);
  for (const [j, b] of T.butterflies.entries()) {
    for (const [k, i] of routes[j].entries()) {
      keys[i + 1]();
      keys[b.pattern[k].toLowerCase()]();
    }
    assert.equal(T.trail(s, b, false).length, b.pattern.length);
    now += 6 * 60 * 1000;
    s = JSON.parse(JSON.stringify(s));
    cabinet(A.get('almanac'), s, keys);
    assert.equal(s.visits[j], b.need, b.name);
    assert.ok(M.valid('almanac', s));
    keys.n();
  }
  assert.equal(T.count(s), 16);
});
test('almanac dawn tutorial, swap, field notes and saved upgrades', (t) => {
  let now = 45000;
  t.mock.method(Date, 'now', () => now);
  const s = M.start.almanac(),
    keys = {},
    frames = [],
    surfaces = [];
  const click = cabinet(A.get('almanac'), s, keys, frames, surfaces);
  keys.w();
  keys.w();
  assert.equal(s.age[1], 12);
  assert.equal(s.drops, 7);
  now += 5000;
  frames[0](0.1);
  assert.equal(s.visits[0], 1);
  assert.equal(s.pollen, 2);
  now += 240000;
  click('Album');
  surfaces[0].onpointerdown([320, 40]);
  assert.equal(s.page, 1);
  click('Glass 1 · 20');
  assert.equal(s.glass, 1);
  click('Turn sky · 6');
  assert.equal(s.tick, 6);
  keys[3]();
  keys.d();
  keys.s();
  keys[2]();
  assert.equal(s.age[1], 0);
  assert.equal(s.beds[1], 2);
  assert.equal(s.age[2], 12);
  assert.equal(s.beds[2], 0);
});
test('almanac preserves partial ticks, refuses clock rollback and caps offline time', () => {
  const T = require('../arcade/packs/almanac.js'),
    s = M.start.almanac(),
    base = s.last;
  assert.equal(T.settle(s, base - 2000), 0);
  assert.equal(T.settle(s, base + 4999), 0);
  assert.equal(T.settle(s, base + 5999), 1);
  assert.equal(s.last, base + 5000);
  assert.equal(T.settle(s, base + 1000 * 3600 * 20 + 333), 8640);
  assert.equal(s.last, base + 1000 * 3600 * 20);
  assert.equal(T.settle(s, s.last + 333), 0);
  assert.ok(M.valid('almanac', s));
  assert.equal(T.upgrade(s), true);
  assert.equal(T.upgrade(s), true);
  assert.equal(T.upgrade(s), true);
  assert.equal(T.upgrade(s), false);
});
test('almanac rejects diagonals, revisits, immature trails, impossible ages and overspending', () => {
  const T = require('../arcade/packs/almanac.js'),
    s = M.start.almanac();
  s.age.fill(12);
  s.beds.fill(0);
  for (const [end, pattern] of [
    [4, 'PP'],
    [0, 'PPP'],
    [1, 'PPP'],
  ])
    assert.ok(T.trail(s, { start: 0, end, pattern }).length < pattern.length);
  s.age[1] = 11;
  assert.equal(T.trail(s, T.butterflies[0]).length, 1);
  assert.equal(T.plant(s, 1, 0), false);
  assert.equal(s.age[1], 11);
  s.page = 1;
  assert.equal(T.ring(s), false);
  assert.equal(T.upgrade(s), false);
  s.age[0] = 13;
  assert.equal(M.valid('almanac', s), false);
  s.age[0] = 0;
  s.visits[0] = 2;
  assert.equal(M.valid('almanac', s), false);
});
test('crosskeep shortest paths clear all sixteen keeps with reloads and replay controls', () => {
  const T = require('../arcade/packs/crosskeep.js'),
    routes = [
      '10000',
      '40000',
      '3330004',
      '00022331',
      '4003331',
      '22033402',
      '21001130004',
      '4000023320',
      '411122202331',
      '0024322233120',
      '2433100331002',
      '41122220233302',
      '1300223342221102',
      '3313222040003302',
      '43333002223111220',
      '411000021303331302',
    ],
    keys = {};
  let s = M.start.crosskeep(),
    click = cabinet(A.get('crosskeep'), s, keys);
  for (const [j, f] of T.fields.entries()) {
    const path = [...routes[j]].map(Number);
    assert.equal(T.solve(f).length, path.length);
    for (const [i, d] of path.entries()) {
      if (i === Math.floor(path.length / 2)) {
        s = JSON.parse(JSON.stringify(s));
        click = cabinet(A.get('crosskeep'), s, keys);
      }
      keys.h();
      keys['wdsaf'[d]]();
    }
    assert.deepEqual(s.best[j], path);
    keys.u();
    keys.v();
    for (const d of path) keys.ArrowRight();
    keys.r();
    keys.u();
    keys.f();
    assert.deepEqual(s.logs[j], path.slice(0, -1));
    click('Return');
    keys.r();
    assert.deepEqual(s.logs[j], []);
    assert.deepEqual(s.best[j], path);
    keys.n();
  }
  assert.equal(s.page, 0);
});
test('crosskeep crossfire is simultaneous, blocked by stone and never wraps edges', () => {
  const T = require('../arcade/packs/crosskeep.js');
  const f = T.make('Block', ['..X...', '..#...', 'XX.@.X', '......', '...X..', '......']);
  assert.equal(T.step(0, 3), -1);
  assert.equal(T.step(5, 1), -1);
  assert.deepEqual(
    T.rays(f, f.start).map((v) => v.source),
    [17, 27, 13],
  );
  const state = T.turn(f, f.start, 4);
  assert.deepEqual(state.guns, [2, 12]);
  assert.equal(state.shield, 0);
  assert.equal(T.turn(f, state, 4), null);
  const g = T.make('Wall', ['...X..', '...#..', '...@..', '......', '......', '......']);
  assert.equal(T.rays(g, g.start).length, 0);
  assert.equal(T.turn(g, g.start, 0), null);
  assert.equal(T.turn(g, g.start, 4), null);
});
test('crosskeep stepping into a shot loses even when both guns fall', () => {
  const T = require('../arcade/packs/crosskeep.js');
  const f = T.make('Volley', ['......', '......', 'X..@.X', '......', '......', '......']);
  const lost = T.turn(f, f.start, 3),
    won = T.turn(f, f.start, 2);
  assert.equal(lost.hit, true);
  assert.deepEqual(lost.guns, []);
  assert.equal(T.solve(f, lost), null);
  assert.equal(won.hit, false);
  assert.deepEqual(won.guns, []);
  const keys = {},
    surfaces = [],
    s = M.start.crosskeep();
  cabinet(A.get('crosskeep'), s, keys, [], surfaces);
  keys.ArrowUp();
  keys.ArrowRight();
  assert.deepEqual(s.logs[0], [0]);
  keys.u();
  surfaces[0].onpointerdown([143, 500]);
  for (let i = 0; i < 4; i++) keys.ArrowUp();
  assert.deepEqual(s.best[0], [1, 0, 0, 0, 0]);
  keys.n();
  surfaces[0].onpointerdown([660, 329]);
  assert.deepEqual(s.logs[1], [4]);
});
test('crosskeep validates saved moves and trims invalid endings without altering other keeps', () => {
  const s = M.start.crosskeep();
  s.logs[0] = [1, 0, 3, 2, 3];
  s.best[0] = [1, 0];
  s.logs[1] = [4];
  cabinet(A.get('crosskeep'), s);
  assert.deepEqual(s.best[0], []);
  assert.deepEqual(s.logs[1], [4]);
  assert.equal(s.logs[0].length, 4);
  s.logs[0] = [5];
  assert.equal(M.valid('crosskeep', s), false);
  s.logs[0] = Array(61).fill(1);
  assert.equal(M.valid('crosskeep', s), false);
});
test('teeter all 132 stars are earned through real controls with mid-show restores and replay', () => {
  const T = require('../arcade/packs/teeter.js'),
    keys = {};
  let s = M.start.teeter(),
    click = cabinet(A.get('teeter'), s, keys);
  for (const [j, f] of T.tents.entries()) {
    const { gain, path } = T.solve(f);
    assert.equal(gain, f.acts.length * 2);
    for (const [i, code] of path.entries()) {
      const lean = Math.floor(code / 5) - 3;
      for (let n = 0; n < Math.abs(lean); n++) keys[lean < 0 ? 'ArrowLeft' : 'ArrowRight']();
      keys[(code % 5) + 1]();
      if (i === 1) {
        s = JSON.parse(JSON.stringify(s));
        click = cabinet(A.get('teeter'), s, keys);
      }
      assert.equal(s.plans[j], code);
      if (i < f.acts.length - 1) {
        keys.p();
        keys.g();
        assert.equal(s.logs[j].length, i);
        click('Back to leap');
      }
      keys.g();
      keys.g();
    }
    assert.deepEqual(s.best[j], path);
    keys.u();
    keys.v();
    for (const code of path) keys.ArrowRight();
    keys.r();
    keys.g();
    keys.v();
    assert.equal(s.logs[j].length, path.length - 1);
    keys.r();
    assert.deepEqual(s.best[j], path);
    keys.n();
  }
  assert.equal(
    T.tents.reduce((sum, f, i) => sum + T.replay(f, s.best[i]).stars, 0),
    132,
  );
});
test('teeter partner height changes future stars even when the immediate score ties', () => {
  const T = require('../arcade/packs/teeter.js'),
    f = T.tents[0],
    a = T.move(f, T.start(), 22),
    b = T.move(f, T.start(), 28);
  assert.equal(a.stars, 2);
  assert.equal(b.stars, 2);
  assert.notEqual(a.power, b.power);
  assert.equal(T.solve(f, a).gain, 6);
  assert.ok(T.solve(f, b).gain < 6);
  assert.equal(T.move(f, T.start(), 2), null);
  for (const v of [T.flight(T.start(), 22), T.flight(a, 33)]) {
    assert.deepEqual(T.spot(v, 0), [v.x0, 388]);
    assert.deepEqual(T.spot(v, 1), [v.x1, 388]);
    assert.equal(T.spot(v, 0.5)[1], 388 - v.peak);
  }
});
test('teeter touch aiming, animation lock, missed catches and firework collisions', () => {
  const T = require('../arcade/packs/teeter.js'),
    keys = {},
    frames = [],
    surfaces = [],
    s = M.start.teeter();
  const click = cabinet(A.get('teeter'), s, keys, frames, surfaces),
    c = surfaces[0];
  c.onpointerdown([290, 190]);
  c.onpointermove([342, 180]);
  c.onpointerup();
  c.onpointerdown([410, 512]);
  c.onpointercancel();
  assert.equal(s.plans[0], 22);
  click('Leap');
  keys.n();
  keys[1]();
  keys.r();
  for (let i = 0; i < 20; i++) frames[0](0.08);
  assert.equal(s.page, 0);
  assert.deepEqual(s.logs[0], [22]);
  keys[1]();
  keys.g();
  keys.g();
  assert.deepEqual(s.logs[0], [22]);
  const f = T.tents[2],
    a = T.move(f, T.start(), 6);
  let blocked = false;
  for (let j = 0; j < 35; j++)
    if (T.assess(f, a, j).hit) {
      blocked = true;
      assert.equal(T.move(f, a, j), null);
    }
  assert.ok(blocked);
});
test('teeter rejects damaged drafts and incomplete best performances', () => {
  const s = M.start.teeter();
  s.logs[0] = [2];
  cabinet(A.get('teeter'), s);
  assert.deepEqual(s.logs[0], []);
  s.best[0] = [1, 2];
  assert.equal(M.valid('teeter', s), false);
  s.best[0] = [];
  s.plans[0] = 35;
  assert.equal(M.valid('teeter', s), false);
});
test('quarry tour beats all ten rivals through real controls and recovers mid-game', () => {
  const G = require('../arcade/packs/quarry.js'),
    keys = {},
    g = A.get('quarry');
  let s = M.start.quarry();
  cabinet(g, s, keys);
  for (const [j, { path, margin }] of [
    { path: [4, 1, 3, 8, 6, 9, 0, 13, 5, 2, 7, 11, 10, 14, 17, 12, 16, 19, 15, 18, 20], margin: 8 },
    { path: [2, 1, 4, 6, 3, 5, 0, 9, 8, 13, 17, 7, 12, 16, 19, 11, 15, 18, 20, 10, 14], margin: 14 },
    { path: [2, 0, 5, 6, 11, 4, 10, 3, 8, 1, 7, 12, 15, 9, 13, 16, 18, 14, 17, 19, 20], margin: 14 },
    { path: [3, 0, 2, 4, 8, 13, 9, 5, 6, 10, 14, 17, 1, 7, 11, 12, 15, 16, 18, 19, 20], margin: 12 },
    { path: [2, 0, 3, 9, 5, 1, 7, 6, 11, 4, 13, 10, 14, 8, 12, 15, 17, 16, 19, 18, 20], margin: 16 },
    { path: [0, 5, 1, 4, 10, 2, 6, 11, 7, 3, 9, 14, 17, 8, 13, 12, 16, 19, 15, 18, 20], margin: 10 },
    { path: [1, 5, 4, 7, 10, 0, 2, 3, 9, 8, 13, 14, 12, 6, 15, 11, 16, 18, 17, 19, 20], margin: 14 },
    { path: [2, 1, 4, 3, 9, 8, 7, 13, 11, 16, 0, 6, 12, 5, 10, 14, 15, 17, 19, 18, 20], margin: 6 },
    { path: [0, 2, 1, 3, 6, 7, 9, 4, 11, 14, 8, 13, 17, 12, 15, 5, 10, 16, 19, 18, 20], margin: 6 },
    { path: [4, 1, 5, 9, 2, 7, 12, 0, 6, 11, 15, 3, 8, 13, 16, 18, 10, 14, 17, 19, 20], margin: 8 },
  ].entries()) {
    const f = G.deal(G.pits[j]);
    for (let i = 0; i < 21; i += 2) {
      if (i === 10) {
        s = JSON.parse(JSON.stringify(s));
        cabinet(g, s, keys);
      }
      const r = G.replay(f, s.logs[j]);
      keys[G.options(r).indexOf(path[i]) + 1]();
      keys.g();
      assert.deepEqual(s.logs[j], path.slice(0, i + 2));
    }
    assert.equal(G.margin(f, G.replay(f, s.logs[j])), margin);
    assert.deepEqual(s.best[j], path);
    keys.v();
    keys.ArrowRight();
    keys.g();
    keys.u();
    keys.r();
    assert.deepEqual(s.logs[j], path);
    keys.v();
    keys.u();
    assert.equal(s.logs[j].length, 20);
    keys.r();
    assert.deepEqual(s.logs[j], []);
    assert.deepEqual(s.best[j], path);
    keys.n();
  }
  assert.equal(s.best.filter((r) => r.length === 21).length, 10);
});
test('quarry hooks charge the correct player once and never remove a double support', () => {
  const Q = require('../arcade/packs/quarry.js'),
    f = Q.deal(Q.pits[0]);
  let r = Q.initial();
  assert.equal(Q.take(f, r, 6), null);
  r = Q.take(f, r, 0);
  assert.equal(Q.cost(r, 6), 1);
  r = Q.take(f, r, 6);
  assert.equal(r.hooks, 1);
  assert.equal(Q.take(f, r, 6), null);
  r = Q.take(f, r, 11);
  assert.equal(r.hooks, 0);
  assert.equal(Q.take(f, r, 15), null);
  assert.equal(Q.cost(Q.take(f, r, 1), 7), -1);
  const end = Q.replay(
    f,
    Array.from({ length: 21 }, (_, i) => i),
  );
  assert.equal(end.base[0] + end.base[1], 66);
  assert.equal(Q.choose(f, end), null);
});
test('quarry local pointer draft, new deals and practice never change the tour', () => {
  const s = M.start.quarry(),
    keys = {},
    surfaces = [],
    click = cabinet(A.get('quarry'), s, keys, [], surfaces);
  keys.g();
  const tour = s.logs[0].slice();
  keys.m();
  const tap = surfaces[0].onpointerdown;
  tap([105, 146]);
  assert.equal(s.logs[10].length, 0);
  tap([60, 60]);
  tap([105, 146]);
  click('Use hook');
  assert.deepEqual(s.logs[10], [0, 6]);
  keys.u();
  assert.deepEqual(s.logs[10], [0]);
  for (let i = 1; i < 21; i++) keys.g();
  assert.deepEqual(s.best[0], []);
  keys.r();
  assert.equal(s.deals[0], 1);
  keys.m();
  keys.r();
  keys.g();
  assert.equal(s.deals[10], 1);
  assert.equal(s.logs[20].length, 2);
  keys.m();
  assert.deepEqual(s.logs[0], tour);
});
test('quarry bonuses count pairs, full color sets and strict majorities independently', () => {
  const Q = require('../arcade/packs/quarry.js'),
    r = {
      piles: [
        [1, 1, 3, 4],
        [4, 4, 2, 1],
      ],
    };
  assert.deepEqual(
    [0, 1, 2].map((rule) => Q.bonus({ rule }, r, 0)),
    [12, 10, 10],
  );
  const s = M.start.quarry();
  s.logs[0] = [1, 1];
  assert.equal(M.valid('quarry', s), false);
  s.logs[0] = [1, 20];
  assert.equal(M.valid('quarry', s), true);
  s.best[0] = Array.from({ length: 21 }, (_, i) => 20 - i);
  cabinet(A.get('quarry'), s);
  assert.deepEqual(s.logs[0], []);
  assert.deepEqual(s.best[0], []);
});
test('hitch parks all twelve trailers at par with coaching, saves and best-run playback', () => {
  const H = require('../arcade/packs/hitch.js'),
    keys = {},
    frames = [],
    g = A.get('hitch');
  let s = M.start.hitch(),
    click = cabinet(g, s, keys, frames);
  assert.equal(new Set(H.lots.map((f) => f.name)).size, 12);
  for (const [j, f] of H.lots.entries()) {
    for (let i = 0; i < f.route.length; i++) {
      if (i === 3) {
        s = JSON.parse(JSON.stringify(s));
        frames.length = 0;
        click = cabinet(g, s, keys, frames);
      }
      keys.h();
      assert.equal(s.gears[j], f.route[i]);
      keys.g();
      frames[0](0.08);
      assert.equal(s.logs[j].length, i + 1);
    }
    assert.equal(H.stars(f, s.best[j]), 3);
    assert.deepEqual(s.best[j], f.route);
    keys.v();
    for (let i = 0; i < f.route.length; i++) keys.ArrowRight();
    keys.ArrowLeft();
    keys.u();
    keys.r();
    keys.g();
    assert.deepEqual(s.logs[j], f.route);
    keys.v();
    keys.u();
    assert.equal(s.logs[j].length, f.route.length - 1);
    keys.r();
    assert.deepEqual(s.logs[j], []);
    assert.deepEqual(s.best[j], f.route);
    keys.n();
  }
});
test('hitch catches curbs, jackknives and container clips along the full steering arc', () => {
  const H = require('../arcade/packs/hitch.js'),
    f = H.lots[0],
    p = H.initial(f);
  assert.equal(H.collision(f, p), '');
  assert.equal(H.collision(f, { ...p, x: 91 }), 'Curb');
  assert.equal(H.collision(f, { ...p, tow: 1.46 }), 'Jackknife');
  assert.equal(H.roll({ ...f, boxes: [[653, 214, 4, 4]] }, p, 1).error, 'Barrier');
  assert.equal(H.roll(f, p, 6).error, 'Unknown gear');
  const drive = H.roll(f, p, 3);
  assert.equal(drive.frames.length, 32);
  assert.ok(drive.p.cab > 0 && drive.p.tow < 0);
  const undo = H.roll(f, drive.p, 0).p;
  assert.ok(Math.abs(undo.x - p.x) < 0.001 && Math.abs(undo.tow) < 0.001);
  assert.equal(H.roll(f, drive.p, 3).error, '');
  assert.equal(H.roll(f, H.roll(f, drive.p, 3).p, 3).error, 'Jackknife');
});
test('hitch driver can reject a bad preview, tap to drive and earn stars on longer routes', () => {
  const H = require('../arcade/packs/hitch.js'),
    f = H.lots[0],
    keys = {},
    s = M.start.hitch(),
    surfaces = [];
  cabinet(A.get('hitch'), s, keys, [], surfaces);
  keys.a();
  keys.g();
  keys.g();
  keys.g();
  assert.deepEqual(s.logs[0], [3, 3]);
  keys.r();
  const tap = surfaces[0].onpointerdown;
  tap([191, 478]);
  tap([188, 100]);
  keys.w();
  keys.g();
  keys.s();
  for (let i = 0; i < 8; i++) keys.g();
  assert.equal(H.stars(f, s.best[0]), 2);
  assert.equal(H.stars(f, [1, 4, 1, 4, 1, 4, ...f.route]), 1);
  assert.equal(H.parking(f, { ...H.initial(f), x: f.tx - 58, tow: Math.PI }).done, false);
  assert.equal(H.stars(f, []), 0);
});
test('hitch trims broken routes and rejects invalid gears and overlong logs', () => {
  const s = M.start.hitch();
  s.best[2] = [2];
  s.logs[0] = [3, 3, 3, 1];
  cabinet(A.get('hitch'), s);
  assert.deepEqual(s.logs[0], [3, 3]);
  assert.deepEqual(s.best[2], []);
  s.gears[1] = 6;
  assert.equal(M.valid('hitch', s), false);
  s.gears[1] = 0;
  s.logs[0] = Array(61).fill(1);
  assert.equal(M.valid('hitch', s), false);
});
test('toast verifies the unique seating and minimum swaps in all 16 banquets', () => {
  const T = require('../arcade/packs/toast.js');
  for (const f of T.dinners) {
    const possible = [],
      n = f.start.length,
      seats = f.start.slice();
    const check = (p, [rule, b, c]) => {
      const i = seats.indexOf(p),
        cw = [...seats.slice(i + 1), ...seats.slice(0, i)],
        near = [cw[0], cw.at(-1)];
      switch (rule) {
        case 'seat':
          return i === b;
        case 'next':
          return near.includes(b);
        case 'after':
          return cw.at(-1) === b;
        case 'face':
          return cw[n / 2 - 1] === b;
        case 'apart':
          return !near.includes(b);
        case 'two':
          return cw[1] === b || cw.at(-2) === b;
        case 'window':
          return i === b || i === c;
        case 'either':
          return near.includes(b) || near.includes(c);
        case 'flank':
          return near.includes(b) && near.includes(c);
        case 'arc':
          return cw.indexOf(b) < cw.indexOf(c);
        default:
          assert.fail(rule);
      }
    };
    function visit(i) {
      if (i === n) {
        if (f.clues.every((c, p) => check(p, c))) possible.push(seats.slice());
        return;
      }
      for (let j = i; j < n; j++) {
        [seats[i], seats[j]] = [seats[j], seats[i]];
        visit(i + 1);
        [seats[i], seats[j]] = [seats[j], seats[i]];
      }
    }
    visit(0);
    assert.deepEqual(possible, [f.target], f.name);
    const seen = new Set();
    let cycles = 0;
    for (let p of seats) {
      if (seen.has(p)) continue;
      cycles++;
      while (!seen.has(p)) {
        seen.add(p);
        p = f.target[f.start.indexOf(p)];
      }
    }
    assert.equal(T.route(f.start, f.target).length, n - cycles);
  }
});
test('toast perfect dinners survive mid-swap saves, hints and undo through real controls', () => {
  const T = require('../arcade/packs/toast.js'),
    keys = {},
    frames = [],
    g = A.get('toast');
  let s = M.start.toast();
  cabinet(g, s, keys, frames);
  for (const [j, f] of T.dinners.entries()) {
    const path = T.route(f.start, f.target);
    for (const move of path) {
      keys.h();
      assert.equal(s.mark[j], Math.floor(move / 8) + 1);
      s = JSON.parse(JSON.stringify(s));
      frames.length = 0;
      cabinet(g, s, keys, frames);
      keys[(move % 8) + 1]();
      frames[0](0.1);
      frames[0](0.2);
    }
    assert.deepEqual(s.best[j], path);
    assert.equal(T.points(f, s.best[j].length), 3);
    keys.u();
    assert.deepEqual(s.logs[j], path.slice(0, -1));
    keys.r();
    assert.deepEqual(s.logs[j], []);
    assert.deepEqual(s.best[j], path);
    keys.n();
  }
});
test('toast taps on wishes and spirits share a selection and slower wins preserve records', () => {
  const T = require('../arcade/packs/toast.js'),
    s = M.start.toast(),
    surfaces = [],
    keys = {};
  cabinet(A.get('toast'), s, keys, [], surfaces);
  const tap = surfaces[0].onpointerdown;
  tap([512, 29]);
  assert.equal(s.mark[0], 3);
  tap(T.places(6)[2]);
  assert.equal(s.mark[0], 0);
  for (const k of '1523') keys[k]();
  assert.equal(s.best[0].length, 2);
  keys.r();
  for (const k of '12121523') keys[k]();
  assert.equal(T.points(T.dinners[0], s.logs[0].length), 2);
  assert.equal(s.best[0].length, 2);
});
test('toast rejects impossible chair pairs and drops unfinished records', () => {
  const s = M.start.toast();
  s.best[0] = [3];
  cabinet(A.get('toast'), s);
  assert.deepEqual(s.best[0], []);
  for (let bad of [0, 6, 8, 18, 45, 60, -1]) {
    s.logs[0] = [bad];
    assert.equal(M.valid('toast', s), false);
  }
});
test('swell reaches every ring on all twelve breaks through step controls, resumes and shows ghosts', () => {
  const T = require('../arcade/packs/swell.js'),
    g = A.get('swell'),
    keys = {};
  let s = M.start.swell();
  cabinet(g, s, keys);
  for (const [j, f] of T.beaches.entries()) {
    const path = T.solve(f).path;
    assert.equal(path.length, f.end);
    assert.equal(T.stars(f, T.replay(f, Array(f.end).fill(1))), 0);
    for (const [t, n] of path.entries()) {
      if (t === 8) {
        s = JSON.parse(JSON.stringify(s));
        cabinet(g, s, keys);
      }
      keys['sdw'[n]]();
    }
    assert.deepEqual(s.best[j], path);
    const r = T.replay(f, s.logs[j]);
    assert.equal(r.rings, f.marks.length);
    assert.equal(T.stars(f, r), 3);
    keys.u();
    assert.equal(s.logs[j].length, f.end - 1);
    keys.v();
    keys.r();
    keys.v();
    assert.deepEqual(s.best[j], path);
    assert.deepEqual(s.logs[j], []);
    keys.n();
  }
});
test('swell live queue lasts a single beat, pauses, and avoids advancing on reload', () => {
  const s = M.start.swell(),
    keys = {},
    frames = [],
    surfaces = [];
  cabinet(A.get('swell'), s, keys, frames, surfaces);
  keys.g();
  surfaces[0].onpointerdown([100, 425]);
  for (let i = 0; i < 14; i++) frames[0](0.08);
  assert.deepEqual(s.logs[0], [0, 1]);
  keys.g();
  frames[0](1);
  assert.deepEqual(s.logs[0], [0, 1]);
  keys.g();
  keys.ArrowUp();
  frames[0](0.55);
  assert.deepEqual(s.logs[0], [0, 1, 2]);
  const more = [];
  cabinet(A.get('swell'), s, keys, more);
  more[0](1);
  assert.deepEqual(s.logs[0], [0, 1, 2]);
  keys.r();
  keys.h();
  keys.ArrowRight();
  keys.ArrowDown();
  assert.deepEqual(s.logs[0], [1, 0]);
});
test('swell tracks energy, hazards, streaks, scoring cutoffs and wipeouts', () => {
  const T = require('../arcade/packs/swell.js'),
    f = T.beaches[0],
    r = T.start();
  assert.ok(T.surf(f, r, 0).speed > T.surf(f, r, 2).speed);
  for (const [n, reason] of [
    [0, 'Caught the flats'],
    [2, 'Over the lip'],
  ]) {
    const end = T.replay(f, [n, n, n, n]);
    assert.equal(end.out, reason);
    assert.equal(T.surf(f, end, 1), null);
  }
  const last = T.beaches.at(-1);
  assert.equal(T.replay(last, Array(50).fill(1)).out, 'Foam caught up');
  for (const h of [0, 100])
    assert.ok(
      T.beaches.some((f) => Array.from({ length: f.end }, (_, j) => j).some((t) => T.hazard(f, t, h))),
    );
  for (const [rings, stars] of [
    [2, 0],
    [3, 1],
    [5, 2],
    [7, 3],
  ])
    assert.equal(T.stars(f, { ...r, t: f.end, rings }), stars);
});
test('swell discards an unfinished record and trims moves after a wipeout', () => {
  const s = M.start.swell();
  s.best[0] = [2];
  s.logs[0] = [2, 2, 2, 2, 1];
  cabinet(A.get('swell'), s);
  assert.deepEqual(s.best[0], []);
  assert.deepEqual(s.logs[0], [2, 2, 2]);
  s.logs[1] = [3];
  assert.equal(M.valid('swell', s), false);
});
test('understudy all 2520 legal shows finish, every prop cue and all endings are reachable', () => {
  const T = require('../arcade/packs/understudy.js'),
    totals = Array(12).fill(0),
    seen = new Set();
  function visit(path) {
    const r = T.play(path);
    assert.equal(r.lines.length, path.length);
    if (path.length === 8) {
      assert.ok(T.endings[r.result]);
      totals[r.result]++;
      for (const [i, l] of r.lines.entries()) {
        assert.ok(l.text && l.label);
        if (i < 7) assert.ok(T.props[l.item]);
        seen.add([i, l.p, l.linked].join('/'));
      }
      return;
    }
    for (let p = 0; p < 4; p++) if (path.filter((k) => k === p).length < 2) visit([...path, p]);
  }
  visit([]);
  assert.equal(
    totals.reduce((a, b) => a + b),
    2520,
  );
  assert.ok(totals.every((n) => n > 0));
  T.script.forEach((s, i) =>
    s[2].forEach((c, p) => {
      assert.ok(seen.has(i + '/' + p + '/false'));
      if (c[3]) assert.ok(seen.has(i + '/' + p + '/true'));
    }),
  );
});
test('understudy finishes every play through keyboard controls and archives the first cast', () => {
  const T = require('../arcade/packs/understudy.js'),
    keys = {},
    g = A.get('understudy');
  let s = M.start.understudy();
  cabinet(g, s, keys);
  for (const [j, cast] of [
    '12243431',
    '22313441',
    '12233441',
    '11334422',
    '11332442',
    '11233442',
    '11232443',
    '11223443',
    '11422343',
    '33112244',
    '41312234',
    '11223344',
  ].entries()) {
    keys.r();
    for (const k of cast) {
      keys[k]();
      s = JSON.parse(JSON.stringify(s));
      cabinet(g, s, keys);
    }
    assert.equal(T.play(s.path).result, j);
    assert.deepEqual(s.ends[j], s.path);
  }
  keys.v();
  keys.ArrowLeft();
  keys.g();
  assert.deepEqual(s.path, s.ends[11]);
  keys.u();
  assert.equal(s.path.length, 7);
  assert.equal(s.ends[11].length, 8);
  keys.r();
  keys.v();
  keys.g();
  assert.deepEqual(s.path, s.ends[0]);
});
test('understudy limited entrances and playbill protect unfinished work', () => {
  const keys = {},
    s = M.start.understudy(),
    surfaces = [];
  cabinet(A.get('understudy'), s, keys, [], surfaces);
  const tap = surfaces[0].onpointerdown;
  tap([500, 40]);
  tap([500, 40]);
  keys[3]();
  assert.deepEqual(s.path, [2, 2]);
  keys.v();
  keys[4]();
  keys.g();
  keys.r();
  keys.u();
  assert.deepEqual(s.path, [2, 2]);
  keys.v();
  keys.u();
  assert.deepEqual(s.path, [2]);
  s.path = [0, 0, 0];
  assert.equal(M.valid('understudy', s), false);
  s.path = [];
  s.ends[0] = [0, 0, 1, 1, 2, 2, 3, 3];
  cabinet(A.get('understudy'), s);
  assert.deepEqual(s.ends[0], []);
});
test('roost real coordinates beat all ten bird rivals, undo back to a human move, and replay wins', () => {
  const T = require('../arcade/packs/roost.js'),
    keys = {},
    g = A.get('roost');
  let s = M.start.roost();
  cabinet(g, s, keys);
  for (const [i, seq] of [
    'c1c2c2c4a3a4c3d3b4b3a4c4d4d3b3d3',
    'c4c3c2c1b2c3d3d4b1a1d4b4',
    'd1c1c4d4d4b2b4a4a1b2a4a2a2d2',
    'a1a2d4c4b1c2d2d1a3a2c2a2',
    'a1b1e1d1b1d1a3a4a4a2b2c2d2c1a2a5c2c4c4c1',
    'a1a2a2c2e1e2e2c2a5b5d4d5e3d2e5d5b5d5',
    'b1c1a1b2d3d2b2d2d5c5b4a4c5e5e5b5c2c1',
    'd3e3e3e5e1e2a5a4a4a2a2d2e5b5e2e4a3b2d4e4',
    'd1d2a1b1c2b3b5b4b1b3d3d4d2d4b4e4',
    'a1a2a2a4d1d2a3a4c2c1c1e1e1b4a5b5e2e3',
  ].entries()) {
    const f = T.rivals[i];
    assert.equal(
      f.board.reduce((s, v) => s + v, 0),
      0,
    );
    for (let k = 0; k < seq.length; k += 4) {
      const prior = s.logs[i].slice();
      for (const c of seq.slice(k, k + 4)) keys[c]();
      const added = s.logs[i].length - prior.length;
      assert.ok(added > 0);
      if (k === 0) {
        keys.u();
        assert.deepEqual(s.logs[i], prior);
        for (const c of seq.slice(k, k + 4)) keys[c]();
      }
      if (k === 8) {
        s = JSON.parse(JSON.stringify(s));
        cabinet(g, s, keys);
      }
    }
    const a = T.replay(f, s.logs[i]);
    assert.equal(a.r.player, 0);
    assert.ok(T.margin(a.r) > 0);
    assert.deepEqual(s.best[i], s.logs[i]);
    keys.v();
    keys.ArrowRight();
    keys.g();
    keys.u();
    keys.r();
    keys.v();
    assert.deepEqual(s.logs[i], s.best[i]);
    keys.r();
    assert.deepEqual(s.logs[i], []);
    keys.n();
  }
  // Deliberately give Pip two consecutive turns. Winning lines can
  // avoid this situation entirely.
  for (const c of 'a1a2a2a4b2b3d2d1') keys[c]();
  const before = s.logs[0].slice();
  for (const c of 'a3a4') keys[c]();
  assert.deepEqual(s.logs[0].slice(before.length), [212, 388, 363]);
  keys.u();
  assert.deepEqual(s.logs[0], before);
});
test('roost jumps exact heights, requires a star to move diagonally and banks the entire flock', () => {
  const T = require('../arcade/packs/roost.js'),
    f = T.rivals[1],
    r = T.start(f);
  assert.equal(T.moves(f, r).includes(5), false);
  r.board[5] = 2;
  r.board[15] = -3;
  assert.ok(T.moves(f, r).includes(5 * 25 + 15));
  assert.ok(!T.moves(f, r).includes(5 * 25 + 6));
  const q = T.apply(f, r, 5 * 25 + 15);
  assert.equal(q.board[5], 0);
  assert.equal(q.board[15], 0);
  assert.deepEqual(q.score, [5, 0]);
  assert.equal(r.board[5], 2);
  const a = T.apply(f, r, 1);
  assert.equal(a.board[1], 2);
});
test('roost local pointer and keyboard battles have separate save slots and cannot award wins', () => {
  const s = M.start.roost(),
    keys = {},
    surfaces = [],
    T = require('../arcade/packs/roost.js');
  cabinet(A.get('roost'), s, keys, [], surfaces);
  keys.m();
  const tap = surfaces[0].onpointerdown;
  tap([100, 100]);
  tap([210, 100]);
  assert.deepEqual(s.logs[10], [1]);
  keys.u();
  const f = T.rivals[0];
  let r = T.start(f);
  while (r.player) {
    const move = T.moves(f, r).at(-1);
    for (const i of [Math.floor(move / 25), move % 25]) {
      keys['abcd'[i % 4]]();
      keys[Math.floor(i / 4) + 1]();
    }
    r = T.apply(f, r, move);
    assert.equal(r.board.reduce((sum, v) => sum + Math.abs(v), 0) + r.score[0] + r.score[1], 16);
  }
  assert.equal(T.replay(f, s.logs[10]).r.player, 0);
  assert.deepEqual(s.best[0], []);
  keys.m();
  keys.h();
  keys.g();
  assert.ok(s.logs[0].length >= 2);
  keys.u();
  assert.deepEqual(s.logs[0], []);
});
test('roost drops illegal jumps and unfinished records', () => {
  const s = M.start.roost();
  s.logs[0] = [1, 624];
  s.best[0] = [1];
  cabinet(A.get('roost'), s);
  assert.deepEqual(s.logs[0], []);
  assert.deepEqual(s.best[0], []);
  s.logs[0] = [625];
  assert.equal(M.valid('roost', s), false);
});
test('decant solves every rack at par through real controls with mid-pour restores and replays', () => {
  const T = require('../arcade/packs/decant.js'),
    g = A.get('decant'),
    keys = {};
  let s = M.start.decant();
  cabinet(g, s, keys);
  for (const [i, f] of T.racks.entries()) {
    const path = T.solve(f.start, f.target);
    assert.equal(path.length, f.par);
    for (const m of path) {
      if (m === 16) keys.f();
      else {
        keys[Math.floor(m / 4) + 1]();
        s = JSON.parse(JSON.stringify(s));
        cabinet(g, s, keys);
        keys[(m % 4) + 1]();
      }
    }
    assert.deepEqual(s.best[i], path);
    assert.equal(T.stars(f, path.length), 3);
    keys.v();
    keys.ArrowRight();
    keys.u();
    keys.f();
    keys.r();
    keys.v();
    assert.deepEqual(s.logs[i], path);
    keys.u();
    assert.equal(s.logs[i].length, path.length - 1);
    keys.r();
    assert.deepEqual(s.logs[i], []);
    keys.n();
  }
});
test('decant reverse search includes every valid partial pour and never invents a predecessor', () => {
  const T = require('../arcade/packs/decant.js');
  for (let i = 1; i <= 4; i++)
    for (let j = 0; j <= 4; j++) {
      const r = ['R'.repeat(i), 'Y'.repeat(j), 'BY', ''],
        next = T.pour(r, 1);
      if (j === 4) {
        assert.equal(next, null);
        continue;
      }
      assert.equal(next[0].length, Math.max(i + j - 4, 0));
      assert.equal(next[1].length, Math.min(4, i + j));
      const edges = [];
      T.edges(next, true, (a, m) => {
        assert.deepEqual(T.pour(a, m), next);
        edges.push(a);
      });
      assert.ok(edges.some((a) => T.same(a, r)));
      assert.deepEqual(T.pour(T.pour(r, T.flip), T.flip), r);
    }
});
test('decant hints recover after detours, pointer cancellation and a saved full glass', () => {
  const T = require('../arcade/packs/decant.js'),
    s = M.start.decant(),
    keys = {},
    frames = [],
    surface = [];
  cabinet(A.get('decant'), s, keys, frames, surface);
  const tap = surface[0].onpointerdown;
  tap([100, 330]);
  tap([100, 330]);
  assert.equal(s.pick[0], 0);
  tap([100, 330]);
  tap([300, 320]);
  assert.equal(s.pick[0], 1);
  tap([710, 330]);
  assert.deepEqual(s.logs[0], [3]);
  frames[0](0.2);
  frames[0](0.2);
  keys.f();
  keys.f();
  keys.h();
  assert.equal(s.pick[0], 2);
  keys[1]();
  keys.f();
  assert.equal(T.stars(T.racks[0], s.best[0].length), 2);
  assert.deepEqual(T.solve(T.racks[0].target, T.racks[0].target), []);
});
test('decant best records need a solved order and invalid moves are trimmed on restore', () => {
  const s = M.start.decant();
  s.best[0] = [3];
  s.logs[0] = [1, 16];
  s.pick[0] = 4;
  cabinet(A.get('decant'), s);
  assert.deepEqual(s.logs[0], []);
  assert.deepEqual(s.best[0], []);
  assert.equal(s.pick[0], 0);
  s.logs[0] = [15];
  assert.equal(M.valid('decant', s), false);
});
test('nestfall every tree can be rescued at par through controls and saved mid-flight', () => {
  const T = require('../arcade/packs/nestfall.js'),
    g = A.get('nestfall'),
    keys = {},
    frames = [];
  let s = M.start.nestfall();
  cabinet(g, s, keys, frames);
  for (const [i, f] of T.trees.entries()) {
    const route = T.solve(f);
    assert.equal(route.length, f.par);
    for (const [j, id] of route.entries()) {
      if (j === 2) {
        s = JSON.parse(JSON.stringify(s));
        frames.length = 0;
        cabinet(g, s, keys, frames);
      }
      keys['abcdefghijkl'[id]]();
      keys[' ']();
      frames[0](0.12);
      frames[0](0.22);
    }
    assert.equal(T.stars(f, s.logs[i]), 3);
    assert.deepEqual(s.best[i], route);
    keys.v();
    keys.ArrowRight();
    keys.r();
    keys.u();
    keys.a();
    keys.v();
    assert.deepEqual(s.logs[i], route);
    keys.u();
    assert.equal(s.logs[i].length, f.par - 1);
    keys.r();
    assert.deepEqual(s.logs[i], []);
    keys.n();
  }
});
test('nestfall handles cantilevers, double drops, cracks and already settled eggs', () => {
  const T = require('../arcade/packs/nestfall.js');
  const a = T.make([
    'Tower',
    [
      [0, 1],
      [0, 1],
      [0, 4],
    ],
    [3],
    1,
  ]);
  const broken = T.move(a, a.start, 2);
  assert.equal(broken.home, 1);
  assert.ok(broken.broken);
  assert.equal(T.solve(a, broken), null);
  assert.equal(T.stars(a, [2]), 0);
  assert.equal(T.replay(a, [1, 2]).done, true);
  const b = T.make([
    'Pair',
    [
      [0, 1],
      [0, 1],
      [0, 1],
      [0, 2],
    ],
    [0, 1],
    2,
    [[0, 1]],
  ]);
  assert.deepEqual(T.move(b, b.start, 0), T.move(b, b.start, 1));
  const c = T.replay(b, [1, 3, 2]);
  assert.equal(c.home, 2);
  assert.equal(c.done, true);
});
test('nestfall pointer previews, hints and resets keep only committed pulls', () => {
  const T = require('../arcade/packs/nestfall.js'),
    s = M.start.nestfall(),
    keys = {},
    frames = [],
    surfaces = [];
  cabinet(A.get('nestfall'), s, keys, frames, surfaces);
  const tap = surfaces[0].onpointerdown;
  tap([310, 432]);
  keys.p();
  assert.equal(s.peek, 0);
  keys.u();
  assert.deepEqual(s.logs[0], []);
  tap([660, 93]);
  tap([660, 93]);
  assert.deepEqual(s.logs[0], [0]);
  keys.m();
  keys[' ']();
  keys.m();
  keys[' ']();
  assert.ok(T.replay(T.trees[0], s.logs[0]).done);
});
test('nestfall rejects duplicate beams and trims nonexistent supports', () => {
  const s = M.start.nestfall();
  s.logs[0] = [0, 0];
  assert.equal(M.valid('nestfall', s), false);
  s.logs[0] = [0, 11];
  s.best[1] = [2, 4];
  cabinet(A.get('nestfall'), s);
  assert.deepEqual(s.logs[0], [0]);
  assert.deepEqual(s.best[1], []);
});
test('vanishing all 24 proof sheets solve at full marks, with restores across the anagram boundary', () => {
  const T = require('../arcade/packs/vanishing.js'),
    keys = {},
    g = A.get('vanishing');
  let s = M.start.vanishing();
  cabinet(g, s, keys);
  assert.equal(new Set(T.pages.map((f) => f.words[0])).size, 24);
  for (const [i, f] of T.pages.entries()) {
    const seq = [
      '66133311',
      '66133321',
      '66331211',
      '75514211',
      '73321311',
      '75514221',
      '73542311',
      '71142221',
      '44414311',
      '74441221',
      '55521111',
      '66524321',
      '44431221',
      '55521221',
      '73312221',
      '75513221',
      '66143121',
      '2554442121',
      '6662334321',
      '2255311121',
      '6622231211',
      '5555112111',
      '6661221321',
      '5555141211',
    ][i];
    assert.equal(f.clues.length, f.words.length - 1);
    assert.equal([...f.words[0]].sort().join(''), [...f.words.slice(-2).join('')].sort().join(''));
    for (const n of seq) {
      const a = T.replay(f, s.logs[i]);
      assert.equal(T.suggest(f, a), Number(n) - 1);
      if (a.strip === a.bag) {
        s = JSON.parse(JSON.stringify(s));
        cabinet(g, s, keys);
      }
      keys[n]();
    }
    assert.equal(s.medals[i], 3);
    assert.deepEqual(s.logs[i], s.best[i]);
    assert.equal(T.replay(f, s.best[i]).built, f.words.at(-1));
    keys.v();
    keys.ArrowRight();
    keys.r();
    keys.u();
    keys[1]();
    keys.v();
    assert.deepEqual(s.logs[i], s.best[i]);
    keys.r();
    assert.deepEqual(s.logs[i], []);
    keys.n();
  }
  assert.equal(
    s.medals.reduce((a, b) => a + b),
    72,
  );
});
test('vanishing pointer erases exactly one tile and undo retains wrong-word and hint flags for the attempt', () => {
  const s = M.start.vanishing(),
    keys = {},
    surfaces = [],
    frames = [];
  cabinet(A.get('vanishing'), s, keys, frames, surfaces);
  surfaces[0].onpointerdown([128, 158]);
  assert.deepEqual(s.logs[0], [0]);
  keys.h();
  keys[1]();
  frames[0](0.05);
  assert.equal(s.errors[0], 1);
  keys[1]();
  assert.equal(s.logs[0].length, 2);
  keys.u();
  keys.u();
  for (const k of '66133311') keys[k]();
  assert.equal(s.medals[0], 1);
  keys.r();
  for (const k of '66133311') keys[k]();
  assert.equal(s.medals[0], 3);
});
test('vanishing duplicate tiles can be removed in either valid order, misplaced scraps can be undone', () => {
  const T = require('../arcade/packs/vanishing.js'),
    f = T.pages[0];
  const r = T.replay(f, [6, 5, 0, 2]);
  assert.equal(r.strip, 'HTBA');
  assert.equal(T.suggest(f, T.act(f, r, 0)), -1);
  assert.equal(T.replay(f, [6, 5, 0, 2, 2, 2, 1, 0]).done, true);
});
test('vanishing stale proof sheets do not grant stars or allow invalid indexes', () => {
  const s = M.start.vanishing();
  s.logs[0] = [7];
  s.medals[0] = 3;
  s.best[0] = [7];
  cabinet(A.get('vanishing'), s);
  assert.deepEqual(s.logs[0], []);
  assert.equal(s.medals[0], 0);
  s.logs[0] = [8];
  assert.equal(M.valid('vanishing', s), false);
});
test('highwire every bell can be rung on all twelve crossings with saved controls', () => {
  const T = require('../arcade/packs/highwire.js'),
    g = A.get('highwire'),
    keys = {},
    frames = [];
  let s = M.start.highwire();
  cabinet(g, s, keys, frames);
  for (const [i, f] of T.stages.entries()) {
    assert.equal(f.bells.length, f.end);
    assert.equal(T.replay(f, Array(f.end).fill(1)).out, true);
    const solution = T.solve(f);
    for (const [k, d] of solution.path.entries()) {
      if (k === 5) {
        s = JSON.parse(JSON.stringify(s));
        frames.length = 0;
        cabinet(g, s, keys, frames);
      }
      keys['asd'[d]]();
      frames[0](0.06);
      frames[0](0.23);
    }
    assert.equal(T.replay(f, s.logs[i]).bells, f.total);
    assert.equal(T.stars(f, solution.r), 3);
    assert.deepEqual(s.best[i], solution.path);
    keys.v();
    keys.ArrowRight();
    keys.r();
    keys.u();
    keys.a();
    keys.g();
    keys.v();
    assert.deepEqual(s.logs[i], s.best[i]);
    keys.u();
    assert.equal(s.logs[i].length, f.end - 1);
    keys.r();
    assert.deepEqual(s.logs[i], []);
    keys.n();
  }
});
test('highwire drift, recovery, falls, thresholds and live input', () => {
  const T = require('../arcade/packs/highwire.js'),
    f = T.stages[0],
    a = T.walk(f, T.start(), 2),
    b = T.walk(f, a, 1);
  assert.ok(b.angle > a.angle);
  assert.ok(T.walk(f, b, 0).angle < b.angle);
  const fall = T.replay(f, [0, 0, 0, 0]);
  assert.equal(fall.out, true);
  assert.equal(T.solve(f, fall), null);
  assert.equal(T.stars(f, { step: 12, bells: 1 }), 1);
  assert.equal(T.stars(f, { step: 12, bells: 2 }), 2);
  const keys = {},
    s = M.start.highwire(),
    frames = [],
    surfaces = [];
  cabinet(A.get('highwire'), s, keys, frames, surfaces);
  keys.p();
  keys.g();
  surfaces[0].onpointerdown([779, 455]);
  for (let i = 0; i < 17; i++) frames[0](0.08);
  assert.deepEqual(s.logs[0], [2, 1]);
  keys.g();
  frames[0](2);
  assert.deepEqual(s.logs[0], [2, 1]);
  keys.h();
  keys.a();
  assert.deepEqual(s.logs[0], [2, 1, 0]);
});
test('highwire trims a fall and rejects corrupt records and unsupported input', () => {
  const s = M.start.highwire();
  s.logs[0] = [0, 0, 0, 0];
  s.best[0] = [1, 0];
  cabinet(A.get('highwire'), s);
  assert.deepEqual(s.logs[0], [0, 0]);
  assert.deepEqual(s.best[0], []);
  s.logs[1] = [3];
  assert.equal(M.valid('highwire', s), false);
});
test('tandem dives reach all twelve optimum hauls through controls with mid-dive restores', () => {
  const T = require('../arcade/packs/tandem.js'),
    keys = {},
    frames = [],
    g = A.get('tandem');
  let s = M.start.tandem();
  cabinet(g, s, keys, frames);
  for (const [i, seq] of [
    'qtssgfegfx',
    'qwtaqtrrgagfx',
    'qwawswterrrdfx',
    'wswswtrrfrfx',
    'qwswswtrrffetrx',
    'qtqtsssgfrgffx',
    'qwswtetrragfgdx',
    'wswswswtrrfrfrgfx',
    'qwswswtetrrrgfgfx',
    'qwswswtrterdrgdgfx',
    'qtawtsqsgagfrfrgfx',
    'qwswswswtrrrfffterx',
  ].entries()) {
    const f = T.sites[i];
    assert.equal(T.solve(f).value, f.target);
    const deepOnly = { ...f, cache: f.cache.slice(-1) };
    assert.ok(T.solve(deepOnly));
    for (const [j, k] of [...seq].entries()) {
      if (j === 6) {
        s = JSON.parse(JSON.stringify(s));
        frames.length = 0;
        cabinet(g, s, keys, frames);
      }
      keys[k]();
      frames[0](0.08);
      frames[0](0.2);
      const r = T.replay(f, s.logs[i]);
      assert.equal(r.count, j + 1);
      assert.ok(T.reserve(f, r) <= r.air);
    }
    assert.equal(T.stars(f, T.replay(f, s.best[i])), 3);
    keys.v();
    keys.ArrowRight();
    keys.u();
    keys.z();
    keys.s();
    keys.v();
    assert.deepEqual(s.logs[i], s.best[i]);
    keys.u();
    assert.ok(!T.replay(f, s.logs[i]).done);
    keys.z();
    assert.deepEqual(s.logs[i], []);
    keys.n();
  }
});
test('tandem reserve agrees with independent joint ascent costs on loaded routes', () => {
  const T = require('../arcade/packs/tandem.js');
  function cost(f, a, b, u, v) {
    if (a + b === 0) return 0;
    let best = Infinity;
    for (let d = 1; d <= 2; d++) {
      if (a >= d && Math.abs(a - d - b) <= f.rope)
        best = Math.min(best, d + u + Number(b > 0) + cost(f, a - d, b, u, v));
      if (b >= d && Math.abs(b - d - a) <= f.rope)
        best = Math.min(best, d + v + Number(a > 0) + cost(f, a, b - d, u, v));
    }
    return best;
  }
  for (const f of T.sites) {
    const a = f.rope + 1,
      b = 3;
    assert.equal(T.reserve(f, { ...T.start(f), pos: [a, b], loads: [1, 2] }), cost(f, a, b, 1, 2));
  }
});
test('tandem rope, cargo, lifting, unloading, and safe docking rules are enforced', () => {
  const T = require('../arcade/packs/tandem.js'),
    f = T.sites[0];
  const a = T.replay(f, [1]);
  assert.equal(T.swim(f, a, 1), null);
  const b = T.swim(f, a, 4);
  assert.equal(T.swim(f, b, 4), null);
  assert.equal(T.swim(f, b, 10), null);
  assert.equal(T.swim(f, { ...a, loads: [3, 0] }, 4), null);
  const c = T.swim(f, b, 3);
  assert.equal(c.air, b.air - 3);
  assert.deepEqual(c.loads, [0, 0]);
  assert.equal(T.stars(f, T.swim(f, c, 10)), 1);
  assert.equal(T.solve(f, { ...b, air: 0 }), null);
});
test('tandem touch controls, plan and validation handle interrupted journeys', () => {
  const keys = {},
    s = M.start.tandem(),
    surfaces = [];
  s.logs[0] = [1, 1];
  s.best[0] = [1];
  cabinet(A.get('tandem'), s, keys, [], surfaces);
  assert.deepEqual(s.logs[0], [1]);
  assert.deepEqual(s.best[0], []);
  keys.z();
  keys.p();
  const tap = surfaces[0].onpointerdown;
  tap([550, 150]);
  tap([399, 91]);
  assert.deepEqual(s.logs[0], [0, 4]);
  s.logs[0] = [11];
  assert.equal(M.valid('tandem', s), false);
});
test('snowroll solves every trail at par through keyboard controls and resumes mid-roll', () => {
  const G = require('../arcade/packs/snowroll.js'),
    keys = {},
    wins = [
      'ddddd',
      'dwdddd',
      'ddssadddwd',
      'dddswdddsssad',
      'ssddaawwdddsdd',
      'sssddwdddaawsddww',
      'wwdassdddwsdddwwww',
      'ddaasssdsddwwdddww',
      'dddddwsdaaaaaawwddwwaa',
      'ddssssdawwwddwdasswwdd',
      'sssddaawwwdsddwdddssswww',
      'wwwwdassddsdsdawawwdwddd',
      'sswwdddsssdsawwwdassdsddwwww',
      'wwddwsddddwsaaaaaawwddddssddww',
    ];
  let s = M.start.snowroll();
  cabinet(A.get('snowroll'), s, keys);
  for (const [i, path] of wins.entries()) {
    const f = G.fields[i];
    assert.equal(G.solve(f).length, f.par);
    for (let j = 0; j < path.length; j++) {
      keys[path[j]]();
      if (j === 3) {
        s = JSON.parse(JSON.stringify(s));
        cabinet(A.get('snowroll'), s, keys);
      }
    }
    assert.deepEqual(
      s.best[i],
      Array.from(path, (k) => 'wdsa'.indexOf(k)),
    );
    assert.equal(G.stars(f, s.best[i]), 3);
    keys.n();
  }
  assert.equal(s.page, 0);
});
test('snowroll refreezing is free but the same snow cannot be harvested twice', () => {
  const { field, replay, step } = require('../arcade/packs/snowroll.js'),
    f = field(['test', ['S**2|F'], 1, 5]);
  assert.equal(replay(f, [1, 3, 1]).mass, 2);
  const a = replay(f, [1, 1, 1, 3, 1, 1]);
  assert.equal(a.mass, 1);
  assert.equal(step(f, { ...a, pos: 3, mass: 3 }, 1), null);
  assert.equal(step(f, { ...a, pos: 2, mass: 2, used: 0 }, 1), null);
  assert.equal(step(f, a, 1).done, true);
});
test('snowroll taps, hints and best roll review keep the active trail intact', () => {
  const s = M.start.snowroll(),
    keys = {},
    surfaces = [];
  cabinet(A.get('snowroll'), s, keys, [], surfaces);
  for (let i = 0; i < 5; i++) {
    keys.h();
    surfaces[0].onpointerdown([790, 346]);
  }
  assert.equal(s.best[0].length, 5);
  keys.u();
  keys.v();
  keys.ArrowRight();
  keys.ArrowLeft();
  keys.r();
  keys.d();
  assert.equal(s.logs[0].length, 4);
  keys.v();
  keys.r();
  surfaces[0].onpointerdown([460, 233]);
  assert.deepEqual(s.logs[0], [1]);
  assert.equal(s.best[0].length, 5);
});
test('snowroll checks save bounds and discards impossible finishes', () => {
  const s = M.start.snowroll();
  s.logs[0] = [1, 0, 2];
  s.best[0] = [0];
  cabinet(A.get('snowroll'), s);
  assert.deepEqual(s.logs[0], [1]);
  assert.deepEqual(s.best[0], []);
  s.logs[0] = [4];
  assert.ok(!M.valid('snowroll', s));
  s.logs[0] = Array(81).fill(0);
  assert.ok(!M.valid('snowroll', s));
});
test('wipers lets the frog finish all twelve drives at par through real controls', () => {
  const G = require('../arcade/packs/wipers.js'),
    s = M.start.wipers(),
    frames = [],
    keys = {},
    paths = [
      'wwww',
      'wwddww',
      'dawawaaawwdaa',
      'dwddaawdwwdddswd',
      'aawwwdddsddsawawwa',
      'eaaawdwwwdddaaeaa',
      'wswswdwwwssdddedwwa',
      'wwsadsddwedwwwaaaaaa',
      'wwwwdswdddddssseawwwa',
      'wwwwaaaaasasedddswaww',
      'addadddaaaadadaawwwwdddswddd',
      'dawsddewdwsseaaawwsswsaawawwweddd',
    ];
  cabinet(A.get('wipers'), s, keys, frames);
  for (const [i, path] of paths.entries()) {
    const f = G.trips[i],
      r = s.runs[i];
    for (const k of path) {
      assert.equal(G.forecast(f, r, 'wdsae'.indexOf(k)), true);
      keys[k]();
      for (let j = 0; j < 15; j++) frames[0](1 / 30);
    }
    assert.ok(G.won(f, r), f.name);
    assert.equal(s.best[i], path.length * 15);
    assert.ok(s.best[i] <= f.par * 30);
    keys.n();
  }
});
test('wipers blade contacts depend on cover and airborne timing', () => {
  const G = require('../arcade/packs/wipers.js'),
    f = G.trips[1],
    r = G.start(f);
  G.launch(f, r, 0);
  for (let i = 0; i < 30; i++) G.tick(f, r);
  assert.equal(r.hit, true);
  assert.equal(r.pos, 23);
  const a = G.start(f);
  for (let i = 0; i < 400; i++) G.tick(f, a);
  assert.equal(a.hit, false);
  assert.equal(G.contact([10, 10], [0, 0, 10, 10]), true);
  assert.equal(G.contact([70, 70], [0, 0, 10, 10]), false);
  assert.equal(G.target(f, 6, 1), -1);
  assert.equal(G.target(G.trips[2], 12, 2), -1);
});
test('wipers restores midair, pauses until resumed and buffers one touch direction', () => {
  const s = M.start.wipers(),
    frames = [],
    keys = {},
    pads = [];
  cabinet(A.get('wipers'), s, keys, frames, pads);
  pads[0].onpointerdown([380, 300]);
  for (let i = 0; i < 6; i++) frames[0](1 / 30);
  const copy = JSON.parse(JSON.stringify(s)),
    frames2 = [];
  cabinet(A.get('wipers'), copy, keys, frames2);
  assert.deepEqual(copy, s);
  keys.p();
  keys.w();
  for (let i = 0; i < 24; i++) frames2[0](1 / 30);
  assert.equal(copy.runs[0].pos, 17);
  assert.equal(copy.runs[0].bugs, 3);
  keys.p();
  frames2[0](0.05);
  assert.equal(copy.runs[0].t, 30);
  keys.f();
  keys.p();
  frames2[0](2 / 30);
  assert.equal(copy.runs[0].t, 31);
  keys.r();
  assert.equal(copy.runs[0].t, 0);
});
test('wipers validates flight state and does not grant a clear for an early exit', () => {
  const s = M.start.wipers(),
    G = require('../arcade/packs/wipers.js'),
    f = G.trips[0];
  const r = (s.runs[0] = G.start(f));
  r.pos = r.to = f.home;
  assert.ok(!G.won(f, r));
  r.jump = 16;
  assert.equal(M.valid('wipers', s), false);
  r.jump = 0;
  r.bugs = 8;
  assert.equal(M.valid('wipers', s), false);
  r.bugs = 0;
  r.t = 26999;
  G.tick(f, r);
  assert.equal(r.hit, true);
});
test('belfry independently checks par and completes each score through simultaneous changes', () => {
  const G = require('../arcade/packs/belfry.js'),
    s = M.start.belfry(),
    keys = {},
    paths = [
      [5, 18],
      [18, 8, 5],
      [5, 10, 21],
      [18, 9, 18],
      [1, 5, 18, 21],
      [10, 21, 9, 21],
      [10, 18, 4, 2, 9],
      [21, 18, 8, 5, 9],
      [8, 16, 1, 10, 4, 18],
      [8, 4, 2, 16, 9, 21],
      [16, 4, 4, 4, 10, 21, 9],
      [10, 21, 10, 21, 10, 21],
    ];
  cabinet(A.get('belfry'), s, keys);
  for (const [i, path] of paths.entries()) {
    const f = G.songs[i];
    assert.equal(G.solve(f).cost, f.par);
    for (const m of path) {
      for (let j = 0; j < 5; j++) if (m & (1 << j)) keys[j + 1]();
      keys.Enter();
    }
    assert.deepEqual(s.best[i], path);
    assert.equal(G.replay(f, path).spent, f.par);
    keys.n();
  }
  assert.equal(s.page, 12);
});
test('belfry detects an unreachable future cue even when the current row fits', () => {
  const G = require('../arcade/packs/belfry.js'),
    f = G.songs[2],
    a = G.replay(f, [1]);
  assert.equal(a.row, 'DCEGAB');
  assert.equal(G.solve(f, a), null);
  assert.ok(G.solve(f, G.replay(f, [5])));
  assert.equal(G.replay(f, [3]).rows.length, 0);
  assert.equal(G.replay(f, [0]).rows.length, 0);
});
test('belfry overlapping toggles replace a pair, preserve independent bells and survive reload', () => {
  const s = M.start.belfry(),
    keys = {},
    pads = [];
  cabinet(A.get('belfry'), s, keys, [], pads);
  keys['2']();
  keys['3']();
  keys.Enter();
  assert.deepEqual(s.logs[0], []);
  pads[0].onpointerdown([107, 185]);
  assert.equal(s.pending[0], 5);
  const v = JSON.parse(JSON.stringify(s));
  cabinet(A.get('belfry'), v, keys);
  keys.Enter();
  keys['2']();
  keys['5']();
  keys.Enter();
  keys.u();
  assert.deepEqual(v.logs[0], [5]);
  assert.deepEqual(v.best[0], [5, 18]);
  keys.r();
  assert.deepEqual(v.best[0], [5, 18]);
});
test('belfry studio plays a saved composition without awarding campaign stars', () => {
  const s = M.start.belfry(),
    keys = {},
    frames = [];
  const click = cabinet(A.get('belfry'), s, keys, frames);
  keys.j();
  keys.m();
  for (let i = 0; i < 8; i++) {
    keys[1 + (i % 5)]();
    keys.Enter();
  }
  click('Listen');
  for (let i = 0; i < 260; i++) frames[0](0.05);
  assert.equal(s.logs[12].length, 8);
  assert.equal(s.best.flat().length, 0);
  assert.equal(s.mute, true);
  s.pending[12] = 32;
  assert.ok(!M.valid('belfry', s));
});
test('mush completes all twelve races at proven gold pace with the keyboard', () => {
  const G = require('../arcade/packs/mush.js'),
    s = M.start.mush(),
    keys = {},
    paths = [
      [1, 6, 11, 12],
      [13, 6, 8, 3, 12],
      [6, 8, 3, 13, 4],
      [11, 12, 1, 6, 11, 12],
      [1, 6, 8, 3, 9, 7, 12],
      [13, 6, 8, 7, 3, 13, 2, 8],
      [2, 13, 4, 2, 11, 13, 6, 12, 1],
      [13, 8, 1, 7, 14, 9, 16, 12, 2, 9, 4],
      [13, 1, 6, 11, 12, 3, 16, 6, 6, 11, 12, 1],
      [3, 14, 9, 4, 16, 3, 14, 9, 4, 3, 14, 9, 4],
      [6, 8, 3, 9, 7, 14, 16, 2, 7, 12, 1, 6, 11, 1],
      [1, 14, 6, 8, 13, 4, 16, 12, 2, 9, 7, 12, 11, 4, 2],
    ];
  cabinet(A.get('mush'), s, keys);
  for (const [i, path] of paths.entries()) {
    const f = G.tracks[i];
    assert.equal(G.solve(f).value, G.golds[i]);
    for (const p of path) {
      if (p === 16) keys.c();
      else {
        keys[1 + (p >> 2)]();
        keys[1 + (p % 4)]();
        keys.Enter();
      }
    }
    assert.deepEqual(s.best[i], path);
    assert.equal(G.medals(i, s.logs[i]), 3);
    assert.equal(G.replay(f, path).total, G.golds[i]);
    keys.n();
  }
});
test('mush scores fresh teams and relay bonuses, rejects exhausted dogs and protects camp', () => {
  const G = require('../arcade/packs/mush.js'),
    f = G.tracks[0],
    a = G.run(f, G.start(), 1);
  assert.equal(a.total, 13);
  assert.deepEqual(a.energy, [2, 3, 4, 4]);
  const b = G.run(f, a, 6);
  assert.equal(b.relay, 3);
  assert.equal(b.steer, 5);
  assert.equal(G.run(f, b, 4), null);
  assert.equal(G.run(f, a, 16), null);
  const camp = G.run(G.tracks[11], a, 16);
  assert.equal(camp.total, 8);
  assert.deepEqual(camp.energy, [3, 4, 4, 4]);
  assert.equal(camp.wheel, -1);
  assert.equal(G.run(G.tracks[11], camp, 16), null);
  assert.equal(G.run(f, b, 5), null);
});
test('mush restores a half-picked pair and keeps a personal best separate from review', () => {
  const s = M.start.mush(),
    keys = {},
    pads = [];
  cabinet(A.get('mush'), s, keys, [], pads);
  pads[0].onpointerdown([107, 301]);
  const v = JSON.parse(JSON.stringify(s));
  cabinet(A.get('mush'), v, keys);
  for (const k of '2.23.34.41.') keys[k === '.' ? 'Enter' : k]();
  assert.deepEqual(v.best[0], [1, 6, 11, 12]);
  keys.r();
  keys['3']();
  keys.ArrowRight();
  keys.v();
  keys.ArrowRight();
  keys.u();
  keys.v();
  assert.equal(v.leads[0], 2);
  assert.deepEqual(v.logs[0], []);
  assert.deepEqual(v.best[0], [1, 6, 11, 12]);
});
test('mush ignores illegal pairs and validates the whole team roster', () => {
  const s = M.start.mush();
  s.logs[0] = [1, 5, 11, 12];
  s.best[0] = [1, 5, 11, 12];
  cabinet(A.get('mush'), s);
  assert.deepEqual(s.logs[0], [1]);
  assert.deepEqual(s.best[0], []);
  s.rears[0] = 5;
  assert.ok(!M.valid('mush', s));
});
test('darkroom has exactly one clean solution per plate and all play through real controls', () => {
  const G = require('../arcade/packs/darkroom.js'),
    keys = {},
    wins = [
      [0, 2],
      [0, 5],
      [0, 1, 2],
      [0, 4, 9],
      [1, 3, 6],
      [1, 3, 6],
      [0, 3, 5, 8],
      [0, 9, 11, 14],
      [2, 5, 6, 7],
      [4, 7, 12, 15],
      [0, 5, 7, 18, 19],
      [3, 9, 10, 16, 22],
      [8, 9, 14, 20, 25],
      [1, 8, 13, 20, 25, 26],
    ];
  let s = M.start.darkroom();
  cabinet(A.get('darkroom'), s, keys);
  for (const [i, frames] of wins.entries()) {
    const f = G.plates[i];
    assert.deepEqual(G.solve(f, [], true), [frames]);
    for (const n of frames) {
      for (let k = s.frames[i]; k < n; k++) keys.ArrowRight();
      keys.Enter();
      s = JSON.parse(JSON.stringify(s));
      cabinet(A.get('darkroom'), s, keys);
    }
    assert.deepEqual(s.album[i], frames);
    keys.r();
    assert.deepEqual(s.logs[i], []);
    keys.v();
    assert.deepEqual(s.logs[i], frames);
    keys.n();
  }
  assert.equal(s.page, 0);
});
test('darkroom distinguishes stray light, a double exposure and an incomplete image', () => {
  const G = require('../arcade/packs/darkroom.js'),
    f = G.plates[0];
  assert.ok(G.negative(f, [0, 1]).extra);
  assert.ok(G.negative(f, [0, 4]).burn);
  assert.equal(G.negative(f, [0]).left, 2);
  assert.equal(G.solve(f, [4]).length, 0);
  assert.deepEqual(G.solve(f, [2]), [[0]]);
  assert.ok(G.negative(f, [2, 0]).done);
});
test('darkroom filters by spot, scans, stops on a tap and removes mistaken shots', () => {
  const s = M.start.darkroom(),
    keys = {},
    frames = [],
    pads = [];
  const click = cabinet(A.get('darkroom'), s, keys, frames, pads),
    tap = (x, y) => pads[0].onpointerdown([x, y]);
  tap(280, 140);
  click('Clear filter');
  keys.p();
  frames[0](0.66);
  assert.equal(s.frames[0], 1);
  tap(510, 89);
  frames[0](1);
  assert.equal(s.frames[0], 0);
  tap(600, 418);
  keys.h();
  tap(624, 89);
  keys.Enter();
  assert.deepEqual(s.album[0], [0, 2]);
  keys.u();
  assert.deepEqual(s.logs[0], [0]);
  keys.v();
  assert.deepEqual(s.logs[0], [0, 2]);
});
test('darkroom rejects bad negatives and normalizes out-of-reel frames on load', () => {
  const s = M.start.darkroom();
  s.album[0] = [0, 4];
  s.logs[0] = [1, 29, 1];
  s.frames[0] = 28;
  cabinet(A.get('darkroom'), s);
  assert.deepEqual(s.logs[0], [1]);
  assert.deepEqual(s.album[0], []);
  assert.equal(s.frames[0], 4);
  s.logs[0] = [30];
  assert.ok(!M.valid('darkroom', s));
});
test('hoopjet lands every peg within par and resumes midflight on all twelve tanks', () => {
  const G = require('../arcade/packs/hoopjet.js'),
    keys = {},
    wins = [
      '030000',
      '311013000',
      '0222223000',
      '0202000001010000',
      '110000000111111000',
      '010002000322122000',
      '0202201000310113000',
      '02011022000000222222002200',
      '0300001111101100010100000',
      '010001100120000133230000',
      '20001301000020020000001010000',
      '112222220000122202000011220000000000201000',
    ];
  let s = M.start.hoopjet();
  cabinet(A.get('hoopjet'), s, keys);
  for (const [i, code] of wins.entries()) {
    const f = G.tanks[i];
    for (let j = 0; j < code.length; j++) {
      keys['sdaw'[code[j]]]();
      if (j === 2) {
        s = JSON.parse(JSON.stringify(s));
        cabinet(A.get('hoopjet'), s, keys);
      }
    }
    const a = G.replay(f, s.logs[i]);
    assert.equal(G.stars(f, a), 3, f.name);
    assert.deepEqual(s.best[i], [...code].map(Number));
    keys.n();
  }
});
test('hoopjet catches from above only, counts each peg once and reflects off bumpers', () => {
  const G = require('../arcade/packs/hoopjet.js'),
    f = G.tanks[0];
  const up = G.motion(f, G.start(f), 3);
  assert.ok(up.y < 285);
  assert.equal(up.filled, 0);
  const down = G.motion(f, { ...up, y: 281, vy: 24 }, 0);
  assert.equal(down.filled, 1);
  assert.equal(G.motion(f, down, 0), null);
  assert.equal(G.motion(f, { ...up, x: 380, y: 281, vy: 24 }, 0).filled, 0);
  const hit = G.motion({ ...f, rocks: [[395, 254]] }, { ...up, x: 310, y: 254, vx: 55, vy: -7 }, 0);
  assert.ok(hit.vx < 0);
  assert.equal(G.motion(f, { ...up, t: 120 }, 0), null);
});
test('hoopjet continuous flow queues a stroke, plays a best run and keeps current shots', () => {
  const s = M.start.hoopjet(),
    keys = {},
    frames = [],
    pads = [];
  cabinet(A.get('hoopjet'), s, keys, frames, pads);
  const tick = () => {
    for (let i = 0; i < 4; i++) frames[0](0.08);
  };
  pads[0].onpointerdown([401, 165]);
  keys.p();
  pads[0].onpointerdown([230, 410]);
  tick();
  assert.deepEqual(s.logs[0], [3]);
  for (let i = 0; i < 5; i++) tick();
  assert.deepEqual(s.best[0], [3, 0, 0, 0, 0, 0]);
  keys.r();
  keys.d();
  keys.v();
  for (let i = 0; i < 8; i++) tick();
  keys.w();
  keys.r();
  keys.u();
  keys.v();
  assert.deepEqual(s.logs[0], [1]);
});
test('hoopjet checks input bounds and trims moves after a finish', () => {
  const s = M.start.hoopjet();
  s.logs[0] = [3, 0, 0, 0, 0, 0, 1];
  s.best[0] = [1, 1];
  cabinet(A.get('hoopjet'), s);
  assert.equal(s.logs[0].length, 6);
  assert.equal(s.best[0].length, 6);
  s.logs[0] = [4];
  assert.ok(!M.valid('hoopjet', s));
  s.logs[0] = Array(121).fill(0);
  assert.ok(!M.valid('hoopjet', s));
});
test('tribute coach finds optimal payouts on all vaults and the seal improves every advanced score', () => {
  const G = require('../arcade/packs/tribute.js'),
    keys = {},
    s = M.start.tribute();
  cabinet(A.get('tribute'), s, keys);
  for (const [i, f] of G.tables.entries()) {
    const plan = G.solve(f);
    assert.equal(plan.gain, f.par);
    if (f.seal) assert.ok(G.solve({ ...f, seal: false }).gain < f.par);
    for (const p of plan.path) {
      keys.h();
      keys.Enter();
      const r = G.replay(f, s.logs[i]);
      assert.equal(r.bank + r.tax + G.sum(r.left), f.total);
      assert.equal(s.logs[i].at(-1), p);
    }
    assert.deepEqual(s.best[i], plan.path);
    assert.equal(G.stars(f, G.replay(f, s.best[i])), 3);
    keys.n();
  }
});
test('tribute charges proper divisors and awards leftovers to the goblin', () => {
  const G = require('../arcade/packs/tribute.js'),
    f = G.tables[0],
    a = G.take(G.start(f), 6);
  assert.deepEqual(G.coins(a.paid), [1, 2, 3]);
  assert.deepEqual(G.coins(a.left), [4, 5]);
  assert.ok(G.over(a));
  assert.equal(G.stars(f, a), 0);
  assert.equal(G.take(a, 5), null);
  assert.equal(G.take(G.start(f), 30), null);
});
test('tribute preserves the spared divisor after reloading the citadel and blocks a second seal', () => {
  const G = require('../arcade/packs/tribute.js'),
    s = M.start.tribute(),
    keys = {},
    pads = [];
  cabinet(A.get('tribute'), s, keys, [], pads);
  keys.j();
  for (const n of [23, 14, 16]) {
    pads[0].onpointerdown([
      284 + (((n - 1) % 6) - 2.5) * 89,
      229 + (Math.floor((n - 1) / 6) - 1.5) * 88,
    ]);
    if (n === 16) keys.s();
    keys.Enter();
  }
  const v = JSON.parse(JSON.stringify(s));
  cabinet(A.get('tribute'), v, keys);
  const a = G.replay(G.tables[11], v.logs[11]);
  assert.equal(a.keep, 8);
  assert.equal(a.seal, false);
  assert.equal(a.bank, 53);
  assert.equal(G.take(a, 48), null);
  for (let i = 0; i < 7; i++) {
    keys.h();
    keys.Enter();
  }
  assert.equal(G.replay(G.tables[11], v.best[11]).bank, 185);
  keys.u();
  keys.v();
  keys.ArrowRight();
  keys.u();
  keys.r();
  keys.v();
  assert.equal(v.logs[11].length, 9);
});
test('tribute truncates invalid picks and rejects out-of-range codes', () => {
  const s = M.start.tribute();
  s.logs[0] = [5, 5, 4, 6];
  s.best[0] = [1, 1];
  cabinet(A.get('tribute'), s);
  assert.deepEqual(s.logs[0], [5]);
  assert.deepEqual(s.best[0], []);
  s.logs[1] = [49];
  assert.ok(!M.valid('tribute', s));
});
test('icingwheel pipes every cake in continuous play and reviews the entire recording', () => {
  const G = require('../arcade/packs/icingwheel.js'),
    s = M.start.icingwheel(),
    keys = {},
    frames = [];
  cabinet(A.get('icingwheel'), s, keys, frames);
  for (const [i, f] of G.cakes.entries()) {
    keys.p();
    for (const lane of f.plan) {
      keys[lane]();
      for (let k = 0; k < 10; k++) frames[0](f.period / 10 + 0.00001);
    }
    assert.deepEqual(s.best[i], f.plan);
    assert.equal(G.rate(f, s.best[i]).stars, 3);
    keys.v();
    for (let k = 0; k < f.plan.length; k++) keys.Enter();
    keys.v();
    keys.n();
  }
  assert.equal(s.page, 12);
});
test('icingwheel single steps restore after refresh and score accuracy without forgetting a better cake', () => {
  const G = require('../arcade/packs/icingwheel.js'),
    s = M.start.icingwheel(),
    keys = {};
  cabinet(A.get('icingwheel'), s, keys);
  for (let i = 0; i < 4; i++) keys.Enter();
  const v = JSON.parse(JSON.stringify(s));
  cabinet(A.get('icingwheel'), v, keys);
  for (const lane of G.cakes[0].plan.slice(4)) {
    keys[lane]();
    keys.Enter();
  }
  keys.u();
  keys[3]();
  keys.Enter();
  assert.equal(G.rate(G.cakes[0], v.logs[0]).stars, 2);
  assert.equal(G.rate(G.cakes[0], v.best[0]).stars, 3);
  keys.r();
  for (let i = 0; i < 16; i++) keys.Enter();
  assert.equal(G.rate(G.cakes[0], v.logs[0]).stars, 0);
});
test('icingwheel studio paints and erases by lane, clears with undo and preserves orders', () => {
  const s = M.start.icingwheel(),
    keys = {},
    pads = [];
  cabinet(A.get('icingwheel'), s, keys, [], pads);
  keys.Enter();
  keys.t();
  const tap = (x, y) => pads[0].onpointerdown([x, y]);
  tap(239, 58);
  tap(371, 237);
  tap(239, 321);
  assert.equal(s.custom[0], 1);
  assert.equal(s.custom[6], 2);
  assert.equal(s.custom[12], 3);
  tap(371, 237);
  assert.equal(s.custom[6], 0);
  keys.u();
  keys.r();
  assert.ok(!s.custom.some(Boolean));
  keys.u();
  assert.equal(s.custom[6], 2);
  keys.t();
  assert.deepEqual(s.logs[0], [1]);
  assert.equal(s.best.flat().length, 0);
  s.history.push([24, Array(24).fill(0)]);
  assert.ok(!M.valid('icingwheel', s));
});
test('icingwheel supports slower play and does not keep spinning on a different order', () => {
  const s = M.start.icingwheel(),
    keys = {},
    frames = [];
  cabinet(A.get('icingwheel'), s, keys, frames);
  keys.p();
  keys.f();
  for (let i = 0; i < 16; i++) frames[0](0.06);
  assert.equal(s.logs[0].length, 0);
  for (let i = 0; i < 6; i++) frames[0](0.06);
  assert.deepEqual(s.logs[0], [1]);
  keys.n();
  for (let i = 0; i < 30; i++) frames[0](0.06);
  assert.equal(s.logs[1].length, 0);
});
test('daylight has exactly one planting plan per garden and grants each garden once', () => {
  const G = require('../arcade/packs/daylight.js'),
    s = M.start.daylight(),
    keys = {},
    plans = [
      '1',
      '2',
      'dd1d1',
      'd1d2',
      'dddd1d2',
      'dd2d1d1',
      'dd2d2d1',
      'd2d1d2dd1',
      '2dd2d1dd2',
      'd2ddd2d1dd1',
      'ddd2dd1d2d1d1',
      '1dd2ddd1dd2d2',
      'ddd2d2d1d1d1d2',
      '2d1dddd2d1d1dd2',
      '2dddd2d1d1d1d2',
      '1d1d1d1d2dd2ddd2',
    ];
  cabinet(A.get('daylight'), s, keys);
  for (const [i, path] of plans.entries()) {
    for (const k of path) keys[k]();
    const f = G.gardens[i],
      r = G.replay(f, s.logs[i]);
    assert.ok(r.done, f.name);
    assert.deepEqual(G.possible(f, [], true), [r.row]);
    keys.r();
    assert.equal(s.won[i], 1);
    keys.n();
  }
  assert.equal(s.page, 0);
  assert.equal(
    s.won.reduce((sum, v) => sum + v),
    16,
  );
});
test('daylight ray lengths, board edges and overlapping shade count hours correctly', () => {
  const G = require('../arcade/packs/daylight.js');
  assert.equal(G.shadow(4, 5, 2), 0);
  assert.equal(G.shadow(0, 12, 1), 0);
  assert.equal(G.shadow(0, 12, 2), 2);
  assert.equal(G.shadow(1, 11, 2), 4);
  assert.equal(G.read({ plots: [0, 6], beds: [[12, 4]], stock: [1, 1] }, [2, 1]).done, true);
  assert.equal(G.hours(31), 0);
});
test('daylight restores partial planting, a chosen hour and undo for a replaced tree', () => {
  const s = M.start.daylight(),
    keys = {},
    pads = [],
    frames = [];
  cabinet(A.get('daylight'), s, keys, frames, pads);
  keys.j();
  keys.p();
  frames[0](1.21);
  keys.p();
  pads[0].onpointerdown([566, 348]);
  keys['2']();
  const v = JSON.parse(JSON.stringify(s));
  cabinet(A.get('daylight'), v, keys);
  assert.equal(v.hour, 1);
  assert.deepEqual(v.logs[15], [1, 2]);
  keys.u();
  assert.deepEqual(v.logs[15], [1]);
  for (const k of 'd1d1d1d2dd2ddd2') keys[k]();
  assert.equal(v.won[15], 1);
});
test('daylight hints repair mistakes and impossible saved actions are trimmed', () => {
  const s = M.start.daylight(),
    keys = {};
  s.logs[0] = [4, 1, 29];
  cabinet(A.get('daylight'), s, keys);
  assert.deepEqual(s.logs[0], [4]);
  keys.h();
  keys['0']();
  keys.h();
  keys['1']();
  assert.equal(s.won[0], 1);
  s.logs[1] = [30];
  assert.ok(!M.valid('daylight', s));
});
test('pogo collects all skyline stars via controls and reopens after a bounce', () => {
  const G = require('../arcade/packs/pogo.js'),
    paths = [
      '433',
      '4522',
      '4233',
      '52323',
      '45323',
      '43242',
      '523432',
      '4214233',
      '3223142',
      '4322433',
      '5232324',
      '42234133',
    ],
    keys = {};
  let s = M.start.pogo();
  cabinet(A.get('pogo'), s, keys);
  for (const [i, path] of paths.entries()) {
    for (let j = 0; j < path.length; j++) {
      keys[path[j]]();
      keys.Enter();
      if (j === 1) {
        s = JSON.parse(JSON.stringify(s));
        cabinet(A.get('pogo'), s, keys);
      }
    }
    const f = G.parks[i],
      r = G.replay(f, s.best[i]);
    assert.equal(r.stars, f.goal);
    assert.equal(G.medals(f, r), 3);
    assert.equal(r.x, f.end);
    keys.n();
  }
});
test('pogo spring doubles lift, ice carries momentum and a brake resets speed', () => {
  const G = require('../arcade/packs/pogo.js'),
    r = { ...G.start(), v: 3 };
  const test = (t) =>
    G.hop(
      {
        end: 1,
        tiles: [
          { x: 0, type: t, h: 0 },
          { x: 1, type: '0', h: 0 },
        ],
      },
      r,
      2,
    );
  assert.equal(test('s').impulse, 2 * test('0').impulse);
  assert.equal(test('b').v, 2);
  assert.ok(test('i').v > test('0').v);
  assert.ok(test('s').duration > test('0').duration);
});
test('pogo live timer, tapping the skyline and replay do not replace a saved attempt', () => {
  const s = M.start.pogo(),
    keys = {},
    frames = [],
    pads = [];
  cabinet(A.get('pogo'), s, keys, frames, pads);
  const frame = () => frames[0](0.05);
  pads[0].onpointerdown([555, 392]);
  pads[0].onpointerdown([140, 245]);
  keys[3]();
  keys.p();
  for (let j = 0; j < 95; j++) frame();
  assert.deepEqual(s.best[0], [3, 2, 2]);
  keys.u();
  keys.v();
  for (let j = 0; j < 95; j++) frame();
  keys.u();
  keys.r();
  keys.v();
  assert.deepEqual(s.logs[0], [3, 2]);
  keys.r();
  keys[1]();
  keys.Enter();
  keys.Enter();
  assert.deepEqual(s.logs[0], [0]);
  keys.u();
  assert.deepEqual(s.logs[0], []);
});
test('pogo rejects out of bounds power and stops at the first miss', () => {
  const s = M.start.pogo();
  s.best[0] = [0];
  s.logs[0] = [0, 1];
  cabinet(A.get('pogo'), s);
  assert.deepEqual(s.logs[0], [0]);
  assert.deepEqual(s.best[0], []);
  s.logs[0] = [5];
  assert.ok(!M.valid('pogo', s));
});
test('crossgrain all mills allow a forced win and every gold margin is attainable against its rival', () => {
  const G = require('../arcade/packs/crossgrain.js'),
    s = M.start.crossgrain(),
    keys = {},
    games = [
      [4, 2, 10, 3, 0, 8],
      [4, 10, 0, 7, 8, 2, 12],
      [8, 0, 10, 2, 12, 3, 14],
      [5, 8, 10, 3, 38, 0, 1, 14],
      [14, 2, 8, 0, 10, 3, 12],
      [8, 13, 10, 0, 1, 14, 3, 6, 15],
      [10, 4, 30, 14, 7, 12, 0, 2, 15],
      [5, 14, 8, 11, 12, 2, 40, 35, 0, 3, 17],
      [8, 0, 15, 7, 13, 31, 3, 17, 23, 20],
      [5, 16, 42, 4, 1, 7, 13, 19, 22, 28, 10],
      [6, 11, 18, 3, 35, 15, 23, 9, 0, 21],
      [5, 11, 13, 46, 23, 4, 2, 15, 0, 17, 32],
    ];
  cabinet(A.get('crossgrain'), s, keys);
  for (const [i, f] of G.mills.entries()) {
    assert.ok(G.coach(f)(G.start()).v > 0, f.name);
    for (let j = 0; j < 14 && !s.best[i].length; j++) {
      keys.h();
      keys.Enter();
    }
    assert.deepEqual(s.best[i], games[i]);
    const r = G.replay(f, s.best[i]);
    assert.equal(G.stars(f, r), 3);
    assert.equal(r.score[0] - r.score[1], f.par);
    keys.n();
  }
});
test('crossgrain blocks wrapping, spent nail saws and recutting occupied timber', () => {
  const G = require('../arcade/packs/crossgrain.js'),
    f = G.mills[3],
    r = G.start();
  assert.equal(G.cut(f, r, 3), null);
  const b = G.cut(f, r, 31);
  assert.equal(b.saws, 2);
  assert.equal(G.cut(f, b, 2), null);
  const a = G.cut(f, b, 0);
  assert.equal(G.cut(f, a, 38), null);
  assert.deepEqual(G.tiles(f, 1, 2), [2, 6]);
});
test('crossgrain independent local turns, undo and replay survive reload', () => {
  const s = M.start.crossgrain(),
    keys = {},
    pads = [];
  cabinet(A.get('crossgrain'), s, keys, [], pads);
  pads[0].onpointerdown([102.5, 235]);
  keys.Enter();
  assert.deepEqual(s.logs[0], [4, 2]);
  keys.t();
  keys.Enter();
  const v = JSON.parse(JSON.stringify(s));
  cabinet(A.get('crossgrain'), v, keys);
  keys.Enter();
  keys.u();
  assert.equal(v.local[0].length, 1);
  keys.t();
  keys.u();
  assert.deepEqual(v.logs[0], []);
  assert.deepEqual(v.local[0], [0]);
  for (let i = 0; i < 4; i++) {
    keys.h();
    keys.Enter();
  }
  keys.r();
  keys.v();
  keys.ArrowRight();
  keys.Enter();
  keys.v();
  assert.deepEqual(v.logs[0], []);
  assert.equal(v.best[0].length, 6);
});
test('crossgrain checks extra turns when no vertical cuts remain and guards save range', () => {
  const G = require('../arcade/packs/crossgrain.js'),
    f = G.mills[0],
    a = G.replay(f, [4, 2, 10, 3, 0]);
  assert.equal(a.turn, 0);
  assert.deepEqual(G.cuts(f, a), [8]);
  const s = M.start.crossgrain();
  s.logs[0] = [3];
  s.best[0] = [49];
  cabinet(A.get('crossgrain'), s);
  assert.deepEqual(s.logs[0], []);
  assert.deepEqual(s.best[0], []);
  s.local[0] = [50];
  assert.ok(!M.valid('crossgrain', s));
});
test('northend restores all fifteen radio calls and unlocks three independent endings', () => {
  const G = require('../arcade/packs/northend.js'),
    keys = {},
    paths = [
      'bbaabaab',
      'abbabbaaba',
      'bababaabba',
      'aabbabaabb',
      'bbabbaabaa',
      'abbabbaaba',
      'bbabbaabbaa',
      'aababbabbab',
      'bababbababa',
      'ababababba',
      'bbaabbabaa',
      'abbaababba',
      'babaabaabbb',
      'aabbaabaabbb',
      'bbabbababaa',
    ];
  let s = M.start.northend();
  cabinet(A.get('northend'), s, keys);
  keys['2']();
  assert.deepEqual(s.ends, [0, 0, 0]);
  for (const [i, path] of paths.entries()) {
    for (let j = 0; j < path.length; j++) {
      keys[path[j]]();
      if (j === 4) {
        s = JSON.parse(JSON.stringify(s));
        cabinet(A.get('northend'), s, keys);
      }
    }
    assert.equal(s.heard[i], 1);
    assert.deepEqual(G.decode(G.calls[i], s.logs[i]).words, G.calls[i].lines);
    keys.n();
  }
  for (let k = 1; k <= 3; k++) {
    keys[k]();
    keys.Escape();
  }
  assert.deepEqual(s.ends, [1, 1, 1]);
  assert.equal(s.page, 0);
  keys.r();
  keys.v();
  assert.ok(G.decode(G.calls[0], s.logs[0]).done);
});
test('northend repeated words permit either valid routing of the same cat', () => {
  const G = require('../arcade/packs/northend.js'),
    f = G.calls[3];
  for (const side of [0, 1]) {
    const prefix = [0, 0, 1, 1, side];
    assert.ok(G.decode(f, prefix.concat(G.solve(f, prefix))).done);
  }
  assert.equal(G.solve(f, [1]), null);
});
test('northend limits channel capacity, accepts taps, and rewinds without granting false credit', () => {
  const keys = {},
    s = M.start.northend(),
    pads = [];
  cabinet(A.get('northend'), s, keys, [], pads);
  for (let i = 0; i < 5; i++) pads[0].onpointerdown([130, 195]);
  assert.equal(s.logs[0].length, 4);
  for (let i = 0; i < 4; i++) keys.b();
  keys.h();
  assert.equal(s.heard[0], 0);
  keys.u();
  assert.equal(s.logs[0].length, 7);
  keys.r();
  pads[0].onpointerdown([134, 276]);
  assert.deepEqual(s.logs[0], [1]);
});
test('northend rejects corrupt channel codes and trims impossible transcripts', () => {
  const s = M.start.northend();
  s.logs[0] = [0, 0, 0, 0, 0, 1];
  cabinet(A.get('northend'), s);
  assert.deepEqual(s.logs[0], [0, 0, 0, 0]);
  s.logs[0] = [2];
  assert.ok(!M.valid('northend', s));
});
test('clothpull lands every setting on all coasters with saved momentum after the second tug', () => {
  const G = require('../arcade/packs/clothpull.js'),
    keys = {},
    paths = [
      '4444',
      '214334',
      '334412',
      '214344',
      '311443',
      '1421434',
      '13212244',
      '24113214',
      '24111434',
      '14231414',
      '213131244',
      '34211313',
    ];
  let s = M.start.clothpull();
  cabinet(A.get('clothpull'), s, keys);
  for (const [i, path] of paths.entries()) {
    const f = G.settings[i];
    for (const [j, k] of [...path].entries()) {
      keys[k]();
      keys.Enter();
      if (j === 1) {
        s = JSON.parse(JSON.stringify(s));
        cabinet(A.get('clothpull'), s, keys);
      }
    }
    const r = G.replay(f, s.best[i]);
    assert.equal(G.grade(f, r), 3, f.name);
    assert.ok(r.plates.every((p) => p.v === 0));
    assert.ok(r.edge >= 24);
    keys.n();
  }
});
test('clothpull on bare wood slows independently of cloth speed and an overrun spills', () => {
  const G = require('../arcade/packs/clothpull.js'),
    f = G.settings[11];
  const a = G.replay(f, [2, 3, 1, 0]);
  assert.equal(a.plates[2].v, 1);
  assert.equal(a.plates[0].v, 0);
  assert.equal(G.tug(f, a, 3).plates[0].x, a.plates[0].x);
  const b = G.replay(f, Array(24).fill(0));
  assert.ok(b.fail);
  assert.equal(G.tug(f, b, 0), null);
  assert.equal(G.grade(f, b), 0);
});
test('clothpull tapping, undo, previews and a complete replay preserve the active pull', () => {
  const s = M.start.clothpull(),
    keys = {},
    pads = [],
    frames = [];
  cabinet(A.get('clothpull'), s, keys, frames, pads);
  pads[0].onpointerdown([719, 420]);
  for (let i = 0; i < 4; i++) pads[0].onpointerdown([410, 200]);
  assert.deepEqual(s.best[0], [3, 3, 3, 3]);
  keys.u();
  keys.g();
  keys.v();
  for (let i = 0; i < 80; i++) frames[0](0.05);
  keys.Enter();
  keys.r();
  keys.v();
  assert.deepEqual(s.logs[0], [3, 3, 3]);
  assert.equal(s.guide, false);
});
test('clothpull trims post-finish tugs and rejects out-of-range speeds', () => {
  const s = M.start.clothpull();
  s.logs[0] = [3, 3, 3, 3, 1];
  s.best[1] = [0];
  cabinet(A.get('clothpull'), s);
  assert.equal(s.logs[0].length, 4);
  assert.equal(s.best[1].length, 0);
  s.logs[1] = [4];
  assert.ok(!M.valid('clothpull', s));
});
test('brickbond has one solution per wall, playable from a partial save with arrow keys', () => {
  const G = require('../arcade/packs/brickbond.js'),
    keys = {};
  let s = M.start.brickbond();
  cabinet(A.get('brickbond'), s, keys);
  for (const [k, f] of G.walls.entries()) {
    const answers = G.solve(
      f,
      f.rows.map(() => 0),
      2,
    );
    assert.equal(answers.length, 1);
    const moves = answers[0].flatMap((m, i) =>
      G.gaps(f.w).flatMap((b, j) => (m & b ? [10 * i + j] : [])),
    );
    let row = 0,
      col = 0;
    for (const [i, v] of moves.entries()) {
      while (row < Math.floor(v / 10)) {
        keys.ArrowDown();
        row++;
      }
      while (col !== v % 10) {
        keys.ArrowRight();
        col = (col + 1) % (f.w - 1);
      }
      keys.Enter();
      if (i === 1) {
        s = JSON.parse(JSON.stringify(s));
        cabinet(A.get('brickbond'), s, keys);
        row = col = 0;
      }
    }
    assert.deepEqual(s.logs[k], moves);
    assert.equal(s.won[k], 1);
    keys.n();
  }
});
test('brickbond marks adjacent cracks even in rows with correct brick sizes', () => {
  const G = require('../arcade/packs/brickbond.js'),
    f = G.walls[0];
  const r = G.inspect(f, [1, 11, 23]);
  assert.ok(r.full.every(Boolean));
  assert.deepEqual(r.cracks, [2, 2, 0]);
  assert.equal(r.done, false);
  assert.ok(G.inspect(f, [1, 13, 21]).done);
});
test('brickbond pencil is reversible across a save and tapping a joint erases its cross', () => {
  const G = require('../arcade/packs/brickbond.js'),
    s = M.start.brickbond(),
    keys = {},
    pads = [];
  cabinet(A.get('brickbond'), s, keys, [], pads);
  keys.p();
  pads[0].onpointerdown([206, 174]);
  keys.p();
  pads[0].onpointerdown([206, 174]);
  assert.deepEqual(s.logs[0], [101, 1]);
  assert.equal(G.inspect(G.walls[0], s.logs[0]).pencil[0], 0);
  cabinet(A.get('brickbond'), s, keys);
  keys.u();
  assert.equal(G.inspect(G.walls[0], s.logs[0]).pencil[0], 2);
});
test('brickbond hints remove a misplaced joint before suggesting new cuts', () => {
  const s = M.start.brickbond(),
    keys = {};
  cabinet(A.get('brickbond'), s, keys);
  keys.Enter();
  keys.h();
  keys.Enter();
  assert.deepEqual(s.logs[0], [0, 0]);
  for (let i = 0; i < 3; i++) {
    keys.h();
    keys.Enter();
  }
  assert.equal(s.won[0], 1);
  keys.u();
  assert.equal(s.won[0], 1);
  s.logs[0].push(201);
  assert.ok(!M.valid('brickbond', s));
});
test('opera every song reaches a perfect chain after restoring a selection made with the controls', () => {
  const G = require('../arcade/packs/opera.js'),
    keys = {},
    pads = [];
  let s = M.start.opera();
  cabinet(A.get('opera'), s, keys, [], pads);
  for (const [i, [t, id]] of [
    [0, 3],
    [66, 3],
    [90, 0],
    [84, 0],
    [150, 3],
    [120, 2],
    [222, 1],
    [126, 3],
    [42, 2],
    [24, 1],
  ].entries()) {
    pads.at(-1).onpointerdown([((t + 0.5) * 800) / 240, 460]);
    for (let j = 0; j < id; j++) keys.ArrowRight();
    s = JSON.parse(JSON.stringify(s));
    const frames = [];
    cabinet(A.get('opera'), s, keys, frames, pads);
    keys.Enter();
    for (let j = 0; j < 100; j++) frames[0](0.05);
    const f = G.songs[i],
      r = G.unpack(f, s.best[i][0]);
    assert.equal(G.stars(f, r), 3);
    assert.equal(r.value, f.n);
    assert.equal(new Set(r.bursts.map((b) => b.id)).size, f.n);
    assert.equal(r.red, 0);
    keys.n();
  }
});
test('opera a red cross takes three voices and cannot start its own wave', () => {
  const G = require('../arcade/packs/opera.js'),
    f = G.songs[9],
    r = G.sing(f, 0, 0);
  assert.equal(r.red, 1);
  assert.equal(r.value, 17);
  assert.equal(G.stars(f, r), 2);
  assert.equal(G.sing(f, 0, 20), null);
  const voices = [0, 1, 2].map((id) => ({
    path: Array(240).fill({ x: id * 90, y: 0 }),
    r: 100,
    id,
    mute: id === 1,
  }));
  assert.deepEqual(
    G.sing({ voices, n: 1 }, 239, 0).bursts.map((b) => b.id),
    [0, 1],
  );
});
test('opera pointer, wraparound, freeze and replay preserve the last live shot', () => {
  const s = M.start.opera(),
    keys = {},
    frames = [],
    pads = [];
  cabinet(A.get('opera'), s, keys, frames, pads);
  pads[0].onpointerdown([511, 191]);
  assert.deepEqual(s.best[0], [3]);
  keys.r();
  keys.ArrowDown();
  assert.deepEqual(s.logs[0], [239 * 32 + 3]);
  keys.p();
  frames[0](0.5);
  keys.p();
  assert.deepEqual(s.logs[0], [11 * 32 + 3]);
  keys.Enter();
  keys.v();
  for (let i = 0; i < 70; i++) frames[0](0.05);
  keys.r();
  assert.deepEqual(s.logs[0], [11 * 32 + 3]);
  assert.deepEqual(s.best[0], [3]);
});
test('opera refuses invalid beat and voice numbers', () => {
  const s = M.start.opera();
  s.best[0] = [31];
  s.logs[1] = [30];
  cabinet(A.get('opera'), s);
  assert.deepEqual(s.best[0], []);
  assert.deepEqual(s.logs[1], []);
  s.logs[1] = [240 * 32];
  assert.ok(!M.valid('opera', s));
});
test('jackal every ruin can be won by eight or more against its rival after reloading', () => {
  const G = require('../arcade/packs/jackal.js'),
    keys = {},
    pads = [];
  let s = M.start.jackal();
  cabinet(A.get('jackal'), s, keys, [], pads);
  for (const [i, path] of [
    [12, 13, 14, 9, 10, 6, 2, 1, 5, 4, 0],
    [12, 13, 1, 0, 4, 5, 6, 11, 7, 3, 2, 10, 9],
    [9, 10, 0, 5, 6, 2, 3, 7, 11, 15, 13, 14],
    [13, 8, 7, 19, 24, 23, 22, 20, 15, 10, 11, 21, 16, 18, 14, 9, 4, 3, 0, 2, 1, 6, 5],
    [13, 14, 22, 10, 15, 17, 19, 24, 23, 18, 3, 8, 7, 2, 1, 0, 5, 6, 11, 21, 16],
    [7, 1, 3, 8, 18, 17, 16, 15, 0, 5, 6, 11, 14, 24, 23, 22, 21, 20, 10],
    [11, 15, 20, 21, 17, 22, 24, 14, 13, 8, 3, 2, 1, 0, 5, 10],
    [7, 6, 11, 17, 22, 21, 20, 10, 5, 0, 1, 2, 3, 18, 19, 9, 4, 14, 13, 8, 16, 15],
    [7, 6, 0, 15, 16, 8, 18, 17, 22, 23, 24, 19, 14, 13, 3, 2, 1, 11, 10, 5],
    [7, 6, 10, 5, 0, 1, 2, 3, 4, 9, 8, 13, 23, 18, 19, 14, 11, 16, 21, 22, 17, 15, 20],
    [13, 8, 6, 2, 7, 17, 22, 21, 23, 18, 14, 4, 3, 1, 0, 5, 10, 11, 16, 15, 20],
    [13, 18, 23, 21, 22, 17, 11, 15, 0, 2, 7, 6, 5, 10, 20],
  ].entries()) {
    const f = G.ruins[i],
      n = 440 / f.w;
    for (let k = 0; k < path.length; k += 2) {
      const j = path[k];
      pads.at(-1).onpointerdown([40 + ((j % f.w) + 0.5) * n, 44 + (Math.floor(j / f.w) + 0.5) * n]);
      keys.Enter();
      assert.deepEqual(s.logs[i], path.slice(0, k + 2));
      if (k === 2) {
        s = JSON.parse(JSON.stringify(s));
        cabinet(A.get('jackal'), s, keys, [], pads);
      }
    }
    assert.equal(G.medals(G.replay(f, s.best[i])), 3);
    keys.u();
    keys.v();
    for (let n = 0; n <= path.length; n++) keys.Enter();
    keys.v();
    assert.ok(s.logs[i].length < path.length);
    assert.deepEqual(s.best[i], path);
    keys.n();
  }
});
test('jackal each player spends one diagonal and cannot revisit a tile', () => {
  const G = require('../arcade/packs/jackal.js'),
    f = G.ruins[11];
  const r = G.replay(f, [13, 18, 23, 21, 22, 17, 11, 15]);
  assert.equal(r.boots, 0);
  assert.ok(G.options(f, r).every((v) => !v.leap && !r.history.includes(v.j)));
  assert.equal(G.replay(f, [13, 18, 13]).history.length, 2);
});
test('jackal solo and two player use different undo lengths and preserve the other game', () => {
  const s = M.start.jackal(),
    keys = {};
  cabinet(A.get('jackal'), s, keys);
  keys.j();
  keys.h();
  keys.Enter();
  assert.deepEqual(s.logs[11], [13, 18]);
  keys.d();
  keys.ArrowRight();
  keys.Enter();
  keys.Enter();
  keys.u();
  assert.deepEqual(s.local[11], [17]);
  keys.d();
  keys.u();
  assert.deepEqual(s.logs[11], []);
  assert.deepEqual(s.local[11], [17]);
  s.local[0] = [25];
  assert.ok(!M.valid('jackal', s));
});
test('jackal a trap ends immediately with three extra loot and can be undone', () => {
  const G = require('../arcade/packs/jackal.js'),
    s = M.start.jackal(),
    keys = {};
  s.duo = true;
  s.local[0] = [12, 13, 14, 9, 10, 6, 2, 1, 5, 4];
  cabinet(A.get('jackal'), s, keys);
  const before = G.replay(G.ruins[0], s.local[0]);
  keys.Enter();
  const open = G.replay(G.ruins[0], s.local[0]);
  assert.equal(open.done, false);
  assert.equal(open.loot[0] - before.loot[0], 7);
  keys.u();
  keys.ArrowRight();
  keys.Enter();
  const r = G.replay(G.ruins[0], s.local[0]);
  assert.equal(r.loot[0] - before.loot[0], 3 + G.ruins[0].tiles[0].value);
  assert.equal(r.done, true);
  assert.deepEqual(s.best[0], []);
  keys.u();
  assert.deepEqual(G.replay(G.ruins[0], s.local[0]), before);
});
test('fieldglass photographs every pair at full zoom through the play screen and restores paused shots', () => {
  const G = require('../arcade/packs/fieldglass.js'),
    keys = {},
    pads = [];
  let s = M.start.fieldglass();
  s.double = false;
  cabinet(A.get('fieldglass'), s, keys, [], pads);
  const shots = [
    [189, 236, 269, 2],
    [266, 584, 192, 2],
    [238, 157, 279, 2],
    [33, 286, 151, 2],
    [240, 481, 278, 2],
    [311, 648, 255, 2],
    [232, 540, 309, 2],
    [81, 612, 327, 2],
    [35, 653, 196, 2],
    [214, 548, 215, 2],
    [147, 477, 155, 2],
    [259, 619, 256, 2],
  ];
  for (const [i, row] of shots.entries()) {
    const [t, x, y] = row,
      p = pads.at(-1);
    p.onpointerdown([((t + 0.5) * 800) / 360, 505]);
    p.onpointerup();
    keys.z();
    keys.z();
    p.onpointerdown([400, 235]);
    p.onpointermove([x, y]);
    p.onpointerup();
    assert.deepEqual(s.logs[i], row);
    s = JSON.parse(JSON.stringify(s));
    cabinet(A.get('fieldglass'), s, keys, [], pads);
    keys.Enter();
    assert.equal(G.rate(G.sites[i], s.best[i]), 3);
    keys.ArrowRight();
    keys.z();
    keys.a();
    assert.deepEqual(s.logs[i], row);
    keys.n();
  }
});
test('fieldglass rejects clipped subjects, overlapping animals and visitors at the edge', () => {
  const G = require('../arcade/packs/fieldglass.js');
  const rate = (x, y, z) =>
    G.assess({ paths: [x, y, z].map((x) => [{ x, y: 220 }]) }, 0, G.box(400, 220, 2)).stars;
  assert.equal(rate(320, 470, 600), 3);
  assert.equal(rate(310, 470, 600), 0);
  assert.equal(rate(320, 380, 600), 0);
  assert.equal(rate(320, 470, 547), 0);
});
test('fieldglass a wider shot does not replace a zoomed print and the timeline wraps both ways', () => {
  const s = M.start.fieldglass(),
    keys = {},
    frames = [];
  s.logs[0] = [189, 236, 269, 2];
  s.double = false;
  cabinet(A.get('fieldglass'), s, keys, frames);
  keys.Enter();
  keys.a();
  keys.z();
  keys.Enter();
  assert.deepEqual(s.best[0], [189, 236, 269, 2]);
  keys.n();
  keys[',']();
  assert.equal(s.logs[1][0], 359);
  keys.p();
  frames[0](0.1);
  keys.p();
  assert.equal(s.logs[1][0], 1);
  keys['.']();
  assert.equal(s.logs[1][0], 2);
});
test('fieldglass discards an impossible album entry and rejects nonnumeric coordinates', () => {
  const s = M.start.fieldglass();
  s.best[0] = [400, 80, 44, 1];
  s.double = false;
  s.logs[0] = [12];
  cabinet(A.get('fieldglass'), s);
  assert.deepEqual(s.best[0], []);
  assert.deepEqual(s.logs[0], [0, 400, 235, 0]);
  s.logs[1] = [NaN];
  assert.ok(!M.valid('fieldglass', s));
});
test('leadtype prints all 48 answers at minimum switch cost after resuming each edition', () => {
  const G = require('../arcade/packs/leadtype.js'),
    keys = {},
    paths = [
      'c1c3c4c1b5b2b4b4a5a3a2a3',
      'a4a5a3a2b4b1b5b1c2c3c5c4',
      'c4a4a2a3a5b2b3b4b1c1c1c5',
      'a1a5a3a5b2b1c3c2c5c4b4b2',
      'a3b2b4b4c4c1c3c5a5a3a2a1b2',
      'a5a4b5c2c1c5c1c4b1b2a2a4a3b3b3',
      'b2a2a1a3c2c4c1c5c1b5b3b5b4a3a4',
      'a1c2c5c1c2b3b5a5a2a4a1b3b4b3c4',
      'b3c2c5c3c3c1a4a1a5b1b5b4a4a2b2',
      'a4a5b4a4a5a2c3c3c3c1b1b5b1b2c2',
      'c5c3a2a5b3b5b2b3c2c4a4a1a1b1c4',
      'a1c1a1c4c1c3c5c2b2b5a3a5a5a4b4b3b4',
      'b1b2c5c1a1a3a1a4b4b3b5a5c4c2c2c5b2',
      'a4a5a2b4b4b2c4c1a1a2a5c1c3b1b3b3c2c3',
      'a2b4b3c1c4c1c2b2b3a2a5a3a4a5b4b3c5c5',
      'a1b1a1a2a4a1a5c5c3c5b5b2b3b4c2c4c4c2',
    ];
  let s = M.start.leadtype();
  cabinet(A.get('leadtype'), s, keys);
  for (const [i, path] of paths.entries()) {
    const f = G.packs[i];
    assert.equal(f.par, G.solve(f).cost);
    for (const [k, v] of [...path].entries()) {
      keys[v]();
      if (k === 9) {
        s = JSON.parse(JSON.stringify(s));
        cabinet(A.get('leadtype'), s, keys);
      }
    }
    const r = G.replay(f, s.best[i]);
    assert.deepEqual(r.words, f.answers);
    assert.equal(r.changes, f.par);
    assert.equal(G.stars(f, r), 3);
    assert.ok(r.piles.every((p) => p === ''));
    keys.n();
  }
});
test('leadtype checks dead ends and preserves both the buried letter and answer on undo', () => {
  const G = require('../arcade/packs/leadtype.js'),
    s = M.start.leadtype(),
    keys = {},
    pads = [];
  cabinet(A.get('leadtype'), s, keys, [], pads);
  pads[0].onpointerdown([240, 80]);
  pads[0].onpointerdown([82, 350]);
  assert.equal(G.solve(G.packs[0], G.replay(G.packs[0], s.logs[0])), null);
  keys.x();
  keys.h();
  keys.u();
  keys.h();
  keys['1']();
  assert.deepEqual(s.logs[0], [10]);
  assert.equal(G.replay(G.packs[0], s.logs[0]).piles[0], 'D');
});
test('leadtype a review cannot edit the active print or increase its cost', () => {
  const s = M.start.leadtype(),
    keys = {};
  cabinet(A.get('leadtype'), s, keys);
  for (let v of 'c1341b5244a5323') keys[v]();
  keys.u();
  const saved = s.logs[0].slice();
  keys.v();
  for (let i = 0; i < 16; i++) {
    keys.Enter();
    keys['1']();
    keys.r();
  }
  keys.v();
  assert.equal(s.best[0].length, 12);
  assert.deepEqual(s.logs[0], saved);
});
test('leadtype trims impossible takes from an empty pile and discards false records', () => {
  const s = M.start.leadtype();
  s.logs[0] = [0, 0, 0, 0];
  s.best[0] = [0];
  cabinet(A.get('leadtype'), s);
  assert.deepEqual(s.logs[0], [0, 0]);
  assert.deepEqual(s.best[0], []);
  s.logs[1] = [15];
  assert.ok(!M.valid('leadtype', s));
});
test('islandgrid all schedules can meet the minimum fuel cost with a mid-shift reload', () => {
  const G = require('../arcade/packs/islandgrid.js'),
    keys = {};
  let s = M.start.islandgrid();
  cabinet(A.get('islandgrid'), s, keys);
  for (const [i, path] of [
    '111241',
    '421113',
    '341121',
    '12131342',
    '24114215',
    '12341341',
    '1121341412',
    '2512121144',
    '4134431211',
    '512113421434',
    '111124311244',
    '251112114442',
  ].entries()) {
    let f = G.shifts[i];
    assert.equal(f.par, G.solve(f).cost);
    for (const [k, v] of [...path].entries()) {
      keys[v]();
      if (k === 2) {
        s = JSON.parse(JSON.stringify(s));
        cabinet(A.get('islandgrid'), s, keys);
      }
    }
    const r = G.replay(f, s.best[i]);
    assert.equal(G.stars(f, r), 3);
    assert.equal(r.wash, 0);
    assert.ok(r.cell >= f.target);
    keys.n();
  }
});
test('islandgrid surplus spills at the battery limit and full cells still have a discharge cap', () => {
  const G = require('../arcade/packs/islandgrid.js'),
    f = { wind: [4, 0], load: [0, 5], gen: 2, cell: 4, wash: 0, target: 2 };
  const a = G.replay(f, [0]);
  assert.equal(a.waste, 5);
  assert.equal(a.cell, 5);
  assert.equal(G.dispatch(f, a, 0).fail, 'Blackout');
  assert.equal(G.dispatch(f, a, 1).cell, 3);
  assert.equal(G.dispatch(f, a, 4).cost, 10);
});
test('islandgrid reserve is single use, restarting incurs a fee and missed objectives are distinct', () => {
  const G = require('../arcade/packs/islandgrid.js'),
    f = { wind: [2, 2], load: [1, 2], gen: 0, cell: 0, wash: 1, target: 4 };
  assert.equal(G.replay(f, [1]).cost, 3);
  assert.equal(G.dispatch(f, G.replay(f, [4]), 4), null);
  assert.equal(G.replay(f, [0, 0]).fail, 'Missed laundry');
  assert.equal(G.replay(f, [1, 3]).fail, 'Low battery');
});
test('islandgrid tapping, hints and replays preserve a shorter schedule on undo', () => {
  const s = M.start.islandgrid(),
    keys = {},
    pads = [];
  cabinet(A.get('islandgrid'), s, keys, [], pads);
  pads[0].onpointerdown([66, 413]);
  for (const v of '11241') {
    keys.h();
    keys[v]();
  }
  assert.deepEqual(s.best[0], [0, 0, 0, 1, 3, 0]);
  keys.u();
  keys.v();
  for (let n = 0; n < 8; n++) {
    keys.Enter();
    keys.r();
    keys['2']();
  }
  keys.v();
  assert.deepEqual(s.logs[0], [0, 0, 0, 1, 3]);
  s.logs[1] = [5];
  assert.ok(!M.valid('islandgrid', s));
});
test('topiary every silhouette reaches 100 percent with a saved first cut and reversed strokes', () => {
  const G = require('../arcade/packs/topiary.js'),
    keys = {},
    pads = [];
  let s = M.start.topiary();
  cabinet(A.get('topiary'), s, keys, [], pads);
  for (const [i, f] of G.plots.entries()) {
    for (const [j, v] of f.shape.entries()) {
      const p = pads.at(-1);
      p.onpointerdown(f.shape[(j + 1) % f.shape.length]);
      p.onpointermove(v);
      p.onpointerup();
      keys.Enter();
      if (!j) {
        s = JSON.parse(JSON.stringify(s));
        cabinet(A.get('topiary'), s, keys, [], pads);
      }
    }
    const r = G.replay(f, s.best[i]);
    assert.equal(r.fit, 100, f.name);
    assert.equal(r.count, f.shape.length);
    assert.equal(G.stars(f, r), 3);
    keys.n();
  }
});
test('topiary an area match penalizes both bald spots and excess leaves', () => {
  const G = require('../arcade/packs/topiary.js'),
    f = G.plots[0];
  assert.equal(G.cut(G.initial, [300, 20], [300, 300]), null);
  assert.equal(G.cut(G.initial, [10, 20], [10, 350]), null);
  const r = G.measure(f, G.cut(G.initial, [200, 150], [500, 150]));
  assert.ok(r.extra > 0 && r.lost > 0);
  assert.ok(r.fit < 100);
});
test('topiary two taps, keyboard adjustments and preview undo do not affect committed cuts', () => {
  const G = require('../arcade/packs/topiary.js'),
    s = M.start.topiary(),
    keys = {},
    pads = [];
  cabinet(A.get('topiary'), s, keys, [], pads);
  const p = pads[0];
  p.onpointerdown([305, 65]);
  p.onpointerup();
  p.onpointerdown([480, 425]);
  p.onpointerup();
  keys.e();
  keys.ArrowLeft();
  p.onpointerdown([700, 420]);
  assert.deepEqual(s.logs[0].map(G.decode), [
    [300, 65],
    [480, 425],
  ]);
  keys.ArrowUp();
  keys.u();
  assert.equal(s.logs[0].length, 2);
  keys.u();
  assert.equal(s.logs[0].length, 0);
});
test('topiary review stays separate and illegal cuts are removed after reload', () => {
  const G = require('../arcade/packs/topiary.js'),
    s = M.start.topiary(),
    keys = {};
  s.best[0] = [
    [300, 65],
    [480, 425],
    [480, 425],
    [120, 425],
    [120, 425],
    [300, 65],
  ].map(G.encode);
  s.logs[0] = s.best[0].slice(0, 2).concat([0, 0]);
  cabinet(A.get('topiary'), s, keys);
  keys.v();
  for (let i = 0; i < 4; i++) {
    keys.Enter();
    keys.r();
    keys.u();
  }
  keys.v();
  assert.equal(s.logs[0].length, 2);
  assert.equal(s.best[0].length, 6);
  s.logs[1] = [999999];
  assert.ok(!M.valid('topiary', s));
});
test('clockrace all twelve races finish at par from a reloaded halfway save', () => {
  const G = require('../arcade/packs/clockrace.js'),
    keys = {},
    paths = [
      '213111221',
      '21131112211',
      '1112312211',
      '221133242',
      '23212314322',
      '122113131422',
      '11111223142',
      '112314123221',
      '11111422132',
      '121312244321',
      '1112311212141',
      '1411122111342',
    ];
  let s = M.start.clockrace();
  cabinet(A.get('clockrace'), s, keys);
  for (const [i, path] of paths.entries()) {
    const f = G.races[i];
    assert.equal(G.solve(f).length, f.par);
    for (const [k, c] of [...path].entries()) {
      keys[c]();
      if (k === Math.floor(path.length / 2)) {
        s = JSON.parse(JSON.stringify(s));
        cabinet(A.get('clockrace'), s, keys);
      }
    }
    const r = G.replay(f, s.best[i]);
    assert.equal(r.keys, 7);
    assert.equal(r.pos, G.port(f, r.t));
    assert.equal(G.stars(f, r), 3);
    keys.n();
  }
});
test('clockrace live queue takes a single turn and coasts until paused', () => {
  const s = M.start.clockrace(),
    keys = {},
    frames = [];
  cabinet(A.get('clockrace'), s, keys, frames);
  keys.p();
  keys.ArrowUp();
  for (let i = 0; i < 51; i++) frames[0](0.05);
  keys.p();
  assert.deepEqual(s.logs[0], [1, 0]);
  frames[0](2);
  assert.deepEqual(s.logs[0], [1, 0]);
  keys['3']();
  assert.deepEqual(s.logs[0], [1, 0, 2]);
});
test('clockrace a double move clears a meteor and consumes one boost', () => {
  const G = require('../arcade/packs/clockrace.js'),
    f = G.races[11],
    a = G.replay(f, [0, 0, 0]),
    b = G.replay(f, [0, 3]);
  assert.ok(a.dead);
  assert.equal(a.t, 2);
  assert.equal(b.boost, 1);
  assert.equal(b.pos, 9);
  assert.equal(b.dead, false);
  assert.equal(G.tick(f, { ...b, boost: 0 }, 3), null);
  assert.equal(G.tick(f, { ...b, t: 48 }, 0), null);
});
test('clockrace tapping a future position and replaying the best run keep the current race separate', () => {
  const s = M.start.clockrace(),
    keys = {},
    pads = [];
  cabinet(A.get('clockrace'), s, keys, [], pads);
  pads[0].onpointerdown([343, 141]);
  assert.deepEqual(s.logs[0], [1]);
  for (const k of '13111221') keys[k]();
  assert.equal(s.best[0].length, 9);
  keys.u();
  keys.v();
  for (let i = 0; i < 10; i++) {
    keys.Enter();
    keys.u();
    keys.r();
  }
  keys.v();
  assert.equal(s.logs[0].length, 8);
  s.logs[2] = [4];
  assert.ok(!M.valid('clockrace', s));
});
test('swatch every damaged design has exactly one solution and finishes after a reload', () => {
  const G = require('../arcade/packs/swatch.js'),
    keys = {};
  let s = M.start.swatch();
  cabinet(A.get('swatch'), s, keys);
  for (const [i, path] of [
    '123212143',
    '131224321',
    '311221234',
    '212311432',
    '13212341321',
    '31224141352',
    '23114221453',
    '24231121354',
    '2423311452113',
    '2134321314215',
    '3142231514123',
    '3421123531421',
    '342342111221543',
    '243214132152143',
  ].entries()) {
    const f = G.cloths[i];
    assert.deepEqual(G.solve(f, undefined, 2), [[...path].map(Number)]);
    for (const [j, k] of [...path].entries()) {
      keys[j < f.w ? k : 'abcde'[Number(k) - 1]]();
      if (j === f.w - 1) {
        s = JSON.parse(JSON.stringify(s));
        cabinet(A.get('swatch'), s, keys);
      }
    }
    assert.equal(s.won[i], 1);
    const r = G.replay(f, s.logs[i]);
    assert.ok(r.done);
    assert.equal(r.good, f.w * f.h - i - 1);
    keys.n();
  }
});
test('swatch crossed stitches react to both the column shaft and the row key', () => {
  const G = require('../arcade/packs/swatch.js'),
    f = G.cloths[0];
  const r = G.replay(f, [3, 32]);
  assert.equal(r.bad, 1);
  assert.equal(r.good, 0);
  assert.equal(G.project(f, r.a, 1, 0), -1);
  assert.equal(G.replay(f, [3, 32, 1]).good, 1);
  assert.equal(G.replay(f, [3, 32, 30]).bad, 0);
});
test('swatch hint targets a wrong column and undo restores it instead of clearing it', () => {
  const G = require('../arcade/packs/swatch.js'),
    s = M.start.swatch(),
    keys = {},
    pads = [];
  cabinet(A.get('swatch'), s, keys, [], pads);
  pads[0].onpointerdown([100, 70]);
  pads[0].onpointerdown([640, 399]);
  keys.h();
  keys['1']();
  assert.deepEqual(s.logs[0], [3, 1]);
  keys.u();
  assert.equal(G.replay(G.cloths[0], s.logs[0]).a[0], 3);
  keys.Backspace();
  assert.equal(s.logs[0].at(-1), 0);
});
test('swatch respects the current loom width and retains solved status through clearing', () => {
  const s = M.start.swatch(),
    keys = {};
  s.logs[0] = [1, 8, 15, 23, 29];
  cabinet(A.get('swatch'), s, keys);
  assert.deepEqual(s.logs[0], [1, 8, 15]);
  for (const k of '212143') keys[k]();
  keys.r();
  assert.equal(s.won[0], 1);
  s.logs[0] = [90];
  assert.ok(!M.valid('swatch', s));
});
test('windfall beats each rival by ten or more after a midgame reload', () => {
  const G = require('../arcade/packs/windfall.js'),
    keys = {},
    paths = [
      [6, 0, 3, 2, 4, 0, 1, 3],
      [9, 1, 3, 4, 3, 1, 0, 2],
      [0, 2, 1, 4, 8, 2, 0, 1],
      [0, 3, 4, 5, 3, 2, 6, 4],
      [8, 9, 1, 0, 2, 4, 3, 0, 2, 4],
      [2, 8, 4, 1, 0, 2, 4, 3, 6, 0],
      [8, 1, 2, 4, 0, 3, 1, 7, 4, 0],
      [0, 1, 8, 2, 4, 3, 0, 6, 2, 3],
      [8, 4, 1, 2, 0, 1, 3, 4, 2, 3, 0, 1],
      [4, 0, 2, 8, 9, 1, 0, 1, 2, 3, 4, 0],
      [1, 7, 0, 4, 8, 2, 1, 0, 3, 4, 1, 2],
      [1, 0, 8, 1, 2, 0, 3, 1, 4, 5, 3, 2],
    ];
  let s = M.start.windfall();
  cabinet(A.get('windfall'), s, keys);
  for (const [i, path] of paths.entries()) {
    for (let k = 0; k < path.length; k += 2) {
      let m = path[k];
      keys[(m % 5) + 1]();
      if (m >= 5) keys.f();
      keys.Enter();
      assert.deepEqual(s.logs[i], path.slice(0, k + 2));
      if (k === 2) {
        s = JSON.parse(JSON.stringify(s));
        cabinet(A.get('windfall'), s, keys);
      }
    }
    assert.equal(G.stars(G.replay(G.orchards[i], s.best[i])), 3);
    keys.u();
    keys.v();
    for (let j = 0; j < path.length + 1; j++) {
      keys.Enter();
      keys.u();
    }
    keys.v();
    assert.deepEqual(s.logs[i], path.slice(0, -2));
    assert.deepEqual(s.best[i], path);
    keys.n();
  }
});
test('windfall overripe neighbors fall, picked trees empty and gold doubles', () => {
  const G = require('../arcade/packs/windfall.js'),
    f = G.orchards[11],
    r = G.replay(f, [1]);
  assert.deepEqual(r.score, [14, 0]);
  assert.deepEqual(r.crop, [4, 0, 1, 3, 9]);
  assert.deepEqual(r.lost, [2]);
  assert.equal(G.harvest(f, r, 1), null);
});
test('windfall each player can freeze growth once and undo one move in a local duel', () => {
  const G = require('../arcade/packs/windfall.js'),
    s = M.start.windfall(),
    keys = {},
    pads = [];
  cabinet(A.get('windfall'), s, keys, [], pads);
  keys.j();
  keys.d();
  pads[0].onpointerdown([701, 230]);
  keys.f();
  keys.Enter();
  keys['2']();
  keys.f();
  keys.Enter();
  const f = G.orchards[11],
    r = G.replay(f, s.local[11]);
  assert.deepEqual(r.crop, [2, 0, 8, 2, 0]);
  assert.equal(r.ice, 0);
  assert.equal(G.harvest(f, r, 5), null);
  keys.d();
  keys.h();
  keys.Enter();
  assert.deepEqual(s.logs[11], [1, 0]);
  keys.d();
  keys.u();
  assert.deepEqual(s.local[11], [9]);
  assert.deepEqual(s.logs[11], [1, 0]);
});
test('windfall trims illegal picks and rejects oversized histories', () => {
  const s = M.start.windfall();
  s.local[0] = [6, 1, 1];
  s.duo = true;
  s.best[0] = [0];
  cabinet(A.get('windfall'), s);
  assert.deepEqual(s.local[0], [6]);
  assert.equal(s.best[0].length, 0);
  s.logs[0] = Array(13).fill(0);
  assert.ok(!M.valid('windfall', s));
});
test('fieldglass all twelve locked compositions can be finished after saving the first exposure', () => {
  const G = require('../arcade/packs/fieldglass.js'),
    keys = {},
    pads = [];
  let s = M.start.fieldglass();
  cabinet(A.get('fieldglass'), s, keys, [], pads);
  for (const [i, pair] of [
    [243, 420, 377, 2, 200],
    [265, 475, 107, 2, 139],
    [274, 373, 183, 2, 173],
    [347, 363, 248, 2, 235],
    [327, 126, 174, 2, 178],
    [281, 603, 372, 2, 189],
    [226, 396, 376, 2, 86],
    [342, 145, 160, 2, 200],
    [312, 444, 272, 2, 178],
    [185, 593, 136, 2, 83],
    [164, 273, 189, 2, 88],
    [231, 327, 166, 2, 162],
  ].entries()) {
    const [end, x, y, z, start] = pair;
    const tap = (x, y) => {
      pads.at(-1).onpointerdown([x, y]);
      pads.at(-1).onpointerup();
    };
    const seek = (t) => tap(((t + 0.5) * 800) / 360, 500);
    keys.z();
    keys.z();
    seek(start);
    tap(x, y);
    keys.Enter();
    assert.deepEqual(s.pairs[i], [start, x, y, z, start]);
    s = JSON.parse(JSON.stringify(s));
    cabinet(A.get('fieldglass'), s, keys, [], pads);
    keys.ArrowRight();
    keys.z();
    tap(302, 217);
    assert.deepEqual(s.pairs[i], [start, x, y, z, start]);
    seek(end);
    keys.Enter();
    assert.deepEqual(s.prints[i], pair);
    assert.equal(G.doubleRate(G.sites[i], pair), 3);
    keys.a();
    assert.equal(s.pairs[i].length, 4);
    keys.n();
  }
});
test('fieldglass older saves keep their single shots and both albums can be opened independently', () => {
  const s = M.start.fieldglass(),
    keys = {};
  delete s.double;
  delete s.pairs;
  delete s.prints;
  s.best[0] = [189, 236, 269, 2];
  assert.ok(M.valid('fieldglass', s));
  cabinet(A.get('fieldglass'), s, keys);
  assert.equal(s.double, false);
  keys.a();
  keys.d();
  s.pairs[0] = [243, 420, 377, 2, 200];
  cabinet(A.get('fieldglass'), s, keys);
  keys.Enter();
  keys.d();
  assert.deepEqual(s.best[0], [189, 236, 269, 2]);
  assert.deepEqual(s.prints[0], [243, 420, 377, 2, 200]);
});
test('fieldglass rejects an exposure outside the time limit and a second shot without a lock', () => {
  const G = require('../arcade/packs/fieldglass.js'),
    f = G.sites[0],
    b = G.box(420, 377, 2);
  assert.ok(!G.exposure(f, 243, b, 242).ready);
  assert.ok(!G.exposure(f, 243, b, 90).ready);
  assert.equal(G.doubleRate(f, [243, 420, 377, 2]), 0);
  const s = M.start.fieldglass();
  s.pairs[0] = [243, 420, 377, 2, 400];
  cabinet(A.get('fieldglass'), s);
  assert.equal(s.pairs[0].length, 4);
});
test('penplot every design has a unique winning curve and accepts the arm settings after reload', () => {
  const G = require('../arcade/packs/penplot.js'),
    keys = {};
  let s = M.start.penplot();
  cabinet(A.get('penplot'), s, keys);
  for (const [i, a] of [
    [6, 2, 0],
    [4, 3, 0],
    [2, 1, 0],
    [7, 2, 3],
    [3, 4, 8],
    [5, 3, 9],
    [1, 4, 2],
    [8, 1, 1],
    [0, 3, 7],
    [7, 0, 10],
    [9, 2, 6],
    [0, 4, 2],
  ].entries()) {
    const f = G.plates[i];
    assert.deepEqual(G.possible(f), [a]);
    for (let k = 0; k < 3; k++) {
      while (s.logs[i][k] !== a[k]) keys[2 * k + 2]();
      if (k === 1) {
        s = JSON.parse(JSON.stringify(s));
        cabinet(A.get('penplot'), s, keys);
      }
    }
    keys.Enter();
    assert.equal(s.won[i], 1);
    keys.n();
  }
});
test('penplot the pen returns to its start and crossing red invalidates a full gold set', () => {
  const G = require('../arcade/packs/penplot.js'),
    a = [0, 4, 2],
    path = G.trace(a);
  const end = G.tip(a, 360);
  assert.ok(end.every((x, i) => Math.abs(x - path[0][i]) < 1e-6));
  let f = {
    dots: [
      [...path[0].slice(0, 2), 0],
      [...path[98].slice(0, 2), 1],
    ],
  };
  assert.deepEqual(G.read(f, path), { pass: [true, true], hit: 1, burn: 1, total: 1, done: false });
});
test('penplot layer drawings save independently of arm edits and cannot award puzzle credit', () => {
  const keys = {},
    frames = [],
    pads = [],
    s = M.start.penplot();
  cabinet(A.get('penplot'), s, keys, frames, pads);
  keys.s();
  for (let j = 0; j < 7; j++) {
    keys.Enter();
    keys['6']();
  }
  assert.equal(s.layers.length, 6);
  assert.deepEqual(s.layers[0], [5, 2, 0]);
  assert.equal(
    s.won.reduce((a, b) => a + b),
    0,
  );
  keys.u();
  keys.s();
  assert.equal(s.page, 0);
  assert.equal(s.layers.length, 5);
  pads[0].onpointerdown([738, 135]);
  pads[0].onpointerdown([639, 455]);
  for (let j = 0; j < 90; j++) frames[0](0.05);
  assert.equal(s.won[0], 1);
});
test('penplot invalid phases and excessive layers fail validation', () => {
  const s = M.start.penplot();
  s.logs[1][2] = 12;
  assert.ok(!M.valid('penplot', s));
  s.logs[1][2] = 0;
  s.layers = Array(7).fill([0, 0, 0]);
  assert.ok(!M.valid('penplot', s));
});
test('cleanhoops all 36 shots register via pointer aim and survive reopening each court', () => {
  const G = require('../arcade/packs/cleanhoops.js'),
    pads = [],
    frames = [],
    keys = {};
  let s = M.start.cleanhoops();
  cabinet(A.get('cleanhoops'), s, keys, frames, pads);
  for (const [i, f] of G.courts.entries()) {
    for (const [k, [a, p]] of G.examples[i].entries()) {
      const pad = pads.at(-1),
        t = (a * Math.PI) / 180;
      pad.onpointerdown([f.start + 1.25 * p * Math.cos(t), 330 - 1.25 * p * Math.sin(t)]);
      pad.onpointerup();
      assert.deepEqual(G.unpack(s.logs[i][0]), [a, p]);
      keys.Enter();
      if (k === 2) {
        for (let j = 0; j < 150; j++) frames.at(-1)(0.05);
      } else keys.Enter();
      assert.equal(s.best[i][k], G.code(a, p) + 1);
    }
    s = JSON.parse(JSON.stringify(s));
    cabinet(A.get('cleanhoops'), s, keys, frames, pads);
    assert.ok(s.best[i].every(Boolean));
    keys.n();
  }
});
test('cleanhoops a rimmed basket and a clean shot off the wrong surface earn no credit', () => {
  const G = require('../arcade/packs/cleanhoops.js'),
    f = G.courts[0];
  const dirty = G.flight(f, 51, 75);
  assert.ok(dirty.quality && dirty.rim);
  assert.equal(G.classify(f, dirty), -1);
  const bank = G.flight(f, 59, 77);
  assert.ok(bank.glass && !bank.rim);
  assert.equal(G.classify(f, bank), 1);
  const floor = G.flight(G.courts[1], -60, 88);
  assert.equal(floor.bounces, 1);
  assert.equal(G.classify(f, floor), -1);
});
test('cleanhoops keyboard replay restores the prior aim and guide without scoring twice', () => {
  const G = require('../arcade/packs/cleanhoops.js'),
    s = M.start.cleanhoops(),
    keys = {};
  cabinet(A.get('cleanhoops'), s, keys);
  for (let i = 0; i < 6; i++) keys.ArrowRight();
  keys.Enter();
  keys.Enter();
  keys.ArrowDown();
  keys.g();
  keys['1']();
  keys.Enter();
  assert.equal(s.preview, true);
  assert.deepEqual(G.unpack(s.logs[0][0]), [66, 71]);
  assert.deepEqual(s.best[0], [G.code(66, 72) + 1, 0, 0]);
});
test('cleanhoops rejects out-of-range shots and clears records filed under the wrong shot type', () => {
  const G = require('../arcade/packs/cleanhoops.js'),
    s = M.start.cleanhoops();
  s.best[0].fill(G.code(66, 72) + 1);
  cabinet(A.get('cleanhoops'), s);
  assert.deepEqual(s.best[0], [G.code(66, 72) + 1, 0, 0]);
  s.logs[0][0] = 12994;
  assert.ok(!M.valid('cleanhoops', s));
});
test('icecrew all twelve shortest routes work through the controls after a mid-shift reload', () => {
  const G = require('../arcade/packs/icecrew.js'),
    keys = {};
  let s = M.start.icecrew();
  cabinet(A.get('icecrew'), s, keys);
  for (const [i, f] of G.rinks.entries()) {
    const path = G.plan(f);
    assert.equal(path.length, f.par);
    for (const [j, d] of path.entries()) {
      if (j === 3) {
        s = JSON.parse(JSON.stringify(s));
        cabinet(A.get('icecrew'), s, keys);
        keys.h();
      }
      if (s.up !== d >= 4) keys.b();
      keys[['ArrowUp', 'ArrowRight', 'ArrowDown', 'ArrowLeft'][d % 4]]();
    }
    assert.deepEqual(s.best[i], path);
    keys.r();
    keys.v();
    keys.ArrowDown();
    keys.v();
    assert.deepEqual(s.logs[i], []);
    keys.n();
  }
});
test('icecrew a lateral pass cleans both sides and locks even a raised turn for one step', () => {
  const G = require('../arcade/packs/icecrew.js'),
    f = G.rinks[0],
    q = G.replay(f, [1]);
  assert.deepEqual(q.wet, [38, 20]);
  assert.equal(q.ice, 1);
  assert.equal(G.sweep(f, q, 0), null);
  assert.equal(G.sweep(f, q, 4), null);
  assert.deepEqual(G.replay(f, [5, 4]), { p: 20, ice: 0, wet: [] });
  assert.equal(G.replay(f, [1, 1, 1, 1, 3, 3, 3, 3, 0]), null);
});
test('icecrew tap truck to raise, undo and restore its tools', () => {
  const s = M.start.icecrew(),
    keys = {},
    pads = [];
  cabinet(A.get('icecrew'), s, keys, [], pads);
  const tap = pads[0].onpointerdown;
  tap([72, 288]);
  tap([172, 288]);
  tap([172, 288]);
  tap([172, 192]);
  keys.u();
  keys.u();
  assert.deepEqual(s.logs[0], []);
  assert.ok(s.up);
  tap([72, 288]);
  tap([172, 288]);
  tap([172, 192]);
  assert.deepEqual(s.logs[0], [1]);
});
test('icecrew removes broken routes without losing an earned record', () => {
  const s = M.start.icecrew();
  s.logs[0] = [1, 0];
  s.best[1] = [5];
  s.best[0] = [1, 1, 1, 1, 3, 3, 3, 3];
  cabinet(A.get('icecrew'), s);
  assert.deepEqual(s.logs[0], []);
  assert.deepEqual(s.best[1], []);
  assert.equal(s.best[0].length, 8);
  s.logs[3] = [8];
  assert.ok(!M.valid('icecrew', s));
});
test('starlingo all 24 signals use only sounds in the logs and work after reloading a partial line', () => {
  const G = require('../arcade/packs/starlingo.js'),
    keys = {};
  const solutions =
    '425 523 563 426 17638 45362 35184 16578 0814952 752384 3672 7541 2165 6342 56324 31265 2358960 3562 3697801 4260879 07236149 95406821 384260179 53297068'.split(
      ' ',
    );
  let s = M.start.starlingo();
  cabinet(A.get('starlingo'), s, keys);
  for (const [i, code] of solutions.entries()) {
    const p = G.logbook[i >> 1],
      g = p.orders[i % 2];
    assert.ok(g.tx.every((x) => x && p.logs.some((m) => m.tx.includes(x))));
    assert.ok(p.logs.every((l) => l.en !== g.en));
    keys[code[0]]();
    s = JSON.parse(JSON.stringify(s));
    cabinet(A.get('starlingo'), s, keys);
    for (const x of code.slice(1)) keys[x]();
    keys.Enter();
    assert.equal(s.stamps[i], 3);
    assert.equal(s.sent[i], 1);
    keys.n();
  }
});
test('starlingo future negative, plural and color positions are consistent', () => {
  const G = require('../arcade/packs/starlingo.js');
  assert.deepEqual(G.message('ships.old hide.fn seeds.blue'), {
    en: 'old ships will not hide blue seeds',
    tx: 'po ze ri vi ar ri nu um va'.split(' '),
  });
  assert.equal(G.message('drone carry seed').en, 'drone carries seed');
  assert.equal(G.message('ship see.n moon').en, 'ship does not see moon');
});
test('starlingo a failed transmission can be edited and improved without erasing the old score', () => {
  let s = M.start.starlingo(),
    keys = {},
    click = cabinet(A.get('starlingo'), s, keys);
  click('4 ki');
  click('2 os');
  click('1 vi');
  click('Transmit');
  click('vi');
  click('5 ka');
  keys.h();
  assert.equal(s.cost[0], 1);
  keys.Enter();
  assert.equal(s.stamps[0], 2);
  keys.r();
  assert.equal(s.stamps[0], 2);
  assert.equal(s.sent[0], 0);
  keys['4']();
  keys['2']();
  keys['5']();
  keys.Enter();
  assert.equal(s.stamps[0], 3);
});
test('starlingo reused tiles and invalid completion flags do not lock a line', () => {
  const s = M.start.starlingo();
  s.logs[1] = [1, 1];
  s.sent[1] = 1;
  cabinet(A.get('starlingo'), s);
  assert.deepEqual(s.logs[1], []);
  assert.equal(s.sent[1], 0);
  s.cost[3] = 3;
  assert.ok(!M.valid('starlingo', s));
});
test('twinwake all ten captains can be beaten through the helm after a midgame restore', () => {
  const G = require('../arcade/packs/twinwake.js'),
    keys = {},
    routes = [
      [62, 22, 67, 16, 49, 31, 33, 46, 16, 61, 51, 27, 72, 39, 33, 51, 16, 63, 54, 36, 18],
      [65, 17, 66, 23, 70, 28, 51, 33, 16, 48, 31, 16, 54, 42, 36, 54, 18, 66],
      [72, 16, 61, 32, 46, 26, 65, 48, 31, 61, 53, 43, 56, 57, 16, 69, 39, 21, 42, 24],
      [68, 16, 65, 31, 56, 25, 72, 46, 42, 61, 51, 18, 33, 31, 16, 46, 24, 61, 54, 36, 18],
      [
        65, 26, 53, 17, 39, 33, 62, 46, 49, 61, 33, 19, 16, 33, 21, 46, 69, 61, 51, 42, 33, 54, 16, 66,
        72, 27, 54, 39, 36, 51, 18, 63,
      ],
      [
        61, 16, 67, 19, 52, 31, 69, 21, 53, 46, 36, 61, 18, 33, 39, 46, 21, 61, 73, 27, 39, 57, 51, 39,
        63, 21,
      ],
      [
        61, 20, 46, 21, 31, 33, 64, 25, 16, 46, 68, 61, 48, 40, 31, 54, 16, 66, 70, 27, 54, 40, 36, 54,
        18, 66,
      ],
      [
        61, 24, 64, 17, 71, 21, 57, 34, 39, 48, 47, 61, 33, 36, 16, 48, 21, 61, 73, 27, 58, 39, 42, 51,
        24, 63,
      ],
      [
        67, 16, 63, 19, 70, 21, 52, 25, 36, 31, 18, 46, 54, 61, 36, 40, 18, 33, 46, 61, 54, 72, 66, 54,
        36, 18,
      ],
      [65, 16, 61, 19, 70, 31, 51, 46, 33, 61, 16, 25, 73, 27, 55, 39, 21, 57, 39, 21],
    ];
  let s = M.start.twinwake();
  cabinet(A.get('twinwake'), s, keys);
  for (const [i, f] of G.fields.entries()) {
    const path = routes[i];
    let n = 0;
    while (s.logs[i].length < path.length) {
      const q = G.replay(f, s.logs[i]),
        d = path[s.logs[i].length];
      assert.equal(q.turn, 0);
      keys[q.boats[0].indexOf(Math.floor(d / 3)) + 1]();
      keys[['ArrowLeft', 'ArrowUp', 'ArrowRight'][d % 3]]();
      assert.deepEqual(s.logs[i], path.slice(0, s.logs[i].length));
      assert.ok(++n <= 32);
      if (n === 2) {
        s = JSON.parse(JSON.stringify(s));
        cabinet(A.get('twinwake'), s, keys);
        keys.h();
      }
    }
    const z = G.replay(f, s.logs[i]);
    assert.ok(z.points[0] > z.points[1]);
    assert.deepEqual(G.moves(f, z), []);
    assert.equal(s.wins[i], 1);
    keys.u();
    assert.ok(s.logs[i].length < path.length);
    assert.equal(s.wins[i], 1);
    keys.n();
  }
});
test('twinwake simultaneous crossfire keeps the coin and gives both captains a sinking', () => {
  const G = require('../arcade/packs/twinwake.js'),
    q = G.replay(G.fields[0], [61, 16, 66, 27, 72, 22]);
  assert.deepEqual(q.ash, [18, 12]);
  assert.deepEqual(q.points, [6, 3]);
  assert.deepEqual(q.bonus, []);
});
test('twinwake taps, solo answers and local turns have independent histories', () => {
  const s = M.start.twinwake(),
    keys = {},
    pads = [];
  cabinet(A.get('twinwake'), s, keys, [], pads);
  const tap = pads[0].onpointerdown;
  tap([84, 435]);
  tap([182, 350]);
  assert.deepEqual(s.logs[0], [62, 22]);
  keys.m();
  keys['1']();
  keys.ArrowUp();
  keys['1']();
  keys.ArrowDown();
  keys.u();
  assert.deepEqual(s.local[0], [61]);
  keys.m();
  keys['2']();
  keys.ArrowUp();
  assert.deepEqual(s.logs[0], [62, 22, 67, 16]);
  keys.u();
  assert.deepEqual(s.logs[0], [62, 22]);
});
test('twinwake no wraps, reef collisions or invalid duplicate ship moves', () => {
  const G = require('../arcade/packs/twinwake.js'),
    s = M.start.twinwake();
  assert.equal(G.replay(G.fields[0], [60]), null);
  assert.equal(G.replay(G.fields[1], [63]), null);
  s.logs[0] = [62, 22, 62];
  cabinet(A.get('twinwake'), s);
  assert.deepEqual(s.logs[0], []);
  s.local[0] = [90];
  assert.ok(!M.valid('twinwake', s));
});
test('shortstrip all twelve lessons land softly and park through the controls after a reload', () => {
  const G = require('../arcade/packs/shortstrip.js'),
    keys = {},
    pads = [];
  let s = M.start.shortstrip();
  cabinet(A.get('shortstrip'), s, keys, [], pads);
  for (const [i, f] of G.fields.entries()) {
    const route = [...G.lessons[i]].map(Number);
    for (const [j, k] of route.entries()) {
      if (j === 7) {
        s = JSON.parse(JSON.stringify(s));
        cabinet(A.get('shortstrip'), s, keys, [], pads);
      }
      keys.h();
      if (j % 2) pads.at(-1).onpointerdown([130 + 270 * k, 469]);
      else keys[1 + k]();
    }
    const z = G.replay(f, s.logs[i]);
    assert.equal(G.grade(f, z), 3);
    assert.ok(z.touch.fall <= 3 && z.touch.v <= 46);
    assert.ok(Math.abs(z.x - f.strip - f.len + 42) <= 18);
    assert.deepEqual(s.best[i], route);
    keys.n();
  }
});
test('shortstrip touchdown forecasts match holding through wind and braking predictions match the stop', () => {
  const G = require('../arcade/packs/shortstrip.js');
  for (const [i, f] of G.fields.entries()) {
    let q = G.start(f);
    for (const k of [...G.lessons[i]].map(Number)) {
      const path = G.predict(f, q, k);
      let a = G.tick(f, q, k);
      for (let j = 1; j < path.length; j++) a = G.tick(f, a, q.h ? 1 : k);
      assert.deepEqual(a, path.at(-1));
      q = G.tick(f, q, k);
    }
  }
});
test('shortstrip live ticks, pause and replay do not clobber a different approach', () => {
  const G = require('../arcade/packs/shortstrip.js'),
    keys = {},
    frames = [],
    s = M.start.shortstrip();
  cabinet(A.get('shortstrip'), s, keys, frames);
  const advance = () => {
    for (let i = 0; i < 22; i++) frames[0](0.05);
  };
  keys.l();
  for (const k of G.lessons[0]) {
    keys[+k + 1]();
    advance();
  }
  assert.equal(G.grade(G.fields[0], G.replay(G.fields[0], s.best[0])), 3);
  keys.r();
  keys.l();
  keys['1']();
  advance();
  keys.l();
  advance();
  assert.deepEqual(s.logs[0], [0]);
  keys.v();
  for (let j = 0; j < 12; j++) advance();
  keys.l();
  assert.deepEqual(s.logs[0], [0]);
  keys.u();
  assert.deepEqual(s.logs[0], []);
});
test('shortstrip a short landing or an overrun scores nothing, invalid tails are discarded', () => {
  const G = require('../arcade/packs/shortstrip.js'),
    f = G.fields[0],
    s = M.start.shortstrip();
  assert.equal(G.replay(f, Array(10).fill(1)).stop, 'Short of the runway');
  const fail = [...(G.lessons[0].slice(0, 11) + '0000000')].map(Number);
  assert.equal(G.replay(f, fail).stop, 'Overrun');
  s.logs[0] = fail.concat(1);
  s.best[0] = fail;
  cabinet(A.get('shortstrip'), s);
  assert.deepEqual(s.logs[0], []);
  assert.deepEqual(s.best[0], []);
  s.logs[0] = [3];
  assert.ok(!M.valid('shortstrip', s));
});
test('bootbunny all gardens at par through taps, saves and a stepwise replay', () => {
  const G = require('../arcade/packs/bootbunny.js'),
    keys = {},
    pads = [];
  let s = M.start.bootbunny();
  cabinet(A.get('bootbunny'), s, keys, [], pads);
  for (const [i, f] of G.trails.entries()) {
    const route = G.plan(f);
    assert.equal(route.length, f.par);
    if (i >= 3) assert.ok(f.shoes.every((p) => route.includes(p)));
    for (let [j, p] of route.entries()) {
      if (j === 2) {
        s = JSON.parse(JSON.stringify(s));
        cabinet(A.get('bootbunny'), s, keys, [], pads);
      }
      pads.at(-1).onpointerdown([96 + 112 * (p % 5), 116 + 109 * Math.floor(p / 5)]);
    }
    assert.deepEqual(s.best[i], route);
    assert.ok(G.won(f, G.replay(f, route)));
    keys.r();
    keys.v();
    for (let p of route) keys.Enter();
    keys.v();
    assert.deepEqual(s.logs[i], []);
    keys.n();
  }
});
test('bootbunny swaps a pair into the rack and requires paws even with a full bag', () => {
  const G = require('../arcade/packs/bootbunny.js'),
    f = G.trails[0],
    q = G.replay(f, [11, 14, 10]);
  assert.equal(q.foot, 1);
  assert.deepEqual(q.rack, [0]);
  assert.equal(q.bag, 1);
  assert.ok(!G.won(f, q));
  assert.deepEqual(G.plan(f, q), [11, 10]);
  assert.equal(G.replay(f, [11, 14, 11, 10, 5]), null);
});
test('bootbunny hints adapt after a detour and undo, keyboard can return to the hutch', () => {
  const s = M.start.bootbunny(),
    keys = {};
  cabinet(A.get('bootbunny'), s, keys);
  keys.ArrowUp();
  keys.Enter();
  keys.ArrowRight();
  keys.Enter();
  keys.u();
  assert.deepEqual(s.logs[0], [5]);
  for (let j = 0; j < 10 && !s.best[0].length; j++) {
    keys.h();
    keys.Enter();
  }
  assert.ok(s.best[0].length > 4);
  keys.r();
  keys.ArrowRight();
  keys.Enter();
  assert.deepEqual(s.logs[0], [11]);
});
test('bootbunny cannot step diagonally, jump onto a hedge or save a false win', () => {
  const G = require('../arcade/packs/bootbunny.js'),
    s = M.start.bootbunny();
  assert.equal(G.replay(G.trails[0], [6]), null);
  const f = G.trails[2],
    q = G.replay(f, [17]);
  assert.ok(G.options(f, q).includes(6));
  assert.ok(!G.options(f, q).includes(11));
  s.best[0] = [11, 14];
  s.logs[0] = [8];
  cabinet(A.get('bootbunny'), s);
  assert.deepEqual(s.best[0], []);
  assert.deepEqual(s.logs[0], []);
  s.logs[0] = [25];
  assert.ok(!M.valid('bootbunny', s));
});
test('allrise all dozen maximum shifts through the oven controls and a mid-bake save', () => {
  const G = require('../arcade/packs/allrise.js'),
    keys = {},
    pads = [];
  let s = M.start.allrise();
  cabinet(A.get('allrise'), s, keys, [], pads);
  for (const [i, f] of G.shifts.entries()) {
    const a = G.plan(f);
    assert.equal(a.gain, f.target);
    for (const [j, k] of a.path.entries()) {
      if (j === 2) {
        s = JSON.parse(JSON.stringify(s));
        cabinet(A.get('allrise'), s, keys, [], pads);
        keys.h();
      }
      if (j % 2) pads.at(-1).onpointerdown([70 + k * 130, 474]);
      else keys[k + 1]();
    }
    assert.deepEqual(s.best[i], a.path);
    assert.equal(G.stars(f, G.replay(f, s.best[i])), 3);
    keys.r();
    keys.v();
    for (let k of a.path) keys.Enter();
    keys.v();
    assert.deepEqual(s.logs[i], []);
    keys.n();
  }
});
test('allrise the order bonus stacks with the set only on a fully baked tray', () => {
  const G = require('../arcade/packs/allrise.js'),
    f = G.shifts[0],
    b = (r) => G.replay(f, r);
  assert.equal(b([2, 1, 0, 3]).score, -3);
  assert.deepEqual(b([2, 1, 0, 5]).tray, [2, 3, 4]);
  assert.equal(b([2, 1, 0, 5, 3]).score, 3 * 5 + 4 + 6);
  assert.equal(b([2, 1, 0, 5, 5]).score, -3);
  assert.equal(b([0, 5, 5, 3]).score, 3);
  assert.equal(b([0, 5, 5, 5, 3]).score, -1);
});
test('allrise steam replaces a cold beat once and undo returns the charge', () => {
  const G = require('../arcade/packs/allrise.js'),
    s = M.start.allrise(),
    keys = {},
    pads = [];
  s.page = 3;
  cabinet(A.get('allrise'), s, keys, [], pads);
  pads[0].onpointerdown([645, 285]);
  keys['5']();
  keys['5']();
  assert.deepEqual(s.logs[3], [2, 4]);
  assert.equal(G.replay(G.shifts[3], s.logs[3]).tray[2], 3);
  keys.u();
  keys['6']();
  assert.equal(G.replay(G.shifts[3], s.logs[3]).steam, 1);
  assert.equal(G.replay(G.shifts[3], s.logs[3]).tray[2], 1);
});
test('allrise invalid repeated loaves and unfinished records do not displace other shifts', () => {
  const s = M.start.allrise();
  s.logs[1] = [1, 1];
  s.best[2] = [1];
  s.best[0] = [2, 1, 0, 5, 3];
  cabinet(A.get('allrise'), s);
  assert.deepEqual(s.logs[1], []);
  assert.deepEqual(s.best[2], []);
  assert.equal(s.best[0].length, 5);
  s.logs[2] = [6];
  assert.ok(!M.valid('allrise', s));
});
test('allrise six-heat loaves burn after eight heat like every other recipe', () => {
  const G = require('../arcade/packs/allrise.js'),
    f = G.shifts[11],
    q = G.replay(f, [2, 5, 5, 5, 5, 5, 5, 5, 5]);
  assert.equal(q.tray[2], 8);
  assert.equal(G.turn(f, q, 3).slip, -1);
});
test('knockback all sixteen calls accept a different tempo and restore recordings', () => {
  const G = require('../arcade/packs/knockback.js'),
    keys = {},
    frames = [],
    pads = [];
  let s = M.start.knockback();
  cabinet(A.get('knockback'), s, keys, frames, pads);
  for (const [i, f] of G.songs.entries()) {
    keys.l();
    keys.t();
    for (let j = 0; j < 180; j++) frames.at(-1)(0.05);
    const unit = 4 + (i % 5);
    pads.at(-1).onpointerdown([580, 316]);
    for (const n of f.rhythm) {
      for (let j = 0; j < unit * n; j++) frames.at(-1)(0.05);
      keys.Enter();
    }
    const v = f.rhythm.map((k) => k * unit * 50);
    assert.deepEqual(s.logs[i], v);
    assert.equal(G.rate(f, v).pct, 100);
    s = JSON.parse(JSON.stringify(s));
    cabinet(A.get('knockback'), s, keys, frames, pads);
    assert.deepEqual(s.best[i], v);
    keys.b();
    keys.n();
  }
});
test('knockback flat tapping loses sync on a varied call and misses are signed', () => {
  const G = require('../arcade/packs/knockback.js'),
    f = G.songs[15],
    a = G.rate(
      f,
      f.rhythm.map(() => 320),
    );
  assert.ok(a.stars < 2);
  assert.ok(a.errors[0] > 0 && a.errors[2] < 0);
  assert.equal(G.rate(f, [200]), null);
  assert.equal(G.rate(G.songs[0], [60, 80, 90]), null);
});
test('knockback double hits are ignored and timeout preserves the last complete phrase', () => {
  const keys = {},
    s = M.start.knockback(),
    frames = [];
  s.logs[0] = [200, 210, 190];
  cabinet(A.get('knockback'), s, keys, frames);
  keys.t();
  keys.t();
  for (let j = 0; j < 85; j++) frames[0](0.05);
  assert.deepEqual(s.logs[0], [200, 210, 190]);
  keys.t();
  keys.t();
  for (let i = 0; i < 3; i++) {
    for (let j = 0; j < 6; j++) frames[0](0.05);
    keys.t();
  }
  assert.deepEqual(s.best[0], [300, 300, 300]);
});
test('knockback studio edits are separate from tour scores and keep gap counts bounded', () => {
  const s = M.start.knockback(),
    keys = {},
    frames = [];
  s.best[0] = [300, 300, 300];
  const click = cabinet(A.get('knockback'), s, keys, frames);
  keys.e();
  keys['3']();
  click('Add gap');
  assert.deepEqual(s.pattern, [3, 2, 1, 1, 1]);
  keys.t();
  for (let n of s.pattern) {
    for (let j = 0; j < n * 4; j++) frames[0](0.05);
    keys.t();
  }
  assert.deepEqual(s.best[16], [600, 400, 200, 200, 200]);
  click('Remove gap');
  assert.deepEqual(s.best[16], []);
  keys.e();
  assert.deepEqual(s.best[0], [300, 300, 300]);
  assert.equal(s.page, 0);
  s.pattern[0] = 0;
  assert.ok(!M.valid('knockback', s));
});
test('knockback plays two drum voices per hit, doubles the final gap and honors mute', () => {
  const saved = global.AudioContext;
  const starts = [],
    frames = [],
    keys = {},
    env = { setValueAtTime: noop, exponentialRampToValueAtTime: noop };
  let t = 0;
  try {
    global.AudioContext = class {
      get currentTime() {
        return t;
      }
      createOscillator() {
        return {
          connect: noop,
          frequency: env,
          start: (time) => starts.push(Math.round(time * 1000)),
          stop: noop,
        };
      }
      createGain() {
        return { gain: env, connect: noop };
      }
    };
    const s = M.start.knockback();
    s.page = 1;
    cabinet(A.get('knockback'), s, keys, frames);
    function run() {
      keys.l();
      for (let i = 0; i < 200; i++) {
        t += 0.01;
        frames[0](0.01);
      }
    }
    run();
    assert.deepEqual(starts, [0, 0, 330, 330, 660, 660, 1320, 1320]);
    keys.m();
    run();
    assert.equal(starts.length, 8);
  } finally {
    if (saved) global.AudioContext = saved;
    else delete global.AudioContext;
  }
});
test('wirewalk all circuits finish clean through taps, drags and mid-crossing reloads', () => {
  const G = require('../arcade/packs/wirewalk.js'),
    keys = {},
    pads = [];
  let s = M.start.wirewalk();
  cabinet(A.get('wirewalk'), s, keys, [], pads);
  for (const [i, f] of G.circuits.entries()) {
    for (let j = 1; j < f.nodes.length; j++) {
      const pad = pads.at(-1);
      if (j % 2) pad.onpointerdown(f.nodes[j]);
      else {
        pad.onpointerdown(f.nodes[j - 1]);
        pad.onpointermove(f.nodes[j]);
        pad.onpointerup(f.nodes[j]);
      }
      if (j === 2) {
        s = JSON.parse(JSON.stringify(s));
        cabinet(A.get('wirewalk'), s, keys, [], pads);
      }
    }
    const q = G.unpack(f, s.logs[i]);
    assert.equal(G.stars(f, q), 3, f.name);
    assert.deepEqual(s.best[i], s.logs[i]);
    keys.r();
    assert.ok(G.unpack(f, s.best[i]).done);
    keys.n();
  }
});
test('wirewalk interpolation catches a jump to every finish and prevents changing wires at crossings', () => {
  const G = require('../arcade/packs/wirewalk.js');
  for (let f of G.circuits) {
    const q = G.move(f, G.start(f), f.nodes.at(-1), false);
    assert.equal(q.hits, 1);
    assert.ok(!q.done);
  }
  const f = G.circuits[8];
  let q = G.move(f, G.start(f), f.nodes[1], false);
  q = G.move(f, q, [400, 227], false);
  assert.equal(q.hits, 0);
  q = G.move(f, q, f.nodes[4], false);
  assert.equal(q.hits, 1);
  assert.ok(q.d < f.dist[2]);
});
test('wirewalk extra width costs time and a buzz does not erase a clean record', () => {
  const G = require('../arcade/packs/wirewalk.js'),
    f = G.circuits[0],
    s = M.start.wirewalk(),
    keys = {},
    pads = [];
  assert.equal(G.move(f, G.start(f), [110, 285], false).hits, 1);
  assert.equal(G.move(f, G.start(f), [110, 285], true).hits, 0);
  cabinet(A.get('wirewalk'), s, keys, [], pads);
  const tap = pads[0].onpointerdown;
  for (const p of f.nodes.slice(1)) tap(p);
  const high = s.best[0].slice();
  keys.r();
  tap([110, 285]);
  keys.w();
  for (const p of f.nodes.slice(1)) tap(p);
  assert.equal(G.stars(f, G.unpack(f, s.logs[0])), 2);
  assert.deepEqual(s.best[0], high);
});
test('wirewalk loading a bad position does not finish a course', () => {
  const G = require('../arcade/packs/wirewalk.js'),
    s = M.start.wirewalk();
  s.best[0] = [10, 20, 1000, 1000, 0, 800, 1];
  s.logs[0] = [500];
  cabinet(A.get('wirewalk'), s);
  assert.deepEqual(s.best[0], []);
  assert.equal(G.unpack(G.circuits[0], s.logs[0]).d, 0);
  s.logs[0].push(0);
  assert.ok(!M.valid('wirewalk', s));
});
test('wirewalk a near miss on the last contact still seats the ring', () => {
  const G = require('../arcade/packs/wirewalk.js'),
    f = G.circuits[0],
    s = M.start.wirewalk(),
    pads = [];
  cabinet(A.get('wirewalk'), s, {}, [], pads);
  for (const [x, y] of f.nodes.slice(1)) pads[0].onpointerdown([x - 14, y - 6]);
  assert.ok(G.unpack(f, s.logs[0]).done);
});
test('gemtime all ten rivals lose to a legal sequence of controls across reloads', () => {
  const G = require('../arcade/packs/gemtime.js'),
    keys = {},
    orders = [
      '201032',
      '3212',
      '300102',
      '421011',
      '10105',
      '10250',
      '2002520',
      '002122',
      '0024210',
      '1220511',
    ];
  let s = M.start.gemtime();
  cabinet(A.get('gemtime'), s, keys);
  for (const [i, f] of G.shops.entries()) {
    assert.equal(new Set(f.deck).size, 12);
    for (const [j, k] of [...orders[i]].entries()) {
      if (j === 2) {
        s = JSON.parse(JSON.stringify(s));
        cabinet(A.get('gemtime'), s, keys);
        keys.h();
      }
      keys[+k + 1]();
    }
    const q = G.replay(f, s.logs[i]);
    assert.deepEqual(G.moves(f, q), []);
    assert.ok(q.points[0] > q.points[1]);
    assert.equal(s.wins[i], 1);
    keys.u();
    assert.equal(G.replay(f, s.logs[i]).turn, 0);
    assert.equal(s.wins[i], 1);
    keys.n();
  }
});
test('gemtime trailing hours play twice, a tie passes and rush cannot be spent twice', () => {
  const G = require('../arcade/packs/gemtime.js'),
    f = G.shops[0];
  assert.equal(G.replay(f, [2, 1]).turn, 1);
  assert.equal(G.replay(f, [2, 2]).turn, 0);
  const q = G.replay(f, [5, 1]);
  assert.deepEqual(q.points, [5, 1]);
  assert.deepEqual(q.fast, [0, 1]);
  assert.equal(G.replay(f, [5, 1, 0, 3]), null);
  assert.equal(G.replay(f, [4]), null);
});
test('gemtime a full trio pays once and exact closing stacks with the set', () => {
  const G = require('../arcade/packs/gemtime.js'),
    f = G.shops[0],
    r = [2, 2, 0, 1, 1, 2, 0, 3];
  const q = G.replay(f, r),
    z = G.work(f, q, 2);
  assert.equal(q.bag[0], 5);
  assert.equal(z.bag[0], 0);
  assert.deepEqual(z.points, [34, 27]);
  assert.equal(z.points[0] - q.points[0], 10);
});
test('gemtime local taps alternate by time and leave the solo match alone', () => {
  const s = M.start.gemtime(),
    pads = [],
    keys = {};
  cabinet(A.get('gemtime'), s, keys, [], pads);
  keys['3']();
  keys.m();
  const tap = pads[0].onpointerdown;
  tap([660, 390]);
  tap([400, 305]);
  assert.deepEqual(s.local[0], [5, 1]);
  keys.m();
  assert.deepEqual(s.logs[0], [2, 2]);
  keys.r();
  assert.deepEqual(s.local[0], [5, 1]);
  s.logs[2] = [6];
  cabinet(A.get('gemtime'), s);
  assert.deepEqual(s.logs[2], []);
  s.wins[1] = 2;
  assert.ok(!M.valid('gemtime', s));
});
test('truenorth each survey has one solution and every observation is necessary', () => {
  const G = require('../arcade/packs/truenorth.js');
  for (const f of G.maps) {
    assert.equal(new Set(f.sites).size, 5);
    assert.equal(G.candidates(f).length, 1);
    for (let i = 0; i < f.logs.length; i++) assert.ok(G.candidates(f, i).length > 1);
  }
});
test('truenorth recover the survey across reloads using coordinates and compass controls', () => {
  const keys = {},
    pads = [],
    answers = [28, 62, 45, 61, 29, 41, 19, 4, 98, 204, 159, 504, 335, 275, 69, 353];
  let s = M.start.truenorth();
  cabinet(A.get('truenorth'), s, keys, [], pads);
  for (const [i, n] of answers.entries()) {
    pads.at(-1).onpointerdown([60 + 60 * (n % 8), 83 + 60 * (Math.floor(n / 8) % 8)]);
    for (let j = 0; j < Math.floor(n / 64); j++) keys.e();
    s = JSON.parse(JSON.stringify(s));
    cabinet(A.get('truenorth'), s, keys, [], pads);
    assert.equal(s.fixes[i], n);
    if (i === 15) assert.match(pads.at(-1)['aria-label'], /B5 facing SW/);
    keys.Enter();
    assert.equal(s.stamps[i], 3);
    assert.equal(s.solved[i], 1);
    keys.n();
  }
});
test('truenorth free overlays, bad guesses, landmarks and retry maintain the correct best', () => {
  const s = M.start.truenorth(),
    keys = {},
    pads = [];
  cabinet(A.get('truenorth'), s, keys, [], pads);
  keys.e();
  keys['1']();
  keys['1']();
  keys.Enter();
  assert.equal(s.errors[0], 1);
  pads[0].onpointerdown([240, 323]);
  keys.Enter();
  assert.equal(s.errors[0], 1);
  keys.ArrowRight();
  keys.ArrowUp();
  keys.Enter();
  assert.equal(s.stamps[0], 2);
  keys.r();
  assert.equal(s.stamps[0], 2);
  assert.equal(s.solved[0], 0);
  pads[0].onpointerdown([300, 263]);
  keys.Enter();
  assert.equal(s.stamps[0], 3);
});
test('truenorth compass bearings, distance rounding and invalid headings', () => {
  const G = require('../arcade/packs/truenorth.js');
  assert.equal(G.bearing(27, 19), 0);
  assert.equal(G.bearing(27, 20), 1);
  assert.equal(G.bearing(27, 18), 7);
  assert.equal(G.range(0, 63), 10);
  assert.equal(G.range(0, 9), 1);
  const s = M.start.truenorth();
  s.fixes[9] = 512;
  assert.ok(!M.valid('truenorth', s));
});
// Each triple encodes column, row, and the number of frames to tilt toward that tile.
const quarterRoutes = [
  '219 317 417 31a 217 229 237 247 35a 44b 53a 638 72a 819 90a a1b a28 a37 a47 958',
  '15b 249 348 447 55a 66a 55d 449 438 427 417 407 309 207 30a 407 507 61a 729 828 927 a27 a19 a05',
  '019 027 037 047 15a 168 269 367 467 567 559 547 537 527 517 507 609 707 807 907 919 a2a a38 a47 a57 96a 866',
  '058 14a 248 239 12a 118 107 209 307 407 507 519 527 63a 74a 83b 92a a28 a19 a05',
  'a19 a27 a37 a47 a57 a67 969 867 767 667 659 647 549 43a 428 417 30a 208 30a 319 42a 438 447 457 465',
  'a58 a47 93a 838 829 817 919 81a 829 729 63a 538 42a 418 319 217 229 22g 22g 13b 22d 218 207 109 005',
  '809 907 a07 90a 807 707 719 727 629 527 519 507 409 307 40a 507 519 527 629 53c 548 557 567 469 367 267 259 247 33a 22b 128 03a 048 057 065',
  '139 02c 018 007 109 207 307 407 51a 60b 71b 728 829 927 a27 93c 84a 748 759 659 557 46a 368 267 36a 467 55a 548 535',
  '019 027 129 139 12a 229 12a 027 019 007 109 207 307 41a 50b 608 707 807 70a 607 507 519 527 629 73a 838 849 84g 859 96a a65',
  '058 047 037 12a 118 00a 01a 12a 239 248 349 447 55a 568 55a 64a 73a 838 937 a2a 92a 83a 738 62a 528 519 505',
];
test('quarter all 250 points via taps and drags, with a reload on each tray and a ghost replay', () => {
  const G = require('../arcade/packs/quarter.js'),
    keys = {},
    frames = [],
    pads = [];
  let s = M.start.quarter();
  function restart() {
    s = JSON.parse(JSON.stringify(s));
    cabinet(A.get('quarter'), s, keys, frames, pads);
  }
  restart();
  for (const [i, f] of G.trays.entries()) {
    assert.equal(f.stubs.length, 3);
    assert.ok(f.rows.every((r) => r.length === 11));
    for (const [j, str] of quarterRoutes[i].split(' ').entries()) {
      const [x, y, t] = [...str].map((c) => parseInt(c, 36));
      if (j === 7) {
        keys.p();
        restart();
      }
      const pad = pads.at(-1);
      if (j === 0 || j === 7) pad.onpointerdown([60 + x * 64, 94 + y * 64]);
      else pad.onpointermove([60 + x * 64, 94 + y * 64]);
      for (let z = 0; z < t; z++) frames.at(-1)(1 / 30);
    }
    pads.at(-1).onpointerup();
    const q = G.replay(f, s.logs[i]);
    assert.equal(G.value(f, q), 25, f.name);
    assert.deepEqual(s.best[i], s.logs[i]);
    const prior = JSON.stringify(s);
    keys.v();
    for (let t = 0; t < q.t + 3; t++) frames.at(-1)(1 / 30);
    assert.equal(JSON.stringify(s), prior);
    keys.p();
    keys.g();
    keys.g();
    keys.n();
  }
  assert.equal(s.page, 0);
});
test('quarter keyboard tilt, half speed, pause and rewind preserve a saved best', () => {
  const G = require('../arcade/packs/quarter.js'),
    s = M.start.quarter(),
    keys = {},
    frames = [];
  cabinet(A.get('quarter'), s, keys, frames);
  keys.m();
  keys.ArrowRight();
  for (let j = 0; j < 48; j++) frames[0](1 / 15);
  assert.equal(s.logs[0].length, 48);
  assert.equal(G.replay(G.trays[0], s.logs[0]).mask, 2);
  keys.p();
  frames[0](1 / 15);
  assert.equal(s.logs[0].length, 48);
  keys.ArrowDown();
  for (let j = 0; j < 48; j++) frames[0](1 / 15);
  const prior = s.logs[0].slice();
  keys.u();
  assert.deepEqual(s.logs[0], prior.slice(0, -60));
  keys.u();
  assert.deepEqual(s.logs[0], []);
  keys.r();
  keys.j();
  assert.equal(s.page, 9);
});
test('quarter collisions with walls, timed bumpers, drains and the closing clock', () => {
  const G = require('../arcade/packs/quarter.js'),
    [a, b, , d] = G.trays;
  let q = G.replay(a, Array(22).fill(5).concat(Array(35).fill(7)));
  assert.ok(q.y < 512);
  assert.ok(q.x > 512 && q.x < 1536);
  assert.equal(G.replay(b, Array(14).fill(G.target(384, 1152))).end, 'Drain');
  assert.equal(G.next(d, { ...G.start(d), x: 384, y: 640 }, 4).end, 'Bumper');
  assert.equal(G.replay(a, Array(3600).fill(4)).end, 'Time');
  assert.equal(G.replay(a, Array(3601).fill(4)), null);
  assert.equal(G.value(a, { end: 'Paid', mask: 7, t: 361 }), 22);
  assert.equal(G.value(a, { end: 'Paid', mask: 0, t: 360 }), 13);
});
test('quarter incomplete records and invalid commands cannot award credit', () => {
  const s = M.start.quarter();
  s.best[0] = [5, 5, 5];
  s.logs[1] = [19721];
  assert.ok(!M.valid('quarter', s));
  s.logs[1] = [4];
  s.logs[0] = Array(3601).fill(4);
  assert.ok(!M.valid('quarter', s));
  s.logs[0] = [];
  cabinet(A.get('quarter'), s);
  assert.deepEqual(s.best[0], []);
});
test('tinparade all 13 crews reach gold with mixed touch and key controls, reloads and four upgrades', () => {
  const G = require('../arcade/packs/tinparade.js'),
    keys = {},
    pads = [],
    solutions = [
      '01200',
      '001222',
      '022122',
      '012222',
      '012112',
      '021122',
      '0121202',
      '0222122',
      '0111112',
      '0222221',
      '00222221',
      '01112102',
      '02222221',
    ];
  let s = M.start.tinparade();
  const restore = () => {
    s = JSON.parse(JSON.stringify(s));
    cabinet(A.get('tinparade'), s, keys, [], pads);
  };
  restore();
  for (const [i, f] of G.jobs.entries()) {
    const base = 400 - (f.size - 1) * 47;
    assert.equal(s.page, i);
    for (const [j, n] of [...solutions[i]].entries()) {
      const turns = (+n - s.belts[i][j] + 3) % 3;
      for (let z = 0; z < turns; z++)
        if (j % 2) keys[j + 1]();
        else pads.at(-1).onpointerdown([base + j * 94, 309]);
    }
    pads.at(-1).onpointerdown([base, 431]);
    assert.equal(G.efficiency(f, s.belts[i]), f.goal);
    keys.c();
    restore();
    for (let r = 1; r < f.lots; r++) keys.c();
    assert.equal(G.grade(s, i), 3);
    const old = s.bolts;
    keys.c();
    assert.equal(s.bolts, old);
    keys.m();
    keys.n();
  }
  assert.equal(s.motor, 4);
  assert.equal(s.page, 0);
});
test('tinparade idle production preserves the fraction, pays once and stops at the order cap', () => {
  const G = require('../arcade/packs/tinparade.js'),
    s = M.start.tinparade();
  s.belts[0][2] = 2;
  s.last = 1000;
  const tick = G.period(s);
  assert.equal(G.settle(s, 1000 + tick + 77), 2);
  assert.equal(s.last, 1000 + tick);
  assert.equal(G.settle(s, 1000 + tick + 77), 0);
  assert.equal(G.settle(s, 999), 0);
  assert.equal(G.settle(s, 1000 + 2 * tick), 2);
  assert.equal(G.settle(s, 86400000), 0);
  assert.equal(s.bolts, 4);
  assert.ok(!G.upgrade(s, 86400000));
  assert.equal(s.motor, 0);
  assert.ok(M.valid('tinparade', s));
});
test('tinparade motor upgrades preserve fractional progress and charge once', () => {
  const G = require('../arcade/packs/tinparade.js'),
    s = M.start.tinparade();
  s.belts[0][2] = 2;
  s.last = 10000;
  s.bolts = 3;
  assert.ok(G.upgrade(s, 21250));
  assert.equal(s.motor, 1);
  assert.equal(s.bolts, 0);
  assert.equal(G.settle(s, 23999), 0);
  assert.equal(G.settle(s, 24000), 2);
  s.belts[4].pop();
  assert.ok(!M.valid('tinparade', s));
});
test('tinparade hints work from any crew and an old medal survives retuning', () => {
  const G = require('../arcade/packs/tinparade.js'),
    s = M.start.tinparade();
  for (const [i, f] of G.jobs.entries()) {
    s.page = i;
    const b = G.best(f, s.belts[i]);
    assert.equal(G.efficiency(f, b), f.goal);
    s.belts[i] = b;
    G.run(s, 100);
    s.belts[i].fill(0);
    G.run(s, 1);
    assert.equal(G.grade(s, i), 3);
  }
  s.stock[0][0] = 3;
  assert.ok(!M.valid('tinparade', s));
});
test('hatpass all twelve acts with a mid-shuffle reload and a reload between picks', () => {
  const G = require('../arcade/packs/hatpass.js'),
    keys = {},
    frames = [],
    pads = [];
  let s = M.start.hatpass();
  const restore = () => {
    s = JSON.parse(JSON.stringify(s));
    cabinet(A.get('hatpass'), s, keys, frames, pads);
  };
  restore();
  for (const [i, f] of G.acts.entries()) {
    const g = G.show(f, s.rounds[i].seed);
    assert.equal((pads.at(-1)['aria-label'].match(/empty/g) || []).length, f.n - f.prizes);
    keys.s();
    keys['1']();
    for (let j = 0; j < 30; j++) frames.at(-1)(0.05);
    assert.equal(s.rounds[i].index, 1);
    restore();
    keys.p();
    for (let j = 0; j < 240; j++) frames.at(-1)(0.05);
    assert.equal(s.rounds[i].index, g.steps.length);
    const solution = G.answer(g);
    for (const [k, n] of solution.entries()) {
      if (k) restore();
      if (k % 2) keys[n + 1]();
      else pads.at(-1).onpointerdown([400 + (n - (f.n - 1) / 2) * Math.min(202, 728 / f.n), 255]);
    }
    assert.equal(s.stars[i], 3);
    assert.equal(s.streak, i + 1);
    keys['1']();
    keys.r();
    assert.equal(s.streak, i + 1);
    keys.n();
  }
  assert.equal(s.record, 12);
});
test('hatpass feints keep hats and prizes still, a pass leaves the hats, rotations carry the prizes', () => {
  const G = require('../arcade/packs/hatpass.js');
  const g = {
    start: [0, 1, 2, 3],
    steps: [
      { kind: 'f', slots: [1, 0] },
      { kind: 'p', slots: [2, 0] },
      { kind: 'r', slots: [3, 0, 1] },
      { kind: 's', slots: [1, 2] },
    ],
    ask: [0, 1, 2],
  };
  assert.deepEqual(G.state(g, 0), G.state(g, 1));
  assert.deepEqual(G.state(g, 2), { hat: [0, 1, 2, 3], prize: [2, 1, 0, 3] });
  assert.deepEqual(G.state(g, 3), { hat: [3, 0, 2, 1], prize: [3, 2, 0, 1] });
  assert.deepEqual(G.answer(g), [1, 3, 2]);
});
test('hatpass slow motion, replay penalties, fresh shuffles and a broken streak', () => {
  const G = require('../arcade/packs/hatpass.js'),
    s = M.start.hatpass(),
    k = {},
    frames = [];
  cabinet(A.get('hatpass'), s, k, frames);
  function play() {
    k.p();
    for (let i = 0; i < 160; i++) frames[0](0.05);
  }
  k.m();
  k.s();
  for (let i = 0; i < 26; i++) frames[0](0.05);
  const r = s.rounds[0];
  assert.equal(r.index, 0);
  k.m();
  assert.equal(r.index, 0);
  // Changing speed retains 650 ms of the 1150 ms move.
  for (let i = 0; i < 10; i++) frames[0](0.05);
  assert.equal(r.index, 1);
  k.r();
  play();
  assert.equal(r.help, 1);
  k[G.answer(G.show(G.acts[0], r.seed))[0] + 1]();
  assert.equal(s.stars[0], 2);
  k.d();
  assert.notEqual(r.seed, s.rounds[0].seed);
  play();
  k[((G.answer(G.show(G.acts[0], s.rounds[0].seed))[0] + 1) % 3) + 1]();
  assert.deepEqual([s.streak, s.record, s.stars[0]], [0, 1, 2]);
});
test('hatpass randomized shows keep one of each prize and reject duplicated picks', () => {
  const G = require('../arcade/packs/hatpass.js'),
    s = M.start.hatpass();
  for (const f of G.acts) {
    const outcomes = new Set();
    for (let i = 0; i < 64; i++) {
      const g = G.show(f, i),
        a = G.answer(g);
      assert.equal(new Set(a).size, f.count);
      assert.ok(a.every((x) => x >= 0 && x < f.n));
      outcomes.add(a.join());
    }
    assert.ok(outcomes.size >= f.n);
  }
  s.rounds[11].index = 9;
  s.rounds[11].picks = [0, 0];
  assert.ok(!M.valid('hatpass', s));
  s.rounds[11].picks = [0, 2];
  assert.ok(M.valid('hatpass', s));
  s.rounds[11].index--;
  assert.ok(!M.valid('hatpass', s));
});
test('deeds all sixteen orchards have a unique tiling, including both apples on double trees', () => {
  const G = require('../arcade/packs/deeds.js');
  for (const [i, f] of G.farms.entries()) {
    assert.equal(f.cells.length, f.n * f.n);
    assert.equal(f.cells.includes(2), i >= 6);
    const answers = G.solve(f);
    assert.equal(answers.length, 1);
    const q = G.replay(f, answers[0]);
    assert.ok(q.done);
    assert.equal(q.plots.length, f.barns.length);
    assert.ok(q.plots.every((p) => p.fruit === p.need && p.barns.length === 1));
    assert.ok(G.options(f).length > q.plots.length);
  }
});
test('deeds all maps clear with drags and reverse taps over reloads, records survive undo', () => {
  const G = require('../arcade/packs/deeds.js'),
    keys = {},
    pads = [],
    solutions = [
      [7, 525, 655],
      [2, 269, 207, 398],
      [131, 399, 268, 1, 333],
      [15, 137, 1304, 787, 80],
      [6, 135, 215, 270, 662, 1240],
      [1176, 790, 20, 1045, 75, 206, 135],
      [196, 329, 2, 856, 662],
      [30, 1248, 80, 343, 1378, 1891],
      [855, 30, 69, 1821, 2019, 1627, 459],
      [201, 273, 981, 1431, 1568, 84, 18, 1763],
      [261, 25, 529, 131, 1307, 1442, 1951, 2081, 1507],
      [7, 2415, 1505, 107, 144, 938, 432, 211],
      [36, 202, 262, 731, 1119, 2096, 2477, 2732, 165],
      [5, 418, 2672, 2734, 1711, 1824, 460, 915, 1369, 2279],
      [3901, 2619, 545, 3383, 4031, 3, 271, 659, 1319, 1699, 2863],
      [2, 197, 391, 521, 651, 781, 911, 1471, 1572, 1044, 1405, 2618, 2812],
    ];
  let s = M.start.deeds();
  function restore() {
    s = JSON.parse(JSON.stringify(s));
    cabinet(A.get('deeds'), s, keys, [], pads);
  }
  restore();
  for (const [i, f] of G.farms.entries()) {
    const pt = (k) => [
      50 + (((k % f.n) + 0.5) * 560) / f.n,
      45 + ((Math.floor(k / f.n) + 0.5) * 560) / f.n,
    ];
    for (const [j, n] of solutions[i].entries()) {
      const c = pads.at(-1);
      c.onpointerdown(pt(n % 64));
      if (j % 2) {
        c.onpointerup(pt(n % 64));
        c.onpointerdown(pt(n >> 6));
      } else c.onpointermove(pt(n >> 6));
      c.onpointerup(pt(n >> 6));
      assert.equal(s.logs[i].length, j + 1);
      if (j === 1) restore();
    }
    assert.equal(s.stars[i], 3);
    keys.u();
    assert.equal(s.stars[i], 3);
    keys.n();
  }
});
test('deeds a tempting fence blocks a farm, removable with the keyboard after a hint', () => {
  const G = require('../arcade/packs/deeds.js'),
    keys = {},
    s = M.start.deeds(),
    pads = [];
  cabinet(A.get('deeds'), s, keys, [], pads);
  keys.Enter();
  keys.ArrowDown();
  keys.ArrowRight();
  keys.ArrowRight();
  keys.Enter();
  assert.deepEqual(s.logs[0], [6]);
  assert.deepEqual(G.solve(G.farms[0], G.replay(G.farms[0], [6]).plots), []);
  keys.h();
  assert.match(pads[0]['aria-label'], /Remove A1 to C2/);
  keys.h();
  assert.equal(s.tips[0], 1);
  keys.Enter();
  assert.deepEqual(s.logs[0], []);
  keys.h();
  keys.h();
  assert.equal(s.tips[0], 2);
  keys.Enter();
  keys.ArrowDown();
  keys.ArrowLeft();
  keys.Enter();
  assert.deepEqual(s.logs[0], [7]);
  keys.r();
  assert.equal(s.tips[0], 0);
});
test('deeds outside gestures, overlap and impossible saves cannot create land', () => {
  const G = require('../arcade/packs/deeds.js'),
    f = G.farms[0],
    s = M.start.deeds(),
    pads = [];
  s.logs[0] = [7, 7];
  cabinet(A.get('deeds'), s, {}, [], pads);
  assert.deepEqual(s.logs[0], []);
  assert.equal(G.lot(f, 4095), null);
  assert.equal(G.replay(f, [7, 139]), null);
  const pad = pads[0];
  pad.onpointerdown([100, 100]);
  pad.onpointerup([650, 100]);
  pad.onpointerdown([100, 100]);
  pad.onpointercancel();
  assert.deepEqual(s.logs[0], []);
  s.logs[2] = [4100];
  assert.ok(!M.valid('deeds', s));
});
test('council all ten opponents are beatable through the controls across reloads', () => {
  const G = require('../arcade/packs/council.js'),
    scripts = [
      ['Wren', [29, 27, 16, 18, 14, 12, 1, 7], [15, 12]],
      ['Juno', [30, 29, 19, 20, 9, 8, 2, 7], [16, 5]],
      ['Rye', [25, 24, 20, 23, 10, 14, 3, 5], [15, 9]],
      ['Fenn', [30, 25, 20, 16, 10, 15, 3, 5], [18, 14]],
      ['Ember', [19, 26, 24, 22, 12, 13, 1, 7], [18, 17]],
      ['Aster', [28, 16, 11, 15, 5, 6, 18, 25], [15, 14]],
      ['Nox', [22, 23, 25, 27, 12, 13, 0, 2], [15, 10]],
      ['Vesper', [25, 20, 22, 31, 10, 11, 0, 5], [18, 16]],
      ['Peregrine', [30, 18, 19, 8, 15, 28, 1, 5], [14, 13]],
      ['Sol', [24, 11, 7, 25, 21, 22, 10, 4], [12, 11]],
    ],
    keys = {},
    pads = [];
  let s = M.start.council();
  function restore() {
    s = JSON.parse(JSON.stringify(s));
    cabinet(A.get('council'), s, keys, [], pads);
  }
  restore();
  for (const [i, [name, game, score]] of scripts.entries()) {
    const f = G.houses[i];
    assert.equal(f.name, name);
    for (let t = 0; t < 8; t += 2) {
      const k = game[t];
      if (t === 4) restore();
      if (t % 4) {
        pads.at(-1).onpointerdown([80 + 173 * (k >> 3), 630]);
        pads.at(-1).onpointerdown(G.position(k % 8));
      } else {
        keys['qwer'[k >> 3]]();
        keys[1 + (k % 8)]();
      }
      assert.equal(s.logs[i].length, t);
      keys.Enter();
      assert.deepEqual(s.logs[i], game.slice(0, t + 2));
    }
    assert.equal(s.wins[i], 1);
    assert.deepEqual(G.count(f, G.replay(game)), score);
    assert.ok(score[0] > score[1]);
    keys.u();
    assert.equal(s.logs[i].length, 6);
    keys.r();
    assert.equal(s.wins[i], 1);
    keys.n();
  }
});
test('council two-player matches keep separate turns and cannot award solo medals', () => {
  const G = require('../arcade/packs/council.js'),
    s = M.start.council(),
    keys = {};
  cabinet(A.get('council'), s, keys);
  keys.h();
  keys.Enter();
  const old = s.logs[0].slice();
  keys.m();
  for (const k of [29, 27, 16, 18, 14, 12, 1, 7]) {
    keys['qwer'[k >> 3]]();
    keys[(k % 8) + 1]();
    keys.Enter();
  }
  assert.deepEqual(G.count(G.houses[0], G.replay(s.local[0])), [15, 12]);
  assert.equal(s.wins[0], 0);
  keys.u();
  assert.equal(s.local[0].length, 7);
  keys.m();
  assert.deepEqual(s.logs[0], old);
});
test('council ties, same-color halls and wraparound at the final sconce', () => {
  const G = require('../arcade/packs/council.js'),
    q = G.replay([0, 7, 9, 22]);
  assert.equal(G.owner(q, 7), 0);
  assert.equal(G.owner(q, 0), 1);
  assert.equal(G.owner(q, 6), -1);
  assert.equal(G.owner(q, 5), null);
  assert.equal(G.put(q, 10), null);
  assert.equal(G.replay([0, 0]), null);
  assert.equal(G.put(q, 32), null);
});
test('council bad logs are isolated, reload handles an interrupted rival response', () => {
  const s = M.start.council();
  s.logs[1] = [9, 9];
  s.local[0] = [2, 1];
  s.logs[0] = [29];
  cabinet(A.get('council'), s);
  assert.deepEqual(s.logs[1], []);
  assert.deepEqual(s.local[0], [2, 1]);
  assert.deepEqual(s.logs[0], [29, 27]);
  s.local[2] = [32];
  assert.ok(!M.valid('council', s));
});
test('the hotel lift completes ten shifts at the shortest time and resumes after every pickup', () => {
  const L = require('../arcade/packs/lift.js');
  let s = M.start.lift();
  const keys = {},
    frames = [],
    surfaces = [];
  let click = cabinet(A.get('lift'), s, keys, frames, surfaces);
  for (const [i, [name, t]] of L.shifts.entries()) {
    const best = L.route(t);
    assert.equal(best.length, [8, 14, 13, 14, 18, 19, 20, 21, 20, 27][i], name);
    for (const [j, k] of [...best].entries()) {
      if ('+-='.includes(k)) keys[{ '+': 'ArrowUp', '-': 'ArrowDown', '=': 'w' }[k]]();
      else {
        const index = 'ABCDEFG'.indexOf(k);
        surfaces.at(-1).onpointerdown([450, 100 + index * 42]);
        s = JSON.parse(JSON.stringify(s));
        click = cabinet(A.get('lift'), s, keys, frames, surfaces);
      }
      frames.at(-1)(0.05);
      assert.equal(s.logs[i], best.slice(0, j + 1));
      assert.ok(L.space(t, L.replay(t, s.logs[i])) <= 3);
    }
    assert.equal(s.best[i], best.length);
    assert.equal(s.gold, (2 << i) - 1);
    if (i < 9) click('Shift ›');
  }
});
test('hotel boarding enforces space and release times and includes a punctual arrival', () => {
  const L = require('../arcade/packs/lift.js');
  const t = [
    [0, 1, 0, 2, 2],
    [0, 2, 0, 7, 2],
    [0, 1, 1, 9, 1],
  ];
  assert.equal(L.act(t, L.start(), 'C'), null);
  assert.equal(L.act(t, L.replay(t, 'A'), 'B'), null);
  assert.equal(L.replay(t, 'A+').off, 1);
  assert.equal(L.replay(t, '=A').status, 'late');
  assert.equal(L.route(t, L.replay(t, '=')), null);
  assert.equal(L.act(t, L.start(), '-'), null);
});
test('hotel undo, redo and radio advice do not overwrite other shift drafts', () => {
  const s = M.start.lift(),
    keys = {};
  const click = cabinet(A.get('lift'), s, keys);
  click('Board Kit');
  keys.b();
  keys.n();
  keys.w();
  keys.p();
  assert.equal(s.logs[0], 'AB');
  assert.equal(s.logs[1], '=');
  for (let i = 0; i < 7; i++) keys.w();
  keys.z();
  keys.y();
  assert.equal(s.logs[0], 'AB=====');
  for (let i = 0; i < 5; i++) keys.z();
  click('Radio');
  for (const k of ['ArrowUp', 'ArrowUp', 'ArrowUp', 'c', 'ArrowUp', 'ArrowUp']) keys[k]();
  assert.equal(s.gold, 0);
  assert.equal(s.best[0], 8);
  assert.equal(s.help, 1);
  click('Retry');
  assert.equal(s.help, 0);
  assert.equal(s.logs[1], '=');
  assert.equal(s.best[0], 8);
});
test('all 18 solo court matches are winnable, including a reload after every reply', () => {
  const C = require('../arcade/packs/court.js');
  const runs = [
    ['YShCVweu', 'nPeNDVTw', 'VSebDtIo'],
    ['DVtNirQQ', 'QVtbBEvY', 'wDVNrYFj'],
    ['BqDuUdiO', 'AbQuDVfZ', 'gpDVtfXU'],
    ['YEQhAmpq', 'YEPhsHCK', 'EsHWKZQm'],
    ['AmPLhXdJ', 'XoJdLGgF', 'ImLhZQkg'],
    ['JhfdGAEu', 'wdLZAfGq', 'vhXGAQlj'],
  ];
  let s = M.start.court();
  const keys = {},
    surfaces = [];
  let click = cabinet(A.get('court'), s, keys, [], surfaces);
  for (const [page, lines] of runs.entries()) {
    for (const [rival, log] of lines.entries()) {
      const index = 4 * page + rival;
      for (const [n, c] of [...log].entries()) {
        const i = C.alphabet.indexOf(c);
        surfaces.at(-1).onpointerdown([57 + (i % 7) * 65, 77 + Math.floor(i / 7) * 65]);
        assert.equal(s.logs[index].length, n * 2, 'preview is temporary');
        keys.x();
        assert.equal(s.logs[index].length, n * 2 + 2);
        s = JSON.parse(JSON.stringify(s));
        click = cabinet(A.get('court'), s, keys, [], surfaces);
      }
      const end = C.replay(page, s.logs[index]);
      assert.equal(end.turn, 16);
      assert.ok(C.utility(end, 0) > 0);
      assert.equal(s.wins[page], (2 << rival) - 1);
      const finished = s.logs[index];
      click('Review');
      for (let i = 0; i < 16; i++) keys.ArrowRight();
      keys.z();
      keys.x();
      assert.equal(s.logs[index], finished);
      click('Return');
      click('Undo');
      assert.equal(s.logs[index].length, 14);
      assert.equal(s.wins[page], (2 << rival) - 1);
      keys.d();
    }
    keys.d();
    keys.n();
  }
  assert.deepEqual(s.wins, Array(6).fill(7));
});
test('court light reflects both ways, double-lit squares cancel and blockers stop rays', () => {
  const { start, apply, rays } = require('../arcade/packs/court.js');
  const lit = apply(start(0), 7);
  assert.equal(rays(lit).lit[1], 1);
  assert.equal(rays(lit).lit[9], 0);
  const flipped = apply(lit, 8);
  assert.equal(rays(flipped).lit[1], 0);
  assert.equal(rays(flipped).lit[15], 1);
  assert.equal(apply(flipped, 8), null);
  const shared = apply(apply(start(0), 24), 19);
  assert.deepEqual(rays(shared).score, [14, 11]);
  assert.equal(rays(shared).lit[17], 3);
  assert.equal(rays(apply(start(1), 8)).lit[10], 0);
  assert.equal(rays(apply(apply(start(0), 0), 1)).lit[2], 2);
});
test('local mirror budgets, confirmation and completed matches stay separate from solo wins', () => {
  const C = require('../arcade/packs/court.js');
  const s = M.start.court(),
    keys = {},
    surfaces = [];
  const click = cabinet(A.get('court'), s, keys, [], surfaces);
  for (let i = 0; i < 3; i++) keys.d();
  const play = (k) => {
    surfaces[0].onpointerdown([57 + (k % 7) * 65, 77 + Math.floor(k / 7) * 65]);
    keys.x();
  };
  play(8);
  play(8);
  assert.equal(s.logs[3].length, 1);
  play(0);
  play(12);
  play(1);
  play(36);
  assert.equal(s.logs[3].length, 4);
  click('Rematch');
  click('Clear');
  assert.equal(s.logs[3].length, 4);
  for (let i = 4; i < 16; i++) {
    const a = C.replay(0, s.logs[3]);
    play(C.choices(a)[0]);
  }
  assert.equal(s.logs[3].length, 16);
  assert.equal(s.wins[0], 0);
  keys.d();
  assert.equal(s.logs[0], '');
  assert.equal(s.logs[3].length, 16);
  s.logs[0] = 'a';
  assert.equal(M.valid('court', s), false);
});
test('wheel and fire shapes every order at par with the actual narrow and wide controls', () => {
  const K = require('../arcade/packs/kiln.js');
  const runs = [
    'jo',
    'hmmnop',
    'ajmmono',
    'bsstuuv',
    'aadmmn',
    'cffpst',
    'adlllmuvv',
    'ffhjtu',
    'efffstu',
    'bsstuuuv',
    'aaemmnonpn',
    'bpssstu',
  ];
  let s = M.start.kiln(),
    keys = {},
    frames = [],
    surfaces = [];
  let click = cabinet(A.get('kiln'), s, keys, frames, surfaces);
  for (const [i, log] of runs.entries()) {
    const [name, target] = K.pieces[i];
    assert.equal(K.cost(K.base, target), log.length, name);
    let wide = false;
    for (const c of log) {
      const k = K.codes.indexOf(c);
      if (k >= 12 !== wide) {
        keys.w();
        wide = !wide;
      }
      surfaces.at(-1).onpointerdown([457, 104 + 44 * ((k % 6) + (wide ? 1 : 0))]);
      if (k % 12 >= 6) keys.ArrowDown();
      else keys.ArrowUp();
      frames.at(-1)(0.075);
    }
    assert.equal(s.logs[i], log);
    assert.equal(K.replay(log).shape, target);
    s = JSON.parse(JSON.stringify(s));
    click = cabinet(A.get('kiln'), s, keys, frames, surfaces);
    keys.g();
    keys.t();
    click('Fire');
    assert.equal(s.fired[i], 5);
    assert.equal(s.best[i], log.length);
    assert.equal(s.gold, (2 << i) - 1);
    if (i < 11) click('Order ›');
  }
  click('Shelf');
  frames.at(-1)(0.05);
  surfaces.at(-1).onpointerdown([63, 53]);
  assert.equal(s.page, 0);
});
test('hints follow legal pulls, preserve clay and require fresh clay for gold', () => {
  const K = require('../arcade/packs/kiln.js');
  for (const [name, target] of K.pieces.slice(0, 12)) {
    let shape = K.base;
    for (let i = 0; i < K.cost(K.base, target); i++) {
      const k = K.tip(shape, target);
      const next = K.pull(shape, k);
      assert.ok(next, name);
      assert.equal(
        [...next].reduce((n, d) => n + Number(d), 0),
        28,
      );
      assert.equal(K.pull(next, k % 12 >= 6 ? k - 6 : k + 6), shape);
      shape = next;
    }
    assert.equal(shape, target);
  }
  const s = M.start.kiln(),
    keys = {};
  const click = cabinet(A.get('kiln'), s, keys);
  keys.h();
  keys.ArrowDown();
  keys.h();
  keys.ArrowUp();
  keys.f();
  assert.equal(s.best[0], 2);
  assert.equal(s.gold, 0);
  click('Fresh clay');
  assert.equal(s.help, 0);
  assert.equal(s.best[0], 2);
});
test('pottery shelf retains six distinct glazes across reloads while studio preserves order drafts', () => {
  let s = M.start.kiln(),
    keys = {};
  const frames = [],
    surfaces = [];
  let click = cabinet(A.get('kiln'), s, keys, frames, surfaces);
  keys.n();
  keys.ArrowUp();
  click('Studio');
  keys.ArrowDown();
  for (let i = 0; i < 8; i++) {
    keys.f();
    keys.f();
    if (i === 3) keys.t();
    keys.g();
  }
  assert.equal(s.shelf.length, 6);
  assert.equal(new Set(s.shelf).size, 6);
  assert.ok(s.shelf.every((v) => v.slice(0, 7) === '4435444'));
  s = JSON.parse(JSON.stringify(s));
  click = cabinet(A.get('kiln'), s, keys, frames, surfaces);
  click('Shelf');
  surfaces.at(-1).onpointerdown([50, 320]);
  frames.at(-1)(0.06);
  click('Orders');
  assert.equal(s.page, 1);
  assert.equal(s.logs[1], 'c');
  assert.equal(s.logs[12], 'i');
  assert.ok(s.best.every((n) => !n));
  s.shelf[0] = '1111111f';
  assert.equal(M.valid('kiln', s), false);
});
test('all ten starling routes reach golden wings at full speed, slow speed and gate by gate', () => {
  const F = require('../arcade/packs/starling.js');
  for (const pace of [0, 1, 2]) {
    let s = M.start.starling();
    s.pace = pace;
    for (let page = 0; page < 10; page++) {
      const keys = {},
        frames = [],
        surfaces = [];
      const click = cabinet(A.get('starling'), s, keys, frames, surfaces);
      const t = F.flight(page);
      if (pace !== 2) click('Fly');
      let elapsed = 0;
      function advanceTo(distance) {
        while (elapsed * t.speed < distance) {
          frames[0](0.05);
          elapsed += (pace === 1 ? 0.65 : 1) * 0.05;
        }
      }
      for (const [i, g] of t.gates.entries()) {
        if (pace !== 2) advanceTo(g.x - 348);
        if (i === 1 && pace !== 2) {
          keys.p();
          for (let n = 0; n < 20; n++) frames[0](0.05);
          keys.p();
        }
        surfaces[0].onpointerdown([50, g.y]);
        keys[g.type === 'f' ? 2 : g.type === 's' ? 3 : 1]();
        if (pace === 2) keys.p();
      }
      if (pace !== 2) advanceTo(t.gates.at(-1).x);
      assert.equal(s.best[page], t.total, t.name + ' pace ' + pace);
      assert.equal(s.gold, (2 << page) - 1, t.name);
      if (page !== 9) click('Route ›');
      s = JSON.parse(JSON.stringify(s));
    }
  }
});
test('starling recalls protect two wipes, then scatter, and a bell returns resting birds', () => {
  const F = require('../arcade/packs/starling.js');
  let a = F.flight(0);
  a.status = 'flying';
  a.lane = 5;
  for (let i = 0; i < 1500; i++) F.move(a);
  assert.equal(a.status, 'scattered');
  assert.equal(a.saves, 0);
  assert.equal(a.letters, 0);
  a = F.flight(0);
  a.status = 'flying';
  a.scroll = a.gates[2].x - 200;
  a.passed = 2;
  a.gates[0].passed = a.gates[1].passed = true;
  a.flock[3].rest = 130;
  a.lane = 2;
  a.y = F.lane(2);
  for (let i = 0; i < 26; i++) F.move(a);
  assert.equal(a.letters, 1);
  assert.equal(F.survivors(a), 7);
});
test('starling rejects forged medals, retains a best after a failed run and allows retry', () => {
  const s = M.start.starling(),
    keys = {};
  s.gold = 1;
  assert.equal(M.valid('starling', s), false);
  s.best[0] = 11;
  const click = cabinet(A.get('starling'), s, keys);
  click('Pace · 100%');
  click('Pace · 65%');
  keys.ArrowDown();
  keys.ArrowDown();
  keys.p();
  keys.p();
  keys.p();
  click('Fly again');
  assert.equal(s.gold, 1);
  assert.equal(s.best[0], 11);
});
test('every rescue chart has a unique fleet and reaches gold after reloading mid-search', () => {
  const R = require('../arcade/packs/rescue.js');
  const goals = [10, 17, 5, 48, 14, 98, 73, 7, 13, 7, 131, 37];
  const keys = {},
    surfaces = [],
    frames = [];
  let s = M.start.rescue();
  let click = cabinet(A.get('rescue'), s, keys, frames, surfaces);
  for (let i = 0; i < 12; i++) {
    const t = R.chart(i),
      h = R.clues(t, t.boats);
    assert.equal(h.par, i < 4 ? 2 : 3);
    assert.equal(h.possible(h.full).length, 1);
    assert.ok(t.sea.every((x) => t.dist.every((d) => d[x] > 0)));
    for (const j of t.masts.keys()) {
      if (!(goals[i] & (1 << j))) continue;
      keys[j + 1]();
      keys.p();
      frames.at(-1)(0.05);
      s = JSON.parse(JSON.stringify(s));
      click = cabinet(A.get('rescue'), s, keys, frames, surfaces);
    }
    assert.equal(s.runs[i].mask, goals[i]);
    const [only] = h.possible(goals[i]);
    for (const k of only)
      surfaces
        .at(-1)
        .onpointerdown([40 + 60 * (k % 7) + 30 * (Math.floor(k / 7) % 2), 84 + 51 * Math.floor(k / 7)]);
    click('Rescue');
    assert.equal(s.medals[i], 2);
    assert.equal(s.runs[i].won, true);
    if (i < 11) keys.n();
  }
  click('Replot');
  assert.ok(!s.runs[11].won);
  assert.deepEqual(s.medals, Array(12).fill(2));
});
test('rescue requires evidence, checks flags and keeps the practice fleet out of campaign saves', () => {
  const keys = {},
    s = M.start.rescue(),
    click = cabinet(A.get('rescue'), s, keys);
  keys.ArrowRight();
  for (let i = 0; i < 3; i++) keys.ArrowDown();
  keys.f();
  assert.deepEqual(s.runs[0].pins, [22]);
  keys[2]();
  keys.p();
  keys.x();
  assert.equal(s.medals[0], 0);
  const old = JSON.stringify(s);
  click('Practice');
  keys.h();
  keys.p();
  click('New fleet');
  click('Campaign');
  assert.equal(JSON.stringify(s), old);
  keys[4]();
  keys.p();
  keys.h();
  keys.x();
  assert.equal(s.medals[0], 1);
  click('Replot');
  keys[2]();
  keys.p();
  keys[4]();
  keys.p();
  keys.ArrowLeft();
  keys.f();
  keys.x();
  assert.equal(s.runs[0].won, false);
  assert.equal(s.medals[0], 1);
  s.runs[0].mask = 16;
  assert.equal(M.valid('rescue', s), false);
});
test('rescue navigator resolves fresh fleets with only the evidence from each pulse', () => {
  const R = require('../arcade/packs/rescue.js');
  for (let i = 0; i < 12; i++) {
    const t = R.chart(i);
    for (let seed = 0; seed < 6; seed++) {
      const boats = R.practice(t, seed);
      assert.ok(!boats.every((b) => t.boats.includes(b)));
      const h = R.clues(t, boats);
      let mask = 0,
        rows = t.options;
      while (rows.length !== 1) {
        const k = R.suggest(t, rows, mask);
        assert.ok(k >= 0 && !(mask & (1 << k)));
        mask |= 1 << k;
        rows = h.possible(mask);
      }
      assert.deepEqual(rows[0], boats);
      assert.ok(h.par > 0);
    }
  }
});
test('rally gold times are shortest legal runs through every gate in order', () => {
  const { courses, move, gold, digits, replay } = require('../arcade/packs/rally.js');
  for (const [i, t] of courses.entries()) {
    const n = gold[i].length;
    assert.equal(replay(t, gold[i]).at(-1).gate, t.gates.length);
    const seen = new Set(),
      q = [[t.start, 0]];
    for (const [a, len] of q) {
      if (len >= n - 1) break;
      for (const k of digits) {
        const b = move(t, a, k);
        if (!b) continue;
        assert.notEqual(b.gate, t.gates.length, t.name);
        const id = (((b.gate * 11 + b.vy + 5) * 11 + b.vx + 5) * 11 + b.y) * 19 + b.x;
        if (!seen.has(id)) {
          q.push([b, len + 1]);
          seen.add(id);
        }
      }
    }
  }
});
test('rally ghost runs earn gold through steering keys and by tapping each tile', () => {
  const { courses, gold, replay } = require('../arcade/packs/rally.js');
  let s = M.start.rally();
  const keys = {},
    frames = [],
    surfaces = [];
  let click = cabinet(A.get('rally'), s, keys, frames, surfaces);
  click('Ghost off');
  for (const [i, t] of courses.entries()) {
    const path = replay(t, gold[i]);
    for (const k of gold[i]) {
      keys[k]();
      frames.at(-1)(0.05);
    }
    assert.equal(s.best[i], gold[i]);
    s = JSON.parse(JSON.stringify(s));
    click = cabinet(A.get('rally'), s, keys, frames, surfaces);
    click('Retry');
    assert.equal(s.best[i], gold[i]);
    for (const b of path.slice(1)) {
      surfaces.at(-1).onpointerdown([b.x * 40 + 20, b.y * 40 + 68]);
      assert.deepEqual(replay(t, s.logs[i]).at(-1), b, t.name);
    }
    assert.equal(s.logs[i].length, gold[i].length);
    if (i < 11) click('Course ›');
  }
  assert.deepEqual(s.best, gold);
  click('Ghost · Gold');
  assert.equal(s.ghost, 2);
  click('Undo');
  const partial = s.logs[11];
  click('‹ Course');
  click('Course ›');
  assert.equal(s.logs[11], partial);
  assert.deepEqual(s.best, gold);
});
test('rally checks the whole segment, stops in sand, locks steering on ice and permits braking', () => {
  const { courses, move, locate, segment } = require('../arcade/packs/rally.js');
  const t = courses[0],
    a = { ...t.start, vx: 3 };
  assert.deepEqual(segment(0, 0, 3, 1), [
    [1, 0],
    [2, 1],
    [3, 1],
  ]);
  const trial = { ...t, road: [...t.road] };
  trial.road[locate(3, 8)] = 0;
  assert.equal(move(trial, a, '6'), null);
  trial.road[locate(3, 8)] = 2;
  assert.deepEqual(move(trial, a, '6'), { ...a, x: 3, vx: 0 });
  trial.road[locate(1, 8)] = 3;
  assert.equal(move(trial, a, '6'), null);
  assert.equal(move(trial, a, '5').x, 3);
  assert.equal(move(t, move(t, t.start, '9'), '1').vx, 0);
  assert.equal(move(t, move(t, t.start, '9'), '1').vy, 0);
  const s = M.start.rally();
  for (const bad of ['0', '99a', 0, '5'.repeat(121)]) {
    s.logs[0] = bad;
    assert.equal(M.valid('rally', s), false);
  }
});
test('eight market campaigns are winnable using only basket value and weather', () => {
  const G = require('../arcade/packs/grove.js');
  let s = M.start.grove();
  const strategies = [
    '20-96cs',
    '012-99cs',
    '12-99cs',
    '301-99c',
    '21-73cs',
    '32-99cs',
    '32-99c',
    '12-99c',
  ];
  for (const [i, strategy] of strategies.entries()) {
    const [path, p] = strategy.split('-');
    const keys = {},
      frames = [];
    let click = cabinet(A.get('grove'), s, keys, frames);
    let a = G.start(G.seeds[i], i);
    for (let n = 0; n < 140 && a.stage !== 'end'; n++) {
      if (a.stage === 'camp') {
        if (a.day <= 3 && p.includes('c') && !(a.gear & 1) && a.bank >= 8) click('Wax coat · 8');
        else if (a.day <= 3 && p.includes('s') && !(a.gear & 2) && a.bank >= 6) click('Shears · 6');
        else keys[+path[(a.day - 1) % path.length] + 1]();
      } else if (a.stage === 'receipt') {
        s = JSON.parse(JSON.stringify(s));
        click = cabinet(A.get('grove'), s, keys, frames);
        keys.n();
      } else {
        const value = G.cash(a).total;
        if (a.basket && (value >= +p[0] * 3 || (a.rain === (a.gear & 1 ? 2 : 1) && value >= +p[1] * 3)))
          keys.s();
        else keys.x();
      }
      frames.at(-1)(0.05);
      a = G.replay(G.seeds[i], i, s.logs[i]);
      assert.equal(s.logs[i].length, n + 1);
    }
    assert.equal(a.stage, 'end');
    assert.ok(G.goal(a));
    assert.equal(s.best[i], a.bank);
    assert.equal(s.won, (2 << i) - 1);
    if (i !== 7) click('Next week ›');
    else {
      click('Replay week');
      assert.equal(s.best[i], a.bank);
      assert.equal(s.won, 255);
    }
  }
});
test('market rain, gear, order bonuses and terminal states', () => {
  const { start, act, replay, cash, goal } = require('../arcade/packs/grove.js');
  const a = replay(5, 0, '2888');
  assert.equal(cash(a).total, 15);
  assert.equal(act(a, 9).net, 15);
  const wet = { ...a, rain: 1, deck: 'rct' };
  const route = start(7, 1);
  const rain = (s) => s.deck.split('r').length - 1;
  assert.equal(rain(act({ ...route, lastTrail: 0 }, 0)), rain(act(route, 0)) + 2);
  assert.equal(cash({ ...a, trail: 3, basket: 'bbmm' }).pair, 8);
  assert.equal(act(wet, 8).net, 0);
  assert.equal(act({ ...wet, gear: 8 }, 8).net, 5);
  assert.equal(act({ ...wet, gear: 1 }, 8).rain, 2);
  assert.equal(act({ ...wet, deck: 'st' }, 8).rain, 0);
  assert.equal(act({ ...wet, deck: 'tc', gear: 2 }, 8).basket, a.basket);
  const camp = { ...start(5, 0), bank: 8 };
  const guide = act(camp, 6);
  assert.equal(act(guide, 6), null);
  const branch = act(guide, 1),
    skipped = act(branch, 10);
  assert.equal(skipped.deck.at(-1), branch.deck[0]);
  assert.equal(act(skipped, 10), null);
  assert.equal(act({ ...wet, stage: 'end' }, 8), null);
  assert.equal(goal({ ...start(35, 7), bank: 120, sold: 2 }), false);
  assert.equal(goal({ ...start(35, 7), bank: 92, sold: 3 }), true);
});
test('every Word Loom board fits all six clues and reaches the swap lower bound by pointer', () => {
  const { boards, cells, groups, replay, clue } = require('../arcade/packs/loom.js');
  let s = M.start.loom();
  const seen = new Set();
  for (const [i, b] of boards.entries()) {
    const frames = [],
      surfaces = [];
    const click = cabinet(A.get('loom'), s, {}, frames, surfaces);
    assert.equal(cells.filter((k) => b.start[k] !== b.solution[k]).length, 2 * b.par);
    assert.equal([...b.start].sort().join(''), [...b.solution].sort().join(''));
    for (const [j, g] of groups.entries()) {
      assert.equal(g.map((k) => b.solution[k]).join(''), b.words[j]);
      assert.ok(b.clues[j].length > 5);
      seen.add(b.words[j]);
    }
    for (let n = 0; n < b.par; n++) {
      const before = replay(b, s.logs[i]);
      const a = cells.find((k) => before[k] !== b.solution[k]);
      const other = clue(b, before, a);
      for (const k of [a, other]) surfaces[0].onclick([100 + (k % 5) * 78, 55 + Math.floor(k / 5) * 76]);
      frames[0](0.05);
      assert.equal(s.logs[i].length, 2 * n + 2);
    }
    assert.equal(s.records[i], b.par);
    assert.equal(s.gold, (2 << i) - 1);
    if (i < 11) click('Next quilt ›');
    s = JSON.parse(JSON.stringify(s));
    assert.ok(M.valid('loom', s));
  }
  assert.equal(seen.size, 72);
});
test('loom shows one gold underline per spare copy and accepts no swaps into blank cells', () => {
  const { boards, tone, replay } = require('../arcade/packs/loom.js');
  const b = boards[0],
    row = 'UUGXX' + b.start.slice(5);
  assert.equal(tone(b, row, 0, 0), 'off');
  assert.equal(tone(b, row, 1, 0), 'fixed');
  assert.equal(tone(b, row, 2, 0), 'near');
  const s = M.start.loom();
  s.logs[0] = 'AG';
  assert.equal(replay(b, s.logs[0]), null);
  assert.ok(!M.valid('loom', s));
  s.logs[0] = 'A';
  assert.ok(!M.valid('loom', s));
});
test('keyboard hints fix misplaced tiles, preserve prior records and disqualify only that attempt', () => {
  const s = M.start.loom(),
    keys = {};
  const click = cabinet(A.get('loom'), s, keys);
  keys.x();
  keys.ArrowRight();
  keys.x();
  assert.equal(s.logs[0], 'AB');
  keys.z();
  assert.equal(s.logs[0], '');
  keys.h();
  keys.x();
  keys.h();
  keys.x();
  assert.equal(s.records[0], 2);
  assert.equal(s.gold, 0);
  click('Remix');
  assert.equal(s.records[0], 2);
  assert.equal(s.help, 0);
});
test('all twelve drum charts have attainable pars, including reverse tape and saved progress', () => {
  const { tracks, hint, matches } = require('../arcade/packs/beats.js');
  let s = M.start.beats();
  for (const [i, r] of tracks.entries()) {
    const keys = {},
      frames = [];
    let click = cabinet(A.get('beats'), s, keys, frames);
    const read = () => s.tuning[i].slice(0, r.rows.length);
    const par = hint(r, read()).best;
    assert.equal(par, [1, 3, 4, 7, 7, 6, 7, 8, 10, 8, 12, 13][i]);
    for (let j = 0; j < par; j++) {
      const action = hint(r, read());
      assert.equal(action.best, par - j);
      keys[action.i + 1]();
      keys[action.move === 0 ? 'r' : action.move === 1 ? 'ArrowLeft' : 'ArrowRight']();
      frames.at(-1)(0.04);
      if (j === 0) {
        s = JSON.parse(JSON.stringify(s));
        click = cabinet(A.get('beats'), s, keys, frames);
      }
    }
    assert.ok(matches(r, read()));
    assert.equal(s.records[i], par);
    assert.equal(s.gold, (2 << i) - 1);
    if (i < 11) click('Next track ›');
  }
});
test('studio pads, reversing, clearing, copying and undo leave the puzzle records intact', () => {
  const s = M.start.beats(),
    keys = {};
  const click = cabinet(A.get('beats'), s, keys);
  click('Hint');
  keys.ArrowLeft();
  assert.equal(s.records[0], 1);
  assert.equal(s.gold, 0);
  click('Studio');
  click('Clear row');
  click('16');
  keys.ArrowRight();
  assert.equal(s.song[0], '1000000000000000');
  click('Reverse');
  assert.equal(s.song[0], '1000000000000000');
  const saved = s.song.slice();
  click('Track puzzles');
  click('Copy to studio');
  assert.notDeepEqual(s.song, saved);
  click('Undo');
  assert.deepEqual(s.song, saved);
  click('Track puzzles');
  click('Reset loops');
  keys.ArrowLeft();
  assert.equal(s.gold, 1);
  assert.ok(M.valid('beats', s));
  s.logs[0] = 'L';
  assert.ok(!M.valid('beats', s));
});
test('the optional audio clock schedules percussion on tempo and disconnects when stopped', (t) => {
  let clock, timer;
  const hits = [],
    gains = [];
  const param = () => ({ setValueAtTime: noop, exponentialRampToValueAtTime: noop });
  const source = () => ({ frequency: param(), start: (at) => hits.push(at), stop: noop, connect: noop });
  class Context {
    constructor() {
      clock = this;
      this.currentTime = 0;
      this.sampleRate = 44100;
    }
    resume() {}
    createGain() {
      const gain = {
        gain: param(),
        connect: noop,
        disconnect() {
          this.disconnected = true;
        },
      };
      gains.push(gain);
      return gain;
    }
    createBuffer(_count, n) {
      return { getChannelData: () => new Float32Array(n) };
    }
    createBufferSource() {
      return source();
    }
    createBiquadFilter() {
      return source();
    }
    createOscillator() {
      return source();
    }
  }
  const old = [global.AudioContext, global.setInterval, global.clearInterval];
  t.after(() => {
    [global.AudioContext, global.setInterval, global.clearInterval] = old;
  });
  global.AudioContext = Context;
  global.setInterval = (fn) => {
    timer = fn;
    return 1;
  };
  global.clearInterval = () => (timer = null);
  const click = cabinet(A.get('beats'));
  assert.equal(hits.length, 0);
  click('Sound off');
  assert.deepEqual(hits, [0.045]);
  clock.currentTime = 0.3;
  timer();
  timer();
  assert.equal(hits.length, 2);
  assert.ok(Math.abs(hits[1] - 0.345) < 0.00001);
  click('Stop');
  assert.ok(gains[0].disconnected);
  assert.equal(timer, null);
});
function throwStone(keys, [angle, power, spin]) {
  for (let i = 0; i < Math.abs(angle); i++) keys[angle < 0 ? 'ArrowUp' : 'ArrowDown']();
  for (let i = 0; i < Math.abs(power - 79); i++) keys[power < 79 ? 'ArrowLeft' : 'ArrowRight']();
  if (spin) keys.c();
  if (spin < 0) keys.c();
  keys.x();
  keys.q();
}
test('six trick shots can be made with player controls including a curved shot around a guard', () => {
  const s = M.start.ice(),
    keys = {},
    frames = [];
  const click = cabinet(A.get('ice'), s, keys, frames);
  const routes = [
    [0, 79, 0],
    [-8, 101, 0],
    [-9, 81, 1],
    [0, 95, 0],
    [0, 79, 0],
    [-2, 107, 0],
  ];
  for (const [i, shot] of routes.entries()) {
    throwStone(keys, shot);
    frames[0](0.05);
    assert.equal(s.drills, (2 << i) - 1, 'shot ' + i);
    if (i < 5) click('Next shot ›');
  }
});
test('every computer club is beatable with legal throws and a replay between ends', () => {
  const { restore, teamAt, finished, scorecard } = require('../arcade/packs/ice.js');
  const games = [
    [
      [1, 82, 0],
      [-11, 125, 1],
      [-1, 80, 0],
      [8, 109, -1],
      [-9, 108, 1],
      [0, 80, 0],
      [1, 81, 0],
      [0, 80, 0],
      [3, 108, 0],
    ],
    [
      [1, 82, 0],
      [-11, 109, 1],
      [-5, 124, 1],
      [1, 80, 0],
      [-6, 81, 1],
      [6, 110, -1],
      [3, 125, -1],
      [1, 82, 0],
      [-5, 109, 1],
    ],
    [
      [1, 80, 0],
      [-5, 109, 1],
      [-10, 110, 1],
      [-5, 125, 1],
      [13, 110, -1],
      [0, 109, 0],
      [1, 82, 0],
      [4, 110, -1],
      [-3, 82, 1],
      [-2, 110, 0],
      [7, 109, 0],
      [11, 108, -1],
    ],
  ];
  let s = M.start.ice();
  for (const [i, throws] of games.entries()) {
    s.mode = i + 1;
    const keys = {};
    let click = cabinet(A.get('ice'), s, keys);
    for (let j = 0; j <= 30; j++) {
      const log = s.logs[i];
      const { rounds, stones } = restore(log);
      if (finished(rounds)) {
        const [red, blue] = scorecard(rounds);
        assert.ok(red > blue);
        assert.equal(stones.length, 6);
        break;
      }
      if (!teamAt(rounds, stones.length)) throwStone(keys, throws.shift());
      else click('Finish blue shot');
      assert.equal(log.length, j + 1);
      if (log.length % 6 === 0) {
        s = JSON.parse(JSON.stringify(s));
        click = cabinet(A.get('ice'), s, keys);
      }
    }
    assert.equal(s.titles, (2 << i) - 1);
    assert.ok(M.valid('ice', s));
  }
});
test('local curling saves sweep timing and has identical results with and without fast finish', () => {
  const { restore } = require('../arcade/packs/ice.js');
  function play(skip) {
    const s = M.start.ice();
    s.mode = 4;
    const keys = {},
      frames = [];
    const click = cabinet(A.get('ice'), s, keys, frames);
    click('Slide Red');
    keys.x();
    if (skip) keys.q();
    else for (let j = 0; j < 90; j++) frames[0](0.05);
    click('Slide Blue');
    keys.q();
    assert.ok(s.logs[3][0][3].length >= 66);
    assert.equal(s.logs[3].length, 2);
    return restore(s.logs[3]);
  }
  assert.deepEqual(play(true), play(false));
});
test('curling edge cases include tied distances, blank ends, contact and out of bounds', () => {
  const { parked, standings, teamAt, finished, simulate } = require('../arcade/packs/ice.js');
  assert.deepEqual(standings([parked(528, 188, 0), parked(568, 188, 1)]), [0, 0]);
  assert.equal(
    teamAt(
      [
        [0, 1],
        [0, 0],
      ],
      0,
    ),
    1,
  );
  assert.ok(
    !finished([
      [0, 0],
      [1, 0],
      [0, 1],
    ]),
  );
  assert.ok(finished(Array(5).fill([0, 0])));
  assert.ok(simulate([], 0, 22, 125, 0)[0].out);
  const clash = simulate([parked(525, 188, 1)], 0, 0, 125, 0);
  assert.ok(clash[0].out && !clash[1].out);
  const s = M.start.ice();
  s.logs[0] = [[0, 75, 1, [1, 2, 2]]];
  assert.ok(!M.valid('ice', s));
});
test('all lanterns can be folded through player controls, saved, unfolded and displayed together', () => {
  const L = require('../arcade/packs/lantern.js');
  let s = M.start.lantern();
  for (const [i, r] of L.designs.entries()) {
    let width = i ? 1 : 2,
      col = 0,
      row = 0;
    const keys = {},
      frames = [];
    const click = cabinet(A.get('lantern'), s, keys, frames);
    for (const k of r.route) {
      if (k < 16) {
        const n = (k % 4) + 1;
        while (width < n) {
          keys['+']();
          width++;
        }
        while (width > n) {
          keys['-']();
          width--;
        }
        keys['adws'[k >> 2]]();
        col = row = 0;
      } else if (k === 16) {
        keys.u();
        col = row = 0;
      } else {
        const x = (k - 17) % 8,
          y = (k - 17) >> 3;
        for (let n = 0; n < Math.abs(x - col); n++) keys[x > col ? 'ArrowRight' : 'ArrowLeft']();
        for (let n = 0; n < Math.abs(y - row); n++) keys[y > row ? 'ArrowDown' : 'ArrowUp']();
        keys.x();
        col = x;
        row = y;
      }
      frames[0](0.06);
      assert.ok(M.valid('lantern', s));
    }
    assert.deepEqual(s.log[i], r.route);
    assert.equal(s.best[i], r.folds + r.cuts);
    assert.equal(s.gold, (2 << i) - 1);
    click('Festival');
    frames[0](0.05);
    click('Back to paper');
    if (i < 15) click('Next design ›');
    s = JSON.parse(JSON.stringify(s));
  }
});
test('folding preserves every original cell and a physical cut persists across unfolding', () => {
  const { replay, apply, designs, footprint } = require('../arcade/packs/lantern.js');
  const r = designs[1],
    a = replay(r, [1, 9]);
  assert.deepEqual(
    footprint(r, a, 1, 1).sort((a, b) => a - b),
    [0, 3, 12, 15],
  );
  assert.equal(apply(r, a, 0), null);
  assert.equal(apply(r, a, 30), null);
  const b = replay(r, [1, 9, 26, 16, 16]);
  assert.equal(b.x.length, 4);
  assert.equal(b.y.length, 4);
  assert.deepEqual(
    [...b.holes].sort((a, b) => a - b),
    [0, 3, 12, 15],
  );
  assert.equal(apply(r, b, 17), null);
  for (const d of designs)
    for (let n = 0; n <= d.route.length; n++) {
      const current = replay(d, d.route.slice(0, n));
      for (const [k, len] of [
        ['x', d.w],
        ['y', d.h],
      ])
        assert.deepEqual(
          current[k].flat().sort((a, b) => a - b),
          Array.from({ length: len }, (_, j) => j),
        );
    }
});
test('a hint does not award a gold lantern and fresh paper keeps completed progress', () => {
  const s = M.start.lantern(),
    keys = {};
  const click = cabinet(A.get('lantern'), s, keys);
  click('Hint');
  keys.a();
  click('Hint');
  keys.x();
  assert.equal(s.gold, 0);
  assert.equal(s.best[0], 2);
  click('Fresh sheet');
  keys.d();
  keys.ArrowDown();
  keys.ArrowRight();
  keys.x();
  assert.equal(s.gold, 1);
  assert.equal(s.best[0], 2);
});
test('Brasswing can clear every rival unscathed with each ship, undo and reload', () => {
  const buttons = ['ArrowLeft', 'ArrowRight', 'c', 'm', 'l', 'v'];
  const common = [
    '354',
    '53034',
    '0313534',
    '0130110530110534',
    '011304051134',
    '350353134',
    '13530353034',
    '1200131353010013032',
  ];
  for (let rig = 0; rig < 3; rig++) {
    const paths = common.slice();
    if (rig === 1) paths[7] = '140013135301001303';
    if (rig === 2) paths.splice(0, 3, '3514', '530322', '03135314');
    let s = M.start.brass();
    s.rig = rig;
    for (const [i, path] of paths.entries()) {
      const keys = {},
        frames = [];
      let click = cabinet(A.get('brass'), s, keys, frames);
      for (const [j, m] of [...path].entries()) {
        keys[buttons[m]]();
        frames.at(-1)(0.06);
        if (!j) {
          click('Undo');
          assert.equal(s.moves, '');
          keys[buttons[m]]();
          s = JSON.parse(JSON.stringify(s));
          click = cabinet(A.get('brass'), s, keys, frames);
        }
      }
      assert.equal(s.records[i], path.length);
      assert.equal(s.medals, (2 << i) - 1);
      if (i < 7) click('Next rival ›');
    }
  }
});
test('Brasswing respects plating, piercing, cooldown, hull damage and campaign bounds', () => {
  const { start, step, replay } = require('../arcade/packs/brass.js');
  assert.equal(step(2, start(2), 2), null);
  assert.equal(step(2, start(2, 1), 4).boss, 8);
  assert.equal(step(3, start(3), 3), null);
  assert.equal(step(0, { ...start(0), cool: true }, 3), null);
  assert.equal(step(0, start(0), 0).hp, 8);
  assert.equal(step(0, start(0), 2).hp, 6);
  assert.equal(step(0, { ...start(0), turn: 30 }, 5), null);
  assert.equal(step(0, { ...start(0), hp: 1 }, 5).hp, 0);
  assert.equal(step(0, replay(0, 0, '354'), 5), null);
  assert.equal(replay(2, 1, '00'), null);
  assert.equal(step(0, { ...start(0, 2), hp: 5, turn: 1 }, 5).hp, 6);
  for (const patch of [
    { medals: 1 },
    { level: 1 },
    { rig: 3 },
    { moves: 'K' },
    { moves: '1'.repeat(31) },
  ])
    assert.ok(!M.valid('brass', { ...M.start.brass(), ...patch }));
});
test('all eight mailbags have exactly one solution and survive a reload after every address', () => {
  const P = require('../arcade/packs/post.js');
  let s = M.start.post();
  for (const [i, c] of P.cases.entries()) {
    const valid = P.solutions(c);
    assert.equal(valid.length, 1, c.name);
    assert.equal(c.mail.length, c.houses.length);
    for (const n of valid[0]) {
      const keys = {};
      cabinet(A.get('post'), s, keys);
      keys[n]();
      s = JSON.parse(JSON.stringify(s));
      assert.ok(M.valid('post', s));
    }
    const click = cabinet(A.get('post'), s);
    click('Send mail');
    assert.equal(s.cleared, i + 1);
    assert.ok(s.drafts[i].sent);
    if (i < 7) click('Next case ›');
  }
  assert.equal(s.gold, 255);
});
test('pencil marks follow letters and a returned package never earns a first-pass seal', () => {
  const s = M.start.post(),
    keys = {};
  const click = cabinet(A.get('post'), s, keys);
  const row = s.drafts[0];
  click('Pencil');
  keys[2]();
  keys[4]();
  assert.equal(row.notes[0], 10);
  keys.b();
  assert.equal(row.notes[1], 0);
  keys.a();
  click('Address mode');
  for (const n of [1, 3, 2, 4]) keys[n]();
  click('Send mail');
  assert.equal(s.cleared, 0);
  assert.ok(row.assisted);
  click('Help');
  keys.a();
  keys[3]();
  assert.equal(row.route, '3124');
  click('Send mail');
  assert.equal(s.gold, 0);
  assert.equal(s.cleared, 1);
  click('Next case ›');
  keys[3]();
  keys.p();
  keys[2]();
  click('‹ Case');
  click('Sort again');
  assert.equal(row.notes[0], 0);
  for (const n of [3, 1, 2, 4]) keys[n]();
  click('Send mail');
  assert.equal(s.gold, 1);
  click('Next case ›');
  assert.equal(s.drafts[1].route, '3000');
  assert.equal(s.drafts[1].notes[1], 2);
});
test('address erasing and moving cannot duplicate a destination or corrupt imports', () => {
  const { assign } = require('../arcade/packs/post.js');
  assert.equal(assign('0123', 0, 2), '2103');
  assert.equal(assign('0123', 1, 1), '0023');
  for (const change of [
    { route: '3333' },
    { route: '5000' },
    { route: '000' },
    { sent: true },
    { notes: [0, 1, 2, 16] },
  ]) {
    const s = M.start.post();
    Object.assign(s.drafts[0], change);
    assert.ok(!M.valid('post', s));
  }
});
test('all twelve pearl routes work via aim, cast, lift and saved site selection', () => {
  let s = M.start.diver();
  const routes = [
    [1.17, 210],
    [3.965, 246],
    [0.78, 246],
    [1.755, 186],
    [4.29, 240],
    [0.585, 228],
    [0.715, 240],
    [3.25, 192],
    [2.47, 180],
    [0.26, 240],
    [6.24, 228],
    [1.04, 246],
  ];
  for (const [i, [angle, delay]] of routes.entries()) {
    const keys = {},
      frames = [];
    const click = cabinet(A.get('diver'), s, keys, frames);
    // The cabinet already ran 0.4 seconds of the 1.2 rad/s swing.
    const steps = Math.round((angle - 1.73) / 0.025);
    for (let n = 0; n < Math.abs(steps); n++) keys[steps > 0 ? 'ArrowRight' : 'ArrowLeft']();
    click('Cast off');
    for (let n = 0; n < delay; n += 6) frames[0](0.05);
    click('Lift now');
    for (let n = 0; n < 60; n++) frames[0](0.05);
    assert.equal(s.stamps[i], 2, 'pearl ' + (i + 1));
    if (i !== 11) click('Continue');
    s = JSON.parse(JSON.stringify(s));
    assert.ok(M.valid('diver', s));
  }
  assert.deepEqual(s.stamps, Array(12).fill(2));
});
test('a private tower accepts old saves, keeps all four design options and renders a full rotation', () => {
  const T = require('../arcade/packs/tower.js'),
    s = M.start.tower(),
    keys = {};
  delete s.decor;
  assert.ok(M.valid('tower', s));
  const click = cabinet(A.get('tower'), s, keys);
  for (let n = 0; n < 5; n++) {
    const path = T.solve(T.job(n));
    for (const i of path) keys[i + 1]();
    click('3D design');
    if (!n) {
      for (const label of ['Light · Sunrise', 'Seat · Bench', 'Decor · Plant', 'Guest · Keeper'])
        click(label);
    }
    for (let i = 0; i < 8; i++) click('Rotate');
    click('Keep privately');
    assert.equal(s.local[0] >>> 24, 85);
    assert.equal(s.built, n + 1);
  }
  const restored = cabinet(A.get('tower'), JSON.parse(JSON.stringify(s)));
  restored('My skyline');
  for (let i = 0; i < 3; i++) restored('Older floor');
  restored('Current design');
  restored('Crane');
});
test('old aquarium saves can discover all three caves and retain their breeding history', () => {
  const s = { ...M.start.aquarium(), born: true, fish: 21, start: 42, history: [42] };
  delete s.caves;
  assert.ok(M.valid('aquarium', s));
  const keys = {},
    click = cabinet(A.get('aquarium'), s, keys);
  click('Night dive');
  for (const [i, pattern] of ['132', '2131', '31232'].entries()) {
    click('Find caves · ' + i + '/3');
    click('Replay glow');
    click('Show sequence');
    for (const n of pattern) keys[n]();
    assert.equal(s.caves, (1 << (i + 1)) - 1);
    assert.deepEqual(s.history, [42]);
    assert.equal(s.fish, 21);
  }
  cabinet(A.get('aquarium'), JSON.parse(JSON.stringify(s)));
  assert.ok(!M.valid('aquarium', { ...s, caves: 8 }));
});
test('walk through the museum, restore all pieces with player controls and preserve drafts', () => {
  const s = M.start.museum(),
    bindings = {},
    g = A.get('museum');
  const click = cabinet(g, s, bindings),
    D = require('../arcade/packs/museum.js');
  click('Workshop');
  bindings[2]();
  click('Return');
  click('Room ›');
  click('Next display');
  click('Restore');
  bindings[9]();
  click('Return');
  assert.deepEqual(s.drafts.slice(0, 2), [2, 256]);
  click('‹ Room');
  click('Room ›');
  click('Restore');
  for (let i = 0; i < 12; i++) {
    if (s.drafts[i]) click('Clear');
    click('Hint');
    for (let step = 0; step < 27 && s.drafts[i] !== D.originals[i]; step++) {
      const bit = 31 - Math.clz32(D.originals[i] ^ s.drafts[i]);
      click('Hint');
      bindings[(bit % 9) + 1]();
    }
    assert.equal(s.pieces[i], D.originals[i]);
    click('Next piece ›');
  }
  click('Return');
  click('‹ Room');
  click('Rotate');
  for (let i = 0; i < 3; i++) {
    click('Next display');
    click('Inspect');
    click('Rotate');
    click('Return');
  }
  click('Timeline');
  click('Return');
  click('‹ Room');
  click('Inspect');
  click('Return');
});
test('the visitor can finish every ending through the file controls with a reload after each swap', () => {
  const R = require('../arcade/packs/roommate.js'),
    s = M.start.roommate();
  for (const choices of ['000000', '111111', '222222', '012012']) {
    for (let n = 0; n < 6; n++) {
      const f = R.design(s.round, n),
        o = f.initial.slice(),
        correct = R.all.find((a) => f.rules.every((rule) => R.fits(rule, a)));
      for (let i = 0; i < 4; i++) {
        if (o[i] === correct[i]) continue;
        const j = o.indexOf(correct[i]),
          click = cabinet(A.get('roommate'), s);
        for (const slot of [i, j]) click(slot + 1 + ' · ' + f.filesHere[o[slot]]);
        [o[i], o[j]] = [o[j], o[i]];
        assert.equal(s.order, o.join(''));
      }
      cabinet(A.get('roommate'), s)(['Offer tea', 'Ask why', 'Chase it'][choices[n]]);
    }
    assert.equal(s.choices, choices);
    cabinet(A.get('roommate'), s)('Another visit');
  }
  assert.equal(s.endings, 15);
});
test('the village fair awards a season, supports undo and starts the next week', () => {
  const s = { ...M.start.npc(), moves: 'aadeijfacbagjedabhlm' };
  const click = cabinet(A.get('npc'), s);
  click('Mill');
  click('Side quest · 1 wish');
  assert.equal(s.won, 1);
  click('Undo');
  assert.equal(s.moves.length, 20);
  click('Mill');
  click('Side quest · 1 wish');
  click('Drought week');
  assert.deepEqual(s, { season: 1, moves: '', seed: 5, won: 1 });
});
test('all studies and all solved watches render', () => {
  const B = require('../arcade/packs/blink.js');
  for (let n = 0; n < 12; n++) {
    const state = { ...M.start.sculpt(), study: n, cleared: n };
    state.studio[0].push([1, 0]);
    const click = cabinet(A.get('sculpt'), state);
    click('Free draw');
    click('Reverse');
    click('Run');
    click('Pause');
    click('Freeze');
    click('Resume');
    click('Rewind');
    click('Studies');
    click('Free draw');
    assert.equal(state.gears[0], 0);
    assert.deepEqual(state.studio[0], [
      [0, 0],
      [1, 0],
    ]);
    const history = B.solve(B.design(n))
      .map((d) => 'LFR'[d + 1])
      .join('');
    cabinet(A.get('blink'), { room: n, cleared: n, gold: 0, history });
  }
});
test('every Pocket Universe stage renders and the final one can restart', () => {
  for (let age = 0; age <= 7; age++) {
    const s = { ...M.start.cosmos(), age };
    const click = cabinet(A.get('cosmos'), s);
    if (age === 7) {
      click('New universe');
      assert.deepEqual(s, M.start.cosmos());
    } else click('Hint');
  }
});
test('every nested scale renders from a saved path, including each solved house', () => {
  const N = require('../arcade/packs/nested.js');
  for (let plan = 0; plan < 12; plan++) {
    const h = N.design(plan),
      path = N.solve(h);
    for (let n = 0; n <= path.length; n++)
      if (path[n - 1] === '4' || n === path.length) {
        cabinet(A.get('nested'), { plan, path: path.slice(0, n), solved: (1 << plan) - 1, perfect: 0 });
      }
  }
});
test('all heating tiers, the full mural, and a full lunar map render from disk', () => {
  for (let tier = 0; tier < 9; tier++) cabinet(A.get('boil'), { ...M.start.boil(), tier });
  cabinet(A.get('mural'), { ...M.start.mural(), tiles: Array(1000).fill(1e6), found: 1023 });
  cabinet(A.get('moon'), { ...M.start.moon(), grid: Array(800).fill(4), best: 800, pitch: -10 });
});
test('every travel stop, vehicle and anniversary chapter renders', () => {
  const W = require('../arcade/packs/walk.js'),
    C = require('../arcade/packs/century.js');
  for (let leg = 0; leg <= 24; leg++) {
    cabinet(A.get('walk'), {
      ...M.start.walk(),
      leg,
      ride: W.unlocks.filter((n) => n <= leg).length - 1,
      pet: W.bonds.filter((n) => n <= leg).length - 1,
    });
  }
  const born = Date.UTC(2020, 1, 29);
  for (let era = 0; era < 18; era++) {
    const s = {
      ...M.start.century(),
      born,
      era,
      last: C.when(born, era),
      gifts: Array.from({ length: 18 }, (_, i) => (i <= era ? 1 + (i % 2) : 0)),
    };
    cabinet(A.get('century'), s);
  }
});
test('each interrupted journey resumes at the right repair and all passengers can board', () => {
  const g = A.get('loading');
  for (let cleared = 0; cleared < 9; cleared++) cabinet(g, { cleared, found: 0, jammed: true });
  const s = { cleared: 9, found: 0, jammed: true };
  const click = cabinet(g, s);
  click('Stop');
  click('Inspect moon');
  click('Inspect %');
  assert.deepEqual(s, { cleared: 10, found: 7, jammed: false });
  click('New journey');
  assert.deepEqual(s, M.start.loading());
});
test('players can wire, solder, compile, and run a program through the game controls', () => {
  const s = { ...M.start.foundry(), tier: 3, stock: 1600 };
  const click = cabinet(A.get('foundry'), s);
  click('Left · AND');
  click('Right · OR');
  click('Solder gates');
  assert.ok(s.soldered);
  click('Assemble a CPU · 1600');
  assert.equal(s.tier, 4);
  click('SHL');
  click('ADD 1');
  click('Run ×16');
  assert.equal(s.programs, 1);
  click('Next test ›');
  click('NOT');
  click('ROR');
  click('Run ×16');
  assert.equal(s.programs, 3);
});
test('all stages of the factory render from saved state', () => {
  for (let tier = 0; tier <= 9; tier++) cabinet(A.get('foundry'), { ...M.start.foundry(), tier });
});
