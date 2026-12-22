(function (root) {
  'use strict';
  // Control points are on a 24 by 16 drawing surface. Curved paths use
  // two passes of corner cutting. Each card is a single continuous stroke.
  const cards = [
    [
      'Ridgeline',
      0,
      [
        [2, 13],
        [8, 4],
        [12, 10],
        [16, 6],
        [22, 13],
      ],
    ],
    [
      'High tide',
      1,
      [
        [2, 9],
        [5, 2],
        [8, 3],
        [11, 13],
        [14, 14],
        [17, 4],
        [20, 3],
        [22, 8],
      ],
    ],
    [
      'Paper plane',
      0,
      [
        [2, 7],
        [22, 3],
        [15, 14],
        [11, 10],
        [18, 6],
        [8, 9],
        [2, 7],
      ],
    ],
    [
      'Heartlight',
      1,
      [
        [12, 14],
        [3, 7],
        [5, 2],
        [10, 2],
        [12, 6],
        [14, 2],
        [19, 2],
        [21, 7],
        [12, 14],
      ],
    ],
    [
      'The crown',
      0,
      [
        [4, 12],
        [2, 4],
        [8, 8],
        [12, 2],
        [16, 8],
        [22, 4],
        [20, 12],
        [4, 12],
      ],
    ],
    [
      'Snail shell',
      1,
      [
        [2, 13],
        [9, 13],
        [18, 13],
        [21, 6],
        [16, 2],
        [8, 2],
        [5, 8],
        [10, 12],
        [16, 10],
        [16, 6],
        [12, 4],
        [10, 7],
        [12, 8],
      ],
    ],
    [
      'Swift',
      0,
      [
        [2, 12],
        [9, 4],
        [12, 8],
        [21, 2],
        [16, 10],
        [21, 14],
        [11, 12],
        [8, 9],
        [2, 12],
      ],
    ],
    [
      'Teacup',
      1,
      [
        [2, 14],
        [19, 14],
        [8, 14],
        [4, 10],
        [4, 6],
        [17, 6],
        [22, 6],
        [21, 10],
        [16, 11],
        [14, 14],
        [17, 6],
        [9, 6],
        [8, 4],
        [11, 2],
      ],
    ],
    [
      'Saturn',
      1,
      [
        [2, 12],
        [4, 9],
        [19, 3],
        [23, 4],
        [20, 7],
        [6, 13],
        [2, 12],
        [6, 9],
        [8, 3],
        [14, 2],
        [19, 6],
        [17, 12],
        [10, 14],
        [6, 9],
      ],
    ],
    [
      'Night fox',
      0,
      [
        [12, 14],
        [5, 9],
        [3, 2],
        [9, 5],
        [15, 5],
        [21, 2],
        [19, 9],
        [12, 14],
        [10, 11],
        [14, 11],
        [12, 14],
      ],
    ],
    [
      'Treble',
      1,
      [
        [13, 14],
        [8, 14],
        [7, 11],
        [11, 9],
        [16, 10],
        [16, 13],
        [13, 14],
        [11, 4],
        [15, 1],
        [17, 5],
        [5, 10],
        [6, 5],
        [10, 4],
      ],
    ],
    [
      'Koi',
      1,
      [
        [2, 4],
        [7, 7],
        [13, 14],
        [22, 9],
        [20, 5],
        [14, 3],
        [7, 9],
        [2, 13],
        [4, 8],
        [2, 4],
      ],
    ],
    [
      'North star',
      0,
      [
        [12, 1],
        [14, 6],
        [22, 6],
        [16, 9],
        [18, 15],
        [12, 11],
        [6, 15],
        [8, 9],
        [2, 6],
        [10, 6],
        [12, 1],
      ],
    ],
    [
      'Lucky knot',
      1,
      [
        [12, 4],
        [19, 14],
        [5, 14],
        [15, 1],
        [22, 7],
        [12, 13],
        [2, 7],
        [9, 1],
        [19, 14],
        [12, 4],
      ],
    ],
    [
      'City lights',
      0,
      [
        [1, 13],
        [1, 9],
        [5, 9],
        [5, 5],
        [8, 5],
        [8, 10],
        [11, 10],
        [11, 4],
        [13, 1],
        [15, 4],
        [15, 12],
        [18, 12],
        [18, 7],
        [21, 7],
        [21, 13],
        [23, 13],
      ],
    ],
    [
      'Butterfly',
      1,
      [
        [12, 8],
        [6, 1],
        [1, 3],
        [4, 9],
        [12, 8],
        [3, 11],
        [7, 15],
        [12, 8],
        [17, 1],
        [23, 3],
        [20, 9],
        [12, 8],
        [21, 11],
        [17, 15],
        [12, 8],
      ],
    ],
  ].map(([name, smooth, path], i) => {
    let points = path.map(([x, y]) => [x * 24, y * 24]);
    if (smooth)
      for (let t = 0; t < 2; t++) {
        const next = [points[0]];
        for (let k = 1; k < points.length; k++)
          for (const v of [0.25, 0.75]) next.push(mix(points[k - 1], points[k], v));
        points = next.concat([points.at(-1)]);
      }
    return { name, points, i, duration: 4 + Math.floor(i / 4), tolerance: 58 - Math.floor(i / 4) * 4 };
  });
  function mix(a, b, t) {
    return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
  }
  const distance = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
  const lengthOf = (points) => points.reduce((n, p, i) => (i ? n + distance(p, points[i - 1]) : 0), 0);
  function sample(points, n = 128) {
    if (!points.length) return [];
    const length = lengthOf(points);
    if (!length) return Array.from({ length: n }, () => points[0]);
    let k = 1,
      base = 0;
    const row = [];
    for (let j = 0; j < n; j++) {
      const mark = (length * j) / (n - 1);
      while (k < points.length - 1 && base + distance(points[k - 1], points[k]) < mark) {
        base += distance(points[k - 1], points[k]);
        k++;
      }
      row.push(
        mix(
          points[k - 1],
          points[k],
          Math.min(1, (mark - base) / (distance(points[k - 1], points[k]) || 1)),
        ),
      );
    }
    return row;
  }
  // A small window lets someone round a corner or linger in one section.
  // The symmetric pass catches erased features as well as added detours.
  function grade(card, line) {
    if (line.length < 2 || lengthOf(line) < 24) return { value: 0, marks: [], worst: 0 };
    const a = sample(card.points),
      b = sample(line);
    function compare(p, q) {
      return p.map((point, i) => {
        let error = Infinity;
        for (let j = Math.max(0, i - 8); j <= Math.min(q.length - 1, i + 8); j++)
          error = Math.min(error, distance(point, q[j]) + Math.abs(i - j) * 0.45);
        return error;
      });
    }
    const marks = compare(a, b),
      all = marks.concat(compare(b, a));
    const accuracy = all.reduce((sum, d) => sum + Math.max(0, 1 - d / card.tolerance), 0) / all.length;
    const drift = Math.abs(Math.log(lengthOf(line) / lengthOf(card.points)));
    const value = Math.max(0, Math.min(100, Math.round(100 * accuracy - 25 * drift)));
    return { value, marks, worst: marks.indexOf(Math.max(...marks)) };
  }
  const badges = (n) => (n >= 85 ? 3 : n >= 68 ? 2 : n >= 50 ? 1 : 0);
  const encode = ([x, y]) => Math.round(y) * 577 + Math.round(x);
  const decode = (n) => [n % 577, Math.floor(n / 577)];
  function afterglow(u) {
    const { s, canvas, button, say, guide, metrics, loop, hotkeys, score, stage, el } = u;
    const { c, point, bg, rect, dot, line, text } = canvas(
      'Memory sketchbook. Follow the glowing line from the ring. Tap corners or drag to draw.',
      624,
      496,
    );
    const dark = '#101531',
      cream = '#fff6e4',
      aqua = '#88ffde',
      pink = '#ff819e',
      gold = '#ffd976',
      purple = '#9882fa';
    const slot = () => s.page + (s.practice ? 16 : 0),
      draft = () => s.pages[slot()],
      best = () => s.best[slot()];
    let card,
      phase,
      time = 0,
      drag = false,
      before = [],
      fine = false,
      result = null,
      reference,
      anim = 0,
      overlay = true;
    const path = () => draft().map(decode);
    const record = () => best().map(decode);
    const scores = () => s.best.map((b, i) => grade(cards[i % 16], b.map(decode)).value);
    let marks = scores();
    const tally = () => marks.slice(0, 16).reduce((sum, n) => sum + badges(n), 0);
    function stroke(row, color, width) {
      for (let j = 1; j < row.length; j++) {
        const [a, b] = row[j - 1],
          [x, y] = row[j];
        line(24 + a, 68 + b, 24 + x, 68 + y, color, width);
        dot(24 + a, 68 + b, width / 2, color);
      }
    }
    function glow(row, color) {
      stroke(row, color + '28', 18);
      stroke(row, color + '55', 10);
      stroke(row, color, 4);
    }
    function pin([x, y], col) {
      dot(x + 24, y + 68, 14, dark);
      dot(x + 24, y + 68, 11, col);
      dot(x + 24, y + 68, 6, dark);
    }
    function draw() {
      bg('#181d39');
      rect(18, 62, 588, 396, purple);
      rect(21, 65, 582, 390, dark);
      for (let j = 0; j < 17; j++) {
        for (let i = 0; i < 25; i++)
          dot(24 + 24 * i, 68 + 24 * j, i % 4 || j % 4 ? 1.4 : 2.4, '#59618e');
      }
      const ready = phase === 'ready',
        watching = phase === 'study',
        reviewing = phase === 'review' || phase === 'album';
      const showTarget = watching || (!reviewing && s.practice) || (reviewing && overlay);
      if (showTarget) {
        if (watching) {
          stroke(card.points, '#717aa9', 3);
          const n = Math.min(
            reference.length,
            Math.floor((time / (card.duration * 0.68)) * reference.length) + 1,
          );
          glow(reference.slice(0, n), aqua);
          pin(reference[n - 1], cream);
        } else if (reviewing && result) {
          for (let i = 1; i < reference.length; i++) {
            const col = (result.marks[i] || 0) > card.tolerance * 0.55 ? pink : aqua;
            stroke([reference[i - 1], reference[i]], col, 6);
          }
        } else stroke(card.points, '#78abce', 5);
      }
      if (ready) {
        const motif = [
          [163, 107],
          [204, 58],
          [237, 102],
          [282, 44],
          [314, 84],
          [363, 47],
          [409, 112],
        ];
        glow(motif, aqua);
        pin(motif[0], aqua);
        line(433, 180, 474, 110, gold, 12);
        dot(474, 110, 7, cream);
        for (const [j, v] of ['50%', '68%', '85%'].entries()) {
          text('★'.repeat(j + 1), 202 + 110 * j, 340, 25, gold);
          text(v, 202 + 110 * j, 371, 22, cream);
        }
        text('Ready to draw?', 312, 220, 32, cream);
        text('Press Study to watch the line', 312, 274, 23, aqua);
      } else if (!watching) {
        const row = phase === 'album' ? record() : path();
        const shown =
          phase === 'album' && anim < 1 ? sample(row, 180).slice(0, Math.floor(179 * anim) + 1) : row;
        glow(shown, gold);
        if (shown.length && !reviewing) pin(shown.at(-1), gold);
        if (reviewing && overlay && result?.marks.length && result.value < 97)
          pin(reference[result.worst], pink);
      }
      if (!ready) pin(card.points[0], aqua);
      if (!watching && phase === 'draw' && draft().length <= 1)
        text(
          'START',
          Math.max(61, Math.min(562, card.points[0][0] + 24)),
          card.points[0][1] + (card.points[0][1] < 190 ? 97 : 39),
          17,
          aqua,
        );
      text(s.page + 1 + ' · ' + card.name, 17, 28, 23, cream, 'left');
      const title = ready
        ? 'Memory'
        : watching
          ? 'Study · ' + Math.ceil(card.duration - time) + 's'
          : phase === 'album'
            ? 'Best · ' + marks[slot()] + '%'
            : phase === 'review'
              ? 'Match · ' + result.value + '%'
              : s.practice
                ? 'Trace'
                : 'From memory';
      text(title, 607, 28, 22, watching ? aqua : gold, 'right');
      if (watching) rect(20, 45, 584 * (1 - time / card.duration), 5, aqua);
      text(
        ready
          ? '16 pictures · one continuous stroke'
          : watching
            ? 'Watch the direction of the stroke'
            : reviewing
              ? 'Gold · your ink' + (overlay ? '    Mint · pattern' : '')
              : fine
                ? 'Fine pen · 6 px'
                : 'Tap corners or draw freehand',
        312,
        478,
        19,
        cream,
      );
    }
    function refresh(msg = '', action = 0) {
      const drawing = phase === 'draw',
        watching = phase === 'study',
        album = phase === 'album';
      metrics(
        ['Card', s.page + 1 + '/16'],
        ['Mode', s.practice ? 'Trace' : 'Memory'],
        ['Best', marks[slot()] + '%'],
        ['Stars', tally() + '/48'],
      );
      study.textContent =
        phase === 'ready' ? 'Study' : watching ? 'Draw now' : s.practice ? 'New trace' : 'Study again';
      finish.disabled = !drawing || draft().length < 2;
      undo.disabled = !drawing || draft().length < 2;
      clear.disabled = !drawing || draft().length < 2;
      resume.hidden = resume.disabled = drawing || watching || phase === 'ready';
      show.hidden = !(album || phase === 'review');
      show.textContent = overlay ? 'Ink only' : 'Compare';
      mode.textContent = s.practice ? 'Memory mode' : 'Trace practice';
      gallery.disabled = !best().length;
      gallery.textContent = album ? 'Replay ink' : 'Best ink';
      precision.setAttribute('aria-pressed', fine);
      precision.disabled = !drawing;
      for (const b of arrows) b.disabled = !drawing;
      say(
        msg ||
          (phase === 'ready'
            ? 'Watch the line for ' + card.duration + ' seconds, then redraw it from memory.'
            : watching
              ? 'Study the order and turns. Drawing begins when the glow fades.'
              : album
                ? 'Your best stroke. Return to draft keeps your current drawing.'
                : s.practice
                  ? 'Trace the blue pattern. Practice has its own drafts and records.'
                  : 'Your pen starts at the ring. Tap each turn, drag to sketch, then press Check.'),
      );
      draw();
      score(tally(), action);
    }
    function reset() {
      before = [];
      draft().splice(0, draft().length, encode(card.points[0]));
    }
    function load() {
      card = cards[s.page];
      reference = sample(card.points);
      drag = false;
      overlay = true;
      result = null;
      if (!draft().length || draft()[0] !== encode(card.points[0])) reset();
      before = [];
      phase = draft().length > 1 || s.practice ? 'draw' : 'ready';
      time = 0;
      refresh();
    }
    function start() {
      drag = false;
      if (phase === 'study' || s.practice) {
        reset();
        phase = 'draw';
      } else {
        phase = 'study';
        time = 0;
        reset();
      }
      refresh();
    }
    function check() {
      if (phase !== 'draw' || draft().length < 2) return;
      drag = false;
      phase = 'review';
      overlay = true;
      result = grade(card, path());
      const v = result.value;
      if (v > marks[slot()]) {
        s.best[slot()] = draft().slice();
        marks[slot()] = v;
      }
      const length = lengthOf(path()) / lengthOf(card.points);
      const tip =
        v >= 97
          ? 'Beautiful match. Try the next card.'
          : length < 0.8
            ? 'The stroke is short. Check for a skipped turn.'
            : length > 1.3
              ? 'Check for extra loops and backtracking.'
              : 'The pink ring marks the largest miss. Study the turns near it.';
      refresh((s.practice ? 'Practice · ' : badges(v) + ' of 3 stars · ') + tip, 1);
    }
    function append(p) {
      const row = draft();
      const newPoint = [Math.min(576, Math.max(0, p[0])), Math.min(384, Math.max(0, p[1]))];
      if (distance(decode(row.at(-1)), newPoint) < 3) return;
      if (row.length >= 768) {
        const start = row[0];
        s.pages[slot()] = sample(row.map(decode), 384).map(encode);
        draft()[0] = start;
      }
      draft().push(encode(newPoint));
    }
    function remember() {
      before.push(draft().slice());
      if (before.length > 120) before.shift();
    }
    function step(dx, dy) {
      if (phase !== 'draw') return;
      const [a, b] = decode(draft().at(-1)),
        d = fine ? 6 : 24;
      remember();
      append([a + dx * d, b + dy * d]);
      refresh();
    }
    function visit(n) {
      s.page = (s.page + n + 16) % 16;
      load();
    }
    const pen = el('div', stage);
    pen.style.cssText = 'display:flex;gap:6px;padding:7px;flex-wrap:wrap;justify-content:center';
    const study = button('Study again', start, pen);
    const finish = button('Check', check, pen);
    finish.style.cssText = 'background:' + gold + ';color:' + dark;
    const undo = button(
      'Undo',
      () => {
        const row = draft();
        if (before.length) s.pages[slot()] = before.pop();
        else row.pop();
        refresh();
      },
      pen,
    );
    const clear = button(
      'Clear',
      () => {
        reset();
        refresh();
      },
      pen,
    );
    const resume = button(
      'Return to draft',
      () => {
        phase = 'draw';
        drag = false;
        refresh();
      },
      pen,
    );
    const pad = el('div', stage);
    pad.style.cssText = pen.style.cssText;
    const arrows = [
      ['←', -1, 0],
      ['↑', 0, -1],
      ['↓', 0, 1],
      ['→', 1, 0],
    ].map(([sym, x, y]) => {
      const b = button(sym, () => step(x, y), pad);
      b.style.cssText = 'min-width:44px;padding:8px 11px;font-size:18px';
      return b;
    });
    const precision = button(
      'Fine pen',
      () => {
        fine = !fine;
        refresh();
      },
      pad,
    );
    const show = button('Ink only', () => {
      overlay = !overlay;
      draw();
      show.textContent = overlay ? 'Ink only' : 'Compare';
    });
    const gallery = button('Best ink', () => {
      phase = 'album';
      drag = false;
      overlay = true;
      anim = 0;
      result = grade(card, record());
      refresh();
    });
    const mode = button('Trace practice', () => {
      s.practice = !s.practice;
      load();
    });
    button('Previous', () => visit(-1));
    button('Next card', () => visit(1));
    const sampleEvent = (e) => {
      const [x, y] = point(e);
      return [x - 24, y - 68];
    };
    c.onpointerdown = (e) => {
      if (phase === 'ready') {
        start();
        return;
      }
      if (phase !== 'draw' || drag) return;
      const p = sampleEvent(e);
      if (p[0] < -16 || p[1] < -16 || p[0] > 592 || p[1] > 400) return;
      drag = true;
      remember();
      c.setPointerCapture?.(e.pointerId);
      append(p);
      refresh();
    };
    c.onpointermove = (e) => {
      if (!drag) return;
      append(sampleEvent(e));
      draw();
    };
    c.onpointerup = (e) => {
      if (!drag) return;
      drag = false;
      append(sampleEvent(e));
      refresh('', 1);
    };
    c.onpointercancel = c.onlostpointercapture = () => {
      if (drag) {
        drag = false;
        refresh('Stroke paused. Keep drawing from the yellow ring.');
      }
    };
    hotkeys({
      ArrowLeft: () => step(-1, 0),
      ArrowRight: () => step(1, 0),
      ArrowUp: () => step(0, -1),
      ArrowDown: () => step(0, 1),
      u: () => undo.click(),
      f: () => precision.click(),
      r: start,
      c: check,
      b: () => gallery.click(),
      d: () => resume.click(),
      m: () => mode.click(),
      n: () => visit(1),
      p: () => visit(-1),
    });
    loop((dt) => {
      if (phase === 'study') {
        time += dt;
        if (time >= card.duration) {
          phase = 'draw';
          refresh();
        } else draw();
      } else if (phase === 'album' && anim < 1) {
        anim = Math.min(1, anim + dt / 3);
        draw();
      }
    });
    guide(
      'Memorize a single glowing stroke, then redraw it in order. The ring is your starting point. Tap the next corner, sketch by dragging, or move one grid step with the arrows. F toggles quarter steps. U undoes a stroke, or a point in a restored draft. C checks your drawing. Reach 50%, 68% or 85% for one, two or three stars. R restudies and clears the draft. D resumes your draft. B replays your best. M switches to guided tracing with separate records. N/P switch cards.',
    );
    load();
  }
  if (typeof module !== 'undefined')
    module.exports = { afterglow, cards, sample, grade, badges, encode, decode, lengthOf };
  else root.Cabinets.games.afterglow = afterglow;
})(globalThis);
