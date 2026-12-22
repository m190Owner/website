// Run the actual game entry points with a minimal stand-in for the shared play page.
// Browser checks still cover layout and pointer capture.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const A = (global.Arcade = require('../arcade/pass.js'));
const M = (global.Cabinets = require('../arcade/models.js'));
M.coast = require('../arcade/coast.js');
const noop = () => {};
global.document = { addEventListener: noop, hidden: false };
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
function cabinet(g, s = M.start[g.id]?.() || {}) {
  const frames = [],
    keys = element('div'),
    stage = element('div');
  const ctx = {
    beginPath: noop,
    ellipse: noop,
    stroke: noop,
    arc: noop,
    save: noop,
    restore: noop,
    rotate: noop,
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
    hotkeys: noop,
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
      c: element('canvas', stage),
      ctx,
      point: (e) => e,
      rect: noop,
      dot: noop,
      bg: noop,
      line: noop,
      text: noop,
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
  };
}
for (const g of A.games.filter((g) => g.pack)) test('start and render ' + g.name, () => cabinet(g));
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
