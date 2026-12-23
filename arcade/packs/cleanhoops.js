(function (root) {
  'use strict';
  const courts = [
    ['Driveway', 110, 410, 194, 0],
    ['Schoolyard', 90, 500, 230, 0],
    ['Fire escape', 180, 575, 183, 0],
    ['Boardwalk', 120, 600, 242, -0.021],
    ['Canopy', 230, 560, 221, 0.03],
    ['West end', 74, 524, 160, -0.045],
    ['Underpass', 140, 540, 228, 0],
    ['Sky park', 100, 640, 216, 0.033],
    ['The cage', 60, 574, 218, -0.026],
    ['Harbor', 130, 650, 179, 0.044],
    ['Uptown', 190, 615, 147, -0.03],
    ['Rooftop', 65, 651, 169, -0.049],
  ].map(([name, start, x, y, wind], i) => ({
    name,
    start,
    x,
    y,
    wind,
    trick: i >= 6 ? 'Bumper' : i % 2 ? 'Floor' : 'Ceiling',
    bar: i < 6 ? null : [Math.round((start + x) / 2), 271 - (i % 3) * 35],
  }));
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  function flight(f, a, p) {
    let x = f.start,
      y = 330,
      vx = p * 0.13 * Math.cos((a * Math.PI) / 180),
      vy = -p * 0.13 * Math.sin((a * Math.PI) / 180);
    let rim = false,
      glass = false,
      ceiling = false,
      bumper = false,
      bounces = 0,
      quality = 0;
    const path = [[x, y]];
    const obstacles = [
      [f.x - 38, f.y, 16],
      [f.x + 38, f.y, 16],
    ];
    if (f.bar) obstacles.push([...f.bar, 43]);
    for (let t = 0; t < 1140; t++) {
      let oldY = y;
      vx += f.wind / 3;
      vy += 0.178 / 3;
      x += vx / 3;
      y += vy / 3;
      if (x > f.x + 43 && x < f.x + 60 && vx > 0 && y > f.y - 125 && y < f.y + 10) {
        x = f.x + 43;
        vx *= -0.73;
        glass = true;
      }
      if (y >= 433 && vy > 0) {
        y = 433;
        vy *= -0.86;
        vx *= 0.95;
        bounces++;
      }
      if (y < 14 && vy < 0) {
        y = 14;
        vy *= -0.82;
        ceiling = true;
      }
      for (let j = 0; j < obstacles.length; j++) {
        let [u, v, r] = obstacles[j],
          dx = x - u,
          dy = y - v,
          d = Math.hypot(dx, dy);
        if (d >= r || !d) continue;
        let nx = dx / d,
          ny = dy / d,
          s = vx * nx + vy * ny;
        if (s < 0) {
          x = u + nx * r;
          y = v + ny * r;
          vx -= 1.74 * s * nx;
          vy -= 1.74 * s * ny;
          if (j < 2) rim = true;
          else bumper = true;
        }
      }
      path.push([x, y]);
      if (oldY < f.y && y >= f.y && vy > 0 && Math.abs(x - f.x) <= 22) {
        quality = rim ? 1 : glass ? 3 : 2;
        break;
      }
      if (x < -16 || x > 816 || bounces > 3) break;
    }
    return { path, quality, glass, rim, ceiling, bumper, bounces };
  }
  function classify(f, r) {
    if (!r.quality || r.rim) return -1;
    const trick = r.ceiling || r.bumper || r.bounces;
    if (!trick) return Number(r.glass);
    if (f.bar ? r.bumper : f.trick === 'Floor' ? r.bounces && !r.ceiling : r.ceiling && !r.bounces)
      return 2;
    return -1;
  }
  const code = (a, p) => (a + 65) * 89 + p - 60;
  const unpack = (n) => [Math.floor(n / 89) - 65, (n % 89) + 60];
  const examples = [
    [
      [66, 72],
      [59, 77],
      [62, 103],
    ],
    [
      [57, 74],
      [51, 83],
      [-60, 88],
    ],
    [
      [61, 79],
      [55, 83],
      [56, 146],
    ],
    [
      [50, 83],
      [44, 90],
      [-58, 97],
    ],
    [
      [69, 67],
      [61, 72],
      [64, 102],
    ],
    [
      [51, 91],
      [47, 97],
      [-58, 113],
    ],
    [
      [58, 76],
      [52, 82],
      [31, 120],
    ],
    [
      [59, 78],
      [54, 84],
      [26, 83],
    ],
    [
      [52, 89],
      [49, 95],
      [30, 94],
    ],
    [
      [65, 80],
      [58, 83],
      [23, 137],
    ],
    [
      [55, 87],
      [51, 93],
      [38, 118],
    ],
    [
      [46, 101],
      [43, 108],
      [34, 147],
    ],
  ];
  function cleanhoops(u) {
    const { s, canvas, metrics, score, loop, hotkeys, button, guide, say } = u;
    const { c, ctx, text, rect, dot, line, point } = canvas('Nothing but Net', 800, 520);
    const ink = '#18182f',
      white = '#fff5dc',
      gold = '#ffdf75',
      mint = '#76efde',
      orange = '#ff904d',
      pink = '#ff8298';
    let f,
      a,
      p,
      shot,
      frame = 0,
      running = false,
      review = false,
      drag = false,
      msg = '',
      hint = '';
    const aim = () => s.logs[s.page],
      best = () => s.best[s.page],
      names = () => ['Swish', 'Bank', f.trick];
    function draw() {
      rect(0, 0, 800, 520, ink);
      for (let i = 0; i < 18; i++) {
        let x = i * 47,
          y = 170 + ((31 * i) % 114);
        rect(x, y, 44, 448 - y, '#292d4b');
        for (let j = 0; j < 11; j++)
          rect(x + 8 + 14 * (j % 2), y + 14 * j, 8, 6, (i + j) % 3 ? '#363f63' : '#f8be8666');
      }
      rect(0, 446, 800, 74, '#493644');
      rect(0, 446, 800, 6, white);
      rect(0, 0, 800, 4, f.trick === 'Ceiling' ? gold : '#7d789a');
      rect(0, 5, 800, 44, '#151830bd');
      text(s.page + 1 + '/12  ' + f.name, 14, 27, 23, white, 'left');
      text('Wind ' + (f.wind > 0 ? '+' : '') + Math.round(f.wind * 1000), 780, 27, 23, mint, 'right');
      const { x, y } = f;
      rect(x + 64, y - 80, 10, 526 - y, '#665576');
      rect(x + 56, y - 116, 10, 126, white);
      rect(x + 39, y - 1, 18, 6, white);
      for (let j = 0; j < 6; j++) {
        let x1 = x - 38 + j * 15.2;
        line(x1, y, x + (x1 - x) * 0.66, y + 47, '#fff5dcaa', 2);
      }
      for (let j = 1; j <= 3; j++)
        line(x - 38 + j * 4, y + 12 * j, x + 38 - j * 4, y + 12 * j, '#fff5dc98', 2);
      line(x - 38, y, x + 38, y, '#ed674b', 5);
      for (let d of [-38, 38]) dot(x + d, y, 5, orange);
      if (f.bar) {
        dot(...f.bar, 30, gold);
        dot(...f.bar, 22, ink);
        text('✦', ...f.bar, 29, gold);
      }
      const path = shot.path,
        k = Math.floor(frame);
      const stop = running ? k : s.preview ? path.length - 1 : Math.min(88, path.length - 1);
      for (let j = 0; j <= stop; j += 6)
        dot(...path[j], j % 12 ? 2.3 : 3.7, running ? '#ffffff8a' : '#a0f8ffba');
      const rad = (a * Math.PI) / 180;
      if (!running)
        line(f.start, 330, f.start + Math.cos(rad) * p * 1.25, 330 - Math.sin(rad) * p * 1.25, gold, 3);
      const [bx, by] = path[running ? k : 0];
      ctx.save();
      ctx.translate(bx, by);
      ctx.rotate(k * 0.043);
      dot(0, 0, 15, ink);
      dot(0, 0, 13, orange);
      line(-13, 0, 13, 0, ink);
      line(0, -13, 0, 13, ink);
      for (let d of [-1, 1]) {
        line(-10, 8 * d, 0, 5 * d, ink);
        line(0, 5 * d, 10, 8 * d, ink);
      }
      ctx.restore();
      names().forEach((v, i) => {
        let xx = 13 + 260 * i;
        rect(xx, 461, 251, 48, best()[i] ? '#255657' : '#312940');
        text((best()[i] ? '✓ ' : '') + v, xx + 126, 486, 24, best()[i] ? mint : gold);
      });
    }
    function update(n = 0) {
      const k = classify(f, shot),
        total = s.best.flat().filter(Boolean).length;
      metrics(
        ['Angle', a + '°'],
        ['Power', p],
        ['Court', best().filter(Boolean).length + '/3'],
        ['Tour', total + '/36'],
      );
      for (let i = 0; i < 3; i++) {
        records[i].textContent = 'Replay ' + names()[i];
        records[i].disabled = running || !best()[i];
      }
      go.textContent = running ? 'Skip' : 'Shoot';
      preview.textContent = s.preview ? 'Short guide' : 'Full guide';
      const tip = s.preview
        ? k >= 0
          ? 'Projected ' + names()[k] + '. Shoot to record.'
          : shot.rim
            ? 'Projected rim contact.'
            : shot.quality
              ? 'Different trick needed.'
              : 'Projected miss.'
        : !s.page
          ? 'Try 66° at power 72 for a swish.'
          : 'Tap to aim. Avoid both rim edges.';
      const note = running
        ? (review ? 'Replay' : 'Shot') + ' in flight. Skip to finish.'
        : msg || hint || tip;
      say(note);
      c.setAttribute(
        'aria-label',
        f.name +
          '. ' +
          note +
          ' Angle ' +
          a +
          ' power ' +
          p +
          '. Targets ' +
          names()
            .map((v, i) => v + (best()[i] ? ' earned' : ' open'))
            .join(', '),
      );
      score(total, n);
      draw();
    }
    function set(angle, power) {
      running = review = false;
      frame = 0;
      hint = msg = '';
      a = clamp(Math.round(angle), -65, 80);
      p = clamp(Math.round(power), 60, 148);
      aim()[0] = code(a, p);
      shot = flight(f, a, p);
      update();
    }
    function open(d) {
      s.page = (s.page + 12 + d) % 12;
      f = courts[s.page];
      drag = false;
      set(...(aim().length ? unpack(aim()[0]) : [60, 72]));
    }
    function finish() {
      const k = classify(f, shot);
      if (!review && k >= 0) best()[k] = code(a, p) + 1;
      const result =
        k >= 0
          ? names()[k] +
            '! ' +
            (best().every(Boolean) ? 'Court complete. N for next.' : 'Try another shot type.')
          : shot.rim
            ? 'Rim contact. Only clean shots count.'
            : shot.quality
              ? 'Made it! Try the marked trick for credit.'
              : 'Missed. Adjust power or angle.';
      if (review) set(...unpack(aim()[0]));
      running = review = false;
      frame = 0;
      msg = result;
      update();
    }
    function launch(i) {
      if (running) return finish();
      review = i >= 0;
      if (review) {
        [a, p] = unpack(best()[i] - 1);
        shot = flight(f, a, p);
      }
      frame = 0;
      running = true;
      update(review ? 0 : 1);
    }
    const go = button('Shoot', () => launch(-1));
    button('Angle −', () => !running && set(a - 1, p));
    button('Angle +', () => !running && set(a + 1, p));
    button('Power −', () => !running && set(a, p - 1));
    button('Power +', () => !running && set(a, p + 1));
    const preview = button('Full guide', () => {
      s.preview = !s.preview;
      msg = hint = '';
      update();
    });
    const advice = button('Hint', () => {
      if (running) return;
      let k = best().findIndex((v) => !v);
      if (k < 0) k = 0;
      const shotHint = examples[s.page][k];
      msg = '';
      hint =
        names()[k] +
        ' · Try ' +
        shotHint[0] +
        '° and power near ' +
        Math.round(shotHint[1] / 5) * 5 +
        '.';
      update();
    });
    const records = [0, 1, 2].map((i) => button('Replay', () => launch(i)));
    button('Previous', () => open(-1));
    button('Next court', () => open(1));
    hotkeys({
      ArrowLeft: () => !running && set(a - 1, p),
      ArrowRight: () => !running && set(a + 1, p),
      ArrowDown: () => !running && set(a, p - 1),
      ArrowUp: () => !running && set(a, p + 1),
      Enter: () => go.click(),
      g: () => preview.click(),
      h: () => advice.click(),
      n: () => open(1),
      j: () => open(-1),
      1: () => records[0].click(),
      2: () => records[1].click(),
      3: () => records[2].click(),
    });
    function target(e) {
      let [x, y] = point(e),
        dx = Math.max(1, x - f.start),
        dy = 330 - y;
      set((Math.atan2(dy, dx) * 180) / Math.PI, Math.hypot(dx, dy) / 1.25);
    }
    c.style.touchAction = 'none';
    c.onpointerdown = (e) => {
      const [x, y] = point(e);
      if (y > 452) {
        records[clamp(Math.floor((x - 10) / 260), 0, 2)].click();
        return;
      }
      if (running) return;
      c.setPointerCapture?.(e.pointerId);
      drag = true;
      target(e);
    };
    c.onpointermove = (e) => {
      if (drag && !running) target(e);
    };
    c.onpointercancel =
      c.onpointerup =
      c.onlostpointercapture =
        () => {
          drag = false;
        };
    loop((dt) => {
      if (!running) return;
      frame += dt * 170;
      if (frame >= shot.path.length) return finish();
      draw();
    });
    guide(
      'Tap or drag ahead of the ball. Left/right change angle, up/down change power. Enter shoots or skips. Score without touching the rim. Swish goes straight in, Bank hits only glass. For the trick, use the ceiling or floor as marked, or hit the yellow bumper on later courts. Negative angles aim down. G shows the full flight. H suggests a range. 1–3 replay saved shots. J/N change courts.',
    );
    for (let i = 0; i < courts.length; i++) {
      const v = s.best[i];
      s.best[i] = [0, 1, 2].map((k) =>
        v[k] && classify(courts[i], flight(courts[i], ...unpack(v[k] - 1))) === k ? v[k] : 0,
      );
    }
    open(0);
  }
  if (typeof module !== 'undefined')
    module.exports = { cleanhoops, courts, flight, classify, code, unpack, examples };
  else root.Cabinets.games.cleanhoops = cleanhoops;
})(globalThis);
