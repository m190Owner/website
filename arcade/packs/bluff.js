(function (root) {
  'use strict';
  // Color, starting dice, probability required to believe a claim, appetite for bluffing, wild face, exact calls.
  const flock = [
    ['Pip', '#a8e279', 3, 0.16, 0.08, 0, 0, 'Often copies your face.'],
    ['Sable', '#cca2fa', 4, 0.64, 0.06, 0, 0, 'Calls early. Bid what you hold.'],
    ['Penny', '#ff957b', 4, 0.32, 0.55, 0, 0, 'Often raises both count and face.'],
    ['Drift', '#a5ebff', 4, 0.45, 0.12, 1, 0, 'Counts wild ones carefully.'],
    ['Mica', '#ffe077', 5, 0.4, 0.22, 0, 0.65, 'Has an eye for exact counts.'],
    ['Ruby', '#ff7b92', 5, 0.29, 0.65, 6, 0.43, 'Bluffs with wild sixes.'],
    ['Coast', '#61ddd0', 5, 0.58, 0.22, 2, 0.55, 'Dislikes guesses. Twos are wild.'],
    ['Vesper', '#dbafff', 5, 0.47, 0.33, -1, 0.8, 'New wild face every hand.'],
  ];
  const face = (b) => ((b - 1) % 6) + 1,
    qty = (b) => Math.ceil(b / 6);
  const claim = (b) => qty(b) + ' × ' + face(b);
  function match(d, f, w) {
    return d === f || d === w;
  }
  function count(dice, f, w) {
    return dice.filter((d) => match(d, f, w)).length;
  }
  function odds(dice, unknown, b, w) {
    const f = face(b),
      need = qty(b) - count(dice, f, w),
      p = w && w !== f ? 1 / 3 : 1 / 6;
    let atLeast = 0,
      exact = 0,
      comb = 1;
    for (let j = 0; j <= unknown; j++) {
      const v = comb * Math.pow(p, j) * Math.pow(1 - p, unknown - j);
      if (j === need) exact = v;
      if (j >= need) atLeast += v;
      comb *= (unknown - j) / (j + 1);
    }
    return { atLeast: Math.min(1, atLeast), exact };
  }
  function deal(t) {
    t.round++;
    t.bids = [];
    t.result = null;
    t.dice = t.left.map((n) => Array.from({ length: n }, () => 1 + Math.floor(t.rand() * 6)));
    t.wild = t.bird[5] < 0 ? 1 + Math.floor(t.rand() * 6) : t.bird[5];
    t.max = 6 * (t.left[0] + t.left[1]);
  }
  function reveal(t, caller, action) {
    const bid = t.bids.at(-1).bid,
      actual = count(t.dice.flat(), face(bid), t.wild);
    const right = action === -1 ? actual === qty(bid) : actual < qty(bid);
    const loser = right ? 1 - caller : caller;
    t.left[loser] = Math.max(0, t.left[loser] - (action === -1 ? 2 : 1));
    t.result = { bid, action, caller, actual, loser, right };
    if (!t.left[loser]) t.winner = 1 - loser;
  }
  function rival(t) {
    const [, , , doubt, risk] = t.bird,
      prev = t.bids.at(-1)?.bid || 0;
    // The rookies have conspicuous tells. Pip copies the face, while Penny overstates pairs.
    if (prev && prev < t.max && t.bird === flock[0] && t.rand() < 0.6) return Math.min(t.max, prev + 6);
    if (prev && prev < t.max && t.bird === flock[1] && t.rand() < 0.4) return 0;
    if (prev && prev < t.max && t.bird === flock[2] && t.rand() < 0.48) return Math.min(t.max, prev + 7);
    const prob = (b) => odds(t.dice[1], t.left[0], b, t.wild);
    if (prev) {
      const { atLeast, exact } = prob(prev);
      if (t.rand() < t.bird[6] && exact > 0.52 && exact > 1 - atLeast) return -1;
      if (prev === t.max || atLeast < doubt + 0.24 * (t.rand() - 0.5)) return 0;
    }
    const bold = t.rand() < risk;
    let best = -Infinity,
      choice = prev + 1;
    for (let b = prev + 1; b <= t.max; b++) {
      const p = prob(b).atLeast,
        inc = qty(b) - qty(prev);
      const utility = p + 0.17 * t.rand() + (bold ? 0.33 : 0.08) * Math.min(2, inc) - 0.015 * (b - prev);
      if (utility > best) {
        best = utility;
        choice = b;
      }
    }
    return choice;
  }
  function play(t, m) {
    if (t.winner !== null) return false;
    if (t.result) {
      if (m !== -2) return false;
      const first = t.result.loser;
      deal(t);
      if (first) t.bids.push({ who: 1, bid: rival(t) });
      return true;
    }
    const last = t.bids.at(-1)?.bid || 0;
    if (m === 0 || m === -1) {
      if (!last) return false;
      reveal(t, 0, m);
      return true;
    }
    if (!Number.isInteger(m) || m <= last || m > t.max) return false;
    t.bids.push({ who: 0, bid: m });
    const reply = rival(t);
    if (reply <= 0) reveal(t, 1, reply);
    else t.bids.push({ who: 1, bid: reply });
    return true;
  }
  function replay(k, seed, log) {
    const bird = flock[k],
      t = {
        bird,
        left: [bird[2], bird[2]],
        round: 0,
        winner: null,
        rand: () => (seed = (seed * 16807) % 2147483647) / 2147483647,
      };
    deal(t);
    for (const m of log) play(t, m);
    return t;
  }
  function bluff(u) {
    const { s, metrics, button, say, score, hotkeys, canvas, guide } = u;
    const { rect, text, dot, line, c, point } = canvas(
      'Bird table. Choose a die face along the bottom to set your bid.',
      660,
      472,
    );
    const ink = '#1c1732',
      cream = '#fff0ce',
      gold = '#ffc959',
      felt = '#144248',
      green = '#79fbd0',
      rose = '#ff8390';
    let t,
      bid = 1;
    const log = () => s.logs[s.page],
      last = () => t.bids.at(-1)?.bid || 0;
    function dice(x, y, d, col, active = false) {
      rect(x - 30, y - 27, 60, 60, ink);
      rect(x - 28, y - 28, 56, 55, col);
      if (!d) return text('?', x, y, 34, cream);
      const p = (a, b) => dot(x + a * 15, y + b * 15, 5, ink);
      if (d % 2) p(0, 0);
      if (d >= 2) {
        p(-1, -1);
        p(1, 1);
      }
      if (d >= 4) {
        p(-1, 1);
        p(1, -1);
      }
      if (d === 6) {
        p(1, 0);
        p(-1, 0);
      }
      if (active) rect(x - 28, y + 32, 56, 5, gold);
    }
    function draw() {
      const [name, color] = t.bird,
        r = t.result;
      rect(0, 0, 660, 472, ink);
      rect(0, 62, 660, 266, felt);
      for (let j = 0; j < 7; j++)
        for (let i = 0; i < 15; i++) dot(16 + 45 * i, 76 + 39 * j, 2, '#83dcb921');
      text(name, 22, 31, 30, color, 'left');
      text(t.wild ? 'WILD ' + t.wild : 'NO WILDS', 638, 32, 23, gold, 'right');
      text('HAND ' + t.round, 330, 32, 23, cream);
      // Crown, face, wing and beak.
      const x = 68,
        y = 126;
      for (let j = -1; j <= 1; j++) line(x, y - 26, x + 15 * j, y - 49 + 5 * Math.abs(j), color, 7);
      dot(x, y, 40, color);
      dot(x - 16, y + 14, 22, '#16123344');
      dot(x + 11, y - 9, 14, cream);
      dot(x + 14, y - 10, 7, ink);
      dot(x + 16, y - 13, 2, cream);
      for (let j = 0; j < 6; j++) rect(x + 25, y + j * 3, 36 - 5 * j, 3, gold);
      text('YOU', 68, 276, 27, green);
      for (let h = 0; h <= 1; h++) {
        const a = t.dice[h];
        a.forEach((d, i) => {
          const show = !h || r,
            hit = r && match(d, face(r.bid), t.wild);
          dice(
            360 + (i - (a.length - 1) / 2) * 83,
            h ? 122 : 277,
            show ? d : 0,
            !show ? '#42617b' : hit ? gold : d === t.wild ? color : cream,
            hit,
          );
        });
      }
      rect(0, 179, 660, 51, ink);
      if (r) text('BID ' + claim(r.bid) + '   /   FOUND ' + r.actual, 330, 205, 26, gold);
      else if (!last()) text('Open with a count and a face', 330, 205, 24, cream);
      else
        t.bids
          .slice(-3)
          .reverse()
          .forEach(({ who, bid }, j) =>
            text((who ? name : 'You') + ' ' + claim(bid), 545 - j * 216, 205, 22, j ? '#aba8b8' : gold),
          );
      if (r) {
        text(
          (r.caller ? name : 'You') + (r.action === 0 ? ' called bluff' : ' called exact'),
          330,
          369,
          27,
          cream,
        );
        text(
          t.winner !== null
            ? t.winner === 0
              ? 'YOU WIN'
              : 'RIVAL WINS'
            : (r.loser ? name : 'You') +
                ' lose' +
                (r.loser ? 's' : '') +
                (r.action === 0 ? ' one die' : ' two dice'),
          330,
          426,
          30,
          r.loser ? green : rose,
        );
      } else {
        text(bid > t.max ? 'Challenge required' : 'Your bid   ' + claim(bid), 330, 356, 26, green);
        for (let d = 1; d <= 6; d++)
          dice(
            55 + 110 * (d - 1),
            420,
            d,
            bid <= t.max && face(bid) === d ? gold : d === t.wild ? color : cream,
          );
      }
    }
    function update(action = 0) {
      const [name, , , , , , , style] = t.bird,
        r = t.result,
        valid = !r && bid <= t.max;
      metrics(
        ['Rival', s.page + 1 + '/8'],
        ['Your dice', t.left[0]],
        [name, t.left[1]],
        ['Best', s.best[s.page] || '—'],
      );
      for (const b of [down, up, offer]) b.disabled = !valid;
      down.disabled ||= bid - 6 <= last();
      up.disabled ||= bid + 6 > t.max;
      call.disabled = exact.disabled = !!r || !last();
      next.disabled = !r || t.winner !== null;
      offer.textContent = valid ? 'Bid ' + claim(bid) : 'Bid';
      helper.textContent = s.coach ? 'Hide odds' : 'Show odds';
      let msg = style;
      if (r)
        msg =
          (r.actual >= qty(r.bid) ? 'Bid held. ' : 'Bid fell short. ') +
          (t.winner !== null
            ? t.winner === 0
              ? 'Victory! Try another rival or beat your dice record.'
              : 'Out of dice. Replay this deal or roll a new one.'
            : 'Gold dice counted. The loser opens the next hand.');
      else if (s.coach && last()) {
        const o = odds(t.dice[0], t.left[1], last(), t.wild);
        msg =
          'Before reading the bids, chance of bluff ' +
          Math.round(100 - 100 * o.atLeast) +
          '%, exact ' +
          Math.round(o.exact * 100) +
          '%.';
      } else if (!last()) msg += ' Tap a face you hold, then Bid.';
      else msg += ' ' + name + ' claims at least ' + qty(last()) + ' of face ' + face(last()) + '.';
      say(msg);
      score(s.best.filter(Boolean).length, action);
      draw();
    }
    function start() {
      t = replay(s.page, s.seeds[s.page], log());
      bid = last() + 1;
      update();
    }
    function act(m) {
      if (!play(t, m)) return;
      log().push(m);
      if (t.winner === 0) s.best[s.page] = Math.max(s.best[s.page], t.left[0]);
      bid = last() + 1;
      update(1);
    }
    function select(d) {
      if (t.result || bid > t.max) return;
      let b = (qty(bid) - 1) * 6 + d;
      if (b <= last()) b += 6;
      if (b <= t.max) bid = b;
      else return say('That face cannot raise this bid. Pick a higher face or challenge.');
      update();
    }
    const step = (amt) => () => {
      if (!t.result && bid + amt > last() && bid + amt <= t.max) {
        bid += amt;
        update();
      }
    };
    const change = (dir) => () => {
      s.page = (s.page + 8 + dir) % 8;
      start();
    };
    function fresh(shuffle) {
      if (shuffle) s.seeds[s.page] = Math.floor(Math.random() * 2147483646) + 1;
      s.logs[s.page] = [];
      start();
    }
    const down = button('Count −', step(-6)),
      up = button('Count +', step(6)),
      offer = button('Bid', () => act(bid)),
      call = button('Bluff', () => act(0)),
      exact = button('Exact', () => act(-1)),
      next = button('Next hand', () => act(-2)),
      helper = button('Show odds', () => {
        s.coach = !s.coach;
        update();
      });
    button('Replay deal', () => fresh(false));
    button('New deal', () => fresh(true));
    button('Prev rival', change(-1));
    button('Next rival', change(1));
    c.onpointerdown = (e) => {
      const [x, y] = point(e);
      if (y > 378) select(1 + Math.min(5, Math.floor(x / 110)));
    };
    hotkeys({
      ...Object.fromEntries(Array.from({ length: 6 }, (_, i) => [i + 1, () => select(i + 1)])),
      ArrowRight: step(1),
      ArrowLeft: step(-1),
      ArrowUp: step(6),
      ArrowDown: step(-6),
      b: () => act(bid),
      x: () => act(0),
      e: () => act(-1),
      h: () => act(-2),
      p: change(-1),
      n: change(1),
    });
    guide(
      'Bid how many dice across both hands show a face. Wild dice count for any face. Raise the count or keep it and raise the face. Use 1–6 for face, up/down for count, B to bid. X calls bluff if fewer match, E calls exact if equal. Wrong side loses one die, two on exact. H deals the next hand. Empty their cup to win. N/P change rivals.',
    );
    start();
  }
  if (typeof module !== 'undefined') module.exports = { bluff, flock, odds, play, replay };
  else root.Cabinets.games.bluff = bluff;
})(globalThis);
