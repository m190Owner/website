(function (root) {
  'use strict';
  // Berries need sunlight, ferns need shade, and lilacs bloom in either light.
  const targets = [20, 24, 25, 25, 34, 36, 36, 40, 40, 37];
  const varieties = ['Berry', 'Fern', 'Lilac'];
  const gardens = [
    ['Daybreak', 'BLF', 'LLRRL', [1, 0, 2]],
    ['West End', 'FBB', 'RRLRRL', [0, 1, 0]],
    ['The Steps', 'LBF', 'LLLRRL', [0, 0, 1]],
    ['Terrace', 'BFF', 'LRRLLR', [0, 1, 0]],
    ['Marina', 'FLBB', 'RLLBRRL', [0, 1, 0, 1]],
    ['Bay View', 'BLFB', 'LRLLBRR', [1, 0, 1, 0]],
    ['Crescent', 'BBFF', 'RRBLLBR', [0, 1, 1, 0]],
    ['Cloudline', 'FFBB', 'LRBLRLRB', [1, 0, 0, 1]],
    ['North Star', 'BFBL', 'BRRBLRLL', [1, 0, 1, 0]],
    ['Moon Gate', 'BBFF', 'RBLRBLRL', [0, 0, 1, 0]],
  ];
  function start(k) {
    const [name, types, sun, wet] = gardens[k];
    return {
      name,
      types,
      sun,
      wet,
      day: 0,
      size: wet.map((_, i) => 1 + Number(k >= 2 && i === (k + 1) % wet.length)),
      blooms: wet.map(() => 0),
      done: false,
    };
  }
  function light(t) {
    const ray = t.sun[t.day];
    return t.size.map((v, i) => {
      if (ray === 'B') return false;
      const dir = ray === 'L' ? -1 : 1;
      for (let j = i + dir; j >= 0 && j < t.size.length; j += dir)
        if (t.size[j] - v >= Math.abs(i - j)) return false;
      return true;
    });
  }
  // Water one pot for two days or swap adjacent pots before the day's growth.
  function tend(t, m) {
    const n = t.size.length;
    if (t.done || m < 0 || m >= n * 2 - 1) return;
    const u = { ...t, size: t.size.slice(), wet: t.wet.slice(), blooms: t.blooms.slice() };
    if (m < n) u.wet[m] = 2;
    else {
      const i = m - n,
        a = t.types.split('');
      for (const v of [a, u.wet, u.size, u.blooms]) [v[i], v[i + 1]] = [v[i + 1], v[i]];
      u.types = a.join('');
    }
    if (t.sun[t.day] === 'B') u.wet = u.wet.map((w) => Math.min(2, w + 1));
    u.lit = light(u);
    u.grew = [];
    for (let i = 0; i < n; i++) {
      const good = u.types[i] === 'L' || u.lit[i] === (u.types[i] === 'B');
      u.grew.push(good && u.wet[i] > 0);
      if (u.grew[i]) {
        if (u.size[i] < 3) u.size[i]++;
        else u.blooms[i]++;
      }
      u.wet[i] = Math.max(0, u.wet[i] - 1);
    }
    u.day++;
    u.done = u.day === u.sun.length;
    return u;
  }
  function value(t) {
    return t.size.reduce((a, v, i) => a + (v - 1) + 2 * t.blooms[i] + (v === 3 ? 4 : 0), 0);
  }
  function replay(k, log) {
    let t = start(k);
    for (const m of log) t = tend(t, m) || t;
    return t;
  }
  function solve(t, memo = new Map()) {
    if (t.done) return { score: value(t), path: [] };
    // Flowers never change light or growth. Cache only future gains so paths
    // with different flower counts can safely share this position.
    const key = t.day + t.types + t.wet.join('') + t.size.join('');
    if (memo.has(key)) {
      const v = memo.get(key);
      return { ...v, score: value(t) + v.score };
    }
    let best;
    for (let m = 0; m < t.size.length * 2 - 1; m++) {
      const v = tend(t, m),
        p = solve(v, memo),
        score = p.score;
      if (!best || score > best.score) best = { score, path: [m, ...p.path] };
    }
    memo.set(key, { score: best.score - value(t), path: best.path });
    return best;
  }
  function balcony(u) {
    const { s, metrics, button, say, score, hotkeys, canvas, guide } = u;
    const { rect, text, dot, line, point, c, ctx } = canvas(
      'Balcony garden. Tap a pot to preview watering or the space between two pots to swap.',
      760,
      504,
    );
    const white = '#fff1d9',
      gold = '#ffce65',
      mint = '#94ffbc',
      blue = '#89defb',
      ink = '#251d3d';
    const log = () => s.logs[s.page],
      target = () => targets[s.page];
    let t,
      act = 0,
      par,
      memo;
    const weather = { L: 'Left', R: 'Right', B: 'Rain' };
    const species = (v) => varieties['BFL'.indexOf(v)];
    const moveName = (m) =>
      m < t.size.length
        ? 'Water ' + (m + 1)
        : 'Swap ' + (m - t.size.length + 1) + ' & ' + (m - t.size.length + 2);
    function draw(after) {
      const n = t.size.length,
        d = 740 / n,
        center = (j) => 10 + d * (j + 0.5),
        sky = ctx.createLinearGradient(0, 0, 0, 320);
      const day = Math.min(t.day, t.sun.length - 1),
        ray = t.sun[day],
        wet = ray === 'B';
      sky.addColorStop(0, wet ? '#46537c' : '#7f619d');
      sky.addColorStop(1, wet ? '#a5b2cb' : '#ffb789');
      rect(0, 0, 760, 504, sky);
      if (!wet) {
        const x = ray === 'L' ? 50 : 710;
        dot(x, 130, 44, '#ffdd8055');
        dot(x, 130, 31, '#ffdc88');
      } else
        for (let i = 0; i < 130; i++) {
          const x = (i * 67) % 770,
            y = 100 + ((i * 37) % 190);
          line(x, y, x - 6, y + 14, '#bae9ff88', 2);
        }
      for (let j = 0; j < 19; j++) {
        const x = 42 * j - 8,
          y = 178 + ((j * 71) % 86);
        rect(x, y, 40, 160, '#554b76');
        rect(x + 4, y - 7, 28, 8, '#554b76');
        for (let k = 0; k < 12; k++)
          rect(
            x + 5 + (k % 3) * 12,
            y + 9 + Math.floor(k / 3) * 17,
            6,
            9,
            (j + k) % 3 ? '#292842' : '#efb583',
          );
      }
      rect(0, 317, 760, 187, ink);
      rect(0, 311, 760, 7, '#e19173');
      rect(0, 0, 760, 94, ink);
      text(t.name, 16, 24, 25, white, 'left');
      text(
        t.done ? 'Season over' : wet ? 'Rain • all shaded' : 'Sun from ' + weather[ray].toLowerCase(),
        741,
        24,
        23,
        wet ? blue : gold,
        'right',
      );
      const span = 740 / t.sun.length;
      [...t.sun].forEach((v, j) => {
        const x = 10 + j * span;
        rect(x, 46, span - 4, 39, j === t.day ? white : '#514468');
        text(
          weather[v],
          x + span / 2 - 2,
          66,
          22,
          j === t.day ? ink : j < t.day ? '#baabc9' : v === 'B' ? blue : gold,
        );
      });
      const lit = light({ ...t, day });
      function flower(x, y, col) {
        for (let j = 0; j < 5; j++)
          dot(x + 8 * Math.cos(1.257 * j), y + 8 * Math.sin(1.257 * j), 6, col);
        dot(x, y, 6, gold);
      }
      for (let j = 0; j < n; j++) {
        const x = center(j),
          h = t.size[j],
          a = t.types[j],
          red = a === 'B',
          fern = a === 'F';
        if (!lit[j]) rect(x - d * 0.42, 158, d * 0.84, 153, '#22234166');
        const y = 269 - 39 * h;
        line(x, 299, x, y, '#174949', 10);
        line(x + 1, 295, x + 1, y, '#84c875', 4);
        for (let k = 0; k < h * 2; k++) {
          const dir = k % 2 ? 1 : -1,
            h0 = 272 - 18 * k,
            w = fern ? 48 - 4 * k : 26 + (k % 3) * 7;
          line(x, h0, x + w * dir, h0 - 14, '#255d54', 10);
          for (let i = 0; i < (fern ? 6 : 3); i++)
            dot(
              x + (dir * w * (i + 2)) / (fern ? 7 : 4),
              h0 - 4 - i * 4,
              fern ? 7 : 12,
              i % 2 ? '#49b480' : '#94db82',
            );
          if (red) dot(x + dir * (w - 3), h0 - 3, 10, '#fa637c');
        }
        if (a === 'L')
          for (let j = -1; j <= 1; j++) flower(x + j * 18, y + 7 + Math.abs(j) * 10, '#d097ff');
        else if (fern) dot(x, y, 10, mint);

        for (let i = 0; i < t.blooms[j]; i++)
          flower(
            x + (i - (t.blooms[j] - 1) * 0.5) * 19,
            y - 13,
            red ? '#ff8c9d' : fern ? '#c2ffe1' : '#f9c9ff',
          );
        rect(x - 58, 276, 116, 40, '#b05647');
        rect(x - 65, 273, 130, 11, '#f08a63');
        text(j + 1 + ' ' + species(a), x, 300, 21, white);
        rect(x - 79, 325, 158, 64, act === j && !t.done ? '#584565' : '#3c3456');
        text((lit[j] ? 'Sun' : 'Shade') + ' ' + h + '/3', x, 342, 21, lit[j] ? gold : blue);
        text('Wet ' + t.wet[j] + '  ✿' + t.blooms[j], x, 373, 20, white);
        if (j < n - 1 && !t.done) {
          dot(x + d / 2, 246, 28, ink);
          dot(x + d / 2, 246, 23, act === n + j ? gold : white);
          text('↔', x + d / 2, 244, 34, ink);
        }
        if (after) {
          const g = after.grew[j];
          text(species(after.types[j]) + (g ? ' +' : ' —'), x, 459, 23, g ? mint : white);
          text(
            (after.lit[j] ? 'Sun' : 'Shade') +
              '  ' +
              (after.blooms[j] ? '✿' + after.blooms[j] : 'H' + after.size[j]),
            x,
            487,
            20,
            after.lit[j] ? gold : blue,
          );
        }
      }
      rect(0, 400, 760, 37, '#49405d');
      if (after) {
        const gain = value(after) - value(t);
        text(
          'Preview  •  ' + moveName(act) + '  •  +' + gain + (gain === 1 ? ' point' : ' points'),
          380,
          419,
          23,
          mint,
        );
      } else {
        text('FINAL  ' + value(t) + '  /  ' + par, 380, 419, 25, gold);
        text(
          value(t) === par
            ? 'Perfect garden'
            : value(t) >= target()
              ? 'Garden award'
              : 'Try another planting plan',
          380,
          468,
          28,
          white,
        );
      }
    }
    function render(msg, n = 0) {
      const v = tend(t, act);
      metrics(
        ['Garden', s.page + 1 + '/10'],
        ['Day', Math.min(t.day + 1, t.sun.length) + '/' + t.sun.length],
        ['Score / win', value(t) + ' / ' + target()],
        ['Best / gold', s.best[s.page] + ' / ' + par],
      );
      go.textContent = t.done ? 'Play again' : 'End day';
      undo.disabled = !log().length;
      coach.disabled = prev.disabled = next.disabled = t.done;
      say(
        msg ||
          (t.done
            ? 'Season over. Undo a day or try the next garden.'
            : t.sun[t.day] === 'B'
              ? 'Rain waters and shades every plant. Swap pots or water one for tomorrow.'
              : 'Berries need sun, ferns need shade, lilacs take either. A plus means growth. Choose a pot or a swap, then end the day.'),
      );
      draw(v);
      score(s.best.filter((v, k) => v >= targets[k]).length, n);
    }
    function load() {
      memo = new Map();
      par = solve(start(s.page), memo).score;
      t = replay(s.page, log());
      act = 0;
      render();
    }
    function pick(m) {
      if (!t.done && m >= 0 && m < t.size.length * 2 - 1) {
        act = m;
        render();
      }
    }
    function reset() {
      s.logs[s.page] = [];
      load();
    }
    function commit() {
      if (t.done) return reset();
      log().push(act);
      t = tend(t, act);
      act = 0;
      s.best[s.page] = Math.max(s.best[s.page], value(t));
      render('', 1);
    }
    function back() {
      if (!log().length) return;
      act = log().pop();
      t = replay(s.page, log());
      render();
    }
    function hint() {
      if (t.done) return;
      const p = solve(t, memo);
      act = p.path[0];
      render(
        moveName(act) +
          ' can lead to ' +
          p.score +
          ' points. ' +
          (p.score < target()
            ? 'Undo to improve this season.'
            : 'Check the preview before ending the day.'),
      );
    }
    const cycle = (i) => () => {
      const n = t.size.length * 2 - 1;
      pick((act + i + n) % n);
    };
    const page = (i) => () => {
      s.page = (s.page + i + 10) % 10;
      load();
    };
    const go = button('End day', commit),
      prev = button('‹ Action', cycle(-1)),
      next = button('Action ›', cycle(1)),
      undo = button('Undo day', back),
      coach = button('Advice', hint);
    button('Restart season', reset);
    button('Previous', page(-1));
    button('Next garden', page(1));
    c.onpointerdown = (e) => {
      const [x, y] = point(e);
      if (y < 96 || y > 397) return;
      const n = t.size.length,
        d = 740 / n;
      for (let j = 1; j < n; j++) if (Math.hypot(x - 10 - j * d, y - 246) < 42) return pick(j - 1 + n);
      pick(Math.max(0, Math.min(n - 1, Math.floor((x - 10) / d))));
    };
    hotkeys({
      1: () => pick(0),
      2: () => pick(1),
      3: () => pick(2),
      4: () => pick(3),
      ArrowLeft: cycle(-1),
      ArrowRight: cycle(1),
      x: commit,
      h: hint,
      z: back,
      n: page(1),
      p: page(-1),
    });
    guide(
      'Water one pot for two days or swap neighbors before light falls. A taller plant casts shade one pot per extra height. Rain wets and shades all. Wet plants grow in their preferred light. Gain one per height, four extra at height 3 and two per flower after that. Tap pots or swap arrows, or use left/right to preview. X ends the day, Z undoes, H advises, N/P change gardens.',
    );
    load();
  }
  if (typeof module !== 'undefined')
    module.exports = { balcony, start, light, tend, value, replay, solve, targets };
  else root.Cabinets.games.balcony = balcony;
})(globalThis);
