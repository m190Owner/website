(function (root) {
  'use strict';
  const names = ['Ada', 'Boo', 'Cy', 'Dex', 'Eve', 'Flo', 'Gus', 'Hex'];
  const hues = ['#ff8d9f', '#7ee9ed', '#f9bf75', '#b9ef82', '#cbadff', '#f2e893', '#ffabde', '#9ebeff'];
  const mod = (n, x) => (x + n) % n;
  function wishes(f, seats) {
    const pos = Array(seats.length);
    seats.forEach((p, i) => (pos[p] = i));
    return f.clues.map(([op, b, c], p) => {
      const n = seats.length,
        i = pos[p],
        d = mod(n, pos[b] - i);
      switch (op) {
        case 'seat':
          return i === b;
        case 'next':
          return d === 1 || d === n - 1;
        case 'after':
          return d === n - 1;
        case 'face':
          return d === n / 2;
        case 'apart':
          return d !== 1 && d !== n - 1;
        case 'two':
          return d === 2 || d === n - 2;
        case 'window':
          return i === b || i === c;
        case 'either':
          return [seats[mod(n, i - 1)], seats[mod(n, i + 1)]].some((j) => j === b || j === c);
        case 'flank':
          return [seats[mod(n, i - 1)], seats[mod(n, i + 1)]].every((j) => j === b || j === c);
        case 'arc':
          return d > 0 && d < mod(n, pos[c] - i);
      }
    });
  }
  function exchange(a, i, j) {
    const next = a.slice();
    next[i] = a[j];
    next[j] = a[i];
    return next;
  }
  function replay(f, log) {
    let a = f.start,
      count = 0;
    for (const n of log) {
      const i = Math.floor(n / 8),
        j = n % 8;
      if (!Number.isInteger(n) || i < 0 || j >= a.length || i >= j || wishes(f, a).every(Boolean)) break;
      a = exchange(a, i, j);
      count++;
    }
    const flags = wishes(f, a);
    return { a, count, flags, done: flags.every(Boolean) };
  }
  function route(a, target) {
    const steps = [];
    for (let i = 0; i < a.length; i++) {
      if (target[i] === a[i]) continue;
      const j = a.indexOf(target[i]);
      steps.push(i * 8 + j);
      a = exchange(a, i, j);
    }
    return steps;
  }
  const dinners = [
    {
      name: 'Wake Up',
      clues: [
        ['next', 5],
        ['after', 0],
        ['next', 4],
        ['face', 1],
        ['seat', 3],
        ['seat', 0],
      ],
      target: [5, 0, 1, 4, 2, 3],
      start: [2, 1, 0, 4, 5, 3],
    },
    {
      name: 'Plus One',
      clues: [
        ['apart', 3],
        ['next', 5],
        ['seat', 1],
        ['face', 1],
        ['after', 0],
        ['apart', 3],
      ],
      target: [3, 2, 5, 1, 0, 4],
      start: [3, 0, 1, 5, 4, 2],
    },
    {
      name: 'Veil Lift',
      clues: [
        ['after', 4],
        ['next', 5],
        ['next', 0],
        ['seat', 2],
        ['face', 1],
        ['apart', 0],
      ],
      target: [1, 5, 3, 4, 0, 2],
      start: [1, 4, 2, 3, 0, 5],
    },
    {
      name: 'Tea Party',
      clues: [
        ['apart', 3],
        ['seat', 3],
        ['two', 3],
        ['two', 4],
        ['after', 1],
        ['face', 4],
      ],
      target: [2, 5, 3, 1, 4, 0],
      start: [5, 1, 2, 4, 3, 0],
    },
    {
      name: 'Reunion',
      clues: [
        ['next', 2],
        ['next', 4],
        ['seat', 2],
        ['face', 4],
        ['window', 0, 2],
        ['two', 4],
      ],
      target: [4, 0, 2, 3, 5, 1],
      start: [2, 1, 4, 0, 3, 5],
    },
    {
      name: 'Poltergeist',
      clues: [
        ['seat', 1],
        ['after', 2],
        ['next', 5],
        ['flank', 1, 0],
        ['flank', 0, 5],
        ['either', 4, 3],
      ],
      target: [3, 0, 4, 5, 2, 1],
      start: [4, 2, 1, 3, 5, 0],
    },
    {
      name: 'Odd Company',
      clues: [
        ['two', 7],
        ['either', 3, 5],
        ['after', 0],
        ['seat', 0],
        ['flank', 5, 3],
        ['either', 6, 2],
        ['flank', 7, 5],
        ['next', 6],
      ],
      target: [3, 1, 0, 2, 7, 6, 5, 4],
      start: [0, 4, 6, 2, 7, 3, 5, 1],
    },
    {
      name: 'Frostbite',
      clues: [
        ['window', 2, 1],
        ['flank', 2, 6],
        ['after', 4],
        ['flank', 6, 7],
        ['either', 5, 0],
        ['next', 4],
        ['flank', 1, 3],
        ['seat', 1],
      ],
      target: [3, 7, 0, 5, 4, 2, 1, 6],
      start: [3, 4, 0, 5, 2, 6, 7, 1],
    },
    {
      name: 'Sundown',
      clues: [
        ['next', 1],
        ['next', 7],
        ['two', 1],
        ['seat', 2],
        ['either', 6, 3],
        ['either', 3, 1],
        ['after', 5],
        ['next', 3],
      ],
      target: [1, 7, 3, 5, 6, 4, 2, 0],
      start: [4, 7, 2, 0, 5, 1, 3, 6],
    },
    {
      name: 'Nightshade',
      clues: [
        ['next', 7],
        ['arc', 7, 3],
        ['apart', 3],
        ['face', 0],
        ['after', 1],
        ['next', 0],
        ['window', 1, 6],
        ['window', 7, 3],
      ],
      target: [2, 6, 3, 1, 4, 5, 0, 7],
      start: [7, 6, 0, 1, 5, 2, 4, 3],
    },
    {
      name: 'Chandelier',
      clues: [
        ['window', 2, 6],
        ['window', 0, 1],
        ['window', 3, 6],
        ['either', 0, 6],
        ['next', 3],
        ['face', 1],
        ['flank', 2, 7],
        ['arc', 1, 4],
      ],
      target: [7, 1, 0, 3, 4, 5, 2, 6],
      start: [6, 1, 2, 3, 7, 4, 5, 0],
    },
    {
      name: 'Bone China',
      clues: [
        ['after', 5],
        ['flank', 6, 4],
        ['window', 0, 2],
        ['arc', 4, 7],
        ['window', 0, 3],
        ['either', 4, 3],
        ['next', 1],
        ['after', 0],
      ],
      target: [2, 6, 1, 4, 5, 0, 7, 3],
      start: [5, 7, 4, 3, 0, 6, 2, 1],
    },
    {
      name: 'Quiet Hours',
      clues: [
        ['next', 1],
        ['either', 7, 4],
        ['window', 1, 3],
        ['window', 0, 4],
        ['arc', 7, 5],
        ['face', 6],
        ['flank', 3, 7],
        ['either', 6, 5],
      ],
      target: [0, 5, 4, 2, 3, 6, 7, 1],
      start: [5, 6, 2, 7, 0, 4, 3, 1],
    },
    {
      name: 'Midnight',
      clues: [
        ['apart', 2],
        ['window', 2, 5],
        ['window', 4, 5],
        ['either', 5, 4],
        ['after', 6],
        ['flank', 7, 3],
        ['next', 3],
        ['arc', 5, 4],
      ],
      target: [5, 3, 6, 4, 2, 1, 0, 7],
      start: [1, 2, 7, 4, 5, 0, 6, 3],
    },
    {
      name: 'Witching Hour',
      clues: [
        ['either', 5, 6],
        ['window', 2, 5],
        ['face', 0],
        ['next', 2],
        ['after', 0],
        ['window', 0, 3],
        ['arc', 1, 4],
        ['after', 2],
      ],
      target: [2, 7, 1, 5, 0, 4, 6, 3],
      start: [1, 0, 4, 2, 5, 6, 3, 7],
    },
    {
      name: 'Daybreak',
      clues: [
        ['window', 3, 6],
        ['two', 0],
        ['next', 0],
        ['flank', 2, 7],
        ['window', 1, 7],
        ['arc', 0, 7],
        ['either', 4, 3],
        ['face', 5],
      ],
      target: [6, 1, 5, 0, 2, 3, 7, 4],
      start: [3, 7, 1, 2, 5, 0, 4, 6],
    },
  ];
  const tales = [
    'Flo pours tea through her own hand. The rug remembers the stain.',
    'Dex brought a plus one. Only their shadow arrived.',
    'The silver lids rise by themselves. Beneath each is a single warm peach.',
    'Ada reads the leaves. They spell out a name missing from the guest list.',
    'The piano plays a song the family buried with the house.',
    'Boo catches the flying teaspoon. All the other spoons applaud.',
    'Gus and Hex step out of the mirror, dripping lake water.',
    'Their breath frosts the windows from the outside.',
    'The candles burn down to little brass keys.',
    'One key opens a clock. Inside, a moth beats out a second heartbeat.',
    'The crystal drops chime. Every portrait turns toward the lake.',
    'A crack in the last teacup draws a map to the old dock.',
    'The guests cross the lawn in silence. The grass stays perfectly still.',
    'An empty boat floats in. Eight pale oars stand up to greet them.',
    'The lake lifts like a curtain. A second dining room glows below.',
    'The ghosts sail home. At your place lies a card for dinner next year.',
  ];
  function describe([op, b, c]) {
    const one = names[b],
      two = names[c];
    switch (op) {
      case 'seat':
        return 'Seat ' + (b + 1);
      case 'next':
        return 'Beside ' + one;
      case 'after':
        return 'Just after ' + one;
      case 'face':
        return 'Faces ' + one;
      case 'apart':
        return 'Away from ' + one;
      case 'two':
        return '2 seats from ' + one;
      case 'window':
        return 'Seat ' + (b + 1) + ' or ' + (c + 1);
      case 'either':
        return 'By ' + one + ' or ' + two;
      case 'flank':
        return 'By ' + one + ' & ' + two;
      case 'arc':
        return one + ' before ' + two;
    }
  }
  const places = (n) =>
    Array.from({ length: n }, (_, i) => [
      211 + 157 * Math.sin((i * 2 * Math.PI) / n),
      228 - 162 * Math.cos((i * 2 * Math.PI) / n),
    ]);
  const points = (f, k) =>
    k
      ? 1 +
        Number(k <= route(f.start, f.target).length + 2) +
        Number(k === route(f.start, f.target).length)
      : 0;
  function toast(u) {
    const { s, canvas, button, metrics, guide, say, score, hotkeys, loop } = u;
    const { c, rect, dot, line, text, point } = canvas('A midnight dinner for ghosts', 844, 460);
    const ink = '#16182d',
      cream = '#fff2d6',
      mint = '#92ffd0',
      gold = '#ffcd71',
      wine = '#682e52';
    let f,
      n,
      pos,
      r,
      note = '',
      flight = null;
    const log = () => s.logs[s.page],
      mark = () => s.mark[s.page] - 1;
    function ghost(x, y, p, i, ok, marked) {
      const tint = hues[p];
      dot(x, y, 46, marked ? gold : ok ? mint : '#4b4266');
      dot(x, y, 42, ink);
      dot(x, y - 7, 22, tint);
      rect(x - 22, y - 7, 44, 18, tint);
      for (let j = -1; j <= 1; j++) dot(x + 15 * j, y + 10, 7, tint);
      for (const j of [-1, 1]) {
        if (ok) {
          line(x + 9 * j - 4, y - 7, x + 9 * j, y - 11, ink, 3);
          line(x + 9 * j + 4, y - 7, x + 9 * j, y - 11, ink, 3);
        } else dot(x + 9 * j, y - 8, 4, ink);
      }
      dot(x + 31, y - 31, 15, marked ? gold : cream);
      text(i + 1, x + 31, y - 30, 21, ink);
      text(names[p], x, y + 29, 21, cream);
      if (ok) {
        dot(x - 31, y - 31, 13, mint);
        text('✓', x - 31, y - 31, 19, ink);
      }
    }
    function draw(t = 1) {
      rect(0, 0, 844, 460, ink);
      for (let i = 0; i < 49; i++) rect(8 + ((i * 103) % 400), (61 * i) % 460, 3, 3, '#faf2bd59');
      dot(211, 228, 151, '#a87754');
      dot(211, 228, 145, wine);
      dot(211, 228, 110, '#532947');
      dot(211, 228, 106, wine);
      text(f.name, 211, 194, f.name.length > 11 ? 22 : 25, cream);
      text(r.done ? 'SERVED' : r.flags.filter(Boolean).length + ' / ' + n, 211, 237, 33, gold);
      text(r.done ? '★'.repeat(points(f, log().length)) : 'CLOCKWISE', 211, 279, 22, mint);
      for (const j of [-1, 0, 1]) {
        const x = 211 + j * 25,
          y = 141 + Math.abs(j) * 6;
        rect(x - 4, y, 8, 18, cream);
        dot(x, y - 6, 6, gold);
        dot(x, y - 4, 3, cream);
      }
      const marked = mark() < 0 ? -1 : r.a[mark()];
      pos.forEach(([x, y], i) => {
        const p = r.a[i];
        if (flight && t < 1) {
          const old = flight.indexOf(p),
            [a, b] = pos[old],
            wave = Math.sin(t * Math.PI) * 0.15;
          x = a + (x - a) * t + (y - b) * wave;
          y = b + (y - b) * t - (pos[i][0] - a) * wave;
        }
        ghost(x, y, p, i, r.flags[p], p === marked);
      });
      for (let p = 0; p < n; p++) {
        const y = 14 + (432 / n) * p,
          h = 432 / n - 5;
        rect(426, y, 408, h, p === marked ? gold : r.flags[p] ? '#254541' : '#2c2944');
        rect(426, y, 7, h, hues[p]);
        text(r.flags[p] ? '✓' : '·', 454, y + h / 2, 28, p === marked ? ink : r.flags[p] ? mint : cream);
        text(names[p], 477, y + h / 2, 25, p === marked ? ink : hues[p], 'left');
        text(describe(f.clues[p]), 552, y + h / 2, 24, p === marked ? ink : cream, 'left');
      }
    }
    function show(actions = 0) {
      r = replay(f, log());
      if (r.done) {
        s.mark[s.page] = 0;
        if (!s.best[s.page].length || r.count < s.best[s.page].length) s.best[s.page] = log().slice();
      }
      const par = route(f.start, f.target).length,
        stars = s.best.reduce((sum, b, i) => sum + points(dinners[i], b.length), 0);
      const locked = r.done || r.count >= 60;
      hint.disabled = locked;
      undo.disabled = reset.disabled = !r.count && mark() < 0;
      buttons.forEach((b, i) => {
        b.hidden = i >= n;
        b.disabled = locked;
        if (i < n) b.textContent = i + 1 + ' ' + names[r.a[i]] + (mark() === i ? ' ✓' : '');
      });
      metrics(
        ['Dinner', s.page + 1 + '/16'],
        ['Happy', r.flags.filter(Boolean).length + '/' + n],
        ['Swaps', r.count + ' / ' + par],
        ['Best', s.best[s.page].length || '—'],
      );
      const label = r.a
        .map(
          (p, i) =>
            'Seat ' +
            (i + 1) +
            ' ' +
            names[p] +
            '. ' +
            describe(f.clues[p]) +
            (r.flags[p] ? ' satisfied.' : ' pending.'),
        )
        .join(' ');
      c.setAttribute('aria-label', label);
      if (r.done) say(points(f, r.count) + '/3 stars. ' + tales[s.page]);
      else if (locked) say('Swap limit reached. Undo or retry this dinner.');
      else
        say(
          note ||
            (mark() >= 0
              ? names[r.a[mark()]] +
                ' · ' +
                describe(f.clues[r.a[mark()]]) +
                '. Pick a second seat or tap again to cancel.'
              : 'Pick two seats to swap. Green checks mark happy guests.'),
        );
      draw(flight ? 0 : 1);
      score(stars, actions);
    }
    let elapsed = 0;
    function choose(i) {
      if (r.done || i >= n || i < 0 || r.count >= 60) return;
      flight = null;
      note = '';
      const first = mark();
      if (first < 0 || i === first) {
        s.mark[s.page] = first === i ? 0 : i + 1;
        show();
        return;
      }
      flight = r.a;
      elapsed = 0;
      s.mark[s.page] = 0;
      log().push(Math.min(i, first) * 8 + Math.max(i, first));
      show(1);
    }
    const buttons = names.map((name, i) => button(name, () => choose(i)));
    const undo = button('Undo', () => {
      note = '';
      flight = null;
      if (mark() >= 0) s.mark[s.page] = 0;
      else log().pop();
      show();
    });
    const reset = button('Retry', () => {
      log().length = 0;
      s.mark[s.page] = 0;
      open(0);
    });
    const hint = button('Hint', () => {
      flight = null;
      const pair = route(r.a, f.target)[0],
        i = Math.floor(pair / 8),
        j = pair % 8;
      s.mark[s.page] = i + 1;
      note =
        'Try seat ' +
        (j + 1) +
        '. That gives ' +
        names[r.a[j]] +
        ' their final place at seat ' +
        (i + 1) +
        '.';
      show();
    });
    button('Previous', () => open(-1));
    button('Next dinner', () => open(1));
    function open(d) {
      s.page = (s.page + d + 16) % 16;
      f = dinners[s.page];
      n = f.start.length;
      pos = places(n);
      flight = null;
      note = '';
      log().length = replay(f, log()).count;
      if (mark() >= n) s.mark[s.page] = 0;
      show();
    }
    const keys = {
      u: () => undo.click(),
      h: () => hint.click(),
      r: () => reset.click(),
      n: () => open(1),
      j: () => open(-1),
    };
    buttons.forEach((b, i) => (keys[i + 1] = () => b.click()));
    hotkeys(keys);
    c.onpointerdown = (e) => {
      const [x, y] = point(e);
      if (x >= 426) {
        const guest = Math.floor(((y - 14) * n) / 432);
        choose(r.a.indexOf(guest));
      } else choose(pos.findIndex(([a, b]) => Math.hypot(a - x, b - y) <= 51));
    };
    loop((dt) => {
      if (!flight) return;
      elapsed += dt;
      draw(Math.min(1, elapsed * 4));
      if (elapsed >= 0.25) flight = null;
    });
    guide(
      'Make every ghost happy. Swap any two guests by tapping them, their wishes or their seat numbers (1–8). “Just after Boo” means the seat clockwise from Boo. If Ada wants Boo before Cy, meet Boo first going clockwise from Ada. “By” means beside. “Away” means nonadjacent. Two seats away leaves one guest between. Match par for three stars, or finish within two extra swaps for two. H hints, U undoes, R retries, N/J change dinners.',
    );
    for (const [i, path] of s.best.entries()) {
      const round = replay(dinners[i], path);
      if (!round.done || round.count !== path.length) s.best[i] = [];
    }
    open(0);
  }
  if (typeof module !== 'undefined')
    module.exports = { toast, dinners, wishes, describe, route, exchange, replay, points, places };
  else root.Cabinets.games.toast = toast;
})(globalThis);
