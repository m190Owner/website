(function (root) {
  'use strict';
  const suits = ['Sun', 'Leaf', 'Rain', 'Rose'];
  const suit = (c) => Math.floor(c / 7),
    rank = (c) => (c % 7) + 1;
  const name = (c) => suits[suit(c)] + ' ' + rank(c);
  function deal(seed) {
    const cards = Array.from({ length: 28 }, (_, i) => i);
    let rand = seed;
    for (let i = 27; i; i--) {
      rand = (Math.imul(rand, 1664525) + 1013904223) >>> 0;
      const j = rand % (i + 1);
      [cards[i], cards[j]] = [cards[j], cards[i]];
    }
    const hands = [0, 1, 2].map((i) => cards.slice(7 * i, 7 * i + 7).sort((a, b) => a - b));
    return { hands, sky: cards.slice(21) };
  }
  function open({ seed, lead, goal, shift }) {
    const { hands, sky } = deal(seed);
    return {
      hands,
      sky,
      goal,
      shift,
      turn: lead,
      lead,
      plays: [],
      tricks: [],
      won: [0, 0, 0],
      seen: [],
      voids: [[], [], []],
    };
  }
  const trump = (v) => suit(v.sky[v.shift ? v.tricks.length % 7 : 0]);
  function options(v) {
    const cards = v.hands[v.turn],
      follow = v.plays.length ? cards.filter((c) => suit(c) === suit(v.plays[0])) : [];
    return follow.length ? follow : cards;
  }
  function high(v, plays) {
    const power = (c) => rank(c) + (suit(c) === trump(v) ? 20 : suit(c) === suit(plays[0]) ? 10 : 0);
    return plays.reduce((i, c, j) => (power(c) > power(plays[i]) ? j : i), 0);
  }
  function put(v, c) {
    if (!options(v).includes(c)) return false;
    const player = v.turn,
      cards = v.hands[player];
    cards.splice(cards.indexOf(c), 1);
    if (v.plays.length && suit(c) !== suit(v.plays[0])) v.voids[player][suit(v.plays[0])] = true;
    v.plays.push(c);
    v.seen.push(c);
    v.turn = (player + 1) % 3;
    if (v.plays.length === 3) {
      const winner = (v.lead + high(v, v.plays)) % 3;
      v.won[winner]++;
      v.tricks.push({ winner, lead: v.lead, plays: v.plays, trump: trump(v) });
      v.turn = v.lead = winner;
      v.plays = [];
    }
    return true;
  }
  // Rivals reason from exposed cards, void suits and their own hand only.
  function choose(v) {
    const hand = v.hands[v.turn],
      unknown = Array.from({ length: 28 }, (_, i) => i).filter(
        (c) => !v.seen.includes(c) && !hand.includes(c) && !v.sky.includes(c),
      );
    const protect = v.won[0] < v.goal;
    function rate(c) {
      const stack = [...v.plays, c],
        top = high(v, stack),
        leader = (v.lead + top) % 3;
      const cost = rank(c) + (suit(c) === trump(v) ? 5 : 0);
      let pressure = leader === 0 ? (protect ? -10 : 10) : leader === v.turn ? 3 : 2;
      if (stack.length < 3) {
        const next = (v.turn + 1) % 3,
          leadSuit = suit(stack[0]);
        const unseen = unknown.filter((card) => !v.voids[next][suit(card)]);
        const likely = unseen.filter((card) => suit(card) === leadSuit);
        const pool = likely.length >= 2 ? likely : unseen;
        const threats =
          pool.filter((card) => high(v, [...stack, card]) === stack.length).length /
          Math.max(1, pool.length);
        if (next === 0 || stack.length === 1) pressure += threats * (protect ? -10 : 10);
        else if (leader === 0) pressure += threats * (protect ? 10 : -10);
        if (stack.length === 1 && v.voids[0][leadSuit] && !v.voids[0][trump(v)])
          pressure += protect ? -4 : 4;
      }
      return pressure - cost * 0.45;
    }
    return options(v).reduce((a, b) => (rate(b) > rate(a) ? b : a));
  }
  function respond(v) {
    while (v.turn !== 0 && v.tricks.length < 7) put(v, choose(v));
    return v;
  }
  function play(v, c) {
    if (v.turn || !put(v, c)) return false;
    respond(v);
    return true;
  }
  function replay(contract, log) {
    const v = respond(open(contract));
    for (const c of log) if (!play(v, c)) break;
    return v;
  }
  const contracts = [
    27861, 20847, 27110, 36497, 34169, 41213, 72468, 49834, 56097, 80323, 117826, 171730,
  ].map((seed, j) => ({
    seed,
    lead: j % 3,
    goal: [3, 2, 4, 1, 2, 4, 3, 5, 1, 0, 4, 6][j],
    shift: j >= 4,
  }));
  const people = ['You', 'Nell', 'Otto'];
  const exact = (v) => v.tricks.length === 7 && v.goal === v.won[0];
  function trick({ s, metrics, button, score, say, hotkeys, canvas, guide }) {
    const { c, point, dot, line, text, bg, rect } = canvas(
      'Weather cards. Choose a bright card to play or inspect previous tricks.',
      700,
      478,
    );
    const ink = '#121b2b',
      cream = '#fff3d8',
      gold = '#ffd071',
      mint = '#8affd6',
      hues = [gold, '#97ee9a', '#7bd8ff', '#ffa4bf'];
    let v,
      review = -1,
      counting = false;
    const log = () => s.logs[s.page];
    const contract = () => contracts[s.page] || { seed: s.seed, goal: s.bid, shift: true, lead: 0 };
    const back = button('Undo', undo),
      history = button('Tricks', past),
      count = button('Count cards', tally),
      ret = button('Retry', reset);
    button('‹ Deal', () => load(-1));
    button('Deal ›', () => load(1));
    const wild = button('Free play', shuffle),
      bid = button('Bid', change);
    function icon(k, x, y, r) {
      const col = hues[k];
      if (k === 0) {
        dot(x, y, r * 0.61, col);
        for (let i = 0; i < 8; i++) {
          const t = (i * Math.PI) / 4;
          line(
            x + Math.sin(t) * r * 0.73,
            y + Math.cos(t) * r * 0.73,
            x + Math.sin(t) * r,
            y + Math.cos(t) * r,
            col,
            3,
          );
        }
      }
      if (k === 1) {
        for (let i = -r; i <= r; i++) {
          const w = Math.sqrt(r * r - i * i) * 0.65;
          rect(x - w - i * 0.36, y + i, w * 2, 2, col);
        }
        line(x + r * 0.34, y - r * 0.72, x - r * 0.4, y + r, ink, 2);
      }
      if (k === 2) {
        dot(x, y + r * 0.3, r * 0.7, col);
        for (let i = 0; i <= r * 1.3; i++) rect(x - i * 0.54, y - r + i, i * 1.08, 2, col);
      }
      if (k === 3) {
        for (const a of [-1, 1])
          for (const b of [-1, 1]) dot(x + a * r * 0.42, y + b * r * 0.42, r * 0.55, col);
        dot(x, y, r * 0.27, ink);
      }
    }
    function card(x, y, id, lit = true, index = 0) {
      rect(x - 39, y - 52, 78, 105, lit ? cream : '#617683');
      rect(x - 35, y - 48, 70, 97, ink);
      icon(suit(id), x - 15, y - 23, 14);
      text(rank(id), x + 15, y - 22, 31, hues[suit(id)]);
      text(suits[suit(id)], x, y + 12, 22, lit ? cream : '#91a0ad');
      if (index) text('[' + index + ']', x, y + 35, 17, mint);
      else icon(suit(id), x, y + 35, 10);
      if (!lit) rect(x - 39, y - 52, 78, 105, '#0c193779');
    }
    function diagram() {
      text('CARDS STILL WITH RIVALS', 350, 35, 25, cream);
      const sky = v.sky;
      for (let i = 0; i < 4; i++) {
        const y = 110 + 86 * i;
        icon(i, 35, y, 20);
        text(suits[i], 77, y, 23, hues[i], 'left');
        for (let j = 0; j < 7; j++) {
          const x = 190 + j * 62,
            id = i * 7 + j;
          const used = v.seen.includes(id) || v.hands[0].includes(id) || sky.includes(id);
          rect(x - 23, y - 28, 46, 56, used ? '#173734' : hues[i]);
          text(j + 1, x, y, 28, used ? '#59777c' : ink);
        }
        text(
          [1, 2]
            .filter((k) => v.voids[k][i])
            .map((k) => people[k][0])
            .join('') || '·',
          647,
          y,
          22,
          gold,
        );
      }
      text('N / O = Nell / Otto out of that suit', 350, 437, 22, cream);
    }
    function draw(action = 0) {
      const j = s.page,
        d = contract(),
        ended = v.tricks.length === 7,
        win = exact(v),
        current = review < 0 ? (ended ? v.tricks[6] : v) : v.tricks[review];
      if (win && j < 12) s.medals[j] = Math.max(s.medals[j], s.rewind[j] ? 1 : 2);
      const total = s.medals.filter(Boolean).length;
      score(total, action);
      metrics(
        ['Deal', j === 12 ? 'Free play' : j + 1 + '/12'],
        ['Win exactly', d.goal],
        ['Taken', v.won[0]],
        ['Clean wins', s.medals.filter((x) => x === 2).length + '/12'],
      );
      back.disabled = !log().length;
      history.disabled = !v.tricks.length;
      history.textContent = review < 0 ? 'Tricks' : review ? '‹ Earlier' : 'Back to hand';
      count.textContent = counting ? 'Back to table' : 'Count cards';
      bid.hidden = j !== 12;
      bid.disabled = !!log().length;
      bid.textContent = 'Bid ' + s.bid + ' ›';
      wild.textContent = j === 12 ? 'Shuffle' : 'Free play';
      bg('#123437');
      if (counting) {
        diagram();
        say(
          'Bright ranks are still out. A rival who discarded off suit has no cards left in the led suit.',
        );
        return;
      }
      const turn = review < 0 ? Math.min(6, v.tricks.length) : review;
      const hot = review < 0 && !ended ? trump(v) : current.trump;
      const last = v.tricks.at(-1);
      text('TRUMP', 66, 27, 20, mint);
      text(suits[hot], 66, 60, 25, hues[hot]);
      for (let i = 0; i < 7; i++) {
        const x = 178 + i * 77;
        rect(x - 34, 8, 68, 70, (d.shift ? i === turn : i === 0) ? cream : '#2e5051');
        rect(x - 31, 11, 62, 64, ink);
        icon(suit(v.sky[i]), x, 33, 16);
        text(rank(v.sky[i]), x, 61, 20, cream);
        if (i < turn && d.shift) rect(x - 34, 8, 68, 70, '#143032aa');
      }
      text(
        (review < 0 ? 'Trick ' : 'Review ') +
          (turn + 1) +
          ' / 7  ·  ' +
          (d.shift ? 'Moving trump' : 'Fixed trump'),
        350,
        103,
        22,
        cream,
      );
      for (let i = 0; i < 3; i++) {
        const seat = (current.lead + i) % 3,
          x = 142 + i * 208,
          id = current.plays[i];
        text(
          people[seat] + (i === 0 ? (id === undefined ? ' lead' : ' led') : ''),
          x,
          145,
          22,
          seat === 0 ? mint : cream,
        );
        if (id !== undefined) card(x, 219, id);
        else {
          rect(x - 39, 167, 78, 105, '#396167');
          rect(x - 36, 170, 72, 99, '#123437');
          text(seat === 0 ? '?' : '·', x, 220, 35, seat === 0 ? mint : cream);
        }
      }
      if (review >= 0) {
        text(people[current.winner] + ' took trick ' + (review + 1), 350, 318, 28, gold);
        text('Tap here to return to the hand', 350, 400, 25, mint);
        say('Choose Earlier to rewind the table. Your cards stay in play.');
        return;
      }
      if (last)
        text(
          'Last · ' +
            people[last.winner] +
            ' won with ' +
            name(last.plays[(last.winner - last.lead + 3) % 3]),
          350,
          301,
          21,
          gold,
        );
      else text('First card sets the suit to follow', 350, 301, 22, mint);
      if (ended) {
        rect(38, 332, 624, 120, ink);
        text(
          win
            ? '★ EXACT FORECAST'
            : (v.won[0] > d.goal ? 'OVER BY ' : 'SHORT BY ') + Math.abs(v.won[0] - d.goal),
          350,
          368,
          30,
          win ? gold : cream,
        );
        text('You ' + v.won[0] + '  ·  Nell ' + v.won[1] + '  ·  Otto ' + v.won[2], 350, 415, 25, mint);
        say(
          win
            ? j === 12
              ? 'Forecast made. Shuffle for another free deal.'
              : total +
                '/12 forecasts made. ' +
                (s.rewind[j] ? 'Try again without Undo for a clean win.' : 'Clean win!')
            : 'Use Tricks to study the hand, Undo to change a play or Retry for a clean attempt.',
        );
        return;
      }
      const legal = options(v);
      v.hands[0].forEach((id, i) =>
        card(
          350 + (i - (v.hands[0].length - 1) / 2) * 96,
          legal.includes(id) ? 391 : 410,
          id,
          legal.includes(id),
          i + 1,
        ),
      );
      say(
        (v.plays.length
          ? suit(legal[0]) === suit(v.plays[0])
            ? 'Follow ' + suits[suit(v.plays[0])] + '.'
            : 'You are void. Discard or trump.'
          : 'Lead any card.') +
          ' ' +
          suits[hot] +
          ' beats all other suits. ' +
          (d.goal >= v.won[0]
            ? 'Take exactly ' + (d.goal - v.won[0]) + ' more.'
            : 'Over target. Undo or retry.') +
          (j === 12 && !log().length ? ' Set your bid before playing.' : ''),
      );
    }
    function load(delta) {
      s.page = (s.page + 13 + delta) % 13;
      review = -1;
      counting = false;
      v = replay(contract(), log());
      log().length = v.tricks.length;
      draw();
    }
    function take(i) {
      if (review >= 0 || counting) {
        review = -1;
        counting = false;
        draw();
        return;
      }
      const id = v.hands[0][i];
      if (id === undefined) return;
      if (!play(v, id)) {
        say('Follow ' + suits[suit(v.plays[0])] + ' while you still have it. Choose a bright card.');
        return;
      }
      log().push(id);
      draw(1);
    }
    function undo() {
      if (!log().length) return;
      if (s.page < 12) s.rewind[s.page] = 1;
      log().pop();
      load(0);
    }
    function past() {
      if (!v.tricks.length) return;
      counting = false;
      review = review === -1 ? v.tricks.length - 1 : review - 1;
      draw();
    }
    function tally() {
      review = -1;
      counting = !counting;
      draw();
    }
    function reset() {
      s.logs[s.page] = [];
      if (s.page < 12) s.rewind[s.page] = 0;
      load(0);
    }
    function shuffle() {
      if (s.page === 12) {
        s.seed = (Math.imul(s.seed, 1664525) + 1013904223) >>> 0;
        s.logs[12] = [];
      }
      s.page = 12;
      load(0);
    }
    function change() {
      if (s.page !== 12 || log().length) return;
      s.bid = (s.bid + 1) % 8;
      load(0);
    }
    c.onpointerdown = (e) => {
      const [x, y] = point(e);
      if (counting || review >= 0) {
        take(-1);
        return;
      }
      if (y > 326) take(Math.round((x - 350) / 96 + (v.hands[0].length - 1) / 2));
    };
    hotkeys({
      ...Object.fromEntries(Array.from({ length: 7 }, (_, i) => [i + 1, () => take(i)])),
      u: undo,
      r: reset,
      t: past,
      c: tally,
      n: () => load(1),
      p: () => load(-1),
      b: change,
      f: shuffle,
    });
    guide(
      'Tap a bright card or press 1–7. Each player plays once per trick. Follow the first suit if you can. Highest trump wins, otherwise highest of the led suit wins. The winner leads next. Cards rank 1–7. The seven forecast cards sit out. From deal 5, each forecast sets one trick’s trump. C counts outstanding cards, T reviews tricks, U undoes, R retries. Make the exact bid without Undo for a clean win. Try Free play to choose your bid on shuffled hands.',
    );
    load(0);
  }
  if (typeof module !== 'undefined')
    module.exports = { trick, contracts, replay, options, play, exact, trump, high, open, put, choose };
  else root.Cabinets.games.trick = trick;
})(globalThis);
