(function (root) {
  'use strict';
  const pitches = ['C', 'D', 'E', 'G', 'A'],
    hz = [261.63, 293.66, 329.63, 392, 440];
  const colors = ['#fd9ca9', '#ffbf75', '#f8e89c', '#9aefcb', '#a3c6ff'];
  // Pin numbers 1–5 rise through a pentatonic scale. A delayed tooth
  // wraps at the end of the roll so the instrument can play a continuous loop.
  const layouts = [
    ['Pine', [[1, 0]], '135320'],
    ['Tin roofs', [[2, 0]], '210430'],
    ['Finches', [[1, 1]], '12505310'],
    ['Twilit', [[1, -1]], '04532042'],
    ['Carousel', [[2, 2]], '20325204'],
    [
      'Riverside',
      [
        [1, 0],
        [3, 0],
      ],
      '12043501',
    ],
    [
      'Kites',
      [
        [1, 1],
        [3, -1],
      ],
      '1540302015',
    ],
    [
      'Waltz',
      [
        [2, -2],
        [4, 1],
      ],
      '1030450140',
    ],
    [
      'Sundial',
      [
        [1, 2],
        [2, -2],
      ],
      '5310425301',
    ],
    [
      'Jasmine',
      [
        [2, 2],
        [5, 0],
      ],
      '012054303150',
    ],
    [
      'Frost',
      [
        [1, -1],
        [4, 1],
        [6, 0],
      ],
      '101030545032',
    ],
    [
      'Music hall',
      [
        [2, 1],
        [3, 0],
        [5, -2],
      ],
      '153021105320',
    ],
  ];
  function strike(l, i, p) {
    if (!p) return [];
    return [[0, 0], ...l.teeth].map(([delay, shift]) => [(i + delay) % l.n, 1 + ((p + 4 + shift) % 5)]);
  }
  function play(l, pins) {
    const notes = Array(l.n).fill(0);
    pins.forEach((p, i) => {
      for (const [t, q] of strike(l, i, p)) notes[t] |= 1 << (q - 1);
    });
    return notes;
  }
  function chart(k) {
    if (k === 12) return { name: 'Studio', teeth: [], n: 16, goal: null };
    const [name, teeth, tune] = layouts[k],
      l = { name, teeth, n: tune.length };
    l.goal = play(l, [...tune].map(Number));
    return l;
  }
  function bitCount(n) {
    let c = 0;
    while (n) {
      c++;
      n &= n - 1;
    }
    return c;
  }
  function diff(l, pins) {
    const actual = play(l, pins);
    let extra = 0,
      left = 0;
    if (l.goal)
      l.goal.forEach((n, i) => {
        extra += bitCount(actual[i] & ~n);
        left += bitCount(n & ~actual[i]);
      });
    return { actual, left, extra, won: !!l.goal && !left && !extra };
  }
  // Discard pins which would sound a note outside the score.
  // Every note must still be reachable by a remaining pin.
  function solve(l, pins = [], limit = 2) {
    const choices = [],
      found = [],
      must = l.goal.slice();
    for (let i = 0; i < l.n; i++) {
      const row = [];
      for (let p = 0; p <= 5; p++) {
        if (pins[i] && pins[i] !== p) continue;
        const hits = strike(l, i, p);
        if (hits.every(([j, q]) => must[j] & (1 << (q - 1)))) row.push([p, hits]);
      }
      choices.push(row);
    }
    const cover = Array.from({ length: l.n + 1 }, () => Array(l.n).fill(0));
    for (let i = l.n - 1; i >= 0; i--) {
      cover[i] = cover[i + 1].slice();
      for (const [, hits] of choices[i]) for (const [j, q] of hits) cover[i][j] |= 1 << (q - 1);
    }
    function visit(i, need, chosen) {
      if (need.some((v, j) => v & ~cover[i][j])) return;
      if (i === l.n) {
        found.push(chosen);
        return;
      }
      for (const [p, hits] of choices[i]) {
        const next = need.slice();
        for (const [j, q] of hits) next[j] &= ~(1 << (q - 1));
        visit(i + 1, next, [...chosen, p]);
        if (found.length === limit) return;
      }
    }
    visit(0, must, []);
    return found;
  }

  function clue(l, pins) {
    const goal = solve(l, [], 1)[0];
    let i = pins.findIndex((v, j) => v && v !== goal[j]);
    if (i >= 0) return [i, 0, 'This pin cannot be part of the final roll.'];
    let best = -1;
    for (let j = 0; j < l.n; j++) {
      if (pins[j] || !goal[j]) continue;
      const a = pins.slice();
      a[j] = goal[j];
      const hit = diff(l, pins).left - diff(l, a).left;
      if (hit > best) {
        i = j;
        best = hit;
      }
    }
    if (i >= 0)
      return [i, goal[i], 'It supplies ' + best + ' missing ' + (best === 1 ? 'note.' : 'notes.')];
  }
  function cylinder(u) {
    const { s, canvas, loop, metrics, guide, button, hotkeys, score, say } = u;
    const { rect, text, dot, line, bg, point, c, ctx } = canvas(
      'Music box roll. Tap a note row in any beat to place a pin. Hollow rings are missing notes, dots are matches and crosses are extra notes.',
      768,
      512,
    );
    const white = '#fff5d9',
      gold = '#ffd684',
      red = '#ff8398',
      ink = '#18162c',
      green = '#9ef0c5';
    let l,
      d,
      cell,
      active = -1,
      clock = 0,
      head = 0,
      target = false,
      voice = false,
      audio,
      brush,
      tip,
      history = [],
      drag = false;
    const studio = () => s.page === 12,
      pins = () => s.rolls[s.page];
    const row = (p) => 113 + 60 * (5 - p),
      column = (i) => 68 + (i + 0.5) * cell;
    function ring(x, y, r, col, w = 3) {
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.lineWidth = w;
      ctx.strokeStyle = col;
      ctx.stroke();
    }
    function draw() {
      bg('#28203e');
      text(l.name, 20, 26, 26, white, 'left');
      text(
        active >= 0 ? (target ? 'Score' : 'Roll') + ' • ' + (active + 1) : 'Beat ' + (head + 1),
        748,
        26,
        23,
        green,
        'right',
      );
      for (let i = 0; i < l.n; i++) {
        const x = column(i);
        const col = i === active ? gold : i === head ? '#86719e' : i % 2 ? '#352c50' : '#47395d';
        rect(x - cell / 2 + 1, 52, cell - 2, 341, col);
        text(i + 1, x, 68, 19, i === active ? ink : white);
      }
      for (let p = 1; p <= 5; p++) {
        const y = row(p),
          color = colors[p - 1];
        text(pitches[p - 1], 35, y, 28, color);
        line(65, y + 30, 747, y + 30, ink, 2);
        for (let i = 0; i < l.n; i++) {
          const x = column(i),
            mask = 1 << (p - 1),
            sound = d.actual[i] & mask,
            need = (l.goal?.[i] || 0) & mask;
          if (need) ring(x, y, 16, ink, 6);
          if (need) ring(x, y, 16, color);
          if (sound) dot(x, y, 11, color);
          if (sound && !need && !studio()) {
            dot(x, y, 14, red);
            for (const q of [-1, 1]) line(x - 7, y - 7 * q, x + 7, y + 7 * q, ink, 4);
          }
          if (pins()[i] === p) {
            rect(x - 13, y + 17, 26, 6, ink);
            rect(x - 10, y + 18, 20, 4, white);
          }
          if (i === active && (target ? need : sound)) ring(x, y, 20, white);
          if (tip?.[0] === i && p === (tip[1] || pins()[i])) ring(x, y, 22, gold, 4);
        }
      }
      if (brush) {
        const [i, p] = brush;
        for (const [j, q] of strike(l, i, p)) ring(column(j), row(q), 21, white, 2);
      }
      rect(0, 396, 768, 116, ink);
      for (let i = 0; i < l.n; i++) {
        const p = pins()[i],
          x = column(i);
        rect(x - cell / 2 + 2, 402, cell - 4, 45, i === head ? white : '#413459');
        text(p ? pitches[p - 1] : '·', x, 424, 25, i === head ? ink : p ? colors[p - 1] : white);
      }
      text('Pin', 33, 424, 23, gold);
      const gears = l.teeth
        .map(([t, p]) => '+' + t + 'b ' + (p > 0 ? '↑' + p : p < 0 ? '↓' + -p : 'same'))
        .join('   ');
      text(
        studio()
          ? 'Studio • ' + (s.layer ? 'Mirror pins on' : 'Single pins')
          : d.won
            ? 'Score restored!'
            : 'Echoes   ' + gears,
        384,
        479,
        23,
        d.won ? green : white,
      );
    }
    function tone(bits) {
      if (!audio || !voice) return;
      for (let i = 0; i < 5; i++)
        if (bits & (1 << i)) {
          const now = audio.currentTime,
            osc = audio.createOscillator(),
            gain = audio.createGain();
          osc.type = 'sine';
          osc.frequency.value = hz[i];
          gain.gain.setValueAtTime(0.0001, now);
          gain.gain.exponentialRampToValueAtTime(0.065, now + 0.012);
          gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.5);
          osc.connect(gain);
          gain.connect(audio.destination);
          osc.start(now);
          osc.stop(now + 0.51);
        }
    }
    function sound() {
      if (voice) {
        voice = false;
        view();
        return;
      }
      try {
        if (!audio) audio = new root.AudioContext();
        audio.resume();
        voice = true;
        tone(1);
        view();
      } catch {
        voice = false;
        view('Sound is unavailable. Follow the lit notes to play silently.');
      }
    }
    function view(msg = '', n = 0) {
      d = diff(l, pins());
      if (d.won) s.won[s.page] = 1;
      metrics(
        ['Roll', studio() ? 'Studio' : s.page + 1 + '/12'],
        ['Missing', studio() ? '—' : d.left],
        ['Extra', studio() ? '—' : d.extra],
        ['Tempo', s.slow ? '72 bpm' : '120 bpm'],
      );
      playMine.textContent = active >= 0 && !target ? 'Stop roll' : 'Play roll';
      playScore.hidden = studio();
      playScore.textContent = active >= 0 && target ? 'Stop score' : 'Play score';
      practice.textContent = studio() ? 'Back to puzzles' : 'Studio';
      mute.textContent = voice ? 'Mute' : 'Sound on';
      pace.textContent = s.slow ? 'Faster' : 'Slower';
      undo.disabled = !history.length;
      help.disabled = studio() || d.won;
      apply.disabled = !tip;
      layer.hidden = !studio();
      layer.textContent = s.layer ? 'Single pins' : 'Mirror pins';
      say(
        msg ||
          (studio()
            ? 'Make a sixteen-beat loop. Mirror pins add an echo two beats later and two notes higher.'
            : d.won
              ? 'All notes match. Play the restored tune or move to the next roll.'
              : 'Fill the hollow rings without extra notes. Each pin echoes at the offsets below. Tap the same pin again to remove it.'),
      );
      draw();
      score(s.won.filter(Boolean).length, n);
    }
    function stop() {
      active = -1;
      clock = 0;
    }
    function setup() {
      l = chart(s.page);
      if (studio() && s.layer) l.teeth = [[2, 2]];
      stop();
      tip = brush = null;
      drag = false;
      head = 0;
      history = [];
      cell = 678 / l.n;
      view();
    }
    function run(isTarget) {
      if (isTarget && studio()) return;
      if (active >= 0 && target === isTarget) {
        stop();
        view();
        return;
      }
      target = isTarget;
      active = 0;
      clock = 0;
      tone((target ? l.goal : d.actual)[0]);
      view();
    }
    function remember() {
      history.push(pins().slice());
      if (history.length > 100) history.shift();
    }
    function set(i, p, save = true) {
      if (i < 0 || i >= l.n || p < 0 || p > 5) return;
      head = i;
      if (save) remember();
      stop();
      tip = null;
      pins()[i] = p;
      brush = null;
      if (p) tone(1 << (p - 1));
      view('', 1);
    }
    function enter(p) {
      set(head, pins()[head] === p ? 0 : p);
      head = (head + 1) % l.n;
      draw();
    }
    function hint() {
      if (studio() || d.won) return;
      tip = clue(l, pins());
      head = tip[0];
      view(
        'Beat ' +
          (head + 1) +
          ' · ' +
          (tip[1] ? 'Place ' + pitches[tip[1] - 1] : 'Remove the pin') +
          '. ' +
          tip[2],
      );
    }
    function use() {
      if (tip) set(tip[0], tip[1]);
    }
    function back() {
      if (!history.length) return;
      stop();
      tip = brush = null;
      s.rolls[s.page] = history.pop();
      view();
    }
    function swap() {
      if (studio()) s.page = s.bookmark;
      else {
        s.bookmark = s.page;
        s.page = 12;
      }
      setup();
    }
    const page = (j) => () => {
      s.page = ((studio() ? s.bookmark : s.page) + 12 + j) % 12;
      setup();
    };
    const playMine = button('', () => run(false)),
      playScore = button('', () => run(true)),
      mute = button('', sound);
    function tempo() {
      s.slow = !s.slow;
      view();
    }
    const pace = button('', tempo),
      undo = button('Undo', back),
      help = button('Hint', hint),
      apply = button('Apply hint', use);
    const practice = button('', swap),
      layer = button('', () => {
        s.layer = !s.layer;
        setup();
      });
    button('Clear roll', () => {
      remember();
      pins().fill(0);
      stop();
      tip = brush = null;
      view();
    });
    button('Previous', page(-1));
    button('Next roll', page(1));
    function focus(j) {
      head = (head + l.n + j) % l.n;
      tip = null;
      view();
    }
    hotkeys({
      1: () => enter(1),
      2: () => enter(2),
      3: () => enter(3),
      4: () => enter(4),
      5: () => enter(5),
      0: () => enter(0),
      ArrowLeft: () => focus(-1),
      ArrowRight: () => focus(1),
      z: back,
      h: hint,
      c: use,
      m: sound,
      t: () => run(true),
      ' ': () => run(false),
      s: swap,
      p: page(-1),
      n: page(1),
    });
    function locate(e) {
      const [x, y] = point(e),
        i = Math.floor((x - 68) / cell),
        p = 5 - Math.floor((y - 83) / 60);
      if (i >= 0 && i < l.n && p >= 1 && p <= 5) return [i, p];
    }
    c.onpointerdown = (e) => {
      const pos = locate(e);
      if (!pos) {
        const [x, y] = point(e);
        if (y > 394 && y < 450) set(Math.floor((x - 68) / cell), 0);
        return;
      }
      drag = true;
      c.setPointerCapture?.(e.pointerId);
      brush = pos;
      draw();
    };
    c.onpointermove = (e) => {
      if (drag) {
        brush = locate(e);
        draw();
      }
    };
    c.onpointercancel = () => {
      drag = false;
      brush = null;
      draw();
    };
    c.onpointerup = (e) => {
      if (!drag) return;
      drag = false;
      brush = null;
      const pos = locate(e);
      if (!pos) return draw();
      const [i, p] = pos;
      set(i, pins()[i] === p ? 0 : p);
    };
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) {
        stop();
        view();
      }
    });
    loop((dt) => {
      if (active < 0) return;
      clock += dt;
      const period = 60 / (s.slow ? 72 : 120);
      if (clock < period) return;
      clock -= period;
      active = (active + 1) % l.n;
      tone((target ? l.goal : d.actual)[active]);
      draw();
    });
    guide(
      'A pin plays its own note and adds echoes. +2b ↑1 means two beats later, one row higher. Both pitch and time wrap. Hold over a cell to preview its notes, release to place one pin per beat. Match every ring and remove red crosses. Keys 1–5 enter C D E G A, 0 clears a beat and arrows move the cursor. T plays the target, Space plays your roll, M toggles sound, Z undoes, H hints, C applies, S opens the studio and N/P change rolls.',
    );
    setup();
  }
  if (typeof module !== 'undefined')
    module.exports = { cylinder, layouts, chart, play, solve, clue, strike, diff };
  else root.Cabinets.games.cylinder = cylinder;
})(globalThis);
