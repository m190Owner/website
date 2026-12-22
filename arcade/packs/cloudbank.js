(function (root) {
  'use strict';
  const kinds = ['Water', 'Mist', 'Rain', 'Snow', 'Storm'];
  const jobs = [
    ['Moss garden', [2, 1, 0, 0, 0], 4, 'Moss carpets the old terrace.'],
    ['Willow pond', [7, 0, 1, 0, 0], 6, 'Frogs return to the pond.'],
    ['Tea slopes', [0, 6, 2, 0, 0], 9, 'A tea house opens on the slope.'],
    ['Ice cellar', [0, 0, 2, 2, 0], 12, 'The catch stays fresh until market day.'],
    ['Night tram', [0, 2, 0, 1, 1], 18, 'The electric tram climbs the ridge.'],
    ['Small orchard', [18, 7, 9, 0, 0], 20, 'Rows of apricot trees blossom.'],
    ['Heron reserve', [30, 22, 7, 0, 0], 25, 'Herons make nests among the reeds.'],
    ['Skaters’ lake', [8, 8, 3, 12, 0], 30, 'The village sharpens its skates.'],
    ['Radio mast', [4, 0, 8, 1, 6], 36, 'A radio picks up voices from home.'],
    ['Spring fair', [25, 18, 18, 4, 4], 45, 'Lanterns swing over the spring fair.'],
    ['Fog forest', [45, 66, 15, 0, 0], 50, 'A cloud forest grows above the mist.'],
    ['Snow railway', [0, 10, 24, 36, 8], 65, 'A snowplow clears the mountain pass.'],
    ['Harbor lights', [24, 30, 45, 8, 26], 80, 'The harbor lights reach the outer islands.'],
    ['Hanging farms', [115, 85, 60, 34, 12], 95, 'Crops spill over the cliffs.'],
    ['The observatory', [20, 60, 70, 82, 40], 125, 'The observatory sees a new comet.'],
    ['Floating city', [180, 150, 120, 90, 75], 200, 'The island takes flight above a new sea.'],
  ].map(([name, needs, pay, story]) => ({ name, needs, pay, story }));
  // A five-second tick moves material through each chamber once. Work from
  // high to low altitude so a unit never moves through two stages at once.
  const recipes = [
    [],
    [[0, 2]],
    [[1, 2]],
    [[2, 2]],
    [
      [2, 1],
      [3, 1],
    ],
  ];
  const season = [
    'Sun',
    'Sun',
    'Breeze',
    'Rain',
    'Rain',
    'Frost',
    'Frost',
    'Breeze',
    'Storm',
    'Storm',
    'Rain',
    'Breeze',
  ];
  const labels = ['Closed', 'Open', 'Fast'],
    floors = [0, 2, 10, 30, 80];
  const limit = (s) => 30 * 2 ** s.tank;
  function cost(s, n) {
    const level = n ? s.motor : s.tank;
    return (n ? [8, 18, 42, 100] : [6, 16, 35, 80])[level];
  }
  function buy(s, n) {
    const price = cost(s, n);
    if (price === undefined || s.coins < price) return false;
    s.coins -= price;
    if (n) s.motor++;
    else s.tank++;
    return true;
  }
  function keep(s, j) {
    return s.reserve[j] === 5 ? (s.done[s.page] ? 0 : jobs[s.page].needs[j]) : floors[s.reserve[j]];
  }
  function plan(s) {
    const needs = jobs[s.page].needs;
    for (let i = 0; i < 4; i++) {
      s.reserve[i] = 5;
      s.valves[i] = needs.slice(i + 1).some((v, j) => v > s.stock[i + j + 1]) ? 2 : 0;
    }
  }
  function run(s) {
    const weather = season[s.tick % 12],
      cap = limit(s),
      old = s.stock.slice();
    const focus = ['Sun', 'Breeze', 'Rain', 'Frost', 'Storm'].indexOf(weather);
    for (let i = 4; i > 0; i--) {
      const draw = s.valves[i - 1];
      if (!draw) continue;
      const speed = (draw === 2 ? 2 : 1) * (1 + s.motor) + Number(focus === i) * (2 + s.motor);
      const amount = Math.min(
        speed,
        cap - s.stock[i],
        ...recipes[i].map(([j, n]) => Math.max(0, Math.floor((s.stock[j] - keep(s, j)) / n))),
      );
      for (const [j, n] of recipes[i]) s.stock[j] -= n * amount;
      s.stock[i] += amount;
    }
    s.stock[0] = Math.min(cap, s.stock[0] + (2 + s.motor * 2) * (focus === 0 ? 3 : 1));
    s.tick = (s.tick + 1) % 12;
    s.battery = Math.min(6, s.battery + 1);
    return s.stock.map((n, i) => n - old[i]);
  }
  function settle(s, now) {
    if (now <= s.last) return 0;
    const elapsed = now - s.last,
      n = Math.min(8640, Math.floor(elapsed / 5000));
    if (!n) return 0;
    s.last = now - (elapsed % 5000);
    for (let j = 0; j < n; j++) {
      run(s);
      if (s.auto && can(s)) deliver(s);
    }
    return n;
  }
  function can(s, i = s.page) {
    return !s.done[i] && jobs[i].needs.every((n, j) => s.stock[j] >= n);
  }
  function deliver(s) {
    if (!can(s)) return false;
    const job = jobs[s.page];
    job.needs.forEach((v, i) => (s.stock[i] -= v));
    s.done[s.page] = 1;
    s.coins = Math.min(820, s.coins + job.pay);
    return true;
  }
  const count = (s) => s.done.reduce((a, b) => a + b, 0);
  function pump(s) {
    if (s.battery < 1 || s.stock[0] === limit(s)) return false;
    s.battery--;
    s.stock[0] = Math.min(limit(s), s.stock[0] + 4 + s.motor * 3);
    return true;
  }
  function pulse(s, i) {
    if (!i) return pump(s);
    if (!recipes[i] || !s.battery || s.stock[i] >= limit(s)) return false;
    const units = Math.min(
      1 + s.motor,
      limit(s) - s.stock[i],
      ...recipes[i].map(([j, n]) => Math.max(0, Math.floor((s.stock[j] - keep(s, j)) / n))),
    );
    if (!units) return false;
    for (const [j, n] of recipes[i]) s.stock[j] -= units * n;
    s.stock[i] += units;
    s.battery--;
    return true;
  }
  function forecast(s) {
    const next = { ...s, stock: s.stock.slice(), done: s.done.slice() };
    settle(next, next.last + 5000);
    return next.stock.map((n, i) => n - s.stock[i]);
  }
  function cloudbank(u) {
    const { s, canvas, metrics, guide, say, button, hotkeys, loop, score } = u;
    const { c, point, text, dot, rect, line, bg, ctx } = canvas(
      'Mountain weather station. Select a tank or its valve and manage weather for the valley.',
      760,
      620,
    );
    const ink = '#17253d',
      white = '#fff9dc',
      yellow = '#ffce66',
      mint = '#99ffce',
      pink = '#ff958e',
      colors = ['#63deff', '#cacfe9', '#739eff', '#fbffff', '#d4a3fc'];
    const x = (i) => 80 + i * 150;
    let clock = 0,
      delta,
      toast = '',
      life = 0,
      time = 0,
      view = false;
    function icon(i, a, b, k = 1) {
      ctx.save();
      ctx.translate(a, b);
      ctx.scale(k, k);
      const col = colors[i];
      if (i === 0) {
        dot(0, 4, 18, col);
        line(0, -17, 0, 0, col, 15);
        dot(-6, 1, 5, white);
      } else {
        dot(-17, -5, 12, col);
        dot(-2, -13, 16, col);
        dot(15, -5, 13, col);
        rect(-18, -6, 36, 12, col);
        if (i === 1)
          for (let j = 0; j < 2; j++) line(-20 + j * 8, 12 + j * 8, 12 + j * 8, 12 + j * 8, col, 4);
        if (i === 2) for (let j = -1; j <= 1; j++) line(j * 14, 12, j * 14 - 5, 23, col, 5);
        if (i === 3)
          for (let j = -1; j <= 1; j++) {
            line(j * 17, 11, j * 17, 24, col, 3);
            line(j * 17 - 6, 17, j * 17 + 6, 17, col, 3);
          }
        if (i === 4) {
          line(5, 1, -6, 14, yellow, 6);
          line(-6, 14, 7, 14, yellow, 6);
          line(7, 14, -3, 28, yellow, 6);
        }
      }
      ctx.restore();
    }
    function landscape() {
      const level = count(s),
        day = s.tick < 6;
      bg(day ? '#33668a' : '#29264c');
      dot(650, 61, 41, day ? yellow : white);
      if (!day) dot(666, 49, 37, '#29264c');
      for (let i = 0; i < 4; i++) {
        const a = ((i * 213 + time * 6) % 880) - 60;
        icon(1, a, 50 - (i % 2) * 14, 1.15);
      }
      for (let i = 0; i < 10; i++) {
        const a = i * 86 + 8,
          h = 120 + Math.sin(i * 31) * 36;
        ctx.beginPath();
        ctx.moveTo(a - 115, 197);
        ctx.lineTo(a, h - 40);
        ctx.lineTo(a + 110, 197);
        ctx.fillStyle = i % 2 ? '#346260' : '#438b78';
        ctx.fill();
      }
      rect(0, 172, 760, 20, '#307377');
      for (let i = 0; i < 16; i++) {
        const a = 20 + 48 * i,
          h = 174 - (i % 3) * 12;
        if (!s.done[i]) {
          dot(a, h, 4, '#82ab95');
          continue;
        }
        if ([0, 1, 5, 6, 10].includes(i)) {
          rect(a - 5, h - 32, 10, 38, '#533949');
          dot(a, h - 35, 19, i === 5 ? pink : mint);
          dot(a - 8, h - 44, 10, '#9fd85b');
        } else if (i === 8 || i === 14) {
          line(a, h, a, h - 58, white, 5);
          dot(a, h - 62, 9, pink);
          for (let j = 0; j < 3; j++) line(a - 14, h - 34 + j * 9, a + 14, h - 34 + j * 9, yellow, 3);
        } else {
          rect(a - 18, h - 36, 36, 40, i % 2 ? white : '#ffa885');
          rect(a - 11, h - 25, 9, 12, ink);
          rect(a + 3, h - 18, 10, 22, ink);
          ctx.beginPath();
          ctx.moveTo(a - 23, h - 35);
          ctx.lineTo(a, h - 54);
          ctx.lineTo(a + 23, h - 35);
          ctx.fillStyle = '#9d4258';
          ctx.fill();
        }
      }
      rect(12, 10, 350, 42, ink);
      text('Valley  ' + level + ' / 16', 30, 31, 24, white, 'left');
      if (view) {
        rect(0, 192, 760, 428, ink);
        text('VALLEY JOURNAL', 380, 223, 26, yellow);
        for (const [i, job] of jobs.entries()) {
          const a = (i % 2) * 368 + 18,
            b = 247 + Math.floor(i / 2) * 45;
          rect(a, b, 356, 40, i === s.page ? '#577584' : '#25384f');
          text((s.done[i] ? '✓ ' : '') + job.name, a + 12, b + 21, 23, s.done[i] ? mint : white, 'left');
        }
      }
    }
    function draw() {
      landscape();
      if (view) return;
      const job = jobs[s.page],
        cap = limit(s);
      rect(0, 192, 760, 428, ink);
      rect(12, 61, 350, 48, ink);
      text(
        season[s.tick] + ' → ' + season[(s.tick + 1) % 12],
        30,
        85,
        23,
        colors[['Sun', 'Breeze', 'Rain', 'Frost', 'Storm'].indexOf(season[s.tick])],
        'left',
      );
      text(job.name, 16, 219, 26, yellow, 'left');
      text(
        s.done[s.page] ? '✓ Built' : (s.auto ? 'Auto · ' : '') + '+' + job.pay + ' coins',
        744,
        219,
        23,
        s.done[s.page] ? mint : white,
        'right',
      );
      for (let i = 0; i < 5; i++) {
        const a = x(i),
          v = s.stock[i],
          need = job.needs[i],
          col = colors[i],
          selected = s.selected === i;
        rect(a - 70, 250, 140, 288, selected ? yellow : '#41556b');
        rect(a - 66, 254, 132, 280, '#263a57');
        icon(i, a, 291, 0.95);
        text(kinds[i], a, 336, 25, col);
        text(v, a, 374, 32, white);
        text(
          s.done[s.page] ? '✓' : need ? 'of ' + need : 'spare',
          a,
          405,
          22,
          need > cap ? pink : v >= need ? mint : white,
        );
        rect(a - 53, 430, 106, 10, ink);
        rect(a - 53, 430, (106 * v) / cap, 10, col);
        text((delta[i] > 0 ? '+' : '') + delta[i], a, 461, 23, delta[i] < 0 ? pink : mint);
        rect(a - 60, 485, 120, 38, i && s.valves[i - 1] === 0 ? ink : '#415970');
        text(i ? labels[s.valves[i - 1]] : 'Source', a, 504, 22, white);
      }
      const p = s.selected,
        recipe = p ? recipes[p].map(([i, n]) => n + ' ' + kinds[i]).join(' + ') : 'Spring';
      text(recipe + ' → ' + kinds[p], 17, 569, 22, white, 'left');
      text(
        p === 4 ? 'Final tank' : 'Keep ' + keep(s, p) + (s.reserve[p] === 5 ? ' ★' : ''),
        744,
        569,
        22,
        mint,
        'right',
      );
      rect(15, 598, 730, 8, '#53667f');
      rect(15, 598, 730 * Math.min(1, Math.max(0, (Date.now() - s.last) / 5000)), 8, yellow);
    }
    function refresh(note = '', act = 0) {
      if (note) {
        toast = note;
        life = 5;
      }
      delta = forecast(s);
      const p = s.selected,
        job = jobs[s.page],
        paid = s.done[s.page];
      metrics(
        ['Project', s.page + 1 + ' / 16'],
        ['Coins', s.coins],
        ['Battery', s.battery + ' / 6'],
        ['Tank cap', limit(s)],
      );
      score(count(s), act);
      valve.disabled = p === 0;
      valve.textContent = p ? 'Flow · ' + labels[s.valves[p - 1]] : 'Source';
      reserve.disabled = p === 4;
      reserve.textContent =
        p === 4 ? 'No reserve' : 'Keep · ' + (s.reserve[p] === 5 ? 'Project' : keep(s, p));
      boost.textContent = 'Boost ' + kinds[p];
      boost.disabled = !s.battery || s.stock[p] >= limit(s);
      sell.disabled = !can(s);
      sell.textContent = paid ? 'Built' : 'Build';
      tune.disabled = !!paid;
      auto.textContent = s.auto ? 'Auto build ✓' : 'Auto build';
      book.textContent = view ? 'Station' : 'Journal';
      for (const [i, b] of upgrades.entries()) {
        const n = cost(s, i);
        b.textContent = (i ? 'Motor' : 'Tanks') + (n ? ' · ' + n : ' · Max');
        b.disabled = !n || s.coins < n;
      }
      const need = job.needs.some((n) => n > limit(s));
      const held = job.needs.some(
        (n, i) =>
          i < 4 &&
          keep(s, i) + 2 > limit(s) &&
          job.needs.slice(i + 1).some((m, j) => m > s.stock[i + 1 + j]),
      );
      const msg = view
        ? 'Select a project to visit its station.'
        : paid
          ? job.story +
            (count(s) === 16 ? ' All sixteen projects are complete.' : ' Choose another project.')
          : need
            ? 'Upgrade your tanks to store enough for this project.'
            : held
              ? 'A reserve leaves too little room to produce more. Lower Keep or upgrade your tanks.'
              : can(s)
                ? 'Ready! Build ' + job.name + ' for ' + job.pay + ' coins.'
                : 'Plan opens a route for this project. Tap a tank to adjust it or boost production.';
      say(life > 0 ? toast : msg);
      c.setAttribute(
        'aria-label',
        job.name +
          '. ' +
          kinds
            .map((v, i) => v + ' ' + s.stock[i] + ' of ' + job.needs[i] + ', change ' + delta[i])
            .join('. ') +
          '. Selected ' +
          kinds[p],
      );
      draw();
    }
    function update(fn) {
      settle(s, Date.now());
      life = 0;
      const result = fn();
      refresh(result, 1);
    }
    function choose(n) {
      s.selected = n;
      life = 0;
      view = false;
      refresh();
    }
    function visit(i) {
      settle(s, Date.now());
      s.page = i;
      life = 0;
      view = false;
      refresh();
    }
    const prev = button('‹ Tank', () => choose((s.selected + 4) % 5));
    const next = button('Tank ›', () => choose((s.selected + 1) % 5)),
      valve = button('Flow', () =>
        update(() => {
          const i = s.selected - 1;
          s.valves[i] = (s.valves[i] + 1) % 3;
          return kinds[i + 1] + ' flow ' + labels[s.valves[i]] + '.';
        }),
      ),
      reserve = button('Keep', () =>
        update(() => {
          const i = s.selected;
          s.reserve[i] = (s.reserve[i] + 1) % 6;
          return 'Protected ' + keep(s, i) + ' ' + kinds[i] + '.';
        }),
      ),
      boost = button('Boost', () =>
        update(() =>
          pulse(s, s.selected)
            ? 'Boost used one charge.'
            : 'No spare ingredients. Check the protected amounts.',
        ),
      ),
      tune = button('Plan', () =>
        update(() => {
          if (s.done[s.page]) return;
          plan(s);
          return 'Flow planned. ★ reserves follow the selected project.';
        }),
      ),
      sell = button('Build', () => update(() => (deliver(s) ? jobs[s.page].story : ''))),
      auto = button('Auto build', () =>
        update(() => {
          s.auto = !s.auto;
          return s.auto
            ? 'The selected project will build on the next tick when ready.'
            : 'Manual building.';
        }),
      ),
      upgrades = ['Tanks', 'Motor'].map((v, i) =>
        button(v, () => update(() => (buy(s, i) ? v + ' upgraded.' : ''))),
      ),
      book = button('Journal', () => {
        view = !view;
        life = 0;
        refresh();
      });
    button('Previous', () => visit((s.page + 15) % 16));
    button('Next project', () => visit((s.page + 1) % 16));
    c.onpointerdown = (e) => {
      const [a, b] = point(e);
      if (view) {
        if (b >= 247 && b < 607) visit(Math.floor((b - 247) / 45) * 2 + Number(a >= 380));
        return;
      }
      if (b < 250 || b > 538) return;
      choose(Math.max(0, Math.min(4, Math.floor((a - 5) / 150))));
      if (b >= 480) valve.click();
    };
    hotkeys({
      1: () => choose(0),
      2: () => choose(1),
      3: () => choose(2),
      4: () => choose(3),
      5: () => choose(4),
      f: () => valve.click(),
      r: () => reserve.click(),
      b: () => boost.click(),
      p: () => tune.click(),
      g: () => sell.click(),
      j: () => book.click(),
      ArrowRight: () => next.click(),
      ArrowLeft: () => prev.click(),
    });
    guide(
      'Every five seconds the spring fills and each chamber uses the ingredients shown. Numbers below the bars predict the next change. Matching weather boosts its tank. Choose 1–5, then F to set flow, R to protect stock, or B for a battery boost. Plan sets fast flow and protects project supplies. Build with G or turn on Auto build for the selected project. Motor raises output. The station runs for up to twelve hours away.',
    );
    const ticks = settle(s, Date.now());
    refresh(ticks ? 'Your station ran ' + ticks + ' production cycles while away.' : '');
    loop((dt) => {
      clock += dt;
      time += dt;
      if (clock < 0.1) return;
      const expired = life > 0 && life <= clock;
      life = Math.max(0, life - clock);
      clock = 0;
      const was = s.done[s.page],
        n = settle(s, Date.now());
      if (n || expired) refresh(!was && s.done[s.page] ? jobs[s.page].story : '');
      else draw();
    });
  }
  if (typeof module !== 'undefined')
    module.exports = {
      cloudbank,
      settle,
      run,
      forecast,
      plan,
      keep,
      limit,
      can,
      buy,
      deliver,
      recipes,
      jobs,
      cost,
      pulse,
      count,
    };
  else root.Cabinets.games.cloudbank = cloudbank;
})(globalThis);
