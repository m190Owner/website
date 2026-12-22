(function (root) {
  'use strict';
  const pieces = [
    ['Bud cup', '4454434', 1],
    ['Tea bowl', '6653323', 0],
    ['Goblet', '7652224', 2],
    ['Sake flask', '2224675', 3],
    ['Lotus', '8532244', 1],
    ['Acorn', '3256651', 2],
    ['Hourglass', '6421249', 3],
    ['Ink pot', '4233772', 0],
    ['Amphora', '3235771', 3],
    ['Turtle', '2213785', 2],
    ['Torch', '8761213', 0],
    ['Sea pearl', '1148743', 1],
    ['Open studio', '4444444', 0],
  ];
  const base = '4444444';
  const codes = 'abcdefghijklmnopqrstuvwx';
  // A narrow pull moves one unit by one band. A wide pull moves a pair by two bands.
  function pull(shape, k) {
    if (k < 0 || k >= 24) return null;
    const wide = k >= 12,
      top = k % 6,
      n = wide ? 2 : 1,
      down = k % 12 >= 6;
    if (top + 2 * n > 7) return null;
    const a = shape.split('').map(Number);
    for (let j = 0; j < n; j++) {
      const i = top + j;
      a[i] += down ? -1 : 1;
      a[i + n] += down ? 1 : -1;
      if (a[i] < 1 || a[i] > 9 || a[i + n] < 1 || a[i + n] > 9) return null;
    }
    return a.join('');
  }
  function replay(log) {
    let shape = base,
      used = 0;
    for (const c of log) {
      const next = pull(shape, codes.indexOf(c));
      if (!next) break;
      shape = next;
      used++;
    }
    return { shape, used };
  }
  // A wide stroke crosses three seams with weights 1, 2, 1. Remove
  // its contribution, then the remaining seam imbalances cost one pull per unit.
  function cost(shape, target) {
    const dif = [];
    let n = 0;
    for (let i = 0; i < 6; i++) {
      n += Number(shape[i]) - Number(target[i]);
      dif.push(n);
    }
    let best = dif.reduce((z, a) => z + Math.abs(a), 0);
    function search(i, a, b, paid) {
      if (i === 4) {
        best = Math.min(best, paid + Math.abs(dif[4] - a - 2 * b) + Math.abs(dif[5] - b));
        return;
      }
      const residual = dif[i] - a - 2 * b;
      // The number of wide strokes cannot exceed this upper bound.
      for (let q = -best + paid; q <= best - paid; q++) {
        const total = paid + Math.abs(q) + Math.abs(residual - q);
        if (total < best) search(i + 1, b, q, total);
      }
    }
    search(0, 0, 0, 0);
    return best;
  }
  function tip(shape, target) {
    const value = cost(shape, target);
    let pick = -1;
    for (let k = 0; k < 24; k++) {
      const next = pull(shape, k);
      if (next && cost(next, target) < value) {
        pick = k;
        break;
      }
    }
    return pick;
  }
  const glazes = [
    ['Persimmon', '#dc6538', '#ffc273', '#712a28'],
    ['Jade', '#429887', '#b9efca', '#144052'],
    ['Cobalt', '#4164c9', '#98dafa', '#25154d'],
    ['Mulberry', '#a34e85', '#ffc5ca', '#4b1a43'],
  ];

  function kiln(u) {
    const { s, button, keys, el, stage, canvas, metrics, guide, score, say, hotkeys, loop } = u;
    const { c, ctx, rect, line, dot, text, point } = canvas(
      'Clay wheel. Select one of six seams between bands. Pull clay up or down.',
      700,
      440,
    );
    const cream = '#ffe9b7',
      light = '#9ceaca',
      ink = '#201b32',
      gold = '#ffbc60';
    const caption = el('div', stage);
    Object.assign(caption.style, {
      padding: '8px 4px',
      textAlign: 'center',
      background: '#322339',
      color: cream,
      fontSize: '14px',
    });
    let seam = 2,
      wide = false,
      shelf = false,
      angle = 0,
      prevShape,
      shape,
      anim = 1,
      par,
      flash = 0;
    const studio = () => s.page === 12;
    const piece = () => pieces[s.page];
    const log = () => s.logs[s.page];
    const selected = () => s.paint[s.page];
    const glaze = () => selected() % 4;
    const stripe = () => Math.floor(selected() / 4);
    const valid = () => studio() || shape === piece()[1];
    const stroke = (down) => (wide ? 12 : 0) + (down ? 6 : 0) + seam - (wide ? 1 : 0);
    const can = (down) => log().length < 100 && pull(shape, stroke(down));
    const up = button('Pull ↑', () => make(false)),
      down = button('Pull ↓', () => make(true)),
      tool = button('Narrow', size),
      undo = button('Undo', back),
      hint = button('Hint', help),
      reset = button('Fresh clay', fresh),
      color = button('Glaze', paint),
      bands = button('Pattern', pattern),
      fireB = button('Fire', fire, keys, 'primary'),
      prev = button('‹ Order', () => page(-1)),
      next = button('Order ›', () => page(1)),
      show = button('Shelf', gallery),
      free = button('Studio', mode);
    function open() {
      shelf = false;
      seam = 2;
      wide = false;
      flash = 0;
      const draft = replay(log());
      shape = prevShape = draft.shape;
      s.logs[s.page] = log().slice(0, draft.used);
      par = cost(base, piece()[1]);
      anim = 1;
      display();
    }
    function page(n) {
      if (shelf || studio() || s.page + n < 0 || s.page + n > 11) return;
      s.page += n;
      open();
    }
    function mode() {
      if (studio()) s.page = s.lastOrder;
      else {
        s.lastOrder = s.page;
        s.page = 12;
      }
      open();
    }
    function gallery() {
      inspect = -1;
      shelf = !shelf;
      flash = 0;
      display();
    }
    function paint() {
      if (shelf) return;
      s.paint[s.page] = stripe() * 4 + ((glaze() + 1) % 4);
      display();
    }
    function pattern() {
      if (shelf) return;
      s.paint[s.page] = (selected() + 4) % 16;
      display();
    }
    function place(n) {
      if (shelf) return;
      seam = Math.max(wide ? 1 : 0, Math.min(wide ? 4 : 5, n));
      display();
    }
    function size() {
      if (shelf) return;
      wide = !wide;
      place(seam);
    }
    function change(next, steps) {
      prevShape = shape;
      shape = next;
      anim = 0;
      flash = 0;
      s.logs[s.page] = steps;
      display();
    }
    function make(d) {
      if (shelf || !can(d)) return;
      change(can(d), log() + codes[stroke(d)]);
    }
    function back() {
      if (!shelf && log().length) {
        const next = log().slice(0, -1);
        change(replay(next).shape, next);
      }
    }
    function fresh() {
      if (!shelf) {
        s.help &= ~(1 << s.page);
        change(base, '');
      }
    }
    function help() {
      if (shelf || studio() || valid()) return;
      const k = tip(shape, piece()[1]);
      if (k === -1) {
        say('Try undoing the last pull to make space.');
        return;
      }
      s.help |= 1 << s.page;
      wide = k >= 12;
      seam = (k % 6) + (wide ? 1 : 0);
      display(
        'Try a ' +
          (wide ? 'wide' : 'narrow') +
          ' pull ' +
          (k % 12 >= 6 ? 'down' : 'up') +
          ' across seam ' +
          (seam + 1) +
          '.',
      );
    }
    function fire() {
      if (shelf || !valid()) return;
      if (studio()) {
        s.shelf.unshift(shape + selected().toString(16));
        s.shelf = [...new Set(s.shelf)].slice(0, 6);
      } else {
        s.best[s.page] = Math.min(s.best[s.page] || 101, log().length);
        s.fired[s.page] = selected();
        if (log().length <= par && !(s.help & (1 << s.page))) s.gold |= 1 << s.page;
      }
      flash = 1;
      display(
        studio()
          ? s.shelf.length === 6
            ? 'Fired. Shelf full. A new design replaces your oldest studio piece.'
            : 'Added to your shelf. It keeps your six most recent original pieces.'
          : (s.gold & (1 << s.page) ? '★ Masterwork! ' : 'Fired! ') +
              piece()[0] +
              ' is on the shelf. Repaint and fire again to change the glaze.',
        1,
      );
    }
    function display(message = '', action = 0) {
      const n = s.best.filter(Boolean).length;
      metrics(
        ['Order', studio() ? 'Free' : s.page + 1 + '/12'],
        ['Pulls', log().length],
        ['Gold', studio() ? '—' : par],
        ['Fired', n + '/12'],
      );
      for (const b of [up, down, tool, undo, hint, reset, color, bands, fireB, prev, next])
        b.hidden = shelf;
      prev.disabled = studio() || !s.page;
      next.disabled = studio() || s.page === 11;
      up.disabled = !can(false);
      down.disabled = !can(true);
      undo.disabled = !log();
      hint.disabled = valid();
      fireB.disabled = !valid();
      tool.textContent = wide ? 'Wide' : 'Narrow';
      color.textContent = glazes[glaze()][0];
      bands.textContent = ['Plain', 'Rings', 'Petals', 'Checks'][stripe()];
      show.textContent = shelf ? 'Wheel' : 'Shelf';
      free.textContent = studio() ? 'Orders' : 'Studio';
      const n1 = seam + 1;
      caption.textContent = shelf
        ? 'Orders · ' +
          n +
          ' / 12     ★ ' +
          s.gold.toString(2).replaceAll('0', '').length +
          ' gold · ' +
          s.shelf.length +
          ' / 6 studio'
        : 'Seam ' +
          n1 +
          ' · ' +
          (wide
            ? 'Bands ' + (n1 - 1) + '–' + n1 + ' ↔ ' + (n1 + 1) + '–' + (n1 + 2)
            : 'Band ' + n1 + ' ↔ ' + (n1 + 1)) +
          ' · ' +
          (studio() ? '28 clay' : s.best[s.page] ? 'Best ' + s.best[s.page] : 'Unfired');
      say(
        message ||
          (shelf
            ? 'Select an order to return to the wheel. Select a studio piece to see it enlarged.'
            : studio()
              ? s.shelf.length === 6
                ? 'Shelf full. Firing a new design replaces your oldest studio piece.'
                : 'Shape and decorate a vessel. Fire to keep it on the shelf.'
              : valid()
                ? 'The outlines match! Pick a glaze and a pattern, then Fire.'
                : log().length >= 100
                  ? 'Out of pulls. Undo or use fresh clay.'
                  : 'Move clay across a numbered seam until the sizes match the template.' +
                    (s.help & (1 << s.page) ? ' Fresh clay resets hints for gold.' : '')),
      );
      score(n, action);
      draw();
    }
    const radius = (shape, f) => {
      const p = Math.max(0, Math.min(6, f)),
        i = Math.min(5, Math.floor(p)),
        t = p - i;
      const v = (n) => Number(shape[Math.max(0, Math.min(6, n))]);
      return (
        27 +
        10 *
          (v(i) +
            (v(i + 1) - v(i)) * t +
            0.5 *
              t *
              (1 - t) *
              ((1 - t) * (2 * v(i) - v(i - 1) - v(i + 1)) + t * (2 * v(i + 1) - v(i) - v(i + 2))))
      );
    };
    function oval(x, y, w, h, color) {
      ctx.beginPath();
      ctx.ellipse(x, y, w, h, 0, 0, Math.PI * 2);
      ctx.fillStyle = color;
      ctx.fill();
    }
    function pot(str, x, y, k, paint, spin = 0, preview = false) {
      const [, mid, shine, shadow] = glazes[paint % 4],
        style = Math.floor(paint / 4);
      const width = (f) =>
        k * (preview ? radius(prevShape, f) * (1 - anim) + radius(str, f) * anim : radius(str, f));
      const step = k < 0.5 ? 5 : 3;
      oval(x, y + 300 * k, width(6), 9 * k, shadow);
      for (let i = 300; i >= 0; i -= step) {
        const f = (i - 18) / 44,
          w = width(f),
          v = y + i * k;
        const grad = ctx.createLinearGradient(x - w, v, x + w, v);
        grad.addColorStop(0, shadow);
        grad.addColorStop(0.25, mid);
        grad.addColorStop(0.42, shine);
        grad.addColorStop(0.6, mid);
        grad.addColorStop(1, shadow);
        rect(x - w, v, w * 2, k * step + 0.65, grad);
        if (style === 1 && i % 45 < 9) rect(x - w, v, 2 * w, step * k + 0.6, '#ffdb95bf');
        if (style === 2 && i % 60 === 30)
          for (let j = 0; j < 6; j++) {
            const t = spin + (j * Math.PI) / 3;
            if (Math.cos(t) > 0)
              oval(x + w * 0.89 * Math.sin(t), v, Math.max(0.1, Math.cos(t) * w * 0.12), k * 14, cream);
          }
        if (style === 3 && i % 54 < 27)
          for (let j = 0; j < 8; j++) {
            const t = spin + (j * Math.PI) / 4;
            if (Math.cos(t) > 0)
              rect(
                x + w * 0.93 * Math.sin(t) - w * 0.13 * Math.cos(t),
                v,
                Math.cos(t) * w * 0.26,
                step * k + 0.5,
                '#ffdc99a8',
              );
          }
      }
      const w = width(0);
      oval(x, y, w + 3 * k, 11 * k, shine);
      oval(x, y, w - 4 * k, 7 * k, shadow);
      oval(x, y + 2 * k, w - 10 * k, 4 * k, ink);
    }
    let inspect = -1;
    function drawShelf() {
      rect(0, 0, 700, 440, '#302237');
      for (let i = 0; i < 18; i++) {
        const j = i % 6,
          f = Math.floor(i / 6),
          x = 60 + j * 116,
          y = 14 + f * 146;
        const extra = s.shelf[i - 12];
        const done = i < 12 ? s.best[i] : extra;
        rect(x - 55, y - 7, 110, 133, done ? '#221d30' : '#382a40');
        if (done) {
          const a = i < 12 ? pieces[i][1] : extra.slice(0, 7),
            p = i < 12 ? s.fired[i] : parseInt(extra[7], 16);
          pot(a, x, y + 5, 0.31, p, angle);
        } else text(i < 12 ? String(i + 1) : '·', x, y + 52, 24, '#987887');
        rect(x - 58, y + 100, 116, 7, '#aa6a4a');
        text(i < 12 ? pieces[i][0] : 'Studio ' + (i - 11), x, y + 119, 15, cream);
        if (i < 12 && s.gold & (1 << i)) text('★', x + 39, y + 9, 19, gold);
      }
      if (inspect >= 0 && s.shelf[inspect]) {
        const item = s.shelf[inspect];
        rect(0, 0, 700, 440, '#141426ef');
        pot(item.slice(0, 7), 350, 56, 1, parseInt(item[7], 16), angle);
        text('Studio ' + (inspect + 1) + '  ·  Tap to close', 350, 405, 20, cream);
      }
    }
    function draw() {
      if (shelf) {
        drawShelf();
        return;
      }
      rect(0, 0, 700, 440, '#2c2034');
      for (let j = 0; j < 8; j++) rect(j * 100, 0, 2, 440, '#f9ab8120');
      dot(163, 185, 154, '#573345');
      dot(163, 185, 129, '#65393d');
      text(piece()[0], 162, 27, 24, cream);
      rect(35, 377, 252, 48, '#724431');
      oval(161, 374, 147, 21, '#472838');
      oval(161, 367, 148, 20, '#c98959');
      for (let i = 0; i < 14; i++) {
        const t = angle + (i * Math.PI) / 7;
        dot(161 + 133 * Math.sin(t), 367 + 15 * Math.cos(t), 3, cream);
      }
      pot(shape, 161, 64, 1, selected(), angle, true);
      if (!studio()) {
        for (let i = 0; i < 300; i += 9) {
          const w = radius(piece()[1], (i - 18) / 44);
          for (const sign of [-1, 1]) rect(161 + sign * w - 2, 64 + i, 4, 6, light);
        }
      }
      text('CLAY', 357, 27, 18, cream);
      text('SEAM', 454, 27, 18, gold);
      text(studio() ? 'DESIGN' : 'TEMPLATE', 596, 27, 18, light);
      rect(491, 48, 205, 327, '#1e1b30');
      const wanted = studio() ? shape : piece()[1];
      pot(wanted, 594, 89, 0.81, studio() ? selected() : piece()[2], angle);
      for (let i = 0; i < 7; i++) {
        const y = 82 + 44 * i,
          active = i >= seam - (wide ? 1 : 0) && i <= seam + (wide ? 2 : 1);
        rect(307, y - 18, 105, 36, active ? '#774247' : '#463046');
        text(i + 1, 320, y, 15, '#e9af95');
        text(shape[i], 351, y, 23, cream);
        text(
          studio()
            ? '·'
            : wanted[i] === shape[i]
              ? '✓'
              : Number(wanted[i]) > Number(shape[i])
                ? '+' + (wanted[i] - shape[i])
                : String(wanted[i] - shape[i]),
          389,
          y,
          19,
          wanted[i] === shape[i] ? light : gold,
        );
        if (i === 6) continue;
        const chosen = i === seam;
        if (chosen) line(45, y + 22, 458, y + 22, gold, 2);
        dot(457, y + 22, 20, chosen ? gold : '#563a4d');
        text(i + 1, 457, y + 22, 22, chosen ? ink : cream);
      }
      text('28 CLAY', 161, 401, 18, cream);
      text(studio() ? 'STUDIO' : wanted.split('').join(' '), 517, 401, 21, light);
      if (flash > 0)
        for (let i = 0; i < 42; i++)
          dot(160 + 130 * Math.sin(i * 7), 365 - (1 - flash) * ((i * 97) % 340), 3, cream);
    }
    c.onpointerdown = (e) => {
      const [x, y] = point(e);
      if (shelf) {
        if (inspect >= 0) {
          inspect = -1;
          draw();
          return;
        }
        const i = Math.min(5, Math.floor(x / 116)) + 6 * Math.min(2, Math.floor(y / 146));
        if (i < 12) {
          s.page = i;
          open();
        } else if (s.shelf[i - 12]) {
          inspect = i - 12;
          draw();
        }
        return;
      }
      if (y >= 75 && y <= 350) place(Math.round((y - 104) / 44));
    };
    hotkeys({
      1: () => place(0),
      2: () => place(1),
      3: () => place(2),
      4: () => place(3),
      5: () => place(4),
      6: () => place(5),
      ArrowUp: () => make(false),
      ArrowDown: () => make(true),
      w: size,
      z: back,
      h: help,
      f: fire,
      n: () => page(1),
      b: () => page(-1),
      g: paint,
      t: pattern,
      s: gallery,
    });
    guide(
      'Tap a seam or press 1–6. ↑ moves one unit from the lower band to the upper one. ↓ reverses it. Wide (W) transfers one unit from each of the two bands on one side to the two on the other. Sizes stay between 1 and 9. Match the mint outline. The numbers beside your clay show how much to add or remove. Z undoes, H hints, G changes glaze and T changes pattern. F fires, S opens the shelf. Earn gold by matching the pull target without hints. Fresh clay clears hints. Studio has no target.',
    );
    open();
    let elapsed = 0;
    loop((dt) => {
      elapsed += dt;
      if (elapsed < 1 / 24) return;
      angle += elapsed * 0.95;
      anim = Math.min(1, anim + elapsed * 5);
      flash = Math.max(0, flash - elapsed * 1.25);
      elapsed = 0;
      draw();
    });
  }
  if (typeof module !== 'undefined')
    module.exports = { kiln, tip, pull, pieces, replay, base, codes, cost };
  else root.Cabinets.games.kiln = kiln;
})(globalThis);
