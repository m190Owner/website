(function (root) {
  'use strict';
  const dirs = [-11, 1, 11, -1];
  // Each tilt slides to the next stop. A switch toggles all gates; a portal preserves direction.
  function slide(map, state, dir) {
    let { p, on } = state;
    const trail = [],
      seen = new Set();
    for (;;) {
      const next = p + dirs[dir],
        t = map[next];
      if (t === '#' || (t === '|' && !on)) return { p, on, trail };
      if (!t || seen.has(p + ':' + on)) return null;
      seen.add(p + ':' + on);
      p = next;
      trail.push(p);
      if (t === 'X') return { p, on, trail, dead: true };
      if (t === 'G') return { p, on, trail, won: true };
      if (t === '!') on = !on;
      if (t === 'O') {
        p = map.indexOf('O') === p ? map.lastIndexOf('O') : map.indexOf('O');
        trail.push(p);
      }
    }
  }
  const initial = (map) => ({ p: map.indexOf('S'), on: false });
  function solve(map, start = initial(map)) {
    const queue = [[start, []]],
      seen = new Set();
    for (const [s, path] of queue) {
      const k = s.p + ':' + s.on;
      if (seen.has(k)) continue;
      seen.add(k);
      for (let i = 0; i < 4; i++) {
        const move = slide(map, s, i);
        if (!move || move.dead || !move.trail.length) continue;
        const next = path.concat(i);
        if (move.won) return next;
        queue.push([move, next]);
      }
    }
    return null;
  }
  const rooms = [
    '##############...#...##.#......###.....#...###.G....####...S.#...##.......####.......#.############',
    '############....#....##...#....###.#....#..##..#...S.###...#.....##......#####....G.##.############',
    '############.#.......##.#...#...##...#.....###........###G..#...S##.###.#.#.##......##.############',
    '############....#..#.##.........##...#..G..##....#...####..##.#.###.......S.##....#....############',
    '############..#..#...##..#..#.#.##......#..##G#.#.#.#####...S#.####.....#...##.##......############',
    '#############.S..#...##.........##....#G...##..#.....###...#.....##..#......###..#.....############',
    '############.........##....#.#.G##....##...###.......###.###X#...##...#.S...##..XX.....############',
    '############..#.S...###....##.#.##....X..#.###..###...##..##..#..###G...##X.##....X....############',
    '#############S#......###...#..X.##....#..#.##...#.....##G...X.#..###...#..X.##.........############',
    '############.##.X..X###.....#...##........###.#......####..##X.G###.S...#..####...#..#.############',
    '############.#.X...#.##..##.#...###...#..####..X....####G........###SX..#...##.....#...############',
    '############.#G#...#.##.#..#.#..###X..S.#..###X.##..#.##........###.#......X##.......#.############',
    '############.|#..#..X##.G....##.##...#.X...##........###..#...!..##|..##SX..##..#......############',
    '#############.!.#....##.....|.#.##.#...#...##.#...#X..##.S.##.#..#####X.#...##.#.#XG|..############',
    '############.#..#..S####|X##.X#.##.......!###.....#.####|..###...####...#...##.X#..G...############',
    '############.S..#....##....#..####.##...##.##..X.!..#.##.#G#....###.....#.#X##|..#..|X.############',
    '############...#.....##S....#...##.X.#..#X####.....X..##.|.#.G.#.#####......##!...#|...############',
    '############.........##.X#.###.X##X.......!###......S.##.#....|#.##.....#...##G..|....#############',
    '############.O|##...O##.....X#X###.......#.##X.#..G...##.#...##..###S..#|..####.#!#....############',
    '############..##|#..####..#.O#####..G.|#..###...X.###.##.X#X.....##.....O.!.##....#.S..############',
    '############O..#....G##....|.##.##X.#.X..|.##....##...##...#..#.###.#..S.O..###..#..X.!############',
    '############.....#X#.##...#.....##X.S.|.#..##.#..OO.#.##...#XG|.###.........##..#.!....############',
    '#############......#.##|.#......##.#.#.X|OX##...#.G.####.....!.#X##O.#...#..##...S#....############',
    '############...X..X#.##.#....#.###..SO.....####|.X.O#.##.!.......##...#..#.|###....#G.#############',
  ];
  function tilt(u) {
    const { s, canvas, metrics, say, guide, button, score, hotkeys } = u;
    const { c, bg, rect, text, dot, line, point } = canvas('Rotating gravity puzzle', 660, 448);
    guide(
      'Swipe or use the arrows to slide until you hit a wall. Reach the gold star. Pink teeth reset the move. Cyan switches toggle striped gates. Purple portals preserve your direction. A perfect route earns three stars. Undo is free.',
    );
    let map,
      state,
      path,
      par,
      won,
      hints,
      animation = null,
      flash = 0;
    const undo = button('Undo', back);
    const prev = button('‹ Room', () => load(s.room - 1));
    const next = button('Next room ›', () => load(s.room + 1), u.keys, 'primary');
    function refresh() {
      metrics(
        ['Room', s.room + 1 + ' / ' + rooms.length],
        ['Moves', path.length + ' · par ' + par],
        ['Stars', s.stars.reduce((a, b) => a + b, 0) + ' / 72'],
      );
      undo.disabled = !path.length || won;
      prev.disabled = s.room === 0;
      next.disabled = s.room >= s.cleared || s.room === rooms.length - 1;
      score(s.cleared);
    }
    function load(n) {
      if (n < 0 || n >= rooms.length || n > s.cleared) return;
      s.room = n;
      map = rooms[n];
      state = initial(map);
      path = [];
      hints = 0;
      won = false;
      animation = null;
      flash = 0;
      par = solve(map).length;
      say(
        n < 6
          ? 'Find the shortest route to the star.'
          : n < 12
            ? 'Avoid the pink spikes.'
            : n < 18
              ? 'Cyan switches toggle the striped gates.'
              : 'Purple portals keep your momentum.',
      );
      refresh();
    }
    function back() {
      if (!path.length || won) return;
      animation = null;
      state = path.pop();
      say('Move undone.');
      refresh();
    }
    const names = ['Up', 'Right', 'Down', 'Left'];
    function move(dir) {
      if (won) return;
      const out = slide(map, state, dir);
      if (!out || !out.trail.length) {
        say('Blocked. Try another direction.');
        return;
      }
      if (out.dead) {
        flash = 0.35;
        say('Spikes! Your robot rewound the impact.');
        return;
      }
      animation = { steps: [state.p, ...out.trail], t: 0 };
      path.push({ p: state.p, on: state.on });
      state = out;
      if (out.won) {
        won = true;
        s.cleared = Math.max(s.cleared, s.room + 1);
        const stars = Math.max(1, 3 - Math.ceil((path.length - par) / 2) - (hints ? 1 : 0));
        s.stars[s.room] = Math.max(s.stars[s.room], stars);
        say(
          '★'.repeat(stars) +
            '  ' +
            (s.room === rooms.length - 1
              ? 'All rooms clear!'
              : 'Room cleared in ' + path.length + ' moves.'),
        );
      } else
        say(
          names[dir] +
            ' · ' +
            (map.includes('|') ? 'Gates ' + (state.on ? 'open' : 'closed') : 'Gravity shifted.'),
        );
      refresh();
    }
    const arrows = ['↑', '→', '↓', '←'];
    for (const d of [3, 0, 2, 1]) {
      button(arrows[d], () => move(d)).setAttribute('aria-label', names[d]);
      hotkeys({ ['Arrow' + names[d]]: () => move(d) });
    }
    button('Hint', () => {
      if (won) return;
      const solution = solve(map, state);
      hints++;
      say(
        solution
          ? 'Try ' + names[solution[0]] + '. A hint costs one star on this attempt.'
          : 'No path from here. Undo or retry.',
      );
    });
    button('Retry', () => load(s.room));
    hotkeys({ z: back, r: () => load(s.room) });
    let from;
    c.onpointerdown = (e) => {
      c.setPointerCapture(e.pointerId);
      from = point(e);
    };
    c.onpointerup = (e) => {
      if (!from) return;
      const [x, y] = point(e),
        dx = x - from[0],
        dy = y - from[1];
      from = null;
      if (Math.hypot(dx, dy) < 16) return;
      move(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 1 : 3) : dy > 0 ? 2 : 0);
    };
    const pos = (p) => [80 + (p % 11) * 50, 24 + Math.floor(p / 11) * 50];
    load(s.room);
    u.loop((dt, t) => {
      bg(flash > 0 ? '#4f213d' : '#10162a');
      flash -= dt;
      for (let i = 0; i < map.length; i++) {
        const [x, y] = pos(i),
          v = map[i];
        rect(x - 24, y - 24, 48, 48, '#1a2540');
        if (v === '#') {
          rect(x - 24, y - 24, 48, 48, '#344b6b');
          rect(x - 23, y - 23, 46, 5, '#577593');
          rect(x - 21, y + 16, 42, 5, '#263552');
          rect(x - 14, y - 10, 6, 6, '#21304b');
        }
        if (v === 'G') {
          dot(x, y, 21 + 2 * Math.sin(t / 240), '#ffcc592e');
          text('★', x, y, 35, '#ffd36d');
        }
        if (v === 'X')
          for (let j = -1; j <= 1; j++) {
            line(x + j * 14 - 6, y + 12, x + j * 14, y - 10, '#ff668b', 5);
            line(x + j * 14 + 6, y + 12, x + j * 14, y - 10, '#ff668b', 5);
          }
        if (v === '!') {
          dot(x, y, 16, '#1e6b80');
          text('◆', x, y, 22, '#92fff9');
        }
        if (v === '|')
          for (let j = -1; j <= 1; j++)
            rect(x - 17, y - 16 + j * 12 + 12, 34, 7, state.on ? '#285767' : '#62e3fb');
        if (v === 'O') {
          dot(x, y, 21, '#ae83f9');
          dot(x, y, 16, '#43286b');
          dot(x, y, 8 + 2 * Math.sin(t / 160), '#111632');
        }
      }
      let [x, y] = pos(state.p);
      if (animation) {
        const a = animation;
        a.t += dt * 26;
        const i = Math.floor(a.t);
        if (i >= a.steps.length - 1) animation = null;
        else {
          const [px, py] = pos(a.steps[i]),
            [nx, ny] = pos(a.steps[i + 1]),
            f = Math.hypot(nx - px, ny - py) > 55 ? 0 : a.t - i;
          x = px + (nx - px) * f;
          y = py + (ny - py) * f;
        }
      }
      rect(x - 17, y - 16, 34, 32, won ? '#ffdd7a' : '#99fff7');
      rect(x - 14, y - 10, 28, 17, '#16394e');
      for (const k of [-1, 1]) {
        rect(x + k * 7 - 2, y - 5, 4, 7, 'white');
        rect(x + k * 9 - 4, y + 16, 8, 4, '#5898af');
      }
    });
  }
  const api = { rooms, slide, initial, solve, tilt };
  if (typeof module !== 'undefined') module.exports = api;
  else root.Cabinets.games.tilt = tilt;
})(globalThis);
