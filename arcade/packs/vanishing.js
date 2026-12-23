(function (root) {
  'use strict';
  // The last clue uses every discarded tile. All other answers preserve
  // the current order. Logs use positions in the shrinking strip.
  const pages = [
    [
      ['BREADTH', 'BREAD', 'READ', 'RED', 'BATH'],
      ['What goes in a toaster', 'Get through a book', 'Color of a stop sign', 'A soak in a tub'],
    ],
    [
      ['TRAINER', 'TRAIN', 'RAIN', 'RAN', 'TIRE'],
      [
        'A locomotive and its cars',
        'Water from a cloud',
        'Moved faster than a walk',
        'Rubber around a wheel',
      ],
    ],
    [
      ['COASTER', 'COAST', 'COST', 'COT', 'EARS'],
      ['Land beside the sea', 'Price on a tag', 'Narrow camp bed', 'They hold up glasses'],
    ],
    [
      ['BASKETS', 'BASKET', 'BASK', 'ASK', 'BEST'],
      ['Woven picnic carrier', 'Soak up the sun', 'Pose a question', 'Top of the class'],
    ],
    [
      ['POCKETS', 'POCKET', 'POET', 'PET', 'SOCK'],
      [
        'A little pouch sewn into clothing',
        'A writer of verse',
        'A companion with paws, perhaps',
        'A stocking missing its twin',
      ],
    ],
    [
      ['CARTONS', 'CARTON', 'CART', 'ART', 'CONS'],
      [
        'Milk or egg container',
        'Push it down the grocery aisle',
        'What a gallery displays',
        'Opposite of pros',
      ],
    ],
    [
      ['CARPETS', 'CARPET', 'CAPE', 'CAP', 'REST'],
      ['Soft floor covering', 'Cloth worn by a superhero', 'A hat with a bill', 'Take a break'],
    ],
    [
      ['PIRATES', 'PIRATE', 'RATE', 'RAT', 'PIES'],
      [
        'A buccaneer',
        'Miles per hour is one',
        'Long-tailed sewer dweller',
        'Pastries with a crimped crust',
      ],
    ],
    [
      ['TEACHER', 'TEAR', 'EAR', 'TECH'],
      ['A drop on a cheek', 'A body part that hears', 'Computers and gadgets, for short'],
    ],
    [
      ['CANDLES', 'CANDLE', 'CANE', 'CAN', 'SLED'],
      ['A wick surrounded by wax', 'A walking stick', 'Soup container', 'A downhill ride on snow'],
    ],
    [
      ['FEATHER', 'FEAT', 'FAT', 'HERE'],
      ['An impressive accomplishment', 'A nutrient found in butter', 'Right in this spot'],
    ],
    [
      ['PLANETS', 'PLANE', 'PLAN', 'PAN', 'LEST'],
      ['It takes off from a runway', 'A course of action', 'Skillet', 'For fear that'],
    ],
    [
      ['ROASTED', 'ROAD', 'ROD', 'SEAT'],
      ['A route for cars', 'Fishing pole', 'A place to sit'],
    ],
    [
      ['STATION', 'STAT', 'SAT', 'INTO'],
      ['A numerical fact, for short', 'Took a seat', 'The opposite of out of'],
    ],
    [
      ['PARENTS', 'PARENT', 'PANT', 'ANT', 'REPS'],
      [
        'A mother or father',
        'Breathe hard after a run',
        'An insect in a colony',
        'Repeated exercises, for short',
      ],
    ],
    [
      ['FLOWERS', 'FLOWER', 'FLOW', 'LOW', 'REFS'],
      [
        'A rose or a lily',
        'Move like a river',
        'Opposite of high',
        'Whistle blowers in sports, for short',
      ],
    ],
    [
      ['LEARNED', 'LEARN', 'EARN', 'EAR', 'LEND'],
      ['Acquire a skill', 'Receive pay for work', 'A place to wear a stud', 'Give temporarily'],
    ],
    [
      ['TREASURE', 'TEASE', 'TEA', 'SURER'],
      ['Poke fun at', 'A drink from leaves', 'More certain'],
    ],
    [
      ['PAINTERS', 'PAINT', 'PINT', 'PIT', 'SNARE'],
      ['Color on a canvas', 'A measure of milk', 'Hard center of a peach', 'A loop used as a trap'],
    ],
    [
      ['STRANDED', 'SAND', 'SAD', 'TREND'],
      ['Material for a beach castle', 'Feeling blue', 'A fashion that catches on'],
    ],
    [
      ['LISTENED', 'LISTED', 'LED', 'INSET'],
      ['Put on a register', 'Went first', 'A smaller map within a map'],
    ],
    [
      ['SLIPPERS', 'SLIP', 'LIP', 'PRESS'],
      ['Lose your footing', 'A rim of a cup', 'A printing machine'],
    ],
    [
      ['DREAMERS', 'DREAM', 'REAM', 'RAM', 'REEDS'],
      ['A movie in your sleep', 'A bundle of 500 sheets', 'A male sheep', 'Tall grasses in a marsh'],
    ],
    [
      ['SOLDIERS', 'SOLD', 'OLD', 'SIRES'],
      ['Went to the highest bidder', 'Opposite of new', 'Fathers of foals'],
    ],
  ].map(([words, clues]) => ({ words, clues }));
  function start(f) {
    return { strip: f.words[0], index: 0, bag: '', built: '', done: false, miss: false };
  }
  function act(f, r, i) {
    if (r.done || r.miss || !Number.isInteger(i) || i < 0 || i >= r.strip.length) return null;
    const c = r.strip[i],
      strip = r.strip.slice(0, i) + r.strip.slice(i + 1);
    const a = { ...r, strip },
      goal = f.words[r.index + 1];
    if (r.index === f.clues.length - 1) {
      a.built += c;
      a.miss = !strip && a.built !== goal;
      a.done = !strip && !a.miss;
    } else {
      a.bag += c;
      if (strip.length === goal.length) {
        a.miss = strip !== goal;
        if (!a.miss) {
          a.index++;
          if (a.index === f.clues.length - 1) a.strip = a.bag;
        }
      }
    }
    return a;
  }
  function replay(f, log) {
    let r = start(f),
      count = 0;
    for (const i of log) {
      const next = act(f, r, i);
      if (!next) break;
      r = next;
      count++;
    }
    return { ...r, count };
  }
  function suggest(f, r) {
    if (r.done || r.miss) return -1;
    const answer = f.words[r.index + 1];
    if (r.index === f.clues.length - 1)
      return answer.startsWith(r.built) ? r.strip.indexOf(answer[r.built.length]) : -1;
    let j = 0,
      erase = -1;
    for (let i = 0; i < r.strip.length; i++) {
      if (r.strip[i] === answer[j]) j++;
      else if (erase < 0) erase = i;
    }
    return j === answer.length ? erase : -1;
  }
  function marks(f, log) {
    const r = replay(f, log);
    return r.done && r.count === log.length ? 1 : 0;
  }
  function vanishing(u) {
    const { s, canvas, guide, say, hotkeys, button, metrics, el, stage, score, loop } = u;
    const { c, rect, dot, text, line, point } = canvas(
      'Erase letters from the proof and use the scraps',
      820,
      388,
    );
    const paper = '#ffedc9',
      red = '#b43d52',
      ink = '#282239',
      blue = '#4b5794',
      green = '#297969',
      gold = '#ffcd66',
      pink = '#ffa3ad';
    const clue = el('div', stage);
    Object.assign(clue.style, {
      padding: '12px 14px',
      textAlign: 'center',
      background: '#373050',
      color: '#fff5df',
      font: 'bold 18px/1.3 Georgia,serif',
    });
    const log = () => s.logs[s.page],
      record = () => s.best[s.page];
    let f,
      r,
      tip = -1,
      review = -1,
      flash = 0,
      note = '',
      final;
    const x = (i, k) => 410 + (i - (k - 1) / 2) * 94;
    function row(str, y, col) {
      for (let j = 0; j < str.length; j++) {
        const a = x(j, str.length);
        rect(a - 33, y - 22, 66, 46, col);
        text(str[j], a, y + 1, 31, paper);
      }
    }
    function pastStars() {
      return review >= 0 ? s.medals[s.page] : 3 - s.hints[s.page] - s.errors[s.page];
    }
    function draw() {
      rect(0, 0, 820, 388, paper);
      for (let j = 0; j < 9; j++) rect(0, j * 43, 820, 2, '#d2bfab80');
      rect(22, 0, 3, 388, '#ed999488');
      text(f.words[0], 46, 35, 32, ink, 'left');
      text(
        r.done ? 'FILED' : final ? 'BUILD' : 'ERASE',
        760,
        35,
        26,
        r.done ? green : final ? blue : red,
        'right',
      );
      const path = f.words.slice(1, r.index + 1).join(' → ');
      text(path || 'Keep the letters in order', 410, 82, 27, blue);
      if (r.done) {
        text('★'.repeat(pastStars()), 410, 156, 50, red);
        text('Last word', 410, 213, 25, ink);
        row(r.built, 276, green);
      } else {
        for (let i = 0; i < r.strip.length; i++) {
          const a = x(i, r.strip.length),
            y = 158 + (i === tip ? -7 : 0);
          rect(a - 39, y - 39, 78, 82, ink);
          rect(a - 35, y - 35, 70, 69, i === tip ? gold : r.miss ? pink : '#fffbec');
          text(r.strip[i], a, y, 48, ink);
          dot(a, y + 50, 14, final ? blue : red);
          text(i + 1, a, y + 50, 21, paper);
        }
        if (final) {
          text('Your answer', 410, 257, 24, blue);
          row(r.built.padEnd(f.words.at(-1).length, '_'), 315, r.miss ? red : blue);
        } else {
          text('Saved scraps', 410, 257, 24, red);
          row(r.bag || '·', 315, red);
        }
      }
      if (flash > 0) rect(0, 376, 820 * flash, 12, r.miss ? red : green);
    }
    function show(actions = 0) {
      const past = review >= 0,
        path = past ? record().slice(0, review) : log();
      r = replay(f, path);
      final = r.index === f.clues.length - 1;
      if (!past && r.done) {
        const n = 3 - Number(!!s.hints[s.page]) - Number(!!s.errors[s.page]);
        if (n > s.medals[s.page]) {
          s.medals[s.page] = n;
          s.best[s.page] = path.slice();
        }
      }
      const total = s.medals.reduce((a, b) => a + b, 0);
      const answer = f.words[r.index + 1];
      const locked = past || r.done;
      buttons.forEach((b, i) => {
        b.disabled = locked || r.miss || i >= r.strip.length;
        b.hidden = past || r.done || i >= r.strip.length;
        if (!b.hidden) b.textContent = i + 1 + ' · ' + r.strip[i];
      });
      undo.disabled = past || !log().length;
      retry.disabled = past || (!log().length && !s.errors[s.page] && !s.hints[s.page]);
      hint.disabled = locked || r.miss;
      film.disabled = !record().length;
      film.textContent = past ? 'Return' : 'Best proof';
      back.hidden = step.hidden = !past;
      back.disabled = review <= 0;
      step.disabled = !past || review >= record().length;
      metrics(
        ['Page', s.page + 1 + '/24'],
        ['Clue', r.index + 1 + '/' + f.clues.length],
        ['Best', s.medals[s.page] + '/3'],
        ['Stars', total + '/72'],
      );
      clue.textContent = f.clues[r.index] + ' (' + answer.length + ')';
      const status = r.done
        ? 'Filed · ' + f.words.join(' → ') + '. N opens the next page.'
        : r.miss
          ? 'That word misses the clue. Undo a letter or retry.'
          : final
            ? 'Build the last word from all your scraps.'
            : 'Erase ' + (r.strip.length - answer.length) + ' to leave the answer in order.';
      say(past ? 'Replay · ' + status : note || status);
      c.setAttribute(
        'aria-label',
        status +
          ' Letters ' +
          r.strip.split('').join(' ') +
          '. ' +
          (final ? 'Answer ' + r.built : 'Scraps ' + r.bag),
      );
      score(total, actions);
      draw();
    }
    function choose(i) {
      const a = act(f, r, i);
      if (!a || review >= 0) return;
      if (a.miss) s.errors[s.page] = 1;
      note = '';
      tip = -1;
      log().push(i);
      if (a.index !== r.index || a.miss || a.done) flash = 1;
      show(1);
    }
    const buttons = Array.from({ length: 8 }, (_, i) => button(String(i + 1), () => choose(i)));
    const undo = button('Undo', () => {
      log().pop();
      open(0);
    });
    const retry = button('Retry', () => {
      log().length = 0;
      s.errors[s.page] = s.hints[s.page] = 0;
      open(0);
    });
    const hint = button('Hint', () => {
      s.hints[s.page] = 1;
      tip = suggest(f, r);
      note =
        tip < 0
          ? 'A needed letter is missing or out of place. Undo and try again.'
          : (final ? 'Add ' : 'Erase ') + r.strip[tip] + ' at position ' + (tip + 1) + '.';
      show();
    });
    const film = button('Best proof', () => {
      note = '';
      tip = -1;
      review = review < 0 ? 0 : -1;
      show();
    });
    const back = button('Back', () => {
        review--;
        show();
      }),
      step = button('Step', () => {
        review++;
        show();
      });
    button('Previous', () => open(-1));
    button('Next page', () => open(1));
    function open(d) {
      s.page = (s.page + d + 24) % 24;
      f = pages[s.page];
      tip = review = -1;
      note = '';
      flash = 0;
      const a = replay(f, log());
      log().length = a.count;
      if (a.miss) s.errors[s.page] = 1;
      show();
    }
    const keys = {
      u: () => undo.click(),
      Backspace: () => undo.click(),
      r: () => retry.click(),
      h: () => hint.click(),
      v: () => film.click(),
      ArrowLeft: () => back.click(),
      ArrowRight: () => step.click(),
      n: () => open(1),
      j: () => open(-1),
    };
    buttons.forEach((b, i) => (keys[i + 1] = () => b.click()));
    hotkeys(keys);
    c.onpointerdown = (e) => {
      const [px, py] = point(e);
      if (py < 110 || py > 228) return;
      for (let i = 0; i < r.strip.length; i++)
        if (Math.abs(px - x(i, r.strip.length)) <= 45) return choose(i);
    };
    loop((dt) => {
      if (flash) {
        flash = Math.max(0, flash - dt * 3);
        draw();
      }
    });
    guide(
      'Tap a letter or use its number to erase it. The remaining letters must spell the clue in order. Numbers shift after each cut. In BUILD, choose the scraps in a new order to answer the last clue. One star for finishing, one for avoiding wrong words and one for skipping hints. U undoes, R retries for full marks, H hints, V replays, N/J change pages.',
    );
    s.best.forEach((a, i) => {
      if (!marks(pages[i], a)) {
        s.best[i] = [];
        s.medals[i] = 0;
      }
    });
    open(0);
  }
  if (typeof module !== 'undefined')
    module.exports = { vanishing, pages, start, act, replay, suggest, marks };
  else root.Cabinets.games.vanishing = vanishing;
})(globalThis);
