(function (root) {
  'use strict';
  const speeds = [-5, -4, -3, -2, -1, 2, 3, 4, 5, 6];
  const lengths = [38, 53, 68, 83, 98];
  const period = 360;
  function tip([speed, length, phase], t) {
    const a = (t * Math.PI) / 180,
      b = a * speeds[speed] + (phase * Math.PI) / 6;
    const u = 263 + 125 * Math.cos(a),
      v = 263 + 125 * Math.sin(a);
    return [u + lengths[length] * Math.cos(b), v + lengths[length] * Math.sin(b), u, v];
  }
  function trace(setting) {
    return Array.from({ length: period }, (_, t) => tip(setting, t));
  }
  function read(f, path) {
    let hit = 0,
      burn = 0;
    const pass = f.dots.map(([x, y, bad]) => {
      let touched = path.some(([a, b]) => (x - a) ** 2 + (y - b) ** 2 <= (bad ? 16 : 14) ** 2);
      if (touched) {
        if (bad) burn++;
        else hit++;
      }
      return touched;
    });
    const total = f.dots.filter((d) => !d[2]).length;
    return { hit, burn, total, pass, done: hit === total && !burn };
  }
  function possible(f) {
    const out = [];
    for (let i = 0; i < speeds.length; i++)
      for (let j = 0; j < 5; j++)
        for (let k = 0; k < 12; k++) {
          let a = [i, j, k];
          if (read(f, trace(a)).done) out.push(a);
        }
    return out;
  }
  const plates = [
    {
      name: 'Peanut',
      dots: [
        [249, 356, 0],
        [272, 202, 0],
        [197, 124, 0],
        [432, 343, 0],
        [295, 129, 0],
      ],
    },
    {
      name: 'Ellipse',
      dots: [
        [281, 305, 0],
        [106, 291, 0],
        [471, 261, 0],
        [165, 300, 0],
        [111, 234, 0],
      ],
    },
    {
      name: 'Four leaf',
      dots: [
        [240, 348, 0],
        [268, 92, 0],
        [92, 268, 0],
        [441, 262, 0],
        [249, 163, 0],
        [103, 213, 1],
      ],
    },
    {
      name: 'Knot',
      dots: [
        [383, 333, 0],
        [423, 155, 0],
        [100, 298, 0],
        [224, 106, 0],
        [162, 292, 0],
        [290, 329, 1],
      ],
    },
    {
      name: 'Trefoil',
      dots: [
        [102, 181, 0],
        [313, 469, 0],
        [269, 234, 0],
        [407, 172, 0],
        [278, 330, 0],
        [345, 171, 0],
        [188, 58, 1],
        [370, 341, 1],
      ],
    },
    {
      name: 'Shell',
      dots: [
        [135, 182, 0],
        [92, 351, 0],
        [88, 254, 0],
        [437, 250, 0],
        [274, 202, 0],
        [433, 356, 0],
        [292, 263, 1],
        [144, 113, 1],
      ],
    },
    {
      name: 'Aster',
      dots: [
        [183, 264, 0],
        [99, 381, 0],
        [291, 484, 0],
        [331, 68, 0],
        [473, 326, 0],
        [99, 127, 0],
        [171, 465, 1],
        [386, 209, 1],
        [140, 307, 1],
      ],
    },
    {
      name: 'Pinwheel',
      dots: [
        [346, 180, 0],
        [439, 270, 0],
        [317, 108, 0],
        [269, 440, 0],
        [321, 306, 0],
        [178, 355, 0],
        [214, 168, 1],
        [286, 157, 1],
        [397, 232, 1],
      ],
    },
    {
      name: 'Snowflake',
      dots: [
        [236, 165, 0],
        [440, 358, 0],
        [272, 217, 0],
        [260, 469, 0],
        [260, 316, 0],
        [148, 370, 0],
        [234, 89, 0],
        [356, 418, 1],
        [381, 229, 1],
        [361, 317, 1],
        [133, 165, 1],
      ],
    },
    {
      name: 'Cloud',
      dots: [
        [310, 119, 0],
        [380, 367, 0],
        [167, 147, 0],
        [282, 358, 0],
        [339, 198, 0],
        [176, 396, 0],
        [123, 343, 0],
        [395, 177, 1],
        [409, 417, 1],
        [236, 202, 1],
        [298, 287, 1],
      ],
    },
    {
      name: 'Starfish',
      dots: [
        [263, 383, 0],
        [178, 91, 0],
        [371, 301, 0],
        [290, 210, 0],
        [216, 185, 0],
        [413, 142, 0],
        [334, 159, 0],
        [47, 222, 1],
        [105, 391, 1],
        [166, 262, 1],
        [194, 396, 1],
        [124, 90, 1],
      ],
    },
    {
      name: 'Dahlia',
      dots: [
        [248, 288, 0],
        [70, 283, 0],
        [307, 474, 0],
        [482, 283, 0],
        [377, 404, 0],
        [254, 422, 0],
        [134, 322, 0],
        [422, 199, 1],
        [341, 295, 1],
        [217, 86, 1],
        [91, 150, 1],
        [399, 113, 1],
      ],
    },
  ];
  const base = [5, 2, 0];
  function penplot(u) {
    const { s, canvas, button, guide, metrics, score, say, hotkeys, loop } = u;
    const { c, rect, line, text, dot, point } = canvas('Petal Plotter', 788, 526);
    const ink = '#101931',
      gold = '#ffd672',
      red = '#ff728c',
      mint = '#81f1de',
      white = '#f8f4ff',
      colors = [mint, '#ff7aac', gold, '#94aaff', '#cdff7a', '#ffa55a'];
    const free = () => s.page === 12,
      setting = () => s.logs[s.page];
    let f,
      path,
      report,
      frame = 0,
      pen = false,
      note = '',
      solution,
      strokes = [];
    function draw() {
      rect(0, 0, 788, 526, ink);
      for (let i = 0; i < 19; i++) {
        const q = 263 + (i - 9) * 26;
        line(22, q, 504, q, '#ffffff0b');
        line(q, 22, q, 504, '#ffffff0b');
      }
      for (let rad of [125, 224])
        for (let j = 0; j < 360; j += 3)
          dot(
            263 + rad * Math.cos((j * Math.PI) / 180),
            263 + rad * Math.sin((j * Math.PI) / 180),
            1.5,
            '#9daac1',
          );
      function plot(a, limit, col, w) {
        for (let j = 1; j <= limit; j++) {
          let [x, y] = a[j - 1],
            [u, v] = a[j % period];
          line(x, y, u, v, col, w);
        }
      }
      if (free()) strokes.forEach((a, i) => plot(a, period, colors[i], 3));
      const saved = free() && s.layers.some((layer) => layer.every((v, i) => v === setting()[i]));
      const tint = free() ? colors[strokes.length % 6] : mint;
      if (!saved && (!free() || strokes.length < 6))
        plot(path, period, pen ? '#62738e' : tint, pen ? 2 : 4);
      if (pen) {
        const t = Math.floor(frame),
          [x, y, u, v] = path[t];
        plot(path, t, tint, 4);
        line(263, 263, u, v, '#dedaf2', 7);
        line(u, v, x, y, gold, 6);
        dot(u, v, 10, ink);
        dot(u, v, 6, white);
        dot(x, y, 10, tint);
        dot(x, y, 5, ink);
      }
      dot(263, 263, 6, white);
      if (f)
        f.dots.forEach(([x, y, bad], i) => {
          const hit = report.pass[i],
            col = bad ? red : hit ? mint : gold;
          dot(x, y, bad ? 16 : 14, col);
          dot(x, y, bad ? 12 : 10, ink);
          if (bad || hit) text(bad ? '×' : '✓', x, y, 22, col);
          if (bad && hit) for (let d of [-1, 1]) line(x - 12, y + d * 12, x + 12, y - d * 12, red, 4);
        });
      rect(526, 0, 262, 526, '#1b2644');
      text(f ? s.page + 1 + '/12  ' + f.name : 'OPEN STUDIO', 657, 37, 24, gold);
      const [a, b, d] = setting();
      for (let i = 0; i < 3; i++) {
        const y = 88 + i * 111;
        text(['PEN TURNS', 'ARM LENGTH', 'START ANGLE'][i], 657, y, 20, white);
        for (let j = 0; j < 2; j++) {
          rect(539 + j * 177, y + 23, 59, 57, '#3a496a');
          text(j ? '+' : '−', 568 + j * 177, y + 52, 31, white);
        }
        text([speeds[a] + '×', lengths[b], d * 30 + '°'][i], 657, y + 52, 29, mint);
      }
      rect(544, 421, 226, 74, free() ? tint : report.done ? mint : '#3a496a');
      text(
        free() ? (strokes.length === 6 ? 'FULL' : 'LAYER') : report.done ? 'PRINT' : 'DRAW',
        657,
        459,
        27,
        free() || report.done ? ink : white,
      );
    }
    function update(n = 0) {
      const count = s.won.reduce((a, b) => a + b, 0);
      metrics(
        ['Prints', count + '/12'],
        ['Gold', f ? report.hit + '/' + report.total : '—'],
        ['Red', f ? report.burn : '—'],
        ['Layers', s.layers.length + '/6'],
      );
      const msg =
        note ||
        (free()
          ? 'Stack up to six colors. Undo removes the last layer.'
          : report.done
            ? 'Ready! Press Print to save this design.'
            : !s.page && setting().every((v, i) => v === base[i])
              ? 'Try one more pen turn. The curve changes immediately.'
              : 'Cross every gold dot. Avoid the red crosses.');
      say(msg);
      const [a, b, d] = setting();
      c.setAttribute(
        'aria-label',
        msg +
          ' Turns ' +
          speeds[a] +
          ', length ' +
          lengths[b] +
          ', angle ' +
          d * 30 +
          '. ' +
          (f ? report.hit + ' gold, ' + report.burn + ' red.' : ''),
      );
      go.textContent = free() ? 'Layer' : report.done ? 'Print' : 'Draw';
      go.disabled = free() && s.layers.length === 6;
      undo.hidden = !free();
      undo.disabled = !s.layers.length;
      hint.hidden = free();
      hint.disabled = free() || report.done;
      studio.textContent = free() ? 'Return' : 'Studio';
      run.textContent = pen ? 'Stop' : 'Animate';
      score(count, n);
      draw();
    }
    function refresh(n = 0) {
      path = trace(setting());
      report = f ? read(f, path) : null;
      frame = 0;
      pen = false;
      note = '';
      update(n);
    }
    function open(d) {
      s.page = (s.page + d + 13) % 13;
      if (!free()) s.back = s.page;
      f = plates[s.page];
      solution = undefined;
      refresh();
    }
    function adjust(i, dx) {
      const a = setting(),
        n = [10, 5, 12][i];
      a[i] = (a[i] + n + dx) % n;
      refresh(1);
    }
    const controls = ['Turns −', 'Turns +', 'Length −', 'Length +', 'Angle −', 'Angle +'].map(
      (label, i) => button(label, () => adjust(Math.floor(i / 2), i % 2 ? 1 : -1)),
    );
    const go = button('Draw', () => {
      if (free()) {
        s.layers.push(setting().slice());
        strokes.push(path);
        note =
          strokes.length === 6
            ? 'Six layers saved. Undo to replace the last curve.'
            : 'Layer ' + strokes.length + ' saved. Change a setting to add another color.';
      } else if (report.done) {
        s.won[s.page] = 1;
        note = 'Printed ' + f.name + '! N for next.';
      } else note = 'Missed ' + (report.total - report.hit) + ' gold and hit ' + report.burn + ' red.';
      frame = 0;
      pen = true;
      update(1);
    });
    const run = button('Animate', () => {
      pen = !pen;
      frame = 0;
      update();
    });
    const undo = button('Undo layer', () => {
      if (!free()) return;
      s.layers.pop();
      strokes.pop();
      refresh();
    });
    const hint = button('Hint', () => {
      solution ??= possible(f)[0];
      let k = setting().findIndex((v, i) => v !== solution[i]);
      note = [
        'Try ' + speeds[solution[0]] + ' turns.',
        'Try length ' + lengths[solution[1]] + '.',
        'Try starting at ' + solution[2] * 30 + ' degrees.',
      ][k];
      update();
    });
    button('Reset arms', () => {
      s.logs[s.page] = base.slice();
      refresh();
    });
    const studio = button('Studio', () => {
      s.page = free() ? s.back : 12;
      open(0);
    });
    button('Previous', () => open(-1));
    button('Next plate', () => open(1));
    hotkeys({
      ...Object.fromEntries(controls.map((b, i) => [i + 1, () => b.click()])),
      Enter: () => go.click(),
      p: () => run.click(),
      h: () => hint.click(),
      r: () => {
        s.logs[s.page] = base.slice();
        refresh();
      },
      u: () => undo.click(),
      s: () => studio.click(),
      n: () => open(1),
      j: () => open(-1),
    });
    c.onpointerdown = (e) => {
      const [x, y] = point(e);
      if (x < 526) {
        run.click();
        return;
      }
      if (y >= 408) {
        go.click();
        return;
      }
      const i = Math.floor((y - 85) / 111);
      controls[i * 2 + (x < 657 ? 0 : 1)]?.click();
    };
    loop((dt) => {
      if (!pen) return;
      frame += dt * 90;
      if (frame >= period) {
        pen = false;
        update();
        return;
      }
      draw();
    });
    guide(
      'The long arm makes one turn. Keys 1/2 set how many turns the pen arm makes. Negative turns go backward. 3/4 set length and 5/6 change its starting angle. Cross gold dots, avoid red and press Enter to print. Tap the drawing or P to see the mechanism. H suggests one setting. R resets the arms. J/N change plates. S opens your studio. Enter adds a colored layer and U undoes it.',
    );
    strokes = s.layers.map(trace);
    open(0);
  }
  if (typeof module !== 'undefined') module.exports = { penplot, plates, trace, read, possible, tip };
  else root.Cabinets.games.penplot = penplot;
})(globalThis);
