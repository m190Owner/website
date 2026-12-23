(function (root) {
  'use strict';
  const breads = ['Roll', 'Twist', 'Boule'];
  const start = () => ({ t: 0, tray: [-1, -1, -1], score: 0, sold: 0, slip: 0, steam: 1 });
  const ready = (f, i) => Number(f.recipe[i]);
  const age = (f, q, i) => q.tray[i] - ready(f, i);
  function choices(f, q) {
    if (q.t >= f.orders.length) return [];
    const a = [];
    for (let i = 0; i < 3; i++) if (q.tray[i] < 0 && q.t + 1 < f.orders.length) a.push(i);
    if (q.tray.some((v) => v >= 0)) a.push(3);
    if (q.t + 1 < f.orders.length && q.steam && q.tray.some((v) => v >= 0)) a.push(4);
    a.push(5);
    return a;
  }
  function turn(f, q, k) {
    const rush = f.orders[q.t],
      z = { ...q, t: q.t + 1, tray: q.tray.slice(), slip: 0 };
    if (k === 3) {
      for (let i = 0; i < 3; i++) {
        if (q.tray[i] < 0) continue;
        const a = age(f, q, i);
        if (a >= 0 && a <= 1) {
          z.slip += (a === 0 ? 5 : 3) + (rush === i ? 4 : 0);
          z.sold++;
        } else z.slip--;
        z.tray[i] = -1;
      }
      if (q.tray.every((v, i) => v >= 0 && age(f, q, i) >= 0 && age(f, q, i) <= 1)) z.slip += 6;
    }
    if (k === 4) z.steam--;
    if (k === 5 && q.tray.every((v) => v < 0)) z.slip++;
    if (k < 3) z.tray[k] = 0;
    z.tray = z.tray.map((v) => (v < 0 ? v : Math.min(8, v + (k === 4 ? 2 : f.temps[q.t]))));
    if (z.t === f.orders.length) z.slip -= z.tray.filter((v) => v >= 0).length;
    z.score += z.slip;
    return z;
  }
  function replay(f, r) {
    let q = start();
    for (const k of r) {
      if (!choices(f, q).includes(k)) return null;
      q = turn(f, q, k);
    }
    return q;
  }
  function plan(f, q = start()) {
    const memo = new Map();
    function search(q) {
      if (q.t === f.orders.length) return { gain: 0, path: [] };
      const id = [q.t, q.steam, ...q.tray].join();
      if (memo.has(id)) return memo.get(id);
      let best;
      for (const k of choices(f, q)) {
        let v = turn(f, q, k),
          a = search(v),
          gain = v.slip + a.gain;
        if (!best || gain > best.gain) best = { gain, path: [k, ...a.path] };
      }
      memo.set(id, best);
      return best;
    }
    return search(q);
  }
  const shifts = [
    ['Breakfast', '00010', '11111', '234', 25],
    ['First queue', '01210020', '11111111', '234', 34],
    ['School run', '210110102', '111111111', '245', 34],
    ['Half frost', '2201102101', '1011110111', '235', 34],
    ['Lakeside', '0120210102', '1112011211', '234', 52],
    ['Old mill', '01020112011', '11101211121', '345', 51],
    ['Brunch', '111022100120', '112102111021', '246', 47],
    ['Festival', '0121210102201', '1111111101201', '244', 48],
    ['Rain dance', '20110222001210', '10101211201211', '235', 55],
    ['Market', '21000021021110', '11220111211201', '346', 53],
    ['Heatwave', '012011010212101', '122111212011221', '245', 75],
    ['Wedding', '2012022110122010', '1101120121102111', '246', 60],
  ].map(([name, v, w, recipe, target]) => ({
    name,
    orders: [...v].map(Number),
    temps: [...w].map(Number),
    recipe,
    target,
  }));
  const stars = (f, q) =>
    !q || q.t !== f.orders.length
      ? 0
      : q.score === f.target
        ? 3
        : q.score >= f.target * 0.8
          ? 2
          : q.score >= f.target * 0.5
            ? 1
            : 0;
  function allrise(u) {
    const { s, canvas, score, button, metrics, guide, say, hotkeys } = u;
    const { c, ctx, rect, text, dot, line, point } = canvas('All Rise', 796, 536);
    const ink = '#291e2d',
      wood = '#643d3d',
      toast = '#df8550',
      cream = '#fff2cc',
      gold = '#ffca66',
      mint = '#8febc0',
      pink = '#ff9691';
    const names = ['Roll', 'Twist', 'Boule', 'Serve all', 'Steam', 'Wait'];
    let f,
      q,
      note = '',
      view = -1,
      tip = -1;
    const log = () => s.logs[s.page],
      best = () => s.best[s.page];
    const over = () => q.t === f.orders.length;
    function state(i) {
      const a = age(f, q, i);
      return q.tray[i] < 0
        ? 'Empty'
        : a < 0
          ? -a + ' to go'
          : a === 0
            ? 'Perfect'
            : a === 1
              ? 'Toasty'
              : 'Burnt';
    }
    function draw() {
      rect(0, 0, 796, 536, ink);
      text(s.page + 1 + '/12  ' + f.name, 16, 27, 25, cream, 'left');
      text(
        view >= 0 ? 'Best shift' : over() ? 'Closed' : 'Beat ' + (q.t + 1) + ' of ' + f.orders.length,
        775,
        27,
        24,
        gold,
        'right',
      );
      rect(11, 53, 774, 117, '#3c303d');
      text('Order', 24, 87, 22, cream, 'left');
      text('Heat', 24, 136, 22, cream, 'left');
      const begin = Math.max(0, Math.min(q.t, f.orders.length - 10));
      for (let i = begin; i < Math.min(f.orders.length, begin + 10); i++) {
        const x = 135 + 66 * (i - begin),
          h = f.temps[i],
          col = i === q.t ? gold : i < q.t ? '#5f5463' : cream;
        rect(x - 28, 63, 56, 97, col);
        text('RTB'[f.orders[i]], x, 89, 31, ink);
        text('+' + h, x, 134, 25, h === 2 ? '#ae3f24' : h === 0 ? '#325f98' : ink);
      }
      rect(9, 181, 778, 239, wood);
      for (let i = 0; i < 3; i++) {
        const x = 140 + i * 258,
          v = q.tray[i],
          a = age(f, q, i);
        rect(x - 122, 190, 244, 220, '#35232c');
        text(i + 1 + ' ' + breads[i] + ' · ' + ready(f, i), x, 217, 24, cream);
        rect(x - 108, 246, 216, 104, '#201821');
        rect(x - 108, 337, 216, 13, '#a76948');
        if (v < 0) text('+', x, 293, 44, cream);
        else {
          const crust = a >= 2 ? '#6a392e' : a === 1 ? '#bc6638' : a === 0 ? '#f5a64a' : '#fce4af';
          ctx.save();
          ctx.translate(x, 294);
          ctx.scale(
            0.82 + 0.18 * Math.min(1, v / ready(f, i)),
            0.68 + 0.31 * Math.min(1, v / ready(f, i)),
          );
          if (i === 1) {
            for (let k = 0; k < 6; k++) {
              dot(k * 24 - 60, k % 2 ? 7 : -7, 26, crust);
              line(k * 24 - 68, k % 2 ? -5 : -19, k * 24 - 54, k % 2 ? 11 : -3, cream, 4);
            }
          } else {
            ctx.beginPath();
            ctx.ellipse(0, 0, i === 0 ? 64 : 79, i === 0 ? 34 : 40, 0, 0, Math.PI * 2);
            ctx.fillStyle = crust;
            ctx.fill();
            for (let k = -1; k <= 1; k++) {
              line(k * 29 - 9, -20, k * 29 + 9, 16, cream, 5);
              if (i === 2) line(k * 29 - 9, 16, k * 29 + 9, -20, cream, 4);
            }
          }
          ctx.restore();
        }
        const col = v < 0 ? cream : a < 0 ? gold : a > 1 ? pink : mint;
        text(state(i), x, 369, 25, col);
        for (let j = 0; j < ready(f, i); j++)
          rect(
            x - 96 + (192 * j) / ready(f, i),
            392,
            192 / ready(f, i) - 4,
            11,
            j < v ? col : '#635062',
          );
      }
      const opts = choices(f, q);
      names.forEach((name, i) => {
        const x = 10 + 130 * i,
          on = opts.includes(i) && view < 0;
        rect(x, 438, 124, 84, tip === i ? gold : on ? '#705047' : '#3e313f');
        const col = tip === i ? ink : on ? cream : '#9c858e';
        text(name, x + 62, 462, 21, col);
        const label =
          i === 3
            ? '+' + turn(f, q, 3).slip
            : i === 4
              ? 'Heat 2'
              : i === 5
                ? q.tray.every((v) => v < 0)
                  ? 'Tip +1'
                  : 'Skip'
                : 'Load';
        text(on ? label.replace('+-', '−') : '—', x + 62, 496, 21, col);
      });
    }
    function update(n = 0) {
      q = replay(f, view >= 0 ? best().slice(0, view) : log());
      const done = over(),
        opts = choices(f, q);
      if (done && view < 0 && (!best().length || replay(f, best()).score < q.score))
        s.best[s.page] = log().slice();
      const total = s.best.reduce((a, r, i) => a + stars(shifts[i], replay(shifts[i], r)), 0);
      metrics(
        ['Tips', q.score + '/' + f.target],
        ['Steam', q.steam],
        ['Best', best().length ? replay(f, best()).score : '—'],
        ['Stars', total + '/36'],
      );
      keys.forEach((b, i) => (b.disabled = view >= 0 || !opts.includes(i)));
      undo.disabled = view >= 0 || !log().length;
      hint.disabled = view >= 0 || done;
      review.disabled = !best().length;
      review.textContent = view >= 0 ? 'Resume' : 'Best shift';
      next.hidden = view < 0;
      next.disabled = view < 0 || done;
      const msg =
        view >= 0
          ? done
            ? 'Review complete. V to resume.'
            : 'Next · ' + names[best()[view]] + '. Enter to step.'
          : done
            ? stars(f, q) +
              ' of 3 stars. Sold ' +
              q.sold +
              ' loaves. ' +
              (q.score === f.target ? 'Perfect shift!' : 'Undo or retry to earn more.')
            : note ||
              (q.t
                ? 'Gold order · ' + breads[f.orders[q.t]] + '. Next heat adds ' + f.temps[q.t] + '.'
                : s.page
                  ? 'Read the gold order and check the next heat.'
                  : 'Load a loaf before the heat hits. Start with the slowest bread.');
      say(msg);
      c.setAttribute(
        'aria-label',
        f.name +
          '. ' +
          msg +
          ' ' +
          breads.map((b, i) => b + ' needs ' + ready(f, i) + ', ' + state(i)).join('. ') +
          '. Serve earns ' +
          turn(f, q, 3).slip +
          '. Upcoming orders and heat ' +
          f.orders
            .slice(q.t)
            .map((v, i) => breads[v] + ' ' + f.temps[i + q.t])
            .join(', '),
      );
      draw();
      score(total, n);
    }
    function open(d) {
      view = tip = -1;
      note = '';
      s.page = (s.page + 12 + d) % 12;
      f = shifts[s.page];
      update();
    }
    function take(k) {
      if (view >= 0 || !choices(f, q).includes(k)) return;
      const z = turn(f, q, k);
      tip = -1;
      note =
        k === 3
          ? 'Sold ' + (z.sold - q.sold) + ' for ' + z.slip + ' tips.'
          : k === 4
            ? 'Steam heats every loaf by 2.'
            : k === 5
              ? z.slip
                ? 'Counter service earned one tip.'
                : 'Waiting for the next order.'
              : breads[k] +
                ' in. ' +
                (f.temps[q.t] ? 'Oven added ' + f.temps[q.t] + ' heat.' : 'Cold beat. No heat added.');
      log().push(k);
      update(1);
    }
    const map = {};
    const keys = names.map((name, k) => {
      map[k + 1] = () => take(k);
      return button(name, () => take(k));
    });
    const undo = button('Undo', () => {
      log().pop();
      open(0);
    });
    const hint = button('Hint', () => {
      const a = plan(f, q);
      tip = a.path[0];
      note =
        'Try ' + names[tip] + '. Best possible finish from here is ' + (q.score + a.gain) + ' tips.';
      update();
    });
    const review = button('Best shift', () => {
      if (view >= 0) return open(0);
      tip = -1;
      view = 0;
      update();
    });
    const next = button('Next beat', () => {
      view++;
      update();
    });
    const retry = button('Retry', () => {
      s.logs[s.page] = [];
      open(0);
    });
    button('Previous', () => open(-1));
    button('Next shift', () => open(1));
    hotkeys({
      ...map,
      h: () => hint.click(),
      r: () => retry.click(),
      v: () => review.click(),
      Enter: () => (view < 0 ? take(3) : next.click()),
      u: () => undo.click(),
      j: () => open(-1),
      n: () => open(1),
    });
    c.onpointerdown = (e) => {
      const [x, y] = point(e);
      if (x >= 10 && x < 786 && y >= 438 && y <= 522) take(Math.floor((x - 10) / 130));
      if (x >= 11 && x < 785 && y >= 181 && y <= 420) take(Math.floor((x - 11) / 258));
    };
    guide(
      'Read the gold column first. Load Roll, Twist or Boule (1–3), then the printed heat reaches all loaves. Steam (5) replaces one heat with +2. Wait (6) earns 1 if empty. Serve all (4) before heating. Perfect earns 5, one heat over earns 3. Add 4 for matching the current order and 6 for a full tray of good loaves. Each raw, burnt or unsold loaf costs 1. Earn stars at 50%, 80% and the maximum. H hints, U undoes, R retries, V reviews, J/N switch shifts.',
    );
    shifts.forEach((g, i) => {
      if (!replay(g, s.logs[i])) s.logs[i] = [];
      if (replay(g, s.best[i])?.t !== g.orders.length) s.best[i] = [];
    });
    open(0);
  }
  if (typeof module !== 'undefined')
    module.exports = { allrise, shifts, plan, replay, choices, turn, start, stars };
  else root.Cabinets.games.allrise = allrise;
})(globalThis);
