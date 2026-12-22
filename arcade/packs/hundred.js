(function (root) {
  'use strict';
  const floors = [
    [
      'Foyer',
      'Pawn',
      'The first player left a pawn on the counter.',
      'The felt underneath reads “Your move.”',
      '##########/#S..*.#.E#/#.###.#..#/#.#...##.#/#.#.#....#/#.#.####.#/#...#*...#/#.####.#.#/#......#.#/##########',
    ],
    [
      'Coin room',
      'Coin',
      'The change machine remembers every quarter.',
      'One of them came back warm.',
      '##########/#S#....#*#/#.#.##.#.#/#...#*...#/#.######.#/#...*..#.#/###.##.#.#/#E..#....#/#...#.#..#/##########',
    ],
    [
      'Dry sea',
      'Grain',
      'A dune grew behind the prize cabinet.',
      'Somebody counted every grain.',
      '##########/#S..#*..E#/#.#.###..#/#.#..A..##/#*##.##..#/#..!.#.###/###..#..*#/#...##...#/#.#......#/##########',
    ],
    [
      'Workshop',
      'Keycap',
      'The repair desk still smells of pine.',
      'A tiny spring clicks into place.',
      '##########/#S...B.*.#/#.##.#.#.#/#..#A##.##/#*.#!....#/#.#..#.#.#/#.##.#A#.#/#.!..B..*#/#..#.##.E#/##########',
    ],
    [
      'Greenhouse',
      'Seed',
      'A tree took root inside a broken monitor.',
      'When the leaves move, the screen flickers.',
      '##########/#S..#...*#/#.#.#.##.#/#.#.@.#..#/#*##.##.##/###...#..#/#...#.#@.#/#.###..#E#/#.*...#..#/##########',
    ],
    [
      'Night shift',
      'Bell',
      'A brass bell has fallen through the floor.',
      'Its echo comes from the ceiling.',
      '##########/#S..#.*#E#/#.#A#.B#.#/#.#!..#..#/#*#.#.#.##/#.#@#.#.*#/#.###.##.#/#...!#@..#/#.*#.#..##/##########',
    ],
    [
      'Planetarium',
      'Comet',
      'A silver comet circles the overhead lights.',
      'The trail points to a hidden service door.',
      '##########/#S....#*E#/#.##B##.##/#..#*#.!.#/#A.#.#A#.#/#.!#..*#.#/##.###.#.#/#*.@.#B#.#/#..#...@.#/##########',
    ],
    [
      'Print room',
      'Poster',
      'An old ink press has started up by itself.',
      'The poster shows this room, one minute ago.',
      '##########/#S.#..*.!#/#.B..###.#/#*.#.#..A#/#.#.!#.###/#A#.#*..@#/#.#.###.##/#!..#..B*#/#.@.#E#..#/##########',
    ],
    [
      'Boathouse',
      'Oar',
      'A wet oar leans against the ticket window.',
      'On the other side lies a very small ocean.',
      '##########/#S..#@..*#/#.#B#.##.#/#*#.#.B.!#/#.#!#.#.##/#A#..*#A.#/#.#.##.#.#/#...@#.*.#/#.#..#E#.#/##########',
    ],
    [
      'Cabinet 100',
      'Token',
      'The last machine has no power cord.',
      'You drop in the token. A hundred lights blink on.',
      '##########/#S.#*.#*E#/#.A#.A#.B#/#*.#..!.@#/#B###.##.#/#!..@.##.#/##.##.A#*#/#*.B..#..#/#...#!..##/##########',
    ],
  ].map(([title, gift, intro, outro, raw]) => {
    const map = raw.replaceAll('/', ''),
      find = (c) => Array.from(map, (x, i) => (x === c ? i : -1)).filter((i) => i >= 0);
    return {
      title,
      gift,
      intro,
      outro,
      map,
      stars: find('*'),
      gates: find('@'),
      start: map.indexOf('S'),
      exit: map.indexOf('E'),
    };
  });
  const dirs = [-10, 1, 10, -1];
  function start(page) {
    const b = floors[page];
    return {
      b,
      pos: b.start,
      d: 1,
      mask: 0,
      phase: 0,
      cost: 0,
      seen: new Set(),
      won: false,
      note: b.intro,
    };
  }
  function solid(v, k) {
    const tile = v.b.map[k];
    return !tile || tile === '#' || tile === 'AB'[v.phase];
  }
  function collect(v, k) {
    return (v.mask >> v.b.stars.indexOf(k)) & 1;
  }
  function remaining(v) {
    return v.b.stars.filter((k) => !collect(v, k)).length;
  }
  function scan(v) {
    for (let d = 0; d < 4; d++) {
      for (let i = 0; i < 10; i++) {
        const k = v.pos + i * dirs[d];
        v.seen.add(k);
        if (solid(v, k)) break;
      }
    }
  }
  function move(v, op) {
    if (v.won) return false;
    v.note = '';
    if (op === 'L' || op === 'R') {
      v.d = (v.d + (op === 'L' ? 3 : 1)) % 4;
      return true;
    }
    const next = v.pos + (op === 'F' ? 1 : -1) * dirs[v.d],
      tile = v.b.map[next];
    if (solid(v, next)) {
      v.note =
        tile === '#'
          ? 'A wall. Turn to find an opening.'
          : 'Gate ' + tile + ' is shut. Step on a switch.';
      return false;
    }
    if (tile === 'E' && remaining(v)) {
      v.note = 'Door sealed. Stars left · ' + remaining(v);
      return false;
    }
    v.pos = next;
    v.cost++;
    if (tile === '!') {
      v.phase = 1 - v.phase;
      v.note = 'Gate ' + 'AB'[1 - v.phase] + ' open. Gate ' + 'AB'[v.phase] + ' shut.';
    }
    if (tile === '@') {
      v.pos = v.b.gates.find((x) => x !== next);
      v.note = 'Through the mirror. You are still facing the same way.';
    }
    if (tile === '*' && !collect(v, next)) {
      v.mask |= 1 << v.b.stars.indexOf(next);
      v.note = remaining(v) ? 'Star recovered!' : 'Last star. The exit is open.';
    }
    if (tile === 'E') {
      v.won = true;
      v.note = v.b.outro;
    }
    return true;
  }
  function replay(page, log) {
    const v = start(page);
    scan(v);
    v.validLength = 0;
    for (const op of log) {
      if (!move(v, op)) break;
      v.validLength++;
      scan(v);
    }
    return v;
  }
  function guidePath(state) {
    const queue = [[state, '']],
      seen = new Set();
    for (let i = 0; i < queue.length; i++) {
      const [v, path] = queue[i];
      if (v.won) return path;
      const key = v.pos + 100 * (v.mask * 2 + v.phase);
      if (seen.has(key)) continue;
      seen.add(key);
      for (let d = 0; d < 4; d++) {
        const w = { ...v, d };
        if (move(w, 'F')) queue.push([w, path + d]);
      }
    }
    return null;
  }
  const relics = [
    ['..xx..', '.xxxx.', '..xx..', '..xx..', '.xxxx.', 'xxxxxx'],
    ['.xxxx.', 'xx..xx', 'x.xx.x', 'x.xx.x', 'xx..xx', '.xxxx.'],
    ['..xx..', '.xxxx.', 'xxxxxx', '.xxxx.', '..xx..', '......'],
    ['......', '.xxxx.', 'xx..xx', 'x.xx.x', 'xxxxxx', '.xxxx.'],
    ['....xx', '..xxxx', '..xx..', 'xxx...', 'xx.x..', '...x..'],
    ['..xx..', '.xxxx.', '.xxxx.', '.xxxx.', 'xxxxxx', '..xx..'],
    ['x..x..', '.xx...', 'x.xxx.', '.xxxxx', '..xxxx', '...xx.'],
    ['xxxxxx', 'x....x', 'x.xx.x', 'x.xx.x', 'x....x', 'xxxxxx'],
    ['....xx', '...xx.', '..xx..', 'xxx...', 'xxx...', 'xx....'],
    ['.xxxx.', 'xx..xx', 'x.xx.x', 'x....x', 'xx..xx', '.xxxx.'],
  ];
  const stars = ['...x...', '..xxx..', 'xxxxxxx', '.xxxxx.', '.xxxxx.', '.xx.xx.', 'x.....x'];
  const compass = ['North', 'East', 'South', 'West'];
  const par = [23, 34, 39, 28, 43, 46, 27, 33, 33, 33];
  // Follow rays through a square grid. A hit returns perpendicular distance and wall coordinate.
  function ray(v, offset) {
    const forward = dirs[v.d],
      cos = forward % 10,
      sin = Math.trunc(forward / 10),
      vx = cos - offset * sin,
      vy = sin + offset * cos;
    let x = v.pos % 10,
      y = Math.floor(v.pos / 10);
    const dx = vx ? 1 / Math.abs(vx) : Infinity,
      dy = vy ? 1 / Math.abs(vy) : Infinity;
    let u = dx / 2,
      w = dy / 2;
    for (let i = 0; i < 20; i++) {
      const side = u > w,
        dist = side ? w : u;
      if (side) {
        y += Math.sign(vy);
        w += dy;
      } else {
        x += Math.sign(vx);
        u += dx;
      }
      const k = y * 10 + x;
      if (solid(v, k)) {
        const q = 0.5 + dist * (side ? vx : vy);
        return { k, side, dist, tex: q - Math.floor(q) };
      }
    }
  }
  function hundred({ s, metrics, canvas, button, say, score, guide, hotkeys }) {
    const { c, point, bg, dot, rect, line, text } = canvas(
      'First-person arcade. Tap the sides to turn or the center to walk. Map shows explored corridors.',
      680,
      484,
    );
    const gold = '#ffda7a',
      cyan = '#86eeff',
      pink = '#fe89bb',
      mint = '#88efad',
      white = '#fff4de',
      ink = '#101029';
    const hues = [
      '#8884ee',
      '#ff977b',
      '#e8b16b',
      '#8af1cc',
      '#c5f87d',
      '#b09aff',
      '#86eeff',
      '#fe89bb',
      '#789fff',
      '#ffda7a',
    ];
    let v,
      j,
      shelf = false,
      hint = '',
      nextCell = -1;
    const left = button('↶ Left', () => act('L')),
      walk = button('Walk ↑', () => act('F')),
      right = button('Right ↷', () => act('R')),
      back = button('Back ↓', () => act('B'));
    const mapBtn = button('Map', toggle),
      undoBtn = button('Undo', undo),
      clue = button('Compass', suggest),
      bag = button('Shelf', show);
    button('Retry', reset);
    button('‹ Floor', () => load(-1));
    button('Floor ›', () => load(1));
    function stamp(rows, x, y, size, color) {
      const d = size / rows.length;
      rows.forEach((row, b) =>
        [...row].forEach((p, a) => {
          if (p === 'x') rect(x - size / 2 + a * d, y - size / 2 + b * d, d + 0.25, d + 0.25, color);
        }),
      );
    }
    function symbol(k) {
      const tile = v.b.map[k];
      if (tile === '*') return collect(v, k) ? '' : '★';
      if (tile === '@') return '◎';
      if (tile === '!') return '!';
      if (tile === 'E') return remaining(v) ? '×' : 'E';
      if (tile === 'A' || tile === 'B') return tile;
      return '';
    }
    function tint(k) {
      const t = v.b.map[k];
      return t === '*'
        ? gold
        : t === '!'
          ? pink
          : t === '@'
            ? cyan
            : t === 'E'
              ? remaining(v)
                ? pink
                : mint
              : solid(v, k)
                ? pink
                : mint;
    }
    function map(x, y, w, mini = false) {
      const d = w / 10;
      rect(x - 4, y - 4, w + 8, w + 8, ink);
      for (let i = 0; i < 100; i++) {
        const u = x + (i % 10) * d,
          b = y + Math.floor(i / 10) * d;
        if (!v.seen.has(i)) continue;
        rect(
          u,
          b,
          d - 1,
          d - 1,
          v.b.map[i] === '#' ? '#454365' : i === nextCell ? '#855033' : '#1c3051',
        );
        if (i === v.pos) {
          rect(u, b, d - 1, d - 1, hues[j]);
          if (!mini) text('↑→↓←'[v.d], u + d / 2, b + d / 2, d * 0.77, ink);
        } else if (symbol(i)) {
          if (mini) rect(u + 2, b + 2, d - 4, d - 4, tint(i));
          else text(symbol(i), u + d / 2, b + d / 2, d * 0.66, tint(i));
        }
      }
    }
    function atlas() {
      bg('#151731');
      map(18, 18, 440);
      text('LEGEND', 560, 55, 24, hues[j]);
      for (const [i, [icon, name, color]] of [
        ['★', 'Star', gold],
        ['!', 'Switch', pink],
        ['◎', 'Mirror', cyan],
        ['×', 'Locked', pink],
        ['E', 'Exit', mint],
        ['A', 'Shut gate', pink],
        ['B', 'Open gate', mint],
      ].entries()) {
        text(i >= 5 ? 'AB'[(v.phase + i - 5) % 2] : icon, 496, 112 + i * 43, 26, color);
        text(name, 527, 112 + i * 43, 22, white, 'left');
      }
      text(compass[v.d], 565, 435, 24, cyan);
    }
    function scene() {
      bg('#100e2a');
      for (let i = 0; i < 14; i++) {
        rect(0, 241 + i * 16, 680, 16, i % 2 ? '#252340' : '#282643');
      }
      for (let i = -9; i <= 9; i++) line(340, 241, 340 + 90 * i, 484, '#514879', 2);
      for (let i = 1; i <= 12; i++) {
        const y = 241 + 215 / (i - 0.1);
        line(0, y, 680, y, hues[j] + '55', 2);
      }
      const depth = [];
      for (let x = 0; x < 680; x += 2) {
        const { k, side, dist, tex } = ray(v, (x - 340) / 366);
        depth.push(dist);
        const wall = 368 / dist,
          top = 241 - wall / 2;
        const gate = v.b.map[k] !== '#',
          col = gate ? pink : hues[j];
        rect(x, top, 2, wall, side ? '#292847' : '#393760');
        rect(
          x,
          top + wall * 0.14,
          2,
          wall * 0.73,
          gate ? '#502142' : tex < 0.05 || tex > 0.95 ? '#232140' : side ? '#37385b' : '#474975',
        );
        for (const q of [0.08, 0.88]) rect(x, top + wall * q, 2, wall * 0.025, col);
        if (tex < 0.02 || tex > 0.98) rect(x, top, 2, wall, ink);
        if (gate && Math.floor(tex * 12) % 2 === 1) rect(x, top + wall * 0.14, 2, wall * 0.73, pink);
        if (!gate && tex > 0.23 && tex < 0.77) {
          rect(x, top + wall * 0.28, 2, wall * 0.43, '#25213f');
          if (tex > 0.27 && tex < 0.73) {
            const h = 0.04 + Math.abs(Math.sin(k * 3 + Math.floor(tex * 12))) * 0.23;
            rect(x, top + wall * (0.65 - h), 2, wall * h, col);
          }
        }
        rect(x, top, 2, wall, 'rgba(10,10,37,' + Math.min(0.78, dist * 0.115) + ')');
      }
      const visible = [];
      for (let k = 0; k < 100; k++) {
        const icon = symbol(k);
        if (!icon) continue;
        const dx = (k % 10) - (v.pos % 10),
          dy = Math.floor(k / 10) - Math.floor(v.pos / 10),
          vx = dirs[v.d] % 10,
          vy = Math.trunc(dirs[v.d] / 10);
        const z = dx * vx + dy * vy;
        if (z < 1) continue;
        const x = 340 + ((dy * vx - dx * vy) * 366) / z;
        if (x < 0 || x >= 680 || depth[Math.floor(x / 2)] < z - (solid(v, k) ? 0.51 : 0.01)) continue;
        visible.push({ x, z, k, icon });
      }
      for (const { x, z, k, icon } of visible.sort((a, b) => b.z - a.z)) {
        const w = 88 / z,
          col = tint(k),
          y = 241 + 25 / z;
        if (icon === '★') {
          dot(x, y, w * 0.64, gold + '2d');
          stamp(stars, x, y, w, gold);
        } else {
          rect(x - w * 0.62, y - w * 0.91, w * 1.24, w * 1.78, col);
          rect(x - w * 0.54, y - w * 0.83, w * 1.08, w * 1.62, ink);
          text(icon, x, y, w * 0.84, col);
        }
      }
      map(527, 19, 130, true);
      rect(14, 15, 177, 45, ink);
      text(compass[v.d], 102, 38, 24, cyan);
      const tile = v.pos + dirs[v.d];
      const label = solid(v, tile)
        ? v.b.map[tile] === '#'
          ? 'Wall'
          : 'Gate ' + symbol(tile) + ' shut'
        : {
            '★': 'Star',
            '!': 'Switch',
            '◎': 'Mirror',
            '×': 'Door sealed',
            E: 'Exit',
            A: 'Gate A open',
            B: 'Gate B open',
          }[symbol(tile)] || 'Walk';
      rect(0, 427, 680, 57, ink);
      text('↶ Left', 85, 456, 25, white);
      text(label, 340, 456, 25, hues[j]);
      text('Right ↷', 587, 456, 25, white);
    }
    function gallery() {
      bg('#14132d');
      text('CABINET 100', 340, 44, 31, gold);
      for (let i = 0; i < 10; i++) {
        const x = 82 + (i % 5) * 129,
          y = 145 + Math.floor(i / 5) * 142;
        rect(x - 58, y - 63, 116, 125, '#343150');
        if (s.best[i]) {
          stamp(relics[i], x, y - 14, 60, hues[i]);
          text(floors[i].gift, x, y + 38, 21, white);
        } else text('?', x, y, 35, '#8581a5');
      }
      text(
        s.best.every(Boolean)
          ? 'All doors lit. The arcade is open.'
          : 'Tap a shelf slot to visit its floor.',
        340,
        417,
        24,
        white,
      );
    }
    function draw(act = 0) {
      if (v.won) s.best[j] = Math.min(v.cost, s.best[j] || 1000);
      const count = s.best.filter(Boolean).length;
      score(count, act);
      metrics(
        ['Floor', j + 1 + ' / 10'],
        ['Stars', v.b.stars.length - remaining(v) + '/' + v.b.stars.length],
        ['Steps', v.cost + ' / ' + par[j]],
        ['Gifts', count + '/10'],
      );
      for (const b of [left, walk, right, back, clue]) b.disabled = shelf || v.won;
      undoBtn.disabled = !s.logs[j].length || shelf;
      mapBtn.disabled = v.won || shelf;
      mapBtn.textContent = s.map && !shelf ? 'Hall' : 'Map';
      bag.textContent = shelf ? 'Return' : 'Shelf';
      if (shelf) gallery();
      else if (v.won) {
        bg('#161330');
        text(v.b.gift + ' recovered', 340, 58, 32, hues[j]);
        stamp(relics[j], 340, 214, 171, hues[j]);
        text(
          v.cost === par[j] ? '★ SHORTEST ROUTE' : 'Best ' + s.best[j] + ' steps · par ' + par[j],
          340,
          365,
          27,
          gold,
        );
        text(
          count === 10 ? 'Open Shelf for your collection' : 'Tap here for the next floor',
          340,
          426,
          24,
          white,
        );
      } else if (s.map) atlas();
      else scene();
      say(
        shelf
          ? 'The arcade keeps every gift you recover.'
          : v.b.title +
              ' · ' +
              (hint ||
                v.note ||
                'Facing ' +
                  compass[v.d] +
                  '. ' +
                  (remaining(v) ? 'Collect stars to open the exit.' : 'Find the green exit.')),
      );
    }
    function load(d) {
      s.page = j = (s.page + d + 10) % 10;
      v = replay(j, s.logs[j]);
      s.logs[j] = s.logs[j].slice(0, v.validLength);
      shelf = false;
      hint = '';
      nextCell = -1;
      draw();
    }
    function act(op) {
      if (shelf || v.won) return;
      hint = '';
      nextCell = -1;
      if (s.logs[j].length >= 900) {
        hint = 'Out of moves. Undo or retry.';
        draw();
        return;
      }
      if (move(v, op)) {
        s.logs[j] += op;
        scan(v);
        draw(1);
      } else draw();
    }
    function toggle() {
      shelf = false;
      s.map = !s.map;
      draw();
    }
    function show() {
      shelf = !shelf;
      draw();
    }
    function undo() {
      if (shelf) return;
      s.logs[j] = s.logs[j].slice(0, -1);
      load(0);
    }
    function reset() {
      s.logs[j] = '';
      load(0);
    }
    function suggest() {
      if (v.won || shelf) return;
      const path = guidePath(v);
      if (!path) {
        hint = 'No route from here. Undo to get back through the gate.';
        draw();
        return;
      }
      const d = Number(path[0]);
      nextCell = v.pos + dirs[d];
      hint =
        compass[d] +
        ' · ' +
        ['Walk ahead', 'Turn right', 'Step backward', 'Turn left'][(4 + d - v.d) % 4] +
        '. Shortest way out takes ' +
        path.length +
        (path.length === 1 ? ' more step.' : ' more steps.');
      draw();
    }
    c.onpointerdown = (e) => {
      const [x, y] = point(e);
      if (shelf) {
        const col = Math.floor((x - 17) / 129),
          row = Math.floor((y - 80) / 142);
        if (col >= 0 && col < 5 && row >= 0 && row < 2) load(row * 5 + col - j);
        else show();
        return;
      }
      if (v.won) {
        if (s.best.every(Boolean)) show();
        else load(1);
        return;
      }
      if (s.map) {
        const dx = Math.floor((x - 18) / 44) - (v.pos % 10),
          dy = Math.floor((y - 18) / 44) - Math.floor(v.pos / 10);
        if (Math.abs(dx) + Math.abs(dy) === 1) {
          const d = dirs.indexOf(dx + 10 * dy);
          const delta = (4 + d - v.d) % 4;
          if (delta === 1) act('R');
          if (delta === 3) act('L');
          act(delta === 2 ? 'B' : 'F');
        } else toggle();
        return;
      }
      if (x > 519 && y < 158) toggle();
      else act(x < 204 ? 'L' : x > 476 ? 'R' : 'F');
    };
    hotkeys({
      ArrowLeft: () => act('L'),
      ArrowRight: () => act('R'),
      ArrowUp: () => act('F'),
      ArrowDown: () => act('B'),
      a: () => act('L'),
      d: () => act('R'),
      w: () => act('F'),
      s: () => act('B'),
      m: toggle,
      u: undo,
      r: reset,
      h: suggest,
      g: show,
      n: () => load(1),
      p: () => load(-1),
    });
    guide(
      'Recover a gift from each of ten floors. Find the stars and walk into the green exit. Tap left or right to turn, center to walk, or use arrow keys. M opens a map of explored halls. Tap a neighboring square to walk. Switches reverse A and B gates. Mirrors warp you without turning. H offers a compass hint, U undoes, G opens the shelf. Turns cost nothing. Match par for gold.',
    );
    load(0);
  }
  if (typeof module !== 'undefined')
    module.exports = { hundred, floors, ray, par, start, replay, move, guidePath, solid, remaining };
  else root.Cabinets.games.hundred = hundred;
})(globalThis);
