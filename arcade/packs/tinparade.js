(function (root) {
  'use strict';
  // Each position on a circular chain supplies head, chest and boots at different offsets.
  const paints = ['Coral', 'Gold', 'Blue'],
    glyphs = 'CGB';
  const jobs = [
    ['The twins', 5, 1, 2, 2, 'CGB GBC'],
    ['Harbor crew', 6, 1, 2, 3, 'CCG BBB'],
    ['Blue hour', 6, 1, 2, 5, 'BGB GBB CBB'],
    ['Snow team', 6, 1, 2, 6, 'BBC CGB BBB BBB'],
    ['Tin can band', 6, 2, 3, 8, 'BGB GGG CBG'],
    ['Scouts', 6, 2, 3, 10, 'CGG BCB BBG GBC'],
    ['Mud runners', 7, 3, 1, 12, 'CGG BCG GBB GBB'],
    ['Sky divers', 7, 3, 1, 14, 'BBB GCB BBG BBB BBC'],
    ['Gold rush', 7, 1, 4, 17, 'CGG BCG GGG GBG GGG'],
    ['Bell tower', 7, 1, 4, 20, 'BBB BGB BBC GCB CBB BBB'],
    ['Submariners', 8, 2, 5, 24, 'BBC CBB BBC BGB CBB BBG'],
    ['Paper pilots', 8, 2, 5, 27, 'BGB GBB GGC GBG CCG GGC'],
    ['Grand parade', 8, 3, 7, 32, 'BBB BBC BBB BGB BCB CBG BBB'],
  ].map(([name, size, chest, boot, lots, order]) => {
    const items = order.split(' '),
      parts = [...new Set(items)];
    return {
      name,
      size,
      taps: [0, chest, boot],
      lots,
      parts,
      need: parts.map((k) => items.filter((a) => a === k).length),
      goal: items.length,
    };
  });
  const product = (f, belt, t) => f.taps.map((d) => glyphs[belt[(t + d) % f.size]]).join('');
  function rates(f, belt) {
    const counts = f.parts.map(() => 0);
    for (let t = 0; t < f.size; t++) {
      const j = f.parts.indexOf(product(f, belt, t));
      if (j >= 0) counts[j]++;
    }
    return counts;
  }
  function efficiency(f, belt) {
    return rates(f, belt).reduce((v, x, i) => v + Math.min(x, f.need[i]), 0);
  }
  function best(f, base) {
    const belt = base.slice();
    let pick = base,
      distance = Infinity;
    function walk(i, d) {
      if (d >= distance) return;
      if (i === f.size) {
        if (efficiency(f, belt) === f.goal) {
          pick = belt.slice();
          distance = d;
        }
        return;
      }
      for (let n = 0; n < 3; n++) {
        belt[i] = (base[i] + n) % 3;
        walk(i + 1, d + Number(n > 0));
      }
    }
    if (efficiency(f, base) < f.goal) walk(0, 0);
    return pick;
  }
  const period = (s) => [7500, 5500, 4000, 2800, 1800][s.motor];
  const price = (s) => [5, 24, 80, 225][s.motor];
  function grade(s, i) {
    const f = jobs[i];
    if (!f.parts.every((_, j) => s.stock[i][j] === f.lots * f.need[j])) return 0;
    return 1 + s.ribbon[i];
  }
  function run(s, laps) {
    const i = s.page,
      f = jobs[i],
      r = rates(f, s.belts[i]);
    let made = 0;
    for (const [j, n] of r.entries()) {
      const v = Math.min(n * laps, f.need[j] * f.lots - s.stock[i][j]);
      s.stock[i][j] += v;
      made += v;
    }
    s.bolts = Math.min(99999, s.bolts + made);
    if (laps > 0 && r.every(Boolean))
      s.ribbon[i] = Math.max(s.ribbon[i], r.every((n, j) => n >= f.need[j]) ? 2 : 1);
    return made;
  }
  function settle(s, now) {
    if (now < s.last) return 0;
    const elapsed = now - s.last,
      t = period(s),
      n = Math.floor(elapsed / t);
    if (!n) return 0;
    s.last = now - (elapsed % t);
    return run(s, Math.min(n, Math.floor((4 * 3600000) / t)));
  }
  function upgrade(s, now) {
    settle(s, now);
    const cost = price(s);
    if (!cost || s.bolts < cost) return false;
    const fraction = Math.max(0, now - s.last) / period(s);
    s.bolts -= cost;
    s.motor++;
    s.last = Math.max(s.last, now - Math.floor(period(s) * fraction));
    return true;
  }
  function tinparade(u) {
    const { s, canvas, metrics, button, hotkeys, guide, score, say, loop } = u;
    const { c, rect, line, dot, text, point, ctx } = canvas('Tin Parade', 800, 544);
    const ink = '#122234',
      cream = '#fff4dc',
      rail = '#35516a',
      mint = '#7aecc3',
      dim = '#aac4d1',
      colors = ['#ff857b', '#ffda76', '#72cffe'];
    let cursor = 0,
      notice = '',
      until = 0,
      flash = 0;
    const belt = () => s.belts[s.page],
      job = () => jobs[s.page],
      total = () => jobs.reduce((a, _, i) => a + grade(s, i), 0);
    const left = () => 400 - job().size * 47;
    function robot(code, x, y, k, bob = 0) {
      const [a, b, d] = [...code].map((g) => colors[glyphs.indexOf(g)]);
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(k, k);
      for (let side of [-1, 1]) {
        rect(14 * side - 5, 17 + bob * side, 10, 13, rail);
        rect(14 * side - 10, 27 + bob * side, 20, 10, d);
        rect(26 * side - 5, -5, 10, 22, dim);
        dot(26 * side, 16, 6, b);
      }
      rect(-19, -6, 38, 26, b);
      rect(-14, -1, 28, 15, ink);
      for (let j = 0; j < 3; j++) rect(-10 + j * 8, 3, 4, 7, b);
      rect(-2, -46, 4, 13, dim);
      dot(0, -46, 5, a);
      rect(-21, -36, 42, 26, a);
      rect(-16, -31, 32, 15, ink);
      for (let z of [-8, 8]) rect(z - 3, -27, 6, 7, cream);
      ctx.restore();
    }
    function draw() {
      const f = job(),
        b = belt(),
        r = rates(f, b);
      rect(0, 0, 800, 544, ink);
      text(s.page + 1 + '/13  ' + f.name.toUpperCase(), 24, 28, 25, cream, 'left');
      text('BATCH  ' + efficiency(f, b) + '/' + f.goal, 776, 28, 24, mint, 'right');
      const w = Math.min(184, 758 / f.parts.length);
      f.parts.forEach((code, i) => {
        const x = 400 + (i - (f.parts.length - 1) / 2) * w,
          amount = s.stock[s.page][i],
          cap = f.lots * f.need[i],
          done = amount === cap,
          met = r[i] >= f.need[i];
        rect(x - w / 2 + 3, 54, w - 6, 163, done ? '#20554f' : '#22384e');
        rect(x - w / 2 + 3, 54, w - 6, 4, met ? mint : rail);
        robot(code, x - 34, 111, 0.84);
        text(code, x + 30, 94, 24, cream);
        text(r[i] + '/' + f.need[i], x + 30, 128, 23, met ? mint : colors[1]);
        text((done ? '✓ ' : '') + amount + '/' + cap, x, 177, 23, done ? mint : cream);
        rect(x - w / 2 + 13, 198, w - 26, 7, ink);
        rect(x - w / 2 + 13, 198, ((w - 26) * amount) / cap, 7, mint);
      });
      const seq = f.taps.map((g) => (g + cursor) % f.size);
      text(
        'HEAD ' + (seq[0] + 1) + '   CHEST ' + (seq[1] + 1) + '   BOOTS ' + (seq[2] + 1),
        400,
        246,
        24,
        dim,
      );
      rect(16, 275, 768, 81, rail);
      for (let i = 0; i < b.length; i++) {
        const x = left() + 47 + i * 94,
          j = seq.indexOf(i);
        if (j >= 0) rect(x - 44, 269, 88, 92, j === 0 ? cream : mint);
        rect(x - 41, 272, 82, 86, ink);
        rect(x - 36, 278, 72, 74, colors[b[i]]);
        text(i + 1 + '', x, 297, 24, ink);
        text(glyphs[b[i]], x, 332, 32, ink);
        if (j >= 0) text(['H', 'C', 'B'][j], x, 376, 20, j === 0 ? cream : mint);
        const parts = product(f, b, i),
          match = f.parts.includes(parts);
        if (i === cursor) rect(x - 44, 393, 88, 115, '#304b67');
        robot(parts, x, 443, 1, Math.round(flash * 5) * (i % 2 ? 1 : -1));
        text(parts, x, 495, 23, match ? mint : dim);
        if (match) rect(x - 30, 511, 60, 4, mint);
      }
      rect(20, 529, 760, 7, rail);
      rect(20, 529, 760 * Math.max(0, Math.min(1, (Date.now() - s.last) / period(s))), 7, colors[1]);
    }
    function update(msg = '', act = 0) {
      const f = job(),
        r = rates(f, belt()),
        done = grade(s, s.page),
        n = s.stock[s.page].reduce((a, b) => a + b, 0);
      if (msg) {
        notice = msg;
        until = Date.now() + 3600;
      }
      const guideLine =
        done === 3
          ? 'Perfect order. Next crew is ready.'
          : done
            ? 'Order filled. Match the batch in one turn for all three stars.'
            : s.page === 0 && !r.some(Boolean) && belt().join('') === '01100'
              ? 'Tap slot 3 once for Blue. Read each robot from head to boots.'
              : r.every((v, i) => v >= f.need[i])
                ? 'Full batch! Crank the belt or leave this crew working.'
                : 'Match each code. The upper count is output per turn, the lower count is the order total.';
      metrics(
        ['Order', n + '/' + f.goal * f.lots],
        ['Cycle', period(s) / 1000 + 's'],
        ['Bolts', s.bolts],
        ['Stars', total() + '/39'],
      );
      const status = Date.now() < until ? notice : guideLine;
      say(status);
      c.setAttribute(
        'aria-label',
        f.name +
          '. ' +
          status +
          ' Belt ' +
          belt()
            .map((a) => glyphs[a])
            .join('') +
          '. ' +
          f.parts
            .map(
              (p, i) =>
                p +
                ' ' +
                r[i] +
                '/' +
                f.need[i] +
                ' per cycle, ' +
                s.stock[s.page][i] +
                '/' +
                f.need[i] * f.lots +
                ' built',
            )
            .join('. ') +
          '. Reading slot ' +
          (cursor + 1) +
          '. ' +
          done +
          ' stars.',
      );
      motor.textContent = price(s) ? 'Motor · ' + price(s) + ' bolts' : 'Motor max';
      motor.disabled = !price(s) || price(s) > s.bolts;
      tip.disabled = efficiency(f, belt()) === f.goal;
      crank.disabled = done === 3;
      score(total(), act);
      draw();
    }
    function act(fn) {
      settle(s, Date.now());
      until = 0;
      update(fn(), 1);
    }
    function paint(i) {
      if (i >= job().size || i < 0) return;
      act(() => {
        belt()[i] = (belt()[i] + 1) % 3;
        cursor = i;
      });
    }
    function change(d) {
      act(() => {
        s.page = (s.page + d + 13) % 13;
        cursor = 0;
      });
    }
    function inspect(i) {
      if (i < 0 || i >= job().size) return;
      cursor = i;
      update(
        'Robot ' +
          (i + 1) +
          ' reads ' +
          job()
            .taps.map((d) => ((i + d) % job().size) + 1)
            .join(' → ') +
          '.',
      );
    }
    const crank = button('Crank', () =>
      act(() => {
        flash = 1;
        const n = run(s, 1);
        if (grade(s, s.page)) return;
        return n
          ? 'Delivered ' + n + '. Earned ' + n + ' bolts.'
          : 'No new deliveries. Try a different color or ask for a hint.';
      }),
    );
    const motor = button('Motor', () =>
      act(() => (upgrade(s, Date.now()) ? 'Faster motor fitted. All crews share it.' : '')),
    );
    const tip = button('Hint', () =>
      act(() => {
        const b = best(job(), belt()),
          j = b.findIndex((a, i) => a !== belt()[i]);
        if (j >= 0) {
          cursor = j;
          return 'Try ' + paints[b[j]] + ' in slot ' + (j + 1) + '.';
        }
      }),
    );
    button('Inspect →', () => inspect((cursor + 1) % job().size));
    button('Previous', () => change(-1));
    button('Next crew', () => change(1));
    hotkeys({
      ...Object.fromEntries(Array.from({ length: 8 }, (_, i) => [i + 1, () => paint(i)])),
      ArrowRight: () => inspect((cursor + 1) % job().size),
      ArrowLeft: () => inspect((cursor + job().size - 1) % job().size),
      Enter: () => paint(cursor),
      ' ': () => crank.click(),
      c: () => crank.click(),
      m: () => motor.click(),
      h: () => tip.click(),
      n: () => change(1),
      j: () => change(-1),
    });
    c.onpointerdown = (e) => {
      const [x, y] = point(e),
        i = Math.floor((x - left()) / 94);
      if (y >= 265 && y < 373) paint(i);
      if (y >= 385 && y < 521) inspect(i);
    };
    guide(
      'Top cards show the requested robots. Tap a numbered paint slot (1–8) to cycle Coral, Gold and Blue. Tap any robot below to see which slots supply its head, chest and boots. The belt wraps around. Match the upper ratios in one turn for gold, produce every type together for silver, or fill the order in stages for bronze. Crank (C) adds a free turn. The active crew also works for up to four hours away. Earn one bolt per delivery and upgrade the motor (M). H hints, J/N change crews.',
    );
    const n = settle(s, Date.now());
    update(n ? 'While away, the crew delivered ' + n + ' robots.' : '');
    let clock = 0;
    loop((dt) => {
      clock += dt;
      if (clock < 0.08) return;
      clock = 0;
      const now = Date.now(),
        prev = s.last;
      const count = settle(s, now);
      if (prev !== s.last || (until && now >= until)) {
        if (count) flash = 1;
        until = 0;
        update();
      } else draw();
      flash = Math.max(0, flash - 0.17);
    });
  }
  if (typeof module !== 'undefined')
    module.exports = {
      tinparade,
      jobs,
      run,
      settle,
      period,
      upgrade,
      price,
      product,
      grade,
      efficiency,
      rates,
      best,
    };
  else root.Cabinets.games.tinparade = tinparade;
})(globalThis);
