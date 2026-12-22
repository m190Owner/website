(function (root) {
  'use strict';
  // Each pair shares one skyline and three rows of illustrated objects.
  // A changed object owns its own hit area in both pictures.
  const props = [
    ['cloud', 'A cloud lets a few raindrops go.'],
    ['sun', 'Count the rays around the sun.'],
    ['kite', 'A kite changed its tail.'],
    ['bird', 'One bird has company.'],
    ['balloon', 'The balloon has a stripe.'],
    ['moon', 'The moon is wearing a different face.'],
    ['stars', 'A new star has appeared.'],
    ['plane', 'Look behind the little plane.'],
    ['house', 'Someone switched a light on upstairs.'],
    ['tree', 'The tree has borne fruit.'],
    ['tower', 'Time has moved on the clock.'],
    ['mill', 'The wind has turned the sails.'],
    ['shop', 'A shopkeeper hung a sign.'],
    ['lighthouse', 'The light is on.'],
    ['tent', 'A flag flies above the tent.'],
    ['pine', 'Snow has fallen on a pine.'],
    ['car', 'Someone loaded the roof rack.'],
    ['cat', 'A cat is wearing a bow.'],
    ['flowers', 'A flower has opened.'],
    ['bench', 'A parcel waits on a bench.'],
    ['boat', 'A sail has changed shape.'],
    ['fish', 'Bubbles rise from the water.'],
    ['lamp', 'The streetlights are changing.'],
    ['post', 'There is a letter waiting.'],
  ];
  const scenes = [
    ['First light', 'DABHCA', 'JIMIKJ', 'QWRTXS', 4, 0],
    ['The inlet', 'ACDABD', 'JNNIPJ', 'UVUUVU', 5, 1],
    ['Midnight mail', 'FGADDG', 'IPKMJI', 'XWTRQW', 5, 2],
    ['County fair', 'CEBHEC', 'JOOLIO', 'RSTWRQ', 5, 3],
    ['Cold snap', 'AGDFAH', 'PPKIIP', 'STXWRQ', 6, 4],
    ['Wind farm', 'HEABAD', 'LJLLJL', 'QTSWRX', 6, 0],
    ['Night ferry', 'GAFGDG', 'NNJMPN', 'UVUVVU', 6, 2],
    ['The high street', 'EACBDA', 'IMIMKM', 'WQXTQR', 7, 3],
    ['Foxglove hill', 'BCDEAH', 'PJOPLJ', 'SSRWST', 7, 1],
    ['Last collection', 'DFGACH', 'KIPKMJ', 'TXQWRX', 8, 4],
  ].map(([name, ...a]) => ({
    name,
    tiles: a
      .slice(0, 3)
      .join('')
      .split('')
      .map((c) => c.charCodeAt(0) - 65),
    need: a[3],
    theme: a[4],
  }));
  const count = (m) => m.toString(2).split('1').length - 1;
  function differences(i, edition) {
    const f = scenes[i];
    let state = 172 + 1897 * i + 97531 * edition;
    const list = Array.from({ length: 18 }, (_, i) => i);
    for (let j = 17; j > 0; j--) {
      state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
      const k = Math.floor((state * (j + 1)) / 4294967296);
      [list[j], list[k]] = [list[k], list[j]];
    }
    const chosen = [],
      types = new Set();
    function add(n) {
      chosen.push(n);
      types.add(f.tiles[n]);
    }
    for (let j = 0; j < 3; j++) add(list.find((n) => Math.floor(n / 6) === j));
    for (const n of list) if (!types.has(f.tiles[n]) && chosen.length < f.need) add(n);
    return chosen.reduce((m, n) => m | (1 << n), 0);
  }
  function grade(f, r) {
    return count(r.found) !== f.need
      ? 0
      : 1 + Number(r.errors + r.hints <= 2) + Number(!r.errors && !r.hints);
  }
  function mark(i, edition, r, n) {
    if (
      !Number.isInteger(n) ||
      n < 0 ||
      n >= 18 ||
      grade(scenes[i], r) ||
      (r.found | r.missed) & (1 << n)
    )
      return r;
    const mask = differences(i, edition);
    return mask & (1 << n)
      ? { ...r, found: r.found | (1 << n) }
      : { ...r, missed: r.missed | (1 << n), errors: r.errors + 1 };
  }
  function clue(i, edition, r) {
    const left = differences(i, edition) & ~r.found;
    if (!left) return -1;
    return Math.floor(Math.log2(left & -left));
  }
  function fresh() {
    return { found: 0, missed: 0, helped: 0, errors: 0, hints: 0 };
  }
  const themes = [
    ['#77bde4', '#fee6ae', '#649d80', '#c7ae96'],
    ['#ffb98a', '#ffd881', '#8c9a60', '#cea084'],
    ['#242850', '#846397', '#31575e', '#685476'],
    ['#ef92a3', '#ffda99', '#577d84', '#b48887'],
    ['#596484', '#a8cce4', '#608185', '#c6ddea'],
  ];
  function paint(g, id, x, y, alt, color, sky) {
    const { rect: R, line: L, dot: D, ctx } = g;
    const ink = '#302746',
      red = '#c64154',
      gold = '#ffcd54',
      cream = '#fff3d2',
      leaf = '#186561',
      mint = '#44a17b',
      blue = '#4a73ad';
    function tri(x, y, a, b, c, d, col) {
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(a, b);
      ctx.lineTo(c, d);
      ctx.fillStyle = col;
      ctx.fill();
    }
    ctx.save();
    ctx.translate(x, y);
    switch (id) {
      case 0:
        D(-20, 0, 13, cream);
        D(0, -8, 19, cream);
        D(20, -2, 15, cream);
        R(-22, 0, 44, 13, cream);
        if (alt) for (let i = -1; i <= 1; i++) L(i * 16, 19, i * 16 - 4, 30, blue, 6);
        break;
      case 1:
        for (let i = 0; i < (alt ? 4 : 8); i++) {
          const a = (i * Math.PI) / (alt ? 2 : 4);
          L(21 * Math.sin(a), 21 * Math.cos(a), 32 * Math.sin(a), 32 * Math.cos(a), gold, 6);
        }
        D(0, 0, 18, gold);
        D(-4, -4, 11, '#ffea88');
        break;
      case 2:
        L(0, 9, 9, 29, ink, 3);
        L(9, 29, 27, 19, ink, 3);
        tri(0, -34, -23, -11, 0, 14, color);
        tri(0, -34, 23, -11, 0, 14, cream);
        if (alt) {
          tri(-6, 22, 16, 22, 5, 33, red);
          tri(16, 14, 34, 14, 25, 26, red);
        }
        break;
      case 3:
        for (const [a, b] of alt
          ? [
              [-12, -12],
              [17, 15],
            ]
          : [[-12, -12]]) {
          L(a - 21, b - 8, a, b + 6, ink, 6);
          L(a, b + 6, a + 19, b - 11, ink, 6);
        }
        break;
      case 4:
        L(0, 4, 0, 21, ink, 3);
        R(-9, 19, 18, 13, ink);
        D(0, -10, 23, color);
        if (alt) R(-22, -14, 44, 10, cream);
        D(-9, -21, 6, cream);
        break;
      case 5:
        D(0, 0, 28, cream);
        D(alt ? 28 : 14, -9, 23, sky);
        D(-11, 3, 4, ink);
        break;
      case 6:
        for (const [a, b] of alt
          ? [
              [-18, -11],
              [14, 16],
              [19, -19],
            ]
          : [
              [-18, -11],
              [14, 16],
            ]) {
          L(a, b - 12, a, b + 12, gold, 6);
          L(a - 11, b, a + 11, b, cream, 5);
        }
        break;
      case 7:
        if (alt) {
          L(-39, 0, -16, 0, cream, 5);
          L(-32, 11, -16, 11, cream, 4);
        }
        tri(-17, -4, 34, -4, 1, 5, ink);
        tri(-5, -3, 11, -3, -16, -23, ink);
        tri(-6, 2, 12, 1, -15, 22, color);
        R(-17, -14, 7, 16, ink);
        break;
      case 8:
        R(-32, -10, 64, 48, color);
        R(-24, -28, 10, 21, ink);
        tri(-40, -8, 0, -35, 40, -8, red);
        R(-7, 13, 14, 25, ink);
        R(-24, 1, 13, 15, alt ? gold : ink);
        R(12, 1, 13, 15, cream);
        break;
      case 9:
        R(-6, -4, 12, 42, ink);
        D(-16, -6, 19, leaf);
        D(10, -5, 23, leaf);
        D(0, -16, 22, mint);
        if (alt) {
          D(16, -6, 6, red);
          D(-10, -18, 6, gold);
          D(-16, 3, 6, red);
        }
        break;
      case 10:
        R(-24, -16, 48, 54, color);
        tri(-31, -15, 0, -38, 31, -15, ink);
        D(0, 3, 20, ink);
        D(0, 3, 16, cream);
        L(0, 3, 0, -10, ink, 4);
        L(0, 3, alt ? -12 : 12, 3, ink, 5);
        R(-6, 26, 12, 12, ink);
        break;
      case 11:
        tri(0, -31, -21, 38, 21, 38, cream);
        R(-6, 14, 12, 24, red);
        for (let i = 0; i < 4; i++) {
          const a = (i * Math.PI) / 2 + (alt ? Math.PI / 4 : 0);
          L(0, -6, 30 * Math.cos(a), -6 + 30 * Math.sin(a), ink, 8);
        }
        D(0, -6, 7, color);
        break;
      case 12:
        R(-34, -17, 68, 55, cream);
        R(-28, -1, 56, 34, ink);
        for (let i = -4; i < 4; i++) {
          R(i * 9, -23, 9, 17, i % 2 ? red : cream);
          D(i * 9 + 5, -6, 5, i % 2 ? red : cream);
        }
        if (alt) {
          L(0, -6, 0, 9, cream, 3);
          R(-17, 9, 34, 14, gold);
        }
        break;
      case 13:
        R(-16, -16, 32, 54, cream);
        R(-16, 7, 32, 13, red);
        R(-21, -24, 42, 18, alt ? gold : ink);
        tri(-24, -24, 0, -39, 24, -24, red);
        R(-6, 25, 12, 13, ink);
        break;
      case 14:
        L(0, 0, 0, -39, ink, 4);
        if (alt) tri(0, -39, 0, -21, 25, -30, red);
        tri(0, -22, -39, 38, 39, 38, color);
        tri(0, -8, -13, 38, 13, 38, ink);
        break;
      case 15:
        R(-6, 5, 12, 33, ink);
        tri(0, -22, -35, 24, 35, 24, leaf);
        tri(0, -38, -27, 4, 27, 4, mint);
        if (alt) tri(0, -38, -16, -12, 16, -12, cream);
        break;
      case 16:
        R(-37, -6, 74, 26, color);
        R(-22, -23, 44, 21, color);
        R(-16, -18, 32, 12, ink);
        R(-3, -18, 6, 12, color);
        for (const i of [-22, 22]) {
          D(i, 19, 11, ink);
          D(i, 19, 5, cream);
        }
        if (alt) {
          R(-18, -37, 36, 13, ink);
          R(-5, -37, 10, cream);
        }
        break;
      case 17:
        L(11, 22, 32, 16, ink, 9);
        L(32, 16, 34, -4, ink, 9);
        D(0, 15, 20, ink);
        tri(-22, -33, -19, -5, 9, -9, ink);
        tri(22, -33, 19, -5, -9, -9, ink);
        D(0, -6, 22, ink);
        for (const i of [-9, 9]) D(i, -8, 4, gold);
        if (alt) {
          tri(-16, 10, -16, 28, 3, 19, red);
          tri(16, 10, 16, 28, -3, 19, red);
        }
        break;
      case 18:
        for (let j = -1; j <= 1; j++) {
          const a = j * 23,
            b = j === 0 ? -23 : -9;
          L(a, b, a, 19, leaf, 5);
          if (j || alt) {
            D(a, b, 13, j ? red : cream);
            D(a, b, 5, gold);
          }
        }
        R(-32, 11, 64, 22, color);
        break;
      case 19:
        for (const a of [-22, 22]) R(a, 6, 7, 25, ink);
        R(-36, -15, 72, 11, ink);
        R(-36, 0, 72, 10, ink);
        R(-36, 14, 72, 6, ink);
        if (alt) {
          R(-22, -21, 27, 24, gold);
          R(-12, -21, 6, red);
        }
        break;
      case 20:
        L(0, -36, 0, 21, ink, 5);
        tri(0, -36, 0, 4, 29, 4, cream);
        if (alt) tri(-5, -25, -5, 5, -26, 5, color);
        tri(-39, 10, 37, 10, -17, 32, ink);
        tri(-17, 32, 37, 10, 19, 32, ink);
        break;
      case 21:
        tri(-33, -12, -33, 21, -5, 6, color);
        D(3, 5, 19, color);
        D(12, 3, 4, ink);
        if (alt) {
          D(31, -10, 6, cream);
          D(22, -26, 5, cream);
        }
        break;
      case 22:
        R(-4, -24, 8, 59, ink);
        D(0, -17, 19, ink);
        D(0, -17, 13, alt ? gold : '#758397');
        R(-14, 26, 28, 8, ink);
        break;
      case 23:
        R(-7, -6, 14, 40, ink);
        R(-27, -23, 54, 34, red);
        D(-13, -21, 14, red);
        D(13, -21, 14, red);
        R(-17, -14, 34, 8, ink);
        if (alt) {
          R(-15, -10, 30, 17, cream);
          L(-14, -8, 0, 2, red, 3);
          L(14, -8, 0, 2, red, 3);
        }
        break;
    }
    ctx.restore();
  }
  function twins(u) {
    const { s, canvas, button, guide, say, hotkeys, score, metrics } = u;
    const g = canvas('Two pictures of a tiny town. Mark changed objects on either picture.', 540, 560);
    const { c, point, text, rect, line, dot } = g;
    const mint = '#8dffc6',
      gold = '#ffda72',
      ink = '#211c36',
      pink = '#ff8098';
    let f,
      r,
      k,
      actual,
      side = -1,
      crop = -1,
      cursor = 0,
      focus = false,
      tip = -1;
    function load() {
      f = scenes[s.page];
      k = 3 * s.page + s.edition;
      r = s.rounds[k];
      actual = differences(s.page, s.edition);
      if (
        r.helped & ~actual ||
        count(r.helped) !== r.hints ||
        r.found & ~actual ||
        r.missed & actual ||
        count(r.missed) !== r.errors
      )
        s.rounds[k] = r = fresh();
      tip = -1;
      focus = false;
      cursor = 0;
      side = -1;
      crop = -1;
      refresh();
    }
    function scene(second, y) {
      const [sky, haze, hill, street] = themes[f.theme],
        water = s.page === 1 || s.page === 6;
      rect(0, y, 540, 270, sky);
      rect(0, y + 87, 540, 100, haze);
      for (let i = 0; i < 9; i++) {
        const x = 33 + i * 65;
        dot(x, y + 164 + ((i * 77 + s.page * 13) % 36), 54, hill);
      }
      rect(0, y + 169, 540, 15, hill);
      rect(0, y + 184, 540, 86, water ? '#357594' : street);
      for (let i = 0; i < 36; i++)
        rect((i * 113) % 532, y + 188 + ((i * 11) % 76), 11, 3, water ? '#7ebfc9' : '#ffffff36');
      for (let n = 0; n < 18; n++) {
        const x = 45 + (n % 6) * 90,
          v = y + 45 + Math.floor(n / 6) * 90,
          bit = 1 << n;
        const alt = !!((n * 7 + s.page + s.edition * 3) % 5 < 2) !== !!(second && actual & bit);
        const col = ['#ffad55', '#e97262', '#efe4c4', '#fbb672', '#ff8288'][(n * 13 + s.page) % 5];
        paint(g, f.tiles[n], x, v, alt, col, sky);
        const color = focus && cursor === n ? gold : r.found & bit ? mint : r.missed & bit ? pink : null;
        if (color) {
          for (const a of [-1, 1])
            for (const b of [-1, 1]) {
              const sx = x + a * 39,
                sy = v + b * 39;
              for (const [width, c] of [
                [8, ink],
                [5, color],
              ]) {
                line(sx, sy, sx - a * 20, sy, c, width);
                line(sx, sy, sx, sy - b * 20, c, width);
              }
            }
          if ((r.found | r.missed) & bit) {
            dot(x + 29, v + 27, 13, ink);
            text(r.found & bit ? '✓' : '×', x + 29, v + 27, 21, color);
          }
        }
      }
    }
    function refresh(note = '', act = 0) {
      const now = grade(f, r),
        remaining = f.need - count(r.found);
      s.best[k] = Math.max(now, s.best[k]);
      score(
        s.best.reduce((a, b) => a + b, 0),
        act,
      );
      metrics(
        ['Street', s.page + 1 + ' / 10'],
        ['Found', count(r.found) + ' / ' + f.need],
        ['Misses', r.errors],
        ['Record', s.best[k] + ' / 3'],
      );
      const tall = side === -1;
      const height = tall ? 560 : 270;
      c.style.width = tall ? 'auto' : crop >= 0 ? 'min(100%, 480px)' : 'min(100%, 900px)';
      c.style.maxHeight = tall ? '' : 'none';
      if (c.height !== height) c.height = height;
      const width = crop < 0 ? 540 : 270;
      if (c.width !== width) c.width = width;
      g.ctx.save();
      if (crop === 1) g.ctx.translate(-270, 0);
      scene(side === 1, 0);
      if (tall) {
        rect(0, 270, 540, 20, ink);
        scene(true, 290);
      }
      flip.textContent = tall ? 'Compare' : side ? 'Show top' : 'Show bottom';
      g.ctx.restore();
      both.hidden = tall;
      magnify.textContent = crop < 0 ? 'Zoom left' : crop === 0 ? 'Zoom right' : 'Full width';
      next.textContent = 'Set ' + 'ABC'[s.edition] + ' ↻';
      help.disabled = !!now;
      select.disabled = !!now;
      const row = Math.floor(cursor / 6) + 1,
        col = 1 + (cursor % 6);
      const status = now
        ? 'Street complete! ' + '★'.repeat(now) + ' · Replay for a cleaner card or try another set.'
        : focus
          ? 'Row ' + row + ', column ' + col + ' · ' + props[f.tiles[cursor]][0] + '. Press F to mark.'
          : (tall ? 'Compare both views.' : side ? 'Bottom picture.' : 'Top picture.') +
            ' Find ' +
            remaining +
            ' more. Tap a change on either picture.';
      const hint = tip >= 0 ? 'Row ' + (1 + Math.floor(tip / 6)) + '. ' + props[f.tiles[tip]][1] : '';
      c.setAttribute('aria-label', f.name + '. ' + (note || hint || status));
      say(f.name + ' · ' + (note || hint || status));
    }
    function choose(n) {
      const result = mark(s.page, s.edition, r, n);
      if (result === r) return;
      const hit = !!(result.found & (1 << n));
      s.rounds[k] = r = result;
      focus = false;
      cursor = n;
      if (n === tip) tip = -1;
      refresh(
        grade(f, r)
          ? ''
          : hit
            ? props[f.tiles[n]][1]
            : 'Same in both pictures. Compare the details before you tap.',
        1,
      );
    }
    function steer(dx, dy) {
      if (grade(f, r)) return;
      cursor = ((Math.floor(cursor / 6) + dy + 3) % 3) * 6 + (((cursor % 6) + dx + 6) % 6);
      focus = true;
      if (crop !== -1) crop = Number(cursor % 6 >= 3);
      refresh();
    }
    const magnify = button('Zoom left', () => {
        if (side === -1) side = 0;
        crop = ((crop + 2) % 3) - 1;
        refresh();
      }),
      flip = button('Compare', () => {
        side = side === 0 ? 1 : 0;
        refresh();
      }),
      both = button('Both pictures', () => {
        side = -1;
        crop = -1;
        refresh();
      }),
      help = button('Clue', () => {
        if (tip < 0) {
          tip = clue(s.page, s.edition, r);
          if (!(r.helped & (1 << tip))) {
            r.hints++;
            r.helped |= 1 << tip;
          }
        }
        refresh();
      }),
      select = button('Mark', () => {
        if (focus) choose(cursor);
        else {
          focus = true;
          if (crop !== -1) crop = Number(cursor % 6 >= 3);
          refresh();
        }
      }),
      next = button('Set A', () => {
        s.edition = (s.edition + 1) % 3;
        load();
      });
    function page(d) {
      s.page = (s.page + d + 10) % 10;
      load();
    }
    button('Previous', () => page(-1));
    button('Replay', () => {
      s.rounds[k] = fresh();
      load();
    });
    button('Next street', () => page(1));
    c.onpointerdown = (e) => {
      let [x, y] = point(e);
      // The shared pointer helper reports positions in the original 540 × 560 canvas.
      if (side !== -1) y *= 270 / 560;
      if (crop !== -1) x = x / 2 + crop * 270;
      if (side === -1 && y >= 290) y -= 290;
      if (x < 0 || x >= 540 || y < 0 || y >= 270) return;
      choose(Math.floor(y / 90) * 6 + Math.floor(x / 90));
    };
    hotkeys({
      ArrowUp: () => steer(0, -1),
      ArrowDown: () => steer(0, 1),
      ArrowLeft: () => steer(-1, 0),
      ArrowRight: () => steer(1, 0),
      f: () => select.click(),
      v: () => flip.click(),
      z: () => magnify.click(),
      b: () => both.click(),
      h: () => help.click(),
    });
    guide(
      'Find the changes in both pictures of ' +
        scenes.length +
        ' streets. Tap a changed object once, or use the arrows and F. V flips between views. Z zooms into the left half, then the right. B shows the pair. Earn three stars with no mistakes or clues, two with at most two, and one for finishing. Each street has three sets of differences.',
    );
    load();
  }
  if (typeof module !== 'undefined')
    module.exports = { twins, scenes, differences, count, grade, mark, clue, fresh, paint };
  else root.Cabinets.games.twins = twins;
})(globalThis);
