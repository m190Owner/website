(function (root) {
  'use strict';
  const names = [
    'Rose quartz',
    'Opal',
    'Lapis',
    'Citrine',
    'Jade',
    'Amber',
    'Moonstone',
    'Topaz',
    'Amethyst',
    'Spinel',
    'Obsidian',
    'Sunstone',
    'Peridot',
    'Zircon',
    'Tourmaline',
    'Alexandrite',
  ];
  const dirs = ['↓', '←', '↑', '→'];
  function cave(rows, pattern) {
    const h = rows.length,
      w = rows[0].length;
    const start = rows.join('').split('').map(Number);
    const cells = start.map((_, i) => i);
    const adj = cells.map((i) =>
      [i - w, i + w, i % w ? i - 1 : -1, i % w < w - 1 ? i + 1 : -1].filter(
        (j) => j >= 0 && j < start.length,
      ),
    );
    // Read each line from the downhill end for stable compaction.
    const lanes = dirs.map((_, d) =>
      Array.from({ length: d % 2 ? h : w }, (_, a) =>
        Array.from(
          { length: d % 2 ? w : h },
          (_, j) => [a + w * (h - 1 - j), a * w + j, a + w * j, a * w + w - 1 - j][d],
        ),
      ),
    );
    return { start, w, h, adj, lanes, pattern: [...pattern].map(Number) };
  }
  function group(b, tiles, i) {
    if (!tiles[i]) return [];
    const cluster = new Set([i]);
    for (const a of cluster) for (const j of b.adj[a]) if (tiles[j] === tiles[i]) cluster.add(j);
    return [...cluster];
  }
  function choices(b, tiles) {
    const seen = new Set(),
      out = [];
    for (let i = 0; i < tiles.length; i++)
      if (tiles[i] && !seen.has(i)) {
        const g = group(b, tiles, i);
        for (const j of g) seen.add(j);
        if (g.length >= 2) out.push(g);
      }
    return out;
  }
  function fall(b, tiles, turn, g) {
    const next = Array(tiles.length).fill(0),
      from = next.slice(),
      d = b.pattern[turn % b.pattern.length];
    for (const lane of b.lanes[d]) {
      let n = 0;
      for (const i of lane)
        if (tiles[i] && !g.includes(i)) {
          next[lane[n]] = tiles[i];
          from[lane[n]] = i;
          n++;
        }
    }
    return { next, from, score: g.length * g.length };
  }
  function replay(b, log, clean) {
    let tiles = b.start,
      score = 0,
      turn = 0;
    for (const i of log) {
      const g = group(b, tiles, i);
      if (g.length < 2) break;
      const v = fall(b, tiles, turn++, g);
      tiles = v.next;
      score += v.score;
      clean?.push(i);
    }
    return { tiles, turn, score, won: !tiles.some(Boolean) };
  }
  // Return the highest possible score among full clears. A lone colour
  // can never acquire another partner, so discard that branch immediately.
  function solve(b, tiles = b.start, turn = 0, memo = new Map()) {
    if (!tiles.some(Boolean)) return { points: 0, path: [] };
    const id = (turn % b.pattern.length) + tiles.join('');
    if (memo.has(id)) return memo.get(id);
    const totals = [0, 0, 0, 0, 0];
    for (const v of tiles) if (v) totals[v]++;
    let best = null;
    if (!totals.includes(1))
      for (const g of choices(b, tiles)) {
        const v = fall(b, tiles, turn, g),
          q = solve(b, v.next, turn + 1, memo);
        if (q && (!best || v.score + q.points > best.points))
          best = { points: v.score + q.points, path: [g[0], ...q.path] };
      }
    memo.set(id, best);
    return best;
  }
  const caves = [
    ['1122/2211/2212', '0', '62'],
    ['1211/2222/1211', '0', '56'],
    ['2121/1222/1211', '0', '56'],
    ['3212/3133/1133/2231', '01', '70'],
    ['3333/2112/1133/3122', '01', '82'],
    ['2311/2311/2232/3122', '01', '66'],
    ['32313/13312/21333/23221', '0123', '86'],
    ['12111/32332/32322/31213', '0123', '86'],
    ['12113/13221/31113/32123', '0123', '106'],
    ['33234/21131/22241/32412/22314', '0321', '129'],
    ['42313/41442/24214/21114/41322', '0321', '115'],
    ['242444/342421/424111/432133', '0213', '114'],
    ['341443/131223/233221/222412', '0213', '82'],
    ['242212/311121/132133/441133/441423', '0132', '166'],
    ['231121/414434/132242/333124/312333', '0132', '124'],
    ['343344/221342/141121/411121/112143', '0132', '170'],
  ].map(([s, p, n]) => ({ ...cave(s.split('/'), p), gold: Number(n) }));
  function geodes(u) {
    const { s, canvas, guide, button, hotkeys, loop, metrics, score, say } = u;
    const { bg, rect, text, dot, line, ctx, c, point } = canvas(
      'Crystal quarry. Tap a connected group of at least two matching gems, then tap it again to break. The arrows show gravity.',
      688,
      584,
    );
    const white = '#fff2dd',
      gold = '#ffce70',
      rose = '#ff898b',
      mint = '#99ffd2',
      ink = '#15162b',
      colors = ['', rose, '#81e9ff', gold, '#bf9cff'];
    const log = () => s.steps[s.page];
    let b,
      t,
      memo,
      cell,
      ox,
      oy,
      cursor,
      selected = [],
      motion = 0,
      prior,
      preview = false,
      review = false,
      step = 0;
    const pos = (i) => [ox + ((i % b.w) + 0.5) * cell, oy + (Math.floor(i / b.w) + 0.5) * cell];
    const gravity = (i) => b.pattern[(t.turn + i) % b.pattern.length];
    function gem(x, y, v, r, focus) {
      const sides = [0, 4, 6, 3, 8][v];
      function polygon(size, col) {
        ctx.beginPath();
        for (let j = 0; j < sides; j++) {
          const a = (Math.PI * 2 * j) / sides - Math.PI / 2;
          ctx[j ? 'lineTo' : 'moveTo'](x + Math.cos(a) * size, y + Math.sin(a) * size);
        }
        ctx.closePath();
        ctx.fillStyle = col;
        ctx.fill();
      }
      if (focus) polygon(r + 6, white);
      polygon(r, colors[v]);
      polygon(r * 0.69, ink);
      polygon(r * 0.55, colors[v]);
      dot(x - r * 0.1, y - r * 0.24, r * 0.11, white);
    }
    function draw() {
      bg('#211e3d');
      text(names[s.page], 18, 28, 25, white, 'left');
      text(review ? 'Replay' : preview ? 'Preview' : 'Gravity', 420, 27, 22, white, 'right');
      for (let j = 0; j < 4; j++) {
        rect(436 + 59 * j, 4, 51, 47, j === 0 ? gold : ink);
        text(dirs[gravity(j)], 461 + 59 * j, 27, 32, j === 0 ? ink : white);
      }
      for (let i = 0; i < t.tiles.length; i++) {
        const [x, y] = pos(i);
        rect(
          x - cell / 2 + 2,
          y - cell / 2 + 2,
          cell - 4,
          cell - 4,
          !preview && i === cursor && !t.won ? '#565179' : ink,
        );
      }
      const board = preview ? fall(b, t.tiles, t.turn, selected).next : t.tiles;
      board.forEach((v, i) => {
        if (!v) return;
        const [x, y] = pos(i),
          [a, d] = motion ? pos(prior.from[i]) : [x, y];
        gem(
          x + (a - x) * motion * (2 - motion),
          y + (d - y) * motion * (2 - motion),
          v,
          cell * 0.365,
          !preview && selected.includes(i),
        );
      });
      if (t.won) {
        text(t.score === b.gold ? 'Perfect clear!' : 'Cave cleared', 344, 242, 38, gold);
        text(t.score + ' / ' + b.gold + ' points', 344, 302, 30, mint);
      }
      rect(12, 511, 664, 63, ink);
      const size = selected.length;
      text(
        review
          ? 'Best run  •  ' + step + ' / ' + s.records[s.page].length
          : preview
            ? 'After the fall'
            : size >= 2
              ? size + ' gems   ×   ' + size + '   =   ' + size * size + ' points'
              : t.won
                ? 'All crystals collected'
                : choices(b, t.tiles).length
                  ? 'Select matching gems'
                  : 'No pairs left',
        344,
        543,
        26,
        size >= 2 ? gold : white,
      );
    }
    function view(msg = '', n = 0) {
      const k = s.page;
      if (t.won && !review && t.score > s.best[k]) {
        s.best[k] = t.score;
        s.records[k] = log().slice();
      }
      const stuck = !t.won && !choices(b, t.tiles).length;
      metrics(
        ['Cave', k + 1 + '/16'],
        ['Gems', t.tiles.filter(Boolean).length],
        ['Score', t.score],
        ['Best / gold', s.best[k] + '/' + b.gold],
      );
      hit.disabled = review || selected.length < 2;
      future.disabled = hit.disabled;
      future.textContent = preview ? 'Return' : 'Preview';
      undo.disabled = review || !log().length;
      help.disabled = review || t.won;
      watch.disabled = !s.records[k].length;
      watch.textContent = review ? 'Exit replay' : 'Replay best';
      advance.disabled = !review || step >= s.records[k].length;
      say(
        msg ||
          (review
            ? 'Step through the best clear. Exit replay to return to your current board.'
            : t.won
              ? t.score === b.gold
                ? 'Perfect clear. Try the next cave or replay your best run.'
                : 'Cave cleared. Try another or restart for a higher score.'
              : stuck
                ? 'No more matching groups. Undo a move or use Hint to find a way back.'
                : preview
                  ? 'This is where the crystals will land. Break to confirm or return to your previous board.'
                  : 'Tap an adjacent group twice to break it. Crystals fall in the yellow arrow’s direction.'),
      );
      draw();
      score(s.best.filter(Boolean).length, n);
    }
    function open() {
      b = caves[s.page];
      cell = Math.min(122, Math.floor(437 / b.h), Math.floor(658 / b.w));
      ox = (688 - cell * b.w) / 2;
      oy = 63 + (438 - cell * b.h) / 2;
      const clean = [];
      t = replay(b, log(), clean);
      s.steps[s.page] = clean;
      memo = new Map();
      preview = review = false;
      cursor = step = motion = 0;
      selected = [];
      view();
    }
    function pick(i, repeat = true) {
      if (review || t.won || i < 0 || i >= t.tiles.length) return;
      motion = 0;
      if (repeat && selected.includes(i) && selected.length >= 2) return smash();
      cursor = i;
      preview = false;
      selected = group(b, t.tiles, i);
      view(
        selected.length === 1
          ? 'This crystal has no matching neighbour. Bring another alongside it.'
          : '',
      );
    }
    function apply(g) {
      prior = fall(b, t.tiles, t.turn, g);
      motion = 1;
      t = {
        tiles: prior.next,
        turn: t.turn + 1,
        score: t.score + prior.score,
        won: !prior.next.some(Boolean),
      };
      preview = false;
      selected = [];
    }
    function smash() {
      if (selected.length < 2 || review) return;
      log().push(selected[0]);
      apply(selected);
      view('', 1);
    }
    function hint() {
      if (review || t.won) return;
      const q = solve(b, t.tiles, t.turn, memo);
      if (!q) {
        let rewind = 1;
        while (rewind < log().length) {
          const state = replay(b, log().slice(0, -rewind));
          if (solve(b, state.tiles, state.turn, memo)) break;
          rewind++;
        }
        return view(
          'A full clear is impossible from here. Undo ' + rewind + (rewind === 1 ? ' move.' : ' moves.'),
        );
      }
      pick(q.path[0], false);
      view(
        'Break the outlined group. The best possible clear from here is ' +
          (t.score + q.points) +
          ' points.',
      );
    }
    function inspect() {
      if (!future.disabled) {
        motion = 0;
        preview = !preview;
        view();
      }
    }
    function back() {
      if (!review && log().length) {
        log().pop();
        open();
      }
    }
    function record() {
      if (review) return open();
      if (!s.records[s.page].length) return;
      t = replay(b, []);
      step = motion = 0;
      selected = [];
      preview = false;
      review = true;
      view();
    }
    function next() {
      if (!review || step >= s.records[s.page].length) return;
      const i = s.records[s.page][step++],
        g = group(b, t.tiles, i);
      if (g.length < 2) return open();
      apply(g);
      view();
    }
    const page = (d) => () => {
      s.page = (s.page + d + 16) % 16;
      open();
    };
    const hit = button('Break', smash),
      future = button('Preview', inspect),
      help = button('Hint', hint),
      undo = button('Undo', back),
      watch = button('', record),
      advance = button('Step', next);
    button('Restart cave', () => {
      s.steps[s.page] = [];
      open();
    });
    button('Previous', page(-1));
    button('Next cave', page(1));
    function move(x, y) {
      pick(
        ((Math.floor(cursor / b.w) + b.h + y) % b.h) * b.w + (((cursor % b.w) + x + b.w) % b.w),
        false,
      );
    }
    hotkeys({
      ArrowLeft: () => move(-1, 0),
      ArrowRight: () => move(1, 0),
      ArrowUp: () => move(0, -1),
      ArrowDown: () => move(0, 1),
      x: () => (review ? next() : selected.length >= 2 ? smash() : pick(cursor)),
      v: inspect,
      z: back,
      h: hint,
      r: record,
      n: page(1),
      p: page(-1),
    });
    c.onpointerdown = (e) => {
      const [x, y] = point(e);
      if (review) return next();
      if (preview) return inspect();
      const i = Math.floor((x - ox) / cell),
        j = Math.floor((y - oy) / cell);
      if (i >= 0 && i < b.w && j >= 0 && j < b.h) pick(j * b.w + i);
    };
    loop((dt) => {
      if (motion > 0) {
        motion = Math.max(0, motion - dt * 4);
        draw();
      }
    });
    guide(
      'Clear every crystal. Match identical shapes along edges. A group of three earns nine points, four earns sixteen. Large groups matter, but a lone gem can strand you. The top arrows show this fall and the next three. Use arrows to select, X to break, V for a landing preview, H for help, Z to undo and R then X to step through your best run. N/P change caves.',
    );
    open();
  }
  if (typeof module !== 'undefined')
    module.exports = { geodes, caves, choices, group, fall, solve, replay };
  else root.Cabinets.games.geodes = geodes;
})(globalThis);
