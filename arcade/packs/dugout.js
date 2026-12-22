(function (root) {
  'use strict';
  const targets = [4, 5, 5, 6, 7, 6, 7, 7, 7, 9, 8, 8];
  const seeds = [28, 178, 326, 677, 633, 823, 923, 1027, 1207, 1358, 1536, 1815];
  const parks = [
    'Sandlot',
    'West Docks',
    'The Bluff',
    'Blue Hill',
    'Foundry',
    'High Park',
    'The Hive',
    'Floodlights',
    'Sundown',
    'North Stars',
    'Bay League',
    'Grand Final',
  ];
  // The pitch is the die left behind by the previous batter.
  function deck(k, seed = 0) {
    let n = (seed || seeds[k]) * 41317 + 51;
    const roll = () => {
      n = (Math.imul(n, 1664525) + 1013904223) >>> 0;
      return 1 + ((n >>> 8) % 6);
    };
    const pitch = roll(),
      pairs = Array.from({ length: 8 + Math.floor(k / 3) }, () => {
        let a = roll(),
          b = roll();
        while (b === a) b = roll();
        return [a, b];
      });
    return { pitch, pairs, focus: k < 3 ? 2 : 1, bunt: k >= 2, walls: k < 4 ? 0 : roll() };
  }
  function start(d) {
    return {
      j: 0,
      pitch: d.pitch,
      focus: d.focus,
      bunt: d.bunt,
      bases: 0,
      runs: 0,
      outs: 0,
      done: false,
    };
  }
  // Codes 0/1 swing, 2/3 lower the chosen bat, 4/5 raise it, 6/7 sacrifice.
  function play(d, t, m) {
    if (t.done || !Number.isInteger(m) || m < 0 || m > 7) return;
    const i = m % 2,
      mode = m >> 1,
      bats = d.pairs[t.j],
      delta = [0, -1, 1, 0][mode],
      bat = bats[i] + delta;
    if (
      bat < 1 ||
      bat > 6 ||
      (delta && !t.focus) ||
      (mode === 3 && (!t.bunt || !t.bases || t.outs === 2))
    )
      return;
    const gap = Math.abs(bat - t.pitch),
      caught = bat === d.walls && gap > 0 && gap < 3;
    const bases = mode === 3 ? 1 : caught ? 0 : [4, 2, 1][gap] || 0;
    const out = mode === 3 || !bases;
    let moved = out ? 0 : 1 << (bases - 1);
    for (let b = 0; b < 3; b++) if ((t.bases >> b) & 1) moved |= 1 << (b + bases);
    let runs = t.runs;
    for (let home = moved >> 3; home; home >>= 1) runs += home & 1;
    const outs = t.outs + Number(out);
    return {
      j: t.j + 1,
      pitch: bats[1 - i],
      focus: t.focus - Number(!!delta),
      bunt: t.bunt && mode !== 3,
      bases: moved & 7,
      runs,
      outs,
      done: outs === 3 || t.j + 1 === d.pairs.length,
      hit: mode === 3 ? 'Bunt' : caught ? 'Caught' : ['Out', 'Single', 'Double', '', 'Home run'][bases],
      basesTaken: bases,
      bat,
    };
  }
  function replay(d, log) {
    let t = start(d);
    for (const m of log) t = play(d, t, m) || t;
    return t;
  }
  function solve(d, t = start(d), memo = new Map()) {
    if (t.done) return { runs: t.runs, path: [] };
    const key = [t.j, t.pitch, t.focus, +t.bunt, t.bases, t.outs, t.runs].join('.');
    if (memo.has(key)) return memo.get(key);
    let best;
    for (let m = 0; m < 8; m++) {
      const v = play(d, t, m);
      if (!v) continue;
      const p = solve(d, v, memo);
      if (!best || p.runs > best.runs) best = { runs: p.runs, path: [m, ...p.path] };
    }
    memo.set(key, best);
    return best;
  }
  function dugout(u) {
    const { s, metrics, button, say, score, hotkeys, canvas, guide, loop } = u;
    const { rect, text, dot, line, point, c, bg } = canvas(
      'Baseball diamond and two batting dice. Press 1 or 2 to swing.',
      720,
      500,
    );
    const white = '#fff5d9',
      ink = '#181931',
      gold = '#ffce69',
      lime = '#8cf0ad',
      red = '#ff8977',
      blue = '#88dafe';
    const slot = () => (s.free ? 12 : s.page),
      log = () => s.logs[slot()];
    let d,
      t,
      mode = 0,
      best,
      target,
      tip = -1,
      motion;
    const coords = [
      [179, 293],
      [291, 200],
      [179, 110],
      [67, 200],
    ];
    function draw() {
      bg(ink);
      rect(6, 5, 346, 353, '#225855');
      for (let i = 0; i < 8; i++) rect(8 + i * 43, 5, 20, 353, '#275f58');
      dot(179, 207, 144, '#398462');
      function path(r, w, color) {
        for (let j = 0; j < 4; j++) {
          const pt = (i) => coords[i % 4].map((a, k) => r * (a - [179, 200][k]) + [179, 200][k]);
          line(...pt(j), ...pt(j + 1), color, w);
        }
      }
      path(1, 45, '#be784a');
      path(1, 3, white);
      for (let j = 1; j < 4; j++) {
        const [x, y] = coords[j];
        rect(x - 11, y - 11, 22, 22, white);
      }
      dot(179, 201, 22, '#d28b56');
      rect(166, 198, 26, 6, white);
      function runner(x, y) {
        dot(x, y, 16, ink);
        dot(x, y, 12, gold);
        rect(x - 12, y - 14, 29, 6, red);
      }
      if (motion) {
        const { from, phase } = motion;
        for (let j = 0; j <= 3; j++) {
          if (j === 0 ? t.hit === 'Bunt' || !t.basesTaken : !((from.bases >> (j - 1)) & 1)) continue;
          const p = Math.min(4, j + phase * t.basesTaken),
            a = coords[Math.floor(p) % 4],
            b = coords[(Math.floor(p) + 1) % 4];
          runner(...a.map((x, i) => x + (b[i] - x) * (p % 1)));
        }
        if (t.basesTaken)
          dot(179 + Math.sin(phase * 1.4) * (t.bat - 3.5) * 43, 290 - 249 * phase, 6, white);
      } else for (let j = 1; j <= 3; j++) if ((t.bases >> (j - 1)) & 1) runner(...coords[j]);
      rect(147, 278, 64, 33, ink);
      text('HOME', 179, 294, 20, white);
      rect(17, 16, 324, 40, ink);
      text(
        (s.free ? 'Practice' : parks[s.page]) + ' • ' + ((s.free ? s.park : s.page) + 1),
        179,
        36,
        24,
        gold,
      );
      text(t.hit || 'Play ball', 179, 336, 24, white);
      rect(362, 5, 352, 353, '#23243f');
      function die(n, x, y, size, col) {
        rect(x - size / 2, y - size / 2, size, size, col);
        for (let j = 0; j < 9; j++)
          if (
            [[4], [0, 8], [0, 4, 8], [0, 2, 6, 8], [0, 2, 4, 6, 8], [0, 2, 3, 5, 6, 8]][n - 1].includes(
              j,
            )
          )
            dot(
              x + ((j % 3) - 1) * size * 0.29,
              y + (Math.floor(j / 3) - 1) * size * 0.29,
              size * 0.084,
              ink,
            );
      }
      text('PITCH', 425, 42, 25, white);
      die(t.pitch, 522, 42, 52, gold);
      text('OUT ' + t.outs + '/3', 633, 42, 23, red);
      text('Focus ' + t.focus, 443, 100, 23, blue);
      text(d.bunt ? 'Bunt ' + (t.bunt ? '1' : '0') : 'No bunt', 626, 100, 23, t.bunt ? lime : white);
      text(d.walls ? 'Fielders cover ' + d.walls : 'Open field', 538, 143, 24, d.walls ? red : lime);
      rect(374, 175, 328, 170, ink);
      text('ON DECK', 538, 201, 22, blue);
      for (let j = 0; j < 10; j++) {
        const x = 410 + (j % 5) * 64,
          y = 247 + Math.floor(j / 5) * 61,
          p = d.pairs[t.j + j + 1];
        if (p && !t.done) {
          rect(x - 29, y - 24, 57, 48, '#373857');
          text(p.join('/'), x, y, 24, white);
        }
      }
      for (let i = 0; i < 2; i++) {
        const x = 6 + i * 357,
          m = mode * 2 + i,
          v = play(d, t, m);
        rect(x, 369, 347, 120, tip === m ? gold : v ? blue : '#414362');
        rect(x + 5, 374, 337, 110, tip === m ? '#543e27' : '#21203c');
        if (t.done) {
          text(
            i
              ? 'Best ' + s.best[slot()] + ' / ' + best
              : t.runs === best
                ? 'Perfect game'
                : t.runs >= target
                  ? 'Victory'
                  : 'Try again',
            x + 173,
            430,
            29,
            gold,
          );
          continue;
        }
        die(v ? v.bat : d.pairs[t.j][i], x + 55, 429, 65, v ? white : '#706886');
        text(i + 1 + '  ' + (v ? v.hit : 'Blocked'), x + 215, 408, 26, v?.basesTaken ? lime : red);
        if (v)
          text(
            'Next ' + v.pitch + '  +' + (v.runs - t.runs) + ' run' + (v.runs - t.runs === 1 ? '' : 's'),
            x + 215,
            453,
            21,
            white,
          );
      }
    }
    function view(msg, actions = 0) {
      metrics(
        ['Park', s.free ? 'Free' : s.page + 1 + '/12'],
        ['At bat', Math.min(t.j + 1, d.pairs.length) + '/' + d.pairs.length],
        ['Runs / win', t.runs + ' / ' + target],
        ['Best / gold', s.best[slot()] + ' / ' + best],
      );
      modes.forEach((b, j) => {
        b.textContent = (mode === j ? '✓ ' : '') + labels[j];
        b.disabled = ![0, 1].some((i) => play(d, t, j * 2 + i));
      });
      swings.forEach((b, j) => (b.disabled = !play(d, t, mode * 2 + j)));
      undo.disabled = !log().length;
      coach.disabled = t.done;
      fresh.hidden = !s.free;
      practice.textContent = s.free ? 'League' : 'Practice';
      say(
        msg ||
          (t.done
            ? t.runs === best
              ? 'Perfect inning!'
              : t.runs >= target
                ? 'You won! Chase gold at ' + best + ' runs.'
                : 'Inning over. Undo to try a different swing.'
            : (t.hit ? t.hit + '. ' : '') +
              (mode === 3
                ? 'Give up one out to advance every runner one base.'
                : mode
                  ? 'Focus changes your bat by one. The spare die stays the same.'
                  : 'Choose a bat. The spare die becomes the next pitch.')),
      );
      draw();
      score(s.best.slice(0, 12).filter((b, k) => b >= targets[k]).length, actions);
    }
    function load() {
      d = deck(s.free ? s.park : s.page, s.free ? s.seed : 0);
      best = solve(d).runs;
      target = s.free ? Math.max(1, best - 1) : targets[s.page];
      t = start(d);
      s.logs[slot()] = log().filter((m) => {
        const v = play(d, t, m);
        if (!v) return false;
        t = v;
        return true;
      });
      mode = 0;
      tip = -1;
      motion = null;
      view();
    }
    const swing = (i) => () => {
      const m = mode * 2 + i,
        v = play(d, t, m);
      if (!v) return;
      motion = { from: t, phase: 0 };
      log().push(m);
      t = v;
      s.best[slot()] = Math.max(s.best[slot()], t.runs);
      mode = 0;
      tip = -1;
      view('', 1);
    };
    const select = (j) => () => {
      if (!modes[j].disabled) {
        mode = j;
        tip = -1;
        view();
      }
    };
    const page = (j) => () => {
      s.free = false;
      s.page = (s.page + 12 + j) % 12;
      load();
    };
    function advice() {
      if (t.done) return;
      const p = solve(d, t);
      tip = p.path[0];
      mode = tip >> 1;
      view(
        'Coach suggests bat ' +
          ((tip % 2) + 1) +
          ' with ' +
          labels[mode] +
          '. You can still score ' +
          p.runs +
          ' runs in total.',
      );
    }
    function back() {
      log().pop();
      load();
    }
    function shuffle() {
      // A useful practice deal always has a scoring route and a stretch goal.
      const last = s.seed;
      s.seed = 1 + Math.floor(Math.random() * 900000);
      while (s.seed === last || solve(deck(s.page, s.seed)).runs < 3)
        s.seed = 1 + (s.seed % 900000);
      s.logs[12] = [];
      s.best[12] = 0;
      s.park = s.page;
      load();
    }
    function toggle() {
      s.free = !s.free;
      if (s.free && !s.seed) return shuffle();
      load();
    }
    const labels = ['Normal', 'Focus −1', 'Focus +1', 'Bunt'];
    const swings = [button('Bat 1', swing(0)), button('Bat 2', swing(1))],
      modes = labels.map((l, i) => button(l, select(i)));
    const undo = button('Undo', back),
      coach = button('Coach', advice);
    button('Replay', () => {
      s.logs[slot()] = [];
      load();
    });
    const practice = button('', toggle),
      fresh = button('New lineup', shuffle);
    button('Previous', page(-1));
    button('Next park', page(1));
    c.onpointerdown = (e) => {
      const [x, y] = point(e);
      if (y >= 365) swing(Number(x >= 360))();
    };
    hotkeys({
      1: swing(0),
      2: swing(1),
      q: select(0),
      a: select(1),
      d: select(2),
      b: select(3),
      h: advice,
      z: back,
      n: page(1),
      p: page(-1),
      m: toggle,
    });
    loop((dt) => {
      if (!motion) return;
      motion.phase += dt * 1.65;
      if (motion.phase >= 1) motion = null;
      draw();
    });
    guide(
      'Match the pitch for a home run. Off by 1 hits a double, off by 2 a single. Fielders catch singles and doubles on the covered bat number. Three outs or the last pair ends the inning. The spare die sets the next pitch. Tap a bat or use 1/2. Q resets aim, A/D spend focus, B bunts with runners on. H coaches, Z undoes, N/P change parks. Practice saves separately.',
    );
    load();
  }
  if (typeof module !== 'undefined')
    module.exports = { dugout, deck, start, play, replay, solve, targets };
  else root.Cabinets.games.dugout = dugout;
})(globalThis);
