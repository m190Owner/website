(function (root) {
  'use strict';
  // Each star map sits in a 300-unit square. Repeated letters reconnect parts of the drawing.
  const charts = [
    [
      'Kite',
      [
        [0, -116],
        [82, -46],
        [0, 45],
        [-82, -46],
        [25, 85],
        [-10, 123],
      ],
      'abcdacef',
      [35, 0, 0],
    ],
    [
      'Peak',
      [
        [-130, 87],
        [-40, -75],
        [2, -5],
        [55, -110],
        [132, 87],
        [-39, -2],
      ],
      'abcdea bfc',
      [0, -45, 0],
    ],
    [
      'Boat',
      [
        [-125, 45],
        [122, 45],
        [84, 105],
        [-77, 105],
        [0, 45],
        [0, -123],
        [93, 16],
        [0, 16],
        [-63, 17],
      ],
      'abcda efghif',
      [-50, 35, 0],
    ],
    [
      'Crown',
      [
        [-120, -80],
        [-60, 5],
        [0, -107],
        [55, 5],
        [120, -80],
        [80, 90],
        [-83, 90],
      ],
      'abcdefga',
      [70, 25, 0],
    ],
    [
      'Fish',
      [
        [-134, 0],
        [-44, -65],
        [40, -42],
        [115, 66],
        [115, -66],
        [40, 42],
        [-44, 65],
        [-61, -6],
      ],
      'abcdefga bf cg bh',
      [0, 0, 75],
    ],
    [
      'Heron',
      [
        [-119, 89],
        [-55, 7],
        [32, 12],
        [71, -90],
        [123, -61],
        [62, -54],
        [54, 32],
        [-7, 54],
        [-32, 127],
        [16, 124],
      ],
      'abcdefgha hij',
      [30, -50, 35],
    ],
    [
      'Key',
      [
        [-130, 0],
        [-75, -55],
        [-20, 0],
        [-75, 55],
        [127, 0],
        [127, 60],
        [84, 60],
        [84, 20],
        [35, 20],
        [35, 0],
      ],
      'abcda cefghij',
      [110, 20, -60],
    ],
    [
      'Umbrella',
      [
        [-135, 0],
        [-95, -70],
        [0, -114],
        [92, -70],
        [135, 0],
        [40, 0],
        [-43, 0],
        [0, 99],
        [-40, 125],
        [-71, 89],
      ],
      'abcdefga chij gc cf',
      [-85, 40, 100],
    ],
    [
      'Comet',
      [
        [-112, 30],
        [-42, -90],
        [12, 72],
        [39, 39],
        [119, -13],
        [32, -24],
        [-27, 17],
        [-98, 95],
      ],
      'abfdecgha df eg',
      [-125, -40, -50],
    ],
    [
      'Fox',
      [
        [-121, -102],
        [-39, -43],
        [38, -43],
        [121, -102],
        [93, 47],
        [0, 119],
        [-93, 47],
        [-46, 21],
        [46, 21],
      ],
      'abcdefga bhf ic if',
      [150, 55, 65],
    ],
    [
      'Swan',
      [
        [-130, 14],
        [-42, -45],
        [40, 27],
        [66, -80],
        [105, -90],
        [132, -64],
        [90, -60],
        [70, 64],
        [-38, 98],
        [-90, 61],
        [19, 42],
      ],
      'abcdefghija akc',
      [-65, -65, 145],
    ],
    [
      'Dragon',
      [
        [-120, 100],
        [-75, 4],
        [-120, -84],
        [-11, -30],
        [39, -119],
        [82, -56],
        [130, -37],
        [85, 4],
        [122, 98],
        [10, 52],
        [-35, 110],
        [8, 4],
      ],
      'abcdefghijkl bld jlh',
      [175, 70, -100],
    ],
  ];
  function turn([x, y, z], angles, reverse = false) {
    for (const j of reverse ? [2, 1, 0] : [0, 1, 2]) {
      const r = ((angles[j] * Math.PI) / 180) * (reverse ? -1 : 1),
        c = Math.cos(r),
        s = Math.sin(r);
      if (j === 0) [x, z] = [c * x + s * z, c * z - s * x];
      if (j === 1) [y, z] = [c * y - s * z, c * z + s * y];
      if (j === 2) [x, y] = [c * x - s * y, c * y + s * x];
    }
    return [x, y, z];
  }
  const skies = charts.map(([name, goal, links, angles], k) => {
    const cloud = goal.map(([x, y], i) =>
      turn([x, y, Math.round(106 * Math.sin(i * 2.39 + 1.2 + k * 4.5))], angles, true),
    );
    return {
      name,
      goal,
      cloud,
      links: links
        .split(' ')
        .flatMap((p) => [...p.slice(1)].map((ch, i) => [p.charCodeAt(i) - 97, ch.charCodeAt(0) - 97])),
    };
  });
  function view(k, angles) {
    const { cloud, goal } = skies[k],
      dots = cloud.map((p) => turn(p, angles));
    const errors = goal.map(([x, y], i) => Math.hypot(dots[i][0] - x, dots[i][1] - y));
    const error = Math.sqrt(errors.reduce((n, v) => n + v * v, 0) / dots.length);
    return { dots, errors, error, pass: Math.max(...errors) <= 12 };
  }
  const wrap = (x) => ((x + 540) % 360) - 180;
  function change(a, j, d) {
    const b = a.slice();
    b[j] = wrap(b[j] + d);
    return b;
  }
  function hint(k, a) {
    const target = charts[k][3];
    const options = target
      .map((v, i) => ({ i, d: wrap(v - a[i]) }))
      .sort((a, b) => Math.abs(b.d) - Math.abs(a.d));
    const { i, d } = options[0];
    return { i, d: Math.sign(d) * Math.min(15, Math.abs(d)) };
  }
  function orrery(u) {
    const { s, button, metrics, canvas, score, hotkeys, loop, guide, say } = u;
    const { ctx, c, text, line, dot, point, rect, bg } = canvas(
      'Star alignment. Drag to turn and tilt the sky. Use the right-hand dials to adjust all three angles.',
      710,
      482,
    );
    const ink = '#101029',
      blue = '#80dfff',
      white = '#fff9e1',
      gold = '#ffcb65',
      mint = '#77f9c8';
    const axes = ['Turn', 'Tilt', 'Roll'],
      a = () => s.angles[s.page];
    let drag = null,
      spin = 0,
      current;
    function ring(x, y, r, col, w = 2) {
      ctx.strokeStyle = col;
      ctx.lineWidth = w;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.stroke();
    }
    function star(x, y, r, col) {
      dot(x, y, r * 2.5, col + '25');
      dot(x, y, r, col);
      line(x, y - r * 1.85, x, y + r * 1.85, col, 1.8);
      line(x - r * 1.85, y, x + r * 1.85, y, col, 1.8);
      dot(x, y, r * 0.42, white);
    }
    function draw() {
      const { name, goal, links } = skies[s.page];
      const { dots, errors, pass } = current;
      bg(ink);
      const center = (p) => [227 + p[0] * 1.08, 243 + p[1] * 1.08];
      for (let j = 0; j < 4; j++) ring(227, 243, 54 * (j + 1), '#8883da40');
      for (let j = 0; j < 36; j++) {
        const r = (j * Math.PI) / 18;
        line(
          227 + 210 * Math.cos(r),
          243 + 210 * Math.sin(r),
          227 + 217 * Math.cos(r),
          243 + 217 * Math.sin(r),
          j % 3 ? '#6e6a9e' : white,
          j % 3 ? 1 : 3,
        );
      }
      for (const [i, j] of links) line(...center(goal[i]), ...center(goal[j]), '#e5b472a6', 3);
      goal.forEach((p, i) => ring(...center(p), 12, errors[i] <= 12 ? mint : gold, 2.5));
      for (const [i, j] of links)
        line(...center(dots[i]), ...center(dots[j]), pass ? mint : '#78cef4ad', 2.5);
      dots.forEach((p, i) => {
        if (s.tethers && !pass && errors[i] > 12)
          line(...center(p), ...center(goal[i]), '#ffeec968', 1.5);
        star(...center(p), 6 + p[2] * 0.021, pass || errors[i] <= 12 ? mint : blue);
      });
      rect(451, 0, 259, 482, '#21203f');
      text(name, 580, 30, 28, gold);
      // Live second projection, rotating around the vertical axis.
      const angle = spin * 0.75 + 0.88;
      const side = ([x, y, z]) => [
        580 + (x * Math.cos(angle) + z * Math.sin(angle)) * 0.44,
        146 + y * 0.44,
      ];
      ring(580, 146, 88, '#615d91');
      for (const [i, j] of links) line(...side(dots[i]), ...side(dots[j]), '#7785be', 2);
      dots.forEach((p) => dot(...side(p), 3.5, white));
      text(pass ? 'ALIGNED' : 'SIDE VIEW', 580, 251, 21, pass ? mint : white);
      axes.forEach((label, i) => {
        const y = 301 + 66 * i;
        rect(463, y - 26, 234, 54, ink);
        for (const d of [-1, 1]) {
          rect(555 + 92 * d, y - 23, 48, 48, i === 2 ? '#624976' : '#354571');
          text(d < 0 ? '−' : '+', 579 + 92 * d, y, 29, white);
        }
        text(label, 579, y - 11, 20, blue);
        text(a()[i] + '°', 579, y + 12, 21, white);
      });
      text(pass ? 'Map restored' : 'Match gold rings', 227, 466, 21, pass ? mint : gold);
    }
    function refresh(msg, action = 0) {
      current = view(s.page, a());
      const k = s.page,
        perfect = current.error < 0.01;
      if (current.pass) s.awards[k] = Math.max(s.awards[k], perfect ? 2 : 1);
      metrics(
        ['Map', k + 1 + '/12'],
        ['In rings', current.errors.filter((v) => v <= 12).length + '/' + current.errors.length],
        ['Offset', Math.round(current.error * 10) / 10],
        ['Perfect', s.awards.filter((v) => v === 2).length + '/12'],
      );
      fine.textContent = s.fine ? 'Step 5°' : 'Step 15°';
      ties.textContent = s.tethers ? 'Hide links' : 'Link targets';
      say(
        msg ||
          (perfect
            ? 'Perfect alignment! Every star sits exactly in place.'
            : current.pass
              ? 'Map restored! Fine-tune to zero offset for a perfect star.'
              : !k && !s.fine && a().every((v) => !v)
                ? 'Start with two taps on Turn +. The stars get larger as they come closer.'
                : 'Guide the blue stars into their gold rings. Smaller offset means a closer match.'),
      );
      score(s.awards.filter(Boolean).length, action);
      draw();
    }
    function rotate(i, d) {
      s.angles[s.page] = change(a(), i, d * (s.fine ? 5 : 15));
      refresh('', 1);
    }
    function clue() {
      const { i, d } = hint(s.page, a());
      if (!d) return refresh();
      say(
        'Try ' +
          axes[i] +
          ' ' +
          (d > 0 ? '+' : '−') +
          ' by ' +
          Math.abs(d) +
          '°. ' +
          (Math.abs(d) === 15 ? 'Use the large step for one tap.' : 'Use the 5° step.'),
      );
    }
    function reset() {
      s.angles[s.page] = [0, 0, 0];
      refresh();
    }
    const page = (d) => () => {
      drag = null;
      s.page = (s.page + 12 + d) % 12;
      refresh();
    };
    function precision() {
      s.fine = !s.fine;
      refresh('Angle controls now move ' + (s.fine ? 5 : 15) + '° per press.');
    }
    const fine = button('Step 15°', precision),
      ties = button('Link targets', () => {
        s.tethers = !s.tethers;
        refresh();
      });
    button('Hint', clue);
    button('Recenter', reset);
    button('Previous', page(-1));
    button('Next map', page(1));
    hotkeys({
      ArrowRight: () => rotate(0, 1),
      ArrowLeft: () => rotate(0, -1),
      ArrowUp: () => rotate(1, 1),
      ArrowDown: () => rotate(1, -1),
      q: () => rotate(2, -1),
      e: () => rotate(2, 1),
      f: precision,
      r: reset,
      h: clue,
      n: page(1),
      p: page(-1),
    });
    c.onpointerdown = (e) => {
      const [x, y] = point(e);
      drag = null;
      if (x >= 450) {
        const i = Math.round((y - 301) / 66);
        if (i >= 0 && i < 3 && Math.abs(x - 580) > 48 && Math.abs(y - 301 - 66 * i) <= 31)
          rotate(i, x < 580 ? -1 : 1);
        return;
      }
      c.setPointerCapture?.(e.pointerId);
      drag = { x, y, angles: a() };
    };
    c.onpointermove = (e) => {
      if (!drag) return;
      const [x, y] = point(e),
        b = change(drag.angles, 0, 5 * Math.round((x - drag.x) / 9));
      const next = change(b, 1, 5 * Math.round((drag.y - y) / 9));
      if (next[0] !== a()[0] || next[1] !== a()[1]) {
        s.angles[s.page] = next;
        refresh();
      }
    };
    c.onpointercancel = c.onpointerup = () => {
      if (drag) refresh('', 1);
      drag = null;
    };
    let last = 0;
    loop((dt) => {
      spin += dt;
      if (spin - last > 0.04) {
        last = spin;
        draw();
      }
    });
    guide(
      'Fit the blue stars in the gold rings. Drag or use arrows to turn and tilt. Q/E roll the image. Tap the step size or press F for fine adjustments. Link targets to see which stars belong together. H hints, R recenters, N/P switch maps. The side view shows depth.',
    );
    refresh();
  }
  if (typeof module !== 'undefined')
    module.exports = { orrery, charts, skies, turn, view, hint, change };
  else root.Cabinets.games.orrery = orrery;
})(globalThis);
