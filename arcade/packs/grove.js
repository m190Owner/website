(function (root) {
  'use strict';
  const trails = [
    ['Beech path', 'cchhcbbsmrrbcth', 'A full basket sells automatically.'],
    ['Birch pond', 'cchhmbbssrrrbtt', 'A leaf clears one drop.'],
    ['Cedar hills', 'cchmmmbssrrrbtt', 'Morels are common. A complete trio is valuable.'],
    ['Old ruin', 'hhmmmbbssrrrrtt', 'The stall pays extra for pairs.'],
  ];
  const cards = {
    c: ['Cup', 2, '#ff996b'],
    h: ['Honey', 3, '#ffdc65'],
    m: ['Morel', 5, '#c8adff'],
    b: ['Berry', 1, '#ff81b2'],
    r: ['Rain', 0, '#76cfff'],
    s: ['Leaf', 0, '#86ebb3'],
    t: ['Thorn', 0, '#fb6a72'],
  };
  const orders = [
    ['Broth', 'cch', 6],
    ['Preserves', 'bbh', 6],
    ['Tasting menu', 'chm', 7],
    ['Pie', 'mm', 6],
    ['Tea', 'hb', 4],
    ['Supper', 'ccm', 6],
  ];
  function shuffle(str, seed) {
    const a = [...str];
    let n = seed >>> 0;
    for (let i = a.length - 1; i > 0; i--) {
      n = (Math.imul(n, 1664525) + 1013904223) >>> 0;
      const j = n % (i + 1);
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a.join('');
  }
  const seeds = [5, 7, 12, 15, 17, 23, 29, 35];
  const seasons = [
    ['First frost', 42, 'Six days to stock the village market.'],
    ['Jam week', 72, 'Berries fetch three coins each.'],
    ['Cold snap', 76, 'Thorns take two items.'],
    ['Harvest moon', 94, 'Double the daily order bonus.'],
    ['Mist valley', 64, 'Each trail has an extra rain card.'],
    ['Small baskets', 78, 'Five picks fill your basket.'],
    ['Root fair', 90, 'Each cup, honey and morel trio adds ten.'],
    ['Winter stores', 92, 'Six-item baskets. Fill three orders to win.'],
  ];
  function goal(a) {
    return a.bank >= seasons[a.route][1] && (a.route !== 7 || a.sold >= 3);
  }
  function limit(a) {
    return a.route === 5 ? 5 : a.route === 7 ? 6 : 7;
  }
  function worth(a, k) {
    return k === 'b' && a.route === 1 ? 3 : cards[k][1];
  }
  function deckFor(a, i) {
    return (
      trails[i][1] +
      (a.route === 4 ? 'r' : '') +
      (a.route > 0 && i === 0 ? 'r' : '') +
      (a.route > 0 && i === a.lastTrail ? 'rr' : '')
    );
  }
  function start(seed, route) {
    return {
      seed,
      route,
      day: 1,
      lastTrail: -1,
      bank: 0,
      gear: 0,
      deck: '',
      basket: '',
      rain: 0,
      pack: '',
      sold: 0,
      stage: 'camp',
      map: false,
      trail: 0,
      net: 0,
      saved: false,
    };
  }
  const names = ['Wax coat', 'Shears', 'Field guide', 'Dry pouch'];
  const price = [8, 6, 5, 7];
  const owns = (a, i) => !!(a.gear & (1 << i));
  function order(a) {
    const [dish, key, value] = orders[(a.seed + a.day - 1) % orders.length];
    return [dish, key, value * (a.route === 3 ? 2 : 1)];
  }
  function cash(a) {
    const picked = [...a.basket],
      bonus = order(a);
    const sale = picked.reduce((n, k) => n + worth(a, k), 0);
    const unique = new Set(picked);
    const trios = Math.min(...['c', 'h', 'm'].map((k) => a.basket.split(k).length - 1));
    const trio = trios * (a.route === 6 ? 10 : 5);
    const match = [...bonus[1]].every((k) => {
      const i = picked.indexOf(k);
      if (i < 0) return false;
      picked.splice(i, 1);
      return true;
    });
    const pair =
      a.trail === 3
        ? [...unique].reduce((n, k) => n + Math.floor((a.basket.split(k).length - 1) / 2) * 4, 0)
        : 0;
    return { sale, trio, match, pair, total: sale + trio + pair + (match ? bonus[2] : 0) };
  }
  function act(a, cmd) {
    if (a.stage === 'end') return null;
    const b = { ...a };
    if (a.stage === 'camp') {
      if (cmd >= 0 && cmd <= 3 && Number.isInteger(cmd)) {
        b.trail = cmd;
        b.stage = 'walk';
        b.deck = shuffle(deckFor(a, cmd), a.seed * 911 + cmd * 7919 + a.day * 137);
        b.net = 0;
        b.rain = 0;
        b.basket = '';
        b.saved = false;
        b.map = owns(a, 2);
      } else if (cmd >= 4 && cmd <= 7 && Number.isInteger(cmd)) {
        const i = cmd - 4;
        if (owns(a, i) || a.bank < price[i]) return null;
        b.gear |= 1 << i;
        b.bank -= price[i];
      } else return null;
      return b;
    }
    if (a.stage === 'receipt') {
      if (cmd !== 11) return null;
      b.stage = 'camp';
      b.day++;
      b.lastTrail = a.trail;
      b.deck = b.basket = b.pack = '';
      b.rain = 0;
      return b;
    }
    function finish(spoiled) {
      const value = cash(b);
      b.net = spoiled ? 0 : value.total;
      b.bank += b.net;
      if (!spoiled && value.match) b.sold++;
      b.stage = b.day === 6 ? 'end' : 'receipt';
      b.saved = spoiled;
      return b;
    }
    if (cmd === 9 && a.basket) return finish(false);
    if (cmd === 10 && a.map && a.deck.length) {
      b.map = false;
      b.deck = a.deck.slice(1) + a.deck[0];
      return b;
    }
    if (cmd !== 8 || !a.deck.length) return null;
    const k = a.deck[0];
    b.pack += k;
    b.deck = a.deck.slice(1);
    if (k === 'r') b.rain++;
    else if (k === 's') b.rain = Math.max(0, b.rain - 1);
    else if (k === 't') {
      if (!owns(a, 1) && b.basket) b.basket = b.basket.slice(0, a.route === 2 ? -2 : -1);
    } else b.basket += k;
    if (b.rain >= (owns(b, 0) ? 3 : 2)) {
      if (owns(b, 3) && b.basket) {
        const best = [...b.basket].sort((x, y) => worth(a, y) - worth(a, x))[0];
        b.basket = best;
        const out = finish(false);
        out.saved = true;
        return out;
      }
      return finish(true);
    }
    if (!b.deck.length || b.basket.length >= limit(b)) return finish(false);
    return b;
  }
  function replay(seed, route, log) {
    let a = start(seed, route);
    for (const code of log) {
      a = act(a, parseInt(code, 16));
      if (!a) return null;
    }
    return a;
  }
  function grove(u) {
    const { s, guide, canvas, metrics, button, keys, score, loop, say, hotkeys, el, stage } = u;
    const { rect, line, dot, text } = canvas(
      'The Mushroom Market. Your basket, market demand and remaining trail cards.',
      724,
      390,
    );
    const cream = '#ffedbe',
      ink = '#192d32',
      leaf = '#9ce6a3',
      gold = '#ffc85d',
      red = '#ff907a';
    let a,
      t = 0,
      flash = 0;
    const journal = el('div', stage);
    journal.style.cssText =
      'padding:10px 16px;font-size:14px;line-height:1.45;background:#183433;color:#ffecc9;text-align:center';
    const paths = trails.map(([name], i) => button(name, () => take(i)));
    const supplies = names.map((name, i) => button(name + ' · ' + price[i], () => take(4 + i)));
    const draw = button('Forage', () => take(8), keys, 'primary'),
      sell = button('Go home', () => take(9)),
      skip = button('Skip card', () => take(10)),
      tomorrow = button('Next day', () => take(11), keys, 'primary');
    const prev = button('‹ Week', () => load(s.page - 1)),
      next = button('Next week ›', () => load(s.page + 1)),
      retry = button('Replay week', () => {
        s.logs[s.page] = '';
        load(s.page);
      });
    function count() {
      return s.won.toString(2).split('1').length - 1;
    }
    function load(i) {
      if (i < 0 || i > count() || i >= 8) return;
      s.page = i;
      a = replay(seeds[i], i, s.logs[i]);
      if (!a) {
        s.logs[i] = '';
        a = start(seeds[i], i);
      }
      show();
    }
    function take(cmd) {
      const b = act(a, cmd);
      if (!b) return;
      a = b;
      flash = 1;
      s.logs[s.page] += cmd.toString(16);
      if (a.stage === 'end') {
        s.best[s.page] = Math.max(a.bank, s.best[s.page]);
        if (goal(a)) s.won |= 1 << s.page;
      }
      show();
    }
    function show() {
      const camp = a.stage === 'camp',
        walk = a.stage === 'walk',
        end = a.stage === 'end',
        orderNow = order(a);
      for (let i = 0; i < 4; i++) {
        paths[i].hidden = supplies[i].hidden = !camp;
        supplies[i].disabled = owns(a, i) || a.bank < price[i];
        supplies[i].textContent =
          (owns(a, i) ? '✓ ' : '') + names[i] + (owns(a, i) ? '' : ' · ' + price[i]);
      }
      draw.hidden = sell.hidden = !walk;
      skip.hidden = !walk || !a.map;
      sell.disabled = !a.basket;
      sell.textContent = 'Sell · ' + cash(a).total;
      tomorrow.hidden = a.stage !== 'receipt';
      prev.disabled = !s.page;
      next.disabled = s.page >= count() || s.page === 7;
      retry.hidden = !end;
      const menu =
        orderNow[0] +
        '   ·   ' +
        [...orderNow[1]].map((k) => cards[k][0]).join(' + ') +
        '   ·   +' +
        orderNow[2];
      journal.textContent = camp
        ? 'Today’s order is ' +
          menu +
          '. ' +
          seasons[s.page][2] +
          '   /   Cup 2 · Honey 3 · Morel 5 · Berry ' +
          worth(a, 'b')
        : walk
          ? 'Order  ·  ' +
            menu +
            (cash(a).match ? '  ✓' : '') +
            (owns(a, 2) && a.deck.length ? '   /   Next card  ·  ' + cards[a.deck[0]][0] : '')
          : (a.saved
              ? 'Soaked! ' + (a.net ? 'Your dry pouch saved one item.' : 'The harvest was lost.')
              : 'Sold at market.') +
            '  +' +
            a.net +
            ' coins   ·   ' +
            a.sold +
            (a.sold === 1 ? ' order filled.' : ' orders filled.');
      metrics(
        ['Week', s.page + 1 + ' / 8'],
        ['Day', a.day + ' / 6'],
        ['Coins', a.bank + ' / ' + seasons[s.page][1]],
        ['Orders', a.sold + (a.route === 7 ? ' / 3' : '')],
      );
      say(
        camp
          ? a.day === 1
            ? a.route
              ? 'Compare the trail map with today’s order. The numbers show remaining cards.'
              : 'Choose a trail. Beech path is safest. Pick mushrooms and sell before the rain ruins your basket.'
            : a.route
              ? 'Yesterday’s trail has two extra rain cards. Compare the updated trail map.'
              : 'Supplies last all week. Spend your coins here or set out on another trail.'
          : walk
            ? (a.pack ? describe(a.pack.at(-1)) + ' ' : trails[a.trail][2] + ' ') +
              (a.rain === (owns(a, 0) ? 2 : 1)
                ? 'One more rain spoils the basket!'
                : a.basket
                  ? 'Sell now or keep going.'
                  : 'Collect something to sell.')
            : end
              ? (goal(a) ? '★ Market supplied! ' : 'Short of the goal. ') +
                'Week best ' +
                s.best[s.page] +
                '. ' +
                (count() === 8 ? 'All eight markets supplied.' : 'Replay to try another route.')
              : 'Tomorrow brings a fresh order. Banked coins are safe.',
      );
      score(count());
    }
    function describe(k) {
      if (k === 't')
        return owns(a, 1)
          ? 'Shears cut the thorns.'
          : 'Thorns snag the last ' + (a.route === 2 ? 'two items.' : 'item.');
      if (k === 'r') return 'Another drop.';
      if (k === 's') return 'A leaf catches one drop.';
      return cards[k][0] + ' · ' + worth(a, k) + (worth(a, k) === 1 ? ' coin.' : ' coins.');
    }
    hotkeys({
      x: () => take(8),
      s: () => take(9),
      f: () => take(10),
      n: () => take(11),
      1: () => take(0),
      2: () => take(1),
      3: () => take(2),
      4: () => take(3),
    });
    guide(
      'Choose a trail (1–4) and forage (X). Counts show remaining cards. Sell (S) before two rain drops spoil the basket. Leaves clear one drop. Thorns take your last item. Full baskets sell automatically. Each cup, honey and morel trio earns 5 extra. The ruin pays 4 per matching pair. From week two onward, returning to yesterday’s trail adds two rain cards. The map includes all weather changes. Fill the order for a bonus once per day. Between trips, buy a coat to survive two drops, shears to block thorns, a guide to see and skip one card daily (F), or a pouch to save your best item in rain. N starts the next day. Finish six days with enough coins. Each week has a fixed shuffle and saves after every decision.',
    );
    function icon(k, x, y, z = 1) {
      const col = cards[k][2];
      const box = (u, v, w, h, c) => rect(x + u * z, y + v * z, w * z, h * z, c);
      const round = (u, v, r, c) => dot(x + u * z, y + v * z, r * z, c);
      if (k === 'b') {
        for (const [i, j] of [
          [-7, -4],
          [7, -4],
          [0, 7],
        ]) {
          round(i, j, 8, col);
          round(i - 2, j - 2, 2, cream);
        }
        box(-3, -19, 10, 6, leaf);
      } else if (k === 'r') {
        round(0, 5, 11, col);
        for (let j = 0; j < 9; j++) box(-j, -15 + 2 * j, 2 * j + 1, 3, col);
        round(-4, 6, 3, '#bfeaff');
      } else if (k === 't') {
        for (let i = 0; i < 3; i++)
          for (let j = 0; j < 7; j++) box(i * 13 - 13 - j, -12 + 2 * j, 2 * j + 1, 5, col);
        box(-17, 4, 35, 6, col);
      } else if (k === 's') {
        for (let j = 0; j < 10; j++) box(j * 2 - 15, -j * 2, 13, 11, col);
        line(x - 14 * z, y + 14 * z, x + 14 * z, y - 13 * z, '#3f8c5f', 3 * z);
      } else {
        box(-5, -3, 10, 18, cream);
        box(-8, 11, 16, 5, cream);
        if (k === 'm') {
          round(0, -8, 12, col);
          round(0, -16, 8, col);
          for (let i = 0; i < 3; i++) box(-6 + i * 5, -13 + (i % 2) * 6, 3, 7, ink);
        } else {
          round(0, -6, 15, col);
          box(-18, -6, 36, 9, col);
          box(-12, 3, 24, 6, ink);
          box(-5, 2, 10, 9, cream);
          if (k === 'c') for (const i of [-7, 1, 8]) round(i, i === 1 ? -14 : -7, 3, cream);
          else box(-17, 0, 34, 4, '#c47b3e');
        }
      }
    }
    function drawScene(dt) {
      t += dt;
      flash = Math.max(0, flash - dt * 3);
      rect(0, 0, 724, 390, ink);
      const camp = a.stage === 'camp',
        end = a.stage === 'end';
      rect(0, 0, 724, 124, a.rain ? '#526979' : '#669090');
      dot(562, 46, 32, cream);
      for (let i = 0; i < 38; i++) {
        const x = i * 21 - 20,
          y = 23 + ((i * 43) % 62);
        for (let j = 0; j < 12; j++)
          rect(x - j * 2, y + j * 5, j * 4 + 2, 10, i % 2 ? '#3e7062' : '#28594d');
        rect(x - 4, y + 47, 8, 80, '#28594d');
      }
      rect(0, 130, 724, 260, ink);
      rect(0, 108, 724, 23, '#457650');
      for (let i = 0; i < 42; i++) rect(i * 17, 105 + Math.sin(i) * 6, 7, 12, '#659f57');
      if (a.rain && a.stage === 'walk')
        for (let i = 0; i < 54; i++) {
          const y = (i * 73 + t * 220) % 114;
          line(i * 14, y, i * 14 - 4, y + 11, '#c2edfb', 2);
        }
      rect(27, 21, 353, 67, ink);
      text(seasons[s.page][0], 43, 42, 24, cream, 'left');
      text(camp ? 'TRAIL MAP' : trails[a.trail][0].toUpperCase(), 43, 69, 19, leaf, 'left');
      rect(585, 61, 86, 62, '#bd7143');
      rect(579, 56, 98, 14, '#603637');
      rect(607, 88, 21, 35, ink);
      rect(640, 84, 18, 19, gold);
      for (let i = 0; i < 9; i++) rect(582 + i * 11, 45, 11, 24, i % 2 ? cream : '#d3504e');
      for (let i = 0; i < 4; i++)
        if (owns(a, i)) text(['Coat', 'Snip', 'Book', 'Pack'][i], 408 + i * 45, 101, 15, gold);
      if (camp) {
        const stats = ['c', 'h', 'm', 'b', 'r', 's', 't'];
        stats.forEach((k, i) => icon(k, 240 + i * 72, 159, 0.83));
        for (let j = 0; j < 4; j++) {
          const y = 202 + j * 43;
          rect(9, y - 18, 706, 38, j % 2 ? '#2b4845' : '#243d3f');
          text(j + 1 + ' ' + trails[j][0], 21, y, 20, cream, 'left');
          for (let i = 0; i < stats.length; i++) {
            const n = deckFor(a, j).split(stats[i]).length - 1;
            text(n, 240 + i * 72, y, 22, cards[stats[i]][2]);
          }
        }
        stats.forEach((k, i) => text(cards[k][0], 240 + i * 72, 370, 21, cream));
      } else {
        const needed = owns(a, 0) ? 3 : 2;
        text('Basket  ' + a.basket.length + ' / ' + limit(a), 23, 155, 23, cream, 'left');
        text(
          'Rain  ' + a.rain + ' / ' + needed,
          698,
          155,
          22,
          a.rain === needed - 1 ? red : cream,
          'right',
        );
        text((a.saved ? a.net : cash(a).total) + ' coins', 370, 155, 23, gold);
        for (let i = 0; i < limit(a); i++) {
          const x = 67 + i * 74;
          rect(x - 31, 183, 63, 68, '#845038');
          rect(x - 27, 187, 55, 59, ink);
          if (a.basket[i]) icon(a.basket[i], x, 220, 1.25);
        }
        const last = a.pack.at(-1);
        if (last) {
          icon(last, 620, 208, 1.22 + flash * 0.35);
          text(cards[last][0], 620, 246, 19, cards[last][2]);
        }
        if (a.stage === 'walk') {
          text('LEFT ON TRAIL', 25, 285, 20, leaf, 'left');
          text('Trio +' + cash(a).trio + '   Pairs +' + cash(a).pair, 695, 285, 20, cream, 'right');
          Object.entries(cards).forEach(([k, [name, , col]], i) => {
            const x = 60 + i * 100;
            icon(k, x - 14, 332, 0.82);
            text(a.deck.split(k).length - 1, x + 17, 332, 24, col);
            text(name, x, 368, 19, cream);
          });
        } else {
          text(
            end
              ? goal(a)
                ? '★ MARKET SUPPLIED'
                : 'MARKET CLOSED'
              : a.saved
                ? 'CAUGHT IN THE RAIN'
                : 'AT THE MARKET',
            362,
            303,
            29,
            cream,
          );
          text('+' + a.net + ' coins   ·   ' + a.bank + ' in the bank', 362, 352, 24, gold);
        }
      }
    }
    load(s.page);
    loop(drawScene);
  }
  if (typeof module !== 'undefined')
    module.exports = { grove, act, cash, goal, start, replay, order, limit, seasons, seeds, trails };
  else root.Cabinets.games.grove = grove;
})(globalThis);
