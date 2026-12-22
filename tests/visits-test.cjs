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
      if (cmd < 16) {
        const d = cmd % 4;
        assert.deepEqual(W.dragSteps(r, a, cmd >> 2, [0, 120, 0, -120][d], [-120, 0, 120, 0][d], 120), [
          cmd,
        ]);
      }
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
test('title bar movement respects pinned rooms, small shakes and collisions', () => {
  const r = W.rooms[0],
    a = W.initial(r);
  assert.deepEqual(W.dragSteps(r, a, 0, 0, -54, 120), []);
  assert.deepEqual(W.dragSteps(r, a, 0, 480, 0, 120), []);
  assert.deepEqual(W.dragSteps(r, a, 1, 0, -360, 120), []);
  assert.deepEqual(W.dragSteps(r, a, 0, 0, -360, 120), [0]);
});
test('detached panes settle, share a puzzle and close only their own documents', (t) => {
  const windows = [],
    controls = [],
    history = [],
    r = W.rooms[0];
  let a = W.initial(r),
    time = 0,
    tick,
    message;
  const restore = {};
  function bind(key, value) {
    const old = Object.getOwnPropertyDescriptor(globalThis, key);
    restore[key] = () => (old ? Object.defineProperty(globalThis, key, old) : delete globalThis[key]);
    Object.defineProperty(globalThis, key, { value, configurable: true, writable: true });
  }
  t.after(() => Object.values(restore).forEach((fn) => fn()));
  bind('screen', { availWidth: 1800, availHeight: 1080 });
  bind('setInterval', (fn) => {
    tick = fn;
    return 1;
  });
  bind('clearInterval', () => {
    tick = null;
  });
  bind('open', () => null);
  const sync = W.panes({
    button: (textContent, click) => {
      const b = { textContent, click };
      controls.push(b);
      return b;
    },
    say: (text) => (message = text),
    step: (cmd) => {
      history.push(a);
      a = W.move(r, a, cmd);
      assert.ok(a);
      sync();
    },
    back: () => {
      a = history.pop();
      sync();
    },
    labels: [...'ABCD'],
    colors: Array(4).fill('#ffffff'),
    directions: ['Up', 'Right', 'Down', 'Left'],
    get: () => ({ r, a, history }),
    now: () => time,
  });
  sync();
  const [spawn, gather] = controls;
  spawn.click();
  assert.match(message, /blocked/);
  globalThis.open = () => {
    const elements = [];
    const win = {
      screenX: 0,
      screenY: 0,
      closed: false,
      elements,
      close() {
        this.closed = true;
      },
      document: {
        body: {
          style: {},
          append(el) {
            elements.push(el);
          },
        },
        createElement: () => ({ style: {}, getContext: () => ({ fillRect() {}, fillText() {} }) }),
        addEventListener() {},
      },
    };
    windows.push(win);
    return win;
  };
  for (let i = 0; i < 4; i++) {
    spawn.click();
    time += 500;
    windows[0].screenY = 800 - i * 165;
    tick();
  }
  assert.ok(spawn.hidden);
  time += 1000;
  tick();
  assert.equal(history.length, 0);
  windows[0].screenY -= 165;
  tick();
  assert.equal(a.pos[0], 16);
  function press(i, label) {
    const b = windows[i].elements.find((e) => e.textContent === label);
    assert.ok(b && !b.hidden);
    b.onclick();
  }
  press(2, 'Enter C');
  press(0, 'Undo');
  assert.equal(a.at, 0);
  press(2, 'Enter C');
  press(1, 'Enter B');
  press(3, 'Enter D');
  assert.equal(a.at, 3);
  assert.equal(history.length, 4);
  windows[1].document = {};
  windows[2].close();
  tick();
  assert.equal(spawn.textContent, 'Open window B');
  gather.click();
  assert.deepEqual(
    windows.map((v) => v.closed),
    [true, false, true, true],
  );
  assert.equal(tick, null);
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
