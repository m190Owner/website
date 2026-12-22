(function (root) {
  'use strict';
  // The dog moves one square per turn. A bark startles nearby sheep
  // directly away from it, including diagonals. A bell calls them closer.
  // Resolve the whole flock together so chains can enter vacated cells.
  const actions = ['North', 'East', 'South', 'West', 'Bark', 'Bell'];
  function field(rows) {
    const w = rows[0].length,
      h = rows.length,
      tiles = rows.join('').split('');
    const at = (c) => tiles.flatMap((v, i) => (v === c ? [i] : []));
    const walls = new Set(at('#')),
      goals = at('o');
    function step(i, x, y) {
      const a = (i % w) + x,
        b = Math.floor(i / w) + y;
      if (a < 0 || a >= w || b < 0 || b >= h || walls.has(a + b * w)) return -1;
      return a + b * w;
    }
    const dist = (i, j) => [(i % w) - (j % w), Math.floor(i / w) - Math.floor(j / w)];
    return { w, h, tiles, goals, walls, step, dist, initial: { dog: at('D')[0], sheep: at('s') } };
  }
  function won(b, t) {
    return t.sheep.every((i) => b.goals.includes(i));
  }
  function move(b, t, m) {
    if (won(b, t)) return;
    if (m < 4) {
      const d = b.step(t.dog, [0, 1, 0, -1][m], [-1, 0, 1, 0][m]);
      if (d < 0 || t.sheep.includes(d)) return;
      return { dog: d, sheep: t.sheep };
    }
    const dir = m === 4 ? 1 : -1;
    const flock = t.sheep.map((i) => {
      const [dx, dy] = b.dist(i, t.dog);
      if (Math.max(Math.abs(dx), Math.abs(dy)) > 2) return i;
      const x = dir * Math.sign(dx),
        y = dir * Math.sign(dy);
      if (x && y && (b.step(i, x, 0) < 0 || b.step(i, 0, y) < 0)) return i;
      const j = b.step(i, x, y);
      return j < 0 || j === t.dog ? i : j;
    });
    // Multiple sheep cannot claim one tile. A blocked sheep also blocks
    // any followers trying to take its place.
    let changed = true;
    while (changed) {
      changed = false;
      const next = flock.map((v, i) => (flock.indexOf(v) === flock.lastIndexOf(v) ? v : t.sheep[i]));
      for (let j = 0; j < flock.length; j++)
        if (flock[j] !== next[j]) {
          flock[j] = next[j];
          changed = true;
        }
    }
    if (flock.every((v, i) => v === t.sheep[i])) return;
    return { dog: t.dog, sheep: flock };
  }
  function replay(b, log, clean) {
    let t = b.initial;
    for (const m of log) {
      const v = move(b, t, m);
      if (v) {
        t = v;
        clean?.push(m);
      }
    }
    return t;
  }
  function key(t) {
    let n = t.dog + 1;
    for (const a of t.sheep.slice().sort((a, b) => a - b)) n = 64 * n + a;
    return n;
  }
  function solve(b, t = b.initial, limit = 160000) {
    const queue = [t],
      parents = [-1],
      moves = [-1],
      seen = new Set([key(t)]);
    for (let a = 0; a < queue.length && a < limit; a++) {
      const cur = queue[a];
      if (won(b, cur)) {
        const out = [];
        for (let i = a; i; i = parents[i]) out.push(moves[i]);
        return out.reverse();
      }
      for (const m of [4, 5, 0, 1, 2, 3]) {
        const v = move(b, cur, m);
        if (!v) continue;
        const id = key(v);
        if (seen.has(id)) continue;
        seen.add(id);
        queue.push(v);
        parents.push(a);
        moves.push(m);
      }
    }
  }
  const boards = [
    '...../#..../..Dso/.so..',
    '..sDs/..oo./...../..#..',
    '.os../.s.../.o.#./..#.D/#....',
    '.##../...../..o.#/..oD./..ss.',
    '#os.o/...s./D...#/#so../.....',
    '#...../.o.s.#/#...../#D...s/....#o',
    '.##.../.....#/s.D.../o#..../#.o.s.',
    '.so#./.D.../..o.#/#s.../...so',
    '.o..#/..o.#/sD.s#/o.s../.....',
    '#.s.../...#.s/#sD#o./.o..../..o.##',
    's..D../os#o../o...s#/....../.###.#',
    '...##./#...so/s....#/Do.##o/#....s/.#....',
    '#..s../..#os./.#..#./#.o.#./##D.../so....',
    '....#./##.o.#/....../#.ssso/..Do##/.#.so#',
  ].map((v) => field(v.split('/')));
  const par = [4, 4, 6, 7, 7, 8, 10, 10, 9, 12, 12, 14, 16, 12];
  const names = [
    'The stile',
    'Together',
    'The barn',
    'Twins',
    'Crooked oak',
    'Long grass',
    'Low valley',
    'Fox hill',
    'Far corners',
    'Little brook',
    'Briar hill',
    'North ridge',
    'High field',
    'Four bells',
  ];
  function sheepdog(u) {
    const { s, button, canvas, score, say, metrics, guide, hotkeys, loop } = u;
    const { c, point, text, bg, dot, line, rect } = canvas(
      'Move the dog one square at a time. Bark to push nearby sheep or ring to call them closer. Fill all yellow pens.',
      680,
      572,
    );
    const ink = '#202439',
      gold = '#ffe08b',
      mint = '#96ffd2',
      white = '#fff5e1',
      rose = '#ff988a',
      blue = '#93caff';
    const log = () => s.logs[s.page];
    let t,
      b,
      size,
      ox,
      oy,
      prev,
      slide = 0,
      hint = -1,
      pulse = -1,
      preview = -1;
    const loc = (i) => [ox + ((i % b.w) + 0.5) * size, oy + (Math.floor(i / b.w) + 0.5) * size];
    const mix = (i, j) => {
      const a = loc(i),
        q = loc(j);
      return a.map((v, d) => v + (q[d] - v) * slide);
    };
    function draw() {
      bg('#192e39');
      text(names[s.page], 20, 25, 26, white, 'left');
      text(
        won(b, t)
          ? 'Home!'
          : hint >= 0
            ? 'Try ' + actions[hint]
            : preview === 4
              ? 'Push'
              : preview === 5
                ? 'Pull'
                : 'Range 2',
        660,
        25,
        24,
        gold,
        'right',
      );
      const [dogX, dogY] = mix(t.dog, prev.dog);
      b.tiles.forEach((_, i) => {
        const [x, y] = loc(i),
          near = Math.max(...b.dist(i, t.dog).map(Math.abs)) <= 2;
        rect(
          x - size / 2 + 1,
          y - size / 2 + 1,
          size - 2,
          size - 2,
          b.walls.has(i) ? '#233844' : near ? '#478063' : '#305750',
        );
        if (b.walls.has(i)) {
          dot(x - 12, y + 5, 16, '#697688');
          dot(x + 9, y, 18, '#a7abaf');
          dot(x - 4, y - 9, 14, '#c9c9bc');
          rect(x - 21, y + 14, 43, 6, '#5d6873');
        } else if (b.goals.includes(i)) {
          const col = t.sheep.includes(i) ? mint : gold;
          for (const dx of [-1, 1])
            for (const dy of [-1, 1]) {
              const u = x + dx * (size / 2 - 7),
                v = y + dy * (size / 2 - 7);
              line(u, v, u - dx * 14, v, col, 5);
              line(u, v, u, v - dy * 14, col, 5);
            }
          if (!t.sheep.includes(i)) text('×', x, y, 31, col);
        } else {
          line(x - 18, y + 9, x - 21, y + 3, '#619b74', 3);
          line(x - 18, y + 9, x - 15, y + 1, '#619b74', 3);
        }
      });
      if (slide && pulse >= 4) {
        const radius = 16 + size * (pulse === 4 ? 1 - slide : slide) * 2;
        for (let i = 0; i < 38; i++)
          dot(
            dogX + radius * Math.cos(i * 0.165),
            dogY + radius * Math.sin(i * 0.165),
            3,
            pulse === 4 ? rose : gold,
          );
      }
      t.sheep.forEach((v, i) => {
        const [x, y] = mix(v, prev.sheep[i]);
        for (const dx of [-10, 10]) rect(x + dx - 3, y + 12, 6, 12, ink);
        dot(x, y + 1, 22, ink);
        for (let j = 0; j < 6; j++)
          dot(x + Math.sin(j * 1.05) * 13, y + Math.cos(j * 1.05) * 12, 10, white);
        dot(x, y + 4, 14, ink);
        dot(x - 14, y, 5, ink);
        dot(x + 14, y, 5, ink);
        for (const dx of [-5, 5]) dot(x + dx, y + 3, 2.5, white);
        dot(x, y + 10, 3, rose);
      });
      const x = dogX,
        y = dogY;
      dot(x, y, 26, ink);
      dot(x, y, 23, '#bd683f');
      dot(x - 17, y - 15, 10, ink);
      dot(x + 17, y - 15, 10, ink);
      rect(x - 5, y - 19, 10, 24, white);
      dot(x, y + 10, 13, white);
      for (const dx of [-10, 10]) dot(x + dx, y - 4, 3, ink);
      dot(x, y + 6, 5, ink);
      rect(x - 12, y + 21, 24, 5, rose);
      function arrow(from, to, col) {
        const a = loc(from),
          p = loc(to),
          theta = Math.atan2(p[1] - a[1], p[0] - a[0]);
        const x = p[0] - Math.cos(theta) * 13,
          y = p[1] - Math.sin(theta) * 13;
        line(a[0], a[1], x, y, ink, 9);
        line(a[0], a[1], x, y, col, 5);
        for (const d of [-0.65, 0.65])
          line(x, y, x - 15 * Math.cos(theta + d), y - 15 * Math.sin(theta + d), col, 6);
      }
      const m = hint >= 0 ? hint : preview;
      if (m >= 0) {
        const q = move(b, t, m);
        if (q && m < 4) arrow(t.dog, q.dog, blue);
        else if (q)
          q.sheep.forEach((j, i) => {
            if (t.sheep[i] !== j) arrow(t.sheep[i], j, m === 4 ? rose : gold);
          });
      }
      for (let i = 0; i < 2; i++) {
        const v = i + 4,
          x = 15 + 330 * i;
        rect(x, 501, 320, 61, m === v ? gold : '#344955');
        text(i ? 'Preview bell' : 'Preview bark', x + 160, 532, 25, m === v ? ink : white);
      }
    }
    function view(msg = '', n = 0) {
      const done = won(b, t),
        k = s.page;
      if (done && (!s.best[k] || log().length < s.best[k])) s.best[k] = log().length;
      metrics(
        ['Field', k + 1 + '/14'],
        ['Home', t.sheep.filter((i) => b.goals.includes(i)).length + '/' + b.goals.length],
        ['Moves / par', log().length + '/' + par[k]],
        ['Best', s.best[k] || '—'],
      );
      moves.forEach((btn, m) => (btn.disabled = !move(b, t, m) || log().length >= 250));
      undo.disabled = !log().length;
      coach.disabled = done;
      say(
        msg ||
          (done
            ? log().length === par[k]
              ? 'Perfect round. Every sheep is home in the fewest moves possible.'
              : 'All sheep are home. Try to match par or visit the next field.'
            : log().length >= 250
              ? 'Move limit reached. Undo or restart the field.'
              : 'Move one square or call the sheep in the light grass. Get one sheep into each yellow pen.'),
      );
      draw();
      score(s.best.filter(Boolean).length, n);
    }
    function open() {
      b = boards[s.page];
      const clean = [];
      t = replay(b, log(), clean);
      s.logs[s.page] = clean;
      prev = t;
      slide = 0;
      hint = pulse = preview = -1;
      size = Math.floor(434 / Math.max(b.w, b.h));
      ox = (680 - size * b.w) / 2;
      oy = 53 + (434 - size * b.h) / 2;
      view();
    }
    function act(m) {
      if (log().length >= 250) return;
      const q = move(b, t, m);
      if (!q) return;
      prev = t;
      t = q;
      slide = 1;
      pulse = m;
      hint = preview = -1;
      log().push(m);
      view('', 1);
    }
    function inspect(m) {
      if (won(b, t)) return;
      hint = -1;
      preview = preview === m ? -1 : m;
      const v = move(b, t, m);
      view(
        preview < 0
          ? ''
          : v
            ? actions[m] +
              ' would move ' +
              v.sheep.filter((a, i) => a !== t.sheep[i]).length +
              ' sheep. Use the action button to commit.'
            : 'No sheep can move that way from here.',
      );
    }
    function help() {
      if (won(b, t)) return;
      preview = -1;
      const p = solve(b, t, 85000);
      if (!p) {
        hint = -1;
        view('No route found in the search. Undo a few moves and try again.');
        return;
      }
      hint = p[0];
      view(
        'Try ' +
          actions[hint] +
          '. Shortest route from here takes ' +
          p.length +
          (p.length === 1 ? ' move.' : ' moves.'),
      );
    }
    function back() {
      if (log().length) {
        log().pop();
        open();
      }
    }
    const page = (d) => () => {
      s.page = (s.page + d + 14) % 14;
      open();
    };
    const moves = actions.map((a, i) => button(a, () => act(i))),
      undo = button('Undo', back),
      coach = button('Hint', help);
    button('Restart field', () => {
      s.logs[s.page] = [];
      open();
    });
    button('Previous', page(-1));
    button('Next field', page(1));
    hotkeys({
      ArrowUp: () => act(0),
      ArrowRight: () => act(1),
      ArrowDown: () => act(2),
      ArrowLeft: () => act(3),
      b: () => act(4),
      r: () => act(5),
      1: () => inspect(4),
      2: () => inspect(5),
      z: back,
      h: help,
      n: page(1),
      p: page(-1),
    });
    c.onpointerdown = (e) => {
      const [x, y] = point(e);
      if (y >= 501) return inspect(x < 340 ? 4 : 5);
      const i = Math.floor((x - ox) / size),
        j = Math.floor((y - oy) / size);
      if (i < 0 || i >= b.w || j < 0 || j >= b.h) return;
      const target = i + j * b.w;
      for (let m = 0; m < 4; m++) if (move(b, t, m)?.dog === target) return act(m);
      if (t.sheep.includes(target)) inspect(preview === 4 ? 5 : 4);
    };
    loop((dt) => {
      if (slide > 0) {
        slide = Math.max(0, slide - dt * 4);
        draw();
      }
    });
    guide(
      'Arrows or taps move the dog one square. B barks and pushes, R rings the bell and pulls. Sheep within two squares in any direction move one step straight or diagonally, even if they are in pens. Rocks block movement and tight diagonal corners. Sheep can follow one another but stop if two want the same spot. Tap the strips below the field or press 1/2 for a preview. H suggests a move, Z undoes and N/P change fields.',
    );
    open();
  }
  if (typeof module !== 'undefined')
    module.exports = { sheepdog, boards, par, field, won, move, solve, replay };
  else root.Cabinets.games.sheepdog = sheepdog;
})(globalThis);
