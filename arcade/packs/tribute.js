(function (root) {
  'use strict';
  const bit = (n) => 1 << (n - 1);
  function coins(mask) {
    const out = [];
    while (mask) {
      const n = mask & -mask;
      out.push(32 - Math.clz32(n));
      mask ^= n;
    }
    return out;
  }
  const sum = (mask) => coins(mask).reduce((a, b) => a + b, 0);
  const divisors = Array.from({ length: 25 }, (_, i) =>
    coins(i ? bit(i) - 1 : 0).reduce((m, j) => (i % j ? m : m | bit(j)), 0),
  );
  // Use your seal to leave the largest divisor on the board, provided
  // that the goblin still gets paid at least one coin.
  function table([name, n, missing = [], seal = false, par = 0]) {
    const mask = missing.reduce((m, i) => m & ~bit(i), bit(n + 1) - 1);
    return { name, n, mask, seal, par, total: sum(mask) };
  }
  function start(f) {
    return { left: f.mask, seal: f.seal, bank: 0, tax: 0, count: 0 };
  }
  function deal(a, pick) {
    const save = pick > 24,
      n = save ? pick - 24 : pick;
    if (!Number.isInteger(pick) || n < 1 || n > 24 || !(a.left & bit(n))) return null;
    let paid = a.left & divisors[n];
    if (!paid) return null;
    let keep = 0;
    if (save) {
      if (!a.seal || !(paid & (paid - 1))) return null;
      keep = 32 - Math.clz32(paid);
      paid ^= bit(keep);
    }
    return { paid, keep, n };
  }
  function take(a, pick) {
    const d = deal(a, pick);
    if (!d) return null;
    return {
      ...d,
      left: a.left & ~(d.paid | bit(d.n)),
      bank: a.bank + d.n,
      tax: a.tax + sum(d.paid),
      seal: a.seal && !d.keep,
      count: a.count + 1,
    };
  }
  const over = (a) => !coins(a.left).some((n) => a.left & divisors[n]);
  function replay(f, log) {
    let a = start(f);
    for (const p of log) {
      const next = take(a, p);
      if (!next) break;
      a = next;
    }
    return a;
  }
  function solve(f, r = start(f)) {
    const memo = new Map();
    function best(a) {
      const key = a.left * 2 + Number(a.seal);
      if (memo.has(key)) return memo.get(key);
      let out = { gain: 0, path: [] };
      for (const n of coins(a.left)) {
        if (!(a.left & divisors[n])) continue;
        for (const p of a.seal ? [n, n + 24] : [n]) {
          const b = take(a, p);
          if (!b) continue;
          const tail = best(b);
          if (n + tail.gain > out.gain) out = { gain: n + tail.gain, path: [p, ...tail.path] };
        }
      }
      memo.set(key, out);
      return out;
    }
    return best(r);
  }
  const tables = [
    ['The ford', 6, [], false, 15],
    ['Old mill', 8, [], false, 21],
    ['Bridge', 10, [], false, 40],
    ['Catacomb', 12, [1], false, 39],
    ['Merchant', 12, [], false, 50],
    ['The keep', 13, [6], true, 52],
    ['Toll road', 15, [9, 6], true, 72],
    ['Tea house', 16, [9, 1], true, 75],
    ['Harbor', 18, [9, 8], true, 102],
    ['Bakery', 20, [4, 8, 9], true, 114],
    ['South gate', 22, [10, 4], true, 157],
    ['Citadel', 24, [], true, 185],
  ].map(table);
  function stars(f, a) {
    if (!over(a) || a.bank * 2 <= f.total) return 0;
    return 1 + Number(a.bank * 10 >= 9 * f.par) + Number(a.bank >= f.par);
  }
  function tribute(u) {
    const { s, metrics, button, hotkeys, canvas, say, guide, loop, score } = u;
    const { c, ctx, rect, dot, line, text, point } = canvas('Vault of divisible coins', 820, 462);
    const ink = '#21152c',
      wine = '#46283c',
      gold = '#ffd863',
      pink = '#ff876e',
      mint = '#82ecbe',
      white = '#fff7de',
      shadow = '#130f1d';
    let f,
      a,
      n,
      save = false,
      film = -1,
      tip = '',
      fly = null;
    const log = () => s.logs[s.page],
      record = () => s.best[s.page];
    const pick = () => n + (save ? 24 : 0);
    const moves = () => coins(a.left).filter((i) => deal(a, i));
    function pos(i) {
      const w = Math.min(6, Math.ceil(f.n / Math.ceil(f.n / 6))),
        h = Math.ceil(f.n / w);
      return [
        284 + (((i - 1) % w) - (w - 1) / 2) * 89,
        229 + (Math.floor((i - 1) / w) - (h - 1) / 2) * 88,
      ];
    }
    function coin(i, x, y, col, size = 1) {
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(size, size);
      dot(0, 4, 37, shadow);
      dot(0, 0, 36, col);
      dot(0, 0, 30, ink);
      dot(0, 0, 27, col);
      text(i, 0, 1, 29, ink);
      ctx.restore();
    }
    function draw() {
      rect(0, 0, 820, 462, ink);
      rect(10, 10, 549, 442, wine);
      const d = deal(a, pick()),
        past = film >= 0,
        done = over(a);
      text(f.name, 283, 37, 28, white);
      for (let i = 1; i <= f.n; i++) {
        const [x, y] = pos(i);
        if (!(bit(i) & f.mask)) {
          text('–', x, y, 28, '#865268');
          continue;
        }
        if (!(bit(i) & a.left)) {
          dot(x, y, 35, ink);
          text(i, x, y, 23, '#80546f');
          continue;
        }
        if (n === i) dot(x, y, 43, white);
        const col = done
          ? pink
          : d?.paid & bit(i)
            ? pink
            : d?.keep === i
              ? mint
              : i === n
                ? gold
                : deal(a, i)
                  ? '#e7b251'
                  : '#948093';
        coin(i, x, y, col);
      }
      text(
        done
          ? 'Vault closed'
          : past
            ? 'REPLAY'
            : d
              ? 'You +' + n + '     Goblin +' + sum(d.paid)
              : 'Choose a gold coin',
        284,
        425,
        23,
        white,
      );
      rect(573, 10, 236, 442, '#332041');
      const smiling = done ? f.total - a.bank >= a.bank : d && sum(d.paid) >= n;
      for (const dir of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(691 + dir * 39, 98);
        ctx.lineTo(691 + dir * 103, 50);
        ctx.lineTo(691 + dir * 59, 131);
        ctx.closePath();
        ctx.fillStyle = '#4bb787';
        ctx.fill();
      }
      dot(691, 105, 70, mint);
      for (const dir of [-1, 1]) {
        dot(691 + dir * 29, 98, 19, white);
        dot(691 + dir * 25, 99, 10, ink);
        dot(691 + dir * 22, 95, 3, white);
        line(691 + dir * 11, 83, 691 + dir * 43, 69, ink, 7);
      }
      line(670, 137, 691, smiling ? 148 : 130, ink, 6);
      line(712, 137, 691, smiling ? 148 : 130, ink, 6);
      rect(632, 47, 118, 15, '#b64b63');
      rect(649, 31, 84, 20, '#ca6170');
      dot(691, 49, 11, gold);
      text(done ? 'Final split' : 'Tribute', 691, 211, 25, white);
      if (done) {
        text(a.bank + ' to ' + (f.total - a.bank), 691, 259, 24, gold);
        text(stars(f, a) ? '★'.repeat(stars(f, a)) : 'Retry', 691, 307, 32, gold);
      } else if (past) {
        text(film ? 'Took ' + a.n : 'Start', 691, 264, 25, gold);
        text('Move ' + film, 691, 309, 23, white);
      } else if (d) {
        const list = coins(d.paid);
        for (let j = 0; j < list.length; j++)
          coin(list[j], 610 + (j % 4) * 53, 258 + Math.floor(j / 4) * 53, pink, 0.68);
      }
      text(
        f.seal ? (a.seal ? (save ? 'Keep ' + d?.keep : 'Seal ready') : 'Seal used') : 'No seal',
        691,
        371,
        22,
        mint,
      );
      text('Best ' + replay(f, record()).bank, 691, 418, 24, gold);
      if (fly) {
        const blend = fly.t;
        for (const i of [fly.n, ...coins(fly.paid)]) {
          const [x, y] = pos(i);
          coin(
            i,
            x + (i === fly.n ? 286 - x : 691 - x) * blend,
            y + ((i === fly.n ? 430 : 118) - y) * blend - 55 * Math.sin(Math.PI * blend),
            i === fly.n ? gold : pink,
            1 - 0.65 * blend,
          );
        }
      }
    }
    function show(action = 0) {
      const done = over(a),
        past = film >= 0,
        d = deal(a, pick()),
        locked = done || past;
      if (!past && done && a.bank > replay(f, record()).bank) s.best[s.page] = log().slice();
      prev.disabled = next.disabled = locked;
      seal.hidden = !f.seal;
      seal.disabled = locked || !deal(a, n + 24);
      seal.textContent = save ? 'Unseal' : 'Use seal';
      claim.disabled = locked || !d;
      claim.textContent = d ? 'Take ' + n : 'Take';
      undo.disabled = reset.disabled = past || !log().length;
      hint.disabled = locked;
      filmButton.disabled = !record().length;
      filmButton.textContent = past ? 'Return' : 'Best run';
      back.hidden = step.hidden = !past;
      back.disabled = film <= 0;
      step.disabled = !past || film === record().length;
      const tax = done ? f.total - a.bank : a.tax;
      metrics(['Vault', s.page + 1 + '/12'], ['You', a.bank], ['Goblin', tax], ['Perfect', f.par]);
      const msg = past
        ? 'Best run. Step through the tribute payments.'
        : done
          ? stars(f, a)
            ? 'You won! ' + stars(f, a) + '/3 stars. N for next.'
            : 'The goblin kept the leftovers. Undo or try again.'
          : tip ||
            (d
              ? 'Take ' +
                n +
                '. Pay ' +
                coins(d.paid).join(', ') +
                (d.keep ? '. Keep ' + d.keep + ' in play.' : '.')
              : 'No divisor left to pay with. Choose a gold coin.');
      say(msg);
      c.setAttribute(
        'aria-label',
        f.name +
          '. ' +
          msg +
          ' Available coins ' +
          (moves().join(', ') || 'none') +
          '. Remaining value ' +
          sum(a.left),
      );
      draw();
      score(
        s.best.reduce((sum, row, i) => sum + stars(tables[i], replay(tables[i], row)), 0),
        action,
      );
    }
    function focus(i) {
      if (film >= 0 || over(a)) return;
      n = i;
      save = false;
      tip = '';
      fly = null;
      show();
    }
    function cycle(dir) {
      const list = moves();
      focus(
        dir === 1 ? list.find((i) => i > n) || list[0] : list.filter((i) => i < n).pop() || list.at(-1),
      );
    }
    function collect() {
      const b = take(a, pick());
      if (!b || film >= 0) return;
      log().push(pick());
      a = b;
      fly = { n: a.n, paid: a.paid, t: 0 };
      tip = '';
      save = false;
      n = moves().at(-1) || 0;
      show(1);
    }
    const prev = button('← Coin', () => cycle(-1)),
      next = button('Coin →', () => cycle(1));
    const claim = button('Take', collect);
    const seal = button('Use seal', () => {
      save = !save;
      tip = '';
      show();
    });
    const undo = button('Undo', () => {
        log().pop();
        open(0);
      }),
      reset = button('Retry', () => {
        log().length = 0;
        open(0);
      });
    const hint = button('Hint', () => {
      const plan = solve(f, a),
        p = plan.path[0];
      focus(p > 24 ? p - 24 : p);
      save = p > 24;
      tip =
        'Try ' +
        n +
        (save ? ' with the seal' : '') +
        '. Best possible total ' +
        (a.bank + plan.gain) +
        '.';
      show();
    });
    const filmButton = button('Best run', () => {
      if (film >= 0) open(0);
      else review(0);
    });
    const step = button('Step', () => review(film + 1)),
      back = button('Back', () => review(film - 1));
    button('Previous', () => open(-1));
    button('Next vault', () => open(1));
    function review(i) {
      film = i;
      fly = null;
      save = false;
      n = 0;
      a = replay(f, record().slice(0, i));
      show();
    }
    function open(dir) {
      s.page = (s.page + dir + 12) % 12;
      f = tables[s.page];
      a = replay(f, log());
      log().length = a.count;
      n = moves().at(-1) || 0;
      save = false;
      tip = '';
      film = -1;
      fly = null;
      show();
    }
    c.onpointerdown = (e) => {
      if (film >= 0 || over(a)) return;
      const [x, y] = point(e);
      for (const i of coins(a.left)) {
        const [u, v] = pos(i);
        if (Math.hypot(x - u, y - v) < 43) {
          focus(i);
          return;
        }
      }
    };
    hotkeys({
      ArrowLeft: () => (film >= 0 ? back.click() : prev.click()),
      ArrowRight: () => (film >= 0 ? step.click() : next.click()),
      Enter: () => claim.click(),
      s: () => seal.click(),
      u: () => undo.click(),
      r: () => reset.click(),
      v: () => filmButton.click(),
      h: () => hint.click(),
      j: () => open(-1),
      n: () => open(1),
    });
    loop((dt) => {
      if (fly) {
        fly.t += dt * 2.9;
        if (fly.t >= 1) fly = null;
        draw();
      }
    });
    guide(
      'Win more than half the vault. Take a gold coin and the goblin gets every smaller coin still in play that divides it evenly. You must pay at least one. When no move remains the goblin takes everything left. Choose with arrows, then Enter, or tap a coin then Take. From vault 6 use S once to spare the largest divisor if another can pay. H hints, U undoes, V replays, R retries and N/J change vaults. Win with 90% of perfect for two stars, match it for three.',
    );
    s.best.forEach((row, i) => {
      const a = replay(tables[i], row);
      if (!over(a) || a.count !== row.length) s.best[i] = [];
    });
    open(0);
  }
  if (typeof module !== 'undefined')
    module.exports = { tribute, tables, coins, sum, start, deal, take, over, replay, solve, stars };
  else root.Cabinets.games.tribute = tribute;
})(globalThis);
