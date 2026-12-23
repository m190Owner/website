(function (root) {
  'use strict';
  const actions = ['Coast', 'Ramp up', 'Ramp down', 'Laundry', 'Reserve'];
  function start(f) {
    return {
      hour: 0,
      gen: f.gen,
      cell: f.cell,
      wash: f.wash,
      reserve: 1,
      cost: 0,
      waste: 0,
      fail: '',
      done: false,
    };
  }
  function dispatch(f, r, a) {
    if (
      r.done ||
      r.fail ||
      (a === 1 && r.gen === 4) ||
      (a === 2 && !r.gen) ||
      (a === 3 && !r.wash) ||
      (a === 4 && !r.reserve)
    )
      return null;
    const gen = r.gen + (a === 1 ? 1 : a === 2 ? -1 : 0),
      hour = r.hour + 1;
    const supply = f.wind[r.hour] + gen + (a === 4 ? 3 : 0);
    const use = f.load[r.hour] + (a === 3 ? 2 : 0);
    const net = supply - use,
      cell = Math.min(5, Math.max(0, r.cell + Math.max(-2, Math.min(2, net))));
    const waste = r.waste + Math.max(0, r.cell + net - cell);
    const wash = r.wash - (a === 3 ? 1 : 0),
      cost = r.cost + gen + (gen && !r.gen ? 2 : 0) + (a === 4 ? 6 : 0);
    const fail =
      net + Math.min(2, r.cell) < 0
        ? 'Blackout'
        : wash > f.load.length - hour
          ? 'Missed laundry'
          : hour === f.load.length && cell < f.target
            ? 'Low battery'
            : '';
    return {
      gen,
      cell,
      hour,
      waste,
      wash,
      reserve: r.reserve - (a === 4 ? 1 : 0),
      cost,
      fail,
      done: !fail && hour === f.load.length,
    };
  }
  function replay(f, row) {
    let r = start(f);
    for (const a of row) {
      const b = dispatch(f, r, a);
      if (!b) break;
      r = b;
    }
    return r;
  }
  function solve(f, r = start(f), cache = new Map()) {
    if (r.fail) return null;
    if (r.done) return { cost: 0, path: [] };
    const key = [r.hour, r.gen, r.cell, r.wash, r.reserve].join();
    if (cache.has(key)) return cache.get(key);
    let best = null;
    for (let a = 0; a < 5; a++) {
      const b = dispatch(f, r, a);
      if (!b) continue;
      const v = solve(f, b, cache);
      if (!v) continue;
      const cost = b.cost - r.cost + v.cost;
      if (!best || cost < best.cost) best = { cost, path: [a, ...v.path] };
    }
    cache.set(key, best);
    return best;
  }
  const shifts = [
    ['232420', '333444', 2, 1, 1, 1, 9],
    ['403012', '243244', 2, 1, 1, 1, 10],
    ['042220', '323324', 2, 2, 1, 1, 8],
    ['12143030', '44633233', 2, 2, 1, 1, 16],
    ['04320011', '53642566', 4, 2, 2, 4, 33],
    ['20240120', '66332523', 3, 3, 2, 2, 22],
    ['1300232412', '4563526466', 2, 3, 2, 2, 33],
    ['4031210033', '4625656536', 2, 1, 2, 1, 38],
    ['2104404213', '2433433643', 4, 3, 3, 4, 20],
    ['012144400444', '534344243254', 2, 1, 3, 2, 24],
    ['041113121002', '263262253234', 3, 2, 3, 2, 29],
    ['004113103441', '466334426555', 4, 1, 3, 2, 38],
  ].map(([w, l, cell, gen, wash, target, par], i) => ({
    wind: [...w].map(Number),
    load: [...l].map(Number),
    cell,
    gen,
    wash,
    target,
    par,
    name: [
      'First ferry',
      'Late ferry',
      'Pine inlet',
      'Dry dock',
      'Gale warning',
      'Cold front',
      'Winter lights',
      'Fog bank',
      'Sail day',
      'Market night',
      'Quiet sea',
      'Festival',
    ][i],
  }));
  function stars(f, r) {
    return r.done ? 1 + Number(r.cost <= f.par + 3) + Number(r.cost === f.par) : 0;
  }
  function islandgrid(u) {
    const { s, canvas, button, guide, metrics, score, say, hotkeys } = u;
    const { c, rect, line, dot, text, point } = canvas('Island Grid', 800, 520);
    let f,
      r,
      note = '',
      hinted = -1,
      review = -1;
    const row = () => s.logs[s.page],
      best = () => s.best[s.page];
    const ink = '#101e35',
      sky = '#89d8ff',
      lime = '#abf099',
      gold = '#ffce78',
      red = '#ff9090',
      white = '#fffbeb';
    function draw() {
      rect(0, 0, 800, 520, ink);
      rect(0, 0, 800, 138, '#304668');
      dot(684, 49, 34, gold);
      for (let i = 0; i < 21; i++) dot(i * 40, 151 + Math.cos(i) * 13, 42, '#315456');
      for (let x of [554, 626]) {
        line(x, 56, x, 130, white, 5);
        for (let i = 0; i < 3; i++) {
          let a = r.hour * 0.6 + x + (i * Math.PI * 2) / 3;
          line(x, 56, x + 35 * Math.sin(a), 56 + 35 * Math.cos(a), white, 6);
        }
        dot(x, 56, 6, ink);
      }
      for (let j = 0; j < 4; j++) {
        const x = 661 + j * 33,
          y = 89 + (j % 3) * 9;
        rect(x, y, 29, 130 - y, ink);
        rect(x - 1, y - 5, 31, 7, red);
        for (let k = 0; k < 2; k++)
          rect(x + 5 + k * 12, y + 7, 6, 10, r.fail === 'Blackout' ? '#38475a' : gold);
      }
      rect(507, 130, 293, 8, sky);
      text(s.page + 1 + '/12  ' + f.name, 20, 26, 26, white, 'left');
      text('Generator ' + r.gen + '/4   Battery ' + r.cell + '/5', 20, 69, 24, lime, 'left');
      text('Finish with ' + f.target + '   Reserve ' + r.reserve, 20, 109, 23, gold, 'left');
      const dx = 650 / f.load.length,
        history = review < 0 ? row() : best();
      for (const [i, label] of ['Hour', 'Wind', 'Demand', 'Gap', 'Action'].entries())
        text(label, 15, 162 + i * 38, 22, [white, sky, gold, white, lime][i], 'left');
      for (let i = 0; i < f.load.length; i++) {
        let x = 134 + i * dx,
          v = f.load[i] - f.wind[i];
        rect(x, 143, dx - 3, 186, i === r.hour ? '#515c75' : i < r.hour ? '#19263a' : '#243453');
        if (i === r.hour) rect(x, 142, dx - 3, 5, gold);
        for (const [j, value] of [
          i + 1,
          f.wind[i],
          f.load[i],
          v > 0 ? '+' + v : v,
          i < r.hour ? ['=', '↑', '↓', 'W', 'R'][history[i]] : '·',
        ].entries()) {
          text(
            value,
            x + dx / 2 - 2,
            162 + j * 38,
            24,
            [white, sky, gold, v > r.gen + 2 ? red : white, lime][j],
          );
        }
      }
      text(
        r.done ? 'SHIFT COMPLETE' : r.fail || 'Forecast after one hour',
        18,
        356,
        22,
        r.fail ? red : lime,
        'left',
      );
      text('Spilled ' + r.waste + '   Par ' + f.par, 780, 356, 22, white, 'right');
      for (let i = 0; i < 5; i++) {
        const x = 9 + 158 * i,
          b = dispatch(f, r, i);
        rect(x, 382, 149, 127, i === hinted ? lime : '#334867');
        rect(x + 4, 386, 141, 119, b ? '#243552' : '#17263b');
        const col = b?.fail ? red : b ? lime : '#9da6bf';
        text(i + 1 + ' ' + actions[i], x + 74, 407, 20, b ? white : col);
        if (b) {
          text('Cost +' + (b.cost - r.cost), x + 74, 445, 21, gold);
          text(
            b.fail
              ? ['Blackout', 'Late wash', 'Low cell'][
                  ['Blackout', 'Missed laundry', 'Low battery'].indexOf(b.fail)
                ]
              : 'Cell ' + b.cell,
            x + 74,
            483,
            21,
            col,
          );
        } else text('—', x + 74, 461, 27, col);
      }
    }
    function show(count = 0) {
      const starsNow = stars(f, r),
        old = replay(f, best()),
        past = review >= 0;
      if (!past && starsNow && (!old.done || r.cost < old.cost)) s.best[s.page] = row().slice();
      const grade = stars(f, replay(f, best()));
      metrics(
        ['Hours', r.hour + '/' + f.load.length],
        ['Cost', r.cost],
        ['Washes left', r.wash],
        ['Best', grade + '/3'],
      );
      for (let i = 0; i < 5; i++) buttons[i].disabled = past || !dispatch(f, r, i);
      undo.disabled = reset.disabled = past || !row().length;
      hint.disabled = past || !!r.fail || r.done;
      film.textContent = past ? 'Return' : 'Best shift';
      film.disabled = !best().length;
      next.hidden = !past;
      next.disabled = !past || review >= best().length;
      const msg = past
        ? 'Best shift · Enter steps through the schedule.'
        : r.fail
          ? r.fail + '. Undo or retry.'
          : r.done
            ? 'Power delivered! ' + starsNow + '/3 stars. N for the next shift.'
            : note ||
              (!s.page && !r.hour
                ? 'Start with Coast. The wind and generator cover the first hour.'
                : 'Gap is demand minus wind. Your generator and battery cover the rest.');
      say(msg);
      c.setAttribute(
        'aria-label',
        msg +
          ' Generator ' +
          r.gen +
          ', charge ' +
          r.cell +
          ', finish with ' +
          f.target +
          ', reserve ' +
          r.reserve +
          '. Remaining gaps ' +
          f.load
            .slice(r.hour)
            .map((v, i) => v - f.wind[r.hour + i])
            .join(', '),
      );
      draw();
      score(
        s.best.reduce((v, log, i) => v + stars(shifts[i], replay(shifts[i], log)), 0),
        count,
      );
    }
    function open(d) {
      s.page = (s.page + d + 12) % 12;
      f = shifts[s.page];
      r = replay(f, row());
      row().length = r.hour;
      note = '';
      hinted = review = -1;
      show();
    }
    const buttons = actions.map((name, i) =>
      button(name, () => {
        r = dispatch(f, r, i);
        row().push(i);
        note = '';
        hinted = -1;
        show(1);
      }),
    );
    const undo = button('Undo', () => {
        row().pop();
        open(0);
      }),
      reset = button('Retry', () => {
        row().length = 0;
        open(0);
      });
    const hint = button('Hint', () => {
      const v = solve(f, r);
      hinted = v ? v.path[0] : -1;
      note = v
        ? 'Try ' + actions[hinted] + '. Lowest possible total now is ' + (v.cost + r.cost) + '.'
        : 'No safe finish. Undo an hour or retry.';
      show();
    });
    function view(n) {
      review = n;
      hinted = -1;
      r = replay(f, best().slice(0, n));
      show();
    }
    const film = button('Best shift', () => (review >= 0 ? open(0) : view(0))),
      next = button('Step', () => view(review + 1));
    button('Previous', () => open(-1));
    button('Next shift', () => open(1));
    c.onpointerdown = (e) => {
      const [x, y] = point(e);
      if (y >= 382 && y <= 509) buttons[Math.floor((x - 9) / 158)]?.click();
    };
    hotkeys({
      ...Object.fromEntries(buttons.map((b, i) => [i + 1, () => b.click()])),
      h: () => hint.click(),
      u: () => undo.click(),
      r: () => reset.click(),
      n: () => open(1),
      j: () => open(-1),
      v: () => film.click(),
      Enter: () => next.click(),
    });
    guide(
      'One action per hour. 1 holds output, 2/3 change it by one immediately. Each unit costs 1 plus 2 to restart from zero. 4 runs one wash using 2 extra units. 5 adds 3 emergency units once for 6. Wind is free. The battery automatically stores or releases up to 2 per hour. Avoid blackouts, finish every wash and meet the final charge. Match par for three stars, within 3 for two. H hints, U undoes, R retries, V reviews with Enter and J/N change shifts.',
    );
    s.best.forEach((v, i) => {
      const a = replay(shifts[i], v);
      if (!a.done || v.length !== a.hour) s.best[i] = [];
    });
    open(0);
  }
  if (typeof module !== 'undefined')
    module.exports = { islandgrid, shifts, solve, start, replay, dispatch, stars };
  else root.Cabinets.games.islandgrid = islandgrid;
})(globalThis);
