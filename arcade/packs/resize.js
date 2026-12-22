(function (root) {
  'use strict';
  // The world is one continuous strip. Changing its line breaks leaves the walker in screen coordinates.
  const levels = [
    '...##....#..#.###..1.S..G##..32#...#',
    '3###..S.2#1#.#G.#..####.......##.##.',
    '.G2#.##.....###.###S.##.1.3.#.##..##',
    '......1#....S.#.#..#.#......G.2..#3#',
    '#.#..!.#3.S!..#G#.#.##..2#.!...###.1',
    'G...#.##..#..##S#!!#.###.#1.!3##2###',
    '#.#..##!#.#!#3!#!..1##S#!.##!G.##2##',
    '2#...#G##.#.##.3.!!.S#.!..##.#.#!1.!',
    'G2S..3.##!v...##v!#>#>.!!v^##>#.##1.',
    '#.#^#3#.S#!.<.#G!###1!##^.#2v##!#v##',
    '.G.S##>.!!#.#.#..###.##!!>#2>#3!.!1#',
    '1#...#..##!v..G#####S^!.#>#<#23#<<!.',
    '1v#!G#.##S#v.!#!..#.#<#3.###><.v#2..',
    '!#..1^#2>#.##!.##^.###3#v.S.v##!!.!G',
    '#..G.>.#^#..##3!#!#<<####.S...2..1#!',
    '..#.G#.#>#S.#2!#<.!..1#...####v<#!#3',
  ];
  const directions = ['l', 'u', 'r', 'd', '-', '+'];
  function initial(map) {
    const i = map.indexOf('S');
    return { x: i % 6, y: Math.floor(i / 6), w: 6, bits: 0 };
  }
  function move(map, state, d) {
    let { x, y, w, bits } = state;
    const old = map[y * w + x];
    if (d === '+' || d === '-') {
      if (old === '!') return null;
      w += d === '+' ? 1 : -1;
    } else {
      if ('^>v<'.includes(old) && '^>v<'.indexOf(old) !== 'urdl'.indexOf(d)) return null;
      if (d === 'l') x--;
      else if (d === 'r') x++;
      else if (d === 'u') y--;
      else if (d === 'd') y++;
      else return null;
    }
    if (w < 4 || w > 9 || x < 0 || x >= w || y < 0 || y * w + x >= map.length) return null;
    const tile = map[y * w + x];
    if (tile === '#' || (tile === 'G' && bits !== 7)) return null;
    if ('123'.includes(tile)) bits |= 1 << (Number(tile) - 1);
    return { x, y, w, bits };
  }
  function solve(map, s = initial(map), sizes = directions) {
    const queue = [[s, '']],
      seen = new Set();
    for (const [p, path] of queue) {
      const i = p.y * p.w + p.x,
        k = (p.w * map.length + i) * 8 + p.bits;
      if (seen.has(k)) continue;
      seen.add(k);
      if (map[i] === 'G') return path;
      for (const d of sizes) {
        const next = move(map, p, d);
        if (next) queue.push([next, path + d]);
      }
    }
    return null;
  }
  if (typeof module !== 'undefined') module.exports = { initial, move, solve, levels, resize };
  else root.Cabinets.games.resize = resize;
  function resize(u) {
    const { s, canvas, score, button, guide, metrics, say, hotkeys } = u;
    const { c, rect, line, dot, text, bg, point } = canvas('Folding grid with width handle', 572, 532);
    let map, p, history, par, won, hints, drag;
    const arrows = { l: '←', u: '↑', r: '→', d: '↓', '-': 'Narrow', '+': 'Widen' };
    const names = { l: 'Left', u: 'Up', d: 'Down', r: 'Right', '-': 'Narrow', '+': 'Widen' };
    guide(
      'Collect all three numbered files and reach the gold folder. Stretch or shrink the grid with the right handle, the width controls or + and −. The files wrap into new rows while you stay in the same spot. Pink pins block resizing. Arrow tiles restrict walking. Undo is free. Clear at par without hints for a perfect solve.',
    );
    const buttons = {};
    for (const d of ['l', 'u', 'd', 'r', '-', '+']) {
      const b = (buttons[d] = button(
        arrows[d],
        () => step(d),
        u.keys,
        d === '+' || d === '-' ? 'primary' : '',
      ));
      b.setAttribute('aria-label', names[d]);
    }
    const undo = button('Undo', back);
    button('Hint', () => {
      if (won) return;
      const path = solve(map, p);
      hints++;
      say(
        path
          ? 'Try ' + names[path[0]] + '. ' + path.length + ' moves from here.'
          : 'No route left here. Undo or retry.',
      );
    });
    button('Retry', () => load(s.room));
    const last = button('‹ Page', () => load(s.room - 1)),
      next = button('Next page ›', () => load(s.room + 1));
    function back() {
      if (history.length) {
        p = history.pop();
        update();
      }
    }
    hotkeys({
      ArrowLeft: () => step('l'),
      ArrowRight: () => step('r'),
      ArrowUp: () => step('u'),
      ArrowDown: () => step('d'),
      '-': () => step('-'),
      '=': () => step('+'),
      '+': () => step('+'),
      z: back,
    });
    function load(n) {
      s.room = n;
      map = levels[n];
      p = initial(map);
      history = [];
      par = solve(map).length;
      hints = 0;
      update();
      if (!n) say('Go left twice, then widen the grid. Find the other two files.');
      else if (n === 4) say('Pink pins anchor the page. Walk off them to resize.');
      else if (n === 8) say('Walk only in the marked direction on arrow tiles. Resizing still works.');
    }
    function step(d) {
      if (won) return false;
      const q = move(map, p, d);
      if (!q) {
        say('The grid would put you outside the path. Try a different square.');
        return false;
      }
      history.push(p);
      p = q;
      update();
      return true;
    }
    const tile = () => map[p.y * p.w + p.x];
    function update() {
      const count = history.length;
      won = tile() === 'G';
      let message =
        tile() === '!'
          ? 'Pinned. Walk to a different tile to resize.'
          : p.bits === 7
            ? 'Files complete. Find the gold folder.'
            : 'Keep the white cursor on the path.';
      if (won) {
        s.cleared = Math.max(s.cleared, s.room + 1);
        const perfect = count === par && !hints;
        if (perfect) s.perfect |= 1 << s.room;
        message =
          (perfect ? 'Perfect fit! ' : 'Page restored. ') +
          (s.room === 15 ? 'All pages complete. ' : '') +
          s.perfect.toString(2).replaceAll('0', '').length +
          ' / 16 perfect.';
      }
      for (const d of directions) buttons[d].disabled = won || !move(map, p, d);
      last.disabled = !s.room;
      next.disabled = s.room >= s.cleared || s.room === levels.length - 1;
      undo.disabled = !history.length;
      metrics(
        ['Page', s.room + 1 + ' / 16'],
        ['Width', p.w + ' cols'],
        ['Moves', count + ' · par ' + par],
      );
      say(message);
      score(s.cleared, won ? 1 : 0);
      draw();
    }
    const size = 50,
      left = 45,
      top = 59;
    const xy = (x, y) => [left + x * size + 25, top + y * size + 25];
    const fileColors = ['#84ebff', '#be94ff', '#86ffba'];
    function file(n, x, y, done) {
      const col = fileColors[n];
      rect(x - 13, y - 17, 26, 34, done ? '#363e5f' : col);
      rect(x + 5, y - 17, 8, 9, done ? '#505379' : '#fff');
      text(done ? '✓' : String(n + 1), x, y + 3, 23, done ? col : '#151831');
    }
    function draw() {
      bg('#11162d');
      const w = p.w * size,
        h = Math.ceil(map.length / p.w) * size;
      rect(left - 6, 9, w + 12, 43, '#40456d');
      for (let i = 0; i < 3; i++) file(i, left + 22 + i * 41, 30, !!(p.bits & (1 << i)));
      text(p.w + '×' + Math.ceil(map.length / p.w), left + w - 38, 31, 23);
      rect(left - 6, 52, w + 12, h + 13, '#343958');
      for (let i = 0; i < map.length; i++) {
        const [x, y] = xy(i % p.w, Math.floor(i / p.w)),
          v = map[i];
        rect(x - 24, y - 24, 48, 48, v === '#' ? '#131529' : '#242e50');
        if (v === '#') {
          for (let j = -1; j < 2; j++) line(x - 6 + j * 10, y + 9, x + 6 + j * 10, y - 9, '#242546', 4);
        } else if ('123'.includes(v)) file(+v - 1, x, y, !!(p.bits & (1 << (v - 1))));
        else if (v === 'G') {
          rect(x - 18, y - 10, 36, 25, '#f4b340');
          rect(x - 17, y - 16, 16, 10, '#f4b340');
          rect(x - 18, y - 5, 36, 20, '#ffe78b');
          text(p.bits === 7 ? '★' : '×', x, y + 4, 23, '#7d4211');
        } else if (v === '!') {
          dot(x, y, 16, '#e15c94');
          text('!', x, y, 24);
        } else if ('^>v<'.includes(v)) text('↑→↓←'['^>v<'.indexOf(v)], x, y, 32, '#ffe08c');
        else dot(x, y, 3, '#54628c');
      }
      const [x, y] = xy(p.x, p.y);
      for (const dx of [-1, 1])
        for (const dy of [-1, 1]) {
          const a = x + dx * 20,
            b = y + dy * 20;
          line(a, b, a - dx * 12, b, 'white', 5);
          line(a, b, a, b - dy * 12, 'white', 5);
        }
      if ('.S'.includes(tile())) {
        rect(x - 11, y - 10, 22, 20, 'white');
        rect(x - 7, y - 5, 14, 7, '#242e50');
      }
      rect(left + w + 8, top - 2, 10, h + 4, '#5f7399');
      const hy = top + h / 2;
      rect(left + w + 1, hy - 36, 40, 72, '#86eaff');
      text('↔', left + w + 21, hy, 30, '#101331');
    }
    c.onpointerdown = (e) => {
      const [x, y] = point(e);
      if (x > left + p.w * size - 6) {
        drag = { x, w: p.w };
        c.setPointerCapture(e.pointerId);
        return;
      }
      const [a, b] = xy(p.x, p.y),
        dx = x - a,
        dy = y - b;
      if (Math.hypot(dx, dy) > 24)
        step(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'r' : 'l') : dy > 0 ? 'd' : 'u');
    };
    c.onpointermove = (e) => {
      if (!drag) return;
      const goal = Math.min(9, Math.max(4, drag.w + Math.round((point(e)[0] - drag.x) / size)));
      while (p.w !== goal) if (!step(p.w < goal ? '+' : '-')) break;
    };
    c.onpointerup = c.onpointercancel = c.onlostpointercapture = () => (drag = null);
    load(s.room);
  }
})(globalThis);
