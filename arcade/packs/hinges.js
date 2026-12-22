(function (root) {
  'use strict';
  const issues = [
    {
      word: 'PLANET',
      clue: 'World in orbit',
      entries: [
        ['TEA', 'CUP', 'CAKE', 'A drinking vessel', 2],
        ['PINE', 'APPLE', 'SAUCE', 'Fruit with a core', 3],
        ['HAND', 'BAG', 'PIPE', 'Carry groceries in one', 1],
        ['HEAD', 'PHONE', 'BOOK', 'Device for making calls', 3],
        ['WALL', 'PAPER', 'CLIP', 'Material made from wood pulp', 3],
        ['SWEET', 'HEART', 'BEAT', 'It pumps blood', 4],
      ],
    },
    {
      word: 'TURTLE',
      clue: 'Swimmer with a shell',
      entries: [
        ['FIRE', 'TRUCK', 'STOP', 'A cargo vehicle', 0],
        ['ROSE', 'BUD', 'VASE', 'An unopened bloom', 1],
        ['COUNTRY', 'ROAD', 'BLOCK', 'Cars drive along it', 0],
        ['HILL', 'TOP', 'HAT', 'Opposite of bottom', 0],
        ['FOOT', 'BALL', 'GAME', 'A round toy that bounces', 2],
        ['SEA', 'SHELL', 'SHOCK', 'A snail carries one', 2],
      ],
    },
    {
      word: 'BASKET',
      clue: 'A woven container',
      entries: [
        ['SAND', 'BOX', 'OFFICE', 'A container with a lid', 0],
        ['POST', 'CARD', 'GAME', 'A deck has 52', 1],
        ['DOOR', 'STEP', 'LADDER', 'A single stair', 0],
        ['TOOTH', 'PICK', 'POCKET', 'Choose from a list', 3],
        ['SOUND', 'WAVE', 'LENGTH', 'A crest on the water', 3],
        ['LIP', 'STICK', 'FIGURE', 'A small fallen branch', 1],
      ],
    },
    {
      word: 'SHADOW',
      clue: 'It follows you in sunlight',
      entries: [
        ['TOOTH', 'PASTE', 'BOARD', 'A thick glue', 2],
        ['HAND', 'SHAKE', 'DOWN', 'Move rapidly back and forth', 1],
        ['BOOK', 'CASE', 'WORK', 'A detective might solve one', 1],
        ['OUT', 'SIDE', 'KICK', 'A triangle has three', 2],
        ['BIRTH', 'STONE', 'WALL', 'A small rock', 2],
        ['SIDE', 'WALK', 'WAY', 'Travel on foot', 0],
      ],
    },
    {
      word: 'RABBIT',
      clue: 'Long ears and a cotton tail',
      entries: [
        ['RAIN', 'DROP', 'KICK', 'One bead of water', 1],
        ['FIRE', 'PLACE', 'MAT', 'A location', 2],
        ['JELLY', 'BEAN', 'BAG', 'A seed that grows in a pod', 0],
        ['SNOW', 'BALL', 'PARK', 'Round thing you can throw', 0],
        ['MOON', 'LIGHT', 'HOUSE', 'What a lamp gives off', 1],
        ['OVER', 'TIME', 'LINE', 'A clock measures it', 0],
      ],
    },
    {
      word: 'SPRING',
      clue: 'The season after winter',
      entries: [
        ['STAR', 'DUST', 'PAN', 'Fine powder on a shelf', 2],
        ['AIR', 'PORT', 'HOLE', 'Place where ships dock', 0],
        ['TIGHT', 'ROPE', 'LADDER', 'A thick cord', 0],
        ['BLACK', 'BIRD', 'SONG', 'An animal with feathers', 1],
        ['NEWS', 'STAND', 'STILL', 'Get up from a seat', 3],
        ['LIFE', 'GUARD', 'DOG', 'A person on watch', 0],
      ],
    },
    {
      word: 'STREAM',
      clue: 'A small winding river',
      entries: [
        ['SUN', 'SET', 'BACK', 'A group that belongs together', 0],
        ['RAIN', 'COAT', 'HANGER', 'An outer layer of clothing', 3],
        ['CROSS', 'WORD', 'PLAY', 'A dictionary entry', 2],
        ['SEA', 'WEED', 'KILLER', 'An unwanted garden plant', 1],
        ['CUP', 'CAKE', 'WALK', 'A birthday dessert', 1],
        ['BED', 'ROOM', 'MATE', 'Space inside a building', 3],
      ],
    },
    {
      word: 'BRIDGE',
      clue: 'A way across a river',
      entries: [
        ['COW', 'BOY', 'SCOUT', 'A young lad', 0],
        ['TRAIN', 'TRACK', 'SUIT', 'A path for runners', 1],
        ['TAIL', 'WIND', 'MILL', 'Moving air', 1],
        ['BIRTH', 'DAY', 'DREAM', 'A period of 24 hours', 0],
        ['EAR', 'RING', 'TONE', 'Jewelry worn on a finger', 3],
        ['LIGHT', 'HOUSE', 'BOAT', 'A place to live', 4],
      ],
    },
    {
      word: 'BUTTON',
      clue: 'It fits through a slit',
      entries: [
        ['BLUE', 'BERRY', 'PIE', 'A small juicy fruit', 0],
        ['HAIR', 'BRUSH', 'FIRE', 'A painter dips it in color', 2],
        ['CANDLE', 'STICK', 'SHIFT', 'A slender piece of wood', 1],
        ['DRAGON', 'FRUIT', 'SALAD', 'A sweet edible harvest', 4],
        ['HORSE', 'SHOE', 'LACE', 'You wear it on your foot', 2],
        ['AFTER', 'NOON', 'TIME', 'Twelve in the daytime', 0],
      ],
    },
    {
      word: 'FOREST',
      clue: 'Home to many trees',
      entries: [
        ['SUN', 'FLOWER', 'POT', 'A gift with petals', 0],
        ['TOOL', 'BOX', 'CAR', 'A cardboard container', 1],
        ['TEAM', 'WORK', 'BENCH', 'Effort on a task', 2],
        ['DOOR', 'BELL', 'HOP', 'A metal noisemaker', 1],
        ['STAR', 'FISH', 'TANK', 'An animal with gills', 2],
        ['FINGER', 'TIP', 'TOE', 'A gratuity', 0],
      ],
    },
    {
      word: 'CANDLE',
      clue: 'It gets shorter as it burns',
      entries: [
        ['ARM', 'CHAIR', 'LIFT', 'A seat with a back', 0],
        ['PAPER', 'BACK', 'PACK', 'Opposite of front', 1],
        ['DOWN', 'TOWN', 'HALL', 'Smaller than a city', 3],
        ['SKATE', 'BOARD', 'GAME', 'A flat plank', 4],
        ['NIGHT', 'CLUB', 'HOUSE', 'A group with members', 1],
        ['GRASS', 'HOPPER', 'CAR', 'A bin that feeds a machine', 4],
      ],
    },
    {
      word: 'GARDEN',
      clue: 'A plot for growing flowers',
      entries: [
        ['HOT', 'DOG', 'PARK', 'A canine companion', 2],
        ['BIRD', 'BATH', 'ROOM', 'A long soak in water', 1],
        ['RACE', 'CAR', 'POOL', 'A four wheeled vehicle', 2],
        ['FIRE', 'WOOD', 'PECKER', 'A material with grain', 3],
        ['WILD', 'FIRE', 'FIGHTER', 'Heat and flame', 3],
        ['FOOT', 'PRINT', 'SHOP', 'Leave one with an ink pad', 3],
      ],
    },
    {
      word: 'CASTLE',
      clue: 'A fortress with towers',
      entries: [
        ['SHORT', 'CUT', 'BACK', 'What scissors do', 0],
        ['STOP', 'WATCH', 'TOWER', 'A clock on a wrist', 1],
        ['SCHOOL', 'BUS', 'STOP', 'A large passenger vehicle', 2],
        ['FLASH', 'LIGHT', 'BULB', 'Opposite of heavy', 4],
        ['WATER', 'MELON', 'BALL', 'A large fruit with a rind', 2],
        ['SILVER', 'SCREEN', 'PLAY', 'Movies appear on one', 3],
      ],
    },
    {
      word: 'PILLOW',
      clue: 'Soft place to rest your head',
      entries: [
        ['HOUSE', 'PLANT', 'FOOD', 'An organism with roots', 0],
        ['WHEEL', 'CHAIR', 'MAN', 'A seat with legs', 3],
        ['BASE', 'LINE', 'DANCE', 'A row of people', 0],
        ['CASTLE', 'WALL', 'PAPER', 'A vertical room divider', 2],
        ['IN', 'DOOR', 'WAY', 'It swings on hinges', 1],
        ['HIGH', 'WAY', 'POINT', 'A path or method', 0],
      ],
    },
    {
      word: 'MEADOW',
      clue: 'A grassy clearing',
      entries: [
        ['GOLD', 'MINE', 'FIELD', 'Dig for ore here', 0],
        ['HONEY', 'BEE', 'HIVE', 'A striped pollinator', 1],
        ['WATER', 'FALL', 'OUT', 'Tumble to the ground', 1],
        ['BACK', 'YARD', 'STICK', 'Three feet', 3],
        ['DOG', 'HOUSE', 'PLANT', 'A home with a roof', 1],
        ['RAIN', 'BOW', 'TIE', 'Ribbon with two loops', 2],
      ],
    },
  ];
  // Shuffled clue order conceals the six-letter answer. The final round
  // accepts letters only from the highlighted tiles, including duplicates.
  function issue(k) {
    const { word, clue, entries } = issues[k],
      order = [
        [2, 5, 1, 4, 0, 3],
        [4, 2, 0, 5, 3, 1],
        [1, 3, 5, 2, 0, 4],
      ][k % 3];
    const rows = order.map((i) => entries[i]);
    return { word, clue, rows, bank: rows.map((r) => r[1][r[4]]).join('') };
  }
  function allowed(l, i, value) {
    if (i !== 6) return value.length <= l.rows[i][1].length;
    let bag = l.bank;
    for (const ch of value) {
      if (!bag.includes(ch)) return false;
      bag = bag.replace(ch, '');
    }
    return true;
  }
  function answer(l, i) {
    return i === 6 ? l.word : l.rows[i][1];
  }
  function count(l, words) {
    return l.rows.filter((r, i) => words[i] === r[1]).length;
  }
  function rank(l, words, hints) {
    if (count(l, words) < 6 || words[6] !== l.word) return 0;
    return hints === 0 ? 3 : hints < 7 ? 2 : 1;
  }
  function hinges(u) {
    const { s, metrics, button, canvas, guide, say, score, hotkeys } = u;
    const { c, point, text, dot, line, rect, bg } = canvas(
      'Fill the middle word and unscramble the marked letters. Type or tap the keyboard below.',
      740,
      512,
    );
    const ink = '#1f2035',
      cream = '#fff1d1',
      gold = '#ffd26b',
      red = '#ff9177',
      mint = '#8ff1c4',
      navy = '#39395a';
    const keys = ['QWERTYUIOP', 'ASDFGHJKL', 'ZXCVBNM'];
    let l, i;
    const words = () => s.words[s.page],
      hints = () => s.hints[s.page],
      current = () => words()[i],
      solution = () => answer(l, i);
    const solved = () => count(l, words()),
      done = () => rank(l, words(), hints());
    const bag = () => {
      let a = l.bank;
      for (const ch of words()[6]) a = a.replace(ch, '');
      return a;
    };
    function draw() {
      bg(ink);
      rect(9, 8, 722, 295, cream);
      for (let y = 16; y < 300; y += 11) line(10, y, 730, y, '#7134280b', 1);
      for (let j = 0; j < 6; j++) {
        const x = 20 + 117 * j,
          ok = words()[j] === answer(l, j);
        rect(x, 17, 112, 59, j === i ? ink : ok ? mint : '#e3d1b1');
        text(j + 1 + ' ' + (ok ? l.bank[j] : '·'), x + 56, 47, 29, i === j ? gold : ink);
      }
      if (done()) {
        text(['', 'BRONZE', 'SILVER', 'GOLD'][done()] + ' EDITION', 370, 110, 28, ink);
        text(l.word, 370, 176, 57, ink);
        text(l.clue, 370, 233, 24, ink);
      } else {
        const final = i === 6,
          v = solution(),
          bad = current().length === v.length && v !== current();
        text(final ? 'FINAL  •  UNSCRAMBLE' : 'ONE WORD FITS BOTH', 370, 108, 23, ink);
        if (!final) {
          text(l.rows[i][0], 108, 177, 30, ink);
          text(l.rows[i][2], 632, 177, 30, ink);
        } else text('Use the six marked letters', 370, 257, 24, ink);
        for (let j = 0; j < v.length; j++) {
          const x = 370 + (j - (v.length - 1) / 2) * 53;
          const mark = !final && l.rows[i][4] === j;
          rect(x - 24, 145, 48, 65, ink);
          if (mark) rect(x - 20, 149, 40, 57, gold);
          if (current()[j])
            text(current()[j], x, 178, 35, mark ? ink : bad ? red : current() === v ? mint : cream);
          else if (j === current().length) line(x - 13, 194, x + 13, 194, mark ? ink : mint, 4);
        }
        if (!final) {
          const mid = current() === v ? v : '…';
          text(l.rows[i][0] + ' ' + mid + '   /   ' + mid + ' ' + l.rows[i][2], 370, 250, 23, ink);
        }
      }
      rect(10, 311, 720, 192, '#14172c');
      keys.forEach((row, j) =>
        [...row].forEach((ch, k) => {
          const x = 370 + (k - (row.length - 1) / 2) * 70,
            y = 345 + 61 * j;
          const on = !done() && (i !== 6 || (current().length === 6 ? l.bank : bag()).includes(ch));
          rect(x - 32, y - 26, 64, 53, on ? navy : '#232437');
          text(ch, x, y, 29, on ? cream : '#6c6884');
        }),
      );
      rect(17, 441, 92, 53, navy);
      text('DEL', 63, 468, 23, red);
      rect(631, 441, 92, 53, navy);
      text('NEXT', 677, 468, 23, mint);
    }
    function focus() {
      i = words().findIndex((v, j) => v !== answer(l, j));
      if (i < 0) i = 6;
    }
    function view(msg, n = 0) {
      const v = solution(),
        ok = current() === v;
      if (done()) s.best[s.page] = Math.max(s.best[s.page], done());
      metrics(
        ['Issue', s.page + 1 + '/15'],
        ['Pairs', solved() + '/6'],
        ['Clues', hints()],
        ['Best', ['—', 'Bronze', 'Silver', 'Gold'][s.best[s.page]]],
      );
      clue.disabled = reveal.disabled = erase.disabled = !!done() || ok;
      erase.disabled ||= !current();
      next.disabled = !!done();
      again.disabled = !words().some(Boolean) && !hints();
      say(
        msg ||
          (done()
            ? 'Edition complete! Try another issue or replay without clues.'
            : ok
              ? 'Pair solved. Next returns to an open clue.'
              : current().length === v.length
                ? 'That does not match this clue. Delete a letter or type to start over.'
                : i === 6
                  ? l.clue + ' • Unscramble the six letters.'
                  : l.rows[i][0] +
                    ' ___ and ___ ' +
                    l.rows[i][2] +
                    '. Find one word of ' +
                    v.length +
                    ' letters.'),
      );
      draw();
      score(s.best.filter(Boolean).length, n);
    }
    function pick(j) {
      if (j > 5 || done()) return;
      i = j;
      view();
    }
    function onward() {
      if (done()) return;
      if (solved() === 6) {
        i = 6;
        return view();
      }
      for (let j = 1; j <= 6; j++) {
        const k = (i + j) % 6;
        if (words()[k] !== answer(l, k)) return pick(k);
      }
    }
    function type(ch) {
      if (done() || current() === solution()) return;
      const w = (current().length === solution().length ? '' : current()) + ch;
      if (!allowed(l, i, w))
        return view('That letter is unavailable. Delete a letter to return it to the bank.');
      words()[i] = w;
      if (w === solution() && i !== 6) {
        const [a, b, c] = l.rows[i];
        focus();
        if (i !== 6)
          return view(a + ' ' + b + ' and ' + b + ' ' + c + ' fit! Now solve pair ' + (i + 1) + '.', 1);
      }
      view('', 1);
    }
    function del() {
      if (done() || current() === solution()) return;
      words()[i] = current().slice(0, -1);
      view();
    }
    function hint() {
      if (done() || current() === solution()) return;
      const mask = 1 << i;
      if (!(s.seen[s.page] & mask)) {
        s.hints[s.page] = Math.min(99, hints() + 1);
        s.seen[s.page] |= mask;
      }
      view(i === 6 ? 'The answer starts with ' + l.word[0] + '. ' + l.clue : l.rows[i][3] + '.');
    }
    function letter() {
      if (done() || current() === solution()) return;
      let j = 0;
      while (current()[j] === solution()[j]) j++;
      s.hints[s.page] = Math.min(99, hints() + 1);
      words()[i] = current().slice(0, j);
      type(solution()[j]);
    }
    function load() {
      l = issue(s.page);
      words().forEach((w, j) => {
        if (!allowed(l, j, w)) words()[j] = '';
      });
      focus();
      view();
    }
    const page = (d) => () => {
      s.page = (s.page + 15 + d) % 15;
      load();
    };
    const erase = button('Delete', del),
      next = button('Next pair', onward),
      clue = button('Clue', hint),
      reveal = button('Letter', letter);
    const again = button('Replay issue', () => {
      words().fill('');
      s.seen[s.page] = s.hints[s.page] = 0;
      load();
    });
    button('Previous', page(-1));
    button('Next issue', page(1));
    const controls = {
      Enter: onward,
      Backspace: del,
      ArrowRight: page(1),
      ArrowLeft: page(-1),
      '?': hint,
    };
    for (const ch of keys.join('')) controls[ch] = controls[ch.toLowerCase()] = () => type(ch);
    for (let j = 0; j < 6; j++) controls[j + 1] = () => pick(j);
    hotkeys(controls);
    c.onpointerdown = (e) => {
      const [x, y] = point(e);
      if (y >= 12 && y < 83 && x >= 20 && x < 720) return pick(Math.floor((x - 20) / 117));
      if (y < 315 || y >= 498) return;
      const j = Math.round((y - 345) / 61),
        row = keys[j];
      if (j === 2 && x < 115) return del();
      if (j === 2 && x > 625) return onward();
      const ch = row[Math.round((x - 370) / 70 + (row.length - 1) / 2)];
      if (ch) type(ch);
    };
    guide(
      'Fill each gap with a word that ends the first expression and starts the second. Some compounds use a space. Tap a row number or press 1–6 to switch. Use the gold letters for the final anagram. Earn gold without help. Clue or ? gives a definition. Letter corrects the first error or fills one space. Backspace deletes, Enter skips, arrows change issues.',
    );
    load();
  }
  if (typeof module !== 'undefined') module.exports = { hinges, issue, allowed, count, rank, answer };
  else root.Cabinets.games.hinges = hinges;
})(globalThis);
