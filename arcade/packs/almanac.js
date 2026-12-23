(function (root) {
  'use strict';
  const flowers = ['Poppy', 'Iris', 'Daisy', 'Mint'],
    letters = 'PIDM';
  const gold = '#ffdc79',
    cream = '#fff8df',
    ink = '#122b3b',
    colors = ['#ff897d', '#ae99ff', '#ffdf71', '#79ecb8'];
  const periods = ['Sunrise', 'Noon', 'Dusk', 'Moonrise'];
  const gates = [
    [0, 1],
    [1, 2],
    [2, 5],
    [5, 8],
    [6, 4],
    [4, 2],
    [8, 7],
    [0, 7],
    [4, 2],
    [8, 2],
    [3, 8],
    [1, 4],
    [2, 6],
    [3, 4],
    [5, 0],
    [6, 0],
  ];
  const butterflies = [
    ['Rose tip', 0, 'PP', 1, 'Two poppies bring a speck of morning light.'],
    ['Honey dot', 1, 'PD', 2, 'Its honey-colored wings open like a book.'],
    ['Blue dusk', 2, 'DI', 2, 'The last sun paints a violet border.'],
    ['Peppermint', 3, 'IM', 2, 'Moonlight catches on a pair of green tails.'],
    ['Little lantern', 1, 'PDP', 3, 'It carries two points of light across the beds.'],
    ['Lilac ring', 0, 'IIM', 3, 'In the dew its rings turn silver.'],
    ['Sun tile', 1, 'DMDI', 4, 'Yellow scales scatter like loose tiles.'],
    ['Bramble kite', 2, 'PIMP', 4, 'Watch the long tips drift like a kite.'],
    ['Lime lace', 3, 'MDDMI', 5, 'Tiny windows shine through its wings.'],
    ['Amber fan', 0, 'DPPDI', 5, 'The flowers bend beneath its heavy fan.'],
    ['Orchid owl', 3, 'IPMIPD', 6, 'Two false eyes peer out of the darkness.'],
    ['Melon sail', 1, 'PMDMIP', 7, 'It sails up the warm wall at midday.'],
    ['Opal arrow', 2, 'DMMPIDI', 8, 'Its colors turn as it changes direction.'],
    ['Copper veil', 0, 'PDIIMDPP', 9, 'A copper haze follows each wingbeat.'],
    ['Glass tiger', 2, 'IDPMMDIP', 11, 'Its stripes vanish against the evening sky.'],
    ['Queen of May', 3, 'MIDPPDMII', 14, 'The garden is quiet as the queen touches down.'],
  ].map(([name, period, pattern, need, note], i) => ({
    start: gates[i][0],
    end: gates[i][1],
    name,
    period,
    pattern,
    need,
    note,
  }));
  const near = Array.from({ length: 9 }, (_, i) =>
    [i - 3, i + 3, i - 1, i + 1].filter((j) => j >= 0 && j < 9 && Math.abs((j % 3) - (i % 3)) <= 1),
  );
  const phase = (s) => Math.floor(s.tick / 6);
  const mature = (s, i) => s.age[i] === 12;
  function trail(s, b, onlyGrown = true) {
    let best = [];
    function walk(path, allowed) {
      for (const i of allowed) {
        if (
          (path.length === b.pattern.length - 1) !== (i === b.end) ||
          path.includes(i) ||
          letters[s.beds[i]] !== b.pattern[path.length] ||
          (onlyGrown && !mature(s, i))
        )
          continue;
        const next = [...path, i];
        if (next.length > best.length) best = next;
        if (next.length === b.pattern.length) return true;
        if (walk(next, near[i])) return true;
      }
      return false;
    }
    walk([], [b.start]);
    return best;
  }
  function water(s, i) {
    if (!s.drops || mature(s, i)) return false;
    s.drops--;
    s.age[i] = Math.min(12, s.age[i] + 4);
    return true;
  }
  function plant(s, i, v) {
    if (s.beds[i] === v) return false;
    s.beds[i] = v;
    s.age[i] = 0;
    return true;
  }
  function swap(s, i, j) {
    if (i === j) return false;
    for (const a of [s.beds, s.age]) [a[i], a[j]] = [a[j], a[i]];
    return true;
  }
  function cycle(s) {
    s.age = s.age.map((v) => Math.min(12, v + 1 + s.glass));
    s.drops = Math.min(9, s.drops + 1);
    let pollen = 0;
    for (const [i, b] of butterflies.entries()) {
      if (b.period !== phase(s) || trail(s, b).length !== b.pattern.length) continue;
      pollen += b.pattern.length;
      s.visits[i] = Math.min(b.need, s.visits[i] + 1);
    }
    s.pollen = Math.min(9999, s.pollen + pollen);
    s.tick = (s.tick + 1) % 24;
  }
  function settle(s, now) {
    const elapsed = now - s.last;
    if (elapsed < 5000) return 0;
    const turns = Math.min(8640, Math.floor(elapsed / 5000));
    s.last = now - (elapsed % 5000);
    for (let i = 0; i < turns; i++) cycle(s);
    return turns;
  }
  const price = (s) => [20, 80, 200][s.glass];
  function upgrade(s) {
    if (s.glass >= 3 || s.pollen < price(s)) return false;
    s.pollen -= price(s);
    s.glass++;
    return true;
  }
  function ring(s) {
    if (s.pollen < 6 || phase(s) === butterflies[s.page].period) return false;
    s.pollen -= 6;
    s.tick = butterflies[s.page].period * 6;
    return true;
  }
  const count = (s) => butterflies.filter((b, i) => s.visits[i] === b.need).length;
  function almanac(u) {
    const { s, canvas, button, score, metrics, say, hotkeys, loop, guide } = u;
    const { c, rect, dot, line, text, point, ctx } = canvas(
      'Nine flower beds and butterfly journal',
      810,
      518,
    );
    let selected = 0,
      moving = -1,
      album = false,
      seconds = 0,
      clock = 0,
      message = '',
      life = 0,
      grown = [],
      path = [];
    const center = (i) => [90 + (i % 3) * 146, 144 + Math.floor(i / 3) * 144];
    function butterfly(i, x, y, k, open) {
      const pat = butterflies[i].pattern;
      const color = (j) => (open ? colors[letters.indexOf(pat[j % pat.length])] : '#4a6475');
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(k, k);
      for (const sign of [-1, 1]) {
        ctx.save();
        ctx.scale(sign * (0.91 + 0.09 * Math.cos(4 * seconds)), 1);
        if (i % 2) line(12, 10, 29, 43, ink, 5);
        for (const [a, b, r, h, angle, col] of [
          [22, 12, 17, 17 + (i % 3), 0.35, color(1)],
          [24, -13, 26, 15 + (i % 5), -0.68, color(0)],
        ]) {
          ctx.beginPath();
          ctx.ellipse(a, b, r, h, angle, 0, Math.PI * 2);
          ctx.fillStyle = col;
          ctx.fill();
        }
        if (open) {
          for (let j = 0; j <= i % 4; j++) dot(16 + j * 6, -21 + j * 4, 3, cream);
          dot(25, 16, 8, ink);
          dot(25, 16, 4, color(2));
          dot(31, -15, 6, ink);
          dot(31, -15, 3, gold);
        }
        line(0, -10, 8, -27, cream, 2);
        dot(8, -27, 2, gold);
        ctx.restore();
      }
      line(0, -12, 0, 17, ink, 6);
      dot(0, -12, 5, cream);
      ctx.restore();
    }
    function draw() {
      const phaseId = phase(s),
        sky = ['#875776', '#307887', '#674075', '#202f57'][phaseId];
      rect(0, 0, 810, 518, sky);
      for (let j = 0; j < 58; j++) dot((j * 113) % 808, (j * 181) % 516, 1 + (j % 2), cream + '77');
      if (album) {
        c.setAttribute(
          'aria-label',
          butterflies.map((b, i) => b.name + ' ' + s.visits[i] + '/' + b.need).join(', '),
        );
        butterflies.forEach((b, i) => {
          const x = 8 + (i % 4) * 200,
            y = 9 + Math.floor(i / 4) * 126;
          rect(x, y, 193, 120, i === s.page ? gold : ink);
          rect(x + 3, y + 3, 187, 114, ink);
          const seen = s.visits[i] === b.need;
          butterfly(i, x + 96, y + 47, 0.99, seen);
          text(b.name, x + 96, y + 98, 21, seen ? cream : '#abbdcd');
        });
        return;
      }
      text(periods[phaseId], 21, 38, 31, cream, 'left');
      for (let j = 0; j < 6; j++) dot(240 + j * 36, 36, 10, j < s.tick % 6 ? '#15293d' : gold);
      const b = butterflies[s.page],
        found = s.visits[s.page] === b.need;
      for (let i = 0; i < 9; i++) {
        const [x, y] = center(i),
          v = s.beds[i],
          color = colors[v];
        rect(x - 69, y - 69, 138, 138, i === moving ? '#ff8e8d' : i === selected ? gold : '#163541');
        rect(x - 63, y - 63, 126, 126, '#284c48');
        line(x, y + 32, x, y - 6, '#b8ea8d', 6);
        dot(x - 10, y + 17, 9, '#79b980');
        dot(x + 11, y + 10, 9, '#99dc8b');
        const wide = 4 + s.age[i] * 1.35;
        for (let j = 0; j < 5 + v; j++) {
          const angle = (j * Math.PI * 2) / (5 + v);
          dot(x + wide * Math.cos(angle), y - 11 + wide * Math.sin(angle), wide * 0.78, color);
        }
        dot(x, y - 11, 16, ink);
        text(letters[v], x, y - 10, 27, cream);
        if (i === b.start || i === b.end) rect(x - 61, y + 5, 33, 36, i === b.start ? gold : colors[3]);
        text(i + 1, x - 45, y + 24, 29, i === b.start || i === b.end ? ink : cream);
        rect(x - 49, y + 45, 98, 7, ink);
        rect(x - 49, y + 45, (98 * s.age[i]) / 12, 7, mature(s, i) ? colors[3] : gold);
      }
      path.forEach((i, j) => {
        const [x, y] = center(i),
          [a, b] = center(path[j - 1] ?? i);
        if (j) {
          line(a + 38, b - 38, x + 38, y - 38, ink, 8);
          line(a + 38, b - 38, x + 38, y - 38, gold, 4);
        }
      });
      path.forEach((i, j) => {
        const [x, y] = center(i);
        dot(x + 38, y - 38, 16, mature(s, i) ? gold : cream);
        text(j + 1, x + 38, y - 37, 26, ink);
      });
      rect(466, 12, 330, 493, ink);
      text('FIELD NOTE ' + (s.page + 1), 631, 46, 22, gold);
      text(b.name, 631, 90, 33, cream);
      butterfly(s.page, 631, 184, 1.95, found || s.visits[s.page] > 0);
      text(
        periods[b.period] + ' · ' + s.visits[s.page] + '/' + b.need,
        631,
        279,
        26,
        phaseId === b.period ? gold : cream,
      );
      [...b.pattern].forEach((v, k) => {
        const x = 631 + (k - (b.pattern.length - 1) * 0.5) * 34;
        rect(x - 15, 310, 30, 40, colors[letters.indexOf(v)]);
        text(v, x, 332, 28, ink);
        if (k < path.length) rect(x - 14, 357, 28, 5, mature(s, path[k]) ? gold : cream);
      });
      text('Bloom ' + grown.length + '/' + b.pattern.length, 631, 395, 26, cream);
      text('Bed ' + (b.start + 1) + ' → ' + (b.end + 1), 631, 439, 28, colors[3]);
      text(
        found
          ? 'COLLECTED'
          : grown.length < b.pattern.length
            ? 'Grow the trail'
            : phaseId === b.period
              ? 'Visiting now'
              : 'Awaiting light',
        631,
        480,
        23,
        gold,
      );
      c.setAttribute(
        'aria-label',
        b.name +
          ' seeks ' +
          b.pattern +
          ' at ' +
          periods[b.period] +
          '. Beds ' +
          s.beds.map((v, j) => j + 1 + ' ' + flowers[v] + ' ' + s.age[j] + '/12').join(', '),
      );
    }
    function refresh(msg = '', actions = 0) {
      const b = butterflies[s.page];
      grown = trail(s, b);
      path = trail(s, b, false);
      if (grown.length === b.pattern.length) path = grown;
      if (msg) {
        message = msg;
        life = 5;
      }
      const complete = count(s);
      metrics(
        ['Found', complete + '/16'],
        ['Pollen', s.pollen],
        ['Water', s.drops + '/9'],
        ['Bed ' + (selected + 1), flowers[s.beds[selected]]],
      );
      plants.forEach((v, i) => {
        v.disabled = album || moving >= 0;
        v.setAttribute('aria-pressed', i === s.beds[selected]);
      });
      pour.disabled = album || !s.drops || mature(s, selected) || moving >= 0;
      move.disabled = album;
      move.textContent = moving < 0 ? 'Move pot' : 'Cancel move';
      light.disabled = album || s.pollen < 6 || phase(s) === b.period;
      glass.disabled = album || s.glass === 3 || s.pollen < price(s);
      glass.textContent = s.glass === 3 ? 'Glass max' : 'Glass ' + (s.glass + 1) + ' · ' + price(s);
      book.textContent = album ? 'Garden' : 'Album';
      const status =
        path.length < b.pattern.length
          ? 'Connect bed ' +
            (b.start + 1) +
            ' to ' +
            (b.end + 1) +
            ' in the order shown. Gold marks the start.'
          : grown.length < path.length
            ? 'Water the unfinished plants or let them grow.'
            : 'This trail attracts ' + b.name + ' at ' + periods[b.period] + '.';
      say(
        album
          ? 'Choose a butterfly to inspect its favorite flowers.'
          : moving >= 0
            ? 'Pick a second bed to swap the pots, keeping their growth.'
            : life > 0
              ? message
              : s.visits[s.page] === b.need
                ? b.name + ' · ' + b.note + ' N for the next field note.'
                : status,
      );
      score(complete, actions);
      draw();
    }
    function action(fn) {
      settle(s, Date.now());
      life = 0;
      const msg = fn();
      refresh(msg || '', 1);
    }
    function visit(page) {
      action(() => {
        s.page = page;
        album = false;
        moving = -1;
        selected = butterflies[page].start;
      });
    }
    function choose(i) {
      if (album) return;
      action(() => {
        if (moving >= 0) swap(s, moving, i);
        moving = -1;
        selected = i;
      });
    }
    const plants = flowers.map((name, j) =>
      button(name, () =>
        action(() => {
          plant(s, selected, j);
        }),
      ),
    );
    const pour = button('Water', () =>
      action(() => {
        water(s, selected);
      }),
    );
    const move = button('Move pot', () =>
      action(() => {
        moving = moving < 0 ? selected : -1;
      }),
    );
    const light = button('Turn sky · 6', () =>
      action(() => {
        if (ring(s)) return 'Light changed. The garden keeps its growth.';
      }),
    );
    const glass = button('Glass', () =>
      action(() => {
        if (upgrade(s)) return 'Plants now grow ' + (s.glass + 1) + ' steps every five seconds.';
      }),
    );
    const book = button('Album', () =>
      action(() => {
        album = !album;
        moving = -1;
      }),
    );
    const prev = button('Previous', () => visit((s.page + 15) % 16)),
      next = button('Next note', () => visit((s.page + 1) % 16));
    const keys = {
      w: () => pour.click(),
      s: () => move.click(),
      t: () => light.click(),
      g: () => glass.click(),
      a: () => book.click(),
      n: () => next.click(),
      b: () => prev.click(),
    };
    plants.forEach((p, i) => (keys[letters[i].toLowerCase()] = () => p.click()));
    for (let i = 0; i < 9; i++) keys[i + 1] = () => choose(i);
    hotkeys(keys);
    c.onpointerdown = (e) => {
      const [x, y] = point(e);
      if (album) {
        const col = Math.floor((x - 8) / 200),
          row = Math.floor((y - 9) / 126);
        if (col >= 0 && col < 4 && row >= 0 && row < 4) visit(row * 4 + col);
        return;
      }
      for (let i = 0; i < 9; i++) {
        const [a, b] = center(i);
        if (Math.abs(a - x) < 70 && Math.abs(b - y) < 70) {
          choose(i);
          return;
        }
      }
    };
    guide(
      'Attract each butterfly by growing its letters in order. Start at gold, finish at green. Move horizontally or vertically without revisiting beds. Select a bed with 1–9, then P, I, D or M to replant. W waters, S swaps pots. Every five seconds flowers grow and visiting butterflies drop pollen. Each light lasts 30 seconds. Spend pollen to change the sky (T) or improve glass (G). A opens the album. N/B change notes. Every matching trail works for up to twelve hours away.',
    );
    selected =
      trail(s, butterflies[s.page], false).find((i) => !mature(s, i)) ?? butterflies[s.page].start;
    const before = count(s),
      ticks = settle(s, Date.now());
    refresh(
      ticks
        ? 'While away, ' + (count(s) - before) + ' new butterflies joined your album.'
        : s.page === 0 && s.age[1] === 4
          ? 'Water bed 2 twice. The rose tip will visit on the next sunrise tick.'
          : '',
    );
    loop((dt) => {
      clock += dt;
      seconds += dt;
      if (clock < 0.08) return;
      const was = life > 0;
      life = Math.max(0, life - clock);
      clock = 0;
      const old = count(s),
        n = settle(s, Date.now());
      if (n || (was && !life)) refresh(count(s) > old ? 'New butterfly in your album!' : '');
      else if (!album) draw();
    });
  }
  if (typeof module !== 'undefined')
    module.exports = {
      almanac,
      trail,
      cycle,
      settle,
      plant,
      swap,
      water,
      ring,
      upgrade,
      butterflies,
      phase,
      count,
      letters,
    };
  else root.Cabinets.games.almanac = almanac;
})(globalThis);
