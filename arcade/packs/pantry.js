(function (root) {
  'use strict';
  const potions = [
    ['Twin', 'Equal dice', 7, (a, b) => a === b],
    ['Spark', '1 apart', 4, (a, b) => b - a === 1],
    ['Honey', 'Sum 7', 6, (a, b) => a + b === 7],
    ['Thorn', 'Both odd', 4, (a, b) => a % 2 && b % 2],
    ['Dew', 'Both even', 4, (a, b) => !(a % 2 || b % 2)],
    ['Fire', 'Sum 10+', 5, (a, b) => a + b >= 10],
    ['Frost', 'Sum ≤ 4', 5, (a, b) => a + b <= 4],
    ['Mist', '3 apart', 5, (a, b) => b - a === 3],
    ['Moss', 'Sum 8', 5, (a, b) => a + b === 8],
    ['Flare', 'Sum 6', 5, (a, b) => a + b === 6],
    ['Void', '4+ apart', 5, (a, b) => b - a >= 4],
    ['Pearl', 'Has a 3', 3, (a, b) => a === 3 || b === 3],
    ['Cloud', 'Has a 5', 3, (a, b) => a === 5 || b === 5],
    ['Ink', 'Sum 9', 6, (a, b) => a + b === 9],
    ['Ash', 'Sum 5', 6, (a, b) => a + b === 5],
    ['Broth', 'Any pair', 1, () => true],
  ];
  const houses = [
    ['Briar Cottage', [1, 2, 0, 3, 5, 6], ['+1', '-1', 'flip']],
    ['Lost Well', [2, 8, 9, 13, 14, 0], ['flip', '+1', '-1']],
    ['Toad Hall', [3, 4, 7, 1, 10, 0], ['+2', 'flip', '-2']],
    ['Ice Palace', [6, 5, 0, 7, 2, 10], ['six', 'one', 'flip']],
    ['Silk Mill', [11, 12, 0, 13, 14, 1], ['-1', '+2', 'flip']],
    ['Ember Peak', [5, 4, 13, 8, 10, 2], ['+2', 'one', '-1']],
    ['Salt Marsh', [9, 3, 6, 14, 0, 7], ['flip', '-2', 'six']],
    ['Moon Market', [0, 2, 7, 10, 13, 14, 8, 9], ['-2', '+2', 'flip']],
  ];
  function charm(v, type) {
    if (type === 'keep') return v;
    if (type === 'flip') return 7 - v;
    if (type === 'one') return 1;
    if (type === 'six') return 6;
    return ((v + Number(type) + 5) % 6) + 1;
  }
  function market(page, seed = 1) {
    let n =
      page === 16 ? seed : [39, 45, 41, 68, 44, 50, 139, 74, 128, 38, 51, 71, 129, 64, 93, 79][page];
    function pick(k) {
      n = (Math.imul(n, 1664525) + 1013904223) >>> 0;
      return Math.floor((n * k) / 4294967296);
    }
    const [name, pool, charms] = houses[page === 16 ? pick(8) : Math.floor(page / 2)];
    const rounds = Array.from({ length: 6 }, () => {
      const cards = pool.slice();
      return {
        dice: Array.from({ length: 3 }, () => pick(6) + 1),
        recipes: [...Array.from({ length: 3 }, () => cards.splice(pick(cards.length), 1)[0]), 15],
      };
    });
    const first = pick(6) + 1;
    if (!page) {
      rounds[0] = { dice: [2, 5, 4], recipes: [2, 1, 0, 15] };
      rounds[1] = { dice: [1, 3, 6], recipes: [0, 5, 3, 15] };
    }
    return { rounds, first, name, charms: [...charms, 'keep'] };
  }
  const pairs = [
    [0, 1],
    [0, 2],
    [0, 3],
    [1, 2],
    [1, 3],
    [2, 3],
  ];
  const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuv';
  function hand(p, s) {
    return [...p.rounds[s.turn].dice, s.carry];
  }
  function start(p) {
    return { turn: 0, carry: p.first, last: -1, coins: 0 };
  }
  function options(p, s) {
    if (s.turn >= 6) return [];
    const dice = hand(p, s),
      moves = [];
    for (const [j, pair] of pairs.entries()) {
      const [a, b] = pair.map((i) => dice[i]).sort((x, y) => x - y);
      const rest = [0, 1, 2, 3].filter((i) => !pair.includes(i));
      p.rounds[s.turn].recipes.forEach((index, k) => {
        const [name, , pay, accept] = potions[index];
        if (!accept(a, b)) return;
        const bonus = k !== 3 && s.last >= 0 && k !== s.last ? 2 : 0;
        const gain = pay + bonus;
        rest.slice(0, s.turn === 5 ? 1 : 2).forEach((i, l) => {
          const carry = charm(dice[i], p.charms[k]);
          moves.push({
            pair,
            k,
            name,
            i,
            bonus,
            gain,
            code: alphabet[j * 8 + k * 2 + l],
            next: { turn: s.turn + 1, carry, last: k === 3 ? -1 : k, coins: s.coins + gain },
          });
        });
      });
    }
    return moves;
  }
  function replay(p, log) {
    let s = start(p);
    const history = [];
    for (const code of log) {
      const m = options(p, s).find((x) => x.code === code);
      if (!m) break;
      history.push(m);
      s = m.next;
    }
    return { s, history };
  }
  function planner(p) {
    const memo = new Map();
    function plan(s) {
      if (s.turn === 6) return { value: 0 };
      const key = (s.turn * 7 + s.carry) * 4 + s.last + 1;
      if (memo.has(key)) return memo.get(key);
      let best = { value: -1 };
      for (const move of options(p, s)) {
        const value = move.gain + plan(move.next).value;
        if (value > best.value) best = { value, code: move.code };
      }
      memo.set(key, best);
      return best;
    }
    return plan;
  }
  function pantry(u) {
    const { canvas, s, button, keys, metrics, hotkeys, score, guide, say, stage, el } = u;
    const { c, point, text, dot, bg, rect } = canvas(
      'Potion bench. Choose two dice and a recipe. One leftover die keeps its new value for the next brew.',
      640,
      522,
    );
    const ink = '#1d1630',
      paper = '#fff2cc',
      amber = '#ffca69',
      grey = '#b9b4d7',
      cols = ['#68ecd4', '#ff9889', '#c6a1ff', '#c7b194'];
    const status = el('div', stage);
    Object.assign(status.style, {
      background: '#342747',
      padding: '8px',
      fontSize: '14px',
      color: paper,
      textAlign: 'center',
    });
    let p,
      state,
      history,
      plan,
      gold,
      goal,
      moves,
      pair = [],
      slot = -1,
      keep = -1,
      book = false,
      confirm = '';
    const page = () => s.page,
      practice = () => page() === 16,
      log = () => s.logs[page()],
      done = () => state.turn === 6;
    const brew = button('Brew', commit, keys, 'primary'),
      undo = button('Undo', back),
      library = button('Almanac', view),
      hint = button('Tip', help),
      reset = button('Retry', () => startOver(false)),
      prev = button('‹ Deal', () => change(-1)),
      next = button('Deal ›', () => change(1)),
      shuffle = button('Wild deal', () => startOver(true));
    const charName = (type) =>
      ({ one: 'Set 1', six: 'Set 6', flip: '7 − die', keep: 'Keep' })[type] || type;
    function load() {
      p = market(page(), s.seed);
      plan = planner(p);
      gold = plan(start(p)).value;
      goal = Math.ceil(gold * (page() < 2 ? 0.7 : page() < 8 ? 0.78 : 0.83));
      sync();
    }
    function sync(credit = false) {
      const replayed = replay(p, log());
      state = replayed.s;
      history = replayed.history;
      s.logs[page()] = log().slice(0, state.turn);
      if (done() && !practice() && state.coins >= goal)
        s.best[page()] = Math.max(s.best[page()], state.coins);
      moves = options(p, state);
      pair = [];
      slot = keep = -1;
      book = false;
      update('', credit);
    }
    function back() {
      if (!state.turn) return;
      s.logs[page()] = log().slice(0, -1);
      sync();
    }
    function change(d) {
      if (s.logs[page() + d] !== undefined) {
        s.page += d;
        load();
      }
    }
    function startOver(wild) {
      const target = wild ? 16 : page();
      if (
        s.logs[target].length > 0 &&
        s.logs[target].length < 6 &&
        confirm !== (wild ? 'wild' : 'retry')
      ) {
        update(
          wild
            ? 'Another wild deal is in progress. Tap again to replace it.'
            : 'Tap again to start this deal over. Your best score stays.',
          false,
          wild ? 'wild' : 'retry',
        );
        return;
      }
      if (wild) {
        s.seed = (s.seed + 1 + Math.floor(Math.random() * 1000000)) % 1000000000;
        s.page = 16;
      }
      s.logs[target] = '';
      load();
    }
    function view() {
      book = !book;
      update();
    }
    function matches(m) {
      return pair.length === 2 && pair.every((i) => m.pair.includes(i));
    }
    function selected() {
      return moves.find((m) => matches(m) && m.k === slot && (m.i === keep || state.turn === 5));
    }
    function pick(i) {
      if (book || done()) return;
      if (pair.includes(i)) {
        pair = pair.filter((v) => v !== i);
        slot = keep = -1;
      } else if (pair.length < 2) {
        pair.push(i);
        const m = moves.find(matches);
        if (m) {
          slot = m.k;
          keep = m.i;
        }
      } else if (state.turn !== 5) keep = i;
      else {
        update('Last brew. Tap a highlighted die to take it out of the pair.');
        return;
      }
      update();
    }
    function recipe(k) {
      if (book || done()) return;
      const m = moves.find((m) => m.k === k && matches(m));
      if (!m) {
        const card = potions[p.rounds[state.turn].recipes[k]];
        update(card[0] + ' needs two dice. ' + card[1] + '.');
        return;
      }
      slot = k;
      update();
    }
    function commit() {
      const m = selected();
      if (!m || book) return;
      s.logs[page()] += m.code;
      sync(true);
    }
    function help() {
      if (done()) return;
      book = false;
      const result = plan(state),
        m = moves.find((v) => v.code === result.code);
      pair = m.pair.slice();
      slot = m.k;
      keep = m.i;
      update(
        'Try ' +
          m.name +
          '. You can still earn ' +
          (state.coins + result.value) +
          ' coins in total. Press Brew to play this move.',
      );
    }
    function update(msg = '', credit = false, request = '') {
      confirm = request;
      const m = selected(),
        final = done(),
        last = state.turn === 5;
      metrics(
        ['Deal', practice() ? 'Wild' : page() + 1 + '/16'],
        ['Brew', Math.min(6, state.turn + 1) + '/6'],
        ['Coins', state.coins + ' / ' + goal],
        ['Gold', gold],
      );
      brew.disabled = book || !m;
      brew.textContent = m ? 'Brew +' + m.gain : 'Brew';
      undo.disabled = !state.turn;
      library.textContent = book ? (final ? 'Receipt' : 'Bench') : 'Almanac';
      hint.disabled = final;
      reset.disabled = !log();
      reset.textContent = confirm === 'retry' ? 'Confirm retry' : 'Retry';
      prev.disabled = !page();
      next.disabled = practice();
      next.className = final && state.coins >= goal ? 'primary' : '';
      shuffle.textContent = confirm === 'wild' ? 'Replace wild' : 'Wild deal';
      status.textContent = book
        ? 'Almanac · Base pay before the +2 switch bonus.'
        : final
          ? practice()
            ? 'Wild deal · ' + s.seed
            : 'Best qualifying score · ' + (s.best[page()] || '—')
          : m
            ? m.name +
              ' · +' +
              m.gain +
              ' coins' +
              (m.bonus ? ' (+2 for changing bottle)' : '') +
              (last ? ' · Final brew' : ' · Die ' + (m.i + 1) + ' carries a ' + m.next.carry)
            : pair.length
              ? 'Choose one more die for the cauldron.'
              : 'Choose two dice. Filled bottles show possible recipes.';
      say(
        msg ||
          (book
            ? 'Plan ahead with the three fresh dice and recipes for each round. Broth is always available.'
            : final
              ? state.coins === gold
                ? 'Perfect! You found the highest possible payout.'
                : state.coins >= goal
                  ? 'Order filled! Try the next deal or undo to chase gold.'
                  : 'Short by ' + (goal - state.coins) + ' coins. Undo a brew or retry the same rolls.'
              : m
                ? last
                  ? 'Choose a glowing recipe and brew your final potion.'
                  : 'Tap a filled bottle to switch recipes. Tap a spare die to carry it. Tap a chosen die to deselect it.'
                : !page() && !state.turn
                  ? 'Pick Die 1 and Die 2 for Honey. Its charm adds one to the die you save.'
                  : 'Switch between colored bottles on consecutive turns for +2. Broth breaks the streak.'),
      );
      score(s.best.filter(Boolean).length, credit ? 1 : 0);
      draw();
    }
    function bottle(x, y, k, content) {
      const col = cols[k];
      rect(x - 9, y - 26, 18, 10, '#ca8653');
      rect(x - 10, y - 18, 20, 12, paper);
      dot(x, y + 5, 21, paper);
      dot(x, y + 6, 18, ink);
      if (content) {
        dot(x, y + 8, 15, col);
        rect(x - 14, y - 6, 28, 10, col);
      }
      rect(x - 10, y - 3, 5, 9, paper);
      dot(x + 5, y - 19, 3, col);
    }
    function die(i, v, chosen, saved) {
      const x = 83 + 158 * i,
        y = 115,
        fill = chosen ? amber : saved ? cols[0] : paper;
      rect(x - 46, y - 45, 92, 96, '#100f22');
      rect(x - 45, y - 48, 90, 90, fill);
      for (const side of [-1, 1]) {
        if (v >= 2) dot(x + 23 * side, y - 3 + 23 * side, 7, ink);
        if (v >= 4) dot(x - 23 * side, y - 3 + 23 * side, 7, ink);
        if (v === 6) dot(x + 23 * side, y - 3, 7, ink);
      }
      if (v % 2) dot(x, y - 3, 7, ink);
      text(
        (chosen ? 'Brew ' : saved ? 'Save ' : i === 3 ? 'Held ' : 'Die ') + (i + 1),
        x,
        182,
        22,
        fill,
      );
    }
    function draw() {
      bg('#251b37');
      rect(0, 0, 640, 49, '#3c2950');
      text(p.name.toUpperCase(), 16, 25, 26, paper, 'left');
      text(
        book ? 'ALMANAC' : done() ? 'RECEIPT' : state.last < 0 ? 'NEW CHAIN' : 'SWITCH +2',
        620,
        25,
        22,
        amber,
        'right',
      );
      if (book || done()) {
        for (let j = 0; j < 6; j++) {
          const y = 64 + j * 74,
            r = p.rounds[j],
            m = history[j],
            carry = j ? history[j - 1]?.next.carry : p.first;
          rect(10, y, 620, 67, j === state.turn ? '#644369' : '#37274c');
          text(j + 1, 34, y + 33, 26, amber);
          if (book) {
            text(r.dice.join(' ') + ' + ' + (carry || '?'), 67, y + 33, 24, paper, 'left');
            r.recipes.slice(0, 3).forEach((v, k) => {
              const x = 308 + k * 124;
              text(potions[v][0] + ' +' + potions[v][2], x, y + 20, 21, cols[k]);
              text(potions[v][1], x, y + 46, 18, paper);
            });
          } else {
            bottle(95, y + 33, m.k, true);
            text(m.name, 134, y + 33, 26, cols[m.k], 'left');
            const dice = [...r.dice, carry];
            text(m.pair.map((i) => dice[i]).join(' & '), 303, y + 33, 24, paper);
            text(j < 5 ? 'Kept ' + m.next.carry : 'Final', 457, y + 33, 22, grey);
            text('+' + m.gain, 584, y + 33, 27, amber);
          }
        }
        return;
      }
      const dice = hand(p, state),
        m = selected(),
        last = state.turn === 5;
      dice.forEach((v, i) => die(i, v, pair.includes(i), !!m && !last && keep === i));
      p.rounds[state.turn].recipes.forEach((v, k) => {
        const y = 204 + 65 * k,
          [name, need, pay] = potions[v],
          valid = moves.some(
            (o) => o.k === k && (pair.length === 2 ? matches(o) : pair.every((i) => o.pair.includes(i))),
          );
        const active = slot === k,
          co = valid ? cols[k] : grey,
          bonus = k !== 3 && state.last >= 0 && k !== state.last;
        if (active) rect(8, y, 624, 62, cols[k]);
        rect(12, y + 4, 616, 54, active ? '#534168' : valid ? '#392c4d' : '#211a31');
        bottle(47, y + 31, k, valid);
        text(name, 80, y + 31, 25, co, 'left');
        text(need, 270, y + 31, 23, paper);
        text(last ? '—' : charName(p.charms[k]), 442, y + 31, 23, co);
        text('+' + (pay + (bonus ? 2 : 0)), 582, y + 31, 26, valid ? amber : grey);
        if (k === state.last) rect(14, y + 6, 6, 50, amber);
      });
      const r = p.rounds[state.turn + 1];
      text(
        !r
          ? 'FINAL BREW'
          : 'Next   ' +
              r.dice.join(' ') +
              ' + ' +
              (m ? m.next.carry : '?') +
              '   /   ' +
              r.recipes
                .slice(0, 3)
                .map((i) => potions[i][0])
                .join(' '),
        320,
        490,
        22,
        paper,
      );
    }
    c.onpointerdown = (e) => {
      const [x, y] = point(e);
      if (x < 0 || x >= 640) return;
      if (y >= 55 && y < 200) pick(Math.floor(x / 160));
      if (y >= 204 && y < 464) recipe(Math.floor((y - 204) / 65));
    };
    hotkeys({
      1: () => pick(0),
      2: () => pick(1),
      3: () => pick(2),
      4: () => pick(3),
      a: () => recipe(0),
      s: () => recipe(1),
      d: () => recipe(2),
      f: () => recipe(3),
      x: commit,
      z: back,
      h: help,
      v: view,
      b: () => change(-1),
      n: () => change(1),
      r: () => startOver(false),
    });
    guide(
      'Earn the coin target in six brews. Tap two dice (1–4), then a recipe (A S D F). The third column changes one spare die for the next roll. Tap the spare to save, then Brew (X). Numbers wrap from 6 to 1. Switch colored bottles for +2. Broth pays one and resets the chain. Gold is the maximum payout. V opens the almanac, H suggests a brew, Z undoes, B and N change deals. Wild deals are practice.',
    );
    load();
  }
  if (typeof module !== 'undefined')
    module.exports = { pantry, potions, houses, market, charm, hand, start, options, replay, planner };
  else root.Cabinets.games.pantry = pantry;
})(globalThis);
