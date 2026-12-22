(function (root) {
  'use strict';
  const clues = Object.fromEntries([
    ['BAIL', 'Scoop water from a boat'],
    ['COLD', 'Lacking warmth'],
    ['CORD', 'Twisted strands'],
    ['CARD', 'A greeting in an envelope'],
    ['WARD', 'A hospital division'],
    ['WARM', 'Pleasantly heated'],
    ['WORD', 'A dictionary entry'],
    ['WORM', 'Small wriggling garden guest'],
    ['FORM', 'Paperwork to fill out'],
    ['FORD', 'A shallow river crossing'],
    ['FOLD', 'Make a crease'],
    ['GOLD', 'A medal for first place'],
    ['GOLF', 'Sport played on a course'],
    ['WOLF', 'A howling pack animal'],
    ['WOOF', 'A dog’s short bark'],
    ['ROOF', 'Shelter overhead'],
    ['ROOT', 'Plant anchor'],
    ['BOOT', 'Tall footwear'],
    ['BOOK', 'Read it from cover to cover'],
    ['COOK', 'Work over a stove'],
    ['LOOK', 'Cast your eyes'],
    ['LOCK', 'A key fits here'],
    ['ROCK', 'A piece of stone'],
    ['SOCK', 'A stocking with a heel'],
    ['SACK', 'A rough cloth bag'],
    ['BACK', 'Opposite of front'],
    ['BANK', 'River edge'],
    ['BARK', 'Tree skin'],
    ['DARK', 'Without light'],
    ['DARE', 'A risky challenge'],
    ['CARE', 'Look after'],
    ['CORE', 'An apple’s center'],
    ['CORK', 'A bottle stopper'],
    ['FORK', 'A four-tined utensil'],
    ['PORK', 'Meat from a pig'],
    ['PARK', 'Green space in town'],
    ['PART', 'A piece of the whole'],
    ['PORT', 'Harbor for ships'],
    ['SORT', 'Arrange into groups'],
    ['SOFT', 'Easy to squeeze'],
    ['LOFT', 'Room under the roof'],
    ['LOST', 'Unable to find the way'],
    ['COST', 'What you pay'],
    ['MOST', 'The greatest amount'],
    ['MIST', 'Low cloud'],
    ['FIST', 'Hand with fingers closed'],
    ['FISH', 'Catch with a rod'],
    ['DISH', 'A plate or bowl'],
    ['DASH', 'A quick sprint'],
    ['CASH', 'Coins and bills'],
    ['CAST', 'Throw a fishing line'],
    ['FAST', 'Quick as a flash'],
    ['LAST', 'At the end'],
    ['LASH', 'A hair at the eyelid'],
    ['WASH', 'Clean with water'],
    ['WISH', 'A birthday candle thought'],
    ['WITS', 'Mental sharpness'],
    ['HITS', 'Successful chart songs'],
    ['HATS', 'Worn on heads'],
    ['CATS', 'Kittens grown up'],
    ['BATS', 'Flying mammals'],
    ['BAGS', 'Shopping carriers'],
    ['BEDS', 'Places to sleep'],
    ['BUDS', 'Unopened blooms'],
    ['BUGS', 'Insects or code defects'],
    ['HUGS', 'Warm embraces'],
    ['HOGS', 'Farmyard pigs'],
    ['DOGS', 'Canine pets'],
    ['LOGS', 'Pieces of a felled tree'],
    ['LEGS', 'Table supports'],
    ['LETS', 'Allows'],
    ['LENS', 'Curved glass in a camera'],
    ['LEND', 'Give on loan'],
    ['LAND', 'Come down from a flight'],
    ['HAND', 'It may wear a glove'],
    ['HARD', 'Difficult or solid'],
    ['HARE', 'Long-eared runner'],
    ['HERE', 'In this place'],
    ['HERO', 'A story’s brave lead'],
    ['ZERO', 'Nothing on the scoreboard'],
    ['HIRE', 'Take on an employee'],
    ['FIRE', 'Flames and heat'],
    ['FINE', 'A parking penalty'],
    ['LINE', 'A queue'],
    ['LIME', 'Tart green citrus'],
    ['LIFE', 'A game character may lose one'],
    ['LIKE', 'Find agreeable'],
    ['BIKE', 'A two-wheeled ride'],
    ['BITE', 'A mouthful'],
    ['KITE', 'Flown on a string'],
    ['SITE', 'Location of a building'],
    ['SIDE', 'One face of a cube'],
    ['RIDE', 'Travel on horseback'],
    ['RISE', 'Go up'],
    ['ROSE', 'A flower with thorns'],
    ['NOSE', 'A face’s scent detector'],
    ['NOTE', 'Short written message'],
    ['VOTE', 'A ballot choice'],
    ['VOLT', 'Unit of electric potential'],
    ['BOLT', 'Lightning streak'],
    ['BOAT', 'Vessel on water'],
    ['GOAT', 'A horned climber'],
    ['GOAL', 'The target of a match'],
    ['COAL', 'Black fuel from a mine'],
    ['COAT', 'Outer garment'],
    ['CART', 'A wagon for groceries'],
    ['CANE', 'A walking stick'],
    ['CAKE', 'Birthday dessert'],
    ['BAKE', 'Use an oven'],
    ['LAKE', 'Water surrounded by land'],
    ['LANE', 'A narrow road'],
    ['LATE', 'Behind schedule'],
    ['DATE', 'A day on the calendar'],
    ['DATA', 'Facts and figures'],
    ['DOTE', 'Shower with affection'],
    ['DOVE', 'A bird of peace'],
    ['LOVE', 'Deep affection'],
    ['LIVE', 'Broadcast as it happens'],
    ['GIVE', 'Hand over a gift'],
    ['DIVE', 'Jump headfirst'],
    ['DICE', 'Cubes with pips'],
    ['RICE', 'A grain in sushi'],
    ['RICH', 'Wealthy'],
    ['DIME', 'A ten-cent coin'],
    ['TIME', 'What clocks measure'],
    ['TIDE', 'The sea’s regular rise'],
    ['TILE', 'One piece of a mosaic'],
    ['PILE', 'A heap'],
    ['PINE', 'An evergreen'],
    ['MINE', 'A source of ore'],
    ['MIND', 'Your thoughts'],
    ['WIND', 'A moving mass of air'],
    ['WINE', 'A drink made from grapes'],
    ['WING', 'A bird’s flight surface'],
    ['KING', 'Crowned ruler'],
    ['RING', 'A band around a finger'],
    ['SING', 'Make music with your voice'],
    ['SONG', 'A tune with words'],
    ['LONG', 'Far from short'],
    ['LONE', 'Without company'],
    ['BONE', 'Part of a skeleton'],
    ['CONE', 'An ice cream holder'],
    ['COME', 'Move toward me'],
    ['HOME', 'Where you live'],
    ['HOLE', 'An opening in the ground'],
    ['POLE', 'A long straight shaft'],
    ['POLL', 'A survey'],
    ['POOL', 'A place to swim'],
    ['FOOL', 'A court jester'],
    ['FOOT', 'Twelve inches'],
    ['FOOD', 'What you eat'],
    ['GOOD', 'Opposite of bad'],
    ['WOOD', 'Timber'],
    ['WOOL', 'A sheep’s fleece'],
    ['COOL', 'Slightly chilly'],
    ['TOOL', 'A hammer is one'],
    ['TOLL', 'A bridge fee'],
    ['TALL', 'High in stature'],
    ['MAIL', 'Letters in transit'],
    ['MAIN', 'Most important'],
    ['RAIN', 'Water from clouds'],
    ['PAIN', 'Aches or discomfort'],
    ['PAIR', 'Two of a kind'],
    ['FAIR', 'Just and equal'],
    ['HAIR', 'It grows on your head'],
    ['HAIL', 'Frozen pellets'],
    ['SAIL', 'Catch wind on a mast'],
    ['SOIL', 'Earth for planting'],
    ['SOUL', 'The spirit within'],
    ['FOUL', 'A breach of sports rules'],
    ['FOIL', 'Thin metal sheet'],
    ['FAIL', 'Fall short of a goal'],
    ['FALL', 'Season after summer'],
    ['FULL', 'Filled to capacity'],
    ['FUEL', 'Powers an engine'],
    ['DUEL', 'A fight between two'],
    ['DUET', 'Music for two'],
    ['DIET', 'Usual food intake'],
    ['DUST', 'Fine dry particles'],
    ['RUST', 'Corrosion on iron'],
    ['REST', 'Take a break'],
    ['NEST', 'A bird’s home'],
    ['BEST', 'Better than all others'],
    ['BELL', 'A ringing instrument'],
    ['BELT', 'A strap at the waist'],
    ['MELT', 'Turn solid to liquid'],
    ['MEAT', 'Flesh used for food'],
    ['HEAT', 'Warmth from a stove'],
    ['HEAD', 'Home to the brain'],
    ['LEAD', 'Go first'],
    ['LOAD', 'Cargo'],
    ['ROAD', 'Path for cars'],
    ['READ', 'Take in written words'],
    ['REED', 'Plant beside water'],
    ['SEED', 'Plant waiting to sprout'],
    ['FEED', 'Give food to'],
    ['FEET', 'What shoes cover'],
    ['MEET', 'Get together'],
    ['BEET', 'A deep red root'],
    ['BEAR', 'A large furry mammal'],
    ['PEAR', 'A bell-shaped fruit'],
    ['PEAK', 'A mountain top'],
    ['PEEK', 'Take a quick look'],
    ['PEEL', 'Remove the skin'],
    ['HEEL', 'The back of a shoe'],
    ['HELL', 'A fiery underworld'],
    ['HILL', 'A small rise in land'],
    ['MILL', 'A grain grinder'],
    ['MILK', 'A dairy drink'],
    ['SILK', 'A fine fabric'],
    ['SINK', 'Basin with a drain'],
    ['PINK', 'A pale red'],
    ['PICK', 'Choose one'],
    ['PACK', 'Fill a suitcase'],
    ['PAGE', 'A leaf in a book'],
    ['CAGE', 'An enclosure with bars'],
    ['CAVE', 'A chamber in rock'],
    ['SAVE', 'Keep for later'],
    ['WAVE', 'A moving ridge of water'],
    ['WALL', 'A vertical barrier'],
    ['WELL', 'Source of groundwater'],
    ['WILL', 'A document of last wishes'],
    ['BILL', 'A request for payment'],
    ['BALL', 'Round toy'],
    ['CALL', 'Use a phone'],
    ['CELL', 'A tiny unit of life'],
    ['SELL', 'Trade for money'],
    ['TELL', 'Say aloud'],
    ['TAIL', 'A dog wags it'],
    ['TALK', 'Carry on a conversation'],
    ['WALK', 'Travel on foot'],
    ['WAIT', 'Stay until later'],
    ['BAIT', 'A lure on a hook'],
    ['BEAT', 'A steady rhythm'],
    ['BEAM', 'A ray of light'],
    ['TEAM', 'A group playing together'],
    ['TEAR', 'Rip apart'],
    ['YEAR', 'Twelve months'],
    ['NEAR', 'Close by'],
    ['GEAR', 'A toothed wheel'],
    ['DEAR', 'Precious to someone'],
    ['DEAL', 'Hand out cards'],
    ['SEAL', 'A flippered marine mammal'],
    ['REAL', 'Genuine'],
    ['REEL', 'A spool of film'],
    ['TOES', 'Five on each foot'],
    ['TONS', 'Very heavy measures'],
    ['TONE', 'A musical sound'],
    ['TUNE', 'A melody'],
  ]);
  const words = Object.keys(clues);
  function apart(a, b) {
    return [...a].reduce((n, c, i) => n + (c !== b[i]), 0);
  }
  const graph = Object.fromEntries(words.map((a) => [a, words.filter((b) => apart(a, b) === 1)]));
  function path(from, to, banned = []) {
    const seen = new Set([...banned, from]),
      queue = [[from]];
    for (let i = 0; i < queue.length; i++) {
      const p = queue[i],
        w = p.at(-1);
      if (w === to) return p;
      for (const b of graph[w])
        if (!seen.has(b)) {
          seen.add(b);
          queue.push([...p, b]);
        }
    }
    return null;
  }
  const chapters = [
    'LOVE LIFE',
    'BEAR GOAT',
    'COLD WARM',
    'RAIN SOIL',
    'HILL PEAK',
    'CATS DOGS',
    'BOOK READ',
    'HARD SOFT',
    'FISH BOAT',
    'ROOF WELL',
    'KING HERO',
    'HEAD TAIL',
    'SEED ROOT',
    'LEAD GOLD',
    'CAKE MILK',
    'BEAT SONG',
    'WALK RIDE',
    'WISH GOOD',
    'WAVE SAIL',
    'DUST WIND',
  ].map((pair) => pair.split(' '));
  function bridge(pair, log) {
    const sides = [[pair[0]], [pair[1]]],
      used = [...pair];
    let count = 0;
    for (const key of log) {
      const i = +(key >= words.length),
        w = words[key % words.length];
      if (
        apart(sides[0].at(-1), sides[1].at(-1)) === 1 ||
        used.includes(w) ||
        !graph[sides[i].at(-1)].includes(w)
      )
        break;
      sides[i].push(w);
      used.push(w);
      count++;
    }
    const endpoints = sides.map((a) => a.at(-1)),
      done = apart(...endpoints) === 1,
      route = path(
        ...endpoints,
        used.filter((w) => !endpoints.includes(w)),
      );
    return { sides, used, count, endpoints, done, route, par: path(...pair).length - 2 };
  }
  function scramble(seed) {
    const a = words[seed % words.length];
    const others = words.filter((b) => {
      const r = path(a, b);
      return r && r.length >= 5 && r.length <= 13;
    });
    return [a, others[Math.floor(seed / words.length) % others.length]];
  }
  function rungs({ s, metrics, canvas, button, score, say, hotkeys, guide }) {
    const { c, point, bg, rect, text, dot, line } = canvas(
      'Two halves of a word bridge. Pick an end and change one letter to reach the other side.',
      660,
      492,
    );
    const gold = '#ffcf7f',
      cyan = '#87e8ff',
      mint = '#9befa7',
      ink = '#171633',
      white = '#fff5eb',
      rose = '#fb87ad';
    let j,
      pair,
      v,
      side = 0,
      options = [],
      reading = false,
      page = 0,
      tip = '',
      target = '',
      spot = -1;
    const log = () => s.logs[j];
    const swap = button('Swap ends', flip),
      peek = button('Show words', reveal),
      hint = button('Hint', help),
      book = button('Trail', history),
      back = button('Undo', undo),
      again = button('Retry', reset);
    button('‹ Bridge', () => load(-1));
    button('Bridge ›', () => load(1));
    const wild = button('Shuffle', shuffle);
    function letters(w, x, y, color) {
      for (let i = 0; i < 4; i++) {
        const u = x + i * 53;
        rect(u - 24, y - 30, 48, 60, spot === i ? white : color);
        rect(u - 21, y - 27, 42, 54, ink);
        text(w[i], u, y, 32, spot === i ? white : color);
      }
    }
    function trail() {
      const chain = [...v.sides[0], ...(v.done ? [] : ['····']), ...v.sides[1].slice().reverse()];
      text(v.done ? 'BRIDGE COMPLETE' : 'YOUR TRAIL', 330, 40, 30, v.done ? mint : white);
      const last = Math.floor((chain.length - 1) / 20);
      page = Math.min(page, last);
      chain.slice(20 * page, 20 * page + 20).forEach((w, i) => {
        const n = i + 20 * page,
          x = 96 + 156 * (i % 4),
          y = 104 + 71 * Math.floor(i / 4);
        rect(x - 64, y - 27, 128, 54, '#34345b');
        const prev = chain[n - 1];
        for (let d = 0; d < 4; d++)
          text(
            w[d],
            x - 36 + 24 * d,
            y,
            29,
            !prev || prev[d] === w[d] ? white : n < v.sides[0].length ? gold : cyan,
          );
        if (i % 4 !== 3 && n !== chain.length - 1) text('→', x + 78, y, 20, mint);
      });
      text(
        page < last ? 'Tap for the next page' : v.done ? 'Tap for the next bridge' : 'Tap to return',
        330,
        465,
        23,
        white,
      );
    }
    function draw(action = 0) {
      const count = s.best.filter(Boolean).length;
      score(count, action);
      metrics(
        ['Bridge', j === 20 ? 'Wild' : j + 1 + '/20'],
        ['Words', v.count + ' / ' + v.par],
        ['Best', j === 20 ? '–' : s.best[j] || '–'],
        ['Linked', count + '/20'],
      );
      swap.disabled = peek.disabled = hint.disabled = v.done || reading;
      book.textContent = reading ? 'Back' : 'Trail';
      book.disabled = v.done;
      back.disabled = !v.count;
      peek.textContent = s.show ? 'Hide words' : 'Show words';
      wild.textContent = j === 20 ? 'New pair' : 'Shuffle';
      bg('#171633');
      if (reading || v.done) {
        trail();
        say(
          v.done
            ? (v.count === v.par ? 'Shortest bridge! ' : 'Connected! ') +
                (j === 20
                  ? 'Try another shuffled pair.'
                  : s.best.filter((n, i) => n && n === path(...chapters[i]).length - 2).length +
                    ' of 20 at par.')
            : 'The gap marks the unfinished part. Every link changes one letter.',
        );
        return;
      }
      for (let i = 0; i < 2; i++) {
        const x = 128 + i * 402,
          col = i ? cyan : gold;
        text(i === side ? 'BUILD HERE' : 'DESTINATION', x, 26, 20, i === side ? white : col);
        letters(v.endpoints[i], x - 79, 78, col);
        if (i === side) rect(x - 100, 115, 200, 5, col);
      }
      text(side ? '←' : '→', 330, 69, 39, white);
      text('Choose a clue or tap a letter to replace', 330, 151, 22, white);
      if (spot < 0) {
        options.forEach((w, i) => {
          const x = i % 2 ? 340 : 12,
            y = 180 + 60 * Math.floor(i / 2);
          const col = w === target ? mint : '#343355';
          rect(x, y, 308, 53, col);
          text((i + 1) % 10, x + 21, y + 26, 21, w === target ? ink : gold);
          const label = s.show ? w : clues[w];
          const parts = label.split(' ');
          let l = '';
          while (parts.length && (l + ' ' + parts[0]).trim().length < 22)
            l = (l + ' ' + parts.shift()).trim();
          text(l, x + 170, y + (parts.length ? 15 : 26), s.show ? 26 : 20, w === target ? ink : white);
          if (parts.length) text(parts.join(' '), x + 170, y + 38, 20, w === target ? ink : white);
        });
        if (options.length <= 6 && options.length) {
          for (let y = 0; y < 5; y++) {
            rect(0, 420 + 15 * y, 660, 15, y % 2 ? '#204460' : '#234b68');
            for (let i = 0; i < 12; i++) rect((i * 81 + y * 29) % 660, 426 + y * 15, 24, 3, '#5695a3');
          }
          for (const [x, base, col] of [
            [0, 38, gold],
            [532, 546, cyan],
          ]) {
            rect(x, 395, 128, 29, '#734c46');
            rect(x, 390, 128, 8, col);
            text(pair[+(x > 0)], base + (x ? 48 : 25), 373, 23, col);
          }
          const x = 330 + (148 * (v.sides[0].length - v.sides[1].length)) / Math.max(v.par, v.count, 1);
          for (let i = 0; i < 24; i++) rect(x - 67 + i, 407 + i, 134 - i * 2, 2, gold);
          rect(x - 37, 381, 74, 26, white);
          rect(x - 14, 361, 28, 21, gold);
          for (let k = -1; k <= 1; k++) rect(x + k * 21 - 7, 387, 14, 13, ink);
          text(v.count + ' / ' + v.par + ' links', 330, 463, 23, white);
        }
        if (!options.length) text('No unused words. Swap or undo.', 330, 302, 24, rose);
      } else {
        for (let i = 0; i < 26; i++) {
          const x = 46 + (i % 9) * 71,
            y = 230 + Math.floor(i / 9) * 90;
          rect(x - 31, y - 38, 62, 76, '#343355');
          text(String.fromCharCode(65 + i), x, y, 29, white);
        }
      }
      say(
        tip ||
          (!v.route
            ? 'These ends cannot meet. Undo the last detour.'
            : v.count
              ? 'Join the two ends when they differ by just one letter.'
              : 'Change one letter at a time. Link the two words using clues on either bank.'),
      );
    }
    function read(action = 0) {
      v = bridge(pair, log());
      log().length = v.count;
      if (v.done && j < 20) s.best[j] = Math.min(s.best[j] || 999, v.count);
      options = graph[v.endpoints[side]].filter((w) => !v.used.includes(w));
      spot = -1;
      target = tip = '';
      reading = false;
      page = 0;
      draw(action);
    }
    function load(d) {
      s.page = j = (s.page + d + 21) % 21;
      pair = chapters[j] || scramble(s.seed);
      side = 0;
      read();
    }
    function choose(w) {
      if (v.done || reading || !options.includes(w)) return;
      log().push(words.indexOf(w) + side * words.length);
      read(1);
      if (!v.done) {
        tip = w + ' · ' + clues[w] + '. ' + (!v.route ? 'Dead end. Undo to reconnect.' : '');
        draw();
      }
    }
    function flip() {
      if (v.done || reading) return;
      side = 1 - side;
      read();
    }
    function help() {
      if (v.done || reading) return;
      if (!v.route) {
        tip = 'That detour cuts off the bridge. Undo until there is a route.';
        draw();
        return;
      }
      target = v.route[side ? v.route.length - 2 : 1];
      spot = -1;
      tip =
        clues[target] +
        ' · ' +
        (v.route.length - 2) +
        ' more to link. The green clue is on a shortest route.';
      draw();
    }
    function history() {
      if (v.done) return;
      page = 0;
      reading = !reading;
      draw();
    }
    function reveal() {
      if (!v.done && !reading) {
        s.show = !s.show;
        draw();
      }
    }
    function undo() {
      if (!log().length) return;
      side = +(log().pop() >= words.length);
      read();
    }
    function reset() {
      s.logs[j] = [];
      side = 0;
      read();
    }
    function shuffle() {
      if (j === 20) {
        s.seed = (Math.imul(s.seed, 1664525) + 1013904223) >>> 0;
        s.logs[20] = [];
      }
      s.page = 20;
      load(0);
    }
    function change(ch) {
      if (spot < 0 || v.done || reading) return;
      const a = [...v.endpoints[side]];
      a[spot] = ch;
      const word = a.join('');
      if (options.includes(word)) return choose(word);
      tip =
        word +
        (v.used.includes(word)
          ? ' is already in the trail.'
          : ' is outside this 249-word book. Try a clue.');
      spot = -1;
      draw();
    }
    c.onpointerdown = (e) => {
      const [x, y] = point(e);
      if (v.done || reading) {
        if ((page + 1) * 20 < v.used.length + Number(!v.done)) {
          page++;
          draw();
        } else if (v.done) {
          if (j === 20) shuffle();
          else load(1);
        } else history();
        return;
      }
      if (y < 129) {
        const i = x < 263 ? 0 : x > 397 ? 1 : -1;
        if (i !== side) {
          flip();
          return;
        }
        const index = Math.round((x - 49 - side * 402) / 53);
        spot = spot === index || index < 0 || index > 3 ? -1 : index;
        tip = spot === -1 ? '' : 'Choose a replacement letter. Tap the same tile again to cancel.';
        draw();
        return;
      }
      if (spot < 0 && y >= 180) choose(options[Math.floor((y - 180) / 60) * 2 + Number(x >= 331)]);
      else if (spot >= 0 && y >= 192) {
        const col = Math.round((x - 46) / 71),
          i = col + Math.round((y - 230) / 90) * 9;
        if (col >= 0 && col < 9 && i >= 0 && i < 26) change(String.fromCharCode(65 + i));
      }
    };
    hotkeys({
      ...Object.fromEntries(
        Array.from({ length: 10 }, (_, i) => [(i + 1) % 10, () => choose(options[i])]),
      ),
      x: flip,
      h: help,
      v: reveal,
      u: undo,
      r: reset,
      t: history,
      n: () => load(1),
      p: () => load(-1),
      Escape: () => {
        spot = -1;
        reading = false;
        draw();
      },
    });
    guide(
      'Connect the two banks. A link changes one letter without moving the others. Choose a clue with 1–9 or 0, or tap a letter on the active word and replace it. The bridge joins automatically when the ends differ by one letter. No repeats. X swaps ends, T shows your trail, V reveals the choices, H marks a shortest step. U undoes. The game uses 249 curated four-letter words.',
    );
    load(0);
  }
  if (typeof module !== 'undefined')
    module.exports = { rungs, words, clues, chapters, path, bridge, graph, scramble };
  else root.Cabinets.games.rungs = rungs;
})(globalThis);
