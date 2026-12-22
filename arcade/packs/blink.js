(function (root) {
  'use strict';
  const init = { at: 0, face: 1, lights: 0 };
  const rays = [-7, 1, 7, -1];
  function layout(seed, number) {
    const tiles = Array(49).fill('.');
    function pick() {
      for (;;) {
        seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
        const i = 1 + Math.floor((seed * 47) / 4294967296);
        if (tiles[i] === '.') return i;
      }
    }
    tiles[48] = 'X';
    for (let j = 0; j < 9; j++) tiles[pick()] = '#';
    for (let j = 0; j < number; j++) tiles[pick()] = '*';
    for (let j = 0; j < 4; j++) tiles[pick()] = '!';
    return tiles;
  }
  function next(b, p, turn) {
    const face = (p.face + turn + 4) % 4,
      i = p.at + rays[face];
    if (i < 0 || i > 48 || Math.abs((i % 7) - (p.at % 7)) > 1 || b[i] === '#') return null;
    const light = b[i] === '*' ? 1 << b.slice(0, i).filter((v) => v === '*').length : 0;
    return { at: i, face, lights: p.lights | light };
  }
  function end(b, p) {
    if (b[p.at] === '!') return -1;
    if (b[p.at] !== 'X') return 0;
    return p.lights === (1 << b.filter((v) => v === '*').length) - 1 ? 1 : -1;
  }
  function solve(b, start = init) {
    const q = [[start, []]],
      seen = new Set();
    for (let i = 0; i < q.length; i++) {
      const [p, path] = q[i],
        key = (p.at * 4 + p.face) * 16 + p.lights;
      if (seen.has(key)) continue;
      seen.add(key);
      if (end(b, p) > 0) return path;
      if (end(b, p) < 0) continue;
      for (const t of [0, -1, 1]) {
        const n = next(b, p, t);
        if (n) q.push([n, path.concat(t)]);
      }
    }
    return null;
  }

  const seeds = [3, 1, 12, 6, 17, 30, 24, 16, 13, 42, 22, 1];
  const design = (n) => layout(seeds[n] * 477, 1 + Math.floor(n / 3));
  const titles = [
    'Basement',
    'Red hall',
    'Nursery',
    'The tunnel',
    'Break room',
    'Machine room',
    'Cold store',
    'Lantern lab',
    'The stair',
    'Last shift',
    'Sunless hall',
    'Daybreak',
  ];
  function restore(b, history) {
    let p = init;
    for (const c of history) {
      if (end(b, p) !== 0) return null;
      p = next(b, p, 'LFR'.indexOf(c) - 1);
      if (!p) return null;
    }
    return p;
  }
  // Browser tab switches often emit both blur and visibilitychange in one trip.
  function watcher(act) {
    let away = false;
    return (lost) => {
      if (lost && !away) act();
      away = lost;
    };
  }
  function blink(u) {
    const { s, canvas, button, metrics, say, guide, loop, hotkeys, score } = u;
    const { rect, dot, line, text, point, c } = canvas(
      'Surveillance monitor. Lead a shadow through every lantern to the exit. The creature only moves when you look away.',
      760,
      458,
    );
    let board,
      p,
      par,
      turn = 0,
      shutter = 0;
    const dark = '#0d161a',
      green = '#93f4b5',
      red = '#ff6d82',
      gold = '#ffda81',
      white = '#e2f1df';
    function load() {
      board = design(s.room);
      p = restore(board, s.history);
      if (!p) {
        p = init;
        s.history = '';
      }
      par = solve(board).length;
      turn = 0;
      shutter = 0;
      update();
      if (end(board, p)) report();
      else
        say('Face the creature toward a lantern, then blink. The pink outline previews its next step.');
    }
    function select(d) {
      if (end(board, p)) return;
      turn = d;
      update();
      say(
        next(board, p, turn)
          ? 'Ready. Blink or leave the tab to move one step.'
          : 'A wall blocks that direction. Pick a different turn.',
      );
    }
    function report() {
      const done = end(board, p);
      if (done < 0)
        say(
          board[p.at] === '!'
            ? 'The red eye caught your shadow. Undo the last blink.'
            : 'The exit shut. Relight every lantern before you leave. Undo to continue.',
        );
      else if (done > 0)
        say(
          'Escaped in ' +
            s.history.length +
            ' blinks. ' +
            (s.history.length === par ? 'Perfect watch!' : 'Par is ' + par + '.'),
        );
      else if (!solve(board, p)) say('No way out from here. Undo a blink.');
      else
        say(
          'The shadow faces ' + ['north', 'east', 'south', 'west'][p.face] + '. Choose the next turn.',
        );
    }
    function advance() {
      if (end(board, p)) return;
      if (s.history.length >= 250) return say('The tape is full. Undo a step or rewind the room.');
      const q = next(board, p, turn);
      shutter = 0.33;
      if (!q) return say('Blocked. Signal a left or right turn before blinking again.');
      const lit = q.lights !== p.lights;
      p = q;
      s.history += 'LFR'[turn + 1];
      turn = 0;
      update();
      if (lit && solve(board, p))
        say('Lantern secured. Now facing ' + ['north', 'east', 'south', 'west'][p.face] + '.');
      else report();
    }
    const turns = ['↶ Left', 'Straight', 'Right ↷'].map((label, i) =>
      button(label, () => select(i - 1)),
    );
    const close = button('Blink · Space', advance);
    const undo = button('Undo blink', () => {
      s.history = s.history.slice(0, -1);
      load();
      report();
    });
    const rewind = button('Rewind room', () => {
      s.history = '';
      load();
    });
    const hint = button('Hint', () => {
      const route = solve(board, p);
      if (!route) return say('Dead end. Undo the last blink.');
      select(route[0]);
      say(
        ['Left', 'Straight', 'Right'][route[0] + 1] +
          ' signal set. ' +
          route.length +
          ' blinks to freedom.',
      );
    });
    const prev = button('‹ Watch', () => {
      s.room--;
      s.history = '';
      load();
    });
    const nextRoom = button('Next watch ›', () => {
      s.room++;
      s.history = '';
      load();
    });
    function update() {
      const state = end(board, p);
      if (state === 1) {
        s.cleared = Math.max(s.cleared, s.room + 1);
        if (s.history.length === par) s.gold |= 1 << s.room;
      }
      metrics(
        ['Watch', s.room + 1 + ' / 12'],
        ['Blinks', s.history.length],
        ['Par', par],
        [
          'Lights',
          p.lights.toString(2).split('1').length - 1 + ' / ' + board.filter((v) => v === '*').length,
        ],
      );
      turns.forEach((b, i) => {
        b.disabled = !!state;
        b.setAttribute('aria-pressed', turn === i - 1);
      });
      close.disabled = hint.disabled = !!state;
      undo.disabled = rewind.disabled = !s.history;
      prev.disabled = !s.room;
      nextRoom.disabled = s.room === 11 || s.room >= s.cleared;
      score(s.cleared);
    }
    const watch = watcher(advance);
    window.addEventListener('blur', () => watch(true));
    window.addEventListener('focus', () => {
      if (!document.hidden) watch(false);
    });
    document.addEventListener('visibilitychange', () => watch(document.hidden || !document.hasFocus()));
    hotkeys({
      ArrowLeft: () => select(-1),
      ArrowRight: () => select(1),
      ArrowUp: () => select(0),
      ' ': advance,
      z: () => undo.click(),
    });
    const center = (i) => [40 + (i % 7) * 63, 40 + Math.floor(i / 7) * 63];
    c.onpointerdown = (e) => {
      const [x, y] = point(e);
      for (const d of [-1, 0, 1]) {
        const q = next(board, p, d);
        if (!q) continue;
        const [a, b] = center(q.at);
        if (Math.abs(x - a) < 30 && Math.abs(y - b) < 30) {
          select(d);
          return;
        }
      }
      if (x > 455) advance();
    };
    function shadow(x, y, k, t) {
      for (let i = -9; i <= 9; i++) {
        const y0 = -9 + Math.abs(i) * 0.5;
        rect(
          x + i * k,
          y + y0 * k,
          k + 1,
          (17 + 2 * Math.sin(i * 2 + t * 4) - Math.abs(i) * 0.4) * k,
          '#06080e',
        );
      }
      for (const side of [-1, 1]) {
        line(x + 4 * k * side, y - 6 * k, x + 8 * k * side, y - 13 * k, '#06080e', k * 3);
        dot(x + 4 * side * k, y - 2 * k, 1.9 * k, white);
        dot(x + 4 * side * k + Math.sin(t) * k, y - 2 * k, k, '#413249');
      }
    }
    function draw(dt, t) {
      rect(0, 0, 760, 458, dark);
      const state = end(board, p),
        q = state ? null : next(board, p, turn);
      let j = 0;
      for (let i = 0; i < 49; i++) {
        const [x, y] = center(i),
          v = board[i],
          near = q?.at === i;
        rect(x - 30, y - 30, 60, 60, near ? red : '#1c3433');
        rect(x - 27, y - 27, 54, 54, v === '#' ? '#385151' : '#132926');
        if (v === '#')
          for (let k = 0; k < 5; k++)
            line(x - 23, y - 20 + 10 * k, x + 23, y - 20 + 10 * k, '#27413f', 4);
        if (v === '*') {
          const lit = p.lights & (1 << j++);
          dot(x, y, 20, lit ? '#203e39' : '#725929');
          dot(x, y, 11, lit ? green : gold);
          text(lit ? '✓' : '✦', x, y, 21, dark);
        }
        if (v === '!') {
          dot(x, y, 16, red);
          dot(x, y, 11, dark);
          dot(x, y, 6, red);
        }
        if (v === 'X') text('EXIT', x, y, 19, green);
        if (i === p.at) {
          shadow(x, y, 1.85, t);
          text(
            ['↑', '→', '↓', '←'][p.face],
            x + [0, 21, 0, -21][p.face],
            y + [-19, 0, 20, 0][p.face],
            20,
            gold,
          );
        }
      }
      rect(468, 11, 280, 436, '#142326');
      text('CAM ' + String(s.room + 1).padStart(2, '0') + '  /  ' + titles[s.room], 608, 43, 18, green);
      for (let i = 0; i < 6; i++) rect(487, 74 + i * 36, 242, 1, '#324441');
      shadow(609, 197, 7.5, t);
      text(
        state ? (state === 1 ? 'SAFE' : 'CAUGHT') : q ? 'BLINK' : 'BLOCKED',
        608,
        316,
        28,
        state < 0 || (!q && !state) ? red : white,
      );
      text('● LIGHT    ◎ DANGER', 608, 374, 18, gold);
      text(
        ['NORTH', 'EAST', 'SOUTH', 'WEST'][p.face] + '  /  ' + ['LEFT', 'AHEAD', 'RIGHT'][turn + 1],
        608,
        416,
        19,
        green,
      );
      for (let i = 0; i < 458; i += 4) rect(0, i, 760, 1, '#0002');
      if (shutter > 0) {
        shutter = Math.max(0, shutter - dt);
        for (const y of [0, 458 - shutter * 695]) rect(0, y, 760, shutter * 695, '#030508');
      }
    }
    guide(
      'Your shadow moves once whenever this game loses focus. Blink with Space or tap the monitor instead. Set a turn relative to the arrow, or tap an adjacent square. Signal resets to straight after each move. Collect every gold light, avoid red eyes and reach EXIT. You cannot turn around on the spot. Z undoes a blink. Uses window focus only. No camera or eye tracking.',
    );
    load();
    loop((dt, t) => draw(dt, t / 1000));
  }
  if (typeof module !== 'undefined')
    module.exports = { blink, watcher, design, init, solve, next, end, restore };
  else root.Cabinets.games.blink = blink;
})(globalThis);
