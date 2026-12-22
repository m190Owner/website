(function (root) {
  'use strict';
  const cases = [
    ['Copper', 4, 'Heavy', 2],
    ['Pewter', 6, 'Light', 2],
    ['Florin', 9, 'Heavy', 2],
    ['Doubloon', 5, 'Either', 3],
    ['Guilder', 8, 'Either', 3],
    ['Crown', 12, 'Either', 3],
    ['Sun pair', 6, 'Two heavy', 3],
    ['Moon pair', 8, 'Two light', 4],
    ['Eclipse', 7, 'Opposite', 4],
    ['Twin kings', 9, 'Opposite', 5],
  ];
  const letters = 'ABCDEFGHIJKL';
  function suspects(k) {
    const [, n, kind] = cases[k],
      a = [];
    for (let i = 1; i <= n; i++) {
      if (kind === 'Heavy' || kind === 'Either') a.push([i]);
      if (kind === 'Light' || kind === 'Either') a.push([-i]);
      for (let j = i + 1; j <= n; j++) {
        if (kind === 'Two heavy') a.push([i, j]);
        if (kind === 'Two light') a.push([-i, -j]);
        if (kind === 'Opposite') a.push([i, -j], [j, -i]);
      }
    }
    return a;
  }
  // Lighter coins pull the beam in the opposite direction. Zero means off the pans.
  const force = (w, i) => Math.sign(i) * [0, 1, -1][w[Math.abs(i) - 1]];
  function tilt(w, p) {
    return Math.sign(force(w, p[0]) + (p.length === 2 ? force(w, p[1]) : 0)) + 1;
  }
  function solve(k, seed, logs) {
    let a = suspects(k);
    const secret = a[seed % a.length],
      history = [];
    for (const w of logs) {
      const t = tilt(w, secret);
      a = a.filter((p) => tilt(w, p) === t);
      history.push({ w, t, left: a.length });
    }
    return { a, history, secret };
  }
  function split(a, w) {
    const bins = [0, 0, 0];
    for (const p of a) bins[tilt(w, p)]++;
    return bins;
  }
  function plan(a, n) {
    let best,
      rank = Infinity;
    const ideal = Math.ceil(a.length / 3);
    function walk(w, l, r) {
      if (l > Math.floor(n / 2) || Math.abs(l - r) > n - w.length) return;
      if (w.length === n) {
        if (!l) return;
        const b = split(a, w),
          cost = Math.max(...b) * 10000 + b.reduce((v, x) => v + x * x, 0) + l / 10;
        if (cost < rank) {
          best = w;
          rank = cost;
        }
        return Math.max(...b) === ideal && Math.min(...b) === Math.floor(a.length / 3);
      }
      return walk(w + '0', l, r) || walk(w + '1', l + 1, r) || (l && walk(w + '2', l, r + 1));
    }
    walk('', 0, 0);
    return best;
  }

  const desc = (p) => p.map((i) => letters[Math.abs(i) - 1] + (i > 0 ? ' heavy' : ' light')).join(' + ');
  function mint({ s, canvas, button, score, say, metrics, hotkeys, guide, loop }) {
    const { c, bg, rect, text, line, dot, point } = canvas(
      'Select coins for the two pans. Each coin shows its possible weights below.',
      640,
      540,
    );
    const gold = '#ffcf70',
      blue = '#7bf4e5',
      red = '#ff9395',
      white = '#fff5da',
      ink = '#221b30',
      muted = '#aaa2bd',
      pan = [muted, blue, red];
    let game,
      log,
      k,
      name,
      n,
      kind,
      limit,
      done,
      tilting = 0;
    const ids = (w) => [...w].map((v, i) => (v === '0' ? '' : letters[i]));
    const side = (w, b) =>
      ids(w)
        .filter((v, i) => +w[i] === b)
        .join('');
    const balanced = (w) => side(w, 1).length && side(w, 1).length === side(w, 2).length;
    function coin(i) {
      const x = 320 + ((i % 6) - (Math.min(n - Math.floor(i / 6) * 6, 6) - 1) / 2) * 102;
      return [x, 176 + Math.floor(i / 6) * 96];
    }
    function paint() {
      bg('#181426');
      const w = s.pans[k],
        last = game.history.at(-1),
        visible = !w.includes('1') && !w.includes('2') && last;
      const show = visible ? last.w : w,
        d = visible ? (last.t - 1) * 17 * (1 - tilting) : 0;
      const live = balanced(w) ? split(game.a, w) : null;
      line(320, 26, 320, 87, gold, 9);
      rect(278, 85, 84, 7, gold);
      line(151, 34 + d, 489, 34 - d, gold, 7);
      dot(320, 34, 14, gold);
      dot(320, 34, 7, ink);
      for (let b = 1; b <= 2; b++) {
        const x = b === 1 ? 151 : 489,
          y = 34 + (b === 1 ? d : -d);
        for (let sign of [-1, 1]) line(x, y, x + sign * 118, y + 51, pan[b], 3);
        rect(x - 120, y + 48, 240, 9, pan[b]);
        rect(x - 103, y + 57, 206, 5, pan[b]);
        rect(x - 85, y + 13, 170, 34, ink);
        text(side(show, b) || ['', 'LEFT', 'RIGHT'][b], x, y + 32, 26, pan[b]);
      }
      text(visible ? 'LAST' : 'TEST', 320, 111, 19, muted);
      for (let i = 0; i < n; i++) {
        const [x, y] = coin(i),
          b = +w[i],
          h = game.a.some((p) => p.includes(i + 1)),
          l = game.a.some((p) => p.includes(-i - 1));
        const hue = b ? pan[b] : h || l ? gold : '#817992';
        dot(x, y + 4, 33, '#080813');
        dot(x, y, 33, hue);
        dot(x, y, 28, ink);
        dot(x, y, 25, hue);
        text(letters[i], x, y, 31, ink);
        if (b) text(b === 1 ? 'L' : 'R', x + 39, y, 23, hue);
        text(h && l ? '±' : h ? '+' : l ? '−' : 'OK', x, y + 46, 23, hue);
      }
      rect(8, 331, 624, 199, '#2e263f');
      text(
        done
          ? game.a.length === 1
            ? 'PROVED   ' + desc(game.secret)
            : 'UNSOLVED   ' + game.a.length + ' possible'
          : live
            ? 'If L ' + live[2] + '   Even ' + live[1] + '   R ' + live[0]
            : 'LEDGER   /   ' + game.a.length + ' possible',
        320,
        354,
        23,
        gold,
      );
      if (!log.length) {
        text('Weigh equal groups to rule out fakes.', 320, 405, 23, white);
        text('+ heavy    − light    OK genuine', 320, 443, 23, muted);
        text(
          kind === 'Opposite'
            ? 'Find one heavy and one light.'
            : kind === 'Either'
              ? 'One fake can be heavy or light.'
              : kind.startsWith('Two')
                ? 'Find a pair of identical fakes.'
                : 'Find one ' + kind.toLowerCase() + ' coin.',
          320,
          487,
          23,
          white,
        );
      }
      game.history.forEach(({ w, t, left }, i) => {
        const y = 392 + i * 30;
        text(side(w, 1), 207, y, 23, blue, 'right');
        text(['<', '=', '>'][t], 237, y, 25, gold);
        text(side(w, 2), 267, y, 23, red, 'left');
        text(left + ' left', 568, y, 22, white, 'right');
      });
    }
    function update(note = '', action = 0) {
      k = s.page;
      [name, n, kind, limit] = cases[k];
      log = s.logs[k];
      game = solve(k, s.seeds[k], log);
      const won = game.a.length === 1;
      done = won || log.length >= limit;
      if (won) s.medals[k] = Math.max(s.medals[k], s.hints[k] ? 1 : 2);
      const wins = s.medals.filter(Boolean).length;
      metrics(
        ['Case ' + (k + 1), name],
        ['Find', kind],
        ['Scales', log.length + '/' + limit],
        ['Solved', wins + '/10'],
      );
      const w = s.pans[k],
        l = side(w, 1),
        r = side(w, 2);
      weigh.disabled = done || !balanced(w);
      hint.disabled = done;
      clear.disabled = done || !(l || r);
      undo.disabled = !log.length || won;
      const last = game.history.at(-1);
      say(
        won
          ? (s.hints[k] ? 'Solved' : 'Gold') +
              '! ' +
              desc(game.secret) +
              '. ' +
              (s.hints[k] ? 'Play a fresh case unaided for gold.' : 'Try another case.')
          : done
            ? 'Out of weighings. Undo to try a different split or start fresh.'
            : note ||
              (l || r
                ? balanced(w)
                  ? 'Preview shows how many theories survive each result. Aim for an even split.'
                  : 'Match pan sizes. Left ' + l.length + ' · Right ' + r.length + '.'
                : last
                  ? ['Right is heavier', 'Pans balance', 'Left is heavier'][last.t] +
                    '. ' +
                    game.a.length +
                    ' possibilities remain.'
                  : 'Case ' +
                    (k + 1) +
                    ' of 10 · ' +
                    ['Unsolved', 'Solved', 'Gold'][s.medals[k]] +
                    '. Tap once for left, twice for right, three times to remove.'),
      );
      paint();
      score(wins, action);
    }
    function empty() {
      s.pans[k] = '0'.repeat(n);
    }
    function pick(i) {
      if (done || i >= n) return;
      const w = s.pans[k];
      s.pans[k] = w.slice(0, i) + ((+w[i] + 1) % 3) + w.slice(i + 1);
      tilting = 0;
      update();
    }
    function weighNow() {
      if (done || !balanced(s.pans[k])) return;
      log.push(s.pans[k]);
      empty();
      tilting = 1;
      update('', 1);
    }
    function advise() {
      if (done) return;
      s.hints[k] = 1;
      s.pans[k] = plan(game.a, n);
      update('Suggested split loaded. Weigh to use it. A fresh unaided win earns gold.');
    }
    function back() {
      if (!log.length || game.a.length === 1) return;
      s.pans[k] = log.pop();
      update();
    }
    function fresh() {
      s.seeds[k] =
        (s.seeds[k] + 1 + Math.floor(Math.random() * (suspects(k).length - 1))) % suspects(k).length;
      s.logs[k] = [];
      s.hints[k] = 0;
      empty();
      update();
    }
    function page(d) {
      s.page = (k + d + 10) % 10;
      tilting = 0;
      update();
    }
    const weigh = button('Weigh', weighNow),
      clear = button('Clear pans', () => {
        empty();
        update();
      }),
      undo = button('Undo', back),
      hint = button('Suggest split', advise);
    button('Fresh case', fresh);
    button('‹ Case', () => page(-1));
    button('Case ›', () => page(1));
    c.onpointerdown = (e) => {
      const [x, y] = point(e);
      for (let i = 0; i < n; i++) {
        const [cx, cy] = coin(i);
        if (Math.abs(cx - x) < 50 && Math.abs(cy - y) < 48) return pick(i);
      }
    };
    const moves = {
      x: weighNow,
      z: back,
      ' ': weighNow,
      '?': advise,
      ArrowLeft: () => page(-1),
      ArrowRight: () => page(1),
    };
    [...letters].forEach((v, i) => (moves[v.toLowerCase()] = () => pick(i)));
    hotkeys(moves);
    guide(
      'Tap coins or press A–L to cycle left, right, off. Weigh with X. Use OK coins as known weights. All fakes differ by the same amount. Narrow the possibilities to one before the last weighing. Z undoes, arrows change case. Solve unaided for gold.',
    );
    update();
    loop((dt) => {
      if (tilting) {
        tilting = Math.max(0, tilting - 4 * dt);
        paint();
      }
    });
  }
  if (typeof module !== 'undefined')
    module.exports = { mint, solve, plan, cases, suspects, tilt, split };
  else root.Cabinets.games.mint = mint;
})(globalThis);
