(function (root) {
  'use strict';
  // Read the diagrams from left to right. The creature drawings double as
  // silhouettes in the catalogue and the round's catch list.
  const cast = [
    ['Finch', '#ffbd5e', ['  XXX  ', ' XXXXX ', 'XXOXOX ', 'XXXXXXY', ' XXXXX ', '  X X  ', '  Y Y  ']],
    ['Bunny', '#ff94bb', [' XX XX ', ' XX XX ', ' XXXXX ', 'XXOXOXX', 'XXXYXXX', ' XXXXX ', ' XX XX ']],
    ['Ghost', '#a79cff', ['  XXX  ', ' XXXXX ', 'XXOXOXX', 'XXXXXXX', 'XXYYYXX', 'XXXXXXX', 'X  X  X']],
    ['Toad', '#96e383', ['XX   XX', 'XOXXXOX', 'XXXXXXX', ' XYYYX ', ' XXXXX ', 'XXYYYXX', 'XX   XX']],
    ['Crab', '#ff805e', ['X X X X', 'XXX XXX', ' X   X ', ' XOXOX ', 'XXXXXXX', ' X X X ', 'X  X  X']],
    ['Kitten', '#ffe584', ['X     X', 'XX   XX', 'XXXXXXX', 'XOOXOOX', 'XXXYXXX', ' XYXYX ', '  XXX  ']],
    ['Whale', '#6cdcff', ['       ', ' X     ', 'XXXX  X', 'XXOXX X', 'XXXXXXX', ' YYYYX ', '       ']],
    ['Ember', '#ff9575', ['   X   ', '   XX  ', ' X XXX ', ' XXXXX ', 'XXOXOXX', 'XXYYYXX', ' XXXXX ']],
    ['Alien', '#84f5bf', [' X   X ', '  X X  ', ' XXXXX ', 'XXOXOXX', 'XXXXXXX', ' X Y X ', 'X     X']],
    ['Owl', '#eda9ed', ['X     X', ' XXXXX ', 'XYOXYOX', 'XXXXXXX', 'XXXYXXX', ' XYYYYX', '  X X  ']],
    ['Bat', '#afbcf9', ['       ', 'X X X X', 'XXXXXXX', 'XXOXOXX', 'X XXX X', '   Y   ', '       ']],
    ['Pup', '#f7bf92', [' XX XX ', 'XXXXXXX', 'XXOXOXX', 'X XXX X', '  YOY  ', '  XYX  ', '   Y   ']],
  ];
  const stages = [
    ['Porch', 3, 2, '-'],
    ['Attic', 4, 2, '>'],
    ['Moon gate', 4, 3, '<'],
    ['Carousel', 4, 3, 'R'],
    ['Waterfall', 4, 3, 'v>'],
    ['Looking glass', 4, 4, 'H'],
    ['Bus stop', 4, 4, '>^<v'],
    ['Turntable', 4, 4, 'RLH'],
    ['Ferris wheel', 5, 4, 'R^'],
    ['Upstream', 5, 4, 'vHV'],
    ['Midnight', 6, 4, 'L>^'],
    ['Daybreak', 6, 4, 'RHV<^L'],
  ].map(([name, w, h, pattern], i) => ({ name, w, h, pattern, i, n: w * h }));
  const labels = {
    '-': 'Stay',
    '>': 'Rows →',
    '<': 'Rows ←',
    v: 'Columns ↓',
    '^': 'Columns ↑',
    R: 'Rim ↻',
    L: 'Rim ↺',
    H: 'Mirror ↔',
    V: 'Mirror ↕',
  };
  // The map gives the destination of every source. Holes from found pairs
  // move with the other cards so nothing can conceal a shift.
  function slide(f, mark) {
    const { w, h, n } = f;
    const rim = [];
    for (let i = 0; i < w; i++) rim.push(i);
    for (let i = 1; i < h; i++) rim.push(i * w + w - 1);
    for (let i = w - 2; i >= 0; i--) rim.push(n - w + i);
    for (let i = h - 2; i > 0; i--) rim.push(i * w);
    return Array.from({ length: n }, (_, i) => {
      const x = i % w,
        y = Math.floor(i / w);
      switch (mark) {
        case '>':
          return y * w + ((x + 1) % w);
        case '<':
          return y * w + ((x + w - 1) % w);
        case 'v':
          return (i + w) % n;
        case '^':
          return (i + n - w) % n;
        case 'H':
          return y * w + w - 1 - x;
        case 'V':
          return (h - 1 - y) * w + x;
        case 'R':
        case 'L': {
          const j = rim.indexOf(i);
          return j < 0 ? i : rim[(j + (mark === 'R' ? 1 : -1) + rim.length) % rim.length];
        }
        default:
          return i;
      }
    });
  }
  function deal(f, seed) {
    let n = seed * 737 + f.i * 733 + 37;
    function mix(a) {
      for (let i = a.length - 1; i > 0; i--) {
        n = (n * 16807) % 2147483647;
        const j = n % (i + 1);
        [a[i], a[j]] = [a[j], a[i]];
      }
      return a;
    }
    const species = mix(cast.map((_, i) => i)).slice(0, f.n / 2);
    return { board: mix([...species, ...species]), found: [], held: [], miss: 0, peek: 0, steps: 0 };
  }
  const mark = (f, r) => f.pattern[r.miss % f.pattern.length];
  function pair(r) {
    return r.held.length === 2 && r.board[r.held[0]] === r.board[r.held[1]];
  }
  function advance(f, r, command) {
    if (r.found.length === f.n / 2 || r.steps >= 200) return null;
    const { held, board } = r;
    const a = { ...r, steps: r.steps + 1 };
    if (command === 24) {
      if (held.length !== 2) return null;
      a.held = [];
      if (pair(r)) {
        a.found = r.found.concat(board[held[0]]);
        a.board = board.map((v, i) => (held.includes(i) ? -1 : v));
      } else {
        const to = slide(f, mark(f, r));
        a.miss++;
        a.board = board.slice();
        board.forEach((v, i) => (a.board[to[i]] = v));
      }
    } else if (command === 25) {
      if (held.length || r.peek >= 2) return null;
      a.peek++;
    } else if (
      Number.isInteger(command) &&
      command >= 0 &&
      command < f.n &&
      board[command] >= 0 &&
      !held.includes(command) &&
      held.length < 2
    ) {
      a.held = held.concat(command);
    } else return null;
    return a;
  }
  function replay(f, seed, log) {
    let r = deal(f, seed);
    for (const c of log) {
      const a = advance(f, r, c);
      if (!a) break;
      r = a;
    }
    return r;
  }
  function stars(f, r) {
    if (r.found.length < f.n / 2) return 0;
    const cost = r.miss + r.peek * 4;
    return cost <= Math.ceil(f.n / 4) ? 3 : cost <= f.n ? 2 : 1;
  }
  function parade(u) {
    const { s, guide, metrics, say, score, canvas, hotkeys, button, loop } = u;
    const { ctx, c, point, text, rect, line, dot } = canvas(
      'Night Parade. Find pairs before the masks change places. Tap cards or use arrows and Space.',
      620,
      562,
    );
    const ink = '#17182f',
      gold = '#ffd580',
      paper = '#fff3df',
      mint = '#89f5cc',
      pink = '#ff98ad',
      dim = '#9698ba';
    let f,
      r,
      log,
      cursor = 0,
      gap,
      top,
      glimpse = 0,
      motion = null,
      keyboard = false,
      album = false;
    const pos = (i) => [310 + ((i % f.w) - (f.w - 1) / 2) * gap, top + Math.floor(i / f.w) * gap];
    function drawPet(id, x, y, size) {
      const [, color, pixels] = cast[id];
      const t = Math.floor(size / 7);
      pixels.forEach((row, j) =>
        Array.from(row, (ch, i) => {
          if (ch !== ' ')
            rect(
              Math.round(x + (i - 3.5) * t),
              Math.round(y + (j - 3.5) * t),
              t,
              t,
              ch === 'X' ? color : ch === 'O' ? ink : paper,
            );
        }),
      );
    }
    function card(a, i, x, y, visible) {
      const id = a.board[i],
        w = gap / 2 - 5;
      const selected = keyboard && cursor === i && !motion;
      if (id < 0) {
        dot(x, y, selected ? 10 : 4, selected ? gold : '#45466d');
        return;
      }
      rect(x - w, y - w + 4, w * 2, w * 2, '#0e1022');
      rect(x - w, y - w, w * 2, w * 2, selected ? gold : visible ? (pair(a) ? mint : pink) : '#7061ae');
      rect(x - w + 4, y - w + 4, w * 2 - 8, w * 2 - 8, visible ? '#25243f' : '#453881');
      if (visible) drawPet(id, x, y, w * 1.5);
      else {
        const col = selected ? gold : '#ae9ce6';
        dot(x - 4, y + 1, w * 0.45, col);
        dot(x + w * 0.08, y - w * 0.09, w * 0.4, '#453881');
        text('✦', x + w * 0.34, y - w * 0.28, Math.floor(w * 0.6), col);
        for (const dx of [-1, 1])
          for (const dy of [-1, 1]) rect(x + dx * (w - 12) - 2, y + dy * (w - 12) - 2, 4, 4, col);
      }
      if (selected) {
        for (let j of [-1, 1]) line(x - 10, y + j * (w + 1), x + 10, y + j * (w + 1), paper, 4);
      }
    }
    function draw() {
      rect(0, 0, 620, 562, ink);
      for (let i = 0; i < 75; i++)
        dot((i * 317 + 23) % 620, 42 + ((i * 141) % 435), 1 + (i % 3 === 0), '#424568');
      rect(0, 0, 620, 50, '#2a294c');
      text(album ? 'MASK ALBUM' : f.name.toUpperCase(), 16, 26, 23, paper, 'left');
      text(
        album
          ? s.seen.filter(Boolean).length + ' / 12'
          : glimpse
            ? 'PEEK  ' + glimpse.toFixed(1)
            : motion
              ? 'MOVING'
              : r.found.length === f.n / 2
                ? 'ALL HOME'
                : 'MISS   ' + labels[mark(f, r)],
        603,
        26,
        23,
        gold,
        'right',
      );
      if (album) {
        cast.forEach(([name], i) => {
          const x = 85 + (i % 4) * 150,
            y = 120 + Math.floor(i / 4) * 142;
          rect(x - 62, y - 52, 124, 122, '#302e56');
          if (s.seen[i]) drawPet(i, x, y - 3, 70);
          else text('?', x, y, 46, dim);
          text(s.seen[i] ? name : 'Unknown', x, y + 49, 20, paper);
        });
        text('Match a pair to add its mask here.', 310, 524, 22, mint);
        return;
      }
      if (motion) {
        const { before, to, t, kind } = motion;
        const p = t * t * (3 - 2 * t);
        const order = before.board
          .map((_, i) => i)
          .sort((a, b) => Number(before.held.includes(a)) - Number(before.held.includes(b)));
        ctx.save();
        for (const i of order) {
          const [x, y] = pos(i),
            [u, v] = pos(to[i]),
            dx = u - x,
            dy = v - y;
          let px = x + dx * p,
            py = y + dy * p;
          if (kind === 'H' || kind === 'V') {
            const lift = Math.sin(Math.PI * p) * gap * 0.22;
            px += Math.sign(dy) * lift;
            py += Math.sign(dx) * lift;
          } else if (Math.abs(dx) > gap + 1 || Math.abs(dy) > gap + 1) {
            // A wrapping mask slips behind the curtain and comes back on the opposite edge.
            const start = p < 0.5,
              b = start ? -p : 1 - p;
            px = (start ? x : u) + Math.sign(dx) * gap * b;
            py = (start ? y : v) + Math.sign(dy) * gap * b;
            ctx.globalAlpha = Math.abs(1 - p * 2);
          }
          card(before, i, px, py, before.held.includes(i));
          ctx.globalAlpha = 1;
        }
        ctx.restore();
      } else {
        r.board.forEach((_, i) => card(r, i, ...pos(i), glimpse > 0 || r.held.includes(i)));
        if (r.found.length === f.n / 2) {
          rect(62, 184, 496, 152, '#302b58');
          text('★'.repeat(stars(f, r)), 310, 228, 40, gold);
          text(r.miss + ' misses   ·   ' + r.peek + ' peeks', 310, 291, 25, paper);
        }
      }
      rect(0, 485, 620, 77, '#262543');
      for (let i = 0; i < f.n / 2; i++) {
        const x = 310 + (i - (f.n / 2 - 1) / 2) * 46;
        if (i < r.found.length) drawPet(r.found[i], x, 514, 35);
        else dot(x, 514, 6, '#61587e');
      }
      text(
        'Gold ≤ ' +
          Math.ceil(f.n / 4) +
          '   ·   Cost ' +
          (r.miss + 4 * r.peek) +
          '   ·   Best ' +
          s.best[s.page] +
          '/3',
        310,
        548,
        18,
        gold,
      );
    }
    const done = () => r.found.length === f.n / 2;
    function update(act = 0) {
      if (done()) s.best[s.page] = Math.max(s.best[s.page], stars(f, r));
      if (r.found.length) for (const id of r.found) s.seen[id] = 1;
      const points = s.best.reduce((a, b) => a + b);
      metrics(
        ['Street', s.page + 1 + '/12'],
        ['Pairs', r.found.length + '/' + f.n / 2],
        ['Misses', r.miss],
        ['Stars', points + '/36'],
      );
      const waiting = r.held.length === 2;
      ok.textContent = motion
        ? 'Skip'
        : glimpse
          ? 'Hide'
          : waiting
            ? pair(r)
              ? 'Collect'
              : 'Shift'
            : 'Turn over';
      ok.disabled = album || done() || (r.steps >= 200 && !motion && !glimpse);
      peek.textContent = 'Peek · ' + (2 - r.peek);
      peek.disabled = !!(
        album ||
        glimpse ||
        motion ||
        r.held.length ||
        done() ||
        r.peek >= 2 ||
        r.steps >= 200
      );
      book.textContent = album ? 'Back to game' : 'Album';
      shuffle.textContent = done() ? 'Play again' : 'Redeal';
      let msg = 'Turn over two cards. On a miss, follow the move shown above the deck.';
      if (r.held.length === 1) msg = cast[r.board[r.held[0]]][0] + '. Find the other one.';
      if (waiting)
        msg = pair(r)
          ? 'Two ' + cast[r.board[r.held[0]]][0] + ' masks! Collect them.'
          : 'Miss. Tap the board or press F to continue.';
      if (done()) msg = 'Whole parade home! Redeal for a fresh arrangement or try another street.';
      else if (r.steps >= 200) msg = 'The parade has left. Redeal for a new round.';
      if (motion) msg = 'Follow the two faces as they move.';
      if (glimpse) msg = 'Memorize the faces. The peek adds four to your cost.';
      if (album) msg = 'Collected ' + s.seen.filter(Boolean).length + ' of 12 masks across all streets.';
      say(msg);
      score(points, act);
      draw();
    }
    function load() {
      f = stages[s.page];
      log = s.logs[s.page];
      r = replay(f, s.seeds[s.page], log);
      log.length = r.steps;
      gap = Math.min(144, Math.floor(598 / f.w), Math.floor(428 / f.h));
      top = 265 - (gap * (f.h - 1)) / 2;
      glimpse = 0;
      motion = null;
      cursor = 0;
      album = false;
      keyboard = true;
      update();
    }
    function pick(i = cursor) {
      if (album) return;
      if (motion || glimpse) {
        motion = null;
        glimpse = 0;
        update();
        return;
      }
      const action = r.held.length === 2 ? 24 : i;
      const next = advance(f, r, action);
      if (!next) {
        if (!done() && r.steps < 200) say('Pick a different, face-down mask.');
        return;
      }
      if (action === 24 && !pair(r) && mark(f, r) !== '-') {
        const kind = mark(f, r);
        motion = { kind, before: r, to: slide(f, kind), t: 0 };
        cursor = motion.to[cursor];
      }
      if (action === 25) glimpse = 3;
      log.push(action);
      r = next;
      if (r.board[cursor] < 0 && !done()) cursor = r.board.findIndex((v) => v >= 0);
      update(1);
    }
    function visit(d) {
      s.page = (s.page + d + 12) % 12;
      load();
    }
    function redeal() {
      s.seeds[s.page] = (s.seeds[s.page] % 9999) + 1;
      s.logs[s.page] = [];
      load();
    }
    function walk(x, y) {
      if (album || motion || glimpse) return;
      keyboard = true;
      cursor = ((Math.floor(cursor / f.w) + y + f.h) % f.h) * f.w + (((cursor % f.w) + x + f.w) % f.w);
      draw();
    }
    const ok = button('Turn over', () => pick()),
      peek = button('Peek', () => pick(25)),
      book = button('Album', () => {
        album = !album;
        update();
      });
    const shuffle = button('Redeal', redeal);
    button('Previous', () => visit(-1));
    button('Next', () => visit(1));
    c.onpointerdown = (e) => {
      if (album) {
        book.click();
        return;
      }
      const [x, y] = point(e);
      if (motion || glimpse || r.held.length === 2) {
        pick();
        return;
      }
      for (let i = 0; i < f.n; i++) {
        const [a, b] = pos(i);
        if (Math.abs(a - x) < gap * 0.48 && Math.abs(b - y) < gap * 0.48) {
          cursor = i;
          keyboard = false;
          pick(i);
          return;
        }
      }
    };
    hotkeys({
      ArrowLeft: () => walk(-1, 0),
      ArrowDown: () => walk(0, 1),
      ArrowUp: () => walk(0, -1),
      ArrowRight: () => walk(1, 0),
      ' ': () => ok.click(),
      f: () => ok.click(),
      h: () => peek.click(),
      b: () => book.click(),
      n: () => visit(1),
      p: () => visit(-1),
      r: redeal,
    });
    guide(
      'Tap two masks or move with the arrows and turn with F. Tap again to collect a match or watch a miss move. Rows and columns wrap. Rim moves the outer ring one space. Mirror flips the whole board. Empty spaces move too. Peek with H for three seconds. Each miss costs one, each peek four. Finish under the gold limit or tie it for three stars. Redeal starts a new shuffle. P/N switch streets and B opens your album.',
    );
    load();
    loop((dt) => {
      if (album) return;
      if (glimpse) {
        glimpse = Math.max(0, glimpse - dt);
        if (glimpse) draw();
        else update();
      } else if (motion) {
        motion.t += dt / 1.1;
        if (motion.t >= 1) {
          motion = null;
          update();
        } else draw();
      }
    });
  }
  if (typeof module !== 'undefined')
    module.exports = { parade, cast, stages, slide, deal, advance, pair, replay, stars, mark };
  else root.Cabinets.games.parade = parade;
})(globalThis);
