(function (root) {
  'use strict';
  const dirs = [-7, 1, 7, -1],
    begin = { at: 42, z: 0, stars: 0, on: 0 };
  function house(seed, levels) {
    function roll(n) {
      seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
      return Math.floor((seed * n) / 4294967296);
    }
    const pool = Array.from({ length: 49 }, (_, i) => i).filter((i) => i !== 42 && i !== 6);
    const pick = () => pool.splice(roll(pool.length), 1)[0];
    const floor = Array(49).fill('.');
    floor[42] = 'H';
    floor[6] = '>';
    const frame = pick();
    floor[frame] = '@';
    const gems = Array.from({ length: levels }, pick);
    const pads = levels > 2 ? 2 : 1;
    for (let k = 0; k < pads; k++) {
      floor[pick()] = 'ab'[k];
      for (let j = 0; j < 2; j++) floor[pick()] = 'AB'[k];
    }
    for (let j = 0; j < levels; j++) floor[pick()] = String(j + 1);
    for (let j = 0; j < 13; j++) floor[pick()] = '#';
    return { floor, gems, frame, levels };
  }
  const complete = (h, p) => p.z === 0 && p.at === 42 && p.stars === (1 << h.levels) - 1;
  function move(h, p, d) {
    let { at, z, stars, on } = p;
    if (d === 4) {
      if (at === h.frame && z + 1 < h.levels) {
        z++;
        at = 42;
      } else if (at === 6 && z > 0) {
        z--;
        at = h.frame;
      } else return null;
    } else {
      if (!Number.isInteger(d) || d < 0 || d > 3) return null;
      const to = at + dirs[d],
        v = h.floor[to];
      if (!v || v === '#' || Math.abs((at % 7) - (to % 7)) > 1) return null;
      if (v >= '1' && v <= '4' && Number(v) !== z + 1) return null;
      if (v === 'A' || v === 'B') {
        if (!(on & (v === 'A' ? 1 : 2))) return null;
      }
      if (v === 'a' || v === 'b') on ^= v === 'a' ? 1 : 2;
      at = to;
    }
    if (at === h.gems[z]) stars |= 1 << z;
    return { at, z, stars, on };
  }
  function solve(h, start = begin) {
    const key = (p) => ((p.z * 49 + p.at) * 16 + p.stars) * 4 + p.on;
    const seen = new Set([key(start)]),
      q = [{ p: start, path: '' }];
    for (let j = 0; j < q.length; j++) {
      const { p, path } = q[j];
      if (complete(h, p)) return path;
      for (let d = 0; d <= 4; d++) {
        const next = move(h, p, d);
        if (!next || seen.has(key(next))) continue;
        seen.add(key(next));
        q.push({ p: next, path: path + d });
      }
    }
    return null;
  }

  const plans = [
    [22, 2, 'Through the frame'],
    [43, 2, 'The blue stairs'],
    [9, 2, 'A distant latch'],
    [2, 2, 'Coming home'],
    [26, 3, 'Before the climb'],
    [75, 3, 'False landing'],
    [52, 3, 'Crossed keys'],
    [2, 3, 'Inside out'],
    [196, 4, 'The gallery'],
    [155, 4, 'A folding map'],
    [148, 4, 'First is last'],
    [274, 4, 'House of echoes'],
  ];
  const design = (i) => house(plans[i][0] * 17417, plans[i][1]);
  function replay(h, path) {
    let p = begin;
    for (const d of path) {
      if (complete(h, p)) return null;
      p = move(h, p, +d);
      if (!p) return null;
    }
    return p;
  }
  function nested(u) {
    const { s, canvas, button, metrics, guide, score, say, loop, hotkeys } = u;
    const { c, rect, text, dot, line, point } = canvas(
      'Rooms within rooms. The tiled frame shrinks you. Escape at the upper-right stair.',
      752,
      454,
    );
    const palette = ['#78e6d9', '#f6a7da', '#a3bcff', '#fbc28d'],
      gold = '#ffda84',
      dark = '#131934',
      white = '#fffaed';
    const labels = ['↑', '→', '↓', '←', 'Enter'],
      words = ['up', 'right', 'down', 'left', 'through the portal'];
    let h = design(s.plan),
      p = replay(h, s.path),
      par = solve(h).length,
      glide = 0,
      fade = 0,
      dirty = true;
    if (!p) {
      p = begin;
      s.path = '';
    }
    const won = () => complete(h, p);
    function guidance() {
      if (won())
        return say(
          'Home in ' +
            s.path.length +
            ' moves. ' +
            (s.path.length === par ? 'Perfect route!' : s.path.length - par + ' above par.'),
        );
      if (p.stars === (1 << h.levels) - 1 && !p.z)
        return say('All stars found. Get home to H in copy 1.');
      if (p.at === h.frame && p.z < h.levels - 1)
        return say('Press Enter to step into the miniature. It starts at its own H.');
      if (p.at === 6 && p.z) return say('Use Return to climb out. You will land on the larger frame.');
      if (p.stars === (1 << h.levels) - 1) return say('All stars found. Get home to H in copy 1.');
      if (s.plan === 0 && p.z === 0 && p.stars === 0 && p.at === 42)
        return say('Go up twice to collect the gold star. Step down onto the miniature and enter.');
      say('Collect one star in each copy. Switches open matching doors in every room.');
    }
    function update() {
      const done = won(),
        bit = 1 << s.plan;
      if (done) {
        s.solved |= bit;
        if (s.path.length === par) s.perfect |= bit;
      }
      metrics(
        ['House', s.plan + 1 + ' / 12'],
        ['Copy', p.z + 1 + ' / ' + h.levels],
        ['Moves', s.path.length],
        ['Par', par],
      );
      arrows.forEach((b, i) => (b.disabled = done || !move(h, p, i)));
      enter.disabled = done || !move(h, p, 4);
      enter.textContent = p.at === 6 && p.z ? 'Return' : 'Enter';
      undo.disabled = clear.disabled = !s.path;
      hint.disabled = done;
      prev.disabled = !s.plan;
      next.disabled = s.plan === 11 || !(s.solved & bit);
      score(s.solved.toString(2).split('1').length - 1);
      dirty = true;
    }
    function step(d) {
      if (won()) return;
      if (s.path.length >= 512) return say('The notebook is full. Undo or reset this house.');
      const q = move(h, p, d);
      if (!q) return say('That way is blocked. A number admits only the matching copy.');
      const stars = p.stars,
        switches = p.on;
      if (d === 4) {
        glide = q.z > p.z ? 1 : -1;
        fade = 1;
      }
      p = q;
      s.path += d;
      update();
      if (stars !== p.stars && p.stars !== (1 << h.levels) - 1)
        say(
          'Star ' +
            (p.z + 1) +
            ' secured. ' +
            (p.z ? 'The stair is in the upper right.' : 'Now enter the miniature.'),
        );
      else if (switches !== p.on)
        say(
          ((p.on ^ switches) === 1 ? 'A' : 'B') +
            (p.on & (switches ^ p.on) ? ' opened' : ' closed') +
            ' in every copy.',
        );
      else guidance();
    }
    function reset(path = '') {
      p = replay(h, path) || begin;
      s.path = path;
      fade = 0;
      update();
      guidance();
    }
    const arrows = labels.slice(0, 4).map((l, d) => button(l, () => step(d)));
    const enter = button('Enter', () => step(4)),
      undo = button('Undo', () => reset(s.path.slice(0, -1)));
    const hint = button('Hint', () => {
      const answer = solve(h, p);
      if (!answer) return say('This position has no route home. Undo until a path opens.');
      const d = +answer[0];
      say(
        (d === 4 ? enter.textContent : 'Move ' + words[d]) +
          ' · ' +
          answer.length +
          ' moves to home from here.',
      );
    });
    const clear = button('Reset house', () => reset());
    function change(dir) {
      s.plan += dir;
      h = design(s.plan);
      par = solve(h).length;
      reset();
    }
    const prev = button('‹ House', () => change(-1)),
      next = button('Next house ›', () => change(1));
    hotkeys({
      ArrowLeft: () => step(3),
      ArrowRight: () => step(1),
      ArrowDown: () => step(2),
      ArrowUp: () => step(0),
      Enter: () => {
        if (document.activeElement?.tagName !== 'BUTTON') step(4);
      },
      ' ': () => step(4),
      z: () => undo.click(),
    });
    c.onpointerdown = (e) => {
      const [x, y] = point(e);
      if (x < 16 || x >= 436 || y < 17 || y >= 437) return;
      const i = Math.floor((y - 17) / 60) * 7 + Math.floor((x - 16) / 60);
      if (i === p.at) return step(4);
      const d = dirs.indexOf(i - p.at);
      if (d !== -1) step(d);
    };
    guide(
      'Collect a star in each nested copy and finish on H in copy 1. Use the arrows or tap a neighboring square. Stand on the miniature and press Enter or Space to shrink. Use the pink stair in the upper right to return. A letter pad toggles all doors with that letter. A numbered tile accepts only that copy. Z undoes even a change of scale. Switching houses resets your current route.',
    );
    function room(z, left, top, size, mini) {
      const k = size / 7,
        accent = palette[z],
        border = Math.max(1, k * 0.028);
      rect(left - 2, top - 2, size + 4, size + 4, accent);
      for (let i = 0; i < 49; i++) {
        const v = h.floor[i],
          x = left + (i % 7) * k,
          y = top + Math.floor(i / 7) * k;
        const cell = (dx, dy, w, h, col) => rect(x + dx * k, y + dy * k, k * w, k * h, col);
        const label = (str, col) => text(str, x + k / 2, y + k / 2, k * 0.44, col);
        const gate = v === 'A' || v === 'B',
          switcher = v === 'a' || v === 'b',
          key = v.toUpperCase() === 'A' ? 1 : 2;
        const number = v >= '1' && v <= '4',
          wall = v === '#' || (gate && !(p.on & key)) || (number && +v !== z + 1);
        rect(x, y, k, k, dark);
        rect(
          x + border,
          y + border,
          k - 2 * border,
          k - 2 * border,
          wall ? '#3d4766' : i % 2 ? '#222748' : '#282e50',
        );
        if (v === '#') {
          cell(0.04, 0.05, 0.92, 0.12, '#647196');
          cell(0.04, 0.82, 0.92, 0.13, '#313753');
        }
        if (gate || switcher) {
          const tint = key === 1 ? '#ff9769' : '#a6c1ff';
          if (switcher) cell(0.1, 0.58, 0.8, 0.24, tint);
          else
            for (let j = 0; j < 4; j++)
              cell(0.14 + 0.21 * j, 0.13, 0.08, p.on & key ? 0.12 : 0.74, '#11172d');
          if (!mini) label(v, gate ? tint : white);
        }
        if (number && !mini) label(v, wall ? '#8998b9' : accent);
        if (v === 'H' && !mini) label('H', z ? '#9db3cd' : accent);
        if (v === '>') {
          for (let j = 0; j < 4; j++)
            cell(0.14 + 0.18 * j, 0.72 - 0.17 * j, 0.21, 0.13, z ? '#ff9ecd' : '#616b88');
        }
        if (v === '@') {
          if (!mini && z < h.levels - 1) room(z + 1, x + k * 0.1, y + k * 0.1, k * 0.8, true);
          else {
            cell(0.12, 0.12, 0.76, 0.76, z === h.levels - 1 ? '#384968' : accent);
            cell(0.29, 0.29, 0.42, 0.42, dark);
          }
        }
        if (i === h.gems[z] && !(p.stars & (1 << z))) {
          if (mini) cell(0, 0, 1, 1, gold);
          else {
            dot(x + k / 2, y + k / 2, k * 0.32, '#ffe06b30');
            label('★', gold);
          }
        }
        if (!mini && i === p.at) {
          cell(0.29, 0.23, 0.42, 0.43, accent);
          cell(0.2, 0.65, 0.6, 0.21, accent);
          cell(0.38, 0.36, 0.1, 0.13, dark);
          cell(0.56, 0.36, 0.1, 0.13, dark);
          if (v === '@' || v === '>') cell(0.07, 0.9, 0.86, 0.07, gold);
        }
      }
    }
    function draw() {
      rect(0, 0, 752, 454, dark);
      room(p.z, 16, 17, 420, false);
      text(plans[s.plan][2], 596, 36, 22, white);
      if (p.z < h.levels - 1) {
        text('INSIDE', 596, 78, 17, palette[p.z + 1]);
        room(p.z + 1, 496, 102, 200, true);
      } else {
        for (let i = 0; i < 6; i++) {
          const size = 200 - i * 27;
          rect(596 - size / 2, 202 - size / 2, size, size, palette[i % 4]);
          rect(599 - size / 2, 205 - size / 2, size - 6, size - 6, dark);
        }
        text('INNERMOST', 596, 78, 18, gold);
      }
      for (let i = 0; i < h.levels; i++) {
        const x = 596 + (i - (h.levels - 1) / 2) * 57;
        rect(x - 22, 327, 44, 46, i === p.z ? palette[i] : '#3a4465');
        text(p.stars & (1 << i) ? '★' : String(i + 1), x, 350, 25, i === p.z ? dark : gold);
      }
      text(won() ? 'HOME' : p.z ? 'STAIR TO RETURN' : 'FRAME TO ENTER', 596, 405, 20, palette[p.z]);
      if (fade > 0) {
        const q = glide > 0 ? fade : 1 - fade,
          k = 46 + 374 * (1 - q),
          at = h.frame;
        const x = 16 + q * ((at % 7) * 60 + 7),
          y = 17 + q * (Math.floor(at / 7) * 60 + 7);
        rect(x, y, k, k, '#98fff12b');
        for (const d of [0, k]) {
          line(x, y + d, x + k, y + d, white);
          line(x + d, y, x + d, y + k, white);
        }
      }
    }
    update();
    guidance();
    loop((dt) => {
      if (dirty || fade > 0) {
        fade = Math.max(0, fade - dt * 4);
        draw();
        dirty = false;
      }
    });
  }
  if (typeof module !== 'undefined')
    module.exports = { nested, plans, design, move, replay, complete, solve, begin };
  else root.Cabinets.games.nested = nested;
})(globalThis);
