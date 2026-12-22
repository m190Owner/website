(function (root) {
  'use strict';
  const seeds = [21, 59, 115, 164, 216, 270, 309, 361, 428, 466, 521, 575];
  // Each quay accepts the next rank in its direction. Turning the tide reverses
  // both arrows until the next turn. A new turn needs a successful delivery.
  function deal(k, seed = seeds[k]) {
    let z = seed;
    function roll(max) {
      z = (Math.imul(z, 1664525) + 1013904223) >>> 0;
      return (z >>> 8) % max;
    }
    const count = k < 4 ? 4 : 5,
      depth = 3 + Number(k > 1) + Number(k >= 9),
      n = count * depth;
    const cols = Array.from({ length: count }, () => []);
    const ports = [roll(9) + 1, roll(9) + 1],
      tops = ports.slice(),
      turns = k < 2 ? 0 : k < 6 ? 1 : 2;
    // Deal from a complete voyage. Every practice hand has at least one solution.
    let reverse = 0;
    for (let i = 0; i < n; i++) {
      if ((turns && i === Math.floor(n / 3)) || (turns === 2 && i === Math.floor(n * 0.75)))
        reverse ^= 1;
      const p = roll(2),
        idx = roll(count);
      let j = idx;
      while (cols[j].length === depth) j = (j + 1) % count;
      tops[p] = next(tops[p], p ^ reverse);
      cols[j].push(tops[p]);
    }
    return { cols, ports, turns, n, depth };
  }
  function next(v, down) {
    return ((v + (down ? 7 : 9)) % 9) + 1;
  }
  function start(d) {
    return { at: d.cols.map(() => 0), tops: d.ports, rev: 0, last: 2, count: 0, points: 0 };
  }
  function move(d, t, m) {
    if (t.count === d.n) return;
    if (m === 10) {
      if (t.rev >= d.turns || t.last === 2) return;
      return { ...t, rev: t.rev + 1, last: 2 };
    }
    const p = m % 2,
      j = m >> 1;
    if (!d.cols[j]) return;
    const v = d.cols[j][t.at[j]];
    if (v !== next(t.tops[p], p ^ (t.rev % 2))) return;
    const at = t.at.slice(),
      tops = t.tops.slice();
    at[j]++;
    tops[p] = v;
    return {
      at,
      tops,
      rev: t.rev,
      last: p,
      count: t.count + 1,
      points: t.points + 1 + Number(t.last === 1 - p),
    };
  }
  function replay(d, log, clean) {
    let t = start(d);
    for (const m of log) {
      const v = move(d, t, m);
      if (v) {
        clean?.push(m);
        t = v;
      }
    }
    return t;
  }
  function solve(d, t = start(d), memo = new Map()) {
    if (t.count === d.n) return { points: 0, path: [] };
    const key = t.at.join('') + t.tops.join('') + t.rev + t.last;
    if (memo.has(key)) return memo.get(key);
    let best;
    for (let m = 0; m <= 10; m++) {
      const v = move(d, t, m);
      if (!v) continue;
      const p = solve(d, v, memo);
      if (!p) continue;
      const points = v.points - t.points + p.points;
      if (!best || points > best.points) best = { points, path: [m, ...p.path] };
    }
    memo.set(key, best);
    return best;
  }
  function quay(u) {
    const { s, metrics, button, say, score, hotkeys, canvas, guide } = u;
    const { rect, text, dot, line, point, c, bg } = canvas(
      'Port and starboard docks above numbered stacks. Select a stack and then a dock.',
      720,
      502,
    );
    const ink = '#172139',
      white = '#fff2cd',
      gold = '#ffd568',
      mint = '#7eedce',
      pink = '#ff9087';
    const names = [
      'Pier One',
      'Shoals',
      'Tidepool',
      'Buoy Bay',
      'Canal',
      'Harbor',
      'Seaway',
      'Narrows',
      'Sound',
      'Estuary',
      'Delta',
      'Open Sea',
    ];
    const slot = () => (s.free ? 12 : s.page),
      log = () => s.logs[slot()];
    let t, d, selected, memo, par, tip;
    const valid = (m) => !!move(d, t, m),
      top = (j) => d.cols[j][t.at[j]];
    const colW = () => 700 / d.cols.length;
    function draw() {
      bg('#234969');
      for (let j = 0; j < 88; j++)
        rect((j * 163) % 720, 100 + ((j * 51) % 398), 19 + (j % 20), 3, '#79ebe929');
      rect(0, 0, 720, 44, ink);
      text(s.free ? 'Practice' : names[s.page], 14, 22, 24, white, 'left');
      text('Tides ' + (d.turns - t.rev), 360, 22, 23, gold);
      text(t.points + ' / ' + par + ' pts', 703, 22, 22, mint, 'right');
      for (let p = 0; p < 2; p++) {
        const x = p * 352 + 12,
          m = selected * 2 + p,
          down = p ^ (t.rev % 2),
          col = p ? pink : mint;
        rect(x, 55, 344, 116, tip === m ? gold : valid(m) ? col : '#66809a');
        rect(x + 6, 61, 332, 104, ink);
        rect(x + 16, 71, 68, 82, white);
        text(t.tops[p], x + 50, 114, 47, ink);
        text(p ? 'D • EAST' : 'A • WEST', x + 159, 88, 23, col);
        text(valid(m) ? (t.last === 1 - p ? '+2 pts' : '+1 pt') : 'Needs', x + 155, 131, 23, white);
        text(down ? '↓' : '↑', x + 246, 111, 42, col);
        text(next(t.tops[p], down), x + 294, 111, 56, gold);
      }
      const w = colW();
      d.cols.forEach((pile, j) => {
        const x = 10 + j * w + 6,
          remaining = pile.length - t.at[j],
          mid = x + w / 2 - 6;
        const hot = selected === j;
        if (hot) rect(x - 5, 183, w - 2, 306, '#ffce652b');
        text(j + 1 + '', mid, 205, 23, hot ? gold : white);
        if (!remaining) {
          text('✓', mid, 327, 46, mint);
          return;
        }
        for (let i = pile.length - 1; i >= t.at[j]; i--) {
          const v = pile[i],
            last = i === t.at[j],
            y = 224 + 42 * (pile.length - i - 1);
          rect(x, y, w - 12, last ? 93 : 55, last && hot ? gold : ink);
          rect(x + 4, y + 4, w - 20, last ? 85 : 46, last ? white : '#c7ced6');
          text(v, mid, y + (last ? 39 : 23), last ? 43 : 27, ink);
          if (!last) {
            line(x + 14, y + 21, x + 26, y + 21, '#7885a0', 4);
            line(x + w - 38, y + 21, x + w - 26, y + 21, '#7885a0', 4);
            continue;
          }
          for (let p = 0; p < 2; p++)
            if (valid(j * 2 + p)) {
              const cx = mid + (p ? 23 : -23);
              rect(cx - 18, y + 61, 36, 24, ink);
              text(p ? 'E' : 'W', cx, y + 73, 20, p ? pink : mint);
            }
        }
      });
      if (t.count === d.n) {
        rect(96, 247, 528, 132, ink);
        text(t.points === par ? 'PERFECT VOYAGE' : 'ALL CARGO DELIVERED', 360, 288, 31, gold);
        text(t.points + ' points • best ' + s.best[slot()], 360, 339, 25, mint);
      }
    }
    function view(msg, n = 0) {
      const won = t.count === d.n;
      metrics(
        ['Deal', s.free ? 'Free' : s.page + 1 + '/12'],
        ['Cleared', t.count + '/' + d.n],
        ['Points', t.points],
        ['Best / gold', s.best[slot()] + ' / ' + par],
      );
      ports.forEach((b, p) => (b.disabled = !valid(selected * 2 + p)));
      flip.disabled = !valid(10);
      undo.disabled = !log().length;
      advice.disabled = won;
      mode.textContent = s.free ? 'Campaign' : 'Practice';
      fresh.hidden = !s.free;
      const stuck = !won && !solve(d, t, memo);
      say(
        msg ||
          (won
            ? t.points === par
              ? 'Perfect voyage! Every possible bonus earned.'
              : 'All stacks clear. Try for ' + par + ' points by alternating docks.'
            : stuck
              ? 'No full route remains. Undo until a clear route opens.'
              : valid(selected * 2) || valid(selected * 2 + 1)
                ? 'Stack ' +
                  (selected + 1) +
                  ' carries ' +
                  top(selected) +
                  '. Tap a highlighted dock. Alternating docks earns two points.'
                : 'Select a stack marked W or E.' +
                  (valid(10) ? ' Turn tide reverses both arrows.' : '')),
      );
      draw();
      score(s.best.slice(0, 12).filter(Boolean).length, n);
    }
    function focus() {
      tip = -1;
      selected = d.cols.findIndex((_, j) => valid(2 * j) || valid(2 * j + 1));
      if (selected < 0) selected = 0;
    }
    function load() {
      d = s.free ? deal(s.park, s.seed) : deal(s.page);
      memo = new Map();
      par = solve(d, start(d), memo).points;
      const clean = [];
      t = replay(d, log(), clean);
      s.logs[slot()] = clean;
      focus();
      view();
    }
    function send(m) {
      const v = move(d, t, m);
      if (!v) return;
      log().push(m);
      t = v;
      focus();
      if (t.count === d.n) s.best[slot()] = Math.max(t.points, s.best[slot()]);
      view('', 1);
    }
    function choose(j) {
      if (j < 0 || j >= d.cols.length || !top(j)) return;
      selected = j;
      tip = -1;
      view();
    }
    function suggest() {
      const p = solve(d, t, memo);
      if (!p?.path.length) return view();
      tip = p.path[0];
      if (tip < 10) selected = tip >> 1;
      view(
        (tip === 10
          ? 'Turn the tide.'
          : 'Send stack ' + (selected + 1) + ' to ' + (tip % 2 ? 'East.' : 'West.')) +
          ' Best finish from here is ' +
          (t.points + p.points) +
          ' points.',
      );
    }
    function pop() {
      log().pop();
      t = replay(d, log());
      focus();
      view();
    }
    function shuffle() {
      s.park = s.page;
      s.seed = (s.seed + 1 + Math.floor(Math.random() * 99998)) % 100000 || 1;
      s.best[12] = 0;
      s.logs[12] = [];
      load();
    }
    function toggle() {
      s.free = !s.free;
      if (s.free && !s.seed) return shuffle();
      load();
    }
    const page = (j) => () => {
      s.free = false;
      s.page = (s.page + j + 12) % 12;
      load();
    };
    const ports = [
      button('West', () => send(2 * selected)),
      button('East', () => send(2 * selected + 1)),
    ];
    const flip = button('Turn tide', () => send(10)),
      undo = button('Undo', pop),
      advice = button('Hint', suggest);
    button('Redeal', () => {
      s.logs[slot()] = [];
      load();
    });
    const mode = button('', toggle),
      fresh = button('New deal', shuffle);
    button('Previous', page(-1));
    button('Next deal', page(1));
    c.onpointerdown = (e) => {
      const [x, y] = point(e);
      if (y > 175) choose(Math.floor((x - 10) / colW()));
      else if (y > 45) send(selected * 2 + Number(x > 360));
    };
    hotkeys({
      1: () => choose(0),
      2: () => choose(1),
      3: () => choose(2),
      4: () => choose(3),
      5: () => choose(4),
      a: () => send(2 * selected),
      d: () => send(2 * selected + 1),
      t: () => send(10),
      h: suggest,
      z: pop,
      m: toggle,
      n: page(1),
      p: page(-1),
    });
    guide(
      'Deliver the bottom card of every stack. Each dock shows the next rank it takes. Ranks wrap from 9 to 1 and back. Alternate docks for double points. From deal 3, turning the tide flips both arrows and resets the bonus. Tap a stack then a dock, or use 1–5 and A/D. T reverses, Z undoes, H hints, N/P switch deals. M opens shuffled practice.',
    );
    load();
  }
  if (typeof module !== 'undefined') module.exports = { quay, deal, start, next, move, replay, solve };
  else root.Cabinets.games.quay = quay;
})(globalThis);
