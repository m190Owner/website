(function (root) {
  'use strict';
  const courts = [
    ['Moon Gate', ['.......', './.../.', '...*...', '.*...*.', '...*...', './.../.', '.......']],
    ['Orchids', ['*.....*', '..#.#..', '.#/./#.', '...*...', '.#/./#.', '..#.#..', '*.....*']],
    ['Star Well', ['..*....', './..#L.', '.#.L..*', '..L*/..', '*../.#.', '.L#../.', '....*..']],
    ['Silk Road', ['../....', '.#..*#.', '*.L.#./', '...*...', '/.#.L.*', '.#*..#.', '..../..']],
    ['Rain House', ['L..#../', '.*...*.', '../.L..', '#..*..#', '..L./..', '.*...*.', '/..#..L']],
    ['Imperial', ['..*#*..', './...L.', '*.L./.*', '#..*..#', '*./.L.*', '.L.../.', '..*#*..']],
  ];
  const rivals = ['Moth', 'Crane', 'Fox', 'Local'];
  const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvw';
  const mirror = (v) => v === '/' || v === 'L';
  const open = (v) => v === '.' || v === '*';
  const player = (n) => (n % 2 ? 'b' : 'a');
  function start(i) {
    return { tiles: courts[i][1].join(''), turn: 0, rot: [0, 0], last: -1 };
  }
  function allowed(a, k) {
    if (a.turn >= 16 || !Number.isInteger(k) || k < 0 || k > 48) return false;
    const t = a.rot[a.turn % 2];
    if (mirror(a.tiles[k])) return k !== a.last && t < 2;
    return open(a.tiles[k]);
  }
  function apply(a, k) {
    if (!allowed(a, k)) return null;
    const rot = a.rot.slice(),
      m = mirror(a.tiles[k]);
    if (m) rot[a.turn % 2]++;
    const value = m ? (a.tiles[k] === '/' ? 'L' : '/') : player(a.turn);
    return {
      tiles: a.tiles.slice(0, k) + value + a.tiles.slice(k + 1),
      turn: a.turn + 1,
      last: m ? k : -1,
      rot,
    };
  }
  function replay(i, log) {
    let a = start(i);
    for (const c of log) {
      const b = apply(a, alphabet.indexOf(c));
      if (!b) break;
      a = b;
    }
    return a;
  }
  function rays(a, detail = false) {
    const lit = new Uint8Array(49),
      paths = [];
    for (let i = 0; i < 49; i++) {
      const v = a.tiles[i];
      if (v !== 'a' && v !== 'b') continue;
      const mask = v === 'a' ? 1 : 2;
      lit[i] = mask;
      for (let d = 0; d < 4; d++) {
        let j = i,
          dir = d;
        // Reflection is reversible. A ray starting at a solid lamp cannot
        // enter a closed mirror loop, but it can return to that lamp.
        for (let step = 0; step < 196; step++) {
          if ((dir === 1 && j % 7 === 6) || (dir === 3 && j % 7 === 0)) break;
          const dest = j + [-7, 1, 7, -1][dir];
          const tile = a.tiles[dest];
          if (!tile || tile === '#' || tile === 'a' || tile === 'b') break;
          if (detail) paths.push([j, dest, mask]);
          j = dest;
          if (mirror(tile)) {
            dir ^= tile === '/' ? 1 : 3;
            continue;
          }
          lit[j] |= mask;
        }
      }
    }
    const score = a.rot.map((n) => n * 3);
    for (let i = 0; i < 49; i++)
      if (lit[i] === 1 || lit[i] === 2) score[lit[i] - 1] += a.tiles[i] === '*' ? 3 : 1;
    return { score, lit, paths };
  }
  function choices(a) {
    const list = [];
    for (let k = 0; k < 49; k++) if (allowed(a, k)) list.push(k);
    return list;
  }
  function utility(a, who) {
    const v = rays(a).score;
    return v[who] - v[1 - who];
  }
  function think(a, skill) {
    const who = a.turn % 2;
    let best = -Infinity,
      choice = -1;
    for (const k of choices(a)) {
      const next = apply(a, k);
      let v = utility(next, who);
      if (skill === 0) {
        const r = rays(next);
        v = r.score[who] + Math.sin(7 * k + 13 * a.turn) * 3;
      }
      if (skill === 2 && next.turn < 16) {
        let worst = Infinity;
        for (const answer of choices(next)) {
          worst = Math.min(worst, utility(apply(next, answer), who));
          if (worst + v * 0.16 < best) break;
        }
        v = worst + v * 0.16;
      }
      if (v > best) {
        best = v;
        choice = k;
      }
    }
    return choice;
  }
  const coord = (i) => 'ABCDEFG'[i % 7] + (Math.floor(i / 7) + 1);
  function court(u) {
    const { s, metrics, keys, stage, el, button, score, canvas, hotkeys, loop, guide, say } = u;
    const { c, ctx, dot, rect, line, text, point } = canvas(
      'Lantern Court. Pick a tile or mirror to preview your light, then play.',
      510,
      508,
    );
    const caption = el('div', stage);
    Object.assign(caption.style, {
      padding: '9px',
      background: '#262338',
      color: '#f6e7c1',
      textAlign: 'center',
      fontSize: '14px',
    });
    const colors = ['#ffb24d', '#57dfeb'],
      names = ['Amber', 'Jade'],
      cream = '#ffefcc',
      ink = '#151529';
    let a,
      cursor = 24,
      choice = -1,
      peek = null,
      history = false,
      step = 0,
      flash = 0,
      confirm = false;
    const idx = () => s.page * 4 + s.rival,
      log = () => s.logs[idx()],
      solo = () => s.rival < 3,
      done = () => a.turn === 16;
    const commit = button('Play', play, keys, 'primary'),
      cancel = button('Clear', clear),
      undo = button('Undo', takeBack),
      review = button('Review', watch),
      reset = button('Rematch', restart);
    const rival = button('Rival', cycle),
      prev = button('‹ Court', () => page(-1)),
      next = button('Court ›', () => page(1));
    const back = button('‹ Move', () => scrub(-1)),
      ahead = button('Move ›', () => scrub(1));
    function open() {
      history = false;
      confirm = false;
      choice = -1;
      peek = null;
      flash = 0;
      a = replay(s.page, log());
      s.logs[idx()] = log().slice(0, a.turn);
      if (solo() && a.turn % 2) reply();
      cursor = choices(a).sort((x, y) => Math.abs(x - 24) - Math.abs(y - 24))[0] ?? 24;
      display();
    }
    function page(d) {
      if (s.page + d < 0 || s.page + d > 5) return;
      s.page += d;
      open();
    }
    function cycle() {
      s.rival = (s.rival + 1) % 4;
      open();
    }
    function clear() {
      choice = -1;
      peek = null;
      confirm = false;
      display();
    }
    function select(k) {
      if (history || done() || k < 0 || k > 48) return;
      confirm = false;
      cursor = k;
      choice = -1;
      peek = apply(a, k);
      if (!peek) {
        display(
          k === a.last
            ? 'A mirror cannot turn twice in succession.'
            : mirror(a.tiles[k])
              ? 'No mirror turns left.'
              : 'Occupied. Pick a floor tile, a star or an available mirror.',
        );
        return;
      }
      choice = k;
      display();
    }
    function reply() {
      const k = think(a, s.rival);
      a = apply(a, k);
      s.logs[idx()] += alphabet[k];
    }
    function play() {
      if (choice < 0 || !peek || history || done()) return;
      a = peek;
      s.logs[idx()] += alphabet[choice];
      if (solo()) reply();
      if (done() && solo() && utility(a, 0) > 0) s.wins[s.page] |= 1 << s.rival;
      choice = -1;
      peek = null;
      flash = 1;
      display('', 1);
    }
    function takeBack() {
      if (history || !log()) return;
      s.logs[idx()] = log().slice(0, solo() ? -2 : -1);
      open();
    }
    function restart() {
      if (!log() || history) return;
      if (!confirm && !done()) {
        clear();
        confirm = true;
        display('Confirm the rematch to start a fresh board. Clear keeps this game.');
        return;
      }
      s.logs[idx()] = '';
      open();
    }
    function watch() {
      if (history) {
        open();
        return;
      }
      if (!log()) return;
      history = true;
      choice = -1;
      peek = null;
      step = 0;
      confirm = false;
      scrub(0);
    }
    function scrub(d) {
      if (!history) return;
      step = Math.max(0, Math.min(log().length, step + d));
      a = replay(s.page, log().slice(0, step));
      display();
    }
    function display(msg = '', action = 0) {
      const [amber, jade] = rays(a).score,
        who = a.turn % 2,
        win = amber === jade ? 'Draw' : names[amber > jade ? 0 : 1] + ' wins';
      metrics(
        ['Amber', amber],
        ['Jade', jade],
        ['Turn', Math.min(16, a.turn + 1) + '/16'],
        ['Courts', s.wins.filter(Boolean).length + '/6'],
      );
      const preview = peek ? rays(peek).score : null;
      const crown = s.wins[s.page];
      caption.textContent = history
        ? 'Replay · ' +
          step +
          ' / ' +
          log().length +
          (step ? ' · ' + names[1 - who] + ' ' + coord(alphabet.indexOf(log()[step - 1])) : '')
        : done()
          ? win + ' · ' + amber + ' to ' + jade
          : preview
            ? (mirror(a.tiles[choice]) ? 'Flip ' : 'Place at ') +
              coord(choice) +
              ' → Amber ' +
              preview[0] +
              ' · Jade ' +
              preview[1]
            : names[who] +
              ' to play · ' +
              (2 - a.rot[who]) +
              (a.rot[who] === 1 ? ' flip left' : ' flips left') +
              ' · +3 each';
      commit.hidden = cancel.hidden = undo.hidden = reset.hidden = history;
      back.hidden = ahead.hidden = !history;
      back.disabled = step === 0;
      ahead.disabled = step === log().length;
      commit.disabled = !peek;
      commit.textContent = peek
        ? (mirror(a.tiles[choice]) ? 'Flip ' : 'Place ') + coord(choice)
        : 'Play';
      cancel.disabled = !peek && !confirm;
      undo.disabled = !log();
      review.disabled = reset.disabled = !log();
      review.textContent = history ? 'Return' : 'Review';
      reset.textContent = confirm ? 'Confirm rematch' : 'Rematch';
      rival.textContent = solo()
        ? 'Rival · ' + rivals[s.rival] + (crown & (1 << s.rival) ? ' ★' : '')
        : 'Local · 2 players';
      prev.disabled = s.page === 0;
      next.disabled = s.page === 5;
      const recent =
        solo() && a.turn && !history
          ? rivals[s.rival] + ' played ' + coord(alphabet.indexOf(log().at(-1))) + '. '
          : '';
      say(
        msg ||
          (history
            ? 'Use the move buttons to trace the light. Return to resume your saved game.'
            : done()
              ? recent +
                (solo() && amber > jade
                  ? 'Court won! Try a different rival or replay the match.'
                  : 'Review the moves or start a rematch.')
              : peek
                ? 'Preview before the reply. Confirm the move or try another tile.'
                : recent +
                  (solo() ? 'You are Amber. ' : '') +
                  'Pick a tile or turn a mirror. Stars are worth three while empty.'),
      );
      score(s.wins.filter(Boolean).length, action);
      draw();
    }
    function shift(dx, dy) {
      if (history) {
        scrub(dx || dy);
        return;
      }
      const x = (cursor % 7) + dx,
        y = Math.floor(cursor / 7) + dy;
      if (x >= 0 && x < 7 && y >= 0 && y < 7) select(x + 7 * y);
    }
    hotkeys({
      ArrowLeft: () => shift(-1, 0),
      ArrowRight: () => shift(1, 0),
      ArrowUp: () => shift(0, -1),
      ArrowDown: () => shift(0, 1),
      x: () => (peek ? play() : select(cursor)),
      Escape: clear,
      z: takeBack,
      v: watch,
      d: cycle,
      n: () => page(1),
      b: () => page(-1),
    });
    const X = (i) => 57 + (i % 7) * 65,
      Y = (i) => 77 + Math.floor(i / 7) * 65;
    function draw() {
      const board = peek || a,
        { lit, paths } = rays(board, true);
      rect(0, 0, 510, 508, '#15162c');
      text(courts[s.page][0].toUpperCase(), 18, 22, 21, cream, 'left');
      for (let j = 0; j < 3; j++)
        text(
          rivals[j] + (s.wins[s.page] & (1 << j) ? '★' : '·'),
          284 + j * 84,
          22,
          17,
          s.wins[s.page] & (1 << j) ? colors[0] : '#acafc8',
        );
      for (let i = 0; i < 49; i++) {
        const x = X(i),
          y = Y(i),
          m = lit[i];
        rect(x - 31, y - 31, 62, 62, ['#292e47', '#714333', '#155168', '#4c3e65'][m]);
        if (i < 7) text('ABCDEFG'[i], x, 39, 12, '#cbb8a8');
        if (i % 7 === 0) text(1 + i / 7, 11, y, 15, '#cbb8a8');
        if (board.tiles[i] === '#') {
          rect(x - 26, y - 26, 52, 52, '#101625');
          rect(x - 24, y - 24, 47, 43, '#544964');
          rect(x - 18, y - 17, 35, 29, '#3d3a55');
          line(x - 21, y - 21, x + 19, y - 21, '#908098', 3);
        }
      }
      for (const [i, j, m] of paths) {
        const offset = m === 1 ? -2 : 2;
        line(X(i) + offset, Y(i) + offset, X(j) + offset, Y(j) + offset, colors[m - 1] + 'bb', 3);
      }
      for (let i = 0; i < 49; i++) {
        const x = X(i),
          y = Y(i),
          v = board.tiles[i],
          m = lit[i];
        if (mirror(v)) {
          const dy = v === '/' ? -20 : 20;
          line(x - 20, y - dy, x + 20, y + dy, ink, 15);
          line(x - 20, y - dy, x + 20, y + dy, i === board.last ? '#bc8ed4' : cream, 9);
          line(x - 20, y - dy - 2, x + 20, y + dy - 2, '#a3edff', 3);
          for (const j of [-1, 1]) dot(x + j * 20, y + j * dy, 4, colors[0]);
        } else if (v === 'a' || v === 'b') {
          const n = v === 'a' ? 0 : 1,
            col = colors[n];
          dot(x, y, 26, col + '44');
          rect(x - 15, y - 17, 30, 35, ink);
          rect(x - 13, y - 15, 26, 30, col);
          for (let j = -10; j <= 10; j += 9) line(x - 12, y + j, x + 12, y + j, ink + '4a', 2);
          rect(x - 6, y - 24, 12, 5, cream);
          rect(x - 3, y + 17, 6, 6, col);
          text(n ? 'J' : 'A', x, y + 2, 21, ink);
        } else if (v === '*') {
          dot(x, y, 17, ink);
          text('★', x, y, 25, m === 1 || m === 2 ? colors[m - 1] : cream);
        } else if (m === 3) {
          dot(x, y, 10, ink);
          text('×', x, y, 20, cream);
        }
        if (!history && !done() && cursor === i) {
          const col = peek ? colors[a.turn % 2] : cream;
          for (const j of [-1, 1]) {
            rect(x - 31, y + 29 * j - 2, 62, 4, col);
            rect(x + 29 * j - 2, y - 31, 4, 62, col);
          }
        }
        const last = alphabet.indexOf(log()[a.turn - 1]);
        if (i === last && a.turn) dot(x + 22, y - 22, 4 + flash * 3, cream);
      }
    }
    c.onpointerdown = (e) => {
      const [x, y] = point(e),
        col = Math.floor((x - 24.5) / 65),
        row = Math.floor((y - 44.5) / 65);
      if (col >= 0 && col < 7 && row >= 0 && row < 7) select(col + row * 7);
    };
    guide(
      'Highest score after eight turns each wins. Place a lantern to shine in four directions or flip a mirror for three bonus points. Each side can flip twice. The last mirror turned is locked for one move. Walls and lamps block light. Each player scores one per lamp and one per tile lit by their colour alone. An empty star counts for three. Overlap scores zero. Tap or use the arrows to preview, then Play (X). Z undoes, V reviews, D changes opponent. Switch rivals to face Moth, who seeks bright tiles, Crane, who plays for the lead, or Fox, who anticipates your reply. Beat a computer on every court for the badge. Local play and all rivals save separately.',
    );
    open();
    loop((dt) => {
      if (flash > 0) {
        flash = Math.max(0, flash - 2 * dt);
        draw();
      }
    });
  }
  if (typeof module !== 'undefined')
    module.exports = {
      court,
      courts,
      alphabet,
      start,
      apply,
      allowed,
      replay,
      choices,
      think,
      rays,
      utility,
    };
  else root.Cabinets.games.court = court;
})(globalThis);
