(function (root) {
  'use strict';
  // At turn t an echo occupies the square you occupied at t in the recorded run.
  // Finished echoes stay still. Doors inspect the positions BEFORE a step.
  const rooms = [
    [
      'First light',
      1,
      8,
      'Walk left twice onto A. Rewind, then walk right to the beacon.',
      ['#########', '#a.S..AG#', '#########'],
    ],
    [
      'Late arrival',
      1,
      14,
      'A is a long walk away. Wait at the striped door for your echo.',
      ['#########', '#a......#', '#######.#', '#G.AS...#', '#########'],
    ],
    [
      'The metronome',
      1,
      10,
      'The blue floor accepts even turns. Count the next step.',
      ['#########', '#..a#..G#', '#.###.###', '#.S.0A..#', '#########'],
    ],
    [
      'Two of a kind',
      2,
      8,
      'Make a second echo. The double door needs both plates held at once.',
      ['#########', '#..a#b..#', '###.#.###', '#...S...#', '####.####', '####&..G#', '#########'],
    ],
    [
      'Borrowed key',
      2,
      14,
      'Let your first echo open the way to B for your second echo.',
      ['#########', '#a..#..b#', '###.#A###', '#...S...#', '####B####', '#G...####', '#########'],
    ],
    [
      'Open circuit',
      1,
      10,
      'A red door marked − closes when A is held. Cross it before your echo arrives.',
      ['##########', '#a...S-AG#', '##########'],
    ],
    [
      'Moving target',
      1,
      12,
      'Your echo must step off A again. Record a trip through the plate.',
      ['###########', '#..a.S.A-G#', '###########'],
    ],
    [
      'Phase shift',
      2,
      12,
      'Pink takes odd turns. Blue takes even. Sync both plates for the double door.',
      ['###########', '#a.0..#..b#', '#####.#.###', '#G1&.S....#', '###########'],
    ],
    [
      'Passing the baton',
      2,
      14,
      'Pass the A gate, then release A before you reach the red lock.',
      ['###########', '#..a..#..b#', '#####.#A###', '#G.-B.S..##', '###########'],
    ],
    [
      'Third voice',
      3,
      17,
      'Record A, B, then C. The white lock needs all three.',
      [
        '###########',
        '#a..#.A..b#',
        '###.#.#####',
        '#...S..B.c#',
        '####*######',
        '#G...######',
        '###########',
      ],
    ],
    [
      'Round trip',
      2,
      15,
      'The last gate opens only after A is released. Time the return trip.',
      [
        '###########',
        '#.a..#..b.#',
        '####.#A####',
        '#...S..####',
        '####&######',
        '#G-0..#####',
        '###########',
      ],
    ],
    [
      'The last transmission',
      3,
      21,
      'C is behind B. Hold all three for the white lock, then let go of A.',
      [
        '#############',
        '#a...#.A...b#',
        '####...######',
        '#...S...B..c#',
        '#####.#######',
        '#G.-0*..#####',
        '#############',
      ],
    ],
  ].map(([name, limit, time, tip, rows]) => ({
    name,
    limit,
    time,
    tip,
    rows,
    map: rows.join(''),
    w: rows[0].length,
  }));
  const start = (r) => ({ path: [r.map.indexOf('S')], echoes: [] });
  const at = (path, t) => path[Math.min(path.length - 1, t)];
  function plates(r, s) {
    const t = s.path.length - 1;
    return [s.path, ...s.echoes].map((p) => r.map[at(p, t)]).join('');
  }
  function allowed(tile, p, next) {
    switch (tile) {
      case '#':
      case undefined:
        return false;
      case 'A':
      case 'B':
      case 'C':
        return p.includes(tile.toLowerCase());
      case '&':
        return p.includes('a') && p.includes('b');
      case '*':
        return p.includes('a') && p.includes('b') && p.includes('c');
      case '-':
        return !p.includes('a');
      case '0':
      case '1':
        return next % 2 === Number(tile);
      default:
        return true;
    }
  }
  function act(r, s, key) {
    if (key === 'back' && s.path.length > 1) {
      s.path.pop();
      return true;
    }
    if (key === 'cancel' && s.echoes.length) {
      s.path = s.echoes.pop();
      return true;
    }
    if (r.map[s.path.at(-1)] === 'G') return false;
    if (key === 'z') {
      if (s.path.length < 2 || s.echoes.length >= r.limit) return false;
      s.echoes.push(s.path);
      s.path = s.path.slice(0, 1);
      return true;
    }
    const d = { u: -r.w, d: r.w, l: -1, r: 1, w: 0 }[key],
      i = s.path.at(-1) + d;
    if (
      s.path.length > r.time ||
      d === undefined ||
      (d && !allowed(r.map[i], plates(r, s), s.path.length))
    )
      return false;
    s.path.push(i);
    return true;
  }
  function undo(u) {
    const { s, canvas, guide, metrics, say, score, button, keys, hotkeys } = u;
    const { c, rect, text, line, dot, bg, point } = canvas('Echo time machine', 676, 388);
    const colors = ['#7df3db', '#ffac71', '#da94ff'];
    let room, state, won;
    guide(
      'Reach the yellow beacon. Arrows move one turn. Wait passes one turn. Sync skips to the next echo plate change. Rewind (Ctrl+Z or Z) sends you back to the start and leaves an echo replaying your route. Echoes stop on their last tile. Matching plates open striped gates on the next turn. Step back edits a route. Recall edits your most recent echo. Each room saves its best total turns.',
    );
    const choices = [
      ['←', 'l', 'Left'],
      ['↑', 'u', 'Up'],
      ['↓', 'd', 'Down'],
      ['→', 'r', 'Right'],
      ['Wait', 'w', 'Wait'],
    ];
    for (const [label, k, name] of choices)
      button(label, () => move(k)).setAttribute('aria-label', name);
    button('Sync', () => move('sync'));
    const rewind = button('Rewind', () => move('z'), keys, 'primary'),
      back = button('Step back', () => move('back')),
      cancel = button('Recall', () => move('cancel'));
    button('Hint', () => say(room.tip));
    button('Retry', () => load(s.room));
    const prev = button('‹ Room', () => load(s.room - 1)),
      next = button('Next room ›', () => load(s.room + 1));
    function load(n) {
      room = rooms[n];
      state = start(room);
      s.room = n;
      say(
        n === 0
          ? room.tip
          : room.name + ' · ' + (s.best[n] ? 'Best ' + s.best[n] + ' turns' : 'Reach the beacon.'),
      );
      refresh();
    }
    function refresh() {
      const t = state.path.length - 1,
        used = state.echoes.length,
        total = t + state.echoes.reduce((v, p) => v + p.length - 1, 0);
      won = room.map[state.path[t]] === 'G';
      if (won) {
        s.cleared = Math.max(s.cleared, s.room + 1);
        s.best[s.room] = Math.min(s.best[s.room] || Infinity, total);
        say(
          (s.cleared === rooms.length ? 'Universe restored!' : 'Beacon online!') +
            ' ' +
            total +
            ' turns · Best ' +
            s.best[s.room],
        );
      }
      metrics(
        ['Room', s.room + 1 + ' / ' + rooms.length],
        ['Turn', t + ' / ' + room.time],
        ['Echoes', used + ' / ' + room.limit],
        ['Total', total],
      );
      prev.disabled = s.room === 0;
      next.disabled = s.room >= s.cleared || s.room === rooms.length - 1;
      rewind.disabled = won || used >= room.limit || !t;
      back.disabled = !t;
      cancel.disabled = !used;
      score(s.cleared, won ? 1 : 0);
      draw();
    }
    function move(k) {
      if (k === 'sync') {
        if (won) return;
        const prev = plates(room, state);
        let count = 0;
        while (act(room, state, 'w')) {
          count++;
          if (prev !== plates(room, state) || state.echoes.every((p) => p.length <= state.path.length))
            break;
        }
        say(count ? 'Waited ' + count + ' turns. Check the gates.' : 'Out of turns.');
        refresh();
        return;
      }
      if (!act(room, state, k)) {
        if (!won)
          say(
            k === 'z'
              ? 'Record a route first or recall an echo.'
              : state.path.length > room.time
                ? 'Out of turns. Rewind or step back.'
                : 'Blocked. Check the plates and the next turn.',
          );
        return;
      }
      say(
        k === 'z'
          ? 'Rewound. Your echo moves with you.'
          : room.name +
              ' · ' +
              (state.path.length > room.time
                ? 'Turn limit reached. Rewind or step back.'
                : 'Next turn ' + state.path.length),
      );
      refresh();
    }
    const map = {
      ArrowLeft: 'l',
      ArrowRight: 'r',
      ArrowUp: 'u',
      ArrowDown: 'd',
      z: 'z',
      w: 'w',
      Backspace: 'back',
    };
    hotkeys(Object.fromEntries(Object.entries(map).map(([k, v]) => [k, () => move(v)])));
    document.addEventListener('keydown', (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        if (!e.repeat) move('z');
      }
    });
    function layout() {
      const size = Math.min(68, Math.floor(656 / room.w), Math.floor(296 / room.rows.length));
      return {
        size,
        pos: (i) => [
          338 + ((i % room.w) - (room.w - 1) / 2) * size,
          184 + (Math.floor(i / room.w) - (room.rows.length - 1) / 2) * size,
        ],
      };
    }
    c.onpointerdown = (e) => {
      const [x, y] = point(e),
        { pos, size } = layout(),
        [a, b] = pos(state.path.at(-1)),
        dx = x - a,
        dy = y - b;
      if (Math.hypot(dx, dy) < size * 0.46) move('w');
      else move(Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 'l' : 'r') : dy < 0 ? 'u' : 'd');
    };
    function draw() {
      bg('#100f27');
      const { size: k, pos } = layout(),
        p = plates(room, state),
        t = state.path.length - 1;
      text(room.name.toUpperCase(), 338, 20, 20, '#dacbff');
      for (let i = 0; i < room.map.length; i++) {
        const v = room.map[i],
          [x, y] = pos(i),
          a = x - k / 2 + 1,
          b = y - k / 2 + 1;
        rect(a, b, k - 2, k - 2, v === '#' ? '#37345a' : '#211e3f');
        if (v === '#') {
          rect(a, b, k - 2, 4, '#514f77');
          rect(a, b + k - 8, k - 2, 6, '#252143');
        }
        if (v === 'G') {
          dot(x, y, k * 0.37, '#ffd34f38');
          text('★', x, y, k * 0.68, '#ffda72');
        }
        if ('abc'.includes(v)) {
          const col = colors['abc'.indexOf(v)];
          dot(x, y, k * 0.4, col);
          dot(x, y, k * 0.34, p.includes(v) ? col : '#222442');
          text(v.toUpperCase(), x, y, k * 0.5, p.includes(v) ? '#112442' : col);
        }
        if ('ABC&*-01'.includes(v)) {
          const col =
            colors['ABC'.indexOf(v)] || { '-': '#ff747e', 0: '#76c6ff', 1: '#ff91ce' }[v] || '#fff';
          const open = allowed(v, p, t + 1);
          if (!open)
            for (let j = 0; j < 5; j++)
              rect(a + 3 + (j * (k - 5)) / 5, b + 2, k * 0.09, k - 6, col + '90');
          rect(a, b, k - 2, 4, col);
          rect(a, b + k - 6, k - 2, 4, col);
          rect(x - k * 0.31, y - k * 0.3, k * 0.62, k * 0.6, '#171632');
          text(v === '-' ? '−' : v, x, y, k * 0.5, col);
        }
      }
      for (const [j, path] of [...state.echoes, state.path].entries()) {
        const live = path === state.path,
          col = live ? '#fff' : colors[j];
        for (let i = 1; i < path.length; i++) line(...pos(path[i - 1]), ...pos(path[i]), col + '52', 4);
        let [x, y] = pos(at(path, t));
        if (!live) {
          x += (j - 1) * k * 0.23;
          y -= k * 0.19;
        }
        const m = live ? k * 0.52 : k * 0.36;
        rect(x - m / 2, y - m / 2, m, m, col);
        rect(x - m * 0.36, y - m * 0.22, m * 0.72, m * 0.36, '#181632');
        rect(x - m * 0.23, y - m * 0.14, m * 0.12, m * 0.18, col);
        rect(x + m * 0.12, y - m * 0.14, m * 0.12, m * 0.18, col);
      }
      const step = 618 / room.time;
      for (let i = 0; i <= room.time; i++) {
        const x = 29 + i * step;
        rect(x - 4, 355, 8, 8, i <= t ? '#fff' : '#514e76');
        state.echoes.forEach((path, j) => {
          if (i < path.length) rect(x - 6, 367 + j * 6, 12, 4, colors[j]);
        });
      }
    }
    load(s.room);
  }
  if (typeof module !== 'undefined') module.exports = { rooms, start, act, plates, allowed, undo };
  else root.Cabinets.games.undo = undo;
})(globalThis);
