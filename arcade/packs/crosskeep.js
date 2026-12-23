(function (root) {
  'use strict';
  const directions = ['Up', 'Right', 'Down', 'Left'];
  function step(i, d) {
    if ((d === 1 && i % 6 === 5) || (d === 3 && i % 6 === 0)) return -1;
    const j = i + [-6, 1, 6, -1][d];
    return j >= 0 && j < 36 ? j : -1;
  }
  function make(name, rows) {
    const tiles = rows.join('');
    return {
      name,
      rows,
      rocks: [...tiles].flatMap((v, i) => (v === '#' ? [i] : [])),
      start: {
        hero: tiles.indexOf('@'),
        guns: [...tiles].flatMap((v, i) => (v === 'X' ? [i] : [])),
        shield: 1,
      },
    };
  }
  // Cannons lock on before the knight moves. The first obstruction absorbs the
  // shot, even when another cannon destroys that obstruction in the same volley.
  function rays(f, r) {
    const out = [];
    for (let d = 0; d < 4; d++) {
      let i = step(r.hero, d);
      while (i !== -1 && !f.rocks.includes(i)) {
        if (r.guns.includes(i)) {
          let p = step(i, (d + 2) % 4);
          const cells = [];
          while (p !== -1 && !f.rocks.includes(p)) {
            cells.push(p);
            if (r.guns.includes(p)) break;
            p = step(p, (d + 2) % 4);
          }
          out.push({ source: i, cells });
          break;
        }
        i = step(i, d);
      }
    }
    return out;
  }
  function turn(f, r, code, shots = rays(f, r)) {
    if (!r.guns.length || code < 0 || code > 4 || !Number.isInteger(code)) return null;
    const mirror = code === 4;
    const hero = mirror ? r.hero : step(r.hero, code);
    if (
      hero === -1 ||
      r.guns.includes(hero) ||
      f.rocks.includes(hero) ||
      (mirror && (!r.shield || !shots.length))
    )
      return null;
    const hit = !mirror && shots.some((s) => s.cells.includes(hero));
    const broken = shots
      .map((s) => (mirror ? s.source : s.cells.at(-1)))
      .filter((n) => r.guns.includes(n));
    const guns = r.guns.filter((i) => !broken.includes(i));
    return { hero, guns, shield: r.shield - Number(mirror), hit, broken };
  }
  function replay(f, log) {
    let r = f.start,
      used = 0;
    for (const code of log) {
      if (r.hit) break;
      const next = turn(f, r, code);
      if (!next) break;
      r = next;
      used++;
    }
    return { ...r, used };
  }
  function solve(f, start = f.start) {
    if (start.hit) return null;
    const q = [{ r: start, path: [] }],
      seen = new Set();
    for (let j = 0; j < q.length; j++) {
      const { r, path } = q[j];
      if (!r.guns.length) return path;
      const key = r.hero + ':' + r.shield + ':' + r.guns.join();
      if (seen.has(key)) continue;
      seen.add(key);
      const shots = rays(f, r);
      for (let i = 0; i < 5; i++) {
        const v = turn(f, r, i, shots);
        if (!v || v.hit || (!v.shield && v.guns.length === 1)) continue;
        q.push({ r: v, path: [...path, i] });
      }
    }
    return null;
  }
  const fields = [
    ['Crossfire', ['......', '......', 'X....X', '......', '......', '@.....']],
    ['The third eye', ['......', '..X.X.', '......', '......', '.X.@..', '......']],
    ['Back wall', ['.#..X.', 'X..X..', '#..#..', '#....@', '......', '......']],
    ['Split stairs', ['...###', '..X.X.', '.X....', '....#.', '...@..', '.X..#.']],
    ['Cornered', ['X.....', '....#.', '......', 'X#....', '..X@.#', '#.#X.#']],
    ['Side door', ['X.X@.#', '......', '..X..X', '......', '......', '.X#...']],
    ['Twin arches', ['..X.X#', '...X..', '..#...', '.#....', '.@.XX.', '......']],
    ['Bell tower', ['...##.', '#..#..', '...X.X', 'X..X..', '....X.', '..X.@.']],
    ['Gatehouse', ['@.X...', '..#..#', '.X....', '.X..X.', 'X.#..#', '.X.#..']],
    ['Arrow slits', ['..X..X', '##X...', '#X..@#', '....#.', '....#.', 'XX...X']],
    ['Vault', ['X...X.', 'X...##', '......', 'XX.@..', '....X.', '.X....']],
    ['Rose court', ['#.@..X', '..X...', '.##...', 'X.XX.X', '...X.X', '......']],
    ['Inner keep', ['.X.XX.', 'X...##', '..@...', 'X.#X..', '.X.X#.', '......']],
    ['Tower walk', ['X.X#..', '...X..', '###..@', '..X..X', '.#..X.', 'X..X.X']],
    ['High garden', ['X..X.X', 'X.#.##', 'X....@', '...X.#', 'X##...', '.X..X.']],
    ['Last stand', ['XXX#..', '.....X', '...X.X', '.X#...', '..X..X', 'X.@...']],
  ].map(([name, rows]) => make(name, rows));
  function crosskeep(u) {
    const { s, canvas, metrics, guide, button, score, hotkeys, say } = u;
    const { c, rect, line, text, dot, point } = canvas('Six by six castle courtyard', 800, 562);
    const mint = '#91f7c6',
      gold = '#ffda79',
      pale = '#fff8ed',
      dark = '#12172e',
      red = '#ff708c',
      blue = '#7cd8fb';
    const pos = (i) => [55 + (i % 6) * 88, 60 + Math.floor(i / 6) * 88];
    const log = () => s.logs[s.page],
      best = () => s.best[s.page];
    let f,
      r,
      par,
      shots,
      review = -1,
      hint = -1;
    function diamond(x, y, color, size) {
      for (let i = 0; i < 2; i++) {
        line(x - size + i * 2 * size, y, x, y - size, color, 5);
        line(x - size + i * 2 * size, y, x, y + size, color, 5);
      }
    }
    function draw() {
      rect(0, 0, 800, 562, '#231f39');
      const aimed = shots.map((v) => v.source),
        targets = shots.flatMap((v) => v.cells);
      for (let i = 0; i < 36; i++) {
        const [x, y] = pos(i);
        rect(
          x - 42,
          y - 42,
          84,
          84,
          targets.includes(i) ? '#66314d' : (i + Math.floor(i / 6)) % 2 ? '#262f49' : '#313858',
        );
        if (f.rocks.includes(i)) {
          rect(x - 40, y - 40, 80, 80, dark);
          for (let j = 0; j < 3; j++) {
            rect(x - 37, y - 37 + j * 26, 74, 22, '#716887');
            rect(x - 37, y - 37 + j * 26, 74, 4, '#aea2b8');
            rect(x - 20 + (j % 2) * 32, y - 37 + j * 26, 4, 22, dark);
          }
        }
      }
      for (const { source, cells } of shots) {
        const [a, b] = pos(source),
          [x, y] = pos(cells.at(-1));
        line(a, b, x, y, red, 5);
        for (const cell of cells) {
          const [cx, cy] = pos(cell);
          dot(cx, cy, 7, red);
        }
      }
      for (const i of r.guns) {
        const [x, y] = pos(i),
          active = aimed.includes(i),
          color = active ? gold : red;
        rect(x - 29, y - 28, 58, 58, dark);
        rect(x - 25, y - 24, 50, 49, '#884563');
        dot(x, y, 21, color);
        dot(x, y, 15, dark);
        if (active) {
          const [a, b] = pos(r.hero),
            dx = Math.sign(a - x),
            dy = Math.sign(b - y);
          line(x, y, x + dx * 33, y + dy * 33, color, 17);
          line(
            x + dx * 27 - dy * 12,
            y + dy * 27 + dx * 12,
            x + dx * 27 + dy * 12,
            y + dy * 27 - dx * 12,
            pale,
            6,
          );
        }
        if (targets.includes(i)) text('×', x, y, 38, pale);
      }
      const [x, y] = pos(r.hero);
      dot(x, y, 33, dark);
      rect(x - 17, y - 23, 34, 27, r.hit ? red : mint);
      rect(x - 22, y - 9, 44, 11, dark);
      rect(x - 10, y - 7, 6, 6, pale);
      rect(x + 4, y - 7, 6, 6, pale);
      rect(x - 19, y + 4, 38, 17, blue);
      if (r.shield) diamond(x + 14, y + 11, gold, 13);
      if (r.hit) {
        line(x - 24, y - 25, x + 24, y + 25, red, 8);
        line(x + 24, y - 25, x - 24, y + 25, red, 8);
      }
      if (review < 0 && !r.hit)
        for (let d = 0; d < 4; d++) {
          const v = turn(f, r, d, shots);
          if (!v) continue;
          const [a, b] = pos(v.hero);
          dot(a, b, 22, dark);
          text(['↑', '→', '↓', '←'][d], a, b, 35, v.hit ? red : mint);
          if (hint === d) diamond(a, b, gold, 33);
        }
      rect(546, 14, 242, 531, dark);
      text(f.name, 667, 57, 27, pale);
      text('PAR ' + par, 667, 103, 28, gold);
      text('VOLLEY', 667, 170, 24, red);
      text(shots.length + ' armed', 667, 209, 29, pale);
      const n = new Set(targets.filter((i) => r.guns.includes(i))).size;
      text(n + ' in line', 667, 252, 27, red);
      rect(561, 295, 212, 117, hint === 4 ? gold : r.shield ? '#234e64' : '#32324c');
      diamond(667, 327, hint === 4 ? dark : r.shield ? gold : '#69688a', 20);
      text(
        r.shield ? 'Reflect' : 'Spent',
        667,
        381,
        32,
        hint === 4 ? dark : r.shield ? mint : '#b2aec4',
      );
      text(
        review >= 0
          ? 'REPLAY'
          : r.hit
            ? 'HIT'
            : !r.guns.length
              ? 'CLEAR'
              : hint >= 0
                ? directions[hint] || 'Mirror'
                : 'AIM LOCKED',
        667,
        464,
        28,
        r.hit ? red : mint,
      );
      text('Best ' + (best().length || '–'), 667, 508, 25, pale);
      c.setAttribute(
        'aria-label',
        'Knight on row ' +
          (Math.floor(r.hero / 6) + 1) +
          ', column ' +
          ((r.hero % 6) + 1) +
          '. ' +
          shots.length +
          ' cannons aimed. ' +
          n +
          ' targets in crossfire.',
      );
    }
    function stars(n, p) {
      return !n ? 0 : n === p ? 3 : n <= p + 3 ? 2 : 1;
    }
    const pars = fields.map((v) => solve(v).length);
    function show(actions = 0) {
      const logNow = review >= 0 ? best().slice(0, review) : log();
      r = replay(f, logNow);
      shots = r.hit ? [] : rays(f, r);
      const win = !r.guns.length && !r.hit,
        locked = win || r.hit || review >= 0 || r.used >= 60;
      if (win && review < 0 && (!best().length || r.used < best().length))
        s.best[s.page] = log().slice();
      const total = s.best.reduce((sum, v, i) => sum + stars(v.length, pars[i]), 0);
      metrics(
        ['Keep', s.page + 1 + '/16'],
        ['Guns', r.guns.length],
        ['Turns', r.used + '/' + par],
        ['Stars', total + '/48'],
      );
      moves.forEach((b, i) => {
        const v = turn(f, r, i, shots);
        b.disabled = locked || !v;
        b.textContent = (directions[i] || 'Reflect') + (v?.hit ? ' !' : '');
        b.style.color = v?.hit ? red : '';
      });
      undo.disabled = reset.disabled = review >= 0 || !log().length;
      tip.disabled = locked;
      watch.disabled = !best().length;
      watch.textContent = review >= 0 ? 'Return' : 'Best run';
      back.hidden = next.hidden = review < 0;
      back.disabled = review <= 0;
      next.disabled = review < 0 || review >= best().length;
      let msg = shots.length
        ? 'Step off the red lines. Cannons marked × will take a hit.'
        : 'Walk into a cannon’s row or column to bait its next shot.';
      if (!s.page && !r.used)
        msg = 'Step right, then walk up between the two cannons. Dodge up or down once they lock on.';
      if (r.broken?.length) msg = r.broken.length + ' destroyed. ' + msg;
      if (review >= 0)
        msg = 'Best run · Turn ' + review + ' of ' + best().length + '. Use left and right to review.';
      else if (r.hit) msg = 'Caught in the volley. Undo with U to try another move.';
      else if (win)
        msg =
          ['', 'Bronze', 'Silver', 'Gold'][stars(r.used, par)] +
          ' · Keep clear in ' +
          r.used +
          ' turns! N continues.';
      else if (r.used >= 60) msg = 'Out of turns. Rewind or restart the keep.';
      else if (hint === -2) msg = 'No escape from here. Undo a move or save the mirror for later.';
      else if (hint >= 0)
        msg = 'A shortest way out starts with ' + (directions[hint] || 'Reflect') + '.';
      say(msg);
      draw();
      score(total, actions);
    }
    function play(i) {
      log().push(i);
      hint = -1;
      show(1);
    }
    const moves = [...directions, 'Reflect'].map((label, i) => button(label, () => play(i)));
    const undo = button('Undo', () => {
      log().pop();
      hint = -1;
      show();
    });
    const tip = button('Hint', () => {
      hint = solve(f, r)?.[0] ?? -2;
      show();
    });
    const reset = button('Retry', () => {
      log().length = 0;
      hint = -1;
      show();
    });
    const watch = button('Best run', () => {
      review = review < 0 ? 0 : -1;
      hint = -1;
      show();
    });
    const back = button('Back', () => {
        review--;
        show();
      }),
      next = button('Step', () => {
        review++;
        show();
      });
    function visit(delta) {
      s.page = (s.page + delta + fields.length) % fields.length;
      f = fields[s.page];
      par = pars[s.page];
      review = hint = -1;
      log().length = replay(f, log()).used;
      const v = replay(f, best());
      if (v.guns.length || v.hit || v.used !== best().length) s.best[s.page] = [];
      show();
    }
    button('Previous', () => visit(-1));
    button('Next keep', () => visit(1));
    const keys = {
      u: () => undo.click(),
      r: () => reset.click(),
      h: () => tip.click(),
      v: () => watch.click(),
      n: () => visit(1),
      j: () => visit(-1),
      f: () => moves[4].click(),
    };
    directions.forEach((d, i) => {
      keys['wdsa'[i]] = () => moves[i].click();
      keys['Arrow' + d] = () => {
        if (review >= 0) {
          if (i === 1) next.click();
          if (i === 3) back.click();
        } else moves[i].click();
      };
    });
    hotkeys(keys);
    c.onpointerdown = (e) => {
      const [a, b] = point(e);
      if (a >= 561 && a <= 773 && b >= 295 && b <= 412) {
        moves[4].click();
        return;
      }
      for (let i = 0; i < 4; i++) {
        const n = step(r.hero, i);
        if (n < 0) continue;
        const [x, y] = pos(n);
        if (Math.abs(a - x) < 42 && Math.abs(b - y) < 42) moves[i].click();
      }
    };
    guide(
      'Bait the cannons into firing at each other. They lock on before each step. A shot travels until it hits a wall or another cannon. Tap a neighboring square or use arrows or WASD. Red arrows and ! mean danger. Reflect (F) once per keep to destroy all armed cannons. Clear in par for gold, within three for silver. U undoes, R restarts, H hints, V reviews your best, N/J change keeps.',
    );
    visit(0);
  }
  if (typeof module !== 'undefined')
    module.exports = { crosskeep, fields, step, turn, solve, rays, make, replay };
  else root.Cabinets.games.crosskeep = crosskeep;
})(globalThis);
