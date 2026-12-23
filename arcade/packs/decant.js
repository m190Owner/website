(function (root) {
  'use strict';
  const dyes = ['#ff788d', '#75e5fa', '#ffdd7d', '#a6eb90'];
  const labels = 'RBYG';
  const flip = 16;
  function pour(r, m) {
    if (m === flip) return r.map((c) => [...c].reverse().join(''));
    if (!Number.isInteger(m) || m < 0 || m > 15) return null;
    const a = Math.floor(m / 4),
      b = m % 4,
      src = r[a],
      dst = r[b];
    if (a === b || !src || dst.length === 4) return null;
    let k = 1;
    while (k < 4 - dst.length && src.at(-k - 1) === src.at(-1)) k++;
    const next = r.slice();
    next[a] = src.slice(0, -k);
    next[b] = dst + src.slice(-k);
    return next;
  }
  const same = (a, b) => a.every((s, i) => s === b[i]);
  function replay(f, log) {
    let r = f.start,
      count = 0;
    for (const m of log) {
      if (same(r, f.target)) break;
      const next = pour(r, m);
      if (!next || same(r, next)) break;
      r = next;
      count++;
    }
    return { r, count, done: same(r, f.target) };
  }
  // Reconstruct every legal last pour, including partial pours stopped by a full glass.
  function edges(r, backward, visit) {
    visit(
      r.map((c) => [...c].reverse().join('')),
      flip,
    );
    for (let i = 0; i < 4; i++)
      for (let j = 0; j < 4; j++) {
        if (i === j || !r[i] || r[j].length === 4) continue;
        if (!backward) {
          visit(pour(r, i * 4 + j), i * 4 + j);
          continue;
        }
        for (let k = 1; k <= Math.min(4 - r[j].length, r[i].length); k++) {
          if (r[i].at(-k) !== r[i].at(-1)) break;
          const prev = r.slice(),
            m = 4 * j + i;
          prev[j] += r[i].slice(-k);
          prev[i] = r[i].slice(0, -k);
          if (same(pour(prev, m), r)) visit(prev, m);
        }
      }
  }
  // Grow complete layers in both directions. A meeting in the next
  // layer is on a shortest path since the earlier layers were disjoint.
  function solve(start, target, limit = 20000) {
    if (same(start, target)) return [];
    const q = [[start], [target]],
      paths = [new Map([[start.join('/'), []]]), new Map([[target.join('/'), []]])];
    let total = 0;
    while (q[0].length && q[1].length && total < limit) {
      const b = q[1].length < q[0].length ? 1 : 0,
        next = [];
      for (const r of q[b]) {
        const path = paths[b].get(r.join('/'));
        let found = null;
        edges(r, !!b, (a, m) => {
          const key = a.join('/');
          if (found || paths[b].has(key)) return;
          const p = b ? [m, ...path] : [...path, m];
          const other = paths[1 - b].get(key);
          if (other) {
            found = b ? other.concat(p) : p.concat(other);
            return;
          }
          paths[b].set(key, p);
          next.push(a);
        });
        if (found) return found;
        total++;
      }
      q[b] = next;
    }
    return null;
  }
  const racks = [
    ['First pour', 'RRBB/YYRR/BBYY/', 'RRRR/YY/YYBB/BB', 3],
    ['Sunset', 'RYB/BY/RBR/YR', 'RR/BYY/RBRB/Y', 3],
    ['Taffy', 'RBB/BBY/RRY/Y', 'RBY/BBYB/R/YR', 4],
    ['Orchid', 'RBY/RYB/YYR/BB', 'YY/YBYR/BR/BBR', 5],
    ['Strawberry', 'RRBY/BYY/RRB/YR', 'YYY/BBB/RR/RRRY', 6],
    ['Parakeet', 'YGB/GYR/BYR/BG', 'YYB/BR/GRY/GBG', 6],
    ['Marigold', 'YYR/BYR/GRBY/RB', 'RRY/BYB/GY/RYBR', 7],
    ['Lagoon', 'GBYG/RRBB/YYR/BB', 'GYGY/BBRR/BBRY/B', 8],
    ['Reef', 'YBGB/RRYB/GGYB/R', 'YRRR/BBY/BYGG/GB', 8],
    ['Salt flats', 'BBYR/YGRB/GBRR/YG', 'RRG/GYBB/RYB/BRGY', 9],
    ['Magnolia', 'RBYG/YRBG/GYBR/RR', 'RRYG/YYRB/BR/GBRG', 9],
    ['Hydrangea', 'BBRG/RYYY/RBGG/RG', 'BRGY/RRY/BGG/YBRG', 10],
    ['Dragonfruit', 'RYGY/GGRB/YBRR/GR', 'GRYG/RYRY/BBGG/RR', 13],
    ['Blackberry', 'YGBY/GRBY/RBYR/GG', 'BGGY/YYGR/YBRG/RB', 14],
    ['Watermelon', 'YBBB/YRRB/GGYG/RY', 'BRYG/GRRG/BYYB/BY', 14],
    ['Aurora', 'GRRB/GYBR/RBYG/BG', 'GGBY/GBYR/RBGB/RR', 15],
  ].map(([name, start, target, par]) => ({
    name,
    start: start.split('/'),
    target: target.split('/'),
    par,
  }));
  const stars = (f, moves) => (moves ? 1 + Number(moves <= f.par + 3) + Number(moves <= f.par) : 0);
  function decant(u) {
    const { s, canvas, hotkeys, score, metrics, say, guide, button, loop } = u;
    const { c, rect, text, line, dot, point } = canvas('Four glasses and four color recipes', 800, 470);
    const ink = '#15192f',
      lilac = '#aea2e9',
      cream = '#fff7de',
      mint = '#8ef4ce',
      gold = '#ffcf6f',
      panel = '#2c3054';
    const log = () => s.logs[s.page],
      record = () => s.best[s.page];
    const X = (i) => 103 + 198 * i;
    let f,
      r,
      review = -1,
      note = '',
      tip = -1,
      anim = null;
    const selected = () => s.pick[s.page] - 1;
    function glass(x, y, w, h, a, col, main) {
      rect(x - w / 2 - 5, y - h * 4 - 2, w + 10, h * 4 + 8, col);
      rect(x - w / 2, y - h * 4 - 3, w, h * 4 + 4, ink);
      for (let i = 0; i < 4; i++) {
        const py = y - h * (i + 1);
        rect(x - w / 2 + 4, py + 1, w - 8, h - 2, i < a.length ? dyes[labels.indexOf(a[i])] : panel);
        if (a[i]) text(a[i], x, py + h / 2 + 1, main ? 25 : 20, ink);
      }
      rect(x - w / 2 + 7, y - h * 4 + 3, 6, h * 4 - 7, '#ffffff40');
      rect(x - w / 2 - 10, y - h * 4 - 5, w + 20, 6, col);
    }
    function draw() {
      rect(0, 0, 800, 470, ink);
      for (let i = 0; i < 4; i++) {
        const x = X(i),
          p = selected(),
          correct = r[i] === f.target[i];
        const src = review < 0 && p === i,
          available = p >= 0 && p !== i && r[i].length < 4;
        const col = src || tip === i ? gold : correct ? mint : available ? lilac : '#747fae';
        rect(x - 90, 11, 180, 146, correct ? '#294d50' : panel);
        text(correct ? '✓ MATCH' : 'ORDER ' + (i + 1), x, 34, 21, correct ? mint : cream);
        glass(x, 140, 83, 20, f.target[i], correct ? mint : lilac, false);
        const offset = src ? -12 : 0;
        glass(x, 391 + offset, 128, 46, r[i], col, true);
        rect(x - 81, 411, 162, 46, col);
        let tag = String(i + 1);
        if (src) tag += ' · FROM';
        else if (available) {
          const n = pour(r, p * 4 + i)[i].length - r[i].length;
          tag += ' · +' + n;
        }
        text(tag, x, 435, 24, ink);
      }
      if (anim) {
        const t = anim.t;
        if (anim.m === flip) {
          rect(0, 158, 800, 35, ink);
          text('↕   FLIP   ↕', 400, 174, 25, gold);
        } else {
          const a = X(Math.floor(anim.m / 4)),
            b = X(anim.m % 4);
          line(a, 179, b, 179, cream, 2);
          dot(a + (b - a) * t, 179, 12, anim.col);
        }
      }
    }
    function show(actions = 0) {
      const watching = review >= 0,
        path = watching ? record().slice(0, review) : log(),
        a = replay(f, path);
      r = a.r;
      if (!watching && a.done && (!record().length || log().length < record().length))
        s.best[s.page] = log().slice();
      const locked = watching || a.done || path.length >= 60,
        p = selected();
      keys.forEach((b, j) => (b.disabled = locked || (p < 0 ? !r[j] : j !== p && r[j].length === 4)));
      invert.disabled = locked || same(r, pour(r, flip));
      undo.disabled = retry.disabled = watching || (!path.length && p < 0);
      hint.disabled = locked;
      film.disabled = !record().length;
      film.textContent = watching ? 'Return' : 'Best mix';
      back.hidden = step.hidden = !watching;
      back.disabled = review <= 0;
      step.disabled = !watching || review >= record().length;
      metrics(
        ['Rack', s.page + 1 + '/16'],
        ['Moves', path.length + ' / ' + f.par],
        ['Matching', r.filter((s, i) => s === f.target[i]).length + '/4'],
        ['Best', record().length || '—'],
      );
      let msg = watching
        ? 'Replay · step with left and right.'
        : a.done
          ? 'Delivered! ' + stars(f, path.length) + '/3 stars. N for the next order.'
          : locked
            ? 'Out of moves. Undo or retry.'
            : note ||
              (p < 0
                ? 'Match each glass to the order above it. Pick a source.'
                : 'Glass ' + (p + 1) + ' selected. Choose a destination or tap again to cancel.');
      say(f.name + ' · ' + msg);
      c.setAttribute(
        'aria-label',
        msg +
          ' Bottom to top. ' +
          r
            .map(
              (v, i) => 'Glass ' + (i + 1) + ' ' + (v || 'empty') + ' needs ' + (f.target[i] || 'empty'),
            )
            .join('. '),
      );
      draw();
      score(
        s.best.reduce((s, a, i) => s + stars(racks[i], a.length), 0),
        actions,
      );
    }
    function clear() {
      tip = -1;
      note = '';
      anim = null;
      s.pick[s.page] = 0;
    }
    function submit(m) {
      const a = pour(r, m);
      if (!a || same(r, a)) return;
      clear();
      anim = { m, t: 0, col: m === flip ? cream : dyes[labels.indexOf(r[Math.floor(m / 4)].at(-1))] };
      log().push(m);
      show(1);
    }
    function pick(i) {
      const p = selected();
      if (p === i) {
        clear();
        show();
      } else if (p < 0) {
        clear();
        s.pick[s.page] = i + 1;
        show();
      } else submit(p * 4 + i);
    }
    const keys = [1, 2, 3, 4].map((n, i) => button('Glass ' + n, () => pick(i)));
    const invert = button('Flip all', () => submit(flip));
    const undo = button('Undo', () => {
      if (selected() < 0) log().pop();
      clear();
      show();
    });
    const retry = button('Retry', () => {
      log().length = 0;
      clear();
      show();
    });
    const hint = button('Hint', () => {
      clear();
      const path = solve(r, f.target);
      if (!path) note = 'Try undoing a pour. No short route found from here.';
      else if (path[0] === flip) note = 'Flip every glass. Each stack reverses.';
      else {
        const m = path[0];
        s.pick[s.page] = 1 + Math.floor(m / 4);
        tip = m % 4;
        note = 'Pour glass ' + (selected() + 1) + ' into ' + (tip + 1) + '.';
      }
      show();
    });
    const film = button('Best mix', () => {
      clear();
      review = review >= 0 ? -1 : 0;
      show();
    });
    const back = button('Back', () => {
        review--;
        show();
      }),
      step = button('Step', () => {
        review++;
        show();
      });
    button('Previous', () => open(-1));
    button('Next order', () => open(1));
    function open(d) {
      s.page = (s.page + d + 16) % 16;
      f = racks[s.page];
      tip = review = -1;
      note = '';
      anim = null;
      const a = replay(f, log());
      log().length = a.count;
      if (a.done || a.count >= 60 || !a.r[selected()]) s.pick[s.page] = 0;
      show();
    }
    hotkeys({
      1: () => keys[0].click(),
      2: () => keys[1].click(),
      3: () => keys[2].click(),
      4: () => keys[3].click(),
      f: () => invert.click(),
      u: () => undo.click(),
      h: () => hint.click(),
      r: () => retry.click(),
      v: () => film.click(),
      ArrowLeft: () => back.click(),
      ArrowRight: () => step.click(),
      j: () => open(-1),
      n: () => open(1),
    });
    c.onpointerdown = (e) => keys[Math.min(3, Math.max(0, Math.floor(point(e)[0] / 200)))].click();
    loop((dt) => {
      if (anim) {
        anim.t += dt * 3;
        if (anim.t >= 1) anim = null;
        draw();
      }
    });
    guide(
      'Build the four orders shown above the glasses. Tap a source then a destination or use 1–4. The whole matching top layer pours until the glass fills, even onto another color. Flip all (F) reverses every glass in place. Each pour or flip costs one move. Hit par for three stars, or finish within three extra moves for two. H hints, U undoes, R retries, V replays and N/J change orders.',
    );
    s.best.forEach((path, i) => {
      const a = replay(racks[i], path);
      if (!a.done || path.length !== a.count) s.best[i] = [];
    });
    open(0);
  }
  if (typeof module !== 'undefined')
    module.exports = { decant, racks, stars, pour, replay, same, solve, edges, flip };
  else root.Cabinets.games.decant = decant;
})(globalThis);
