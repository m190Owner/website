(function (root) {
  'use strict';
  // A show is a graph on the nine pegs of a 3 x 3 rig. A cord
  // written 132 joins 1 and 3 in two beats. The first flame wins.
  const pegs = [1, 2, 3, 4, 5, 6, 7, 8, 9];
  function make([name, times, cords, rockets, goal]) {
    const edges = cords.split(' ').map((word) => [...word].map(Number));
    const nodes = pegs.filter((p) => edges.some(([a, b]) => a === p || b === p));
    const targets = [...rockets].map(Number);
    const sockets = nodes.filter((p) => !targets.includes(p));
    const dist = Array.from({ length: 10 }, (_, a) =>
      Array.from({ length: 10 }, (_, b) => (a === b ? 0 : Infinity)),
    );
    for (const [a, b, w] of edges) dist[a][b] = dist[b][a] = w;
    for (const via of nodes)
      for (const a of nodes)
        for (const b of nodes) dist[a][b] = Math.min(dist[a][b], dist[a][via] + dist[via][b]);
    return { name, times, edges, nodes, targets, sockets, goal, dist };
  }
  function arrivals(f, pins) {
    return f.dist.map((row) => Math.min(...pins.map((p, i) => (p ? row[p] + f.times[i] : Infinity))));
  }
  function results(f, pins) {
    const at = arrivals(f, pins);
    return f.targets.map((t) => at[t]);
  }
  function won(f, pins) {
    return (
      !pins.includes(0) &&
      pins.length === f.times.length &&
      results(f, pins).every((n, i) => n === f.goal[i])
    );
  }
  function plans(f, locked = f.times.map(() => 0)) {
    const choices = [];
    function search(pins) {
      if (pins.length === f.times.length) {
        choices.push(pins);
        return;
      }
      for (const p of f.sockets) {
        if (pins.includes(p) || (locked[pins.length] && locked[pins.length] !== p)) continue;
        search([...pins, p]);
      }
    }
    search([]);
    return choices;
  }
  function solve(f, pins) {
    return plans(f, pins).find((a) => won(f, a));
  }
  function pin(f, pins, i, p) {
    if (!f.sockets.includes(p) || i < 0 || i >= pins.length) return pins;
    const changed = pins.slice(),
      old = pins.indexOf(p);
    if (old >= 0) changed[old] = pins[i];
    changed[i] = old === i ? 0 : p;
    return changed;
  }
  const shows = [
    ['Sparkler', [0], '122 233 251 583', '38', [5, 6]],
    ['Shoelace', [0], '143 452 562 632 232 781 852 251', '37', [2, 5]],
    ['Duet', [0, 2], '122 233 143 364 452 562 471 693 783 892', '259', [9, 4, 2]],
    ['Blue hour', [0, 1], '122 254 233 362 563 451 473 781 892 694', '348', [5, 7, 3]],
    ['Switchyard', [0, 3], '144 122 231 365 452 564 471 583 892 781 692', '2579', [1, 7, 8, 5]],
    ['Catherine wheel', [0, 1, 2], '124 232 361 693 894 781 472 143 253 562', '358', [8, 9, 1]],
    ['Star garden', [0, 1, 3], '122 233 143 452 251 362 562 583 474 782 891 693', '1469', [6, 4, 5, 2]],
    ['Rain delay', [0, 2, 4], '142 123 233 364 451 474 784 852 563 692 894', '2378', [7, 6, 7, 4]],
    [
      'Lemon sky',
      [0, 1, 2],
      '123 232 142 254 361 453 562 472 581 694 783 891 243',
      '2567',
      [3, 3, 2, 4],
    ],
    [
      'Waterfall',
      [0, 1, 3, 4],
      '124 231 143 252 365 454 563 471 581 692 783 894 153 863',
      '3489',
      [5, 2, 4, 6],
    ],
    [
      'Rose gold',
      [0, 1, 2, 4],
      '122 234 145 253 362 452 564 474 582 693 781 894 353 751',
      '2589',
      [2, 4, 5, 5],
    ],
    [
      'Finale',
      [0, 2, 3, 5],
      '124 233 143 254 365 455 563 474 583 692 782 894 154 753 683',
      '1468',
      [7, 9, 2, 4],
    ],
  ].map(make);
  function legal(f, pins) {
    return (
      pins.length === f.times.length &&
      pins.every((p, i) => !p || (f.sockets.includes(p) && pins.indexOf(p) === i))
    );
  }
  function help(f, pins) {
    if (won(f, pins)) return 'The timing is right. Run the show!';
    const good = solve(f, pins);
    if (good) {
      const i = pins.indexOf(0);
      return (
        'Set ' +
        String.fromCharCode(65 + i) +
        ' at peg ' +
        good[i] +
        '. Its flame starts on beat ' +
        f.times[i] +
        '.'
      );
    }
    const fail = f.targets.findIndex((q, i) => arrivals(f, pins)[q] < f.goal[i]);
    if (fail >= 0) {
      const q = f.targets[fail],
        beat = arrivals(f, pins)[q];
      const i = pins.findIndex((p, j) => p && f.times[j] + f.dist[p][q] === beat);
      return (
        String.fromCharCode(65 + i) +
        ' hits the rocket marked ' +
        f.goal[fail] +
        ' on beat ' +
        beat +
        '. Move that match.'
      );
    }
    const best = solve(
        f,
        f.times.map(() => 0),
      ),
      i = pins.findIndex((p, i) => p && p !== best[i]);
    return (
      'These positions cannot all work. Try moving ' +
      String.fromCharCode(65 + i) +
      ' to peg ' +
      best[i] +
      '.'
    );
  }
  function wick(u) {
    const { s, canvas, guide, say, hotkeys, button, loop, metrics, score } = u;
    const { c, point, bg, text, dot, line, rect } = canvas('Firework timing rig', 660, 590);
    const cream = '#fff3d6',
      gold = '#ffcf72',
      ink = '#17142e',
      mint = '#86ffd6',
      rose = '#ff8798',
      palette = ['#ffd471', '#89ddff', '#eba7ff', '#ff9f7c'];
    const pos = (p) => [115 + 215 * ((p - 1) % 3), 92 + 174 * Math.floor((p - 1) / 3)];
    const mid = (i) => 330 + (i - (f.times.length - 1) / 2) * 153;
    let f,
      pins,
      pick,
      history,
      t = 0,
      end = 0,
      playing = false,
      active = false,
      forecast = false,
      at = [];
    function load() {
      f = shows[s.page];
      pins = s.pins[s.page];
      if (!legal(f, pins)) pins = s.pins[s.page] = f.times.map(() => 0);
      pick = Math.max(0, pins.indexOf(0));
      history = [];
      edit();
    }
    function edit() {
      t = 0;
      active = playing = false;
      at = arrivals(f, pins);
      end = pins.includes(0)
        ? 0
        : Math.ceil(Math.max(...f.edges.map(([a, b, w]) => (at[a] + at[b] + w) / 2))) + 1;
      refresh();
    }
    function draw() {
      bg('#181732');
      for (let i = 0; i < 25; i++) {
        const x = i * 27,
          h = 18 + ((i * 47) % 82);
        rect(x, 517 - h, 26, h, '#29254b');
        for (let j = 0; j < h - 15; j += 20) rect(x + 6, 527 - h + j, 6, 9, '#554161');
      }
      const time = active ? t : -1;
      for (const [a, b, cost] of f.edges) {
        const [x, y] = pos(a),
          [v, w] = pos(b);
        line(x, y, v, w, '#493c54', 14);
        line(x, y, v, w, '#d18c6b', 5);
        for (const [i, j, m, n, k] of [
          [x, y, v, w, a],
          [v, w, x, y, b],
        ]) {
          if (time < at[k]) continue;
          const pct = Math.min(1, (time - at[k]) / cost),
            cx = i + (m - i) * pct,
            cy = j + (n - j) * pct;
          line(i, j, cx, cy, '#933d61', 10);
          line(i, j, cx, cy, gold, 5);
          if (pct < 1 && time < at[a] + (cost + at[b] - at[a]) / 2) {
            dot(cx, cy, 13, '#ff993f77');
            dot(cx, cy, 7, cream);
          }
        }
        const sx = (x + v) / 2,
          sy = (y + w) / 2;
        dot(sx, sy, 20, ink);
        text(cost, sx, sy, 25, cream);
      }
      for (const q of f.nodes) {
        const [x, y] = pos(q),
          i = f.targets.indexOf(q),
          j = pins.indexOf(q),
          lit = time >= at[q];
        if (i >= 0) {
          const target = f.goal[i],
            hit = at[q] === target,
            info = lit || (!active && forecast && isFinite(at[q])),
            color = info ? (hit ? mint : rose) : gold;
          if (lit && time - at[q] <= 1) {
            const k = time - at[q];
            for (let j = 0; j < 24; j++) {
              const a = (j * Math.PI) / 12 + q,
                r = 40 + (j % 2 ? 26 : 50) * Math.sin(k * 1.6);
              dot(
                x + Math.cos(a) * r,
                y + Math.sin(a) * r + k * k * 22,
                5 * (1 - k),
                j % 3 ? color : cream,
              );
            }
          }
          // A striped rocket body, nose and fins
          for (const d of [-1, 1]) {
            line(x, y - 45, x + d * 29, y - 16, color, 9);
            line(x + d * 20, y + 8, x + d * 34, y + 28, color, 10);
          }
          rect(x - 28, y - 21, 56, 50, color);
          rect(x - 24, y - 16, 48, 40, '#492441');
          text(target, x, y + 5, 31, cream);
          rect(x - 19, y + 29, 38, 5, color);
          if (info) {
            rect(x - 51, y + 37, 102, 32, ink);
            text((hit ? '✓ ' : 'at ') + at[q], x, y + 53, 25, color);
          }
        } else {
          const color = j < 0 ? '#91a4ce' : palette[j];
          dot(x, y, 37, lit ? gold : j === pick ? cream : '#34355d');
          dot(x, y, 31, color);
          dot(x, y, 26, ink);
          text(j < 0 ? q : 'ABCD'[j], x, y, 31, j >= 0 ? color : cream);
          if (j >= 0) {
            rect(x - 30, y + 29, 60, 28, ink);
            text('#' + q, x, y + 44, 22, cream);
          }
        }
      }
      rect(0, 517, 660, 73, '#100f23');
      for (let i = 0; i < f.times.length; i++) {
        const x = mid(i),
          color = palette[i];
        rect(x - 71, 525, 142, 57, pick === i ? cream : '#453961');
        rect(x - 67, 529, 134, 49, pick === i ? '#4b3956' : ink);
        dot(x - 41, 553, 18, color);
        text('ABCD'[i], x - 41, 553, 25, ink);
        text('t+' + f.times[i], x + 21, 554, 26, color);
      }
      rect(0, 0, 660, 31, '#242242');
      text(f.name + (s.cleared & (1 << s.page) ? ' ✓' : ''), 14, 16, 22, cream, 'left');
      text(
        active
          ? 'Beat ' + Math.min(Math.floor(t), end - 1)
          : forecast
            ? 'Forecast'
            : 'Place ' + 'ABCD'[pick],
        644,
        16,
        22,
        mint,
        'right',
      );
      if (active) rect(0, 29, (660 * t) / end, 4, gold);
    }
    function refresh(note = '', act = 0) {
      const done = active && t >= end,
        solved = won(f, pins);
      if (done && solved) s.cleared |= 1 << s.page;
      const count = s.cleared.toString(2).split('1').length - 1;
      const hits = f.targets.filter(
        (p, i) => at[p] === f.goal[i] && (active ? at[p] <= t : forecast),
      ).length;
      metrics(
        ['Show', s.page + 1 + ' / 12'],
        ['Matches', pins.filter(Boolean).length + ' / ' + f.times.length],
        ['On time', (active || forecast ? hits : '–') + ' / ' + f.targets.length],
        ['Perfect', count + ' / 12'],
      );
      score(count, act);
      run.textContent = playing ? 'Pause' : active && !done ? 'Resume' : done ? 'Replay' : 'Light fuses';
      run.disabled = !end;
      step.disabled = skip.disabled = !end || done;
      select.hidden = f.times.length === 1;
      undo.disabled = !history.length;
      predict.textContent = forecast ? 'Hide forecast' : 'Forecast';
      const msg = done
        ? solved
          ? 'Perfect show! Try the next rig or watch the finale again.'
          : 'Pink labels show actual beats. Move a match and try again.'
        : active
          ? 'Gold traces the sparks. A rocket fires on first contact.'
          : !end
            ? 'Tap a blue peg for match ' + 'ABCD'[pick] + '. The rocket numbers are target beats.'
            : 'Light the fuses or step through one beat at a time.';
      say(note || msg);
      c.setAttribute(
        'aria-label',
        f.name +
          '. ' +
          f.edges.map(([a, b, k]) => a + ' to ' + b + ' in ' + k).join(', ') +
          '. ' +
          f.targets
            .map(
              (v, i) =>
                'Rocket at ' +
                v +
                ' needs ' +
                f.goal[i] +
                (active && at[v] <= t ? ', fired at ' + at[v] : ''),
            )
            .join('. ') +
          '. ' +
          pins
            .map((p, i) => 'ABCD'[i] + ' at beat ' + f.times[i] + (p ? ' on ' + p : ' unplaced'))
            .join(', '),
      );
      draw();
    }
    function set(i) {
      if (i >= f.times.length) return;
      pick = i;
      refresh('Match ' + 'ABCD'[i] + ' starts on beat ' + f.times[i] + '. Choose a peg.');
    }
    function change(next) {
      if (next === pins || next.join() === pins.join()) return;
      if (history.length === 100) history.shift();
      history.push({ pins, pick });
      s.pins[s.page] = pins = next;
      if (pins.includes(0)) pick = pins.indexOf(0);
      edit();
    }
    function place(q) {
      if (f.targets.includes(q)) {
        refresh(
          'Rocket ' +
            q +
            ' must fire on beat ' +
            f.goal[f.targets.indexOf(q)] +
            '. Place matches on round pegs.',
        );
        return;
      }
      change(pin(f, pins, pick, q));
    }
    function advance(time) {
      t = Math.min(end, time);
      active = true;
      if (t >= end) playing = false;
      refresh('', t >= end ? 1 : 0);
    }
    const run = button('Light fuses', () => {
        if (t >= end) t = 0;
        active = true;
        playing = !playing;
        refresh();
      }),
      step = button('Beat +1', () => {
        playing = false;
        advance(Math.floor(t) + 1);
      }),
      skip = button('Finish', () => advance(end)),
      select = button('Match ↻', () => set((pick + 1) % f.times.length)),
      predict = button('Forecast', () => {
        forecast = !forecast;
        refresh(forecast ? 'Labels predict the earliest spark from the matches in place.' : '');
      }),
      advice = button('Hint', () => {
        playing = false;
        refresh(help(f, pins));
      }),
      undo = button('Undo', () => {
        const before = history.pop();
        if (!before) return;
        pick = before.pick;
        s.pins[s.page] = pins = before.pins;
        edit();
      });
    function page(d) {
      s.page = (s.page + d + 12) % 12;
      load();
    }
    button('Previous', () => page(-1));
    button('Clear rig', () => change(f.times.map(() => 0)));
    button('Next show', () => page(1));

    c.onpointerdown = (e) => {
      const [x, y] = point(e);
      if (y >= 517) {
        const i = f.times.findIndex((_, j) => Math.abs(x - mid(j)) <= 76);
        if (i >= 0) set(i);
        return;
      }
      for (const q of f.nodes) {
        const [a, b] = pos(q);
        if (Math.hypot(a - x, b - y) <= 70) {
          place(q);
          return;
        }
      }
    };
    hotkeys({
      ...Object.fromEntries(pegs.map((i) => [i, () => place(i)])),
      ...Object.fromEntries([...'abcd'].map((v, i) => [v, () => set(i)])),
      f: () => run.click(),
      ' ': () => run.click(),
      ArrowRight: () => step.click(),
      u: () => undo.click(),
      h: () => advice.click(),
    });
    guide(
      'Place matches A–D on round pegs (1–9, left to right). Each starts at its own t+ beat. A spark follows every cord, including through rockets. Cord numbers give travel time. Hit each rocket on the beat printed inside. Tap a match below to move it, swap with another match or tap its own peg to remove it. F runs or pauses, → steps, H gives a clue. Forecast previews arrivals.',
    );
    load();
    loop((dt) => {
      if (!playing) return;
      const old = Math.floor(t);
      t = Math.min(end, t + dt * 2);
      if (Math.floor(t) !== old) advance(t);
      else draw();
    });
  }
  if (typeof module !== 'undefined')
    module.exports = { wick, shows, arrivals, results, won, plans, solve, help, pin, legal };
  else root.Cabinets.games.wick = wick;
})(globalThis);
