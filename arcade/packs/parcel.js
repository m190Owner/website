(function (root) {
  'use strict';
  // The player who divides the cargo must accept the unchosen pile.
  // Parcel bits run left to right. Keep one representative per unordered split.
  const splits = [1, 3, 5, 7, 9, 11, 13];
  const goods = ['Tea', 'Silk', 'Pear', 'Ink'],
    colors = ['#9be3b8', '#efa5dc', '#ffd477', '#90cfff'];
  const routes = [
    ['Port Rowan', 'Tess', 0, 2, 0, 1, 246],
    ['Fig Market', 'Bea', 1, 3, 1, 1, 72],
    ['Gold Quay', 'Wren', 2, 1, 2, 1, 210],
    ['The Grotto', 'Ori', 3, 0, 0, 2, 98],
    ['Apricot Isle', 'Linn', 2, 3, 1, 2, 959],
    ['Hill Post', 'Ren', 0, 1, 2, 2, 551],
    ['Saffron Hall', 'Pax', 3, 2, 1, 3, 320],
    ['North Fleet', 'Kai', 1, 0, 2, 3, 639],
  ].map(([name, rival, a, b, rule, depth, seed]) => ({
    name,
    rival,
    favorite: [a, b],
    rule,
    depth,
    seed,
  }));
  function manifest(f, edition) {
    const cargo = Array.from({ length: 28 }, (_, i) => i % 4);
    let state = f.seed + edition * 32771;
    for (let n = cargo.length - 1; n > 0; n--) {
      state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
      const j = Math.floor(((n + 1) * state) / 4294967296);
      [cargo[n], cargo[j]] = [cargo[j], cargo[n]];
    }
    return Array.from({ length: 6 }, (_, i) => cargo.slice(i * 4, i * 4 + 4));
  }
  function tally(f, i, bag) {
    const base = bag.reduce((a, b) => a + b),
      premium = bag[f.favorite[i]] * 2;
    const extra =
      f.rule === 0
        ? Math.min(...bag) * 7
        : f.rule === 1
          ? bag.reduce((sum, n) => sum + Math.floor(n / 3) * 5, 0)
          : bag.filter((n) => n === 2 || n === 4).length * 4;
    return { base, premium, extra, total: base + premium + extra };
  }
  function gap(f, bags) {
    return tally(f, 0, bags[0]).total - tally(f, 1, bags[1]).total;
  }
  function deal(deck, r, bags, m) {
    const next = bags.map((row) => row.slice());
    for (let i = 0; i < 4; i++) next[(m >> i) & 1 ? 0 : 1][deck[r][i]]++;
    return next;
  }
  const empty = () => [
    [0, 0, 0, 0],
    [0, 0, 0, 0],
  ];
  // Look ahead by complete deliveries. The rival sees the same manifest as the player.
  function planner(f, deck) {
    const memo = new Map();
    function rate(bags, r, depth) {
      if (!depth || r === 6) return gap(f, bags);
      const k = r + ':' + depth + ':' + bags[0].join(',');
      if (memo.has(k)) return memo.get(k);
      const ratings = splits.map((m) => options(bags, r, m, depth));
      const val =
        r % 2 === 0
          ? Math.max(...ratings.map((pair) => Math.min(...pair)))
          : Math.min(...ratings.map((pair) => Math.max(...pair)));
      memo.set(k, val);
      return val;
    }
    function options(bags, r, m, depth = f.depth) {
      return [m, 15 - m].map((q) => rate(deal(deck, r, bags, q), r + 1, depth - 1));
    }
    function divide(bags, r, depth = f.depth) {
      const ratings = splits.map((m) => Math.max(...options(bags, r, m, depth)));
      return splits[ratings.indexOf(Math.min(...ratings))];
    }
    function choose(bags, r, m, depth = f.depth) {
      const [left, right] = options(bags, r, m, depth);
      return left <= right ? m : 15 - m;
    }
    return { deck, rate, options, divide, choose };
  }
  function replay(deck, log) {
    let bags = empty();
    for (let r = 0; r < log.length; r++) bags = deal(deck, r, bags, log[r]);
    return bags;
  }

  function choices(r, bags, brain) {
    if (r % 2) {
      const mask = brain.divide(bags, r);
      return [mask, 15 - mask];
    }
    return splits.map((m) => brain.choose(bags, r, m));
  }
  // Use the rival's actual tactics when giving an optional hint. A strong
  // split can be worth losing a few points early to secure the last round.
  function advice(r, bags, brain, f) {
    const memo = new Map();
    function find(i, row) {
      if (i === 6) return { value: gap(f, row) };
      const key = i + ':' + row[0].join();
      if (memo.has(key)) return memo.get(key);
      let result = { value: -Infinity };
      for (const mask of choices(i, row, brain)) {
        const next = find(i + 1, deal(brain.deck, i, row, mask));
        if (next.value > result.value) result = { value: next.value, mask };
      }
      memo.set(key, result);
      return result;
    }
    return find(r, bags);
  }
  function parcel(u) {
    const { s, canvas, guide, say, hotkeys, button, score, metrics } = u;
    const { c, point, rect, line, text, dot, bg, ctx } = canvas(
      'Parcel Pact. Divide the cargo, then trade roles.',
      720,
      594,
    );
    const white = '#fff6de',
      gold = '#ffcd76',
      mint = '#8feac7',
      pink = '#ffabac',
      ink = '#241d39';

    const rules = [
      '+7 per full set of four',
      '+5 per triple of one good',
      '+4 for a good held at 2 or 4',
    ];
    const cx = (i) => 111 + i * 166;
    let f,
      deck,
      brain,
      k,
      log,
      bags,
      mask,
      r,
      divide,
      who,
      choosing = false,
      tip = null,
      preview = false;
    function label(i) {
      return s.duo ? 'Player ' + (i + 1) : i ? f.rival : 'You';
    }
    function load() {
      f = routes[s.page];
      k = s.page * 3 + s.edition + (s.duo ? 24 : 0);
      log = s.logs[k];
      deck = manifest(f, s.edition);
      brain = planner(f, deck);
      preview = false;
      bags = empty();
      for (const [i, m] of log.entries()) {
        if (!s.duo && !choices(i, bags, brain).includes(m)) {
          log.length = i;
          break;
        }
        bags = deal(deck, i, bags, m);
      }
      round();
    }
    function round(act = 0, msg = '') {
      r = log.length;
      choosing = false;
      divide = r % 2 === 0 || s.duo;
      who = divide ? r % 2 : 0;
      tip = null;
      mask = divide ? s.drafts[k] & 15 : brain.divide(bags, r);
      if (s.duo && r < 6 && s.drafts[k] > 16 && mask < 15) {
        choosing = true;
        divide = false;
        who = 1 - who;
      }
      if (r === 6 && !s.duo && gap(f, bags) > 0) s.wins |= 1 << k;
      refresh(msg, act);
    }
    function item(id, x, y, zoom = 1) {
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(zoom, zoom);
      const color = colors[id];
      if (id === 0) {
        rect(-26, -12, 48, 27, color);
        dot(-2, 12, 19, color);
        dot(24, 0, 13, color);
        dot(24, 0, 7, ink);
        rect(-17, 24, 31, 7, color);
        for (const i of [-10, 3, 16]) line(i - 4, -20, i, -33, white, 4);
      } else if (id === 1) {
        rect(-28, -21, 52, 47, color);
        dot(22, 3, 24, ink);
        dot(22, 3, 19, color);
        dot(22, 3, 9, ink);
        line(-17, -19, -17, 24, white, 6);
      } else if (id === 2) {
        line(0, -10, 7, -32, white, 5);
        dot(-9, -26, 9, mint);
        dot(0, -7, 15, color);
        dot(0, 10, 23, color);
        dot(-10, 3, 5, white);
      } else {
        rect(-12, -27, 24, 22, white);
        rect(-16, -31, 32, 8, color);
        rect(-24, -9, 48, 36, color);
        dot(0, 9, 13, ink);
        dot(-5, 5, 4, white);
      }
      ctx.restore();
    }
    function draw() {
      bg('#1c1933');
      text(f.name + ' · ' + 'ABC'[s.edition], 18, 23, 25, white, 'left');
      text(rules[f.rule], 701, 23, 22, gold, 'right');
      for (let side = 0; side < 2; side++) {
        const x = side * 352 + 12,
          row = bags[side],
          v = tally(f, side, row);
        rect(x, 48, 344, 159, '#34284a');
        text(label(side) + ' · ' + v.total, x + 16, 72, 25, side ? pink : mint, 'left');
        text('Bonus ' + v.extra, x + 325, 72, 21, white, 'right');
        for (let j = 0; j < 4; j++) {
          const a = x + 45 + 85 * j;
          rect(a - 38, 94, 76, 99, f.favorite[side] === j ? '#674752' : ink);
          item(j, a, 124, 0.6);
          text(row[j], a, 153, 23, white);
          text(
            f.favorite[side] === j ? '3 pts' : '1 pt',
            a,
            179,
            18,
            f.favorite[side] === j ? gold : colors[j],
          );
        }
      }
      if (preview) {
        text('MANIFEST  ·  1 TO 6', 360, 237, 25, white);
        for (const [i, row] of deck.entries()) {
          const y = 292 + 51 * i;
          rect(40, y - 24, 640, 47, i === r ? '#49445b' : '#302a45');
          text(i + 1, 66, y, 24, i === r ? gold : white);
          for (const [j, id] of row.entries()) {
            const x = 149 + j * 145;
            text(goods[id], x, y, 23, colors[id]);
            if (i < r)
              text((log[i] >> j) & 1 ? '1' : '2', x + 60, y, 18, (log[i] >> j) & 1 ? mint : pink);
          }
        }
        return;
      }
      if (r === 6) {
        const lead = gap(f, bags);
        text(
          lead ? label(lead < 0 ? 1 : 0) + (s.duo || lead < 0 ? ' wins' : ' win') : 'Even trade',
          360,
          268,
          38,
          gold,
        );
        for (let i = 0; i < 2; i++) {
          const x = i * 350 + 185,
            v = tally(f, i, bags[i]);
          rect(x - 166, 320, 332, 185, '#332a49');
          text(v.base + ' parcels', x, 356, 27, white);
          text('+' + v.premium + ' favorites', x, 403, 25, mint);
          text('+' + v.extra + ' collections', x, 451, 25, gold);
        }
        text('Manifest shows who kept each parcel', 360, 551, 24, white);
        return;
      }
      text(
        divide
          ? (s.duo ? label(who) + ' divides' : 'You divide') +
              ' · ' +
              label(1 - who) +
              (s.duo || who === 0 ? ' picks' : ' pick')
          : label(who) + (s.duo ? ' picks' : ' pick') + ' a bundle',
        360,
        237,
        27,
        white,
      );
      const points = (side) => tally(f, side, bags[side]).total;
      for (const [i, id] of deck[r].entries()) {
        const x = cx(i),
          a = (mask >> i) & 1,
          y = a ? 317 : 371,
          col = a ? mint : gold;
        rect(x - 73, y - 52, 146, 117, col);
        rect(x - 68, y - 47, 136, 107, ink);
        item(id, x, y - 9, 0.95);
        text((a ? 'A' : 'B') + ' ' + goods[id], x, y + 38, 23, col);
        dot(x - 49, y - 28, 15, col);
        text(i + 1, x - 49, y - 28, 21, ink);
      }
      for (let i = 0; i < 2; i++) {
        const x = 184 + 352 * i,
          options = i ? 15 - mask : mask;
        const deltas = [0, 1].map(
          (j) => tally(f, j, deal(deck, r, bags, j ? 15 - options : options)[j]).total - points(j),
        );
        rect(x - 165, 455, 330, 77, tip === i ? white : i ? gold : mint);
        text((i ? 'B' : 'A') + ' worth', x, 475, 23, ink);
        text(
          label(0) + ' ' + signed(deltas[0]) + '  ' + label(1) + ' ' + signed(deltas[1]),
          x,
          510,
          22,
          ink,
        );
      }
      if (r < 5) {
        text('Next', 63, 564, 22, white);
        for (let i = 0; i < 4; i++)
          text(goods[deck[r + 1][i]], 170 + i * 145, 564, 22, colors[deck[r + 1][i]]);
      } else text('Last delivery', 360, 564, 24, gold);
    }
    function signed(n) {
      return n < 0 ? String(n) : '+' + n;
    }
    function refresh(note = '', act = 0) {
      const count = s.wins.toString(2).split('1').length - 1,
        end = r === 6;
      metrics(
        ['Port', s.page + 1 + ' / 8'],
        ['Delivery', Math.min(6, r + 1) + ' / 6'],
        ['Lead P1', signed(gap(f, bags))],
        ['Wins', count + ' / 24'],
      );
      if (r < 6 && (divide || choosing)) s.drafts[k] = mask + (choosing ? 16 : 0);
      score(count, act);
      for (const [i, b] of cards.entries()) {
        b.hidden = !divide || end || preview;
        if (!end)
          b.textContent = i + 1 + ' · ' + goods[deck[r][i]] + ' → ' + ((mask >> i) & 1 ? 'B' : 'A');
      }
      submit.hidden = end || !divide || preview;
      submit.disabled = mask === 0 || mask === 15;
      takeA.hidden = takeB.hidden = divide || end || preview;
      undo.disabled = !r && !choosing;
      hint.hidden = s.duo || end || preview;
      ledger.textContent = preview ? 'Close manifest' : 'Manifest';
      local.textContent = s.duo ? 'Solo' : 'Two players';
      season.textContent = 'Deal ' + 'ABC'[s.edition] + ' ↻' + (!s.duo && s.wins & (1 << k) ? ' ✓' : '');
      const msg = preview
        ? 'Numbers on earlier rows mark who kept each good. 1 is the left player, 2 is the right.'
        : end
          ? 'Check the manifest, undo the last choice or try another deal.'
          : divide
            ? 'Switch parcels between A and B. Leave at least one in each, then offer both.'
            : 'Pick one bundle. Your opponent keeps the other.';
      say(note || msg);
      c.setAttribute(
        'aria-label',
        f.name +
          '. ' +
          rules[f.rule] +
          '. ' +
          [0, 1]
            .map(
              (i) =>
                label(i) +
                ' favors ' +
                goods[f.favorite[i]] +
                ' and holds ' +
                bags[i].map((n, j) => n + ' ' + goods[j]).join(', '),
            )
            .join('. ') +
          (end
            ? ''
            : '. ' +
              [mask, 15 - mask]
                .map(
                  (m, i) =>
                    (i ? 'B ' : 'A ') +
                    deck[r]
                      .filter((_, j) => (m >> j) & 1)
                      .map((j) => goods[j])
                      .join(', '),
                )
                .join('. ')),
      );
      draw();
    }
    function swap(i) {
      if (!divide || preview || r === 6) return;
      mask ^= 1 << i;
      tip = null;
      refresh(mask && mask < 15 ? '' : 'Both bundles need at least one parcel.');
    }
    function commit(m) {
      const a = m === mask ? 'A' : 'B',
        before = gap(f, bags);
      bags = deal(deck, r, bags, m);
      log.push(m);
      s.drafts[k] = 3;
      round(
        1,
        label(0) +
          ' kept ' +
          a +
          '. ' +
          label(1) +
          ' kept ' +
          (a === 'A' ? 'B' : 'A') +
          '. Lead change ' +
          signed(gap(f, bags) - before) +
          '.',
      );
    }
    function offer() {
      if (!divide || preview || !mask || mask === 15 || r === 6) return;
      if (s.duo) {
        choosing = true;
        divide = false;
        who = 1 - who;
        refresh();
        return;
      }
      // Canonicalize so relabeling the piles never changes a tied decision.
      const m = mask & 1 ? mask : 15 - mask;
      commit(brain.choose(bags, r, m));
    }
    function take(i) {
      if (divide || preview || r === 6) return;
      commit(i === who ? mask : 15 - mask);
    }
    function advise() {
      if (s.duo || preview || r === 6) return;
      const best = advice(r, bags, brain, f);
      if (divide) mask = best.mask & 1 ? best.mask : 15 - best.mask;
      tip = best.mask === mask ? 0 : 1;
      refresh(
        (divide ? 'Try this split. You would keep ' : 'Choose ') +
          (tip ? 'B' : 'A') +
          '. Best reachable lead ' +
          signed(best.value) +
          '.',
      );
    }
    const cards = goods.map((_, i) => button(String(i + 1), () => swap(i))),
      submit = button('Offer both', offer),
      takeA = button('Take A', () => take(0)),
      takeB = button('Take B', () => take(1)),
      ledger = button('Manifest', () => {
        preview = !preview;
        refresh();
      }),
      hint = button('Advice', advise),
      undo = button('Undo', () => {
        if (choosing) {
          choosing = false;
          divide = true;
          who = r % 2;
          refresh();
        } else {
          const prior = log.pop();
          s.drafts[k] = prior & 1 ? prior : 15 - prior;
          load();
        }
      }),
      local = button('Two players', () => {
        s.duo = !s.duo;
        load();
      }),
      season = button('Deal A', () => {
        s.edition = (s.edition + 1) % 3;
        load();
      });
    function page(d) {
      s.page = (s.page + d + 8) % 8;
      load();
    }
    button('Previous', () => page(-1));
    button('Rematch', () => {
      log.length = 0;
      s.drafts[k] = 3;
      load();
    });
    button('Next port', () => page(1));
    c.onpointerdown = (e) => {
      const [x, y] = point(e);
      if (preview || r === 6) return;
      if (y >= 455 && y <= 532) {
        take(x < 360 ? 0 : 1);
        return;
      }
      for (let i = 0; i < 4; i++)
        if (Math.abs(x - cx(i)) < 76 && Math.abs(y - ((mask >> i) & 1 ? 317 : 371)) < 67) {
          if (divide) swap(i);
          else take((mask >> i) & 1 ? 0 : 1);
          return;
        }
    };
    hotkeys({
      1: () => swap(0),
      2: () => swap(1),
      3: () => swap(2),
      4: () => swap(3),
      o: offer,
      a: () => take(0),
      b: () => take(1),
      u: () => undo.click(),
      h: advise,
      m: () => ledger.click(),
    });
    guide(
      'Alternate dividing and choosing. Press 1–4 to switch parcels, O to offer, A or B to take. Earn 1 per parcel, 3 for your favorite. Each port adds a collection bonus. A full set uses one of each good. The panels show what each bundle would add to either score. Check future deliveries with M. Beat the rival across three deals per port or share the screen with a friend.',
    );
    load();
  }
  if (typeof module !== 'undefined')
    module.exports = {
      parcel,
      routes,
      manifest,
      planner,
      tally,
      empty,
      gap,
      deal,
      replay,
      choices,
      advice,
    };
  else root.Cabinets.games.parcel = parcel;
})(globalThis);
