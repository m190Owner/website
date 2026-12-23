(function (root) {
  'use strict';
  const names = ['Paw', 'Rook', 'Bishop', 'Knight'];
  function trail([name, map, par]) {
    const holes = [],
      carrots = [],
      shoes = [],
      rack = [];
    let home;
    [...map.replaceAll('/', '')].forEach((c, p) => {
      if (c === '#') holes.push(p);
      if (c === 'H') home = p;
      if (c === '*') carrots.push(p);
      if ('PRBK'.includes(c)) {
        shoes.push(p);
        rack.push('PRBK'.indexOf(c));
      }
    });
    return { name, home, holes, carrots, shoes, rack, par, goal: (1 << carrots.length) - 1 };
  }
  const start = (f) => ({ at: f.home, foot: 0, rack: f.rack, bag: 0 });
  const won = (f, q) => q.at === f.home && q.foot === 0 && q.bag === f.goal;
  const x = (p) => p % 5,
    y = (p) => Math.floor(p / 5);
  function options(f, q) {
    if (won(f, q)) return [];
    const a = [];
    for (let p = 0; p < 25; p++) {
      if (p === q.at || f.holes.includes(p)) continue;
      const u = x(p) - x(q.at),
        v = y(p) - y(q.at),
        d = Math.max(Math.abs(u), Math.abs(v));
      if (q.foot === 3) {
        if (Math.abs(u * v) === 2) a.push(p);
        continue;
      }
      if (!q.foot) {
        if (d === 1 && u * v === 0) a.push(p);
        continue;
      }
      if (q.foot === 1 ? u * v : Math.abs(u) !== Math.abs(v)) continue;
      let hit = false;
      for (let i = 1; i < d; i++)
        if (f.holes.includes(q.at + (i * (u + 5 * v)) / d)) {
          hit = true;
          break;
        }
      if (!hit) a.push(p);
    }
    return a;
  }
  function land(f, q, p) {
    const z = { ...q, at: p };
    const i = f.shoes.indexOf(p),
      j = f.carrots.indexOf(p);
    if (i >= 0) {
      z.rack = q.rack.slice();
      z.foot = z.rack[i];
      z.rack[i] = q.foot;
    }
    if (j >= 0) z.bag |= 1 << j;
    return z;
  }
  function replay(f, r) {
    let q = start(f);
    for (const p of r) {
      if (!options(f, q).includes(p)) return null;
      q = land(f, q, p);
    }
    return q;
  }
  function plan(f, q = start(f)) {
    const queue = [{ q, path: [] }],
      seen = new Set();
    for (let i = 0; i < queue.length; i++) {
      const { q, path } = queue[i];
      if (won(f, q)) return path;
      for (const p of options(f, q)) {
        const z = land(f, q, p),
          id = z.rack.reduce((a, b) => a * 4 + b, (z.bag * 25 + p) * 4 + z.foot);
        if (!seen.has(id)) {
          seen.add(id);
          queue.push({ q: z, path: path.concat(p) });
        }
      }
    }
    return null;
  }
  const trails = [
    ['Long lawn', '...../...../HR..*/...../.....', 4],
    ['Sun patch', '....*/...../..B../...../..H..', 6],
    ['Leap day', '...*./..#../.#.#./..K../..H..', 6],
    ['Crosswalk', '###../.#R*#/.K..*/.H.#./#....', 8],
    ['Wild peas', '..*../.#.../.#K.#/.*.B#/##.H.', 9],
    ['Burrow', '..*../###../.#K.#/#.H.#/*...R', 9],
    ['Switchback', '..#.#/##.BH/.#..#/.K*.#/##*.#', 10],
    ['Dry stone', '...#./#..R#/...K./#.#H#/**B#.', 10],
    ['The pantry', '....#/.*..*/#K*#./B##*#/RH###', 11],
    ['Picnic', '*B#../*H..R/.#.K#/.#**#/.#..*', 12],
    ['Thistles', '#*.K#/#..#*/#*RH#/B..##/##.*.', 12],
    ['Last supper', '#..*#/*...B/....H/##R*#/*.K##', 12],
    ['Footbridge', '.#B.#/...#K/..H#R/..#*./#*#.#', 13],
    ['Wild mint', '..B**/###../..R.#/...#H/*.*#K', 15],
    ['Harvest', '.#.#./.#H../..*##/#K*R./**B#*', 16],
    ['Jam jar', '.K*B#/#*#.H/##R*./...../##...', 17],
  ].map(trail);
  function bootbunny(u) {
    const { canvas, s, metrics, button, hotkeys, guide, score, say } = u;
    const { c, ctx, rect, line, dot, text, point } = canvas('Borrowed Boots', 640, 654);
    const ink = '#202338',
      grass = '#447563',
      cream = '#fff0cb',
      yellow = '#ffda72',
      mint = '#89ffd5',
      colors = ['#ffe8aa', '#90e7fa', '#ffa2cb', '#ceb2ff'];
    const path = () => s.logs[s.page],
      best = () => s.best[s.page],
      rank = (g, r) => (!r.length ? 0 : r.length === g.par ? 3 : r.length <= g.par + 3 ? 2 : 1);
    const pos = (p) => 'ABCDE'[x(p)] + (y(p) + 1),
      xy = (p) => [96 + 112 * x(p), 116 + 109 * y(p)];
    let f,
      q,
      opts,
      focus,
      tip = -1,
      msg = '',
      view = -1;
    function label(p) {
      const i = f.shoes.indexOf(p),
        j = f.carrots.indexOf(p);
      return (
        pos(p) +
        (p === f.home
          ? ' home'
          : i >= 0
            ? ' ' + names[q.rack[i]]
            : j >= 0 && !(q.bag & (1 << j))
              ? ' carrot'
              : '')
      );
    }
    function draw() {
      rect(0, 0, 640, 654, ink);
      text(s.page + 1 + '/16  ' + f.name, 20, 29, 26, cream, 'left');
      text(
        view >= 0 ? 'Replay ' + view + '/' + best().length : names[q.foot] + ' boots',
        620,
        29,
        26,
        colors[q.foot],
        'right',
      );
      for (let p = 0; p < 25; p++) {
        const [a, b] = xy(p);
        if (!x(p)) text(y(p) + 1, 19, b, 23, cream);
        if (!y(p)) text(pos(p)[0], a, 630, 24, cream);
        if (p === focus || opts.includes(p))
          rect(a - 55, b - 53, 110, 106, p === tip ? yellow : p === focus ? 'white' : mint);
        rect(a - 50, b - 48, 100, 96, f.holes.includes(p) ? '#1f443c' : p % 2 ? grass : '#568875');
        if (f.holes.includes(p)) {
          for (let k = 0; k < 5; k++) {
            const x = a + Math.cos(1.26 * k) * 21,
              y = b + Math.sin(1.26 * k) * 21;
            dot(x, y, 22, '#285449');
            dot(x - 3, y - 5, 16, '#396e54');
            dot(x - 8, y - 10, 5, '#609754');
          }
          continue;
        }
        const i = f.shoes.indexOf(p),
          j = f.carrots.indexOf(p);
        if (p === f.home) {
          rect(a - 36, b - 14, 72, 48, '#aa6d4d');
          for (let k = 0; k < 8; k++) rect(a - 6 * k, b - 40 + 4 * k, 12 * k, 5, '#e38a56');
          dot(a, b + 12, 19, ink);
          rect(a - 19, b + 11, 38, 24, ink);
          if (q.at !== p) text('IN', a, b + 18, 22, cream);
        }
        if (j >= 0 && !(q.bag & (1 << j))) {
          ctx.save();
          ctx.translate(a, b);
          ctx.rotate(0.52);
          for (let n of [-1, 0, 1]) line(0, -12, n * 18, -37 + 5 * Math.abs(n), '#aeff87', 8);
          for (let k = 0; k < 10; k++)
            rect(-19 + 2 * k, -16 + k * 5, 38 - 4 * k, 6, k % 3 === 1 ? '#ffaf53' : '#ff832c');
          ctx.restore();
        }
        if (i >= 0) {
          const m = q.rack[i],
            v = q.at === p;
          rect(a - (v ? 48 : 34), b - (v ? 46 : 32), v ? 32 : 68, v ? 34 : 67, ink);
          text('PRBK'[m], a - (v ? 32 : 0), b - (v ? 28 : 6), v ? 24 : 39, colors[m]);
          if (!v) rect(a - 26, b + 20, 52, 7, colors[m]);
        }
        if (p === q.at) {
          for (let k of [-1, 1]) {
            rect(a + 10 * k - 6, b - 39, 12, 30, cream);
            rect(a + 10 * k - 3, b - 35, 6, 24, '#ee98a6');
          }
          dot(a, b + 1, 23, cream);
          for (let k of [-1, 1]) {
            dot(a + k * 11, b - 1, 4, ink);
            rect(a + 13 * k - 11, b + 21, 22, 12, colors[q.foot]);
          }
          dot(a, b + 8, 4, '#c3656b');
        }
        if (opts.includes(p)) {
          dot(a + 34, b - 32, 12, ink);
          dot(a + 34, b - 32, 8, p === tip ? yellow : mint);
        }
      }
    }
    function update(n = 0) {
      q = replay(f, view >= 0 ? best().slice(0, view) : path());
      const done = won(f, q);
      opts = view >= 0 ? [] : options(f, q);
      if (done && view < 0 && (!best().length || path().length < best().length))
        s.best[s.page] = path().slice();
      const total = s.best.reduce((a, r, i) => a + rank(trails[i], r), 0);
      const left = f.carrots.filter((p, i) => !(q.bag & (1 << i)));
      metrics(
        ['Carrots', f.carrots.length - left.length + '/' + f.carrots.length],
        ['Steps', (view >= 0 ? view : path().length) + '/' + f.par],
        ['Best', best().length || '—'],
        ['Stars', total + '/48'],
      );
      undo.disabled = view >= 0 || !path().length;
      hint.disabled = done || view >= 0;
      review.disabled = !best().length;
      review.textContent = view < 0 ? 'Best route' : 'Resume game';
      advance.hidden = view < 0;
      advance.disabled = view < 0 || view === best().length;
      const status =
        view >= 0
          ? view === best().length
            ? 'Route complete. V returns to your run.'
            : 'Enter for ' + pos(best()[view]) + '. V returns to your run.'
          : done
            ? 'Home! ' + rank(f, path()) + ' of 3 stars. N for next garden.'
            : msg ||
              (!opts.length
                ? 'Trapped. Undo a move.'
                : !left.length
                  ? q.foot
                    ? 'Trade back to Paw before going home.'
                    : 'Go home to IN.'
                  : 'Tap a glowing tile. Collect carrots and return in Paw boots.');
      say(status);
      c.setAttribute(
        'aria-label',
        f.name +
          '. ' +
          status +
          ' Rabbit ' +
          pos(q.at) +
          ' in ' +
          names[q.foot] +
          '. Home ' +
          pos(f.home) +
          '. Racks ' +
          f.shoes.map(label).join(', ') +
          '. Carrots ' +
          left.map(pos).join(' ') +
          '. Moves ' +
          opts.map(label).join(', ') +
          '. Cursor ' +
          label(focus),
      );
      score(total, n);
      draw();
    }
    function open(d) {
      view = tip = -1;
      msg = '';
      s.page = (s.page + d + 16) % 16;
      f = trails[s.page];
      focus = path().at(-1) ?? f.home;
      update();
    }
    function go(p) {
      if (view >= 0 || won(f, q)) return;
      tip = -1;
      if (!opts.includes(p)) {
        msg = names[q.foot] + ' · ' + rules[q.foot];
        return update();
      }
      if (path().length >= 96) {
        msg = 'Move limit reached. Undo or restart.';
        return update();
      }
      focus = p;
      msg = '';
      const i = f.shoes.indexOf(p);
      if (i >= 0)
        msg =
          names[q.rack[i]] + ' · ' + rules[q.rack[i]] + ' Left ' + names[q.foot] + ' at ' + pos(p) + '.';
      path().push(p);
      update(1);
    }
    const rules = [
      'Step one square straight.',
      'Slide straight until a hedge.',
      'Slide diagonally until a hedge.',
      'Jump two then one sideways.',
    ];
    const undo = button('Undo', () => {
      path().pop();
      open(0);
    });
    const hint = button('Hint', () => {
      const r = plan(f, q);
      if (!r) msg = 'No route from here. Undo to a previous swap.';
      else {
        tip = focus = r[0];
        msg = 'Try ' + label(tip) + '. Shortest route from here takes ' + r.length + ' steps.';
      }
      update();
    });
    const review = button('Best route', () => {
      if (view >= 0) return open(0);
      tip = -1;
      view = 0;
      focus = f.home;
      update();
    });
    const advance = button('Next step', () => {
      focus = best()[view++];
      update();
    });
    const reset = button('Retry', () => {
      s.logs[s.page] = [];
      open(0);
    });
    button('Previous', () => open(-1));
    button('Next garden', () => open(1));
    function move(dx, dy) {
      if (view >= 0) return;
      focus = ((x(focus) + dx + 5) % 5) + 5 * ((y(focus) + dy + 5) % 5);
      msg = label(focus) + (opts.includes(focus) ? ' · Enter to hop.' : ' · Out of reach.');
      update();
    }
    hotkeys({
      ArrowUp: () => move(0, -1),
      ArrowDown: () => move(0, 1),
      ArrowRight: () => move(1, 0),
      ArrowLeft: () => move(-1, 0),
      Enter: () => (view >= 0 ? advance.click() : go(focus)),
      u: () => undo.click(),
      h: () => hint.click(),
      v: () => review.click(),
      r: () => reset.click(),
      j: () => open(-1),
      n: () => open(1),
    });
    c.onpointerdown = (e) => {
      const [a, b] = point(e);
      if (a >= 40 && a < 600 && b >= 62 && b < 607)
        go(Math.floor((a - 40) / 112) + 5 * Math.floor((b - 62) / 109));
    };
    guide(
      'Collect every carrot and get home wearing P. Tap a lit tile or use arrows and Enter. Landing on a rack swaps boots. P steps one square straight, R slides straight, B slides diagonally, K jumps in an L over hedges. Only landings count. Meet par for three stars. H hints, U undoes, R retries, V reviews your best path, J/N switch gardens.',
    );
    trails.forEach((g, i) => {
      if (!replay(g, s.logs[i])) s.logs[i] = [];
      const z = replay(g, s.best[i]);
      if (!z || !won(g, z)) s.best[i] = [];
    });
    open(0);
  }
  if (typeof module !== 'undefined')
    module.exports = { bootbunny, trails, options, plan, land, replay, won, start };
  else root.Cabinets.games.bootbunny = bootbunny;
})(globalThis);
