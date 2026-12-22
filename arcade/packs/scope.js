(function (root) {
  'use strict';
  const deltas = [-7, 1, 7, -1],
    turns = ['Straight', 'Left', 'Right', 'Hold'];
  function initial(chart) {
    return chart.flights.map(([k, d]) => 4 * k + d);
  }
  function preview(chart, planes, command) {
    const who = Math.floor((command - 1) / 3),
      order = ((command - 1) % 3) + 1;
    let error = '',
      danger = [];
    const next = planes.map((p, i) => {
      if (p < 0) return -1;
      const k = p >> 2;
      if (i === who && order === 3) return p;
      const d = ((p % 4) + (i !== who ? 0 : order === 1 ? 3 : 1)) % 4,
        q = k + deltas[d];
      if (q < 0 || q > 48 || Math.abs((q % 7) - (k % 7)) > 1) {
        error = 'leaves the sector';
        danger = [i];
      } else if (chart.clouds.includes(q)) {
        error = 'enters a storm';
        danger = [i];
      }
      return q * 4 + d;
    });
    for (let i = 0; i < planes.length; i++)
      for (let j = 0; j < i; j++) {
        if (planes[i] < 0 || planes[j] < 0) continue;
        const a = next[i] >> 2,
          b = next[j] >> 2;
        if (a === b || (a === planes[j] >> 2 && b === planes[i] >> 2)) {
          error = 'traffic conflict';
          danger = [j, i];
        }
      }
    const landed = next.map((x, i) => (planes[i] < 0 || x >> 2 === chart.flights[i][2] ? -1 : x));
    return { next, landed, error, danger };
  }
  const complete = (planes) => planes.every((p) => p === -1);
  function options(planes) {
    const actions = [0];
    planes.forEach((p, i) => {
      if (p >= 0) actions.push(i * 3 + 1, i * 3 + 2, i * 3 + 3);
    });
    return actions;
  }
  function replay(chart, log) {
    let planes = initial(chart),
      ticks = 0;
    for (const op of log) {
      const command = parseInt(op, 16);
      if (!options(planes).includes(command) || complete(planes)) break;
      const { landed, error } = preview(chart, planes, command);
      if (error) break;
      planes = landed;
      ticks++;
    }
    return { planes, ticks };
  }
  const distance = (a, b) =>
    Math.abs((a % 7) - (b % 7)) + Math.abs(Math.floor(a / 7) - Math.floor(b / 7));
  function solve(chart, from = initial(chart), budget = 22000) {
    function bound(v) {
      return Math.max(...v.map((p, i) => (p < 0 ? 0 : distance(p >> 2, chart.flights[i][2]))));
    }
    let seen,
      remaining = budget;
    function visit(v, n) {
      if (complete(v)) return '';
      if (bound(v) > n) return false;
      const key = v.reduce((a, b) => a * 200 + b + 1, 0);
      if (seen.get(key) >= n) return false;
      if (--remaining < 0) return null;
      seen.set(key, n);
      for (const m of options(v)) {
        const { landed, error } = preview(chart, v, m);
        if (error) continue;
        const tail = visit(landed, n - 1);
        if (tail === null) return null;
        if (tail !== false) return m.toString(16) + tail;
      }
      return false;
    }
    for (let n = bound(from); n <= 36; n++) {
      seen = new Map();
      const path = visit(from, n);
      if (path !== false) return path;
    }
    return false;
  }
  const charts = [
    [
      'First shift',
      [
        [21, 1, 27],
        [3, 2, 45],
      ],
      [],
    ],
    [
      'Dunes',
      [
        [42, 1, 5],
        [6, 2, 28],
      ],
      [17, 18, 31, 32],
    ],
    [
      'Spiral',
      [
        [0, 1, 48],
        [48, 3, 0],
      ],
      [6, 42, 24, 26],
    ],
    [
      'Ridge',
      [
        [1, 2, 47],
        [41, 3, 14],
      ],
      [15, 22, 29, 30, 31, 18],
    ],
    [
      'Basin',
      [
        [0, 2, 46],
        [45, 0, 4],
        [6, 3, 42],
      ],
      [24, 25],
    ],
    [
      'Canyon',
      [
        [14, 1, 34],
        [3, 2, 45],
        [48, 3, 0],
      ],
      [16, 23, 25, 32],
    ],
    [
      'Cloudbank',
      [
        [42, 0, 6],
        [48, 3, 2],
        [3, 2, 35],
      ],
      [14, 15, 17, 18, 31, 32],
    ],
    [
      'X-ray',
      [
        [0, 1, 48],
        [6, 3, 42],
        [45, 0, 3],
      ],
      [11, 16, 32, 37],
    ],
    [
      'Junction',
      [
        [21, 1, 27],
        [3, 2, 45],
        [27, 3, 21],
        [45, 0, 3],
      ],
      [8, 12, 36, 40],
    ],
    [
      'Lattice',
      [
        [0, 1, 34],
        [14, 1, 48],
        [41, 3, 1],
        [45, 0, 6],
      ],
      [10, 18, 30, 38],
    ],
    [
      'Iceport',
      [
        [7, 1, 41],
        [47, 0, 0],
        [5, 2, 42],
        [27, 3, 2],
      ],
      [15, 29, 36, 16, 25, 32],
    ],
    [
      'Westward',
      [
        [0, 1, 48],
        [6, 2, 42],
        [48, 3, 0],
        [42, 0, 6],
      ],
      [8, 12, 16, 18, 30, 32, 36, 40],
    ],
  ].map(([name, flights, clouds]) => ({ name, flights, clouds }));
  const par = [7, 11, 12, 10, 12, 12, 12, 12, 11, 15, 11, 13];
  const ids = 'ABCD';
  function scope({ s, canvas, metrics, button, score, hotkeys, guide, say, loop }) {
    const { c, rect, text, dot, line, bg, point, ctx } = canvas(
      'Airport radar. Choose one flight per tick. Route each letter to its matching runway.',
      660,
      510,
    );
    const hues = ['#ffd372', '#86ecff', '#ff99bc', '#aff790'],
      white = '#f4fcff',
      ink = '#0e1b2b',
      red = '#ff8089';
    let chart,
      planes,
      focus,
      op,
      forecast,
      feedback = '',
      j,
      before = null,
      time = 1;
    const log = () => s.logs[j];
    const select = button('Flight', cycle),
      actions = ['Straight', '↶ Left', 'Right ↷', 'Hold'].map((label, i) =>
        button(label, () => order(i)),
      );
    const go = button('Advance', advance),
      back = button('Undo', undo),
      aid = button('Advisor', hint);
    button('Restart', reset);
    button('‹ Sector', () => load(-1));
    button('Sector ›', () => load(1));
    const coord = (k) => [44 + (k % 7) * 70, 45 + Math.floor(k / 7) * 70];
    const command = () => (op ? 3 * focus + op : 0);
    function draw() {
      bg('#0b2434');
      for (let k = 0; k < 49; k++) {
        const [x, y] = coord(k);
        rect(x - 34, y - 34, 68, 68, (k + Math.floor(k / 7)) % 3 ? '#123646' : '#143948');
        dot(x, y, 2, '#488290');
        if (chart.clouds.includes(k)) {
          for (let i = 0; i < 3; i++) dot(x - 13 + 13 * i, y - (i === 1 ? 9 : 2), 14, '#7e6c9a');
          line(x + 5, y - 6, x - 6, y + 10, white, 4);
          line(x - 6, y + 10, x + 5, y + 10, white, 4);
          line(x + 5, y + 10, x - 5, y + 23, white, 4);
        }
      }
      chart.flights.forEach(([, , k], i) => {
        const [x, y] = coord(k),
          col = hues[i];
        rect(x - 31, y - 31, 62, 62, col);
        rect(x - 27, y - 27, 54, 54, ink);
        text(planes[i] < 0 ? '✓' : ids[i], x, y, 31, col);
        for (const q of [-1, 1]) rect(x + q * 21 - 2, y - 18, 4, 36, col);
      });
      if (!complete(planes) && time === 1)
        planes.forEach((p, i) => {
          if (p < 0) return;
          const [x, y] = coord(p >> 2),
            [u, w] = coord(forecast.next[i] >> 2),
            color = forecast.danger.includes(i) ? red : hues[i];
          if (x === u && y === w) {
            dot(x, y, 31, color);
            return;
          }
          const d = forecast.next[i] % 4,
            dx = [0, 1, 0, -1][d],
            dy = [-1, 0, 1, 0][d];
          const a = x + dx * 43,
            b = y + dy * 43;
          line(x, y, a, b, color, 4);
          for (let z of [-1, 1]) line(a, b, a - dx * 9 + dy * z * 7, b - dy * 9 + dx * z * 7, color, 4);
          if (forecast.danger.includes(i)) text('!', x + 22, y - 18, 27, red);
        });
      planes.forEach((p, i) => {
        const old = before?.[i] ?? p;
        if (p < 0 && (time === 1 || old < 0)) return;
        const [x, y] = coord(old >> 2),
          [u, w] = coord(p < 0 ? chart.flights[i][2] : p >> 2);
        const a = x + (u - x) * time,
          b = y + (w - y) * time,
          col = hues[i],
          d = (p < 0 ? old : p) % 4;
        dot(a, b, 23, ink);
        if (focus === i) {
          dot(a, b, 23, white);
          dot(a, b, 20, ink);
        }
        ctx.save();
        ctx.translate(a, b);
        ctx.rotate((d * Math.PI) / 2);
        line(0, -18, 0, 16, col, 9);
        line(-16, 4, 0, -5, col, 6);
        line(16, 4, 0, -5, col, 6);
        line(-9, 15, 9, 15, col, 5);
        ctx.restore();
        text(ids[i], a - 22, b - 19, 21, col);
      });
      rect(510, 12, 142, 486, ink);
      text('FLIGHTS', 581, 41, 23, white);
      planes.forEach((p, i) => {
        const y = 97 + 75 * i;
        rect(519, y - 30, 124, 61, focus === i ? hues[i] : '#244459');
        text(ids[i] + ' ' + (p < 0 ? '✓' : '↑→↓←'[p % 4]), 581, y - 8, 26, focus === i ? ink : hues[i]);
        text(
          p < 0 ? 'Landed' : focus === i ? turns[op] : 'Straight',
          581,
          y + 16,
          19,
          focus === i ? ink : white,
        );
      });
      const done = complete(planes);
      text(
        done ? 'DONE' : forecast.error ? 'STOP' : 'CLEAR',
        580,
        406,
        26,
        done ? hues[0] : forecast.error ? red : hues[3],
      );
      text(
        done ? (log().length === par[j] ? '★ GOLD' : 'SAFE') : log().length + ' / ' + par[j],
        580,
        454,
        23,
        white,
      );
    }
    function refresh(action = 0) {
      const done = complete(planes);
      if (done && (!s.best[j] || s.best[j].length > log().length)) s.best[j] = log();
      forecast = preview(chart, planes, command());
      const total = s.best.filter(Boolean).length;
      score(total, action);
      metrics(
        ['Sector', j + 1 + ' · ' + chart.name],
        ['Tick', log().length + ' / ' + par[j]],
        ['Best', s.best[j].length || '–'],
        ['Cleared', total + '/12'],
      );
      select.disabled = done;
      select.textContent = done ? 'Landed' : 'Flight ' + ids[focus];
      for (const [i, b] of actions.entries()) {
        b.disabled = done;
        b.setAttribute('aria-pressed', i === op);
      }
      go.disabled = done || !!forecast.error || log().length >= 90;
      aid.disabled = done;
      back.disabled = !log().length;
      const bad = forecast.danger.map((i) => ids[i]).join(' + ');
      say(
        done
          ? (log().length === par[j] ? 'Perfect dispatch! ' : 'All flights safe. ') +
              total +
              '/12 sectors clear.'
          : feedback ||
              (log().length >= 90
                ? 'Out of time. Undo or restart.'
                : forecast.error
                  ? bad + ' · ' + forecast.error + '. Change a heading or hold one plane.'
                  : (op ? ids[focus] + ' · ' + turns[op] : 'All straight') +
                    '. Advance moves all planes one square.'),
      );
      draw();
    }
    function load(delta) {
      s.page = j = (s.page + delta + 12) % 12;
      chart = charts[j];
      const v = replay(chart, log());
      planes = v.planes;
      s.logs[j] = log().slice(0, v.ticks);
      focus = planes.findIndex((p) => p >= 0);
      op = 0;
      feedback = '';
      before = null;
      time = 1;
      refresh();
    }
    function pick(i) {
      if (planes[i] === undefined || planes[i] < 0) return;
      focus = i;
      op = 0;
      feedback = '';
      time = 1;
      refresh();
    }
    function cycle() {
      for (let i = 1; i <= planes.length; i++) {
        const n = (i + focus) % planes.length;
        if (planes[n] >= 0) {
          pick(n);
          break;
        }
      }
    }
    function order(n) {
      if (complete(planes)) return;
      time = 1;
      op = n;
      feedback = '';
      refresh();
    }
    function advance() {
      if (go.disabled) return;
      before = planes;
      time = 0;
      s.logs[j] += command().toString(16);
      planes = forecast.landed;
      if (planes[focus] < 0) focus = planes.findIndex((p) => p >= 0);
      op = 0;
      feedback = '';
      refresh(1);
    }
    function undo() {
      s.logs[j] = log().slice(0, -1);
      load(0);
    }
    function reset() {
      s.logs[j] = '';
      load(0);
    }
    function hint() {
      if (complete(planes)) return;
      const path = solve(chart, planes);
      if (path) {
        const cmd = parseInt(path[0], 16);
        if (cmd) focus = Math.floor((cmd - 1) / 3);
        op = cmd ? ((cmd - 1) % 3) + 1 : 0;
        feedback =
          (cmd ? ids[focus] + ' · ' + turns[op] : 'All straight') +
          '. ' +
          path.length +
          ' ticks to land everyone. Advance to accept.';
      } else
        feedback =
          path === null
            ? 'Too many possible routes. Undo and try an earlier turn.'
            : 'No safe route within 36 ticks. Undo or restart.';
      time = 1;
      refresh();
    }
    loop((dt) => {
      if (time === 1) return;
      time = Math.min(1, time + dt * 4.5);
      draw();
    });
    c.onpointerdown = (e) => {
      const [x, y] = point(e);
      if (x >= 510) {
        pick(Math.round((y - 97) / 75));
        return;
      }
      const a = Math.round((x - 44) / 70),
        b = Math.round((y - 45) / 70);
      if (a < 0 || a > 6 || b < 0 || b > 6 || complete(planes)) return;
      const cell = a + 7 * b,
        i = planes.findIndex((p) => p >> 2 === cell);
      if (i >= 0) {
        if (i === focus) order(3);
        else pick(i);
        return;
      }
      const p = planes[focus],
        d = deltas.indexOf(cell - (p >> 2));
      if (d < 0) return;
      const turn = (4 + d - (p % 4)) % 4;
      if (turn !== 2) order([0, 2, 0, 1][turn]);
    };
    hotkeys({
      1: () => pick(0),
      2: () => pick(1),
      3: () => pick(2),
      4: () => pick(3),
      a: () => order(1),
      d: () => order(2),
      w: () => order(0),
      s: () => order(3),
      x: advance,
      ' ': advance,
      h: hint,
      u: undo,
      r: reset,
      n: () => load(1),
      p: () => load(-1),
    });
    guide(
      'Match planes to lettered runways. Tap a plane or select 1–4. Issue one order per tick. A and D turn 90°, S holds one plane still, W clears orders. X advances everyone. A turn changes heading before moving. Red arrows warn of collisions, head-on swaps, storms and leaving the board. H proposes a safe move, U undoes. Meet par for gold.',
    );
    load(0);
  }
  if (typeof module !== 'undefined')
    module.exports = { scope, charts, preview, initial, par, solve, replay, complete };
  else root.Cabinets.games.scope = scope;
})(globalThis);
