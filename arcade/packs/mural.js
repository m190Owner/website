(function (root) {
  'use strict';
  const SIZE = 1000000,
    MAX = 1000 * SIZE;
  const stars = [
    [500, 'The lantern keeper'],
    [306, 'The twins'],
    [193, 'A warm moon'],
    [424, 'Sky ferry'],
    [683, 'The reed beds'],
    [329, 'Red sails'],
    [627, 'Broken pier'],
    [734, 'The beacon'],
    [895, 'The silver fish'],
    [972, 'Low tide'],
  ];
  // The ten miniatures live in the image itself, visible at the detail zoom.
  const seals = [
    ['..xxx..', '.x...x.', 'xxxxxxx', 'x..o..x', 'x.ooo.x', 'x..o..x', 'xxxxxxx'],
    ['.o...o.', 'ooo.ooo', '.o...o.', '.......', 'xox.xox', '.x...x.', 'x.x.x.x'],
    ['..xxx..', '.xx....', 'xx...o.', 'xx..ooo', 'xx...o.', '.xx....', '..xxx..'],
    ['.xxxxx.', 'xooooox', '.xxxxx.', '..x.x..', '..ooo..', '.......', 'xxx.xxx'],
    ['...o...', '.o.o.o.', '.x.x.x.', 'ox.x.xo', '.xxxxx.', '...x...', 'ooooooo'],
    ['...x...', '..xx...', '.xox.x.', 'xxxx.xx', '...x...', 'ooooooo', '.xxxxx.'],
    ['.......', '.......', 'xxx.xxx', '.x...x.', '.x.o.x.', 'xxx.xxx', '..ooo..'],
    ['...o...', 'o.ooo.o', '..xxx..', '..xox..', '..xxx..', '.xxoxx.', '.xxxxx.'],
    ['.......', '...xx.x', '.xxxxx.', 'xoxooox', '.xxxxx.', '...xx.x', '.......'],
    ['..ooo..', '.ooooo.', '.......', 'xx...xx', '..xxx..', 'xx...xx', '..xxx..'],
  ];
  const sealMap = new Map(stars.map(([idx], i) => [idx, seals[i]]));
  const mod = (a, n) => ((a % n) + n) % n;
  const tile = (x, y) => Math.floor(x / 1000) + 40 * Math.floor(y / 1000);
  const center = (i) => [(i % 40) * 1000 + 500, Math.floor(i / 40) * 1000 + 500];
  const rank = (x, y, origin) => mod(((y % 1000) * 1000 + (x % 1000) - origin) * 17679, SIZE);
  const sum = (s) => s.tiles.reduce((a, b) => a + b, 0);
  const power = (s) => Math.min(1e6, 2 ** s.lens);
  const rate = (s) => s.scanners * power(s) * 0.65;
  const costs = (s) => [3 + Math.floor(s.lens * s.lens * 0.15), 8 + s.scanners * 8];
  const clues = (s) => s.found.toString(2).split('1').length - 1;
  const needed = (s) => Math.max(0, (s.lens - 14) * 2);
  function buy(s, i) {
    const cost = costs(s)[i];
    if (
      cost === undefined ||
      cost > s.dust ||
      (!i ? s.lens >= 20 || clues(s) < needed(s) : s.scanners >= 6)
    )
      return false;
    s.dust -= cost;
    if (i) s.scanners++;
    else s.lens++;
    return true;
  }
  function path(s, amount) {
    let n = Math.min(MAX, Math.floor(amount)),
      gained = 0;
    for (let j = 0; j < 1000 && n > 0; j++) {
      const i = (s.focus + j) % 1000,
        a = s.tiles[i],
        b = Math.min(SIZE, a + n);
      if (a >= b) continue;
      if (!a) s.origins[i] = i === s.focus ? s.anchor : 500500;
      s.tiles[i] = b;
      gained += b - a;
      n -= b - a;
      if (b === SIZE) s.dust += 2;
      const h = stars.findIndex(([v]) => v === i);
      if (h >= 0 && a < 250000 && b >= 250000) {
        s.dust += 12;
        s.found |= 1 << h;
      }
    }
    return gained;
  }
  function paint(s, x, y) {
    const i = tile(x, y);
    if (i !== s.focus) s.chain = 0;
    s.focus = i;
    s.anchor = (y % 1000) * 1000 + (x % 1000);
    const n = path(s, power(s));
    if (n) {
      s.chain++;
      s.dust += 1 + (s.chain % 5 === 0 ? 2 : 0);
    }
    return n;
  }
  function auto(s, now) {
    if (now <= s.last) return 0;
    const value = s.fraction + (Math.min(12 * 3600000, now - s.last) * rate(s)) / 1000;
    s.last = now;
    s.fraction = value - Math.floor(value);
    return path(s, value);
  }
  // Signed distances define a continuous scene, sampled at the center of each real pixel.
  const palette = [
    '#1c1c46',
    '#2d2961',
    '#493976',
    '#79528a',
    '#b06a8c',
    '#ec8d80',
    '#ffc58b',
    '#fff0b1',
    '#f7e3c3',
    '#643864',
    '#342950',
    '#221e39',
    '#865783',
    '#554677',
    '#383b71',
    '#282f5a',
    '#1c2543',
    '#f6a384',
    '#ef736c',
    '#f3ae72',
    '#131a33',
    '#65b4be',
    '#92e2d1',
    '#c7545e',
  ].map((hex) => parseInt(hex.slice(1), 16));
  function pigment(x, y) {
    const sx = x % 1000,
      sy = y % 1000;
    if (sx >= 360 && sx < 640 && sy >= 360 && sy < 640) {
      const seal = sealMap.get(tile(x, y));
      if (seal) {
        const mark = seal[Math.floor((sy - 360) / 40)][Math.floor((sx - 360) / 40)];
        return mark === 'x' ? 0xffdc8b : mark === 'o' ? 0x88efd8 : 0x23213c;
      }
    }
    const a = (x + 0.5) / 50,
      b = (y + 0.5) / 50;
    const noise = ((Math.imul(x, 73856093) ^ Math.imul(y, 19349663)) >>> 0) % 31;
    let c = Math.min(6, Math.floor(b / 44));
    if ((a - 665) ** 2 + (b - 112) ** 2 < 74 ** 2) c = b > 134 && Math.floor(b) % 9 < 2 ? 5 : 7;
    else if (
      b < 180 &&
      (Math.floor(x / 90) * 37) % 101 === Math.floor(y / 90) &&
      x % 90 < 51 &&
      y % 90 < 51
    )
      c = 8;
    if (b < 200 && a < 560) {
      const m = a * 0.017;
      for (let k = 0; k < 3; k++) {
        const xx = a - 143 - 95 * k,
          yy = b - 83 - 17 * Math.cos(m * 2) - k * 12;
        if (Math.abs(xx) < 14 && Math.abs(yy - Math.abs(xx) * 0.45) < 2) c = 11;
      }
    }
    if (b > 221 - 47 * Math.sin(a * 0.018) - 16 * Math.cos(a * 0.056) - 6 * Math.sin(a * 0.13)) c = 9;
    if (b > 262 - 33 * Math.sin(a * 0.031 + 2) - 8 * Math.cos(a * 0.09)) c = 10;
    if (b > 305) {
      const wave = Math.floor(b / 4),
        q = Math.sin(wave * 98);
      c = Math.min(16, 12 + Math.floor((b - 305) / 42));
      if (Math.abs(a - 664 + q * 34) < (490 - b) * 0.41 && wave % 3) c = wave % 2 ? 17 : 19;
      if (Math.sin(a * 0.056 + q * 71) > 0.65 && b % 4 < 1.2) c = c < 16 ? 13 : 14;
      if (b > 390 && Math.abs(a - 310 - q * 15) < 12 && wave % 3) c = 7;
    }
    const coast = 312 + 22 * Math.sin(a * 0.025) + 42 * Math.cos(a * 0.013);
    if (b > coast && a < 410 && b < 384 - a * 0.035) c = 11;
    if (a < 292 && b < 322 && b > 280 + 22 * Math.cos(Math.floor(a / 25) * 8)) {
      c = 10;
      if (a % 25 < 18 && b % 21 < 9) c = 19;
    }
    if (b > 165 && b < 350 && Math.abs(a - 310) < 17 + (b - 165) * 0.09)
      c = Math.floor(b / 34) % 2 ? 18 : 8;
    if (b > 132 && b < 173 && Math.abs(a - 310) < 27)
      c = b < 139 || b > 164 || Math.abs(a - 310) > 20 ? 11 : 7;
    if (b > 111 && b <= 132 && Math.abs(a - 310) < (b - 111) * 1.6) c = 11;
    if (b > 141 && b < 159 && a > 339 && b > 149 - (a - 339) * 0.073 && b < 149 + (a - 339) * 0.073)
      c = 7;
    if (a > 452 && a < 570 && b > 339 && b < 357 - Math.abs(a - 511) * 0.14) c = 11;
    if (b > 213 && b < 334 && a > 510 && a < 512) c = 11;
    if (b > 224 && b < 331 && a > 517 && a < 517 + (b - 224) * 0.44) c = 8;
    if (b > 256 && b < 331 && a < 505 && a > 505 - (b - 256) * 0.52) c = 23;
    if (b > 470 - 26 * Math.sin(a * 0.018) - 20 * Math.cos(a * 0.023)) c = 20;
    if ((a < 82 || a > 702) && b > 418 + 40 * Math.sin(Math.floor(a / 6) * 9)) c = 20;
    return palette[c] - (noise % 6) * 0x010101;
  }
  function mural(u) {
    const { s, metrics, button, canvas, guide, say, score, loop, hotkeys, fmt } = u;
    const { ctx, c, rect, text, line, point } = canvas(
      'Hidden mural. Select a section or a pixel to expose it. The gold frame targets your next scan.',
      640,
      400,
    );
    const image = ctx.createImageData(640, 400),
      data = image.data;
    let level = sum(s) < 2000 ? 3 : 0,
      x = 20500,
      y = 12500,
      chart = 0,
      clock = 0,
      next = 0,
      held = false,
      preview = false,
      dirty = true;
    const zooms = [1, 4, 16, 62.5, 250, 500],
      scale = () => 62.5 / zooms[level];
    let total = sum(s),
      lastPixel = null;
    const focus = (i) => {
      [x, y] = center(i);
      s.focus = i;
      s.anchor = 500500;
      dirty = true;
    };
    function view() {
      const d = scale();
      return [
        Math.max(0, Math.min(40000 - 640 * d, x - 320 * d)),
        Math.max(0, Math.min(25000 - 400 * d, y - 200 * d)),
      ];
    }
    const label = (n) =>
      n >= 1e6 ? (n / 1e6).toFixed(1) + 'M' : n >= 1e4 ? (n / 1000).toFixed(1) + 'k' : fmt(n);
    const brush = button('Expose · Space', () => stroke(x, y));
    const gear = ['Lens', 'Scanner'].map((name, i) =>
      button(name, () => {
        account();
        if (buy(s, i)) {
          say(
            i
              ? 'Scanner on. It will keep revealing pixels for up to twelve hours.'
              : 'Lens upgraded. Each stroke reveals ' + fmt(power(s)) + ' pixels.',
          );
          refresh();
        }
      }),
    );
    const zoom = button('Zoom +', () => change(1)),
      back = button('Zoom −', () => change(-1));
    const target = button('Find clue', () => {
      for (let j = 0; j < 10; j++) {
        const a = chart++ % 10;
        if (s.found & (1 << a)) continue;
        focus(stars[a][0]);
        level = 2;
        refresh();
        say('Expose 250,000 pixels in this section for “' + stars[a][1] + '” and 12 dust.');
        return;
      }
      const i = s.tiles.findIndex((n) => n < SIZE);
      if (i !== -1) {
        focus(i);
        level = 2;
        refresh();
        say('First unfinished section selected.');
      }
    });
    const gallery = button('Hide grid', () => {
      preview = !preview;
      gallery.textContent = preview ? 'Show grid' : 'Hide grid';
      dirty = true;
    });
    let entry = 0;
    const journal = button('Clue book', () => {
      for (let j = 0; j < 10; j++) {
        const i = entry++ % 10;
        if (!(s.found & (1 << i))) continue;
        [x, y] = center(stars[i][0]);
        level = 3;
        refresh();
        say('Clue ' + (i + 1) + ' · ' + stars[i][1] + '. Keep painting to fill in the symbol.');
        break;
      }
    });
    function change(dir) {
      level = Math.min(5, Math.max(0, level + dir));
      dirty = true;
      refresh();
    }
    function refresh() {
      metrics(
        ['Exposed', fmt(total)],
        ['Dust', s.dust],
        ['Per stroke', label(power(s))],
        ['Clues', s.found.toString(2).split('1').length - 1 + ' / 10'],
      );
      brush.disabled = target.disabled = total === MAX;
      journal.disabled = !s.found;
      gear.forEach((b, i) => {
        const max = i ? s.scanners === 6 : s.lens === 20;
        b.disabled = max || s.dust < costs(s)[i] || total === MAX;
        if (!i && !max && clues(s) < needed(s)) {
          b.textContent = 'Lens · need ' + needed(s) + ' clues';
          b.disabled = true;
          return;
        }
        b.textContent =
          (i ? 'Scanner ' + s.scanners : 'Lens ' + s.lens) +
          (max ? ' · max' : ' · ' + costs(s)[i] + ' dust');
      });
      zoom.disabled = level === 5;
      back.disabled = level === 0;
      dirty = true;
      score(total);
    }
    function account() {
      const n = auto(s, Date.now());
      if (n) {
        total += n;
        refresh();
        if (total === MAX) finish();
      }
    }
    function finish() {
      held = false;
      preview = true;
      gallery.textContent = 'Show grid';
      level = 0;
      refresh();
      say('All 1,000,000,000 pixels revealed. “The Last Ferry” is yours to explore.');
    }
    function stroke(a, b) {
      if (total >= MAX) return;
      x = a;
      y = b;
      const old = s.found,
        before = s.tiles[tile(a, b)],
        n = paint(s, a, b);
      total += n;
      if (before + n <= SIZE) {
        const offset = (s.origins[s.focus] + (before + n - 1) * 7919) % SIZE;
        lastPixel = [
          Math.floor(a / 1000) * 1000 + (offset % 1000),
          Math.floor(b / 1000) * 1000 + Math.floor(offset / 1000),
        ];
      } else lastPixel = null;
      if (total === MAX) return finish();
      if (old !== s.found)
        say('Clue found · ' + stars[Math.floor(Math.log2(s.found ^ old))][1] + ' · +12 dust');
      else if (n === 1 && lastPixel)
        say('Pixel ' + lastPixel.join(', ') + ' exposed. Hold to paint. Buy a lens with three dust.');
      else if (s.chain % 5 === 0) say('Five strokes in the same section. Two bonus dust.');
      else if (s.chain === 1) say('Revealing section ' + (s.focus + 1) + ' of 1,000.');
      refresh();
    }
    function pick(e) {
      const [a, b] = point(e),
        [left, top] = view();
      return [
        Math.min(39999, Math.floor(left + Math.max(0, a) * scale())),
        Math.min(24999, Math.floor(top + Math.max(0, b) * scale())),
      ];
    }
    c.onpointerdown = (e) => {
      if (e.button !== 0) return;
      c.setPointerCapture(e.pointerId);
      const [a, b] = pick(e);
      if (total === MAX) {
        x = a;
        y = b;
        dirty = true;
        return;
      }
      stroke(a, b);
      held = total < MAX;
      next = performance.now() + 310;
    };
    c.onpointerup = c.onlostpointercapture = c.onpointercancel = () => (held = false);
    function pan(dx, dy) {
      x = Math.max(0, Math.min(39999, x + Math.round(dx * scale() * 160)));
      y = Math.max(0, Math.min(24999, y + Math.round(dy * scale() * 100)));
      dirty = true;
    }
    hotkeys({
      ' ': () => stroke(x, y),
      '+': () => change(1),
      '=': () => change(1),
      '-': () => change(-1),
      ArrowLeft: () => pan(-1, 0),
      ArrowRight: () => pan(1, 0),
      ArrowUp: () => pan(0, -1),
      ArrowDown: () => pan(0, 1),
    });
    function draw() {
      const [left, top] = view(),
        d = scale();
      for (let j = 0; j < 400; j++) {
        const b = Math.floor(top + j * d);
        for (let i = 0; i < 640; i++) {
          const a = Math.floor(left + i * d),
            idx = tile(a, b),
            visible = s.tiles[idx] && rank(a, b, s.origins[idx]) < s.tiles[idx];
          const col = visible ? pigment(a, b) : (idx + Math.floor(idx / 40)) % 2 ? 0x171c35 : 0x202443;
          const offset = (j * 640 + i) * 4;
          data[offset] = col >> 16;
          data[offset + 1] = (col >> 8) & 255;
          data[offset + 2] = col & 255;
          data[offset + 3] = 255;
        }
      }
      ctx.putImageData(image, 0, 0);
      if (preview) return;
      const a = (x - left) / d,
        b = (y - top) / d;
      const size = 1000 / d,
        ox = (Math.floor(x / 1000) * 1000 - left) / d,
        oy = (Math.floor(y / 1000) * 1000 - top) / d;
      const hue = '#ffdc8b';
      for (const v of [0, size]) {
        line(ox + v, oy, ox + v, oy + size, hue);
        line(ox, oy + v, ox + size, oy + v, hue);
      }
      const f = tile(x, y),
        n = s.tiles[f];
      if (total < 32 && d === 1) {
        for (let i = 0; i < 10; i++) {
          const col = i < Math.min(10, total) ? hue : '#494967';
          rect(205 + 24 * i, 276, 16, 5, col);
        }
        text(
          total === 0
            ? 'HOLD TO REVEAL THE FIRST PIXELS'
            : s.lens === 0
              ? 'FIRST LENS · 3 DUST'
              : 'KEEP EXPOSING TO UPGRADE',
          320,
          138,
          20,
          hue,
        );
      }
      if (lastPixel && d >= 1) {
        const [px, py] = lastPixel,
          col = pigment(px, py);
        const cx = (px - left) / d,
          cy = (py - top) / d;
        if (total < 2000) {
          rect(cx - 5, cy - 6, 11, 12, '#ffe09b');
          rect(cx - 8, cy - 1, 17, 2, '#ffe09b');
          rect(cx - 1, cy - 9, 2, 18, '#ffe09b');
        }
        rect(cx - 3, cy - 3, 7, 7, '#' + col.toString(16).padStart(6, '0'));
      }
      for (const h of [-1, 1]) {
        line(a + 7 * h, b, a + 15 * h, b, hue);
        line(a, b + 7 * h, a, b + 15 * h, hue);
      }
      rect(0, 0, 640, 36, '#0e1128df');
      text('×' + zooms[level] + '   ' + x + ' / ' + y, 13, 19, 18, hue, 'left');
      text('SECTION ' + (f + 1) + ' · ' + label(n), 626, 19, 17, '#9de5ed', 'right');
      rect(0, 364, 640, 36, '#0e1128df');
      text(label(rate(s)) + ' PX/S', 14, 382, 17, '#93ddd9', 'left');
      text(total === MAX ? 'COMPLETE' : 'HOLD TO EXPOSE', 626, 382, 17, hue, 'right');
    }
    guide(
      'Start with one pixel. Tap or hold to reveal a section. Every fifth stroke in one section earns extra dust. Lenses increase your stroke and scanner power. Scanners continue for twelve hours while away. Each section holds one million pixels and spills into the next when full. Find ten clues to unlock the final five lenses. Each clue needs 250,000 pixels in its marked section. Zoom around your selection with + and −. Pan with arrows. Hide the grid to view the artwork without overlays.',
    );
    [x, y] = center(s.focus);
    x += (s.anchor % 1000) - 500;
    y += Math.floor(s.anchor / 1000) - 500;
    const gained = auto(s, Date.now());
    total += gained;
    if (total === MAX) finish();
    else {
      say(
        gained
          ? 'Scanners uncovered ' + fmt(gained) + ' pixels while away.'
          : 'Touch the darkness. The first exposure reveals one pixel.',
      );
      refresh();
    }
    loop((dt, t) => {
      if (held && t >= next) {
        stroke(x, y);
        next = t + 145;
      }
      if (t - clock > 1000) {
        clock = t;
        account();
      }
      if (dirty) {
        draw();
        dirty = false;
      }
    });
  }
  if (typeof module !== 'undefined')
    module.exports = {
      mural,
      mod,
      tile,
      rank,
      stars,
      center,
      pigment,
      paint,
      auto,
      power,
      rate,
      buy,
      path,
      sum,
      costs,
      MAX,
    };
  else root.Cabinets.games.mural = mural;
})(globalThis);
