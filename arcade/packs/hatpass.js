(function (root) {
  'use strict';
  const acts = [
    ['Warm up', 3, 1, 1, 'sss', 1150],
    ['The long hop', 4, 1, 1, 'ssss', 1050],
    ['False start', 4, 1, 1, 'sfsfs', 950],
    ['Special delivery', 4, 1, 1, 'spsps', 1100],
    ['Choose a card', 4, 2, 1, 'sspfs', 1100],
    ['Twin pockets', 4, 2, 2, 'spssps', 1000],
    ['Carousel', 4, 2, 1, 'srssr', 1150],
    ['Five alive', 5, 2, 2, 'rsfprs', 1100],
    ['Fancy footwork', 5, 2, 2, 'prssfps', 920],
    ['Third wheel', 5, 3, 1, 'srpsrps', 1100],
    ['Two for tea', 5, 3, 2, 'sprfrsps', 1000],
    ['Curtain call', 5, 3, 3, 'rpsfrpsrs', 960],
  ].map(([name, n, prizes, count, script, ms]) => ({ name, n, prizes, count, script, ms }));
  const marks = ['Star', 'Heart', 'Gem'],
    icons = ['★', '♥', '♦'],
    feathers = ['Mint', 'Pink', 'Gold', 'Blue', 'Lilac'];
  function show(f, seed) {
    let g;
    for (let i = 0; i < 40; i++) {
      g = deal(f, seed + 104729 * i);
      const positions = answer(g);
      if (positions.every((p, j) => g.start[p] !== g.ask[j])) break;
    }
    return g;
  }
  function deal(f, seed) {
    let x = seed;
    const random = (n) => {
      x = (Math.imul(x, 1664525) + 1013904223) >>> 0;
      return Math.floor((x / 4294967296) * n);
    };
    function shuffle(n) {
      const a = Array.from({ length: n }, (_, i) => i);
      for (let i = n - 1; i >= 1; i--) {
        let j = random(i + 1);
        [a[i], a[j]] = [a[j], a[i]];
      }
      return a;
    }
    const start = shuffle(f.n),
      ask = shuffle(f.prizes).slice(0, f.count);
    let last = '';
    const steps = [...f.script].map((kind) => {
      let slots, key;
      for (let tries = 0; tries < 20; tries++) {
        slots = shuffle(f.n).slice(0, kind === 'r' ? 3 : 2);
        key = slots.slice().sort().join('');
        if (key !== last) break;
      }
      last = key;
      return { kind, slots };
    });
    return { start, ask, steps };
  }
  function to(step, i) {
    const a = step.slots,
      j = a.indexOf(i);
    return j < 0 || step.kind === 'f' ? i : a[(j + 1) % a.length];
  }
  function state(g, at) {
    let hat = g.start.map((_, i) => i),
      prize = g.start.slice();
    for (const step of g.steps.slice(0, at)) {
      const h = hat.slice(),
        p = prize.slice();
      for (let i = 0; i < hat.length; i++) {
        const j = to(step, i);
        if (step.kind !== 'p') h[j] = hat[i];
        p[j] = prize[i];
      }
      hat = h;
      prize = p;
    }
    return { hat, prize };
  }
  function answer(g) {
    const a = state(g, g.steps.length);
    return g.ask.map((id) => a.prize.indexOf(id));
  }
  function moveText(step) {
    const a = step.slots.map((i) => i + 1);
    return (
      { s: 'Swap hats ', p: 'Pass contents ', f: 'Feint · stay ', r: 'Rotate ' }[step.kind] +
      (step.kind === 'r' ? [...a, a[0]].join(' → ') : a.join(step.kind === 'f' ? ' & ' : ' ↔ '))
    );
  }
  function result(g, r) {
    if (r.index !== g.steps.length || r.picks.length !== g.ask.length) return null;
    return answer(g).every((slot, i) => r.picks[i] === slot) ? 3 - r.help : 0;
  }
  function fresh(seed) {
    return { seed, index: 0, help: 0, picks: [] };
  }
  function hatpass(u) {
    const { s, button, canvas, say, score, metrics, loop, hotkeys, guide } = u;
    const { c, rect, text, line, dot, point, ctx } = canvas('Hat Pass', 800, 486);
    const ink = '#170f29',
      plum = '#301443',
      cream = '#fff1d4',
      gold = '#ffda73',
      pink = '#ff7b9a',
      mint = '#80f7ce';
    const colors = [mint, pink, gold, '#6bd8ff', '#cfadff'];
    let f,
      g,
      r,
      clock = 0,
      playing = false,
      single = false;
    const code = (i) => (i < f.prizes ? icons[i] : '·'),
      slot = (i) => 400 + (i - (f.n - 1) / 2) * Math.min(202, 728 / f.n);
    function hat(x, y, i) {
      ctx.save();
      ctx.translate(x, y);
      rect(-62, -10, 124, 16, ink);
      rect(-57, -7, 114, 5, '#7162a3');
      rect(-46, -91, 92, 84, ink);
      rect(-49, -96, 98, 12, ink);
      rect(-39, -87, 78, 58, '#302858');
      rect(-31, -83, 11, 47, '#59477d');
      rect(-47, -32, 94, 20, colors[i]);
      rect(-9, -33, 18, 21, gold);
      rect(-4, -28, 8, 11, ink);
      line(23, -32, 42, -81, colors[i], 6);
      for (let j = 0; j < 4; j++) line(31 + j * 3, -48 - j * 9, 50 + j * 2, -57 - j * 10, colors[i], 6);
      ctx.restore();
    }
    function draw() {
      const { hat: h, prize } = state(g, r.index),
        out = result(g, r),
        end = r.index === g.steps.length,
        step = g.steps[r.index];
      const t = Math.min(1, clock / (f.ms * (s.slow ? 2 : 1))),
        u = 0.5 - 0.5 * Math.cos(Math.PI * t),
        lift = Math.sin(u * Math.PI);
      rect(0, 0, 800, 486, ink);
      for (let i = 0; i < 16; i++) {
        rect(i * 50, 0, 50, 332, i % 2 ? '#5c1f47' : '#451d44');
        rect(i * 50, 0, 6, 332, '#782a50');
      }
      rect(0, 0, 800, 65, plum);
      for (let i = 14; i < 800; i += 32) dot(i, 62, 5, gold);
      text(s.page + 1 + '/12   ' + f.name.toUpperCase(), 25, 31, 26, cream, 'left');
      text('BEST ' + s.stars[s.page] + '/3', 772, 31, 23, gold, 'right');
      rect(0, 332, 800, 154, plum);
      rect(0, 332, 800, 8, gold);
      const label = end
        ? out === null
          ? 'Find  ' + g.ask.map((i) => icons[i]).join('  →  ')
          : out
            ? 'Bravo!   ' + out + ' / 3'
            : 'Under  ' +
              answer(g)
                .map((k) => k + 1)
                .join('  →  ')
        : playing || r.index
          ? moveText(step)
          : 'Remember the prizes';
      rect(85, 84, 630, 53, ink);
      text(label, 400, 111, 30, end ? gold : cream);
      const reveal = out !== null || (!playing && !r.index);
      for (let i = 0; i < f.n; i++) {
        const x = slot(i),
          j = r.picks.indexOf(i);
        rect(x - 46, 402, 92, 61, j >= 0 ? gold : ink);
        text(j >= 0 ? icons[g.ask[j]] : i + 1, x, 433, 34, j >= 0 ? ink : cream);
        if (reveal) {
          const p = prize[i];
          dot(x, 359, 32, ink);
          text(code(p), x, 359, 44, p < f.prizes ? [gold, pink, mint][p] : cream);
        }
      }
      for (let i = 0; i < f.n; i++) {
        const j = end ? i : to(step, i),
          pass = step?.kind === 'p',
          fake = step?.kind === 'f' && step.slots.includes(i);
        const x = slot(i),
          dest = slot(j),
          a = pass
            ? x
            : fake
              ? x + Math.sign(step.slots.find((v) => v !== i) - i) * lift * 24
              : x + (dest - x) * u;
        const height = fake ? 36 : j === i || pass ? 0 : j > i ? 61 : -55;
        hat(a, 299 - height * lift, h[i]);
      }
      if (playing && step?.kind === 'p') {
        for (const i of step.slots) {
          const j = to(step, i),
            x = slot(i) + (slot(j) - slot(i)) * u,
            y = 358 + (i < j ? -54 : 26) * lift;
          line(slot(i), 358, x, y, cream, 3);
          dot(x, y, 19, ink);
          dot(x, y, 15, colors[h[i]]);
          text('?', x, y, 23, ink);
        }
      }
    }
    function refresh(action = 0) {
      const out = result(g, r),
        end = r.index === g.steps.length;
      const prompt =
        out !== null
          ? out
            ? 'Won ' +
              out +
              (out === 1 ? ' star.' : ' stars.') +
              ' Start a fresh deal to build a streak.'
            : 'Prizes were under ' +
              answer(g)
                .map((k) => k + 1)
                .join(', ') +
              '. Try a fresh deal.'
          : end
            ? 'Tap the hat hiding the ' + marks[g.ask[r.picks.length]] + '.'
            : playing
              ? moveText(g.steps[r.index]) +
                '. ' +
                (g.steps[r.index].kind === 'p'
                  ? 'Hats stay still. The hidden prizes trade places.'
                  : 'Watch the feathers.')
              : r.index
                ? 'Ready for ' + moveText(g.steps[r.index]) + '.'
                : 'Memorize ' +
                  marks.slice(0, f.prizes).join(', ') +
                  '. Play the shuffle or take it one move at a time.';
      metrics(
        ['Move', r.index + '/' + g.steps.length],
        ['Streak', s.streak],
        ['Record', s.record],
        ['Stars', s.stars.reduce((a, b) => a + b, 0) + '/36'],
      );
      say(prompt);
      const reveal = out !== null || (r.index === 0 && !playing);
      const q = state(g, r.index);
      c.setAttribute(
        'aria-label',
        f.name +
          '. ' +
          prompt +
          ' ' +
          q.hat
            .map(
              (a, i) =>
                i +
                1 +
                ' ' +
                feathers[a] +
                (reveal ? ' ' + (q.prize[i] < f.prizes ? marks[q.prize[i]] : 'empty') : ''),
            )
            .join(', ') +
          '. ' +
          (end ? 'Find ' + g.ask.map((i) => marks[i]).join(' then ') + '. ' : '') +
          (r.picks.length ? 'Chosen ' + r.picks.map((k) => k + 1).join(', ') + '.' : ''),
      );
      play.disabled = end;
      play.textContent = playing
        ? single
          ? 'Keep playing'
          : 'Stop after move'
        : r.index
          ? 'Continue'
          : 'Play';
      stepButton.disabled = playing || end;
      slow.textContent = s.slow ? 'Normal speed' : 'Slow motion';
      repeat.disabled = playing || out !== null || !r.index || r.help === 2;
      repeat.textContent = 'Replay (−1 ★)';
      freshDeal.disabled = out === null;
      score(
        s.stars.reduce((a, b) => a + b, 0),
        action,
      );
      draw();
    }
    function open(d) {
      s.page = (s.page + d + acts.length) % acts.length;
      f = acts[s.page];
      r = s.rounds[s.page];
      g = show(f, r.seed);
      clock = 0;
      playing = single = false;
      refresh();
    }
    function playNow(once) {
      if (r.index === g.steps.length) return;
      if (playing) {
        single = !single;
        refresh();
        return;
      }
      single = once;
      playing = true;
      clock = 0;
      refresh();
    }
    function pick(i) {
      if (
        i < 0 ||
        i >= f.n ||
        r.index !== g.steps.length ||
        result(g, r) !== null ||
        r.picks.includes(i)
      )
        return;
      r.picks.push(i);
      const out = result(g, r);
      if (out !== null) {
        s.stars[s.page] = Math.max(s.stars[s.page], out);
        s.streak = out ? Math.min(1e9, s.streak + 1) : 0;
        s.record = Math.max(s.record, s.streak);
      }
      refresh(1);
    }
    const play = button('Play', () => playNow(false)),
      stepButton = button('One move', () => playNow(true));
    const slow = button('Slow motion', () => {
      clock *= s.slow ? 0.5 : 2;
      s.slow = !s.slow;
      refresh();
    });
    const repeat = button('Replay', () => {
      r.index = 0;
      r.help++;
      r.picks = [];
      open(0);
    });
    const freshDeal = button('New deal', () => {
      s.rounds[s.page] = fresh((Math.imul(r.seed, 1664525) + 1013904223) >>> 0);
      open(0);
    });
    button('Previous', () => open(-1));
    button('Next act', () => open(1));
    hotkeys({
      ...Object.fromEntries(Array.from({ length: 5 }, (_, i) => [i + 1, () => pick(i)])),
      p: () => play.click(),
      ' ': () => play.click(),
      s: () => stepButton.click(),
      m: () => slow.click(),
      r: () => repeat.click(),
      d: () => freshDeal.click(),
      j: () => open(-1),
      n: () => open(1),
    });
    c.onpointerdown = (e) => {
      const [x, y] = point(e);
      if (y < 182) return;
      for (let i = 0; i < f.n; i++) if (Math.abs(slot(i) - x) < 72) pick(i);
    };
    guide(
      'Watch the prizes disappear. P plays or stops after a move, S steps and M slows the show. Swaps and rotations move hats with their prizes. In a pass, sealed parcels change hands while the hats stay still. A feint changes nothing. Pick the numbered hats in the requested order (1–5). R repeats the same shuffle at a cost of one star. D deals a new shuffle after each result. J/N change acts. A miss ends your streak.',
    );
    open(0);
    loop((dt) => {
      if (!playing) return;
      clock += dt * 1000;
      if (clock < f.ms * (s.slow ? 2 : 1)) {
        draw();
        return;
      }
      clock = 0;
      r.index++;
      if (single || r.index === g.steps.length) playing = false;
      refresh();
    });
  }
  if (typeof module !== 'undefined')
    module.exports = { hatpass, acts, show, fresh, state, answer, result, to };
  else root.Cabinets.games.hatpass = hatpass;
})(globalThis);
