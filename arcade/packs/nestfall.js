(function (root) {
  'use strict';
  // Pieces stay horizontal. The first support stops a beam, even at its tip.
  // Settle bottom-up so a falling egg travels with its moving platform.
  function settle(pieces, remove = []) {
    const top = Array(8).fill(0),
      out = [];
    let broken = false;
    for (const b of pieces.slice().sort((a, b) => a.y - b.y || a.id - b.id)) {
      if (remove.includes(b.id)) continue;
      const y = Math.max(...top.slice(b.x, b.x + b.w));
      const crack = b.egg && b.y - y > 2;
      if (crack) broken = true;
      top.fill(y + 1, b.x, b.x + b.w);
      out.push({ ...b, y, crack });
    }
    return { pieces: out, broken, home: out.filter((p) => p.egg && !p.y).length };
  }
  function build(data) {
    let id = 0;
    const items = data.map(([x, w]) => ({ x, w, y: id, id: id++, egg: false }));
    return settle(items).pieces;
  }
  function make([name, data, nests, par, links = []]) {
    const stack = build(data),
      items = stack.concat(nests.map((x, i) => ({ x, w: 1, y: 20, id: stack.length + i, egg: true })));
    const pieces = settle(items).pieces.map((b) => ({ ...b, crack: false }));
    return { name, par, links, nests, start: { pieces, home: 0, broken: false } };
  }
  function group(f, id) {
    return f.links.find((a) => a.includes(id)) || [id];
  }
  function move(f, r, id) {
    if (r.broken || r.home === f.nests.length || !r.pieces.some((p) => p.id === id && !p.egg))
      return null;
    return settle(r.pieces, group(f, id));
  }
  function replay(f, log) {
    let r = f.start,
      count = 0;
    for (const id of log) {
      const a = move(f, r, id);
      if (!a) break;
      r = a;
      count++;
    }
    return { ...r, count, done: !r.broken && r.home === f.nests.length };
  }
  // For each subset of surviving beams gravity produces the same layout,
  // independent of removal order. Only safe histories enter the queue.
  function solve(f, start = f.start) {
    const q = [{ r: start, path: [], mask: 0 }],
      seen = new Set([0]);
    if (start.broken) return null;
    for (let i = 0; i < q.length; i++) {
      const { r, path, mask } = q[i];
      if (r.home === f.nests.length) return path;
      for (const b of r.pieces) {
        if (b.egg) continue;
        const ids = group(f, b.id),
          key = mask | (1 << ids[0]);
        if (seen.has(key)) continue;
        const next = settle(r.pieces, ids);
        if (next.broken) continue;
        seen.add(key);
        q.push({ r: next, path: path.concat(b.id), mask: key });
      }
    }
    return null;
  }
  const trees = [
    [
      'First hatch',
      [
        [3, 2],
        [2, 4],
        [2, 1],
        [2, 3],
      ],
      [4],
      3,
      [],
    ],
    [
      'Sparrow',
      [
        [6, 1],
        [4, 4],
        [4, 1],
        [2, 4],
        [4, 4],
      ],
      [6],
      3,
      [],
    ],
    [
      'Twins',
      [
        [3, 4],
        [7, 1],
        [1, 3],
        [3, 2],
        [4, 3],
        [2, 4],
      ],
      [2, 6],
      4,
      [],
    ],
    [
      'Cedar',
      [
        [4, 4],
        [2, 4],
        [1, 3],
        [3, 2],
        [2, 4],
        [0, 3],
        [7, 1],
      ],
      [0, 5],
      4,
      [],
    ],
    [
      'High perch',
      [
        [6, 1],
        [3, 4],
        [3, 1],
        [2, 4],
        [4, 4],
        [0, 4],
        [2, 2],
      ],
      [1, 6],
      5,
      [],
    ],
    [
      'Windmill',
      [
        [3, 2],
        [3, 3],
        [1, 4],
        [0, 2],
        [4, 4],
        [0, 3],
        [4, 1],
        [6, 1],
      ],
      [2, 6],
      5,
      [],
    ],
    [
      'Redwood',
      [
        [6, 1],
        [6, 1],
        [4, 4],
        [1, 2],
        [3, 3],
        [3, 2],
        [2, 2],
        [5, 3],
      ],
      [2, 5],
      6,
      [],
    ],
    [
      'Linked limbs',
      [
        [0, 3],
        [0, 4],
        [3, 1],
        [2, 1],
        [4, 4],
        [3, 4],
        [2, 3],
        [1, 4],
        [2, 3],
      ],
      [1, 6],
      6,
      [[8, 6]],
    ],
    [
      'Wicker',
      [
        [4, 4],
        [4, 4],
        [5, 3],
        [2, 2],
        [2, 1],
        [1, 1],
        [3, 3],
        [4, 2],
        [3, 4],
        [0, 4],
      ],
      [0, 4, 7],
      7,
      [[9, 2]],
    ],
    [
      'Double knot',
      [
        [3, 1],
        [5, 1],
        [4, 1],
        [0, 3],
        [7, 1],
        [1, 4],
        [2, 3],
        [2, 4],
        [1, 2],
        [5, 3],
      ],
      [1, 4, 6],
      6,
      [
        [6, 8],
        [7, 3],
      ],
    ],
    [
      'Cathedral',
      [
        [3, 1],
        [3, 1],
        [4, 2],
        [1, 4],
        [0, 4],
        [4, 2],
        [4, 3],
        [4, 4],
        [1, 3],
        [3, 4],
        [1, 2],
      ],
      [0, 4, 6],
      7,
      [
        [1, 8],
        [2, 4],
      ],
    ],
    [
      'Goldfinch',
      [
        [0, 1],
        [3, 1],
        [4, 2],
        [4, 3],
        [5, 2],
        [4, 1],
        [2, 3],
        [1, 3],
        [2, 2],
        [6, 2],
        [0, 3],
        [4, 3],
      ],
      [0, 4, 7],
      8,
      [
        [1, 4],
        [2, 9],
      ],
    ],
    [
      'Treehouse',
      [
        [2, 2],
        [5, 1],
        [6, 1],
        [4, 2],
        [3, 4],
        [3, 3],
        [2, 4],
        [3, 4],
        [3, 4],
        [2, 1],
        [5, 1],
        [0, 3],
      ],
      [1, 3, 6],
      7,
      [
        [1, 10],
        [7, 0],
        [8, 5],
      ],
    ],
    [
      'Dawn chorus',
      [
        [5, 2],
        [2, 1],
        [2, 1],
        [7, 1],
        [3, 4],
        [1, 4],
        [0, 4],
        [3, 2],
        [0, 4],
        [4, 4],
        [5, 1],
        [6, 2],
      ],
      [1, 4, 7],
      8,
      [
        [8, 10],
        [3, 9],
        [5, 0],
      ],
    ],
  ].map(make);
  const tags = 'ABCDEFGHIJKL';
  function stars(f, path) {
    const a = replay(f, path);
    return a.done ? 1 + Number(a.count <= f.par + 1) + Number(a.count <= f.par) : 0;
  }
  function nestfall(u) {
    const { s, canvas, button, metrics, score, hotkeys, say, loop, guide } = u;
    const { c, ctx, dot, line, rect, text, point } = canvas(
      'Remove supports to lower the eggs into their nests',
      816,
      514,
    );
    const ink = '#142137',
      gold = '#ffce66',
      pink = '#ff838b',
      mint = '#8cf2b3',
      white = '#fff4cc',
      wood = '#cc8859',
      pair = ['#fa91af', '#94ddff', '#cab1ff'];
    const x = (i) => 26 + 72 * i,
      y = (h) => 432 - 52 * h;
    const log = () => s.logs[s.page],
      record = () => s.best[s.page];
    let r,
      f,
      pick = -1,
      preview,
      anim = null,
      note = '',
      review = -1;
    function egg(b, v, broken, ghost) {
      const cx = x(b.x + 0.5);
      ctx.save();
      if (ghost) ctx.globalAlpha = 0.5;
      ctx.beginPath();
      ctx.ellipse(cx, v, 18, 23, 0, 0, Math.PI * 2);
      ctx.fillStyle = broken ? pink : white;
      ctx.fill();
      dot(cx - 8, v - 9, 4, '#ffbc79');
      dot(cx + 3, v - 14, 3, '#ffbc79');
      if (broken) {
        line(cx - 8, v - 20, cx + 4, v - 5, ink, 4);
        line(cx + 4, v - 5, cx - 4, v + 4, ink, 4);
        line(cx - 4, v + 4, cx + 7, v + 20, ink, 4);
      } else {
        dot(cx - 7, v + 2, 3, ink);
        dot(cx + 7, v + 2, 3, ink);
        line(cx - 3, v + 8, cx + 3, v + 8, wood, 4);
      }
      ctx.restore();
    }
    function color(b) {
      const n = f.links.findIndex((l) => l.includes(b.id));
      return n < 0 ? wood : pair[n];
    }
    function draw() {
      rect(0, 0, 816, 514, ink);
      for (let k = 0; k < 80; k++)
        rect(10 + ((k * 157) % 591), 15 + ((k * 73) % 440), 2 + (k % 3), 2, '#7acbce77');
      for (let j = 0; j < 8; j++) {
        const yy = y(j);
        rect(16, yy + 24, 595, 2, '#42596e');
        text(j, 9, yy, 17, white);
      }
      for (const i of f.nests) {
        rect(x(i) + 1, 29, 70, 423, '#89ffd51b');
        const a = x(i + 0.5);
        for (let k = -3; k <= 3; k++) line(a - 27, 458 + k * 2, a + 26, 456 - k * 2, wood, 3);
        for (const d of [-1, 1]) line(a + 30 * d, 441, a + 18 * d, 460, gold, 5);
      }
      for (const b of r.pieces) {
        const prev = anim?.from.pieces.find((a) => a.id === b.id);
        const yy = prev ? y(prev.y) + (y(b.y) - y(prev.y)) * anim.t ** 2 : y(b.y);
        if (b.egg) {
          egg(b, yy, b.crack, false);
          continue;
        }
        const active = pick >= 0 && group(f, pick).includes(b.id),
          tint = color(b),
          left = x(b.x) + 3,
          w = b.w * 72 - 6;
        rect(left, yy - 23, w, 46, active ? gold : ink);
        rect(left + 4, yy - 19, w - 8, 38, tint);
        rect(left + 4, yy + 12, w - 8, 7, '#723a4559');
        rect(left + 5, yy - 18, w - 10, 5, '#ffffff48');
        for (const d of [left + 12, left + w - 12]) dot(d, yy, 3, ink);
        text(tags[b.id], left + w / 2, yy, 27, ink);
      }
      if (preview && s.peek && !anim) {
        for (const b of preview.pieces.filter((b) => b.egg)) {
          const old = r.pieces.find((a) => a.id === b.id);
          if (old.y === b.y) continue;
          const cx = x(b.x + 0.5);
          line(cx, y(old.y) + 23, cx, y(b.y) - 18, b.crack ? pink : mint, 4);
          egg(b, y(b.y), b.crack, true);
        }
      }
      text(f.name, 310, 490, 25, white);
      rect(625, 13, 178, 488, '#28405a');
      text('BEAMS', 714, 46, 23, white);
      for (let i = 0; i < 12; i++) {
        const a = 636 + (i % 2) * 81,
          b = 75 + Math.floor(i / 2) * 59;
        const beam = r.pieces.find((p) => !p.egg && p.id === i);
        rect(a, b, 74, 51, beam ? color(beam) : ink);
        if (!beam) continue;
        if (pick >= 0 && group(f, pick).includes(i)) rect(a + 4, b + 4, 66, 43, gold);
        text(tags[i], a + 37, b + 27, 26, ink);
      }
      text(
        r.done
          ? '★'.repeat(stars(f, review < 0 ? log() : record()))
          : r.broken
            ? 'CRACK'
            : pick < 0
              ? 'Pull?'
              : group(f, pick)
                  .map((i) => tags[i])
                  .join(' + '),
        714,
        460,
        29,
        gold,
      );
    }
    function show(actions = 0) {
      const past = review >= 0,
        path = past ? record().slice(0, review) : log();
      r = replay(f, path);
      if (!past && r.done && (!record().length || r.count < record().length))
        s.best[s.page] = path.slice();
      const locked = past || r.broken || r.done;
      preview = locked ? null : move(f, r, pick);
      const active = r.pieces.filter((a) => !a.egg);
      prev.disabled = next.disabled = help.disabled = locked;
      pull.disabled = !preview;
      undo.disabled = again.disabled = past || (!log().length && pick < 0);
      undo.textContent = pick >= 0 ? 'Cancel' : 'Undo';
      toggle.textContent = s.peek ? 'Hide drop' : 'Show drop';
      film.textContent = past ? 'Return' : 'Best rescue';
      film.disabled = !record().length;
      step.hidden = back.hidden = !past;
      step.disabled = !past || review >= record().length;
      back.disabled = review <= 0;
      metrics(
        ['Tree', s.page + 1 + '/14'],
        ['Nested', r.home + '/' + f.nests.length],
        ['Pulls', r.count + ' / ' + f.par],
        ['Best', record().length || '—'],
      );
      let msg = f.links.length
        ? 'Matching colored beams come out together.'
        : 'Select a beam. Eggs can drop two rows safely.';
      if (past) msg = 'Best rescue · left and right step through the pulls.';
      else if (r.broken) msg = 'The drop was too far. Undo and remove a lower support first.';
      else if (r.done) msg = 'All safe! ' + stars(f, path) + '/3 stars. N for the next tree.';
      else if (preview) {
        const drops = r.pieces
          .filter((b) => b.egg)
          .sort((a, b) => a.x - b.x)
          .map((b) => b.y - preview.pieces.find((a) => a.id === b.id).y);
        msg =
          group(f, pick)
            .map((i) => tags[i])
            .join(' + ') +
          (s.peek
            ? ' · Drops ' + drops.join(', ') + (preview.broken ? ' · Too far!' : ' · Safe')
            : ' · Pull this support?');
      }
      say(note ? note + ' ' + msg : msg);
      c.setAttribute(
        'aria-label',
        msg +
          ' Beams ' +
          active
            .map((b) => tags[b.id] + ' row ' + b.y + ' columns ' + (b.x + 1) + ' to ' + (b.x + b.w))
            .join('. '),
      );
      draw();
      score(
        s.best.reduce((sum, a, i) => sum + stars(trees[i], a), 0),
        actions,
      );
    }
    function select(i) {
      if (review >= 0 || !move(f, r, i)) return;
      if (i === pick) {
        pull.click();
        return;
      }
      anim = null;
      pick = i;
      note = '';
      show();
    }
    function cycle(d) {
      const ids = r.pieces
        .filter((b) => !b.egg)
        .map((b) => b.id)
        .sort((a, b) => a - b);
      const k = ids.indexOf(pick);
      select(ids[k < 0 ? (d === 1 ? 0 : ids.length - 1) : (k + d + ids.length) % ids.length]);
    }
    const prev = button('←', () => cycle(-1)),
      next = button('→', () => cycle(1));
    const pull = button('Pull', () => {
      anim = { from: r, t: 0 };
      log().push(pick);
      pick = -1;
      note = '';
      show(1);
    });
    const undo = button('Undo', () => {
      if (pick < 0) log().pop();
      open(0);
    });
    const again = button('Retry', () => {
      log().length = 0;
      open(0);
    });
    const toggle = button('Show drop', () => {
      s.peek = 1 - s.peek;
      show();
    });
    const help = button('Hint', () => {
      anim = null;
      const path = solve(f, r);
      pick = path?.[0] ?? -1;
      note = path ? 'Shortest safe route starts here.' : 'No safe route left. Rewind a pull.';
      show();
    });
    const film = button('Best rescue', () => {
      anim = null;
      pick = -1;
      note = '';
      review = review < 0 ? 0 : -1;
      show();
    });
    const back = button('Back', () => {
        review--;
        anim = null;
        show();
      }),
      step = button('Step', () => {
        anim = { from: r, t: 0 };
        review++;
        show();
      });
    button('Previous', () => open(-1));
    button('Next tree', () => open(1));
    function open(d) {
      s.page = (s.page + d + trees.length) % trees.length;
      f = trees[s.page];
      pick = review = -1;
      anim = null;
      note = '';
      log().length = replay(f, log()).count;
      show();
    }
    const keys = {
      ArrowLeft: () => (review < 0 ? prev.click() : back.click()),
      ArrowRight: () => (review < 0 ? next.click() : step.click()),
      ' ': () => pull.click(),
      p: () => toggle.click(),
      u: () => undo.click(),
      r: () => again.click(),
      v: () => film.click(),
      n: () => open(1),
      z: () => open(-1),
      m: () => help.click(),
    };
    for (const [i, ch] of [...tags.toLowerCase()].entries()) keys[ch] = () => select(i);
    hotkeys(keys);
    c.onpointerdown = (e) => {
      const [a, b] = point(e);
      if (a >= 635 && b >= 75 && b < 429) select(2 * Math.floor((b - 75) / 59) + Number(a >= 715));
      else {
        const hit = r.pieces.find(
          (p) => !p.egg && a >= x(p.x) && a < x(p.x + p.w) && Math.abs(b - y(p.y)) <= 26,
        );
        if (hit) select(hit.id);
      }
    };
    loop((dt) => {
      if (anim) {
        anim.t += dt * 3.2;
        if (anim.t >= 1) anim = null;
        draw();
      }
    });
    guide(
      'Lower every egg to row zero. A drop of three or more rows in one pull cracks it. Beams stay level as long as any part is supported. Pink, blue and purple pairs come out together. Tap a beam twice or choose A–L and press Pull or Space. Match par for three stars, one extra pull for two. P toggles previews, M hints, U undoes, R retries, V replays, N/Z change trees.',
    );
    s.best.forEach((path, i) => {
      const a = replay(trees[i], path);
      if (!a.done || a.count !== path.length) s.best[i] = [];
    });
    open(0);
  }
  if (typeof module !== 'undefined')
    module.exports = { nestfall, settle, make, move, group, solve, replay, trees, stars };
  else root.Cabinets.games.nestfall = nestfall;
})(globalThis);
