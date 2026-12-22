(function (root) {
  'use strict';
  const names = [
    'First Light',
    'The Narrows',
    'Whitecaps',
    'Twins',
    'Tidepool',
    'The Shoals',
    'Moon Passage',
    'Sea Glass',
    'Last Ferry',
    'Lost Flotilla',
    'The Breakwater',
    'Cold Front',
  ];
  const charts = [
    ['C3 D3 D4 C5', 'A1 F1 A7 G6', 'B4'],
    ['B2 C2 D2 E2 E3 E4 E5', 'A3 D1 F7 G3 A7', 'D5'],
    ['C1 C2 C3 C4 E4 E5 E6 E7', 'A2 D7 G6 F1 B5', 'D3'],
    ['B4 C4 D4 E4 F4', 'A1 G1 A7 G7 C3 D5', 'B3 F6'],
    ['C2 D2 E2 C3 E3 C4 E4 D5', 'A4 G4 D1 D7 A1 G7', 'C5 F3'],
    ['B2 B3 C3 D4 E5 F5 F6', 'A7 G1 F2 B6 D1 D7 G4', 'F3 C6'],
    ['A3 B3 C3 D2 E3 F3 G3 D6 C6', 'A1 G1 A4 G4 B7 G7 D5', 'E4 F7'],
    ['B2 C2 C3 C4 E4 E5 E6 F6', 'A1 G1 A7 G7 A4 G4 D1 D7', 'D2 G3'],
    ['C2 C3 C4 C5 E3 E4 E5 E6', 'A2 A6 G2 G6 D1 D7 B4 F4', 'F5 G7'],
    ['D1 D2 B4 F4 D6 D7', 'A1 A7 G1 G7 A4 G4 C3 E5', 'B2 F6 D5'],
    ['C1 C2 B4 C4 D4 E4 F4 E6 E7', 'A1 G1 A7 G7 A4 G4 D2 D6', 'E1 B6 C6'],
    ['C2 C3 D2 E2 E3 C5 C6 D6 E6 E5 B4 F4', 'A1 G1 A7 G7 A4 G4 D1 D7 C4', 'B1 G3 G6'],
  ];
  const all = Array.from({ length: 49 }, (_, i) => i);
  const name = (i) => 'ABCDEFG'[i % 7] + (1 + Math.floor(i / 7));
  const parse = (s) => s.split(' ').map((p) => all.find((i) => name(i) === p));
  function near(i) {
    const x = i % 7,
      y = Math.floor(i / 7),
      d = y % 2 ? 1 : -1;
    return [
      [-1, 0],
      [1, 0],
      [0, -1],
      [0, 1],
      [d, -1],
      [d, 1],
    ]
      .map(([a, b]) => (x + a >= 0 && x + a < 7 ? i + a + 7 * b : -1))
      .filter((j) => j >= 0 && j < 49);
  }
  function ranges(reefs, from) {
    const q = [from],
      dist = Array(49).fill(-1);
    dist[from] = 0;
    for (const i of q)
      for (const j of near(i))
        if (dist[j] < 0 && !reefs.includes(j)) {
          dist[j] = dist[i] + 1;
          q.push(j);
        }
    return dist;
  }
  function choose(options, n) {
    const rows = [];
    function add(a, i) {
      if (a.length === n) rows.push(a);
      else for (let j = i; j < options.length; j++) add([...a, options[j]], j + 1);
    }
    add([], 0);
    return rows;
  }
  const reading = (distance, boats) =>
    boats
      .map((b) => distance[b])
      .sort((a, b) => a - b)
      .join(' ');
  function chart(i) {
    const [reefs, masts, boats] = charts[i].map(parse),
      sea = all.filter((j) => !reefs.includes(j) && !masts.includes(j));
    const dist = masts.map((k) => ranges(reefs, k)),
      options = choose(sea, boats.length);
    return { reefs, masts, boats, sea, dist, options };
  }
  function clues(t, boats) {
    const echo = t.dist.map((d) => reading(d, boats));
    const masks = t.options.map((loc) =>
      t.dist.reduce((m, d, j) => m + (reading(d, loc) === echo[j] ? 1 << j : 0), 0),
    );
    const full = (1 << t.masts.length) - 1;
    const possible = (mask) => t.options.filter((_, j) => (masks[j] & mask) === mask);
    let par = 0;
    for (let i = 1; i <= t.masts.length; i++) {
      const best = choose(
        t.masts.map((_, j) => j),
        i,
      ).find((a) => possible(a.reduce((m, k) => m | (1 << k), 0)).length === 1);
      if (best) {
        par = i;
        break;
      }
    }
    return { echo, possible, par, full };
  }
  function count(mask) {
    let n = 0;
    while (mask) {
      n++;
      mask &= mask - 1;
    }
    return n;
  }
  // A practice fleet must be distinguishable, even in symmetric channels.
  function practice(t, seed) {
    const idx = (seed * 7919 + 29) % t.options.length;
    for (let n = 0; n < t.options.length; n++) {
      const boats = t.options[(idx + n) % t.options.length];
      const echo = t.dist.map((d) => reading(d, boats));
      if (boats.every((b) => t.boats.includes(b))) continue;
      if (!t.options.some((a) => a !== boats && t.dist.every((d, k) => reading(d, a) === echo[k])))
        return boats;
    }
    return t.boats;
  }
  function suggest(t, rows, mask) {
    let best = -1,
      limit = Infinity;
    t.dist.forEach((d, j) => {
      if (mask & (1 << j)) return;
      const groups = new Map();
      let worst = 0;
      for (const a of rows) {
        const id = reading(d, a),
          n = (groups.get(id) || 0) + 1;
        groups.set(id, n);
        worst = Math.max(worst, n);
      }
      if (worst < limit) {
        best = j;
        limit = worst;
      }
    });
    return best;
  }
  function rescue(u) {
    const { s, stage, keys, el, metrics, guide, score, say, canvas, button, hotkeys, loop } = u;
    const { c, ctx, dot, rect, line, text, point, bg } = canvas(
      'Sonar chart. Choose a gold buoy to send a pulse. Mark the boats on open water.',
      500,
      456,
    );
    const readout = el('div', stage);
    Object.assign(readout.style, {
      textAlign: 'center',
      fontSize: '15px',
      padding: '8px 6px',
      background: '#102b41',
      color: '#fff3bc',
    });
    const ink = '#092338',
      mint = '#7df2d7',
      gold = '#ffd16b',
      cream = '#fff7df',
      pink = '#ff967b';
    let t,
      boats,
      h,
      r,
      mask,
      pins,
      rows,
      chosen,
      cursor,
      won,
      practiceMode = false,
      seed = 0,
      radar = 0;
    const send = button('Ping', ping, keys, 'primary'),
      launch = button('Rescue', dispatch),
      hint = button('Navigator', advise),
      again = button('Replot', reset),
      prev = button('‹ Chart', () => page(-1)),
      next = button('Chart ›', () => page(1)),
      mix = button('Practice', remix);
    function page(d) {
      const n = s.page + d;
      if (n < 0 || n > 11) return;
      s.page = n;
      practiceMode = false;
      open();
    }
    function open() {
      t = chart(s.page);
      boats = practiceMode ? practice(t, seed) : t.boats;
      h = clues(t, boats);
      r = practiceMode ? { mask: 0, pins: [], won: false, help: false } : s.runs[s.page];
      mask = r.mask & h.full;
      pins = r.pins.filter((k) => t.sea.includes(k)).slice(0, boats.length);
      rows = h.possible(mask);
      won = r.won && ready();
      chosen = Math.max(
        0,
        t.masts.findIndex((_, i) => mask & (1 << i)),
      );
      cursor = t.masts[chosen];
      radar = 0;
      refresh();
    }
    function ready() {
      return rows.length === 1 && pins.length === boats.length && boats.every((b) => pins.includes(b));
    }
    function remix() {
      practiceMode = !practiceMode;
      if (practiceMode) seed = Math.floor(Math.random() * 1e6);
      open();
    }
    function reset() {
      if (practiceMode) {
        seed++;
        open();
        return;
      }
      mask = 0;
      pins = [];
      won = false;
      chosen = 0;
      cursor = t.masts[0];
      r.help = false;
      radar = 0;
      rows = t.options;
      refresh();
    }
    function select(k) {
      cursor = k;
      const i = t.masts.indexOf(k);
      if (i >= 0) {
        chosen = i;
        radar = 0;
        refresh();
        return;
      }
      if (won || !t.sea.includes(k)) {
        draw();
        return;
      }
      if (pins.includes(k)) pins = pins.filter((j) => j !== k);
      else if (pins.length === boats.length) {
        say('Select an existing flag to remove it first.');
        draw();
        return;
      } else pins.push(k);
      refresh();
    }
    function ping() {
      if (won || mask & (1 << chosen)) return;
      mask |= 1 << chosen;
      radar = 1;
      rows = h.possible(mask);
      refresh('', 1);
    }
    function advise() {
      if (won) return;
      r.help = true;
      if (rows.length > 1) {
        chosen = suggest(t, rows, mask);
        cursor = t.masts[chosen];
        refresh(
          'Try buoy ' +
            (chosen + 1) +
            '. It leaves the fewest possibilities in the worst case. Mint water fits your readings.',
        );
      } else refresh('The mint tiles are the only positions that match every echo. Mark each one.');
    }
    function dispatch() {
      if (won || pins.length !== boats.length) return;
      for (let j = 0; j < t.masts.length; j++) {
        if (mask & (1 << j) && reading(t.dist[j], pins) !== h.echo[j]) {
          chosen = j;
          cursor = t.masts[j];
          refresh('Buoy ' + (j + 1) + ' disagrees. Compare your flags with the echo below the map.');
          return;
        }
      }
      if (rows.length > 1) {
        refresh(
          'Your flags fit, but ' +
            rows.length +
            ' fleets still match. Get another reading before sending the crew.',
        );
        return;
      }
      if (!ready()) return;
      won = true;
      const result = count(mask) === h.par && !r.help ? 2 : 1;
      if (!practiceMode) s.medals[s.page] = Math.max(s.medals[s.page], result);
      refresh('', 1);
    }
    function refresh(msg = '', action = 0) {
      Object.assign(r, { mask, pins, won });
      const n = count(mask),
        seen = !!(mask & (1 << chosen));
      metrics(
        ['Chart', s.page + 1 + '/12'],
        ['Boats', pins.length + '/' + boats.length],
        ['Pings', n],
        ['Gold', h.par],
      );
      prev.disabled = s.page === 0;
      next.disabled = s.page === 11;
      send.disabled = won || seen;
      send.textContent = seen ? 'Ping sent' : 'Ping ' + (chosen + 1);
      launch.disabled = won || pins.length !== boats.length;
      hint.disabled = won;
      again.textContent = practiceMode ? 'New fleet' : 'Replot';
      mix.textContent = practiceMode ? 'Campaign' : 'Practice';
      next.className = won ? 'primary' : '';
      const flag = pins.length ? ' · Flags ' + reading(t.dist[chosen], pins) : '';
      readout.textContent =
        'Buoy ' +
        (chosen + 1) +
        ' · ' +
        (seen ? 'Echo ' + h.echo[chosen] : 'Preview') +
        flag +
        ' · ' +
        rows.length +
        (rows.length === 1 ? ' fleet fits' : ' fleets fit');
      say(
        msg ||
          (won
            ? (n === h.par && !r.help ? 'Gold rescue! ' : 'All aboard! ') +
              (practiceMode
                ? 'Try a new fleet.'
                : s.medals.filter(Boolean).length +
                  ' / 12 rescued · ' +
                  s.medals.filter((m) => m === 2).length +
                  ' gold.')
            : !mask
              ? 'Select a numbered buoy and ping. Water tiles show its distance around reefs.'
              : rows.length === 1
                ? 'Only one fleet fits! Mark its tiles and choose Rescue.'
                : 'Select another gold buoy to narrow the search. Review any used buoy for free.'),
      );
      draw();
      score(s.medals.filter(Boolean).length, practiceMode ? 0 : action);
    }
    const X = (k) => 40 + 60 * (k % 7) + 30 * (Math.floor(k / 7) % 2),
      Y = (k) => 84 + 51 * Math.floor(k / 7);
    function hex(x, y, size, color) {
      ctx.beginPath();
      for (let i = 0; i < 6; i++) {
        const a = (Math.PI / 3) * i,
          px = x + size * Math.sin(a),
          py = y + size * Math.cos(a);
        if (!i) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fillStyle = color;
      ctx.fill();
    }
    function draw() {
      bg('#081d30');
      text(names[s.page].toUpperCase(), 16, 25, 23, cream, 'left');
      text(
        practiceMode
          ? 'PRACTICE'
          : r.help
            ? 'NAVIGATOR'
            : s.medals[s.page] === 2
              ? '★ GOLD'
              : 'CH ' + String(s.page + 1).padStart(2, '0'),
        485,
        25,
        18,
        gold,
        'right',
      );
      const possible = r.help ? new Set(rows.flat()) : null,
        active = mask & (1 << chosen),
        echo = h.echo[chosen].split(' ').map(Number);
      for (const k of all) {
        const x = X(k),
          y = Y(k),
          d = t.dist[chosen][k],
          buoy = t.masts.indexOf(k);
        const lit = active && echo.includes(d);
        if (k === cursor) hex(x, y, 35, cream);
        if (d < 0) {
          hex(x, y, 32, '#2f515d');
          for (const [a, b, z] of [
            [-10, 1, 7],
            [3, -9, 11],
            [9, 9, 8],
          ]) {
            dot(x + a, y + b, z, '#153441');
            dot(x + a - 1, y + b - 3, z - 1, '#6b888a');
            rect(x + a - 4, y + b - 8, 6, 3, '#b1bbb1');
          }
          continue;
        }
        if (buoy >= 0) {
          const mark = !!(mask & (1 << buoy));
          hex(x, y, 32, chosen === buoy ? cream : mark ? '#327a91' : '#8c6330');
          hex(x, y, 27, mark ? '#21475e' : '#543d26');
          dot(x, y - 2, 19, mark ? mint : gold);
          text(String(buoy + 1), x, y - 1, 24, ink);
          rect(x - 14, y + 19, 28, 3, mark ? mint : gold);
          continue;
        }
        const flash = radar > 0 && Math.abs((1 - radar) * 15 - d) < 0.7;
        hex(
          x,
          y,
          32,
          flash ? cream : possible?.has(k) ? mint : lit ? '#227997' : k % 2 ? '#133952' : '#173f59',
        );
        if (won && pins.includes(k)) {
          rect(x - 18, y + 4, 36, 6, cream);
          rect(x - 14, y + 10, 28, 5, pink);
          rect(x - 7, y - 7, 16, 12, cream);
          rect(x - 3, y - 16, 3, 10, cream);
          rect(x, y - 16, 10, 6, pink);
        } else {
          if (pins.includes(k)) {
            dot(x, y, 21, pink);
            line(x - 18, y - 16, x - 18, y - 28, cream, 3);
            rect(x - 18, y - 28, 13, 7, pink);
          }
          text(
            String(d),
            x,
            y + 1,
            23,
            pins.includes(k) || possible?.has(k) || flash ? ink : lit ? cream : '#93bacb',
          );
        }
      }
      text(
        name(cursor) +
          ' · ' +
          (t.reefs.includes(cursor)
            ? 'Reef'
            : t.masts.includes(cursor)
              ? 'Buoy ' + (t.masts.indexOf(cursor) + 1)
              : pins.includes(cursor)
                ? 'Flag'
                : 'Water'),
        14,
        437,
        17,
        cream,
        'left',
      );
      text(won ? 'RESCUED' : active ? 'BRIGHT = ECHO' : 'RANGE PREVIEW', 482, 437, 17, mint, 'right');
    }
    c.onpointerdown = (e) => {
      const [x, y] = point(e);
      const k = all.find((k) => Math.hypot(X(k) - x, Y(k) - y) < 30);
      if (k !== undefined) select(k);
    };
    function step(n) {
      if (
        !all.includes(cursor + n) ||
        (Math.abs(n) === 1 && Math.floor(cursor / 7) !== Math.floor((cursor + n) / 7))
      )
        return;
      cursor += n;
      draw();
    }
    const controls = {
      ArrowLeft: () => step(-1),
      ArrowRight: () => step(1),
      ArrowUp: () => step(-7),
      ArrowDown: () => step(7),
      f: () => select(cursor),
      p: ping,
      x: dispatch,
      n: () => page(1),
      b: () => page(-1),
      h: advise,
    };
    for (let i = 0; i < 9; i++)
      controls[i + 1] = () => {
        if (i < t.masts.length) select(t.masts[i]);
      };
    hotkeys(controls);
    guide(
      'Select a gold buoy (1–9) and Ping (P). Every boat returns its shortest distance across hexes, around rocks and through buoys. Echoes are sorted, so their order can change. Bright numbers match the selected echo. Tap open water to flag it or remove a flag (arrows then F). Compare Flags with Echo at each used buoy. Rescue (X) when only one fleet fits. Match the gold ping count without Navigator for gold. Navigator suggests a buoy and lights all possible boat tiles in mint. Replot resets this attempt. Practice generates new fleets and keeps the campaign separate.',
    );
    open();
    loop((dt) => {
      if (radar > 0) {
        radar = Math.max(0, radar - dt * 1.5);
        draw();
      }
    });
  }
  if (typeof module !== 'undefined')
    module.exports = { rescue, chart, clues, near, reading, practice, suggest, name, parse };
  else root.Cabinets.games.rescue = rescue;
})(globalThis);
