(function (root) {
  'use strict';
  // A number is a shrine. Ice continues a roll, glass falls away, a turntable spins the die.
  const maps = [
    ['First light', 'S.6./.#.2/..#./...E'],
    ['Long shadow', 'S...E/.#.6./2..#./.#...'],
    ['Footprints', '3...1/.##../.S.#./..5.E'],
    ['Broken arch', 'S.g.3/.#.../1.g.g/.#.#./..g.E'],
    ['The cistern', '1g..4/..##g/g.S.g/.#.../2g..E'],
    ['Glacier', 'Sii.1/.##i./3.i../i#.##/..i.E'],
    ['Winter road', '...#2S/5#i#i./.ii.g./g#i##i/.Ei..4'],
    ['Carousel', 'S..@3/.#.#./4.@.6/.#.#./@..E.'],
    ['Glass birds', '6.g.@./..##g3/.gS..#/.#g#../5.@.gE'],
    ['River wheel', '@.ii.5/3##i#./g.g@i./.#i##g/..S..E'],
    ['Thin air', 'Sg.1g./.##i#@/4..@g./.g##i./#.i.6E'],
    ['Mirror lake', '4i.@i6/.#g#i./g.S.g./i#.#g#/2g@.iE'],
    ['The long night', '1.g.3./.#@##i/g.Sii./.#..#g/5..g.E'],
    ['Last lantern', '2i.@g1/g#.#i./.gS.g./i#@##g/5.g.3E'],
  ];
  const dirs = 'urdl',
    arrows = ['↑', '→', '↓', '←'];
  function start(k) {
    const [name, raw] = maps[k],
      w = raw.indexOf('/'),
      tiles = raw.replaceAll('/', '');
    let need = 0;
    [...tiles].forEach((v, i) => {
      if (+v) need |= 1 << i;
    });
    return { name, w, tiles, need, broken: 0, pos: tiles.indexOf('S'), faces: [1, 2, 3] };
  }
  // Orientation is [top,north,east]. Opposite sides add to seven.
  function roll([t, n, e], d) {
    return [
      [7 - n, t, e],
      [7 - e, n, t],
      [n, 7 - t, e],
      [e, n, 7 - t],
    ][d];
  }
  function move(s, d) {
    let { pos, broken, faces, need } = s;
    const steps = [];
    do {
      const x = pos % s.w,
        next = pos + [-s.w, 1, s.w, -1][d],
        tile = s.tiles[next];
      if (
        !tile ||
        tile === '#' ||
        broken & (1 << next) ||
        (d === 1 && x === s.w - 1) ||
        (d === 3 && x === 0)
      )
        break;
      if (s.tiles[pos] === 'g') broken |= 1 << pos;
      pos = next;
      faces = roll(faces, d);
      if (tile === '@') faces = [faces[0], 7 - faces[2], faces[1]];
      if (+tile === faces[0]) need &= ~(1 << pos);
      steps.push({ ...s, pos, broken, faces, need });
    } while (s.tiles[pos] === 'i');
    return steps;
  }
  const win = (a) => a.tiles[a.pos] === 'E' && !a.need;
  function replay(k, log) {
    let a = start(k);
    for (const ch of log) {
      if (win(a)) break;
      a = move(a, dirs.indexOf(ch)).at(-1) || a;
    }
    return a;
  }
  const routes = [
    'rrrddd',
    'rrdrulddllrrurur',
    'druldlurdrlluuurrrdruddd',
    'rrrdrudldlllddrrrr',
    'lulurrrrddldlululudrdlddrrrr',
    'rrdlurdldlldrrr',
    'dlurdludrduulurdddlllluuuurrdl',
    'rrddrruulrddllllrrddr',
    'rrurulrlllldludrulddddrrrrr',
    'ulluudurlrlrlrrrdddd',
    'ddrrrlldluuurrrrrddldr',
    'uurrdlulrddlulllrrrlrllldddrrrr',
    'lluurrddrulrdldrdlllrruurdd',
    'uurllrddduddllurrrrrulurddddlr',
  ];
  const remaining = (a) => a.need.toString(2).split('1').length - 1;
  function pip({ s, score, canvas, button, say, metrics, guide, loop, hotkeys }) {
    const { c, point, dot, rect, bg, line, text } = canvas(
      'Roll the pilgrim die. Tap in any direction on the board or use the compass.',
      690,
      464,
    );
    const white = '#fff5d9',
      dark = '#211f38',
      gold = '#ffd76b',
      aqua = '#88ecfa',
      mint = '#99f6ae',
      purple = '#d49bfa',
      coral = '#ff9b74',
      grey = '#9da0c3';
    let k,
      a,
      log,
      anim = [],
      clock = 0,
      note = '',
      size,
      x0,
      y0;
    const xy = (pos) => [x0 + (pos % a.w) * size, y0 + Math.floor(pos / a.w) * size];
    const compass = [
      [569, 111],
      [637, 179],
      [569, 247],
      [501, 179],
    ];
    function die(x, y, n, b, col = white) {
      const r = b / 2;
      rect(x - r, y - r + 5, b, b, '#312335');
      rect(x - r, y - r, b, b, col);
      const p = b * 0.268;
      if (n % 2) dot(x, y, b * 0.085, dark);
      if (n > 1) for (const d of [-1, 1]) dot(x + d * p, y + d * p, b * 0.085, dark);
      if (n > 3) for (const d of [-1, 1]) dot(x + d * p, y - d * p, b * 0.085, dark);
      if (n === 6) for (const d of [-1, 1]) dot(x + d * p, y, b * 0.085, dark);
    }
    function paint() {
      bg('#1a162f');
      const state = anim[0] || a;
      size = Math.floor(426 / Math.max(a.w, a.tiles.length / a.w));
      x0 = 228 - (size * (a.w - 1)) / 2;
      y0 = 223 - (size * (a.tiles.length / a.w - 1)) / 2;
      for (let i = 0; i < a.tiles.length; i++) {
        const v = a.tiles[i],
          [x, y] = xy(i),
          r = size / 2 - 3;
        if (v === '#' || state.broken & (1 << i)) {
          if (v === 'g')
            for (let j = 0; j < 5; j++)
              dot(x + Math.sin(j * 13) * 22, y + Math.cos(j * 4) * 23, 3, '#fd977459');
          continue;
        }
        const hue =
          v === 'i'
            ? aqua
            : v === 'g'
              ? coral
              : v === '@'
                ? purple
                : v === 'E'
                  ? state.need
                    ? grey
                    : mint
                  : +v
                    ? state.need & (1 << i)
                      ? gold
                      : mint
                    : '#5d577e';
        rect(x - r, y - r + 6, r * 2, r * 2, '#0e0e21');
        rect(x - r, y - r, r * 2, r * 2, hue);
        rect(
          x - r + 4,
          y - r + 4,
          r * 2 - 8,
          r * 2 - 8,
          v === 'i' ? '#27546c' : v === 'g' ? '#653344' : '#353255',
        );
        if (+v) {
          if (state.need & (1 << i)) text(v, x, y, 38, hue);
          else text('✓', x, y, 37, hue);
        } else if (v === 'i') {
          for (let j = -1; j <= 1; j++) line(x + j * 12 - 6, y + 14, x + j * 12 + 6, y - 14, hue, 4);
        } else if (v === 'g') {
          line(x - 3, y - r, x + 8, y - 3, hue, 4);
          line(x + 8, y - 3, x - 10, y + 7, hue, 4);
          line(x - 10, y + 7, x - 2, y + r, hue, 4);
        } else if (v === '@') text('↻', x, y, 43, purple);
        else if (v === 'E') text('EXIT', x, y, 22, hue);
        else dot(x, y, 4, hue);
      }
      const [x, y] = xy(state.pos);
      die(x, y, state.faces[0], Math.floor(size * 0.66), gold);
      text('NEXT TOP', 569, 44, 25, white);
      for (let d = 0; d < 4; d++) {
        const [x, y] = compass[d],
          next = move(state, d).at(-1);
        if (next)
          die(x, y, next.faces[0], 53, +next.tiles[next.pos] && state.need !== next.need ? mint : white);
        else text('×', x, y, 30, grey);
      }
      die(569, 179, state.faces[0], 54, gold);
      const tile = state.tiles[state.pos];
      text(
        +tile
          ? 'Shrine ' + tile
          : tile === 'i'
            ? 'Ice'
            : tile === 'g'
              ? 'Glass'
              : tile === '@'
                ? 'Spin ↻'
                : tile === 'E'
                  ? 'Exit'
                  : tile === 'S'
                    ? 'Start'
                    : 'Stone',
        569,
        315,
        24,
        aqua,
      );
      text(remaining(state) + ' to light', 569, 359, 23, white);
      text(s.best[k] ? 'Best ' + s.best[k] : 'Par ' + routes[k].length, 569, 404, 23, gold);
    }
    function update(action = 0) {
      const won = win(a),
        par = routes[k].length;
      if (won && (!s.best[k] || s.best[k] > log.length)) s.best[k] = log.length;
      const wins = s.best.filter(Boolean).length;
      metrics([k + 1 + '/14', a.name], ['Moves', log.length], ['Par', par], ['Won', wins + '/14']);
      controls.forEach((b, d) => (b.disabled = won || log.length >= 250 || !move(a, d).length));
      undo.disabled = reset.disabled = !log.length;
      hint.disabled = won;
      const type = a.tiles[a.pos],
        left = remaining(a);
      say(
        won
          ? (log.length <= par
              ? 'Gold! Shortest path.'
              : 'Home! ' + (log.length - par) + ' moves over par.') + ' Try the next trail.'
          : log.length >= 250
            ? 'Trail full. Undo or retry.'
            : note ||
              (!left
                ? 'All lit! Roll to the green exit.'
                : +type && a.need & (1 << a.pos)
                  ? 'Need ' + type + ' on top. Loop around a corner to change the die.'
                  : type === 'E'
                    ? 'The exit opens after every shrine is lit.'
                    : k === 0 && !log.length
                      ? 'Roll right twice to land with 6 on top. Follow the compass.'
                      : k >= 7
                        ? 'Purple turns clockwise. Glass breaks behind you. Ice carries you onward.'
                        : k >= 5
                          ? 'Ice slides until stone or a wall. Match the top only where you stop.'
                          : k >= 3
                            ? 'Orange glass breaks as you leave. Save a way back.'
                            : 'Match the top to each shrine. Green on the compass lights a shrine.'),
      );
      paint();
      score(wins, action);
    }
    function go(d) {
      if (win(a) || log.length >= 250) return;
      const steps = move(a, d);
      if (!steps.length) return;
      note = '';
      anim = steps.slice(0, -1);
      clock = 0;
      if (steps.at(-1).need !== a.need)
        note = remaining(steps.at(-1))
          ? 'Shrine lit! ' + remaining(steps.at(-1)) + ' left.'
          : 'All lit! Roll to the green exit.';
      a = steps.at(-1);
      s.logs[k] = log += dirs[d];
      update(1);
    }
    function load() {
      k = s.page;
      log = s.logs[k];
      a = replay(k, log);
      anim = [];
      note = '';
      update();
    }
    function page(d) {
      s.page = (k + d + 14) % 14;
      load();
    }
    function back() {
      s.logs[k] = log.slice(0, -1);
      load();
    }
    function help() {
      if (win(a)) return;
      const r = routes[k];
      let i = 0;
      while (i < log.length && log[i] === r[i]) i++;
      note =
        i === log.length
          ? 'One shortest route goes ' + arrows[dirs.indexOf(r[i])] + ' next.'
          : 'For the guide route, undo ' +
            (log.length - i) +
            ' and go ' +
            arrows[dirs.indexOf(r[i])] +
            '. Other paths may work.';
      update();
    }
    const controls = arrows.map((v, d) => button(v, () => go(d)));
    const undo = button('Undo', back),
      reset = button('Retry', () => {
        s.logs[k] = '';
        load();
      }),
      hint = button('Hint', help);
    button('‹ Trail', () => page(-1));
    button('Trail ›', () => page(1));
    hotkeys({
      ArrowUp: () => go(0),
      ArrowRight: () => go(1),
      ArrowDown: () => go(2),
      ArrowLeft: () => go(3),
      z: back,
      h: help,
      '[': () => page(-1),
      ']': () => page(1),
    });
    c.onpointerdown = (e) => {
      const [x, y] = point(e);
      if (x >= 453) {
        const d = compass.findIndex(([u, v]) => Math.hypot(x - u, y - v) < 35);
        if (d >= 0) go(d);
        return;
      }
      const [u, v] = xy(a.pos),
        dx = x - u,
        dy = y - v;
      if (Math.max(Math.abs(dx), Math.abs(dy)) < size / 2) return;
      go(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 1 : 3) : dy > 0 ? 2 : 0);
    };
    guide(
      'Tap toward a square or use arrows. Match the top face to each number, then reach EXIT. The compass previews each landing. Opposite faces add to seven. Orange cracks break, cyan ice slides, purple rotates clockwise. Z undoes, H hints, [ and ] change trail.',
    );
    load();
    loop((dt) => {
      if (!anim.length) return;
      clock += dt;
      if (clock > 0.095) {
        clock = 0;
        anim.shift();
        paint();
      }
    });
  }
  if (typeof module !== 'undefined')
    module.exports = { pip, start, roll, move, replay, win, maps, routes };
  else root.Cabinets.games.pip = pip;
})(globalThis);
