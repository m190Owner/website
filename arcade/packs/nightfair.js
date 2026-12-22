(function (root) {
  'use strict';
  const items = [
    'Rain',
    'Song',
    'Smoke',
    'Salt',
    'Train',
    'Apple',
    'Kite',
    'Bell',
    'Name',
    'Home',
    'Dawn',
    'Sea',
  ];
  const traders = [
    'Vi the baker',
    'Orin the ferryman',
    'Ada the tailor',
    'Pip the porter',
    'Nell the singer',
    'Kit the child',
  ];
  // Each stall will make one exchange. A stall can share more of its
  // story if you arrive with a memory another trader gave you.
  const offers = [
    [
      0,
      0,
      5,
      'An umbrella leans against the oven. Vi opens it indoors. “I need a wet morning for the dough.”',
      'Vi folds your rain into a pie. You remember a green apple, eaten right down to its paper label.',
    ],
    [
      0,
      2,
      9,
      'Vi waves a towel at the cold grate. “Could you spare the smell of a fire?”',
      'A rectangle of light falls on the stones. You know that kitchen. Your height is still marked on its door.',
    ],
    [
      0,
      11,
      10,
      '“Bring me an ocean,” Vi says. “I could make a sunrise wide enough for everybody.”',
      'For a moment the bread rolls are tiny suns. Vi wraps one in a square of yesterday’s news.',
    ],
    [
      1,
      1,
      3,
      'Orin is mending a net with both hands. “Could you hum? The tide forgets to turn without a tune.”',
      'The river reverses. A single grain of salt comes to rest on your tongue.',
    ],
    [
      1,
      0,
      11,
      'Orin holds a seashell to his good ear. “There used to be a little weather in here.”',
      'You pour rain into the shell. A whole beach unfolds under your feet, complete with one abandoned shoe.',
    ],
    [
      1,
      7,
      8,
      '“Ring that once,” says Orin. “I know who made it.”',
      'The maker’s name rings through the fog. It is yours, spoken in a voice you last heard at six.',
    ],
    [
      2,
      2,
      6,
      'Ada has sewn a tail onto a diamond of cloth. “It needs a little updraft.”',
      'The smoke lifts the kite. A boy on the roof laughs and you feel a string pulling at your thumb.',
    ],
    [
      2,
      1,
      8,
      '“Try the high part,” Ada says, holding a needle to the groove of a record.',
      'A name appears in red stitches inside your collar. Someone wanted you found.',
    ],
    [
      2,
      4,
      9,
      '“Lend me the memory of a journey and I can sew a return ticket.”',
      'You hear a gate click. One loose board on the porch creaks exactly as you remember.',
    ],
    [
      3,
      2,
      4,
      'Pip is shoveling coal into a suitcase. “Just a puff and we can leave.”',
      'You smell hot iron. The station clock has stopped at the minute you waved goodbye.',
    ],
    [
      3,
      5,
      7,
      '“Lunch for a bell?” Pip lifts an apple-sized brass bell from a trolley.',
      'Pip takes a bite. The bell gives a small, satisfied ding, and the hotel lobby comes back to you.',
    ],
    [
      3,
      8,
      1,
      '“Say your name into this speaking tube.” Pip covers one ear.',
      'The tube sings your name back with piano accompaniment. The melody is older than the station.',
    ],
    [
      4,
      0,
      7,
      '“I need a rhythm section,” Nell says, pointing to the tin roof.',
      'Rain starts a drum roll. A bell sounds in the empty square. You remember every Sunday it woke you.',
    ],
    [
      4,
      3,
      11,
      'Nell has a glass of water and a little wooden boat. “One pinch should do it.”',
      'The boat pitches wildly. A gull steals your sandwich. You can taste the sea again.',
    ],
    [
      4,
      6,
      10,
      'Nell watches the dark above the wire. “Think your kite could pull the sun up?”',
      'A thin line of lemon light slips into the square. Even the pigeons applaud.',
    ],
    [
      5,
      1,
      6,
      'Kit has broken the string on a red kite. “Could I tie it to a song instead?”',
      'Kit whistles. The kite follows the last note through a gap between two chimneys.',
    ],
    [
      5,
      5,
      8,
      '“Share that apple and I’ll tell you the secret word.” Kit holds out a pocketknife.',
      'Kit whispers a name into the apple core. In the morning a tree will know it too.',
    ],
    [
      5,
      9,
      0,
      '“What was it like on your street when it rained?” Kit asks.',
      'You remember the overflowing gutter and the chalk river racing to the drain. Kit pockets the key to your house.',
    ],
  ].map(([who, give, get, ask, result]) => ({ who, give, get, ask, result }));
  const endings = [
    [
      'A pocket of change',
      [],
      'The market closes. You take home what you have left. For weeks, every coat you put on smells faintly of somebody else’s childhood.',
      'Leave by the side gate with any three memories.',
    ],
    [
      'Room for two',
      [5, 9],
      'You find the old kitchen with the light on. Your father is at the table, slicing an apple with a butter knife. You take the other chair.',
      'Something green to eat in a familiar kitchen.',
    ],
    [
      'Sunday service',
      [4, 7],
      'The little train pulls up to the square. Pip rings the bell and every empty seat fills with someone who missed the last departure.',
      'A departure and something to announce it.',
    ],
    [
      'A name in the sand',
      [8, 11],
      'The waves spell your name in broken shells. You write your mother’s beside it, and for once the tide waits for you to finish.',
      'An identity and a whole stretch of coast.',
    ],
    [
      'Kite weather',
      [6, 0, 3],
      'A shower of salt rain lifts the kite over the harbor wall. The child on the other end of the line is you, just tall enough to reach.',
      'A flying toy, wet weather and a pinch from the ferry.',
    ],
    [
      'The opening act',
      [10, 1, 7],
      'A gold curtain rises above the rooftops. Nell strikes the bell. You know the tune, and this time you come in on the right beat.',
      'Greet sunrise with a tune and a chime.',
    ],
    [
      'The long way home',
      [5, 9, 11],
      'Your house sails down to the sea. You eat an apple on the porch while the waves sing beneath the floorboards.',
      'A house, a green snack and a new shoreline.',
    ],
    [
      'First words',
      [10, 8, 3],
      'Day breaks on the salt flats. Kit calls your name. You remember teaching them to say it. They tug your sleeve. “Again.”',
      'Bring your name and salt into the first light.',
    ],
    [
      'The last stall',
      [6, 8, 10],
      'You set a kite, your name and the dawn on the empty counter. The market recognizes its founder. You have one hour to lend. Who needs it most?',
      'Visit four different endings, then fly a kite into dawn with your name on it.',
    ],
  ].map(([title, needs, body, hint]) => ({ title, needs, body, hint }));
  const count = (mask) => mask.toString(2).split('1').length - 1;
  function fresh() {
    return {
      bag: [0, 1, 2],
      closed: 0,
      turn: 0,
      end: -1,
      line: 'You came to buy back a childhood you can barely remember. Under the viaduct a stranger lends you an hour. “Trade what you have,” she says. “Bring three memories to the gate.”',
    };
  }
  function trade(r, id) {
    const o = offers[id];
    if (!o || r.end >= 0 || r.turn === 6 || r.closed & (1 << o.who) || !r.bag.includes(o.give)) return r;
    const bag = r.bag.slice();
    bag[bag.indexOf(o.give)] = o.get;
    return { bag, closed: r.closed | (1 << o.who), turn: r.turn + 1, end: -1, line: o.result };
  }
  function doors(r, seen) {
    return endings
      .map((e, i) => i)
      .filter((i) => endings[i].needs.every((m) => r.bag.includes(m)) && (i !== 8 || count(seen) >= 4));
  }
  function walk(log, seen) {
    let r = fresh();
    for (const n of log) {
      if (n >= 18) {
        if (doors(r, seen).includes(n - 18)) r = { ...r, end: n - 18, line: endings[n - 18].body };
        break;
      }
      const next = trade(r, n);
      if (next === r) break;
      r = next;
    }
    return r;
  }
  function paths(root, seen) {
    const result = [],
      queue = [[root, []]],
      known = new Set();
    for (const [r, log] of queue) {
      const id =
        r.bag
          .slice()
          .sort((a, b) => a - b)
          .join(',') +
        ':' +
        r.closed;
      if (known.has(id)) continue;
      known.add(id);
      for (const i of doors(r, seen)) if (!result[i]) result[i] = log;
      for (let i = 0; i < offers.length; i++) {
        const next = trade(r, i);
        if (next !== r) queue.push([next, [...log, i]]);
      }
    }
    return result;
  }
  function nightfair(u) {
    const { s, stage, el, canvas, metrics, score, button, guide, say, hotkeys } = u;
    const { rect, dot, line, text, c, point, bg } = canvas(
      'A lantern market under six stone arches. Choose a numbered stall to read its offers. Your three memories are below.',
      780,
      314,
    );
    const ink = '#201b35',
      gold = '#ffd37d',
      cream = '#fff1db',
      mint = '#8de9c1',
      coats = ['#dc7273', '#57afb2', '#b189cd', '#cf9652', '#7983df', '#80b876'];
    const box = el('div', stage),
      heading = el('strong', box),
      body = el('p', box),
      actions = el('div', box);
    box.style.cssText =
      'padding:14px 18px 4px;max-width:780px;margin:auto;background:#201b35;color:#fff1db';
    heading.style.cssText = 'font:700 15px system-ui;color:#ffd37d';
    body.style.cssText = 'font:16px/1.45 Georgia,serif;color:#fff1db;margin:7px 0 10px';
    actions.style.cssText = 'display:flex;flex-wrap:wrap;gap:6px;padding-bottom:8px';
    let r,
      view = 'street',
      stall = 0,
      offer = 0,
      page = 0;
    // An interrupted import can have a valid shape but a broken trade sequence.
    function legal(log) {
      const state = walk(log, s.seen);
      return state.turn + (state.end >= 0 ? 1 : 0) === log.length;
    }

    s.paths.forEach((p, i) => {
      if (p.length && !legal(p)) {
        s.paths[i] = [];
        s.seen &= ~(1 << i);
      }
    });
    if (!legal(s.log)) s.log = [];
    const open = (o) => trade(r, o) !== r;
    function draw() {
      bg('#171632');
      dot(643, 39, 29, gold);
      dot(655, 29, 27, '#171632');
      for (let i = 0; i < 30; i++) rect(26 * i, 65 - ((i * 23) % 43), 24, 95, '#31294b');
      rect(0, 82, 780, 167, '#59405d');
      for (let j = 0; j < 6; j++) {
        const x = 65 + 130 * j,
          closed = r.closed & (1 << j),
          lit = [0, 1, 2].some((a) => open(j * 3 + a)),
          col = coats[j];
        dot(x, 142, 57, ink);
        rect(x - 57, 141, 114, 109, ink);
        dot(x, 142, 51, closed ? '#282337' : '#754355');
        rect(x - 51, 141, 102, 96, closed ? '#282337' : '#754355');
        if (!closed) {
          for (const d of [-1, 1]) {
            line(x + d * 38, 114, x + d * 38, 140, ink, 3);
            dot(x + d * 38, 143, 10, gold);
          }
          dot(x, 191, 28, col);
          dot(x, 158, 21, '#38213b');
          dot(x, 163, 17, j % 2 ? '#b9785e' : '#f6b788');
          for (const d of [-1, 1]) dot(x + d * 7, 162, 3, ink);
          // Each hat doubles as a sign for the stall.
          if (j === 0) {
            for (const d of [-11, 0, 11]) dot(x + d, d === 0 ? 131 : 137, 11, cream);
            rect(x - 18, 138, 36, 12, cream);
          } else if (j === 1) {
            rect(x - 22, 132, 44, 16, col);
            rect(x - 24, 145, 48, 6, ink);
            dot(x, 140, 5, gold);
          } else if (j === 2) {
            dot(x + 12, 136, 12, col);
            line(x + 6, 143, x + 23, 121, gold, 3);
            for (const d of [-1, 1]) {
              dot(x + d * 7, 162, 7, ink);
              dot(x + d * 7, 162, 5, cream);
              dot(x + d * 7, 162, 3, ink);
            }
          } else if (j === 3) {
            rect(x - 23, 136, 46, 15, col);
            rect(x - 25, 144, 50, 3, gold);
            rect(x - 9, 137, 18, 5, cream);
          } else if (j === 4) {
            rect(x - 23, 142, 46, 7, col);
            dot(x - 14, 142, 8, '#ffa2ab');
            dot(x - 14, 142, 3, gold);
            for (const d of [-1, 1]) dot(x + d * 17, 172, 4, gold);
          } else {
            dot(x, 144, 14, col);
            dot(x, 128, 6, gold);
            rect(x - 19, 145, 38, 7, cream);
          }

          rect(x - 48, 189, 96, 23, '#a56554');
          rect(x - 50, 187, 100, 6, gold);
        } else for (let i = 0; i < 6; i++) rect(x - 46, 130 + 13 * i, 92, 11, '#453752');
        text(closed ? 'Closed' : traders[j].split(' ')[0], x, 224, 22, cream);
        dot(x, 93, 21, view === 'stall' && j === stall ? gold : lit ? mint : '#63546f');
        text(j + 1, x, 93, 24, ink);
      }
      rect(0, 244, 780, 70, ink);
      for (const [i, id] of r.bag.entries()) {
        const x = i * 252 + 138;
        rect(x - 117, 254, 234, 49, '#403052');
        dot(x - 86, 278, 12, coats[id % 6]);
        dot(x - 90, 274, 4, cream);
        text(items[id], x + 14, 279, 25, cream);
      }
      text(
        r.end >= 0
          ? 'PAST THE GATE'
          : r.turn === 6
            ? 'ONE O’CLOCK'
            : '00:' + String(r.turn * 10).padStart(2, '0'),
        21,
        36,
        27,
        gold,
        'left',
      );
      text(
        view === 'book' ? 'THE ALBUM' : view === 'gate' ? 'THE GATE' : 'NIGHT MARKET',
        389,
        36,
        26,
        cream,
      );
    }
    function choice(label, fn, disabled = false) {
      const b = button(label, fn, actions);
      b.disabled = disabled;
      b.style.cssText =
        (view === 'street' ? 'flex:1 1 max(130px,30%);' : 'flex:1 1 135px;') +
        'white-space:normal;min-height:42px;padding:8px;font-size:14px;line-height:1.3;border:1px solid #746085';
      return b;
    }
    function refresh(note = '', act = 0) {
      r = walk(s.log, s.seen);
      if (r.end >= 0) {
        s.seen |= 1 << r.end;
        if (!s.paths[r.end].length || s.log.length < s.paths[r.end].length)
          s.paths[r.end] = s.log.slice();
        if (view !== 'book') view = 'end';
      }
      const discovered = count(s.seen),
        doorsNow = doors(r, s.seen);
      metrics(
        ['Time left', r.end >= 0 ? '—' : (6 - r.turn) * 10 + ' min'],
        ['Trades', r.turn + ' / 6'],
        ['Endings', discovered + ' / 9'],
        ['Gates', r.end >= 0 ? '—' : doorsNow.length],
      );
      undo.disabled = !s.log.length;
      gate.disabled = r.end >= 0;
      market.disabled = r.end >= 0 || r.turn === 6;
      if (view === 'street' && r.turn === 6) view = 'gate';
      c.setAttribute(
        'aria-label',
        'Night market. You carry ' + r.bag.map((i) => items[i]).join(', ') + '.',
      );
      score(discovered, act);
      draw();
      actions.replaceChildren();
      let title = '',
        story = '',
        help = '';
      if (view === 'street') {
        title = r.turn ? traders[offers[s.log[r.turn - 1]].who] : 'The borrowed hour';
        story = r.line;
        help = 'Choose a stall. Green numbers mark trades you can afford. Open the album for clues.';
        traders.forEach((v, j) => choice(j + 1 + ' · ' + v, () => visit(j), !!(r.closed & (1 << j))));
      }
      if (view === 'stall') {
        const id = stall * 3 + offer,
          o = offers[id];
        title = traders[stall] + ' · ' + items[o.give] + ' → ' + items[o.get];
        story = o.ask;
        for (let i = 0; i < 3; i++) {
          const j = stall * 3 + i,
            p = offers[j];
          choice((offer === i ? '◆ ' : '') + items[p.give] + ' → ' + items[p.get], () => {
            offer = i;
            refresh();
          });
        }
        choice('Trade · 10 min', exchange, !open(id));
        help = open(id)
          ? 'Trading closes this stall for the night.'
          : 'You need ' + items[o.give] + ' for this trade. Browse the other offers.';
      }
      if (view === 'gate') {
        title = 'The keeper’s keys';
        story =
          r.turn === 6
            ? r.line + ' The clock strikes one.'
            : '“Every key fits a different door. Choose a memory to live in.”';
        for (const i of doorsNow.slice().reverse())
          choice(i ? endings[i].title : 'Side gate', () => leave(i));
        help =
          r.turn === 6
            ? 'Choose an exit or undo a trade.'
            : 'Leave through a door or return to the market. The side gate is always open.';
      }
      if (view === 'end') {
        const e = endings[r.end];
        title = 'Ending ' + (r.end + 1) + ' · ' + e.title;
        story = e.body;
        choice('Another night', again);
        choice('Read album', () => {
          page = r.end;
          view = 'book';
          refresh();
        });
        help =
          discovered === 9
            ? 'All nine endings found. The hour is yours.'
            : 'Ending saved. Undo to explore a different trade.';
      }
      if (view === 'book') {
        const e = endings[page],
          found = !!(s.seen & (1 << page));
        title = 'Page ' + (page + 1) + ' / 9 · ' + (found ? e.title : 'Unwritten');
        story = found ? e.body : e.hint;
        choice('‹ Page', () => turn(-1));
        choice('Next page ›', () => turn(1));
        choice('Route hint', tip, r.end >= 0);
        choice('Trade list', list, !found);
        help = found
          ? 'Your shortest recorded route took ' + (s.paths[page].length - 1) * 10 + ' minutes.'
          : 'Find this ending by leaving with the right memories.';
      }
      heading.textContent = title;
      body.textContent = note || story;
      say(help);
    }
    function visit(j) {
      if (r.end >= 0 || r.closed & (1 << j)) return;
      stall = j;
      offer = Math.max(
        0,
        [0, 1, 2].findIndex((i) => open(j * 3 + i)),
      );
      view = 'stall';
      refresh();
    }
    function exchange() {
      if (view !== 'stall' || !open(stall * 3 + offer)) return;
      s.log.push(stall * 3 + offer);
      view = 'street';
      refresh('', 1);
    }
    function leave(i) {
      if (view !== 'gate' || r.end >= 0 || !doors(r, s.seen).includes(i)) return;
      s.log.push(18 + i);
      refresh('', 1);
    }
    function turn(d) {
      page = (9 + page + d) % 9;
      refresh();
    }
    function list() {
      const route = s.paths[page].slice(0, -1).map((id) => {
        const o = offers[id];
        return traders[o.who].split(' ')[0] + ' · ' + items[o.give] + ' → ' + items[o.get];
      });
      refresh(route.length ? route.join(' / ') : 'Use the side gate immediately.');
    }
    function tip() {
      if (page === 8 && count(s.seen) < 4) {
        refresh('Collect four different endings to open the last stall.');
        return;
      }
      const path = paths(r, s.seen)[page];
      if (!path) {
        refresh('That path has closed. Undo a trade or start another night.');
        return;
      }
      if (!path.length) {
        refresh(
          'You have the right memories. Go to the gate and choose ' +
            (page ? endings[page].title : 'Side gate') +
            '.',
        );
        return;
      }
      const o = offers[path[0]];
      refresh('Try ' + traders[o.who] + ' · ' + items[o.give] + ' → ' + items[o.get] + '.');
    }
    function again() {
      s.log = [];
      view = 'street';
      refresh();
    }
    const market = button('Market', () => {
        view = 'street';
        refresh();
      }),
      gate = button('Gate', () => {
        view = 'gate';
        refresh();
      }),
      undo = button('Undo', () => {
        s.log.pop();
        view = 'street';
        refresh();
      });
    button('Album', () => {
      view = 'book';
      refresh();
    });
    button('New night', again);
    c.onpointerdown = (e) => {
      const [x, y] = point(e);
      if (x >= 0 && x < 780 && y >= 70 && y <= 244) visit(Math.min(5, Math.floor(x / 130)));
    };
    function browse(d) {
      if (view === 'book') turn(d);
      else if (view === 'stall') {
        offer = (offer + 3 + d) % 3;
        refresh();
      }
    }
    hotkeys({
      ...Object.fromEntries(traders.map((_, j) => [j + 1, () => visit(j)])),
      ArrowRight: () => browse(1),
      ArrowLeft: () => browse(-1),
      t: exchange,
      g: () => gate.click(),
      u: () => undo.click(),
      m: () => market.click(),
      a: () => {
        view = 'book';
        refresh();
      },
    });
    guide(
      'Carry three memories through the market. Choose a stall (1–6) and browse with the arrows. Trade with T. Each trader accepts one deal per night. G opens the gate at any time. A opens your album of endings, clues and routes. Undo keeps every ending you discover.',
    );
    refresh();
  }
  if (typeof module !== 'undefined')
    module.exports = { nightfair, fresh, trade, walk, doors, paths, offers, endings };
  else root.Cabinets.games.nightfair = nightfair;
})(globalThis);
