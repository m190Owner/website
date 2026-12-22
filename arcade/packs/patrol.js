(function (root) {
  'use strict';
  const orders = 'FLRP';
  const arrows = '↑→↓←';
  const delta = [-7, 1, 7, -1];
  function board([name, map, starts, limit]) {
    const tiles = [...map.replaceAll('/', '')],
      lights = tiles.flatMap((v, i) => (v === 'o' ? [i] : []));
    return { name, tiles, starts, limit, lights };
  }
  function create(b) {
    return { bots: b.starts.map(([pos, d]) => ({ pos, d })), lit: 0, beat: 0, won: false };
  }
  function step(b, state, op) {
    const bots = state.bots.map((robot) => ({ ...robot }));
    let lit = state.lit;
    for (const r of bots) {
      if (op === 'P') {
        const i = b.lights.indexOf(r.pos);
        if (i >= 0) lit |= 1 << i;
      } else if (op === 'F') {
        const p = r.pos + delta[r.d];
        if (b.tiles[p] && b.tiles[p] !== '#' && Math.abs((p % 7) - (r.pos % 7)) <= 1) {
          r.pos = p;
          if (b.tiles[p] === '>') r.d = (r.d + 1) % 4;
          if (b.tiles[p] === '<') r.d = (r.d + 3) % 4;
        }
      } else r.d = (r.d + (op === 'R' ? 1 : 3)) % 4;
    }
    return { bots, lit, beat: state.beat + 1, won: lit === (1 << b.lights.length) - 1 };
  }
  function run(b, code) {
    const seen = new Set(),
      frames = [create(b)];
    let reason = 'empty';
    if (code)
      while (true) {
        const v = frames.at(-1);
        if (v.won) {
          reason = 'won';
          break;
        }
        if (v.beat === 96) {
          reason = 'timeout';
          break;
        }
        const pc = v.beat % code.length;
        const key = [pc, v.lit, ...v.bots.map((r) => 4 * r.pos + r.d)].join(':');
        if (seen.has(key)) {
          reason = 'loop';
          break;
        }
        seen.add(key);
        frames.push(step(b, v, code[pc]));
      }
    return { reason, frames };
  }
  const boards = [
    ['Footprints', '#######/#######/.o.o.o./#######/#######', [[14, 1]], 3, 'FP'],
    ['Stoop', '#######/#o.o###/#.#.###/#o.o###/#######', [[8, 1]], 5, 'PFFR'],
    ['Mill', '>..o..>/.#####./o#####o/.#####./>..o..>', [[0, 1]], 3, 'FP'],
    [
      'Fishhook',
      '#..#o../.#..##./.o.>.o./..##.#./..o#..#',
      [
        [16, 0],
        [18, 2],
      ],
      5,
      'LFPF',
    ],
    [
      'Polar twins',
      '...#.../.o.#.o./...#.../.o.#.o./...#...',
      [
        [0, 1],
        [34, 3],
      ],
      6,
      'FRFPF',
    ],
    ['Fold', '#######/..>..o./.#.#.#./o...<../#######', [[7, 1]], 6, 'FPFLF'],
    [
      'Pincers',
      'o..##.o/.#<..#./.o.#.o./.#..>#./o.##..o',
      [
        [0, 1],
        [34, 3],
      ],
      7,
      'LFFLPF',
    ],
    [
      'Pearls',
      '.o<..#./.##o.#o/.>...<./o#.o##./.#..>o.',
      [
        [0, 2],
        [34, 0],
      ],
      7,
      'LFLFPF',
    ],
    ['Crater', '#######/.o...o./.#####./.o...o./#######', [[8, 1]], 8, 'PFFFFLF'],
    [
      'Ladder',
      '..o.#../..#...o/o...#../..#...o/..o.#..',
      [
        [0, 1],
        [34, 3],
      ],
      8,
      'RFPFPFF',
    ],
    [
      'Flag',
      'o#..o.#/.#.>#.o/..o.o../o.#<.#./#.o..#o',
      [
        [14, 1],
        [20, 3],
        [3, 2],
      ],
      8,
      'RFRPFLF',
    ],
    [
      'Lily pads',
      'o.>.#o./..#..../.#.o.#./....#../.o#.<.o',
      [
        [8, 1],
        [26, 3],
      ],
      9,
      'FLFPLFRF',
    ],
  ].map((row) => ({ ...board(row), solution: row[4] }));
  function patrol({ s, canvas, button, metrics, say, guide, score, hotkeys, loop }) {
    const { c, point, rect, dot, line, text, bg } = canvas(
      'Robot yard with editable repeating punchcard above it',
      616,
      536,
    );
    const mint = '#96f7b1',
      gold = '#ffcb6c',
      white = '#fff5dd',
      dark = '#121b32',
      cyan = '#73e8ff',
      pink = '#ff83ac';
    let b,
      code,
      ip,
      track,
      t,
      playing = false,
      elapsed = 0,
      msg = '',
      ghost = 0;
    const faces = ['↑', '↶', '↷', '✦'],
      labels = ['F · Walk', 'L · Left', 'R · Right', 'P · Pulse'];
    labels.forEach((label, i) => button(label, () => write(orders[i])));
    const go = button('Run', toggle),
      single = button('Step', next),
      back = button('Back', previous),
      recall = button('Best card', best),
      remove = button('Delete', erase),
      clear = button('Clear', reset),
      slow = button('Speed', speed);
    button('Clue', hint);
    button('‹ Yard', () => load(-1));
    button('Yard ›', () => load(1));
    function center(i) {
      return 308 + (i - (b.limit - 1) / 2) * 65;
    }
    function pos(cell) {
      return [77 + (cell % 7) * 77, 155 + Math.floor(cell / 7) * 73];
    }
    function render(action = 0) {
      const v = track.frames[t],
        done = v.won,
        end = t === track.frames.length - 1;
      if (done && (!s.best[s.page] || code.length < s.best[s.page].length)) s.best[s.page] = code;
      back.disabled = !t;
      recall.disabled = !s.best[s.page];
      const count = s.best.filter(Boolean).length;
      score(count, action);
      metrics(
        ['Yard', s.page + 1 + ' · ' + b.name],
        ['Lit', v.lit.toString(2).split('1').length - 1 + '/' + b.lights.length],
        ['Best / Par', (s.best[s.page].length || '–') + ' / ' + b.solution.length],
        ['Cleared', count + '/12'],
      );
      go.textContent = playing ? 'Pause' : end && code ? 'Replay' : t ? 'Resume' : 'Run';
      go.disabled = single.disabled = clear.disabled = remove.disabled = !code;
      slow.textContent = s.fast ? 'Fast' : 'Slow';
      bg('#101b2d');
      for (let i = 0; i < b.limit; i++) {
        const x = center(i),
          selected = ip === i,
          now = code && !end && i === t % code.length;
        rect(x - 29, 13, 58, 66, selected ? gold : now ? cyan : '#46617b');
        rect(x - 25, 17, 50, 58, dark);
        text(code[i] ? faces[orders.indexOf(code[i])] : '·', x, 38, 31, code[i] === 'P' ? mint : white);
        text(code[i] || i + 1, x, 64, 16, selected ? gold : cyan);
        if (now) rect(x - 16, 83, 32, 5, cyan);
      }
      text('BEAT ' + t + ' / 96', 42, 104, 20, cyan, 'left');
      text(
        end && code ? (done ? 'ALL LIT' : 'HALTED') : playing ? 'RUNNING' : t ? 'PAUSED' : 'EDIT CARD',
        572,
        104,
        20,
        done ? mint : gold,
        'right',
      );
      for (let i = 0; i < 35; i++) {
        const [x, y] = pos(i),
          tile = b.tiles[i],
          idx = b.lights.indexOf(i),
          active = idx >= 0 && (v.lit >> idx) & 1;
        rect(x - 36, y - 34, 72, 68, tile === '#' ? '#253044' : '#243e53');
        if (tile === '#') {
          for (let j = 0; j < 3; j++) {
            rect(x - 33, y - 31 + j * 21, 66, 18, '#35425a');
            rect(x + (j % 2 ? 10 : -10), y - 31 + j * 21, 4, 18, '#253044');
          }
        } else if (idx >= 0) {
          dot(x, y, 32, active ? mint : gold);
          dot(x, y, 27, active ? '#22704c' : '#574331');
          text(active ? '✓' : '✦', x, y, 36, active ? mint : gold);
        } else if (tile !== '.') {
          text(tile === '>' ? '↷' : '↶', x, y, 43, pink);
        } else dot(x, y, 3, '#5c7e91');
      }
      const colors = [cyan, pink, '#d4afff'];
      for (let j = 0; j < v.bots.length; j++) {
        for (let h = Math.max(1, t - 5); h <= t; h++) {
          const [x, y] = pos(track.frames[h - 1].bots[j].pos),
            [u, w] = pos(track.frames[h].bots[j].pos);
          line(x, y, u, w, colors[j] + '77', 5);
        }
      }
      v.bots.forEach(({ pos: k, d }, i) => {
        const same = v.bots.filter((r) => r.pos === k),
          small = same.length > 1;
        let [x, y] = pos(k);
        if (small) {
          x += 24 * (same.indexOf(v.bots[i]) - (same.length - 1) / 2);
          y += i % 2 ? 12 : -10;
        }
        const r = small ? 12 : 19;
        rect(x - r - 2, y - r + 3, r * 2 + 4, r * 2 + 3, dark);
        rect(x - r, y - r, 2 * r, 2 * r, colors[i]);
        rect(x - r + 3, y - r + 3, 2 * r - 6, 4, white);
        text(arrows[d], x, y + 2, small ? 21 : 32, dark);
      });
      rect(0, 488, 616, 48, '#0b1225');
      const result = done
        ? code.length === b.solution.length
          ? '★ Shortest program'
          : 'Cleared · par is ' + b.solution.length
        : end && code
          ? track.reason === 'loop'
            ? 'Cycle repeats · edit the card'
            : 'Out of time · edit the card'
          : code
            ? 'Next · ' + labels[orders.indexOf(code[t % code.length])]
            : s.page === 0
              ? 'Add Walk, then Pulse'
              : 'Write your repeating card';
      text(result, 308, 513, 23, done ? mint : gold);
      say(
        msg ||
          (done
            ? 'All lamps on. Shortest programs found · ' +
              s.best.filter((x, i) => x.length === boards[i].solution.length).length
            : end && code
              ? 'Use Step to replay slowly. Tap a card slot to replace it.'
              : s.page === 0
                ? 'Walk moves one square. Pulse lights the lamp under the robot. Your instructions repeat.'
                : 'The robots share a program. Walls stop a walk. Pink arrows turn robots on entry.'),
      );
    }
    function rewind() {
      playing = false;
      elapsed = t = 0;
      track = run(b, code);
      s.cards[s.page] = code;
      msg = '';
    }
    function load(change) {
      s.page = (s.page + change + 12) % 12;
      b = boards[s.page];
      code = s.cards[s.page];
      ip = code.length;
      ghost = 0;
      rewind();
      render();
    }
    function write(op) {
      if (code.length === b.limit && ip === b.limit) {
        msg = 'Card full. Tap an instruction to replace it.';
        render();
        return;
      }
      code = code.slice(0, ip) + op + code.slice(ip + 1);
      ip++;
      rewind();
      render(1);
    }
    function erase() {
      if (!code) return;
      const i = ip >= code.length ? code.length - 1 : ip;
      code = code.slice(0, i) + code.slice(i + 1);
      ip = i;
      rewind();
      render();
    }
    function reset() {
      ip = 0;
      code = '';
      rewind();
      render();
    }
    function seek(i) {
      playing = false;
      ip = Math.max(0, Math.min(i, code.length, b.limit - 1));
      msg =
        ip === code.length
          ? 'Append an instruction.'
          : 'Replace instruction ' + (ip + 1) + ' or delete it.';
      render();
    }
    function toggle() {
      if (!code) return;
      if (t === track.frames.length - 1) t = 0;
      msg = '';
      playing = !playing;
      elapsed = 0;
      render();
    }
    function tick() {
      msg = '';
      t++;
      if (t === track.frames.length - 1) playing = false;
      render();
    }
    function next() {
      if (!code) return;
      playing = false;
      if (t === track.frames.length - 1) t = 0;
      tick();
    }
    function previous() {
      playing = false;
      t = Math.max(0, t - 1);
      msg = '';
      render();
    }
    function best() {
      if (!s.best[s.page]) return;
      code = s.best[s.page];
      ip = code.length;
      rewind();
      render();
    }
    function speed() {
      s.fast = !s.fast;
      render();
    }
    function hint() {
      playing = false;
      ghost = 1 + (ghost % b.solution.length);
      msg =
        'One shortest card begins with ' +
        [...b.solution.slice(0, ghost)].join(' · ') +
        '. Press Clue for another slot.';
      render();
    }
    loop((dt) => {
      if (!playing) return;
      elapsed += dt;
      const pace = s.fast ? 0.1 : 0.43;
      while (playing && elapsed >= pace) {
        elapsed -= pace;
        tick();
      }
    });
    c.onpointerdown = (e) => {
      const [x, y] = point(e);
      if (y < 90) seek(Math.round((x - center(0)) / 65));
      else if (y > 486) toggle();
      else {
        const k = Math.round((x - 77) / 77) + 7 * Math.round((y - 155) / 73);
        const tile = b.tiles[k];
        msg =
          tile === 'o'
            ? 'Gold lamp. Pulse while standing here to light it.'
            : tile === '>'
              ? 'Turn right on entry.'
              : tile === '<'
                ? 'Turn left on entry.'
                : tile === '#'
                  ? 'A walk into a wall uses a beat without moving.'
                  : 'Floor. Robots can share it.';
        render();
      }
    };
    hotkeys({
      f: () => write('F'),
      l: () => write('L'),
      r: () => write('R'),
      p: () => write('P'),
      x: toggle,
      ' ': toggle,
      s: next,
      z: previous,
      g: best,
      h: hint,
      v: speed,
      n: () => load(1),
      b: () => load(-1),
      Backspace: erase,
      Delete: erase,
      c: reset,
      ArrowLeft: () => seek(ip - 1),
      ArrowRight: () => seek(ip + 1),
    });
    guide(
      'Write a card with F to walk, L or R for quarter turns and P to pulse. X runs or pauses, S steps, Z goes back one beat and V changes speed. The card repeats for up to 96 beats. Gold circles need one pulse. All robots move together and can share squares. Tap a slot or use arrows to edit, then replace or delete it. C clears, H reveals a clue, G restores your best card. Match par for a shortest program.',
    );
    load(0);
  }
  if (typeof module !== 'undefined') module.exports = { patrol, boards, run, step, create };
  else root.Cabinets.games.patrol = patrol;
})(globalThis);
