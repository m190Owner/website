(function (root) {
  'use strict';
  const foods = ['Moon', 'Pod', 'Sun', 'Star'];
  const hues = ['#c6a8ff', '#86f2cc', '#ff986f', '#ffda6e'];
  const unpack = (n) => foods.map((_, i) => Math.floor(n / 3 ** i) % 3);
  const total = (a) => a.reduce((s, v) => s + v, 0);
  const legal = (n) => Number.isInteger(n) && n >= 1 && n <= 80 && total(unpack(n)) <= 5;
  const menu = Array.from({ length: 80 }, (_, i) => i + 1).filter(legal);
  // Each diner belongs to a different club. All rules in a club must
  // be distinguishable using only the kitchen's finite pantry.
  const clubs = [
    ['Pip', 'First bite', 'has:0 has:1 has:2 has:3'],
    ['Koko', 'Double helpings', 'two:2 two:0 has:2 one:1 one:0 two:1'],
    ['Glim', 'Counting club', 'sum:1 sum:2 sum:3 sum:4 sum:5 kinds:3'],
    ['Juno', 'Taller stacks', 'more:01 more:10 more:21 more:12 more:02 more:20 equal:01 equal:02'],
    ['Miso', 'Table for two', 'both:01 both:12 both:23 both:03 both:02 both:13 pair trio'],
    ['Bop', 'Either way', 'xor:01 xor:02 xor:03 xor:12 xor:13 xor:23 any:01 any:23'],
    [
      'Orla',
      'Balanced diet',
      'equal:03 equal:12 equal:23 equal:01 equal:02 equal:13 kinds:2 pair odd even',
    ],
    [
      'Peep',
      'Forbidden fruit',
      'avoid:01 avoid:12 avoid:23 avoid:03 avoid:02 avoid:13 one:3 one:0 one:2 one:1',
    ],
    [
      'Zulu',
      'Odd couples',
      'odd even parity:01 parity:02 parity:03 parity:12 parity:13 parity:23 trio pair',
    ],
    [
      'Cleo',
      'Big appetite',
      'large:0 large:1 large:2 large:3 more:03 more:21 more:12 more:30 sum:4 sum:5 kinds:4 pair',
    ],
    [
      'Oona',
      'Partners',
      'team:0123 team:0213 team:0312 more:01 more:32 more:03 more:21 more:12 parity:03 parity:12 xor:02 both:13',
    ],
    [
      'Nova',
      'Last supper',
      'king:0 king:1 king:2 king:3 team:0123 team:0213 team:0312 trio pair kinds:4 odd even',
    ],
  ];
  function rule(str) {
    const [code, ids = ''] = str.split(':');
    const [a, b, c, d] = [...ids].map(Number),
      x = foods[a],
      y = foods[b];
    const opts = {
      has: ['Some ' + x, (v) => v[a] > 0],
      one: ['Exactly 1 ' + x, (v) => v[a] === 1],
      two: ['Exactly 2 ' + x, (v) => v[a] === 2],
      sum: [a + (a === 1 ? ' piece total' : ' pieces total'), (v) => total(v) === a],
      kinds: [a + ' kinds total', (v) => v.filter(Boolean).length === a],
      more: [x + ' > ' + y, (v) => v[a] > v[b]],
      equal: [x + ' = ' + y, (v) => v[a] === v[b]],
      both: [x + ' & ' + y, (v) => v[a] > 0 && v[b] > 0],
      any: [x + ' or ' + y + ' or both', (v) => v[a] + v[b] > 0],
      xor: [x + ' or ' + y + ', never both', (v) => !!v[a] !== !!v[b]],
      avoid: [x + ' with no ' + y, (v) => v[a] > 0 && !v[b]],
      pair: ['Any stack of 2', (v) => v.includes(2)],
      trio: ['3 different singles', (v) => v.filter((n) => n === 1).length === 3 && total(v) === 3],
      odd: ['Odd total', (v) => total(v) % 2 === 1],
      even: ['Even total', (v) => total(v) % 2 === 0],
      parity: [x + ' + ' + y + ' is odd', (v) => (v[a] + v[b]) % 2 === 1],
      large: [x + ' & 4+ pieces', (v) => v[a] > 0 && total(v) >= 4],
      team: [x + ' + ' + y + ' = ' + foods[c] + ' + ' + foods[d], (v) => v[a] + v[b] === v[c] + v[d]],
      king: [x + ' strictly tallest', (v) => v.every((n, i) => i === a || n < v[a])],
    };
    const [label, accept] = opts[code];
    return { label, accept };
  }
  const diners = clubs.map(([name, theme, deck], i) => {
    const rules = deck.split(' ').map(rule);
    const results = Array.from({ length: 81 }, (_, n) => rules.map((r) => r.accept(unpack(n))));
    return { name, theme, rules, results, par: [2, 3, 4, 4, 3, 3, 4, 4, 4, 4, 4, 5][i] };
  });
  const first = [2, 3, 1, 6, 7, 3, 2, 6, 5, 10, 0, 3];
  function live(f, secret, tests) {
    return f.rules
      .map((_, i) => i)
      .filter((i) => tests.every((n) => f.results[n][i] === f.results[n][secret]));
  }
  function split(f, group, n) {
    return group.filter((i) => f.results[n][i]).length;
  }
  function sample(f, group) {
    let size = Infinity,
      pick = 0;
    for (const n of menu) {
      const yes = split(f, group, n);
      const score = Math.max(yes, group.length - yes) * 10 + total(unpack(n));
      if (score < size) {
        size = score;
        pick = n;
      }
    }
    return pick;
  }

  // Once the rule is proven, pick an order that still leaves at least one fresh plate.
  // A special order requires a total and, when possible, an exact count for one food.
  function order(f, secret, tests) {
    const likes = menu.filter((n) => f.results[n][secret]);
    const fresh = likes.filter((n) => !tests.includes(n));
    const pool = fresh.length ? fresh : likes;
    const target = pool[(secret * 7 + tests.reduce((s, v) => s + v, 0) + f.rules.length) % pool.length];
    const row = unpack(target);
    const count = total(row);
    let slot = (tests.length + secret) % 4;
    for (let j = 0; j < 4; j++) {
      if (row[slot]) break;
      slot = (slot + 1) % 4;
    }
    const allowed = pool.filter((n) => {
      const v = unpack(n);
      return total(v) === count && v[slot] === row[slot];
    });
    return {
      allowed,
      label:
        count +
        (count === 1 ? ' piece' : ' pieces') +
        ' total · Exactly ' +
        row[slot] +
        ' ' +
        foods[slot] +
        (fresh.length ? ' · New plate' : ''),
    };
  }
  function grade(f, secret, tests, plate, assisted) {
    if (
      !legal(plate) ||
      live(f, secret, tests).length !== 1 ||
      !order(f, secret, tests).allowed.includes(plate)
    )
      return 0;
    return assisted ? 1 : tests.length <= f.par ? 3 : 2;
  }
  function saucer(u) {
    const { s, canvas, button, stage, el, say, metrics, guide, hotkeys, score } = u;
    const { c, point, bg, rect, dot, text, line } = canvas(
      'Alien tasting counter. Tap a dish to cycle between zero, one and two portions. The plate fits five.',
      720,
      326,
    );
    const ink = '#161831',
      cream = '#fff8de',
      pink = '#ff9abb',
      mint = '#8cf8d2',
      gold = '#ffda6e';
    const plate = () => s.trays[s.page],
      tests = () => s.tests[s.page];
    const help = () => s.help[s.page];
    let f,
      secret,
      group,
      ready,
      served,
      check = -1,
      reading = false;
    const board = el('div', stage);
    board.style.cssText = 'display:flex;flex-wrap:wrap;gap:5px;justify-content:center;padding:5px';
    const header = el('div', stage);
    header.style.cssText = 'font-size:15px;color:#fff8de;text-align:center;padding:5px';
    const ledger = el('div', stage);
    ledger.style.cssText =
      'display:flex;justify-content:center;flex-wrap:wrap;gap:5px;padding:3px 7px 8px';
    const X = (i) => 291 + 117 * i;
    function snack(i, x, y) {
      const col = hues[i];
      if (i === 0) {
        dot(x, y, 18, col);
        dot(x + 8, y - 5, 14, ink);
      }
      if (i === 1) {
        for (let k = -1; k <= 1; k++) {
          dot(x + k * 12, y - k * 7, 11, col);
          dot(x + k * 12 - 2, y - k * 7 - 3, 3, cream);
        }
      }
      if (i === 2) {
        for (let k = 0; k < 8; k++)
          line(x, y, x + 21 * Math.cos((k * Math.PI) / 4), y + 21 * Math.sin((k * Math.PI) / 4), col, 5);
        dot(x, y, 13, gold);
      }
      if (i === 3) {
        for (let k = 0; k < 5; k++) {
          const a = k * Math.PI * 0.4 - 1.57;
          line(x, y, x + 19 * Math.cos(a), y + 19 * Math.sin(a), col, 11);
        }
        dot(x, y, 6, cream);
      }
    }
    function draw() {
      bg('#1a1c3a');
      const show = check < 0 ? plate() : tests()[check],
        row = unpack(show);
      const col = hues[(s.page + 1) % 4];
      const last = check >= 0 ? tests()[check] : tests().at(-1);
      const finished = served && check < 0;
      const likes = finished || (last !== undefined && f.results[last][secret]);
      text(s.page + 1 + ' · ' + f.name, 21, 26, 27, cream, 'left');
      text(f.theme, 700, 26, 24, gold, 'right');
      for (const side of [-1, 1]) {
        line(116, 125, 116 + side * 44, 72, col, 6);
        dot(116 + side * 44, 72, 11, gold);
        dot(116 + side * 65, 147, 22, col);
      }
      dot(116, 146, 69, col);
      rect(52, 154, 128, 61, col);
      const eyes = 1 + (s.page % 3);
      for (let j = 0; j < eyes; j++) {
        const x = 116 + (j - (eyes - 1) / 2) * 37;
        dot(x, 134, 17, cream);
        dot(x + 4, 135, 10, ink);
        dot(x + 6, 130, 3, cream);
      }
      for (let i = -18; i <= 18; i++) {
        const y = 177 + (last === undefined && !served ? 0 : (likes ? 1 : -1) * (10 - (i * i) / 26));
        dot(116 + i, y, 3, ink);
      }
      rect(31, 200, 170, 19, '#7573b6');
      rect(45, 219, 142, 9, '#5b557c');
      for (let i = 0; i < 5; i++) dot(60 + 28 * i, 209, 5, gold);
      const feedback = finished
        ? 'Delicious!'
        : last === undefined
          ? 'Hungry'
          : likes
            ? 'Yes!'
            : 'No thanks';
      text(feedback, 116, 256, 23, likes ? mint : cream);
      text(check < 0 ? 'At table' : 'Test ' + (check + 1), 116, 291, 22, hues[0]);
      for (let i = 0; i < 4; i++) {
        const x = X(i),
          n = row[i];
        rect(x - 54, 59, 108, 201, check >= 0 ? '#534865' : '#363b65');
        rect(x - 51, 62, 102, 195, ink);
        text(foods[i], x, 89, 22, hues[i]);
        if (n === 0) {
          line(x - 13, 171, x + 13, 171, '#8888a9', 4);
          line(x, 158, x, 184, '#8888a9', 4);
        }
        for (let k = 0; k < n; k++) snack(i, x, 187 - 51 * k);
        rect(x - 40, 213, 80, 6, cream);
        text(n, x, 240, 24, cream);
      }
      for (let i = 0; i < 5; i++) dot(262 + i * 27, 292, 10, i < total(row) ? gold : '#4e5076');
      text(
        check >= 0
          ? 'Test ' + (check + 1) + ' / ' + tests().length
          : served
            ? 'Served'
            : ready
              ? 'Final plate'
              : 'Taste · ' + (tests().length + 1),
        693,
        292,
        23,
        cream,
        'right',
      );
    }
    const foodBtns = foods.map((name, i) => {
      const b = button(name, () => edit(i), board);
      b.style.cssText =
        'padding:8px 11px;min-height:41px;border-bottom:3px solid ' + hues[i] + ';color:' + hues[i];
      return b;
    });
    function update(msg = '', actions = 0) {
      group = live(f, secret, tests());
      ready = group.length === 1;
      served = !!s.done[s.page];
      const frozen = served || check >= 0;
      const stars = s.stars.reduce((a, b) => a + b);
      const n = plate(),
        legalPlate = legal(n);
      const yes = legalPlate ? split(f, group, n) : 0;
      metrics(
        ['Diner', s.page + 1 + '/12'],
        ['Tastes', tests().length + ' / ' + f.par],
        ['Rules', group.length],
        ['Stars', stars + '/36'],
      );
      foodBtns.forEach((b, i) => {
        b.disabled = frozen;
        b.textContent = i + 1 + ' · ' + foods[i] + ' ×' + unpack(check >= 0 ? tests()[check] : n)[i];
      });
      act.textContent = ready ? 'Serve' : 'Taste';
      act.disabled = frozen || !legalPlate;
      clear.disabled = frozen || !n;
      helper.disabled = frozen;
      back.disabled = !tests().length;
      back.textContent = check < 0 ? 'Notebook' : 'Back to tray';
      prev.hidden = next.hidden = check < 0;
      prev.disabled = check <= 0;
      next.disabled = check < 0 || check >= tests().length - 1;
      predict.disabled = ready || frozen;
      predict.setAttribute('aria-pressed', reading);
      remix.disabled = !served || check >= 0;
      reset.disabled = check >= 0;
      ledger.replaceChildren();
      const orderText = ready ? order(f, secret, tests()).label : '';
      header.textContent =
        check >= 0
          ? 'Taste ' +
            (check + 1) +
            ' · ' +
            (f.results[tests()[check]][secret] ? 'Accepted' : 'Rejected')
          : ready
            ? 'Order · ' + orderText
            : reading && legalPlate
              ? 'Prediction · ' + yes + ' yes and ' + (group.length - yes) + ' no'
              : 'Possible rules · ' + (help() ? 'Assisted' : 'Gold in ' + f.par + ' tastes');
      for (const [i, rule] of f.rules.entries()) {
        const active = group.includes(i),
          sample = check >= 0 ? tests()[check] : reading && legalPlate && !ready ? n : 0;
        const marker = sample ? (f.results[sample][i] ? 'Y · ' : 'N · ') : '';
        const label = el('span', ledger, marker + rule.label);
        label.style.cssText =
          'background:#2c2c4f;padding:6px 8px;border-radius:6px;font-size:14px;color:' +
          (active ? mint : '#b0aec4') +
          (active ? '' : ';text-decoration:line-through');
      }
      say(
        msg ||
          (check >= 0
            ? 'Y and N show how each rule votes on this test. Return to keep cooking.'
            : served
              ? f.name +
                ' loved it! ' +
                s.done[s.page] +
                (s.done[s.page] === 1 ? ' star.' : ' stars.') +
                ' Try a new guest or change this diner’s taste.'
              : ready
                ? 'You proved the rule. Serve a plate that fits both the rule and the order.'
                : !n
                  ? 'Try one or more foods. Aim to split the remaining rules in half.'
                  : reading
                    ? 'Y means the rule would accept this plate. N means it would refuse.'
                    : 'Taste to test this plate. Tap each food to cycle 0, 1, 2.'),
      );
      draw();
      score(stars, actions);
    }
    function edit(i) {
      if (check >= 0 || served) return;
      const n = plate(),
        v = unpack(n)[i],
        d = 3 ** i;
      const change = v === 2 ? -2 * d : d;
      if (total(unpack(n)) === 5 && change > 0) {
        if (!v) {
          update('The tray is full. Remove a portion or clear the plate.');
          return;
        }
        s.trays[s.page] = n - d;
      } else s.trays[s.page] = n + change;
      update();
    }
    function taste() {
      if (!ready) {
        const k = split(f, group, plate());
        if (!k || k === group.length) {
          update(
            'Every remaining rule agrees on that plate. Try a different combination. No taste spent.',
          );
          return;
        }
        const n = plate();
        tests().push(n);
        s.trays[s.page] = 0;
        const remaining = live(f, secret, tests()).length;
        update(
          f.name +
            (f.results[n][secret] ? ' liked' : ' refused') +
            ' the plate. ' +
            (remaining === 1 ? 'One rule left! Make the final order.' : remaining + ' rules remain.'),
          1,
        );
      } else {
        const n = grade(f, secret, tests(), plate(), help());
        if (!n) {
          update(
            !f.results[plate()][secret]
              ? 'The plate breaks the proven rule.'
              : tests().includes(plate())
                ? 'That plate was a sample. Give them a new one.'
                : 'Check the total and required food on the order.',
          );
          return;
        }
        s.done[s.page] = n;
        s.stars[s.page] = Math.max(s.stars[s.page], n);
        update('', 1);
      }
    }
    function note(i) {
      check = i;
      update();
    }
    const act = button('Taste', taste);
    const clear = button('Clear plate', () => {
      s.trays[s.page] = 0;
      update();
    });
    const back = button('Notebook', () => note(check < 0 ? tests().length - 1 : -1));
    const prev = button('Earlier', () => note(check - 1)),
      next = button('Later', () => note(check + 1));
    const predict = button('Predict', () => {
      reading = !reading;
      update();
    });
    const helper = button('Hint', () => {
      s.help[s.page] = 1;
      s.trays[s.page] = ready ? order(f, secret, tests()).allowed[0] : sample(f, group);
      update(
        ready
          ? 'A matching plate is ready. Serve for one star.'
          : 'This plate splits the possible rules. Taste it for a clue. Assisted runs earn one star.',
      );
    });
    function restart(shuffle) {
      if (shuffle) s.rounds[s.page] = (s.rounds[s.page] + 1) % f.rules.length;
      tests().length = 0;
      s.trays[s.page] = s.help[s.page] = s.done[s.page] = 0;
      visit(0);
    }
    const reset = button('Retry', () => restart(false));
    const remix = button('New taste', () => restart(true));
    function visit(d) {
      s.page = (s.page + d + diners.length) % diners.length;
      f = diners[s.page];
      secret = (first[s.page] + s.rounds[s.page]) % f.rules.length;
      check = -1;
      reading = false;
      update();
    }
    button('Previous', () => visit(-1));
    button('Next diner', () => visit(1));
    const keys = {
      g: () => act.click(),
      ' ': () => act.click(),
      c: () => clear.click(),
      v: () => back.click(),
      ArrowLeft: () => prev.click(),
      ArrowRight: () => next.click(),
      h: () => helper.click(),
      t: () => predict.click(),
      n: () => visit(1),
      p: () => visit(-1),
      r: () => reset.click(),
      m: () => remix.click(),
    };
    foodBtns.forEach((b, i) => (keys[i + 1] = () => b.click()));
    hotkeys(keys);
    c.onpointerdown = (e) => {
      const [x, y] = point(e);
      const i = foods.findIndex((_, j) => Math.abs(X(j) - x) <= 54);
      if (i >= 0 && y >= 59 && y <= 260) edit(i);
    };
    guide(
      'Find the one hidden rule. Tap dishes or 1–4 to cycle amounts. Each plate holds up to five pieces. G tests a plate and crosses out incompatible rules. Empty stacks count as zero. T predicts each rule’s vote. V reviews tastings with the arrow keys. Once only one rule remains, follow it and the final order, then G to serve. Earn three stars at or below the taste target, two for finishing, one with H for help. C clears the plate, R retries, M changes the rule after serving. N/P switch diners.',
    );
    visit(0);
  }
  if (typeof module !== 'undefined')
    module.exports = { saucer, unpack, menu, legal, live, split, sample, first, diners, order, grade };
  else root.Cabinets.games.saucer = saucer;
})(globalThis);
