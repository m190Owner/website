(function (root) {
  'use strict';
  const routes = [
    ['Honey Road', 'ABCDA', 3, 14],
    ['Blue Pass', 'BADCB', 3, 18],
    ['Salt Lake', 'ACDBCA', 3, 12],
    ['The Palms', 'DCABAD', 4, 17],
    ['Tea Trail', 'BDACBDA', 4, 20],
    ['Red Canyon', 'CADECBA', 4, 14],
    ['Cold Spring', 'ECDABCEA', 5, 24],
    ['Dust Road', 'BEADCEBC', 5, 22],
    ['The Oasis', 'CADBECBDA', 5, 17],
    ['Sea of Sand', 'EADCBEACDE', 6, 24],
  ];
  const cities = ['Aram', 'Beryl', 'Cinder', 'Dawn', 'Eden'];
  const goods = ['Dates', 'Tea', 'Silk', 'Salt'];
  const rates = [
    [2, 7, 11, 5],
    [6, 4, 14, 4],
    [5, 9, 9, 7],
    [9, 6, 16, 2],
    [4, 11, 13, 8],
  ];
  const weight = [1, 1, 2, 1];
  function market(k, j, seed = 0) {
    const road = routes[k][1],
      i = road.charCodeAt(j) - 65;
    const code = (k * 13 + j * 7 + seed * 3 + Math.floor(seed / 17)) % 11;
    const price = rates[i].map((p, h) =>
      Math.max(
        1,
        p +
          (code === h ? 3 : code === h + 4 ? -2 : 0) +
          (seed ? (Math.floor(seed / (h + 1) + 3 * j * (h + 1)) % 5) - 2 : 0),
      ),
    );
    const days = j === road.length - 1 ? 0 : k < 2 ? 1 : 1 + Number((j + k + seed) % 3 === 0);
    const toll = days && k >= 3 ? 1 + (code % 3) : 0;
    return { name: cities[i], price, days, toll };
  }
  function start(k, seed = 0) {
    return {
      k,
      seed,
      j: 0,
      cash: routes[k][3],
      cargo: [0, 0, 0, 0],
      space: routes[k][2],
      age: 0,
      loss: 0,
      done: false,
    };
  }
  // One transaction per town. Buy a bundle, sell an entire stack or move on without trading.
  // Unsold dates last two days. Remaining cargo sells automatically at the destination.
  function stock(t, h) {
    return t.k < 2 ? 3 : 1 + ((t.seed + t.k * 2 + t.j * 3 + h * 5) % 4);
  }
  function trade(t, m) {
    if (t.done || !Number.isInteger(m) || m < 0 || m > 28) return;
    const { k, j, seed } = t;
    const shop = market(k, j, seed),
      v = { ...t, cargo: t.cargo.slice() };
    const h = Math.floor(m / 6),
      qty = (m % 6) + 1;
    if (m < 24) {
      if (
        qty > stock(t, h) ||
        t.space < qty * weight[h] ||
        (h === 0 && t.cargo[0]) ||
        t.cash < shop.price[h] * qty
      )
        return;
      v.cargo[h] += qty;
      v.cash -= shop.price[h] * qty;
      v.space -= qty * weight[h];
    } else if (m < 28) {
      const a = m - 24;
      if (!v.cargo[a]) return;
      v.cash += shop.price[a] * v.cargo[a];
      v.space += weight[a] * v.cargo[a];
      v.cargo[a] = 0;
    }
    if (t.j === routes[k][1].length - 1 || v.cash < shop.toll) return;
    v.cash -= shop.toll;
    v.j++;
    v.age = v.cargo[0] ? t.age + shop.days : 0;
    if (v.age > 2) {
      v.loss += v.cargo[0];
      v.space += v.cargo[0];
      v.cargo[0] = 0;
      v.age = 0;
    }
    if (v.j === routes[k][1].length - 1) {
      const { price } = market(k, v.j, seed);
      v.cash += v.cargo.reduce((sum, q, a) => sum + q * price[a], 0);
      v.cargo.fill(0);
      v.space = routes[k][2];
      v.done = true;
      v.age = 0;
    }
    return v;
  }
  function replay(k, log, seed = 0) {
    let t = start(k, seed);
    for (const m of log) t = trade(t, m) || t;
    return t;
  }
  function solve(t) {
    let list = [{ t, path: [] }];
    while (list.length && !list[0].t.done) {
      const seen = new Map();
      for (const a of list)
        for (let m = 0; m <= 28; m++) {
          const v = trade(a.t, m);
          if (!v) continue;
          const key = v.cargo.join('') + v.age;
          if (!seen.has(key) || seen.get(key).t.cash < v.cash)
            seen.set(key, { t: v, path: [...a.path, m] });
        }
      list = Array.from(seen.values());
    }
    return list[0];
  }
  const optima = [47, 51, 34, 44, 38, 31, 62, 73, 69, 96],
    targets = optima.map((v) => Math.ceil(0.8 * v));
  function bazaar(u) {
    const { s, metrics, score, say, canvas, button, hotkeys, guide } = u;
    const { c, point, rect, text, dot, line } = canvas(
      'Caravan route. Tap a town to inspect it. Pick a product to trade in the current market.',
      740,
      500,
    );
    const ink = '#231932',
      gold = '#ffcf66',
      white = '#fff0d9',
      mint = '#a1edbc',
      pink = '#ff8a94',
      dust = '#56324a';
    let t,
      shop,
      peek,
      h = 0,
      qty = 1,
      goal,
      perfect,
      stuck;
    const i = () => s.page + (s.free ? 10 : 0),
      log = () => s.logs[i()],
      seed = () => (s.free ? s.seeds[s.page] : 0);
    const road = () => routes[s.page][1],
      visit = (j) => market(s.page, j, seed()),
      cost = (m) => Math.floor(m / 6);
    const describe = (m) =>
      m === 28
        ? 'Pass'
        : m >= 24
          ? 'Sell all ' + goods[m - 24]
          : 'Buy ' + ((m % 6) + 1) + ' ' + goods[cost(m)];
    const tradeBuy = () => h * 6 + qty - 1;
    function goodsIcon(j, x, y) {
      if (j === 0) {
        for (let b = -1; b <= 1; b++) {
          dot(x + b * 10, y + b * b * 6, 8, '#d88244');
          dot(x + b * 10 - 2, y + b * b * 6 - 2, 3, gold);
        }
        line(x, y - 7, x + 10, y - 17, mint, 5);
      }
      if (j === 1) {
        for (let b = 0; b < 3; b++) line(x - 10 + b * 10, y + 7, x - 15 + b * 15, y - 9, mint, 9);
        line(x - 12, y + 12, x + 12, y + 12, gold, 4);
      }
      if (j === 2) {
        rect(x - 17, y - 12, 32, 25, pink);
        dot(x + 13, y, 13, white);
        dot(x + 13, y, 8, dust);
      }
      if (j === 3) for (let a = 0; a < 15; a++) rect(x - a, y - 10 + a * 1.5, a * 2, 2, white);
    }
    function draw() {
      rect(0, 0, 740, 500, ink);
      rect(0, 0, 740, 109, '#854459');
      dot(637, 48, 33, '#ffbd71');
      for (let a = 0; a < 740; a += 4) {
        const y = 78 + 12 * Math.sin(a / 63);
        rect(a, y, 4, 110 - y, '#bc6a4a');
      }
      const dx = 690 / road().length;
      for (let j = 0; j < road().length; j++) {
        const x = 25 + dx * (j + 0.5),
          y = 52 + 13 * Math.cos(j * 1.7);
        if (j) line(x - dx, 52 + 13 * Math.cos((j - 1) * 1.7), x, y, ink, 5);
      }
      for (let j = 0; j < road().length; j++) {
        const x = 25 + dx * (j + 0.5),
          y = 52 + 13 * Math.cos(j * 1.7);
        dot(x, y, 24, peek === j ? mint : ink);
        dot(x, y, 20, t.j === j ? gold : j < t.j ? dust : ink);
        text(road()[j], x, y, 24, t.j === j ? ink : white);
        if (t.j === j) rect(x - 12, y + 27, 24, 6, gold);
      }
      const later = visit(peek);
      text(shop.name, 16, 135, 27, gold, 'left');
      text(t.done ? 'Caravan home' : shop.days + 'd  •  Toll ' + shop.toll, 368, 135, 22, white);
      text(later.name, 720, 135, 26, mint, 'right');
      ['Cargo', 'Held', 'Space', 'Stock', 'Here', 'Peek'].forEach((label, j) =>
        text(label, [86, 229, 340, 450, 565, 675][j], 176, 21, j === 5 ? mint : white),
      );
      goods.forEach((name, j) => {
        const y = 223 + j * 59;
        rect(8, y - 27, 724, 54, h === j ? '#704356' : '#362942');
        if (h === j) rect(8, y - 27, 6, 54, gold);
        goodsIcon(j, 42, y);
        text(name, 74, y, 23, white, 'left');
        const spoiled = j === 0 && t.cargo[0] && t.age + shop.days > 2;
        text(
          t.cargo[j] + (!j && t.cargo[0] ? '(' + t.age + 'd)' : ''),
          229,
          y,
          22,
          spoiled ? pink : gold,
        );
        text(weight[j], 340, y, 23, white);
        text(stock(t, j), 450, y, 23, white);
        text(shop.price[j], 565, y, 25, gold);
        text(later.price[j], 675, y, 25, mint);
      });
      const buy = trade(t, tradeBuy()),
        sell = trade(t, 24 + h);
      const summary = t.done
        ? 'Sold out  •  ' + t.cash + ' coins'
        : stuck
          ? 'Road closed  •  Undo a stop'
          : 'Buy ' +
            qty +
            ' for ' +
            qty * shop.price[h] +
            '   /   Sell ' +
            t.cargo[h] +
            ' for ' +
            t.cargo[h] * shop.price[h];
      text(summary, 370, 465, 24, t.done || buy || sell ? gold : pink);
    }
    function refresh(msg, action = 0) {
      shop = visit(t.j);
      stuck = !t.done && !Array.from({ length: 29 }, (_, m) => trade(t, m)).some(Boolean);
      if (t.done) s.best[i()] = Math.max(s.best[i()], t.cash);
      metrics(
        ['Route', s.page + 1 + '/10'],
        ['Coins', t.cash + '/' + goal],
        ['Space left', t.space],
        ['Gold', perfect],
      );
      buy.disabled = !trade(t, tradeBuy());
      sell.disabled = !trade(t, 24 + h);
      skip.disabled = !trade(t, 28);
      group.textContent = 'Qty ' + qty;
      mode.textContent = s.free ? 'Back to tour' : 'Practice';
      shuffle.hidden = !s.free;
      const risk = t.cargo[0] && t.age + shop.days > 2;
      say(
        t.done
          ? (t.cash >= perfect
              ? 'Perfect finish! '
              : t.cash >= goal
                ? 'Contract met! '
                : 'Below target. ') +
              t.loss +
              (t.loss === 1 ? ' date spoiled. Best finish ' : ' dates spoiled. Best finish ') +
              s.best[i()] +
              '.'
          : stuck
            ? 'You cannot pay the toll. Undo the last stop.'
            : msg ||
              (risk
                ? 'Your dates spoil on this leg. Sell now to save them.'
                : !s.free && !s.page && !t.j
                  ? 'Scout ahead. Salt costs 2 at Beryl and sells for 10 in Cinder.'
                  : routes[s.page][0] + ' · One trade per stop. The destination buys everything.'),
      );
      score(routes.filter((r, j) => s.best[j] >= targets[j]).length, action);
      draw();
    }
    function load() {
      t = replay(s.page, log(), seed());
      peek = Math.min(road().length - 1, t.j + 1);
      perfect = optima[s.page];
      if (s.free) perfect = solve(start(s.page, seed()))?.t.cash ?? perfect;
      goal = s.free ? Math.ceil(perfect * 0.8) : targets[s.page];
      qty = 1;
      h = 0;
      refresh();
    }
    function move(m) {
      const next = trade(t, m);
      if (!next) return;
      const lost = next.loss - t.loss;
      log().push(m);
      t = next;
      peek = Math.min(road().length - 1, t.j + 1);
      qty = 1;
      refresh(
        lost ? lost + (lost === 1 ? ' date spoiled on the road.' : ' dates spoiled on the road.') : '',
        1,
      );
    }
    function select(j) {
      h = j;
      qty = 1;
      refresh(
        goods[j] +
          (j === 0
            ? ' spoil after two travel days. Sell before the third.'
            : j === 2
              ? ' takes two spaces per bolt.'
              : ' takes one space per unit.'),
      );
    }
    function advise() {
      if (t.done) return;
      const result = solve(t);
      if (!result) return say('No affordable route home from here. Undo the last stop.');
      const m = result.path[0];
      if (m !== 28) {
        h = m >= 24 ? m - 24 : cost(m);
        qty = m >= 24 ? 1 : (m % 6) + 1;
      }
      refresh(describe(m) + ' here. Best possible finish from this point is ' + result.t.cash + '.');
    }
    const cycle = () => {
      qty = (qty % routes[s.page][2]) + 1;
      refresh();
    };
    const page = (d) => () => {
      s.page = (s.page + 10 + d) % 10;
      load();
    };
    const inspect = (d) => () => {
      peek = (peek + road().length + d) % road().length;
      refresh('Mint prices are for stop ' + (peek + 1) + '. Trades always use the gold column.');
    };
    const back = () => {
        log().pop();
        load();
      },
      reset = () => {
        log().length = 0;
        load();
      },
      practice = () => {
        s.free = !s.free;
        load();
      };
    const group = button('', cycle),
      buy = button('Buy', () => move(tradeBuy())),
      sell = button('Sell all', () => move(24 + h)),
      skip = button('Pass', () => move(28));
    button('Scout', inspect(1));
    button('Advice', advise);
    button('Undo', back);
    button('Restart route', reset);
    const mode = button('', practice),
      shuffle = button('New prices', () => {
        s.seeds[s.page] = 1 + Math.floor(Math.random() * 9000);
        s.best[i()] = 0;
        reset();
      });
    button('Previous', page(-1));
    button('Next route', page(1));
    hotkeys({
      1: () => select(0),
      2: () => select(1),
      3: () => select(2),
      4: () => select(3),
      ArrowRight: inspect(1),
      ArrowLeft: inspect(-1),
      q: cycle,
      b: () => move(tradeBuy()),
      s: () => move(24 + h),
      x: () => move(28),
      h: advise,
      z: back,
      m: practice,
      n: page(1),
      p: page(-1),
    });
    c.onpointerdown = (e) => {
      const [x, y] = point(e);
      if (y < 110) {
        peek = Math.max(0, Math.min(road().length - 1, Math.floor(((x - 25) * road().length) / 690)));
        return refresh(
          'Scouting ' +
            visit(peek).name +
            ' at stop ' +
            (peek + 1) +
            '. ' +
            visit(peek).days +
            (visit(peek).days === 1 ? ' travel day and ' : ' travel days and ') +
            visit(peek).toll +
            ' toll after this stop.',
        );
      }
      if (y >= 194 && y < 430) select(Math.floor((y - 194) / 59));
    };
    guide(
      'Make the coin target. Each stop allows one purchase, a sale of one entire stack or a pass. Travel and tolls follow automatically. Tap towns or use arrows to scout. Dates last two days. Finish with a full sale. 1–4 pick goods, Q changes quantity, B buys, S sells, X passes. Z undoes, H advises, N/P change routes. Practice has fresh prices and separate records.',
    );
    load();
  }
  if (typeof module !== 'undefined')
    module.exports = { bazaar, market, start, trade, solve, replay, targets, optima, routes };
  else root.Cabinets.games.bazaar = bazaar;
})(globalThis);
