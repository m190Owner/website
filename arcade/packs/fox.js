(function (root) {
  'use strict';
  // The fox must move along one trail each night. When a bell rings,
  // either terrain answer must be consistent with the entire search so far.
  const names = ['grass', 'water', 'stone'];
  const bits = (n) => {
    let count = 0;
    for (; n; n &= n - 1) count++;
    return count;
  };
  const locations = (n) => Array.from({ length: n }, (_, i) => i);
  function forest([name, coords, paths, ground, bells, rangers]) {
    const points = coords.split(' ').map((s) => [+s[0] * 90 + 80, +s[1] * 86 + 91]),
      ids = locations(points.length),
      adj = ids.map(() => 0),
      edges = [];
    for (const trail of paths.split(' ')) {
      for (let i = 1; i < trail.length; i++) {
        const a = parseInt(trail[i - 1], 16),
          b = parseInt(trail[i], 16);
        edges.push([a, b]);
        adj[a] |= 1 << b;
        adj[b] |= 1 << a;
      }
    }
    const masks = [0, 0, 0];
    ids.forEach((i) => (masks[ground[i]] |= 1 << i));
    return { name, points, ids, adj, edges, ground, masks, bells, rangers, all: (1 << ids.length) - 1 };
  }
  function branches(f, state, search) {
    const missed = state.pos & ~search;
    if (!missed) return [];
    let to = 0;
    for (const i of f.ids) if (missed & (1 << i)) to |= f.adj[i];
    const phase = (state.phase + 1) % f.bells.length;
    if (f.bells[state.phase] === '0') return [{ pos: to, phase, noise: -1 }];
    return f.masks.map((mask, noise) => ({ pos: mask & to, phase, noise })).filter((s) => s.pos);
  }
  function choices(f, state) {
    const here = f.ids.filter((i) => state.pos & (1 << i)),
      moves = [];
    for (const i of here) {
      if (f.rangers === 1 || here.length === 1) moves.push(1 << i);
      else for (const j of here) if (j > i) moves.push((1 << i) | (1 << j));
    }
    return moves;
  }
  // Solve by increasing the night limit. A plan wins only when every
  // sound after a miss has a winning continuation within that limit.
  function planner(f) {
    const mem = new Map();
    function search(s, n) {
      if (!n) return 0;
      const key = (n * 16 + s.phase) * 65536 + s.pos;
      if (mem.has(key)) return mem.get(key);
      const move = choices(f, s).find((m) => branches(f, s, m).every((b) => search(b, n - 1))) || 0;
      mem.set(key, move);
      return move;
    }
    function plan(s) {
      for (let n = 1; n <= 16; n++) {
        const move = search(s, n);
        if (move) return { move, n };
      }
    }
    return plan;
  }
  function begin(f) {
    return { pos: f.all, phase: 0, noise: -1 };
  }
  function resolve(f, state, search, plan) {
    const next = branches(f, state, search);
    if (!next.length) return { ...state, pos: 0, caught: search & state.pos };
    // Delay discovery as long as possible, breaking ties by uncertainty.
    const rank = (b) => plan(b).n * 20 + bits(b.pos);
    return next.reduce((a, b) => (rank(a) >= rank(b) ? a : b));
  }
  function history(f, log, plan) {
    const states = [begin(f)];
    for (const m of log) {
      const s = states.at(-1);
      if (!s.pos || (m & s.pos) !== m || bits(m) !== Math.min(f.rangers, bits(s.pos))) break;
      states.push(resolve(f, s, m, plan));
    }
    return states;
  }
  // Each digit pair is a junction. Paths use hexadecimal indices.
  // Terrain 0/1/2 is grass/water/stone. A 1 in the repeating bell cycle
  // reveals the terrain after that night's move.
  const maps = [
    ['Birch row', '12 22 42 52', '0123', '2010', '0', 1],
    ['Reed bed', '01 21 41 61 03 23 43 63', '012376540 15 26', '02011201', '1', 1],
    ['Pine pass', '02 12 22 32 42 52 62', '0123456', '1222202', '01', 1],
    ['Crossroads', '02 12 22 32 42 52 62 30 31', '0123456 783', '120221212', '001', 1],
    ['Hollow tree', '02 12 32 52 62 30 31 33 34', '01234 56278', '001102001', '001', 1],
    ['West pond', '02 11 31 51 62 53 33 13 32', '012345670 286', '121112102', '1', 1],
    [
      'Bramble',
      '00 21 31 41 60 02 23 33 43 62 24 44',
      '01234 516 839 678 a6 8b 27',
      '000202212202',
      '01',
      1,
    ],
    ['Red arches', '02 11 21 32 23 13 51 62 53', '0123450 36783', '222020102', '0001', 2],
    [
      'Five forks',
      '02 12 22 32 42 52 62 10 14 30 54 50',
      '0123456 718 93 a5b 79 9b 8a',
      '220201021212',
      '001',
      2,
    ],
    [
      'Stepping stones',
      '01 21 41 61 03 23 43 63 22 42',
      '012376540 185 296 89',
      '2111121201',
      '0001',
      2,
    ],
    [
      'Foxglove',
      '02 11 21 31 41 51 62 53 43 33 23 13 32',
      '0123456789ab0 3c9',
      '1011120000010',
      '00001',
      2,
    ],
    [
      'Wild garden',
      '00 20 40 60 02 22 42 62 04 24 44 64',
      '01237ba9840 4567 159 26a',
      '100100000022',
      '001',
      2,
    ],
  ].map(forest);
  function trail(f, states, log) {
    const path = [],
      last = states.length - 1;
    if (!last || states[last].pos) return path;
    let at = f.ids.find((i) => states[last].caught & (1 << i));
    path.unshift(at);
    for (let i = last - 2; i >= 0; i--) {
      const possible = states[i].pos & ~log[i] & f.adj[at];
      at = f.ids.find((j) => possible & (1 << j));
      path.unshift(at);
    }
    return path;
  }
  function fox(u) {
    const { s, canvas, button, guide, hotkeys, metrics, score, say } = u;
    const { rect, line, dot, text, c, point, ctx } = canvas(
      'Fox by Moonlight. Select the possible clearings you want to search, then search. Keys A to M match the map.',
      700,
      562,
    );
    const ink = '#101d34',
      gold = '#ffd97a',
      cream = '#fff0cf',
      mint = '#92eabe',
      pink = '#ff8794',
      land = [mint, '#78c7ff', '#c4aeef'],
      alpha = 'ABCDEFGHIJKLM';
    let k,
      f,
      log,
      plan,
      par,
      states,
      state,
      selected,
      review,
      path,
      focus = false;
    const label = (mask) =>
      f.ids
        .filter((i) => mask & (1 << i))
        .map((i) => alpha[i])
        .join(' + ');
    const slots = () => Math.min(bits(state.pos), f.rangers);
    function load() {
      k = s.page;
      f = maps[k];
      log = s.logs[k];
      plan = planner(f);
      par = plan(begin(f)).n;
      states = history(f, log, plan);
      log.length = states.length - 1;
      selected = 0;
      review = -1;
      focus = false;
      refresh();
    }
    function triangle(a, b, c, color) {
      ctx.beginPath();
      ctx.moveTo(...a);
      ctx.lineTo(...b);
      ctx.lineTo(...c);
      ctx.closePath();
      ctx.fillStyle = color;
      ctx.fill();
    }
    function mascot(x, y) {
      dot(x, y, 35, ink);
      for (const d of [-1, 1]) {
        triangle([x + d * 25, y - 26], [x + d * 22, y + 9], [x, y - 6], '#ff9858');
        triangle([x + d * 21, y - 18], [x + d * 18, y - 6], [x + d * 11, y - 8], ink);
      }
      triangle([x - 26, y - 8], [x + 26, y - 8], [x, y + 27], '#ff9954');
      for (const d of [-1, 1]) {
        triangle([x + d * 26, y - 5], [x + d * 10, y + 1], [x, y + 25], cream);
        dot(x + d * 10, y, 3.5, ink);
      }
      dot(x, y + 15, 5, ink);
    }
    function draw() {
      const reviewing = review >= 0,
        show = reviewing ? states[review] : state,
        marks = reviewing ? log[review] : selected;
      const current = reviewing ? path[review] : !state.pos ? path.at(-1) : -1;
      rect(0, 0, 700, 562, ink);
      rect(0, 51, 700, 425, '#173543');
      for (let j = 0; j < 86; j++) {
        const x = (j * 93 + 27) % 700,
          y = 68 + ((j * 41) % 397);
        triangle([x - 11, y + 10], [x, y - 14], [x + 11, y + 10], j % 2 ? '#204554' : '#123041');
      }
      for (const [a, b] of f.edges) {
        const [x, y] = f.points[a],
          [v, w] = f.points[b];
        line(x, y, v, w, ink, 16);
        line(x, y, v, w, '#749497', 8);
        if (reviewing && review > 0 && [a, b].includes(current) && [a, b].includes(path[review - 1]))
          line(x, y, v, w, pink, 7);
      }
      text(f.name, 18, 26, 26, cream, 'left');
      text(
        reviewing
          ? 'Trail ' + (review + 1) + ' / ' + path.length
          : !state.pos
            ? 'FOX FOUND'
            : f.bells[state.phase] === '1'
              ? 'LISTEN TONIGHT'
              : 'QUIET NIGHT',
        682,
        26,
        22,
        gold,
        'right',
      );
      for (const [i, [x, y]] of f.points.entries()) {
        const possible = show.pos & (1 << i),
          mark = marks & (1 << i),
          color = land[f.ground[i]];
        dot(x, y + 4, 39, ink);
        dot(x, y, 38, mark ? gold : possible ? color : '#3b5964');
        dot(x, y, 32, possible ? ink : '#203f50');
        if (mark) dot(x, y, 28, gold);
        if (i === current) mascot(x, y);
        else {
          text(alpha[i], x, y - 4, 33, mark ? ink : possible ? cream : '#72919a');
          text(
            ['III', '~~~', '◆'][f.ground[i]],
            x,
            y + 19,
            15,
            mark ? ink : possible ? color : '#72919a',
          );
        }
      }
      text('III grass', 114, 501, 21, land[0]);
      text('~~~ water', 350, 501, 21, land[1]);
      text('◆ stone', 585, 501, 21, land[2]);
      let footer =
        'Select ' + slots() + ' site' + (slots() === 1 ? '' : 's') + ' · ' + (label(selected) || 'none');
      if (reviewing) footer = 'Searched ' + label(marks) + ' · Fox at ' + alpha[current];
      else if (!state.pos) footer = 'Found at ' + alpha[current] + ' · ' + log.length + ' nights';
      else if (log.length === 20) footer = 'Dawn · Try another route';
      else if (bits(marks) === slots()) {
        const alt = branches(f, state, marks);
        footer = alt.length
          ? 'If missed · ' +
            alt
              .map((b) => (b.noise < 0 ? bits(b.pos) + ' sites' : names[b.noise] + ' ' + bits(b.pos)))
              .join(' / ')
          : 'Guaranteed catch';
      }
      text(footer, 350, 539, 22, focus ? mint : cream);
    }
    function refresh(msg = '', act = 0) {
      state = states.at(-1);
      const done = !state.pos,
        watching = review >= 0,
        over = done || log.length === 20;
      if (done) {
        path = trail(f, states, log);
        const old = s.best[k];
        if (!old || log.length < old) s.best[k] = log.length;
      }
      const stars = s.best.map((n, i) => (n ? (n <= pars[i] ? 3 : n <= pars[i] + 2 ? 2 : 1) : 0));
      score(
        stars.reduce((a, b) => a + b, 0),
        act,
      );
      metrics(
        ['Wood', k + 1 + ' / 12'],
        ['Nights', log.length + ' / ' + par],
        ['Possible', bits((watching ? states[review] : state).pos)],
        ['Best', s.best[k] || '—'],
      );
      search.disabled = over || bits(selected) !== slots();
      help.disabled = over;
      undo.disabled = !log.length || watching;
      replay.disabled = !done;
      replay.textContent = watching ? 'End replay' : 'Fox trail';
      step.disabled = back.disabled = !watching;
      say(
        msg ||
          (watching
            ? review === path.length - 1
              ? 'Caught at ' + alpha[path[review]] + '.'
              : 'One possible trail. Pink shows the last crossing.'
            : done
              ? (log.length === par ? 'Gold! ' : 'Found! ') +
                'See the fox’s route with Fox trail. ' +
                stars[k] +
                ' of 3 stars on your best run.'
              : over
                ? 'Dawn after 20 nights. Undo or retry this wood.'
                : (log.length
                    ? 'Miss at ' +
                      label(log.at(-1)) +
                      '. ' +
                      (state.noise < 0 ? 'No sound. ' : 'Heard ' + names[state.noise] + '. ')
                    : '') +
                  'Search ' +
                  slots() +
                  ' bright ' +
                  (slots() === 1 ? 'site' : 'sites') +
                  '. ' +
                  (f.bells.includes('1')
                    ? f.bells.length === 1
                      ? 'Listen every night.'
                      : 'Listen every ' + f.bells.length + ' nights.'
                    : 'The fox always moves.')),
      );
      draw();
    }
    function choose(i) {
      const m = 1 << i;
      if (!state.pos || !(state.pos & m) || log.length === 20) return;
      focus = false;
      if (selected & m) selected ^= m;
      else if (bits(selected) === slots()) selected = m;
      else selected |= m;
      refresh();
    }
    function run() {
      if (!state.pos || log.length >= 20 || bits(selected) !== slots()) return;
      states.push(resolve(f, state, selected, plan));
      log.push(selected);
      selected = 0;
      focus = false;
      refresh('', 1);
    }
    const search = button('Search', run),
      undo = button('Undo', () => {
        if (log.length && review < 0) {
          log.pop();
          states.pop();
          selected = 0;
          focus = false;
          refresh();
        }
      }),
      help = button('Track', () => {
        if (!state.pos || log.length >= 20) return;
        const advice = plan(state);
        selected = advice.move;
        focus = true;
        refresh(
          'Search ' +
            label(selected) +
            ' for a guaranteed catch within ' +
            advice.n +
            (advice.n === 1 ? ' night.' : ' nights.'),
        );
      }),
      replay = button('Fox trail', () => {
        if (!state.pos) {
          review = review < 0 ? 0 : -1;
          refresh();
        }
      }),
      back = button('‹ Night', () => seek(-1)),
      step = button('Night ›', () => seek(1));
    function seek(d) {
      if (review >= 0) {
        review = (review + d + path.length) % path.length;
        refresh();
      }
    }
    function page(d) {
      s.page = (k + d + 12) % 12;
      load();
    }
    button('Previous', () => page(-1));
    button('Retry wood', () => {
      s.logs[k] = [];
      load();
    });
    button('Next wood', () => page(1));
    c.onpointerdown = (e) => {
      const [x, y] = point(e),
        i = f.points.findIndex(([a, b]) => Math.hypot(x - a, y - b) <= 42);
      if (i >= 0) choose(i);
    };
    hotkeys({
      ...Object.fromEntries([...alpha].map((v, i) => [v.toLowerCase(), () => choose(i)])),
      s: run,
      t: () => help.click(),
      Backspace: () => undo.click(),
      r: () => replay.click(),
      ArrowLeft: () => (review >= 0 ? seek(-1) : page(-1)),
      ArrowRight: () => (review >= 0 ? seek(1) : page(1)),
    });
    guide(
      'Tap bright sites or use their letters, then S to search. After every miss the fox must take one trail. On listening nights its landing terrain gives it away. Bright rings show every possible location. The fox keeps its toughest escape. Track suggests a search. Search for up to 20 nights. Match the target for three stars or finish within two extra nights for two.',
    );
    load();
  }
  const pars = maps.map((f) => planner(f)(begin(f)).n);
  if (typeof module !== 'undefined')
    module.exports = {
      fox,
      maps,
      begin,
      bits,
      choices,
      planner,
      history,
      resolve,
      branches,
      trail,
      pars,
    };
  else root.Cabinets.games.fox = fox;
})(globalThis);
