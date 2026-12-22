(function (root) {
  'use strict';
  const symbols = 'abcdefghijklmnopqrstuvwxyz';
  function pond([name, body, rocks, head, tail, lights, par, free]) {
    return { name, body, rocks, head, tail, lights, par, free, reef: new Set(rocks) };
  }
  const x = (q) => q % 7,
    y = (q) => Math.floor(q / 7);
  function goal(p, b) {
    return b[0] === p.head && b.at(-1) === p.tail && p.lights.every((q) => b.includes(q));
  }
  // A joint raises one half of the fish, turns it by a quarter turn and sets it down.
  function bend(p, b, i, clockwise, front) {
    if (i < 1 || i >= b.length - 1 || (front && !p.free)) return null;
    const ox = x(b[i]),
      oy = y(b[i]),
      next = b.slice(),
      sign = clockwise ? 1 : -1;
    for (let j = front ? 0 : i + 1; j < (front ? i : b.length); j++) {
      const nx = ox - (y(b[j]) - oy) * sign,
        ny = oy + (x(b[j]) - ox) * sign;
      if (nx < 0 || ny < 0 || nx > 6 || ny > 6) return null;
      const q = nx + 7 * ny;
      if (p.reef.has(q)) return null;
      next[j] = q;
    }
    return new Set(next).size === b.length ? next : null;
  }
  function code(i, c, f) {
    return symbols[(i - 1) * 4 + Number(c) + 2 * Number(f)];
  }
  function decode(s) {
    const v = symbols.indexOf(s);
    return [1 + (v >> 2), !!(v & 1), !!(v & 2)];
  }
  function replay(p, log) {
    let b = p.body,
      n = 0;
    for (const s of log) {
      if (goal(p, b)) break;
      const next = bend(p, b, ...decode(s));
      if (!next) break;
      b = next;
      n++;
    }
    return { b, n, won: goal(p, b) };
  }
  function route(p, b) {
    const seen = new Set([b.join()]),
      q = [[b, '']];
    for (let j = 0; j < q.length; j++) {
      const [a, path] = q[j];
      if (goal(p, a)) return path;
      for (let i = 1; i < a.length - 1; i++)
        for (const f of p.free ? [false, true] : [false])
          for (const c of [false, true]) {
            const next = bend(p, a, i, c, f);
            if (!next) continue;
            const id = next.join();
            if (!seen.has(id)) {
              seen.add(id);
              q.push([next, path + code(i, c, f)]);
            }
          }
    }
    return null;
  }
  const ponds = [
    ['First ripple', [22, 23, 24, 25, 26], [], 22, 2, [23], 1, false],
    ['Fish hook', [10, 17, 24, 31, 38], [18, 30], 10, 2, [17, 9], 2, false],
    ['Lotus pool', [8, 9, 10, 11, 12, 19], [17, 24, 30, 37, 40], 8, 21, [9, 16, 23], 3, false],
    [
      'Nine stones',
      [15, 16, 17, 24, 31, 32, 33],
      [2, 8, 12, 14, 21, 28, 34, 41, 40],
      15,
      37,
      [16, 23, 22, 36],
      4,
      false,
    ],
    ['Break anchor', [22, 23, 24, 25, 26], [9, 11, 37, 39], 38, 16, [31], 2, true],
    ['Backwater', [8, 9, 16, 17, 18, 19], [10, 11, 22, 26, 38], 28, 25, [29, 31], 4, true],
    ['Jade steps', [22, 15, 16, 17, 24, 25], [8, 10, 18, 23, 30, 32, 40], 28, 43, [21, 22, 29], 5, true],
    [
      'Wishing well',
      [9, 10, 11, 18, 25, 32, 39],
      [8, 16, 22, 24, 26, 30, 38, 40],
      13,
      5,
      [20, 19, 12],
      6,
      true,
    ],
    [
      'Red bridge',
      [15, 16, 23, 24, 25, 32, 33],
      [8, 12, 17, 21, 27, 31, 36, 40],
      11,
      1,
      [4, 3, 10],
      7,
      true,
    ],
    [
      'Moon gate',
      [30, 23, 16, 17, 18, 25, 32],
      [10, 12, 15, 22, 24, 26, 29, 36, 38],
      40,
      44,
      [41, 48, 47, 45],
      8,
      true,
    ],
    [
      'Saffron dusk',
      [1, 8, 15, 16, 17, 24, 31],
      [9, 11, 18, 20, 22, 28, 32, 36, 39, 41],
      47,
      23,
      [46, 45, 44, 30],
      9,
      true,
    ],
    [
      'Dragon falls',
      [42, 35, 28, 29, 30, 23, 16],
      [8, 10, 12, 18, 24, 26, 32, 38],
      36,
      40,
      [43, 44, 45, 46, 47],
      10,
      true,
    ],
  ].map(pond);
  function koi(u) {
    const { s, canvas, button, metrics, score, hotkeys, say, guide, loop } = u;
    const { c, ctx, bg, text, rect, dot, line, point } = canvas(
      'Koi pond. Tap a numbered brass joint or use the joint buttons, then turn left or right.',
      568,
      604,
    );
    const cream = '#ffedca',
      gold = '#ffcc62',
      ink = '#102239',
      teal = '#76fae2',
      coral = '#ff8565',
      water = '#144057';
    let p,
      b,
      n,
      won,
      joint,
      front,
      ghost = null,
      ask = false,
      motion = null;
    const log = () => s.paths[s.page];
    const joints = Array.from({ length: 5 }, (_, j) => button('' + (j + 1), () => select(j + 1)));
    const end = button('Move tail', swap),
      left = button('↶ Left', () => turn(false)),
      right = button('↷ Right', () => turn(true)),
      preview = button('Preview', peek),
      undo = button('Undo', back),
      retry = button('Rewind', rewind),
      hint = button('Hint', help),
      prev = button('‹ Pond', () => page(-1)),
      next = button('Pond ›', () => page(1));
    function load() {
      p = ponds[s.page];
      ({ b, n, won } = replay(p, log()));
      s.paths[s.page] = log().slice(0, n);
      joint = 1;
      front = false;
      if (!won) {
        choose: for (const head of p.free ? [false, true] : [false]) {
          front = head;
          for (let i = 1; i < b.length - 1; i++) {
            joint = i;
            if (trial(true) || trial(false)) break choose;
          }
        }
      }
      motion = null;
      refresh();
    }
    function page(i) {
      if (ponds[s.page + i]) {
        s.page += i;
        load();
      }
    }
    function select(i) {
      if (won || i < 1 || i >= b.length - 1) return;
      joint = i;
      refresh();
    }
    function swap() {
      if (won || !p.free) return;
      front = !front;
      refresh();
    }
    function trial(c) {
      return bend(p, b, joint, c, front);
    }
    function turn(clockwise) {
      if (won || n >= 150) return;
      const dst = trial(clockwise);
      if (!dst) {
        refresh('That bend hits a rock, the bank or the fish. Try another joint.');
        return;
      }
      motion = { before: b, clockwise, joint, front, t: 0 };
      b = dst;
      s.paths[s.page] += code(joint, clockwise, front);
      n++;
      won = goal(p, b);
      if (won) s.best[s.page] = Math.min(s.best[s.page] || 151, n);
      refresh('', 1);
    }
    function back() {
      if (!n) return;
      const [i, , f] = decode(log().at(-1));
      s.paths[s.page] = log().slice(0, -1);
      load();
      joint = i;
      front = f;
      refresh();
    }
    function rewind() {
      if (!n) return;
      if (!ask && !won) {
        refresh('Rewind again to return to the starting pose. Best scores stay.', 0, null, true);
        return;
      }
      s.paths[s.page] = '';
      load();
    }
    function peek() {
      if (won) return;
      if (!trial(false) && !trial(true)) {
        refresh('Switch joints or ends to find an open bend.');
        return;
      }
      const dir =
        ghost === null ? (trial(false) ? false : true) : ghost === false && trial(true) ? true : null;
      refresh('', 0, dir);
    }
    function help() {
      if (won) return;
      const path = route(p, b);
      if (!path || path.length + n > 150) {
        refresh('Rewind this pond or undo a bend to get back under 150 turns.');
        return;
      }
      const [i, c, f] = decode(path[0]);
      joint = i;
      front = f;
      motion = null;
      refresh(
        'Joint ' +
          i +
          ' · turn the ' +
          (front ? 'head' : 'tail') +
          (c ? ' right' : ' left') +
          '. ' +
          path.length +
          ' bend' +
          (path.length === 1 ? '' : 's') +
          ' to go.',
        0,
        c,
      );
    }
    function refresh(msg = '', action = 0, see = null, confirm = false) {
      ghost = see;
      if (see !== null) motion = null;
      ask = confirm;
      const lit = p.lights.filter((q) => b.includes(q)).length,
        best = s.best[s.page],
        stuck = !trial(false) && !trial(true);
      metrics(
        ['Pond', s.page + 1 + '/12'],
        ['Bends', n + ' / ' + p.par],
        ['Lanterns', lit + '/' + p.lights.length],
        ['Best', best ? (best === p.par ? '★ ' : '') + best : '—'],
      );
      joints.forEach((v, i) => {
        v.hidden = i >= b.length - 2;
        v.disabled = won;
        v.className = i + 1 === joint ? 'primary' : '';
        v.setAttribute('aria-label', 'Joint ' + (i + 1));
      });
      end.hidden = !p.free;
      end.disabled = won;
      end.textContent = front ? 'Move tail' : 'Move head';
      left.disabled = won || !trial(false) || n >= 150;
      right.disabled = won || !trial(true) || n >= 150;
      left.className = ghost === false ? 'primary' : '';
      right.className = ghost === true ? 'primary' : '';
      prev.disabled = !s.page;
      next.disabled = s.page === 11;
      next.className = won ? 'primary' : '';
      preview.disabled = won || stuck;
      hint.disabled = won;
      preview.textContent =
        ghost === null ? 'Preview' : ghost === false && trial(true) ? 'Preview right' : 'Hide preview';
      undo.disabled = retry.disabled = !n;
      retry.textContent = ask ? 'Confirm rewind' : 'Rewind';
      say(
        msg ||
          (won
            ? (n === p.par ? 'Perfect bend! ' : 'Pond lit! ') +
              (s.page === 11
                ? 'You have ' + s.best.filter((x, i) => x === ponds[i].par).length + ' of 12 gold stars.'
                : n === p.par
                  ? 'Swim to the next pond.'
                  : 'Rewind to chase gold in ' + p.par + ' bends.')
            : n >= 150
              ? 'At the turn limit. Undo or rewind to continue.'
              : ghost !== null
                ? 'White markers show the ' +
                  (ghost ? 'right' : 'left') +
                  ' bend. Press ' +
                  (ghost ? 'Right' : 'Left') +
                  ' to commit.'
                : !s.page && !n
                  ? 'Start with joint 1. Turn left to swing the blue tail onto T.'
                  : s.page === 4 && !n
                    ? 'The head is free! Switch ends with Move head. Match H and T and cover every lantern.'
                    : stuck
                      ? 'Both bends are blocked. Switch joints' + (p.free ? ' or ends.' : '.')
                      : 'Turn the ' +
                        (front ? 'head' : 'tail') +
                        ' around joint ' +
                        joint +
                        '. Match H and T and cover all lanterns.'),
      );
      score(s.best.filter(Boolean).length, action);
      draw();
    }
    const X = (q) => 56 + 76 * x(q),
      Y = (q) => 74 + 76 * y(q);
    function ring(x, y, r, col, t = 3) {
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.strokeStyle = col;
      ctx.lineWidth = t;
      ctx.stroke();
    }
    function draw() {
      bg('#101e35');
      rect(13, 31, 542, 542, '#41747a');
      text(p.name.toUpperCase(), 18, 16, 21, cream, 'left');
      text(
        won ? 'POND LIT' : (front ? 'HEAD' : 'TAIL') + '  /  JOINT ' + joint,
        548,
        16,
        19,
        won ? gold : teal,
        'right',
      );
      for (let i = 0; i < 49; i++) {
        const a = X(i),
          d = Y(i);
        rect(a - 37, d - 37, 74, 74, i % 2 ? water : '#123a51');
        if (i % 3 === 0) {
          line(a - 22, d - 13, a - 6, d - 13, '#23536a', 3);
          line(a - 12, d - 7, a + 12, d - 7, '#23536a', 3);
        }
        if (p.reef.has(i)) {
          dot(a, d + 5, 31, ink);
          dot(a, d, 28, '#506578');
          dot(a - 8, d - 6, 20, '#687b8c');
          line(a - 17, d - 12, a + 2, d - 18, '#a9bbba', 5);
          dot(a + 17, d + 20, 10, '#6f9e6e');
          dot(a + 11, d + 24, 6, '#93bd6c');
        }
      }
      for (const q of p.lights) {
        const a = X(q),
          d = Y(q);
        ring(a, d, 30, b.includes(q) ? gold : '#aa8553', 4);
        dot(a, d, 17, '#995136');
        dot(a, d, 12, gold);
        line(a - 9, d + 22, a + 9, d + 22, gold, 4);
        line(a, d + 23, a, d + 30, gold, 3);
        dot(a - 3, d - 4, 5, cream);
      }
      for (const [q, label, col] of [
        [p.head, 'H', coral],
        [p.tail, 'T', teal],
      ]) {
        ring(X(q), Y(q), 31, col, 4);
        text(label, X(q), Y(q), 30, col);
      }
      const pts = b.map((q, i) => {
        if (!motion) return [X(q), Y(q)];
        const m = motion,
          o = m.before[m.joint],
          k = m.before[i];
        if (m.front ? i >= m.joint : i <= m.joint) return [X(q), Y(q)];
        const theta = ((m.clockwise ? 1 : -1) * (1 - (1 - m.t) ** 3) * Math.PI) / 2;
        const dx = X(k) - X(o),
          dy = Y(k) - Y(o);
        return [
          X(o) + dx * Math.cos(theta) - dy * Math.sin(theta),
          Y(o) + dx * Math.sin(theta) + dy * Math.cos(theta),
        ];
      });
      for (const width of [27, 19, 7])
        for (let i = 1; i < pts.length; i++)
          line(...pts[i - 1], ...pts[i], width === 27 ? ink : width === 19 ? '#d77d4e' : cream, width);
      for (let i = 1; i < b.length - 1; i++) {
        const [a, d] = pts[i],
          sel = i === joint && !won;
        dot(a, d, 23, ink);
        dot(a, d, 19, sel ? gold : cream);
        if (sel) ring(a, d, 27, cream, 3);
        text(i, a, d, 24, ink);
      }
      function endcap(head) {
        const [a, d] = head ? pts[0] : pts.at(-1),
          [u, v] = head ? pts[1] : pts.at(-2);
        ctx.save();
        ctx.translate(a, d);
        ctx.rotate(Math.atan2(d - v, a - u));
        if (head) {
          for (const k of [-1, 1]) {
            dot(-14, k * 19, 8, coral);
            line(9, k * 12, 24, k * 17, cream, 2);
          }
          dot(0, 0, 23, ink);
          dot(0, 0, 20, cream);
          dot(-7, 0, 12, coral);
          dot(16, 0, 5, coral);
          for (const k of [-1, 1]) {
            dot(5, k * 11, 5, ink);
            dot(6, k * 10, 2, cream);
          }
        } else {
          for (const k of [-1, 1]) {
            line(-14, 0, 16, k * 15, ink, 20);
            line(-14, 0, 16, k * 15, teal, 14);
            dot(16, k * 15, 8, teal);
            line(-9, 0, 18, k * 15, '#308f9c', 3);
          }
        }
        ctx.restore();
      }
      endcap(true);
      endcap(false);
      if (!motion) {
        for (const [q, label, col] of [
          [p.head, 'H', coral],
          [p.tail, 'T', teal],
        ]) {
          if (b.includes(q)) {
            dot(X(q) + 24, Y(q) - 24, 13, col);
            text(label, X(q) + 24, Y(q) - 24, 18, ink);
          }
        }
        if (ghost !== null) {
          const next = trial(ghost);
          for (let i = 0; i < b.length; i++)
            if (b[i] !== next[i]) {
              const q = next[i];
              if (q === p.head || q === p.tail) {
                ring(X(q), Y(q), 22, cream, 3);
                continue;
              }
              dot(X(q), Y(q), 10, ink);
              dot(X(q), Y(q), 7, cream);
              ring(X(q), Y(q), 16, cream, 2);
            }
        }
      }
      text('H  HEAD', 26, 588, 19, coral, 'left');
      text('LANTERNS', 284, 588, 19, gold);
      text('T  TAIL', 542, 588, 19, teal, 'right');
    }
    c.onpointerdown = (e) => {
      const [a, d] = point(e);
      const i = b.findIndex((q) => Math.abs(a - X(q)) < 38 && Math.abs(d - Y(q)) < 38);
      if (i < 0 || won) return;
      if (i === 0 || i === b.length - 1) {
        if (p.free) {
          front = !i;
          refresh();
        }
        return;
      }
      select(i);
    };
    hotkeys({
      ArrowLeft: () => turn(false),
      ArrowRight: () => turn(true),
      ArrowUp: () => select(joint === 1 ? b.length - 2 : joint - 1),
      ArrowDown: () => select(joint === b.length - 2 ? 1 : joint + 1),
      1: () => select(1),
      2: () => select(2),
      3: () => select(3),
      4: () => select(4),
      5: () => select(5),
      x: swap,
      p: peek,
      z: back,
      r: rewind,
      h: help,
      n: () => page(1),
      b: () => page(-1),
    });
    guide(
      'Match the head with H and the tail with T. Cover every yellow lantern with the fish. Tap a joint or press 1–5 and use ← or → for a quarter turn. The moving half lifts over obstacles and must land clear. From pond five tap either end or press X to switch. P previews, H suggests a shortest move, Z undoes and R rewinds. B and N switch ponds. Gold means matching the fewest possible bends.',
    );
    load();
    loop((dt) => {
      if (!motion) return;
      motion.t += dt * 5;
      if (motion.t >= 1) motion = null;
      draw();
    });
  }
  if (typeof module !== 'undefined')
    module.exports = { koi, ponds, bend, route, replay, code, decode, goal };
  else root.Cabinets.games.koi = koi;
})(globalThis);
