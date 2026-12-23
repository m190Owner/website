(function (root) {
  'use strict';
  const names = ['Pip', 'Moss', 'Jun', 'Ash'];
  const terrain = ['Ice', 'Pines', 'Hill', 'Lake'];
  const tracks = [
    ['First snow', '0123'],
    ['Black pine', '11203'],
    ['Frost line', '20031'],
    ['Lake race', '331123'],
    ['Long climb', '0220213'],
    ['Thin ice', '31010302'],
    ['Birch pass', '011223130'],
    ['Wild river', '3001323021'],
    ['Deep woods', '11123011230'],
    ['Blue hour', '032103210321'],
    ['High trail', '2202120331120'],
    ['Aurora cup', '03123100233210'],
  ].map(([name, route]) => ({ name, camp: route.length >= 7, route: Array.from(route, Number) }));
  // A lead dog steers with its specialty. The wheel dog pulls from the back.
  // Dogs who sit out recover one energy. Moving from wheel to lead earns a relay bonus.
  const start = () => ({ i: 0, camped: false, energy: [4, 4, 4, 4], wheel: -1, total: 0, points: 0 });
  function run(f, r, pair) {
    if (pair === 16) {
      if (!f.camp || !r.i || r.camped || r.i === f.route.length) return null;
      return {
        ...r,
        camped: true,
        energy: r.energy.map((e) => Math.min(4, e + 1)),
        points: -5,
        total: r.total - 5,
        wheel: -1,
      };
    }
    const a = pair >> 2,
      b = pair % 4,
      t = f.route[r.i];
    if (
      t === undefined ||
      !Number.isInteger(pair) ||
      pair < 0 ||
      pair > 15 ||
      a === b ||
      r.energy[a] < 2 ||
      !r.energy[b]
    )
      return null;
    const energy = r.energy.map((v, i) => (i === a ? v - 2 : i === b ? v - 1 : Math.min(4, v + 1)));
    const steer = a === t ? 5 : 0,
      pull = b === t ? 3 : 0,
      relay = a === r.wheel ? 3 : 0,
      fresh = Number(r.energy[b] === 4) + Number(r.energy[a] === 4);
    const points = 6 + steer + pull + relay + fresh;
    return {
      camped: r.camped,
      i: r.i + 1,
      energy,
      wheel: b,
      total: r.total + points,
      points,
      steer,
      pull,
      relay,
      fresh,
    };
  }
  function replay(f, log) {
    let r = start();
    for (const p of log) {
      const a = run(f, r, p);
      if (!a) break;
      r = a;
    }
    return r;
  }
  function options(f, r) {
    return Array.from({ length: 17 }, (_, p) => p).filter((p) => run(f, r, p));
  }
  function solve(f, r = start()) {
    const memo = new Map();
    function search(a) {
      if (a.i === f.route.length) return { value: 0, path: [] };
      const key = [a.i, a.camped, a.wheel, ...a.energy].join();
      if (memo.has(key)) return memo.get(key);
      let best = null;
      for (const p of options(f, a)) {
        const next = run(f, a, p),
          tail = search(next);
        if (tail && (!best || tail.value + next.points > best.value))
          best = { value: tail.value + next.points, path: [p, ...tail.path] };
      }
      memo.set(key, best);
      return best;
    }
    return search(r);
  }
  const golds = [58, 70, 68, 82, 95, 105, 119, 133, 142, 167, 162, 178];
  function medals(i, log) {
    const f = tracks[i],
      r = replay(f, log);
    if (r.i !== f.route.length) return 0;
    return 1 + Number(r.total >= Math.ceil(golds[i] * 0.9)) + Number(r.total >= golds[i]);
  }
  function mush(u) {
    const { s, button, hotkeys, say, guide, loop, canvas, score, metrics } = u;
    const { ctx, c, point, rect, line, dot, text } = canvas('Choose two sled dogs', 820, 470);
    const ink = '#12223c',
      white = '#fffbe6',
      gold = '#ffdb69',
      mint = '#7be2b2',
      coral = '#fd9168';
    const colors = ['#89ddff', '#80e8af', '#ffab78', '#beaaff'];
    const log = () => s.logs[s.page],
      best = () => s.best[s.page];
    let f,
      r,
      review = -1,
      message = '',
      glide = 0;
    const lead = () => s.leads[s.page],
      rear = () => s.rears[s.page];
    const choose = (a = 4, b = 4) => {
      s.leads[s.page] = a;
      s.rears[s.page] = b;
    };
    const done = () => r.i === f.route.length;
    const selected = () => (lead() < 4 && rear() < 4 ? run(f, r, lead() * 4 + rear()) : null);
    function dog(x, y, i, k) {
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(k, k);
      const fur = ['#556883', '#b9774c', '#434456', '#d18d57'][i],
        eye = i === 3 ? '#19859b' : ink;
      for (const d of [-1, 1]) {
        const a = d * 25;
        ctx.beginPath();
        ctx.moveTo(a - 17, -8);
        ctx.lineTo(a + d * 9, -44);
        ctx.lineTo(a + 17, -8);
        ctx.closePath();
        ctx.fillStyle = fur;
        ctx.fill();
        dot(a, -19, 7, '#ffad97');
      }
      dot(0, 3, 38, fur);
      for (const d of [-1, 1]) {
        dot(14 * d, 11, 21, white);
        dot(16 * d, 1, 6, eye);
        dot(15 * d, -1, 2, white);
      }
      dot(0, 12, 9, ink);
      line(-9, 22, 0, 26, ink, 3);
      line(9, 22, 0, 26, ink, 3);
      rect(-26, 34, 52, 8, colors[i]);
      dot(0, 40, 7, gold);
      ctx.restore();
    }
    function draw() {
      rect(0, 0, 820, 470, ink);
      const g = ctx.createLinearGradient(0, 0, 0, 154);
      g.addColorStop(0, '#37356e');
      g.addColorStop(1, '#9ad4dc');
      rect(0, 0, 820, 156, g);
      for (let j = 0; j < 65; j++) dot((j * 137) % 821, (j * 47) % 96, 1.8, white);
      dot(724, 55, 29, white);
      for (let j = 0; j < 19; j++) {
        const x = j * 48 - 15,
          h = 39 + ((j * 31) % 68);
        ctx.beginPath();
        ctx.moveTo(x - 65, 145);
        ctx.lineTo(x, 145 - h);
        ctx.lineTo(x + 67, 145);
        ctx.fillStyle = j % 2 ? '#49588a' : '#2c4679';
        ctx.fill();
        line(x, 145 - h, x + 20, 145 - h + (20 * h) / 67, white, 5);
      }
      rect(0, 125, 820, 31, '#c2e9f8');
      const pct = Math.max(0, r.i - glide) / f.route.length,
        x = 43 + 675 * pct;
      line(783, 78, 783, 135, ink, 5);
      rect(784, 78, 32, 21, coral);
      line(x - 30, 139, x + 24, 139, ink, 6);
      line(x + 24, 139, x + 32, 131, ink, 5);
      rect(x - 23, 117, 39, 17, coral);
      line(x + 12, 129, x + 57, 118, ink, 3);
      const pair = (review >= 0 ? best().slice(0, review) : log()).filter((p) => p < 16).at(-1);
      const a = review < 0 && lead() < 4 ? lead() : pair === undefined ? 0 : pair >> 2;
      const b = review < 0 && rear() < 4 ? rear() : pair === undefined ? 1 : pair % 4;
      dog(x + 32, 119, b, 0.48);
      dog(x + 65, 115, a, 0.55);
      rect(13, 10, 240, 43, ink);
      text(f.name, 133, 33, 25, white);
      rect(512, 10, 295, 43, ink);
      text(
        done()
          ? '★'.repeat(medals(s.page, review < 0 ? log() : best()))
          : review >= 0
            ? 'BEST RUN'
            : selected()
              ? 'Team +' + selected().points
              : 'Next · ' + terrain[f.route[r.i]],
        660,
        33,
        25,
        gold,
      );
      const width = Math.min(100, 790 / f.route.length);
      f.route.forEach((t, i) => {
        const x = 410 + width * (i - f.route.length / 2);
        rect(x + 2, 169, width - 4, 50, i < r.i ? '#34435c' : colors[t]);
        text(terrain[t].slice(0, width < 76 ? 1 : 5), x + width / 2, 195, 22, i < r.i ? '#a0bccc' : ink);
        if (i === r.i) rect(x + 2, 222, width - 4, 7, gold);
      });
      for (let i = 0; i < 4; i++) {
        const x = 107 + 202 * i,
          role = review < 0 && (lead() === i ? 'LEAD' : rear() === i ? 'WHEEL' : '');
        rect(x - 96, 242, 192, 214, role ? gold : '#334567');
        rect(x - 92, 246, 184, 206, role ? '#463957' : '#233455');
        dog(x, 296, i, 0.92);
        text(i + 1 + ' ' + names[i], x, 366, 26, white);
        text(
          role || terrain[i] + (r.wheel === i && r.energy[i] >= 2 && !done() ? ' +3' : ''),
          x,
          402,
          22,
          role ? gold : colors[i],
        );
        for (let k = 0; k < 4; k++) {
          rect(x - 78 + 40 * k, 425, 36, 15, k < r.energy[i] ? mint : ink);
          if (review < 0 && k < r.energy[i] && selected() && k >= selected().energy[i])
            rect(x - 78 + 40 * k, 425, 36, 15, coral);
        }
      }
    }
    function show(action = 0) {
      const past = review >= 0;
      r = replay(f, past ? best().slice(0, review) : log());
      if (!past && done() && (!best().length || replay(f, best()).total < r.total))
        s.best[s.page] = log().slice();
      const locked = past || done(),
        next = selected(),
        gold = golds[s.page];
      harness.forEach((b, i) => {
        b.disabled = locked || (!r.energy[i] && i !== lead());
        b.textContent = i + 1 + ' ' + names[i] + ' · ' + r.energy[i];
      });
      go.disabled = locked || !next;
      rest.disabled = locked || !run(f, r, 16);
      rest.hidden = !f.camp;
      hint.disabled = locked;
      undo.disabled = retry.disabled = past || (!log().length && lead() === 4);
      film.disabled = !best().length;
      film.textContent = past ? 'Return' : 'Best run';
      back.hidden = step.hidden = !past;
      back.disabled = review <= 0;
      step.disabled = !past || review === best().length;
      metrics(
        ['Race', s.page + 1 + '/12'],
        ['Legs', r.i + '/' + f.route.length],
        ['Pace', r.total],
        ['Gold', gold],
      );
      const status = past
        ? 'Best run · ' +
          (r.camped && r.points === -5
            ? 'Rest stop'
            : r.points
              ? 'Last leg +' + r.points
              : 'Starting line')
        : done()
          ? 'Finish! ' +
            medals(s.page, log()) +
            '/3 stars. Best pace ' +
            replay(f, best()).total +
            '. N for next.'
          : message ||
            (!options(f, r).length
              ? 'Team needs rest. Undo and pace them differently.'
              : next
                ? 'Base 6 + terrain ' +
                  (next.steer + next.pull) +
                  ' + relay ' +
                  next.relay +
                  ' + fresh ' +
                  next.fresh +
                  ' = ' +
                  next.points +
                  '. Mush!'
                : lead() === 4
                  ? 'Choose a lead for ' +
                    terrain[f.route[r.i]] +
                    ' (2 energy). ' +
                    (r.wheel >= 0 && r.energy[r.wheel] >= 2
                      ? names[r.wheel] + ' earns a relay bonus.'
                      : '')
                  : 'Choose a wheel dog (1 energy) behind ' + names[lead()] + '.');
      say(status);
      c.setAttribute(
        'aria-label',
        status +
          (done()
            ? ' Course complete'
            : ' Route left ' +
              f.route
                .slice(r.i)
                .map((t) => terrain[t])
                .join(', ')) +
          '. ' +
          names.map((n, i) => n + ' ' + terrain[i] + ' energy ' + r.energy[i]).join('. '),
      );
      draw();
      score(
        s.best.reduce((sum, row, i) => sum + medals(i, row), 0),
        action,
      );
    }
    function pick(i) {
      if (review >= 0 || done()) return;
      message = '';
      if (lead() === i) choose();
      else if (lead() === 4) {
        if (r.energy[i] < 2) message = names[i] + ' needs 2 energy to lead.';
        else choose(i);
      } else if (rear() === i) choose(lead());
      else if (r.energy[i]) choose(lead(), i);
      else message = names[i] + ' needs a break.';
      show();
    }
    function race(p) {
      if (review >= 0 || !run(f, r, p)) return;
      log().push(p);
      choose();
      message = p === 16 ? 'Rest stop. Each dog regained up to 1 energy. Pace −5.' : '';
      glide = p === 16 ? 0 : 1;
      show(1);
    }
    const harness = names.map((n, i) => button(n, () => pick(i)));
    const go = button('Mush!', () => race(lead() * 4 + rear()));
    const rest = button('Camp −5', () => race(16));
    const undo = button('Undo', () => {
      if (lead() === 4) log().pop();
      choose();
      open(0);
    });
    const retry = button('Retry', () => {
      log().length = 0;
      choose();
      open(0);
    });
    const hint = button('Coach', () => {
      const plan = solve(f, r),
        p = plan?.path[0];
      message = !plan
        ? 'No finish from here. Undo a leg.'
        : (p === 16 ? 'Camp now' : names[p >> 2] + ' leads, ' + names[p % 4] + ' pulls') +
          '. Best possible pace ' +
          (r.total + plan.value) +
          '.';
      show();
    });
    const film = button('Best run', () => {
      review = review < 0 ? 0 : -1;
      message = '';
      glide = 0;
      show();
    });
    const back = button('Back', () => {
      review--;
      glide = 0;
      show();
    });
    const step = button('Step', () => {
      glide = best()[review++] === 16 ? 0 : 1;
      show();
    });
    button('Previous', () => open(-1));
    button('Next race', () => open(1));
    function open(d) {
      s.page = (s.page + d + 12) % 12;
      f = tracks[s.page];
      review = -1;
      message = '';
      glide = 0;
      const a = replay(f, log());
      log().length = a.i + Number(a.camped);
      if (
        lead() === 4 ||
        a.energy[lead()] < 2 ||
        (rear() !== 4 && (!a.energy[rear()] || rear() === lead())) ||
        a.i === f.route.length
      )
        choose();
      show();
    }
    c.onpointerdown = (e) => {
      const [x, y] = point(e);
      if (x > 6 && x < 814 && y > 242 && y < 456) pick(Math.floor((x - 6) / 202));
    };
    hotkeys({
      1: () => pick(0),
      2: () => pick(1),
      3: () => pick(2),
      4: () => pick(3),
      Enter: () => go.click(),
      c: () => rest.click(),
      u: () => undo.click(),
      r: () => retry.click(),
      h: () => hint.click(),
      n: () => open(1),
      j: () => open(-1),
      v: () => film.click(),
      ArrowRight: () => step.click(),
      ArrowLeft: () => back.click(),
    });
    loop((dt) => {
      if (glide) {
        glide = Math.max(0, glide - dt * 2.6);
        draw();
      }
    });
    guide(
      'Tap dogs or use 1–4 for lead then wheel. Enter sends them. Lead spends two energy, wheel spends one. Resting dogs recover one. Score 6 per leg, +5 for matching the terrain in lead or +3 in wheel. Promote the previous wheel to lead for +3. Each full dog adds 1. On long races C camps once, restoring one to all for 5 pace and breaking the relay. U undoes, H coaches, V reviews, N/J change races. Finish for one star, reach 90% of gold for two and match gold for three.',
    );
    s.best.forEach((row, i) => {
      const f = tracks[i],
        a = replay(f, row);
      if (a.i !== f.route.length || row.length !== a.i + Number(a.camped)) s.best[i] = [];
    });
    open(0);
  }
  if (typeof module !== 'undefined')
    module.exports = { mush, tracks, start, run, replay, solve, medals, golds, options };
  else root.Cabinets.games.mush = mush;
})(globalThis);
