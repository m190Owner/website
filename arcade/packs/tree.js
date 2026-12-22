(function (root) {
  'use strict';
  // Each branch is a four-bit mask, clockwise from north. A randomized spanning
  // tree guarantees a connected arrangement before the branches are twisted.
  const turns = (n) => ((n << 1) | (n >> 3)) & 15;
  const names = ['Water', 'Light', 'Soil'],
    palette = ['#6fcaff', '#ffce69', '#dda78c'];
  function grove(seed) {
    const rand = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
    const n = seed < 3 ? 3 : seed < 7 ? 4 : 5,
      total = n * n;
    const goal = Array(total).fill(0),
      stack = [Math.floor(total / 2)],
      seen = new Set(stack);
    while (stack.length) {
      const p = stack.at(-1),
        adj = [p - n, p + 1, p + n, p - 1];
      const directions = [0, 1, 2, 3].filter(
        (d) =>
          adj[d] >= 0 && adj[d] < total && Math.abs((adj[d] % n) - (p % n)) <= 1 && !seen.has(adj[d]),
      );
      if (!directions.length) {
        stack.pop();
        continue;
      }
      const d = directions[Math.floor(rand() * directions.length)],
        q = adj[d];
      goal[p] |= 1 << d;
      goal[q] |= 1 << ((d + 2) % 4);
      stack.push(q);
      seen.add(q);
    }
    const cells = goal.map((mask) => {
      const count = Math.floor(rand() * 4);
      for (let i = 0; i < count; i++) mask = turns(mask);
      return mask;
    });
    if (cells.every((v, i) => v === goal[i])) cells[0] = turns(cells[0]);
    return { n, goal, cells };
  }
  function reach({ n, cells }) {
    const q = [Math.floor(cells.length / 2)],
      seen = new Set(q);
    for (const p of q) {
      for (const [d, x] of [p - n, p + 1, p + n, p - 1].entries()) {
        if (x < 0 || x >= cells.length || Math.abs((x % n) - (p % n)) > 1 || seen.has(x)) continue;
        if (cells[p] & (1 << d) && cells[x] & (1 << ((d + 2) % 4))) {
          seen.add(x);
          q.push(x);
        }
      }
    }
    return seen;
  }
  function tree(u) {
    const { canvas, button, guide, score, s, say, metrics, hotkeys, el, stage } = u;
    const { rect, dot, text, bg, line, c, point } = canvas(
      'Root circuit beside the last tree. Turn tiles until every root is connected.',
      736,
      410,
    );
    let b = grove(s.solved + 1),
      selected = 0,
      cursor = 0,
      history = [],
      lit = reach(b),
      shared = null,
      info = 'Connecting…',
      pending = false;
    const menu = el('div', stage, undefined, 'recipe-list');
    const gifts = names.map((v, i) =>
      button(
        v,
        () => {
          selected = i;
          update();
        },
        menu,
      ),
    );
    const send = button(
      'Feed tree',
      async () => {
        if (!s.seeds || !coast.available() || pending) return;
        const value = selected;
        pending = true;
        update();
        if (await coast.request({ value })) {
          s.seeds--;
          s.given++;
          score(s.solved);
          say(names[value] + ' delivered. The whole forest shares this tree.');
        }
        pending = false;
        update();
      },
      u.keys,
      'primary',
    );
    const undo = button('Undo', () => {
      if (history.length) {
        const [i, v] = history.pop();
        b.cells[i] = v;
        lit = reach(b);
        update();
      }
    });
    const retry = button('Reset roots', () => load());
    const hint = button('Hint', () => {
      const i = b.cells.findIndex((v, i) => v !== b.goal[i]);
      if (i < 0) return;
      cursor = i;
      say(
        'Turn the outlined tile until its branches face ' +
          ['north', 'east', 'south', 'west'].filter((v, d) => b.goal[i] & (1 << d)).join(' and ') +
          '.',
      );
      update();
    });
    const next = button('Next roots', () => load());
    function load() {
      b = grove(s.solved + 1);
      cursor = 0;
      history = [];
      lit = reach(b);
      say('Connect every tile to the central seed.');
      update();
    }
    const coast = root.Cabinets.coast(u, ({ world, seconds, busy, failed }) => {
      shared = world;
      info = busy
        ? 'Connecting…'
        : failed
          ? 'Roots offline'
          : seconds
            ? 'Resting · ' + seconds + 's'
            : world
              ? 'Gifts open'
              : 'Connecting…';
      update();
    });
    function update() {
      const done = lit.size === b.cells.length;
      metrics(
        ['Rings', shared?.rings ?? '—'],
        ['Connected', lit.size + ' / ' + b.cells.length],
        ['Seeds', s.seeds],
        ['Gifts', s.given],
      );
      undo.disabled = done || !history.length;
      retry.hidden = hint.hidden = done;
      next.hidden = !done;
      send.textContent = 'Give ' + names[selected];
      send.disabled = pending || !s.seeds || !coast.available();
      gifts.forEach((v, i) => {
        v.textContent = names[i] + ' · ' + (shared?.roots[i] ?? '—');
        v.setAttribute('aria-pressed', i === selected);
      });
      draw(0);
    }
    function rotate(i) {
      if (lit.size === b.cells.length || i < 0 || i >= b.cells.length) return;
      cursor = i;
      history.push([i, b.cells[i]]);
      b.cells[i] = turns(b.cells[i]);
      lit = reach(b);
      if (lit.size === b.cells.length) {
        s.solved++;
        s.seeds++;
        score(s.solved);
        const roots = shared?.roots || [0, 0, 0];
        selected = roots.indexOf(Math.min(...roots));
        say(
          'Seed earned in ' +
            history.length +
            ' turns! ' +
            names[selected] +
            ' is in short supply. Choose a gift or keep solving.',
        );
      }
      update();
    }
    const size = () => 350 / b.n;
    c.onpointerdown = (e) => {
      const [x, y] = point(e);
      if (x >= 366 && x < 716 && y >= 30 && y < 380)
        rotate(Math.floor((y - 30) / size()) * b.n + Math.floor((x - 366) / size()));
    };
    function shift(d) {
      const j = cursor + d;
      if (j >= 0 && j < b.cells.length && Math.abs((j % b.n) - (cursor % b.n)) <= 1) {
        cursor = j;
        update();
      }
    }
    hotkeys({
      ArrowLeft: () => shift(-1),
      ArrowRight: () => shift(1),
      ArrowDown: () => shift(b.n),
      ArrowUp: () => shift(-b.n),
      ' ': () => rotate(cursor),
      Enter: () => {
        if (document.activeElement?.tagName !== 'BUTTON') rotate(cursor);
      },
    });
    guide(
      'Twist the brown roots to connect all tiles to the gold seed. Tap a tile or use arrows and Space. Each solved circuit earns one seed. Spend it on water, light or soil for the shared tree. One of each grows a new ring. Every visitor sees the same tree. Gifts have a 15-second rest. Keep solving offline and feed it later.',
    );
    function draw(t) {
      const rings = shared?.rings || 0,
        total = shared?.visits || 0;
      bg('#17213b');
      dot(88, 103, 50, '#ffda91');
      for (let i = 0; i < 4; i++) rect(31, 110 + 10 * i, 117, 3, '#e68c8b');
      for (let x = 0; x < 348; x += 4) {
        const y = 307 + 15 * Math.sin(x * 0.023);
        rect(x, y, 4, 410 - y, '#264758');
        rect(x, y, 4, 8, '#7ac191');
      }
      function limb(x, y, length, angle, depth) {
        const a = x + Math.sin(angle) * length,
          h = y - Math.cos(angle) * length;
        line(x, y, a, h, depth > 2 ? '#92604f' : '#b87856', depth * 3 + 3);
        if (depth === 0) {
          const col = ['#82d991', '#9fdda0', '#69cba6', '#b6e983'][(Math.round(x) + rings) % 4];
          dot(a, h, 14 + Math.min(14, rings), col);
          dot(a - 6, h - 6, 7, '#e3ffbb70');
          if (rings && Math.abs(Math.floor(x)) % 4 === 0) dot(a, h + 7, 5, palette[rings % 3]);
          return;
        }
        for (let side of [-1, 1])
          limb(a, h, length * 0.73, angle + 0.58 * side + Math.sin(t * 0.001 + x) * 0.028, depth - 1);
      }
      limb(165, 306, 64 + Math.min(20, total), 0, Math.min(5, 2 + Math.floor(Math.log2(rings + 1))));
      for (let i = 0; i < Math.min(10, total); i++) {
        const x = 46 + i * 25;
        dot(x, 300 + 19 * Math.sin(x), 4, palette[shared.recent[i]]);
      }
      text(info, 172, 32, 22, '#aff8c1');
      text(total + ' GIFTS', 172, 349, 22, '#ffe4ac');
      text('ROOTS ' + (s.solved + (lit.size === b.cells.length ? 0 : 1)), 172, 382, 18, '#9dd5f1');
      const k = size();
      for (let i = 0; i < b.cells.length; i++) {
        const x = 366 + (i % b.n) * k,
          y = 30 + Math.floor(i / b.n) * k,
          h = k / 2,
          on = lit.has(i);
        const col = on ? '#8eecb2' : '#c48869';
        rect(x + 1, y + 1, k - 2, k - 2, i === cursor ? '#ffdd87' : '#354161');
        rect(x + 4, y + 4, k - 8, k - 8, on ? '#194646' : '#232940');
        for (let d = 0; d < 4; d++)
          if (b.cells[i] & (1 << d)) {
            line(
              x + h,
              y + h,
              x + h + [0, h, 0, -h][d],
              y + h + [-h, 0, h, 0][d],
              col,
              Math.round(k * 0.15),
            );
          }
        dot(x + h, y + h, k * 0.15, i === Math.floor(b.cells.length / 2) ? '#ffc857' : col);
        if (on) dot(x + h - 2, y + h - 2, 3, '#fff5bf');
      }
    }

    say('Connect every tile to earn seeds. Feed whichever resource is lowest.');
    score(s.solved);
    coast.start();
    u.loop((dt, t) => {
      coast.tick();
      draw(t);
    });
  }
  if (typeof module !== 'undefined') module.exports = { tree, grove, reach, turns };
  else root.Cabinets.games.tree = tree;
})(globalThis);
