(function (root) {
  'use strict';
  // A building has one of three uses and a height of one to four storeys.
  const seasons = [
    [2, 5, 9],
    [0, 3, 7],
    [1, 6, 11],
    [0, 8, 13],
    [0, 4, 12],
    [2, 6, 10],
    [0, 3, 5],
    [0, 9, 13],
  ];
  const names = ['Flats', 'Shops', 'Park'],
    colors = ['#ffad7a', '#8bc5ff', '#8ce4a8'],
    letters = 'FSP';
  const districts = [
    ['Sun quay', 'Mira', 'Each park earns 3 extra.', 0],
    ['High street', 'Quill', 'Each shop next to flats earns 4 extra.', 1],
    ['Cliffside', 'Otto', 'Every drop in height earns 3 extra.', 2],
    ['Garden ward', 'Mira', 'Each flat next to a park earns 5 extra.', 0],
    ['Glass bay', 'Quill', 'Each adjacent pair of equal heights earns 4 extra.', 1],
    ['The terraces', 'Otto', 'Each rise of one storey earns 5 extra.', 2],
    ['Midtown', 'Quill', 'Each complete set of F, S and P earns 6 extra.', 1],
    ['Cloud pier', 'Otto', 'Each new height record after lot 1 earns 5 extra.', 2],
  ];
  const type = (t) => Math.floor(t / 4),
    height = (t) => 1 + (t % 4),
    label = (t) => names[type(t)] + ' ' + height(t);
  function deck(i, edition) {
    let seed = 581 + i * 8191 + seasons[i][edition] * 65537;
    function rand(n) {
      seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
      return Math.floor((seed / 4294967296) * n);
    }
    const deck = [];
    for (let j = 0; j < 7; j++) {
      const a = rand(3),
        b = (a + 1 + rand(2)) % 3;
      deck.push([a * 4 + rand(4), b * 4 + rand(4)]);
    }
    return deck;
  }
  function tally(i, row) {
    const detail = [0, 0, 0, 0],
      counts = [0, 0, 0];
    let record = 0;
    row.forEach((t, j) => {
      const k = type(t),
        n = height(t),
        last = height(row[j - 1]),
        neighbours = [row[j - 1], row[j + 1]].filter(Number.isInteger).map(type);
      counts[k]++;
      detail[0] += n;
      if (j && k !== type(row[j - 1])) detail[1] += 2;
      if (j && n > last) detail[2] += 2;
      if (i === 0 && k === 2) detail[3] += 3;
      if (i === 1 && k === 1 && neighbours.includes(0)) detail[3] += 4;
      if (i === 2 && j && n < last) detail[3] += 3;
      if (i === 3 && k === 0 && neighbours.includes(2)) detail[3] += 5;
      if (i === 4 && j && n === last) detail[3] += 4;
      if (i === 5 && j && n === last + 1) detail[3] += 5;
      if (i === 7 && j && n > record) detail[3] += 5;
      record = Math.max(record, n);
    });
    if (i === 6) detail[3] += 6 * Math.min(...counts);
    return { detail, total: detail.reduce((a, b) => a + b, 0) };
  }
  const score = (i, r) => tally(i, r).total;
  const cards = [0, 1, 2, 3, 4, 5, 6];
  function opening(i, edition = 0) {
    return {
      i,
      edition,
      pairs: deck(i, edition),
      us: [],
      them: [],
      hand: cards.slice(),
      other: cards.slice(),
      tie: true,
    };
  }
  function projection(s) {
    const j = s.us.length,
      [a, b] = s.pairs[j],
      value = (r, t) => score(s.i, [...r, t]) - score(s.i, r);
    return [
      [value(s.us, a), value(s.us, b)],
      [value(s.them, a), value(s.them, b)],
    ];
  }
  // Rival values both its own gain and denying points to the other city.
  // Quill looks ahead, Mira saves big cards and Otto contests valuable lots early.
  function rival(s) {
    const j = s.us.length,
      [us, them] = projection(s),
      style = districts[s.i][3];
    const deny = [0.4, 0.85, 1][style],
      look = style === 1 ? 0.6 : 0.15;
    const edge = them.map((v, k) => {
      const row = [...s.them, s.pairs[j][k]],
        future = s.pairs[j + 1];
      const next = future
        ? Math.max(...future.map((t) => score(s.i, [...row, t]) - score(s.i, row)))
        : 0;
      return v + us[k] * deny + look * next;
    });
    const pick = +(edge[1] > edge[0]),
      gap = Math.abs(edge[0] - edge[1]);
    const weight = gap / [12, 14, 10][style] + (style === 2 ? 0.2 : 0) + (s.tie ? 0.08 : -0.05);
    const rank = Math.min(s.other.length - 1, Math.max(0, Math.round((s.other.length - 1) * weight)));
    const bid = s.other[rank];
    return {
      pick,
      bid,
      min: s.other[Math.max(0, rank - 1)],
      max: s.other[Math.min(s.other.length - 1, rank + 1)],
    };
  }
  function play(s, pick, bid) {
    if (s.us.length >= 7 || !s.hand.includes(bid) || ![0, 1].includes(pick)) return null;
    const cpu = rival(s),
      split = pick !== cpu.pick,
      won = bid > cpu.bid || (bid === cpu.bid && s.tie);
    const ours = split || won ? pick : 1 - pick,
      pair = s.pairs[s.us.length];
    return {
      ...s,
      us: [...s.us, pair[ours]],
      them: [...s.them, pair[1 - ours]],
      hand: s.hand.filter((c) => c !== bid),
      other: s.other.filter((c) => c !== cpu.bid),
      tie: !s.tie,
      last: { cpu, bid, pick, split, won, ours },
    };
  }
  function replay(i, edition, log) {
    let s = opening(i, edition);
    for (const ch of log) {
      const v = parseInt(ch, 16);
      const next = play(s, +(v >= 7), v % 7);
      if (!next) break;
      s = next;
    }
    return s;
  }
  function result(s) {
    return score(s.i, s.us) - score(s.i, s.them);
  }
  function bids(u) {
    const { s, button, metrics, score: report, canvas, hotkeys, say, guide, el, stage, keys } = u;
    const { bg, c, point, text, rect, dot, line } = canvas(
      'Two skylines. Tap lot A or B, choose your bid and seal it.',
      680,
      440,
    );
    const cream = '#fff3d3',
      gold = '#ffd078',
      mint = '#89f4db',
      pink = '#ffa4b8',
      ink = '#16172e';
    const notice = el('div', stage);
    Object.assign(notice.style, {
      color: cream,
      fontSize: '14px',
      textAlign: 'center',
      padding: '6px 12px',
      background: '#292c47',
    });
    let state,
      index,
      info,
      pick = 0,
      bid = -1,
      confirm = false,
      ledger = false;
    const choices = ['A', 'B'].map((v, i) => button(v, () => select(i)));
    const hand = cards.map((k) => button('' + k, () => choose(k)));
    const submit = button('Seal bid', seal, keys, 'primary'),
      undo = button('Undo', back),
      details = button('Scoring', () => {
        ledger = !ledger;
        update();
      }),
      restart = button('Replay', reset),
      prev = button('‹ City', () => change(-1)),
      next = button('City ›', () => change(1)),
      deal = button('Deal', () => change(0));
    const done = () => state.us.length === 7;
    function load(action = 0) {
      index = 3 * s.page + s.deal;
      info = districts[s.page];
      state = replay(s.page, s.deal, s.logs[index]);
      s.logs[index] = s.logs[index].slice(0, state.us.length);
      pick = 0;
      bid = state.hand.length === 1 ? state.hand[0] : -1;
      ledger = false;
      if (done() && action) s.best[index] = Math.max(s.best[index], result(state));
      update('', action);
    }
    function change(n) {
      if (n) {
        if (!districts[s.page + n]) return;
        s.page += n;
      } else s.deal = (s.deal + 1) % 3;
      load();
    }
    function select(k) {
      if (done()) return;
      pick = k;
      ledger = false;
      update();
    }
    function choose(k) {
      if (!state.hand.includes(k)) return;
      bid = k;
      ledger = false;
      update();
    }
    function seal() {
      if (done() || !state.hand.includes(bid)) return;
      s.logs[index] += (7 * pick + bid).toString(16);
      load(1);
    }
    function back() {
      if (!state.us.length) return;
      s.logs[index] = s.logs[index].slice(0, -1);
      load();
    }
    function reset() {
      if (!state.us.length) return;
      if (!done() && !confirm) {
        update('Replay again to clear this deal. Previous wins stay.', 0, true);
        return;
      }
      s.logs[index] = '';
      load();
    }
    function update(msg = '', action = 0, ask = false) {
      confirm = ask;
      const { us, last, tie, i } = state,
        j = us.length,
        over = done(),
        diff = result(state);
      const wins = s.best.filter((x) => x > 0).length;
      metrics(
        ['City', i + 1 + '/8'],
        ['Deal', s.deal + 1 + '/3'],
        ['Built', j + '/7'],
        ['Wins', wins + '/24'],
      );
      choices.forEach((b, k) => {
        b.hidden = over;
        b.className = pick === k ? 'primary' : '';
        b.textContent = over ? 'AB'[k] : 'AB'[k] + ' · ' + label(state.pairs[j][k]);
      });
      hand.forEach((b, k) => {
        b.hidden = over;
        b.disabled = !state.hand.includes(k);
        b.className = k === bid ? 'primary' : '';
        b.setAttribute('aria-label', 'Bid ' + k);
      });
      submit.hidden = over;
      submit.disabled = bid < 0;
      submit.textContent = bid < 0 ? 'Seal bid' : 'Seal ' + bid + ' on ' + 'AB'[pick];
      undo.disabled = restart.disabled = !j;
      restart.textContent = ask ? 'Confirm replay' : 'Replay';
      prev.disabled = !i;
      next.disabled = i === 7;
      deal.textContent = 'Deal ' + (((s.deal + 1) % 3) + 1) + ' ›';
      details.textContent = ledger ? 'Skyline' : 'Scoring';
      const log = last
        ? (last.split ? 'Split' : last.won ? 'Won bid' : 'Lost bid') +
          ' · You ' +
          'AB'[last.pick] +
          last.bid +
          ' vs ' +
          info[1] +
          ' ' +
          'AB'[last.cpu.pick] +
          last.cpu.bid +
          ' · You built ' +
          label(us.at(-1)) +
          '.'
        : '';
      const end =
        diff > 0
          ? 'You win by ' + diff + '!'
          : diff === 0
            ? 'Draw. Replay to win.'
            : info[1] + ' wins by ' + -diff + '. Try a different bid.';
      notice.textContent = ledger
        ? 'Each storey scores 1. Switch building type for +2 and build taller than the previous lot for +2. ' +
          info[2]
        : over
          ? end + ' ' + log
          : info[2] + ' Ties go to ' + (tie ? 'you' : info[1]) + '.';
      say(
        msg ||
          (over
            ? 'Best winning margin ' +
              (s.best[index] ? '+' + s.best[index] : '—') +
              '. Replay or choose another deal.'
            : ledger
              ? 'Scoring shows both totals so far. Selecting a lot returns to bidding.'
              : log ||
                'Select a building and spend one card. Higher bid wins a contested lot. Save high cards when you want different lots.'),
      );
      report(wins, action);
      draw();
    }
    function building(t, x, y, w, scale) {
      const n = height(t),
        kind = type(t),
        color = colors[kind];
      if (kind === 2) {
        rect(x - w * 0.46, y - 5, w * 0.92, 5, '#396c65');
        for (let k = 0; k < n; k++) {
          const X = x + (k % 2 ? 1 : -1) * w * 0.2,
            Y = y - 9 - k * scale;
          line(X, Y, X, y - 1, '#946049', 4);
          dot(X, Y, scale * 0.78, '#367762');
          dot(X - 2, Y - 3, scale * 0.62, color);
        }
      } else {
        rect(x - w / 2, y - n * scale - 5, w, n * scale + 5, color);
        rect(x + w * 0.28, y - n * scale - 5, w * 0.22, n * scale + 5, '#12163047');
        rect(x - w / 2 - 2, y - n * scale - 7, w + 4, 4, cream);
        for (let a = 0; a < n; a++)
          for (let k = 0; k < 3; k++)
            rect(
              x - w * 0.38 + k * w * 0.29,
              y - (a + 1) * scale,
              w * 0.16,
              scale * 0.54,
              k === 1 && a % 2 ? cream : '#283550',
            );
        if (kind === 1)
          for (let j = 0; j < 6; j++)
            rect(x - w / 2 + (j * w) / 6, y - 8, w / 6, 6, j % 2 ? pink : cream);
      }
    }
    function row(owner, r, y, col) {
      const i = state.i;
      text(owner.toUpperCase(), 15, y - 47, 20, col, 'left');
      text(score(i, r) + ' pts', 15, y - 17, 22, cream, 'left');
      for (let j = 0; j < 7; j++) {
        const x = 148 + j * 81;
        rect(x - 37, y - 73, 74, 94, j % 2 ? '#242947' : '#292e4e');
        if (j < r.length) {
          building(r[j], x, y, 42, 14);
          text(letters[type(r[j])] + height(r[j]), x, y + 12, 16, colors[type(r[j])]);
        } else text(j + 1, x, y - 23, 22, '#636583');
      }
    }
    function draw() {
      const { us, them, i, other } = state,
        j = us.length;
      bg('#191933');
      text(info[0].toUpperCase(), 15, 21, 23, cream, 'left');
      text('BEST ' + (s.best[index] ? '+' + s.best[index] : '—'), 659, 21, 19, gold, 'right');
      if (ledger) {
        const a = tally(i, us),
          b = tally(i, them);
        text('YOU', 405, 67, 22, mint);
        text(info[1].toUpperCase(), 568, 67, 22, pink);
        ['Storeys', 'Type changes', 'Height rises', 'City bonus', 'Total'].forEach((v, k) => {
          const y = 111 + k * 54;
          rect(15, y - 22, 650, 47, k === 4 ? '#413858' : '#292e4e');
          text(v, 31, y, 23, cream, 'left');
          text([...a.detail, a.total][k], 405, y, 25, mint);
          text([...b.detail, b.total][k], 568, y, 25, pink);
        });
        text('F = Flats    S = Shops    P = Park', 340, 394, 22, cream);
        return;
      }
      row('You', us, 121, mint);
      row(info[1], them, 221, pink);
      if (done()) {
        const d = result(state);
        text(
          d > 0 ? 'YOU WIN' : d === 0 ? 'DRAW' : info[1].toUpperCase() + ' WINS',
          340,
          305,
          35,
          d > 0 ? mint : pink,
        );
        text(score(i, us) + '  /  ' + score(i, them), 340, 359, 35, cream);
        text('Open Scoring for the breakdown', 340, 407, 20, gold);
        return;
      }
      const cpu = rival(state),
        proj = projection(state);
      for (let k = 0; k < 2; k++) {
        const t = state.pairs[j][k],
          x = 13 + k * 332;
        rect(x, 257, 322, 99, pick === k ? mint : '#454762');
        rect(x + 4, 261, 314, 91, ink);
        building(t, x + 47, 340, 51, 15);
        text('AB'[k] + ' · ' + label(t), x + 91, 284, 23, colors[type(t)], 'left');
        text('You +' + proj[0][k] + '   ' + info[1] + ' +' + proj[1][k], x + 91, 317, 18, cream, 'left');
      }
      text(
        info[1] +
          ' wants ' +
          'AB'[cpu.pick] +
          ' · bid ' +
          cpu.min +
          (cpu.min === cpu.max ? '' : '–' + cpu.max),
        14,
        382,
        21,
        pink,
        'left',
      );
      text('Rival ' + other.join(' '), 663, 382, 19, cream, 'right');
      const after = state.pairs[j + 1];
      text(
        after ? 'NEXT    ' + label(after[0]) + '   /   ' + label(after[1]) : 'LAST LOT',
        340,
        418,
        20,
        gold,
      );
    }
    c.onpointerdown = (e) => {
      const [x, y] = point(e);
      if (!ledger && y >= 257 && y <= 356) select(+(x >= 340));
    };
    hotkeys({
      a: () => select(0),
      b: () => select(1),
      ...Object.fromEntries(cards.map((n) => [n, () => choose(n)])),
      x: seal,
      z: back,
      r: reset,
      s: () => details.click(),
      d: () => change(0),
      ArrowLeft: () => change(-1),
      ArrowRight: () => change(1),
    });
    guide(
      'Pick A or B, choose a card from 0 to 6 and seal with X. Each card is spent once. If both want the same building, higher bid wins and the loser builds the other. Ties alternate. Different picks always split. Pink shows the rival’s target and possible bid. Score 1 per storey, +2 for changing type and +2 for building taller. Each city adds a bonus. Win all three deals in each city. S shows scoring, Z undoes, R replays, D changes the deal and ← → change cities.',
    );
    load();
  }
  if (typeof module !== 'undefined')
    module.exports = { bids, districts, opening, rival, play, projection, tally, replay, result };
  else root.Cabinets.games.bids = bids;
})(globalThis);
