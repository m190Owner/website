(function (root) {
  'use strict';
  function balance(f, row) {
    const bars = f.bars.map((arms, i) => {
      const items = i ? row.slice(f.bars[0].length) : row.slice(0, arms.length);
      const torque = items.map((w, j) => w * arms[j]);
      const left = torque.reduce((v, t) => v + Math.max(0, -t), 0),
        right = torque.reduce((v, t) => v + Math.max(0, t), 0);
      return { left, right, mass: items.reduce((a, b) => a + b, 0), delta: right - left };
    });
    const left = bars[0].mass * f.top[0],
      right = bars[1].mass * f.top[1] + f.trim;
    bars.push({ left, right, delta: right - left });
    return bars;
  }
  const level = (f, row) => balance(f, row).every((b) => b.delta === 0);
  function solutions(f) {
    const row = f.start.slice(),
      out = [];
    const n = f.bars[0].length;
    function permute(k) {
      if (k === n) {
        const test = balance(f, row);
        if (test[0].delta || test[2].delta) return;
      }
      if (k === row.length) {
        if (level(f, row)) out.push(row.slice());
        return;
      }
      for (let j = k; j < row.length; j++) {
        if (j !== k && (f.fixed.includes(j) || f.fixed.includes(k))) continue;
        [row[k], row[j]] = [row[j], row[k]];
        permute(k + 1);
        [row[k], row[j]] = [row[j], row[k]];
      }
    }
    permute(0);
    return out;
  }
  function swap(f, row, a, b) {
    if (
      a === b ||
      a < 0 ||
      b < 0 ||
      a >= row.length ||
      b >= row.length ||
      f.fixed.includes(a) ||
      f.fixed.includes(b)
    )
      return row;
    const next = row.slice();
    next[a] = row[b];
    next[b] = row[a];
    return next;
  }
  function repair(f, row, goal) {
    const pairs = [];
    for (let i = 0; i < row.length; i++) {
      if (row[i] === goal[i]) continue;
      const j = row.indexOf(goal[i]);
      pairs.push([i, j]);
      row = swap(f, row, i, j);
    }
    return pairs;
  }
  function replay(f, log) {
    let row = f.start.slice(),
      used = 0;
    for (const n of log) {
      const next = swap(f, row, Math.floor(n / 8), n % 8);
      if (next === row) break;
      row = next;
      used++;
    }
    return { row, used };
  }
  const rigs = [
    {
      name: 'Two moons',
      bars: [
        [-3, 2],
        [-4, 1],
      ],
      top: [2, 2],
      trim: 0,
      fixed: [],
      start: [2, 3, 4, 1],
      par: 1,
    },
    {
      name: 'Tilted tea',
      bars: [
        [-1, 2],
        [-1, 2],
      ],
      top: [3, 1],
      trim: 0,
      fixed: [],
      start: [3, 1, 2, 6],
      par: 2,
    },
    {
      name: 'Heliotrope',
      bars: [
        [-4, 2],
        [-2, 1, 4],
      ],
      top: [3, 2],
      trim: 0,
      fixed: [],
      start: [6, 8, 3, 4, 9],
      par: 2,
    },
    {
      name: 'The wren',
      bars: [
        [-2, 1],
        [-3, 1, 4],
      ],
      top: [3, 1],
      trim: 0,
      fixed: [],
      start: [9, 4, 3, 6, 2],
      par: 3,
    },
    {
      name: 'Lantern walk',
      bars: [
        [-4, 1, 4],
        [-4, -1, 2],
      ],
      top: [1, 3],
      trim: 0,
      fixed: [],
      start: [2, 1, 3, 6, 4, 8],
      par: 5,
    },
    {
      name: 'Pinned sky',
      bars: [
        [-4, 2, 4],
        [-3, -1, 1],
      ],
      top: [4, 3],
      trim: 0,
      fixed: [2],
      start: [6, 5, 3, 4, 9, 1],
      par: 4,
    },
    {
      name: 'Odd couple',
      bars: [
        [-2, -1, 3],
        [-2, -1, 1],
      ],
      top: [4, 2],
      trim: 0,
      fixed: [],
      start: [1, 3, 2, 9, 4, 5],
      par: 5,
    },
    {
      name: 'Cold snap',
      bars: [
        [-3, 2, 3],
        [-3, 3, 4],
      ],
      top: [2, 4],
      trim: 0,
      fixed: [4],
      start: [6, 5, 8, 3, 1, 4],
      par: 4,
    },
    {
      name: 'Sidecar',
      bars: [
        [-4, -3, 2],
        [-3, -2, 3, 4],
      ],
      top: [4, 2],
      trim: 4,
      fixed: [],
      start: [9, 8, 5, 6, 3, 7, 2],
      par: 6,
    },
    {
      name: 'Spare change',
      bars: [
        [-4, -3, 2],
        [-3, -2, 2, 3],
      ],
      top: [4, 1],
      trim: 8,
      fixed: [4],
      start: [4, 1, 2, 9, 3, 5, 8],
      par: 5,
    },
    {
      name: 'Brass bell',
      bars: [
        [-2, 1, 3],
        [-3, -1, 1, 2],
      ],
      top: [4, 4],
      trim: 8,
      fixed: [],
      start: [2, 3, 1, 8, 9, 4, 7],
      par: 6,
    },
    {
      name: 'Dawn chorus',
      bars: [
        [-3, -1, 2, 4],
        [-4, -2, -1, 2],
      ],
      top: [2, 3],
      trim: 4,
      fixed: [7],
      start: [1, 4, 2, 8, 5, 6, 9, 7],
      par: 6,
    },
    {
      name: 'Suspension',
      bars: [
        [-4, -3, 2, 4],
        [-3, -2, -1, 3],
      ],
      top: [4, 4],
      trim: 8,
      fixed: [],
      start: [9, 8, 4, 1, 7, 6, 2, 5],
      par: 7,
    },
    {
      name: 'The orrery',
      bars: [
        [-4, 1, 2, 3],
        [-3, -2, 2, 4],
      ],
      top: [2, 4],
      trim: 4,
      fixed: [0],
      start: [9, 1, 2, 5, 4, 8, 6, 3],
      par: 6,
    },
  ];
  const stars = (f, steps) => (steps <= f.par ? 3 : steps <= f.par + 2 ? 2 : 1);
  function poise(u) {
    const { s, stage, canvas, el, button, metrics, score, say, guide, hotkeys, loop } = u;
    const { point, c, bg, rect, dot, text, line } = canvas(
      'Hanging mobile. Pick two lettered ornaments to exchange their weights.',
      760,
      500,
    );
    const ink = '#17182f',
      gold = '#ffda73',
      mint = '#8af3d7',
      pink = '#ffa6c5',
      ice = '#fff7e2',
      sky = '#9acaff';
    const paints = [mint, pink, sky, gold, '#c1a6fc', '#ffa885', '#b8ef90', '#95e7f5', '#e6b0e6'];
    const letter = (i) => String.fromCharCode(65 + i);
    const log = () => s.logs[s.page];
    const tally = () => s.best.reduce((sum, n, i) => sum + (n ? stars(rigs[i], n) : 0), 0);
    const dock = el('div', stage);
    dock.style.cssText = 'display:flex;flex-wrap:wrap;gap:5px;padding:8px 5px;justify-content:center';
    const readout = el('div', stage);
    readout.style.cssText =
      'display:flex;gap:8px;margin:auto;justify-content:center;flex-wrap:wrap;padding:0 6px 9px;font:600 14px/1.4 monospace;text-align:center';
    let f,
      row,
      goal,
      summary,
      positions = [],
      selection = -1,
      hover = -1,
      anchor = -1,
      details = false,
      review = false,
      beat = 0;
    const angles = [0, 0, 0],
      velocities = [0, 0, 0];
    const sideName = ['Left', 'Right', 'Top'];
    const target = (i) => Math.tanh(summary[i].delta / 12) * (i === 2 ? 0.088 : 0.19);
    function draw() {
      bg('#191a37');
      for (let k = 0; k < 15; k++) {
        dot((k * 139) % 751, 50 + ((k * 31) % 375), 12 + ((k * 7) % 29), '#ffdf9020');
      }
      rect(0, 0, 760, 42, ink);
      text(s.page + 1 + ' · ' + f.name, 13, 21, 24, ice, 'left');
      text(
        review
          ? 'BEST · ' + beat + ' / ' + s.best[s.page]
          : 'Gold · ' + f.par + (f.par === 1 ? ' swap' : ' swaps'),
        746,
        21,
        21,
        gold,
        'right',
      );
      const pivots = [190, 570],
        pivot = 190 + (380 * f.top[0]) / (f.top[0] + f.top[1]);
      const topY = (x) => 124 + (x - pivot) * angles[2];
      const color = (b) => (b.delta ? gold : mint);
      const top = summary[2];
      line(pivot, 42, pivot, 124, ice, 3);
      line(190, topY(190), 570, topY(570), color(top), 9);
      dot(pivot, 124, 14, ice);
      dot(pivot, 124, 8, ink);
      for (let i = 0; i < 2; i++) {
        const x = pivots[i],
          y = topY(x);
        const along = (pivot + x) / 2;
        text('×' + f.top[i], along, topY(along) - 24, 23, ice);
        for (let k = 1; k < f.top[i]; k++) {
          const tick = x + ((pivot - x) * k) / f.top[i];
          dot(tick, topY(tick), 5, ink);
        }
        dot(x, y, 10, color(top));
        line(x, y, x, y + 139, ice, 3);
        const arm = f.bars[i],
          base = y + 139,
          a = angles[i],
          b = summary[i];
        const end = (h) => [x + 39 * h, base + 39 * h * a];
        line(...end(-4.25), ...end(4.25), color(b), 9);
        for (let h = -4; h <= 4; h++) dot(...end(h), h ? 5 : 13, h ? ink : ice);
        dot(x, base, 7, ink);
        text((i ? 'R' : 'L') + ' · ' + b.mass, x + (i ? 75 : -75), y + 55, 23, creamColor(i));
        for (const [k, h] of arm.entries()) {
          const j = k + (i ? f.bars[0].length : 0);
          const w = row[j],
            [bx, by] = end(h),
            bot = by + 64;
          const pinned = f.fixed.includes(j),
            targeted = selection === j || hover === j;
          line(bx, by, bx, bot, ice, 3);
          text(Math.abs(h), bx, by - 23, 24, ice);
          const col = paints[w - 1];
          if (targeted) dot(bx, bot, 22, ice);
          dot(bx, bot, 19, ink);
          dot(bx, bot, 16, col);
          text(w, bx, bot, 22, ink);
          text(pinned ? '×' : letter(j), bx, bot + 36, 22, pinned ? pink : ice);
          if (pinned) {
            rect(bx - 11, bot - 26, 22, 6, pink);
          }
          positions[j] = [bx, bot];
        }
      }
      if (f.trim) {
        line(570, topY(570), 620, topY(570) + 23, pink, 3);
        rect(616, topY(570) + 7, 90, 34, '#592b51');
        text('+' + f.trim + ' ×1', 661, topY(570) + 24, 20, pink);
      }
      rect(0, 444, 760, 56, ink);
      for (let i = 0; i < 3; i++) {
        const j = [0, 2, 1][i],
          b = summary[j];
        text(
          sideName[j] +
            ' ' +
            b.left +
            ' ' +
            (b.delta === 0 ? '=' : b.delta > 0 ? '<' : '>') +
            ' ' +
            b.right,
          126 + i * 254,
          472,
          22,
          color(b),
        );
      }
    }
    function creamColor(i) {
      return !summary[i].delta ? mint : ice;
    }
    function inspect() {
      readout.replaceChildren();
      const preview = hover >= 0 && selection >= 0 && hover !== selection && !f.fixed.includes(hover);
      const draft = preview ? swap(f, row, selection, hover) : row;
      const next = preview ? balance(f, draft) : summary;
      if (preview) el('b', readout, 'Preview').style.color = gold;
      for (let i = 0; i < 3; i++) {
        const j = [0, 2, 1][i];
        const d = el('span', readout);
        const b = next[j];
        d.textContent =
          sideName[j] + ' ' + b.left + (b.delta === 0 ? ' = ' : b.delta > 0 ? ' < ' : ' > ') + b.right;
        d.style.color = b.delta ? ice : mint;
      }
      if (details) {
        const box = el('div', readout);
        box.style.cssText = 'flex-basis:100%;line-height:1.7';
        for (let i = 0; i < 2; i++) {
          const expr = (sign) =>
            f.bars[i]
              .map((h, k) =>
                Math.sign(h) === sign ? draft[k + (i ? f.bars[0].length : 0)] + '×' + Math.abs(h) : '',
              )
              .filter(Boolean)
              .join(' + ');
          el('div', box, sideName[i] + ' · ' + expr(-1) + ' vs ' + expr(1));
        }
        el(
          'div',
          box,
          'Top · ' +
            next[0].mass +
            '×' +
            f.top[0] +
            ' vs ' +
            next[1].mass +
            '×' +
            f.top[1] +
            (f.trim ? ' + ' + f.trim : ''),
        );
      }
    }
    function show(msg = '', actions = 0) {
      summary = balance(f, row);
      const solved = summary.every((b) => b.delta === 0);
      const moves = review ? beat : log().length;
      if (!review && solved && (!s.best[s.page] || moves < s.best[s.page])) {
        s.best[s.page] = moves;
        s.records[s.page] = log().slice();
      }
      metrics(
        ['Level', summary.filter((b) => b.delta === 0).length + '/3'],
        ['Swaps', moves],
        ['Best', s.best[s.page] || '—'],
        ['Stars', tally() + '/42'],
      );
      pads.forEach((b, i) => {
        b.hidden = i >= row.length;
        b.disabled = review || f.fixed.includes(i);
        if (!b.hidden) {
          b.textContent = letter(i) + ' · ' + row[i] + (f.fixed.includes(i) ? ' ×' : '');
          b.style.cssText =
            'font-size:16px;padding:10px 12px;background:' +
            (selection === i ? ice : paints[row[i] - 1]) +
            ';color:' +
            ink +
            ';border:2px solid ' +
            (i === selection ? 'white' : ink);
          b.setAttribute('aria-pressed', selection === i);
        }
      });
      undo.disabled = review || !moves;
      restart.disabled = review || !moves;
      reviewBtn.disabled = !s.best[s.page];
      reviewBtn.textContent = review ? 'Back to draft' : 'Best swaps';
      stepBtn.hidden = !review;
      stepBtn.disabled = !review || beat >= s.best[s.page];
      hint.disabled = review || solved;
      formula.setAttribute('aria-pressed', details);
      say(
        msg ||
          (review
            ? 'Step through your best swaps. Your draft is safe.'
            : solved
              ? 'All level! ' +
                stars(f, moves) +
                ' of 3 stars. ' +
                (moves <= f.par ? 'Fewest swaps possible.' : 'Try again to reach gold.')
              : selection >= 0
                ? 'Pick a second ornament to swap with ' + letter(selection) + '.'
                : f.trim
                  ? 'Pink +' + f.trim + ' adds a fixed pull on the top right. Balance all three bars.'
                  : 'Choose two ornaments to swap. Match weight × distance on each side.'),
      );
      inspect();
      draw();
      score(tally(), actions);
    }
    function load() {
      f = rigs[s.page];
      goal = solutions(f)[0];
      const current = replay(f, log());
      log().length = current.used;
      row = current.row;
      review = false;
      beat = 0;
      selection = anchor = hover = -1;
      const best = replay(f, s.records[s.page]);
      if (
        best.used !== s.best[s.page] ||
        best.used !== s.records[s.page].length ||
        !level(f, best.row)
      ) {
        s.best[s.page] = 0;
        s.records[s.page] = [];
      }
      summary = balance(f, row);
      for (let i = 0; i < 3; i++) {
        angles[i] = target(i);
        velocities[i] = 0;
      }
      show();
    }
    function select(j) {
      if (review || j < 0 || j >= row.length) return;
      if (f.fixed.includes(j)) {
        say('A pinned ornament cannot be moved.');
        return;
      }
      hover = -1;
      if (selection < 0 || selection === j) {
        selection = selection === j ? -1 : j;
        show();
        return;
      }
      if (log().length >= 128) {
        say('The move log is full. Undo or reset this mobile.');
        return;
      }
      row = swap(f, row, selection, j);
      log().push(selection * 8 + j);
      selection = -1;
      show('', 1);
    }
    function suggest() {
      const steps = repair(f, row, goal);
      if (!steps.length) return;
      const [a, b] = steps[0];
      selection = a;
      hover = b;
      show(
        'Swap ' +
          letter(a) +
          ' with ' +
          letter(b) +
          '. ' +
          steps.length +
          (steps.length === 1 ? ' swap' : ' swaps') +
          ' left on the shortest route from here.',
      );
    }
    function visit(d) {
      s.page = (s.page + d + 14) % 14;
      load();
    }
    const pads = Array.from({ length: 8 }, (_, i) => {
      const b = button(letter(i), () => select(i), dock);
      b.onpointerenter = () => {
        if (selection >= 0 && !review) {
          hover = i;
          inspect();
        }
      };
      b.onpointerleave = () => {
        hover = -1;
        inspect();
      };
      return b;
    });
    const undo = button('Undo', () => {
      log().pop();
      row = replay(f, log()).row;
      selection = hover = -1;
      show();
    });
    const hint = button('Hint', suggest);
    const formula = button('Show math', () => {
      details = !details;
      show();
    });
    const restart = button('Reset mobile', () => {
      log().length = 0;
      load();
    });
    const reviewBtn = button('Best swaps', () => {
      if (review) {
        load();
        return;
      }
      review = true;
      beat = 0;
      selection = hover = -1;
      row = f.start.slice();
      show();
    });
    const stepBtn = button('Step', () => {
      beat++;
      row = replay(f, s.records[s.page].slice(0, beat)).row;
      show();
    });
    button('Previous', () => visit(-1));
    button('Next mobile', () => visit(1));
    const keys = {
      u: () => undo.click(),
      i: () => hint.click(),
      v: () => reviewBtn.click(),
      m: () => formula.click(),
      r: () => restart.click(),
      n: () => visit(1),
      p: () => visit(-1),
      ArrowRight: () => stepBtn.click(),
      Escape: () => {
        selection = hover = -1;
        show();
      },
    };
    pads.forEach((_, i) => (keys[letter(i).toLowerCase()] = () => select(i)));
    hotkeys(keys);
    function closest(e) {
      const [x, y] = point(e);
      return (
        positions
          .map(([a, b], i) => [i, Math.hypot(x - a, y - b)])
          .filter(([i, d]) => i < row.length && d < 36)
          .sort((a, b) => a[1] - b[1])[0]?.[0] ?? -1
      );
    }
    c.onpointerdown = (e) => {
      if (review) return;
      anchor = closest(e);
      if (anchor < 0) return;
      if (f.fixed.includes(anchor)) {
        say('That ornament is pinned.');
        anchor = -1;
        return;
      }
      c.setPointerCapture?.(e.pointerId);
    };
    c.onpointermove = (e) => {
      if (anchor < 0) return;
      hover = closest(e);
      if (hover >= 0 && hover !== anchor) {
        selection = anchor;
        inspect();
        draw();
      }
    };
    c.onpointerup = (e) => {
      if (anchor < 0) return;
      const end = closest(e);
      if (end >= 0 && end !== anchor) selection = anchor;
      hover = anchor = -1;
      if (end >= 0) select(end);
      else {
        selection = -1;
        show();
      }
    };
    c.onlostpointercapture = c.onpointercancel = () => {
      if (anchor >= 0) {
        anchor = hover = selection = -1;
        show();
      }
    };
    loop((dt) => {
      let moving = false;
      for (let i = 0; i < 3; i++) {
        const goal = target(i);
        if (Math.abs(angles[i] - goal) + Math.abs(velocities[i]) < 0.0001) continue;
        for (let j = 0; j < 5; j++) {
          velocities[i] += (((goal - angles[i]) * 125 - 14 * velocities[i]) * dt) / 5;
          angles[i] += (velocities[i] * dt) / 5;
        }
        moving = true;
      }
      if (moving) draw();
    });
    guide(
      'Swap ornaments by letter, tap or drag. Each number on a hanging ornament is its weight. The number above it is the distance to the pivot. A side pulls with weight × distance. The top bar carries each lower bar’s total weight, plus any pink trim on the right. Pinned ornaments have a cross. M shows the math. U undoes, I hints and R resets this arrangement. V reviews your best swaps. N/P change mobiles. Match gold for three stars or finish within two extra swaps for two.',
    );
    load();
  }
  if (typeof module !== 'undefined')
    module.exports = { poise, rigs, balance, solutions, swap, repair, level, replay, stars };
  else root.Cabinets.games.poise = poise;
})(globalThis);
