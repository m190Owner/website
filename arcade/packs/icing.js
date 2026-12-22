(function (root) {
  'use strict';
  // Coordinates in cake space, with the plate centered at the origin.
  const rad = (a) => (a * Math.PI) / 180,
    berry = 15;
  function vector(angle) {
    return [Math.sin(rad(angle)), -Math.cos(rad(angle))];
  }
  function distance([x, y], a, b) {
    const [u, v] = vector(a);
    return x * u + y * v - b;
  }
  function area(poly) {
    let sum = 0;
    for (let i = 0; i < poly.length; i++) {
      const [x, y] = poly[i],
        [u, v] = poly[(i + 1) % poly.length];
      sum += x * v - y * u;
    }
    return Math.abs(sum / 2);
  }
  function clip(poly, a, b) {
    const pts = [];
    for (let i = 0; i < poly.length; i++) {
      const p = poly[i],
        q = poly[(i + 1) % poly.length],
        d = distance(p, a, b),
        e = distance(q, a, b);
      if (d >= 0) pts.push(p);
      if (d >= 0 !== e >= 0) {
        const r = d / (d - e);
        pts.push([p[0] + (q[0] - p[0]) * r, p[1] + (q[1] - p[1]) * r]);
      }
    }
    return pts;
  }
  function cut(cake, a, b) {
    const side = clip(cake.crust, a, b),
      percent = (100 * area(side)) / area(cake.crust),
      counts = [0, 0],
      hits = [];
    cake.fruit.forEach((p, i) => {
      const d = distance(p, a, b);
      if (Math.abs(d) < berry - 1e-6) hits.push(i);
      if (d >= 0) counts[p[2]]++;
    });
    const error = Math.abs(percent - cake.goal),
      legal = hits.length === 0 && percent > 0 && percent < 100,
      match = legal && counts.every((n, i) => n === cake.order[i]),
      stars = !match ? 0 : error <= 0.5 ? 3 : error <= 2 ? 2 : error <= 5 ? 1 : 0;
    return { side, percent, counts, hits, error, legal, match, stars };
  }
  const recipes = [
    [
      'Butter slab',
      25,
      [0, 0],
      [
        [-218, -146],
        [218, -146],
        [218, 146],
        [-218, 146],
      ],
      [],
    ],
    [
      'Rose wedge',
      50,
      [1, 0],
      [
        [-224, 136],
        [-103, -160],
        [222, 94],
      ],
      [
        [-118, 28],
        [50, 50],
      ],
    ],
    [
      'Peach gem',
      33,
      [2, 0],
      [
        [-210, -83],
        [-108, -156],
        [117, -122],
        [212, 0],
        [68, 159],
        [-155, 110],
      ],
      [
        [-98, -64],
        [35, -54],
        [127, 31],
        [-121, 56],
      ],
    ],
    [
      'Cocoa puff',
      40,
      [1, 1],
      [
        [-180, -131],
        [55, -165],
        [214, -22],
        [176, 126],
        [-40, 163],
        [-212, 41],
      ],
      [
        [-100, -60],
        [20, -110],
        [110, 22],
        [-125, 32, 1],
        [31, 83, 1],
      ],
    ],
    [
      'Mint sail',
      20,
      [0, 2],
      [
        [-230, 14],
        [129, -165],
        [203, 112],
        [51, 163],
      ],
      [
        [-87, -14],
        [45, 65],
        [91, -51],
        [132, -64, 1],
        [156, 46, 1],
        [-110, 31, 1],
      ],
    ],
    [
      'Cloud tart',
      60,
      [2, 1],
      [
        [-186, -74],
        [-93, -146],
        [81, -154],
        [202, -50],
        [153, 108],
        [35, 157],
        [-123, 135],
        [-226, 15],
      ],
      [
        [-160, 13],
        [47, -110],
        [61, 81],
        [-53, -40, 1],
        [139, -12, 1],
        [4, 101, 1],
      ],
    ],
    [
      'Cherry kite',
      45,
      [2, 1],
      [
        [-228, -79],
        [-52, -164],
        [223, 71],
        [22, 163],
      ],
      [
        [-102, -66],
        [-40, -99],
        [26, -46],
        [126, 55],
        [-73, 14, 1],
        [15, 91, 1],
        [31, 35, 1],
      ],
    ],
    [
      'Pistachio',
      28,
      [1, 2],
      [
        [-217, -128],
        [204, -114],
        [170, 66],
        [-34, 163],
        [-191, 8],
      ],
      [
        [-121, -40],
        [38, -51],
        [105, 44],
        [-164, -91, 1],
        [117, -66, 1],
        [-33, 86, 1],
        [165, -36, 1],
      ],
    ],
    [
      'Berry fan',
      40,
      [2, 2],
      [
        [-222, 39],
        [-134, -121],
        [64, -160],
        [214, -47],
        [155, 139],
        [-27, 163],
      ],
      [
        [-116, -2],
        [-46, -99],
        [42, 31],
        [153, 66],
        [-122, -73, 1],
        [-19, 46, 1],
        [93, -83, 1],
        [119, 10, 1],
      ],
    ],
    [
      'Marzipan',
      55,
      [3, 3],
      [
        [-220, -33],
        [-80, -162],
        [198, -87],
        [213, 68],
        [35, 165],
        [-137, 110],
      ],
      [
        [-135, -21],
        [11, -96],
        [71, 91],
        [147, -13],
        [-72, 22, 1],
        [2, 72, 1],
        [119, -51, 1],
        [-110, -78, 1],
        [5, -13, 1],
      ],
    ],
    [
      'Blue hour',
      21,
      [1, 1],
      [
        [-190, -146],
        [133, -112],
        [225, 21],
        [106, 151],
        [-126, 131],
        [-225, 3],
      ],
      [
        [-139, -61],
        [23, -64],
        [168, 12],
        [-74, 71],
        [98, 80],
        [-98, -5, 1],
        [77, -31, 1],
        [10, 73, 1],
        [-13, 9, 1],
        [-151, 56, 1],
      ],
    ],
    [
      'Finale',
      48,
      [2, 3],
      [
        [-215, -71],
        [21, -165],
        [208, -49],
        [164, 106],
        [-32, 162],
        [-222, 51],
      ],
      [
        [-155, -28],
        [-70, 21],
        [-18, -84],
        [95, 85],
        [132, -37],
        [-126, 54, 1],
        [38, -112, 1],
        [141, 31, 1],
        [49, 20, 1],
        [-15, 106, 1],
      ],
    ],
  ].map(([name, goal, order, crust, fruit]) => ({
    name,
    goal,
    order,
    crust,
    fruit: fruit.map(([x, y, k = 0]) => [x, y, k]),
  }));
  // For a given heading the area decreases monotonically with offset.
  // Find the two grid positions bracketing the ticket before checking the fruit.
  function coach(cake, heading) {
    for (let delta = 0; delta <= 180; delta++) {
      for (const a of [(heading + delta) % 360, (heading + 360 - delta) % 360]) {
        let l = -210,
          h = 210;
        while (h - l > 1) {
          const b = Math.floor((h + l) / 2);
          if (cut(cake, a, b).percent > cake.goal) l = b;
          else h = b;
        }
        for (const b of [l, h]) if (cut(cake, a, b).stars === 3) return a;
      }
    }
  }
  function stroke(p, q) {
    if (Math.hypot(p[0] - q[0], p[1] - q[1]) < 20) return;
    const a = (Math.round((Math.atan2(q[1] - p[1], q[0] - p[0]) * 180) / Math.PI) + 360) % 360;
    return [a, Math.max(-210, Math.min(210, Math.round(distance(p, a, 0)) || 0))];
  }
  function better(next, best) {
    return (
      next.stars > 0 &&
      (!best || next.stars > best.stars || (next.stars === best.stars && next.error < best.error))
    );
  }
  function icing(u) {
    const { s, canvas, button, metrics, guide, hotkeys, say, score } = u,
      { c, ctx, text, rect, line, dot, point } = canvas(
        'Draw a straight knife stroke across the cake. The bright half is your serving. Arrow keys rotate and slide the blade.',
        720,
        530,
      );
    const cream = '#fff4d8',
      ink = '#302039',
      gold = '#ffd773',
      mint = '#8ef7c8',
      pink = '#ff5779',
      blue = '#90beff';
    let k,
      cake,
      start,
      guideAngle = null,
      ghost = false,
      judged = false;
    function poly(pts, col) {
      if (pts.length < 3) return;
      ctx.beginPath();
      ctx.moveTo(...pts[0]);
      for (const p of pts.slice(1)) ctx.lineTo(...p);
      ctx.closePath();
      ctx.fillStyle = col;
      ctx.fill();
    }
    function topping(x, y, type, bad) {
      dot(x, y + 3, 17, '#4a213e99');
      dot(x, y, 17, bad ? cream : ink);
      dot(x, y, 14, type ? '#526abe' : '#e1315e');
      if (type) {
        for (let j = 0; j < 5; j++)
          line(x, y, x + 7 * Math.sin(j * 1.257), y + 7 * Math.cos(j * 1.257), ink, 4);
      } else line(x + 1, y - 9, x + 7, y - 19, '#306345', 5);
      dot(x - 6, y - 6, 4, type ? blue : '#ffb4b5');
      if (bad) for (const d of [-1, 1]) line(x - 14, y + d * 14, x + 14, y - d * 14, cream, 4);
    }
    function blade(a, b, record = false) {
      const [nx, ny] = vector(a),
        x = b * nx,
        y = b * ny;
      for (let t = -395; t < 395; t += 18) {
        if (!record) line(x - ny * t, y + nx * t, x - ny * (t + 19), y + nx * (t + 19), ink, 8);
        line(x - ny * t, y + nx * t, x - ny * (t + 12), y + nx * (t + 12), record ? mint : cream, 4);
      }
      if (!record) {
        dot(x, y, 15, ink);
        poly(
          [
            [x + nx * 12, y + ny * 12],
            [x - nx * 6 - ny * 9, y - ny * 6 + nx * 9],
            [x - nx * 6 + ny * 9, y - ny * 6 - nx * 9],
          ],
          gold,
        );
      }
    }
    function draw() {
      const [a, b] = s.knives[k],
        out = cut(cake, a, b),
        best = s.best[k] && cut(cake, ...s.best[k]);
      rect(0, 0, 720, 530, '#29203a');
      for (let x = 0; x < 720; x += 48)
        for (let y = 0; y < 530; y += 48) rect(x + (y % 96 ? 24 : 0), y, 22, 22, '#3a2a4a');
      ctx.save();
      ctx.translate(360, 267);
      for (const [r, col] of [
        [288, '#604470'],
        [275, '#433453'],
        [268, '#503959'],
      ])
        dot(0, 0, r, col);
      const crust = cake.crust;
      poly(
        crust.map(([x, y]) => [x, y + 14]),
        '#783848',
      );
      poly(
        crust.map(([x, y]) => [x, y + 7]),
        '#e6985e',
      );
      poly(crust, '#936875');
      poly(out.side, ['#ffcf83', '#ff99b0', '#95dfc1'][k % 3]);
      for (let i = 0; i < crust.length; i++) {
        const [x, y] = crust[i],
          [p, q] = crust[(i + 1) % crust.length];
        line(x, y, p, q, '#fac474', 6);
        const n = Math.ceil(Math.hypot(p - x, q - y) / 25);
        for (let j = 0; j < n; j++) {
          const u = x + ((p - x) * j) / n,
            v = y + ((q - y) * j) / n;
          dot(u, v, 7, '#b2675c');
          dot(u, v - 2, 6, cream);
        }
      }
      cake.fruit.forEach(([x, y, type], i) => topping(x, y, type, out.hits.includes(i)));
      if (ghost && best) blade(...s.best[k], true);
      blade(a, b);
      ctx.restore();
      rect(0, 0, 720, 65, ink);
      rect(0, 465, 720, 65, ink);
      text(cake.name, 22, 33, 26, cream, 'left');
      text('Serve ' + cake.goal + '%', 395, 33, 26, gold);
      for (let j = 0; j < 2; j++) {
        topping(515 + j * 100, 33, j, false);
        text(
          out.counts[j] + '/' + cake.order[j],
          564 + j * 100,
          33,
          23,
          out.counts[j] === cake.order[j] ? mint : cream,
        );
      }
      text(a + '°   ' + (b > 0 ? '+' : '') + b, 18, 497, 24, cream, 'left');
      text(
        judged
          ? out.percent.toFixed(2) + '%'
          : guideAngle !== null
            ? 'Try ' + guideAngle + '°'
            : out.hits.length
              ? 'Fruit cut'
              : out.match
                ? 'Ready'
                : 'Check order',
        367,
        497,
        24,
        judged ? gold : out.match ? mint : cream,
      );
      text(best ? 'Best ' + best.percent.toFixed(2) + '%' : 'No serving', 701, 497, 22, cream, 'right');
      return out;
    }
    function refresh(note = '', act = 0) {
      const r = draw(),
        marks = s.best.map((v, i) => (v ? cut(recipes[i], ...v).stars : 0));
      metrics(
        ['Order', k + 1 + ' / 12'],
        ['Cuts', s.tries[k]],
        ['Best', marks[k] + ' / 3'],
        ['Stars', marks.reduce((a, b) => a + b, 0) + ' / 36'],
      );
      score(
        marks.reduce((a, b) => a + b, 0),
        act,
      );
      serve.disabled = judged || !r.match;
      show.disabled = !s.best[k];
      show.textContent = ghost ? 'Hide best' : 'Show best';
      speed.textContent = s.fine ? 'Step 1' : 'Step 10';
      say(
        note ||
          (r.hits.length
            ? 'Move off the crossed fruit.'
            : !r.legal
              ? 'Move the knife onto the cake.'
              : !r.match
                ? 'Match the red and blue counts on the bright side.'
                : 'Ready to serve. Aim for ' + cake.goal + '% of the cake on the bright side.'),
      );
    }
    function set(a, b) {
      start = null;
      judged = false;
      s.knives[k] = [(a + 360) % 360, Math.max(-210, Math.min(210, b || 0))];
      refresh();
    }
    function shift(da, db) {
      const [a, b] = s.knives[k],
        step = s.fine ? 1 : 10;
      set(a + step * da, b + step * db);
    }
    function flip() {
      const [a, b] = s.knives[k];
      set(a + 180, -b);
    }
    function submit() {
      const r = cut(cake, ...s.knives[k]);
      if (!r.match || judged || start) return;
      judged = true;
      s.tries[k] = Math.min(9999, s.tries[k] + 1);
      if (better(r, s.best[k] && cut(cake, ...s.best[k]))) s.best[k] = s.knives[k].slice();
      refresh(
        (r.stars === 3
          ? 'Three stars! '
          : r.stars === 2
            ? 'Two stars. '
            : r.stars
              ? 'One star. '
              : 'Try again. ') +
          r.percent.toFixed(2) +
          '% served. ' +
          (r.error < 0.005
            ? 'On target to two decimals.'
            : r.error.toFixed(2) +
              ' points ' +
              (r.percent > cake.goal ? 'over.' : 'short.') +
              (r.stars === 3
                ? ' Order complete!'
                : r.percent > cake.goal
                  ? ' Use Less.'
                  : ' Use More.')),
        1,
      );
    }
    function change(d) {
      k = s.page = (s.page + 12 + d) % 12;
      cake = recipes[k];
      start = null;
      ghost = false;
      judged = false;
      guideAngle = null;
      refresh();
    }
    const serve = button('Serve', submit);
    button('↶ Left', () => shift(-1, 0));
    button('↷ Right', () => shift(1, 0));
    button('More', () => shift(0, -1));
    button('Less', () => shift(0, 1));
    const speed = button('Step 10', () => {
      s.fine = !s.fine;
      refresh('Arrows now change the angle or offset by ' + (s.fine ? 1 : 10) + '.');
    });
    button('Flip', flip);
    const show = button('Show best', () => {
      ghost = !ghost;
      refresh(ghost ? 'Mint dashes mark your closest serving.' : '');
    });
    button('Angle tip', () => {
      guideAngle = coach(cake, s.knives[k][0]);
      refresh('A three-star serving is possible at ' + guideAngle + '°. Slide the knife to find it.');
    });
    button('Previous', () => change(-1));
    button('Center', () => set(0, 0));
    button('Next order', () => change(1));
    hotkeys({
      ArrowLeft: () => shift(-1, 0),
      ArrowRight: () => shift(1, 0),
      ArrowUp: () => shift(0, -1),
      ArrowDown: () => shift(0, 1),
      s: submit,
      f: flip,
      x: () => speed.click(),
      n: () => change(1),
    });
    const local = (e) => {
      const [x, y] = point(e);
      return [x - 360, y - 267];
    };
    c.style.touchAction = 'none';
    c.onpointerdown = (e) => {
      start = local(e);
      c.setPointerCapture?.(e.pointerId);
    };
    c.onpointermove = (e) => {
      if (!start) return;
      const knife = stroke(start, local(e));
      if (!knife) return;
      s.knives[k] = knife;
      judged = false;
      draw();
    };
    c.onpointerup = (e) => {
      if (!start) return;
      const knife = stroke(start, local(e));
      if (knife) set(...knife);
      else {
        start = null;
        refresh();
      }
    };
    c.onpointercancel = c.onlostpointercapture = () => {
      if (start) {
        start = null;
        refresh();
      }
    };
    guide(
      'Draw a cut or rotate with ← →. The gold arrow points to the serving. Flip with F. Use ↑ for more or ↓ for less. X switches between steps of 10 and 1. Meet both fruit counts without nicking any, then press S to serve. Earn one, two or three stars within 5, 2 or 0.5 percentage points of the order.',
    );
    change(0);
  }
  if (typeof module !== 'undefined')
    module.exports = { icing, cut, clip, area, recipes, stroke, coach, better };
  else root.Cabinets.games.icing = icing;
})(globalThis);
