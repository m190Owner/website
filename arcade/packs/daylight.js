(function (root) {
  'use strict';
  // Each fixed sun position casts a ray. Overlapping shadows still cost only one hour.
  const dirs = [
    [1, 0],
    [1, 1],
    [0, 1],
    [-1, 1],
    [-1, 0],
  ];
  const times = ['Dawn', 'Morning', 'Noon', 'Afternoon', 'Dusk'];
  function shadow(p, q, h) {
    const x = (q % 5) - (p % 5),
      y = Math.floor(q / 5) - Math.floor(p / 5);
    return dirs.reduce((mask, [dx, dy], i) => {
      for (let d = 1; d <= h; d++) if (dx * d === x && dy * d === y) return mask | (1 << i);
      return mask;
    }, 0);
  }
  const hours = (bits) => 5 - bits.toString(2).split('1').length + 1;
  function read(f, row) {
    const result = f.beds.map(([q, need]) => {
      const mask = f.plots.reduce((a, p, j) => a | shadow(p, q, row[j]), 0);
      return { q, need, mask, hours: hours(mask) };
    });
    const used = [1, 2].map((h) => row.filter((v) => v === h).length);
    const right = result.filter((v) => v.need === v.hours).length;
    return {
      result,
      used,
      right,
      done: right === result.length && used.every((n, i) => n === f.stock[i]),
    };
  }
  function possible(f, row = [], all = false) {
    const a = Array(f.plots.length).fill(0),
      answers = [];
    function search(j, low, high) {
      if (!all && answers.length) return;
      if (a.length - j < low + high) return;
      if (j === a.length) {
        if (read(f, a).done) answers.push(a.slice());
        return;
      }
      for (let k = 0; k <= 2; k++) {
        if ((row[j] && row[j] !== k) || (k === 1 && !low) || (k === 2 && !high)) continue;
        a[j] = k;
        search(j + 1, low - Number(k === 1), high - Number(k === 2));
      }
    }
    search(0, ...f.stock);
    return answers;
  }
  const gardens = [
    {
      name: 'Buttercup',
      plots: [3, 12, 24],
      beds: [
        [9, 4],
        [7, 4],
      ],
      stock: [1, 0],
    },
    {
      name: 'Aster',
      plots: [7, 16, 22, 23],
      beds: [
        [15, 4],
        [11, 4],
        [5, 4],
      ],
      stock: [0, 1],
    },
    {
      name: 'Primrose',
      plots: [4, 7, 8, 13, 21],
      beds: [
        [12, 3],
        [17, 4],
        [14, 3],
      ],
      stock: [2, 0],
    },
    {
      name: 'Blue flax',
      plots: [5, 7, 10, 20, 21],
      beds: [
        [22, 4],
        [13, 4],
        [12, 3],
      ],
      stock: [1, 1],
    },
    {
      name: 'Poppy',
      plots: [1, 4, 7, 9, 16, 21],
      beds: [
        [23, 4],
        [20, 3],
        [22, 3],
        [17, 4],
      ],
      stock: [1, 1],
    },
    {
      name: 'Anemone',
      plots: [1, 9, 10, 13, 17, 24],
      beds: [
        [22, 3],
        [19, 4],
        [16, 3],
        [23, 4],
      ],
      stock: [2, 1],
    },
    {
      name: 'Thistle',
      plots: [2, 9, 10, 14, 16, 18, 23],
      beds: [
        [20, 3],
        [17, 4],
        [19, 4],
        [12, 3],
      ],
      stock: [1, 2],
    },
    {
      name: 'Daisy',
      plots: [5, 11, 12, 13, 14, 18, 23],
      beds: [
        [17, 1],
        [24, 4],
        [21, 3],
        [10, 4],
        [7, 5],
      ],
      stock: [2, 2],
    },
    {
      name: 'Moon lily',
      plots: [2, 3, 9, 11, 13, 19, 21, 22],
      beds: [
        [16, 4],
        [17, 2],
        [12, 3],
        [14, 3],
        [23, 4],
      ],
      stock: [1, 3],
    },
    {
      name: 'Lupine',
      plots: [0, 7, 8, 9, 11, 14, 16, 22],
      beds: [
        [17, 3],
        [15, 4],
        [6, 4],
        [19, 3],
        [23, 3],
        [21, 3],
      ],
      stock: [2, 2],
    },
    {
      name: 'Snowdrop',
      plots: [0, 4, 6, 7, 8, 13, 14, 18, 23],
      beds: [
        [12, 3],
        [15, 4],
        [9, 4],
        [24, 2],
        [16, 5],
        [17, 2],
      ],
      stock: [3, 2],
    },
    {
      name: 'Iris',
      plots: [4, 6, 7, 9, 11, 16, 17, 19, 21],
      beds: [
        [18, 4],
        [8, 3],
        [24, 4],
        [20, 3],
        [23, 3],
        [14, 5],
      ],
      stock: [2, 3],
    },
    {
      name: 'Hyacinth',
      plots: [0, 3, 4, 5, 11, 12, 14, 16, 21],
      beds: [
        [10, 3],
        [20, 3],
        [9, 5],
        [13, 3],
        [15, 2],
        [23, 3],
        [18, 3],
      ],
      stock: [3, 3],
    },
    {
      name: 'Peony',
      plots: [3, 4, 6, 10, 11, 12, 16, 17, 22, 23],
      beds: [
        [24, 3],
        [5, 5],
        [8, 3],
        [20, 4],
        [13, 3],
        [14, 4],
        [21, 2],
      ],
      stock: [3, 3],
    },
    {
      name: 'Lotus',
      plots: [1, 2, 3, 7, 9, 10, 13, 16, 17, 24],
      beds: [
        [18, 3],
        [8, 4],
        [20, 4],
        [12, 4],
        [19, 2],
        [21, 3],
        [11, 3],
        [23, 4],
      ],
      stock: [3, 3],
    },
    {
      name: 'Orchid',
      plots: [2, 5, 6, 9, 10, 12, 13, 15, 16, 22],
      beds: [
        [18, 4],
        [19, 4],
        [11, 1],
        [23, 3],
        [24, 4],
        [8, 3],
        [17, 4],
        [14, 3],
      ],
      stock: [4, 3],
    },
  ];
  function replay(f, log) {
    const row = f.plots.map(() => 0);
    let count = 0;
    for (const m of log) {
      const j = Math.floor(m / 3),
        h = m % 3;
      if (
        !Number.isInteger(m) ||
        m < 0 ||
        j >= row.length ||
        row[j] === h ||
        (h && row.filter((v) => v === h).length >= f.stock[h - 1]) ||
        read(f, row).done
      )
        break;
      row[j] = h;
      count++;
    }
    return { ...read(f, row), count, row };
  }
  function daylight(u) {
    const { s, button, canvas, hotkeys, guide, metrics, say, loop, score } = u;
    const { c, ctx, dot, rect, line, text, point } = canvas(
      'Plant for five hours of sunlight',
      800,
      486,
    );
    const ink = '#172a38',
      gold = '#ffdc78',
      white = '#fffadd',
      pink = '#ff9eaf',
      mint = '#98f5a6',
      sky = '#8dddf6';
    const coord = (q) => [55 + 94 * (q % 5), 55 + 94 * Math.floor(q / 5)];
    const name = (i) => String.fromCharCode(65 + i);
    const log = () => s.logs[s.page];
    let f,
      r,
      selection = 0,
      rolling = false,
      clock = 0,
      note = '';
    function tree(x, y, h) {
      rect(x - 5, y - 7, 10, 36, '#714231');
      if (h === 1) {
        dot(x, y - 7, 25, '#204638');
        dot(x, y - 11, 23, mint);
        dot(x - 9, y - 16, 11, '#d5ffc0');
      } else
        for (let i = 0; i < 3; i++) {
          const half = 31 - 5 * i,
            top = y - 14 * i;
          ctx.beginPath();
          ctx.moveTo(x - half, top + 17);
          ctx.lineTo(x + half, top + 17);
          ctx.lineTo(x, top - 18);
          ctx.closePath();
          ctx.fillStyle = ['#126365', '#289799', sky][i];
          ctx.fill();
        }
    }
    function paint() {
      rect(0, 0, 800, 486, ink);
      const t = s.hour;
      for (let q = 0; q < 25; q++) {
        const [x, y] = coord(q),
          i = f.plots.indexOf(q);
        rect(x - 45, y - 45, 90, 90, i >= 0 ? '#84553b' : q % 2 ? '#31614c' : '#375d48');
        if (i === selection)
          for (const d of [-1, 1]) {
            line(x - 42, y + d * 42, x + 42, y + d * 42, gold, 5);
            line(x + d * 42, y - 42, x + d * 42, y + 42, gold, 5);
          }
        if (i < 0)
          for (let k = 0; k < 3; k++)
            dot(x - 29 + ((q * 37 + k * 19) % 60), y - 30 + ((q * 47 + k * 31) % 58), 3, '#a2edb94d');
      }
      for (let i = 0; i < r.row.length; i++) {
        const [x, y] = coord(f.plots[i]),
          [dx, dy] = dirs[t];
        for (let k = 1; k <= r.row[i]; k++) {
          const a = x + 94 * k * dx,
            b = y + 94 * k * dy;
          if (a < 10 || b < 10 || a > 470 || b > 470) break;
          line(x, y, a, b, '#10153285', 32);
          dot(a, b, 39, '#101532aa');
        }
      }
      f.plots.forEach((q, i) => {
        const [x, y] = coord(q);
        if (r.row[i]) tree(x, y, r.row[i]);
        else {
          dot(x, y, 27, '#492d29');
          text('+', x, y, 32, '#cfa486');
        }
        dot(x - 25, y + 23, 15, ink);
        text(name(i), x - 25, y + 24, 21, white);
      });
      for (const { q, mask, hours, need } of r.result) {
        const [x, y] = coord(q);
        for (let k = 0; k < 8; k++)
          dot(
            x + Math.cos((k * Math.PI) / 4) * 26,
            y - 6 + Math.sin((k * Math.PI) / 4) * 26,
            11,
            hours === need ? mint : hours < need ? sky : pink,
          );
        dot(x, y - 6, 26, ink);
        text(hours + '/' + need, x, y - 5, 23, white);
        for (let k = 0; k < 5; k++) {
          dot(x - 28 + 14 * k, y + 33, k === t ? 8 : 6, k === t ? white : ink);
          dot(x - 28 + 14 * k, y + 33, 5, mask & (1 << k) ? ink : gold);
        }
      }
      rect(492, 9, 298, 468, '#254254');
      text(f.name, 640, 43, 29, white);
      for (let k = 0; k < 5; k++) {
        const x = 530 + 55 * k,
          y = 150 - Math.sin((k * Math.PI) / 4) * 60;
        dot(x, y, 22, k === t ? gold : ink);
        text(['→', '↘', '↓', '↙', '←'][k], x, y, 28, k === t ? ink : gold);
      }
      text(times[t], 640, 184, 24, gold);
      text('Sun / need', 640, 226, 24, white);
      text('Plot ' + name(selection), 640, 268, 25, gold);
      for (let i = 0; i < 2; i++) {
        const x = 566 + 149 * i;
        rect(x - 64, 293, 128, 128, ink);
        tree(x, 340, i + 1);
        text((i ? 'Fir ' : 'Oak ') + (f.stock[i] - r.used[i]), x, 397, 24, i ? sky : mint);
      }
      text(r.done ? 'In bloom!' : '↔  change hour', 641, 452, 23, r.done ? mint : white);
    }
    function show(actions = 0) {
      r = replay(f, log());
      if (r.done) s.won[s.page] = 1;
      metrics(
        ['Garden', s.page + 1 + '/16'],
        ['Happy', r.right + '/' + f.beds.length],
        ['Hour', times[s.hour]],
        ['Planted', r.used.reduce((a, b) => a + b, 0) + '/' + (f.stock[0] + f.stock[1])],
      );
      const lock = r.done || log().length >= 80;
      plants.forEach(
        (b, h) =>
          (b.disabled = lock || r.row[selection] === h || (!!h && r.used[h - 1] >= f.stock[h - 1])),
      );
      undo.disabled = retry.disabled = !log().length;
      hint.disabled = lock;
      play.textContent = rolling ? 'Pause sun' : 'Watch sun';
      const msg = r.done
        ? 'Every flower is happy. N for the next garden.'
        : lock
          ? 'Undo or retry to make space for another move.'
          : note ||
            'Selected ' +
              name(selection) +
              '. Flowers show sunny hours / goal. Pink needs shade, blue needs sun.';
      say(msg);
      c.setAttribute(
        'aria-label',
        msg +
          ' Shadow direction ' +
          ['right', 'down right', 'down', 'down left', 'left'][s.hour] +
          '. ' +
          f.plots
            .map(
              (q, i) =>
                name(i) +
                ' row ' +
                (1 + Math.floor(q / 5)) +
                ' column ' +
                (1 + (q % 5)) +
                ' ' +
                ['empty', 'oak', 'fir'][r.row[i]],
            )
            .join('. ') +
          '. ' +
          r.result
            .map(
              (v) =>
                'Flower at row ' +
                (1 + Math.floor(v.q / 5)) +
                ' column ' +
                (1 + (v.q % 5)) +
                ' gets ' +
                v.hours +
                ' of ' +
                v.need,
            )
            .join('. '),
      );
      paint();
      score(
        s.won.reduce((sum, n) => sum + n, 0),
        actions,
      );
    }
    function focus(j) {
      selection = (j + f.plots.length) % f.plots.length;
      note = '';
      show();
    }
    function plant(h) {
      if (plants[h].disabled) return;
      log().push(selection * 3 + h);
      note = '';
      show(1);
    }
    button('← Plot', () => focus(selection - 1));
    button('Plot →', () => focus(selection + 1));
    const plants = ['Remove', 'Oak · 1', 'Fir · 2'].map((v, h) => button(v, () => plant(h)));
    function time(d) {
      s.hour = (s.hour + d + 5) % 5;
      clock = 0;
      show();
    }
    button('Earlier', () => time(-1));
    button('Later', () => time(1));
    const play = button('Watch sun', () => {
      rolling = !rolling;
      clock = 0;
      show();
    });
    const undo = button('Undo', () => {
      selection = Math.floor(log().pop() / 3);
      note = '';
      show();
    });
    const retry = button('Retry', () => {
      log().length = 0;
      open(0);
    });
    const hint = button('Hint', () => {
      const solution = possible(f)[0];
      selection = solution.findIndex((h, i) => r.row[i] && r.row[i] !== h);
      if (selection !== -1) note = 'Remove the tree at ' + name(selection) + '. It blocks a solution.';
      else {
        selection = solution.findIndex((h, i) => h !== r.row[i]);
        note =
          'Try ' + (solution[selection] === 1 ? 'an oak' : 'a fir') + ' at ' + name(selection) + '.';
      }
      show();
    });
    button('Previous', () => open(-1));
    button('Next garden', () => open(1));
    function open(d) {
      s.page = (s.page + d + 16) % 16;
      f = gardens[s.page];
      selection = 0;
      note = '';
      rolling = false;
      log().length = replay(f, log()).count;
      show();
    }
    c.onpointerdown = (e) => {
      const [x, y] = point(e);
      if (x >= 492) {
        if (y >= 293 && y <= 421) plant(x < 640 ? 1 : 2);
        else if (y >= 62 && y <= 177)
          time(Math.max(0, Math.min(4, Math.round((x - 530) / 55))) - s.hour);
        return;
      }
      for (let q = 0; q < 25; q++) {
        const [a, b] = coord(q);
        if (Math.max(Math.abs(x - a), Math.abs(y - b)) > 45) continue;
        const i = f.plots.indexOf(q),
          v = r.result.find((o) => o.q === q);
        if (i >= 0) focus(i);
        if (v) {
          note =
            v.hours +
            ' / ' +
            v.need +
            ' sunny hours. Shade at ' +
            (times.filter((_, k) => v.mask & (1 << k)).join(', ') || 'no time yet') +
            '.';
          show();
        }
      }
    };
    hotkeys({
      ArrowLeft: () => time(-1),
      ArrowRight: () => time(1),
      a: () => focus(selection - 1),
      d: () => focus(selection + 1),
      1: () => plant(1),
      2: () => plant(2),
      0: () => plant(0),
      p: () => play.click(),
      u: () => undo.click(),
      h: () => hint.click(),
      r: () => retry.click(),
      j: () => open(-1),
      n: () => open(1),
    });
    loop((dt) => {
      if (rolling && (clock += dt) >= 1.2) time(1);
    });
    guide(
      'Give each flower its exact hours of sunshine. Use all trees. Oak shades one square, fir shades two. Check the five shadow directions with arrows or P. A gold dot is one sunny hour. Overlapping shadows count once. Select a lettered plot by touch or A/D, then plant with 1 or 2. Press 0 to clear it. Tap a flower for its shade report. H hints, U undoes, R retries and J/N change gardens.',
    );
    open(0);
  }
  if (typeof module !== 'undefined')
    module.exports = { daylight, gardens, shadow, hours, possible, read, replay };
  else root.Cabinets.games.daylight = daylight;
})(globalThis);
