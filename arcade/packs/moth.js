(function (root) {
  'use strict';
  // Each specimen contains a vocabulary, a transcription order, and field notes.
  // A note's translation is an unordered bag. Its glyph order carries no extra clue.
  const pages = [
    [
      'Porch light',
      'moths follow amber light',
      '2031',
      ['02', '12', '13'],
      'A moth landed on the keeper’s sleeve. These were the first marks she copied.',
    ],
    [
      'The guest',
      'one carries a map',
      '1320',
      ['12', '03', '02'],
      'The oldest visitor had folded a scrap of paper into its wings.',
    ],
    [
      'Salt flats',
      'we cross the glass desert',
      '34021',
      ['04', '124', '02', '13'],
      'The glass grains rang under our boots. Even the smallest wing cast a long shadow.',
    ],
    [
      'The well',
      'water sleeps under blue stone',
      '20413',
      ['124', '03', '014', '23', '13'],
      'We found a dry well and a ring of painted stones.',
    ],
    [
      'Two shadows',
      'at dusk two moons rise',
      '43102',
      ['024', '134', '01', '23'],
      'An extra moon appeared in the well. We stopped looking up.',
    ],
    [
      'The passage',
      'enter when the smaller moon blinks',
      '150423',
      ['015', '123', '245', '034', '14'],
      'The well had no bottom, only a round door and a single brass eyelid.',
    ],
    [
      'Under glass',
      'a garden grows beneath our feet',
      '421503',
      ['123', '035', '024', '145', '25'],
      'The roots were in the air. The flowers opened in the direction of our voices.',
    ],
    [
      'Hatchery',
      'every seed holds a sleeping star',
      '534201',
      ['013', '025', '134', '245', '15'],
      'I cracked a seed with my thumbnail. The room went white.',
    ],
    [
      'The warning',
      'never wake all the stars together',
      '305142',
      ['014', '125', '234', '035', '02'],
      'The keeper caught my hand. Every moth in the room went still.',
    ],
    [
      'The bargain',
      'leave one lantern for the next traveller',
      '6240513',
      ['014', '123', '245', '356', '046', '05'],
      'We had one lantern left between us. The return journey was three nights long.',
    ],
    [
      'Noon at midnight',
      'the moths will carry your light home',
      '4631502',
      ['0146', '235', '013', '456', '025', '16'],
      'By midnight the keeper had vanished. A bright line of wings pointed east.',
    ],
    [
      'The margin',
      'you are the keeper of this garden',
      '3624051',
      ['034', '126', '0156', '245', '135', '0246'],
      'A note in the margin. Its ink was still wet. The handwriting was mine.',
    ],
  ];
  function chapter(i) {
    const [name, message, order, clues, story] = pages[i],
      words = message.split(' '),
      size = words.length;
    const glyphs = [...order].map(Number),
      tray = words.map((w, j) => (j + 1 + Math.floor(size / 2)) % size);
    // Scramble the cards independently of the script, keeping their order stable across visits.
    for (let j = size - 1; j >= 1; j--) {
      const k = (j * 17 + i * 31 + Math.floor(i / 2) + 2) % j;
      [tray[k], tray[j]] = [tray[j], tray[k]];
    }
    const answer = glyphs.map((id) => tray.indexOf(id));
    const notes = clues.map((c) => ({
      signs: [...c].map(Number),
      cards: [...c].map((j) => answer[+j]).sort((a, b) => a - b),
    }));
    const stains = [
      [-1, 0, -1, 0, -1],
      [-1, 0, 2, 0, -1],
      [0, 0, 2, 2, -1],
      [0, 0, 2, 0, 1, -1],
      [1, 1, 2, 1, 2, -1],
      [2, 1, 3, 1, 2, 1],
    ];
    stains[i - 6]?.forEach((v, k) => {
      if (v >= 0) {
        notes[k].cards.splice(v, 1);
        notes[k].cards.push(-1);
      }
    });
    return {
      name,
      story,
      size,
      notes,
      answer,
      words: tray.map((i) => words[i]),
      line: words.map((_, j) => glyphs.indexOf(j)),
    };
  }
  // A smudge can hide one card. Every visible word must belong to a sign on this strip.
  function fits(n, k, v) {
    const inside = n.signs.includes(k);
    return n.cards.includes(v) ? inside : !inside || n.cards.includes(-1);
  }
  function check(p, a) {
    const errors = [],
      complete = [];
    p.notes.forEach(({ signs, cards }, j) => {
      const hidden = signs.filter((k) => a[k] >= 0 && !cards.includes(a[k])).length;
      if (hidden > Number(cards.includes(-1)) || a.some((v, k) => v >= 0 && !fits(p.notes[j], k, v)))
        errors.push(j);
      else if (signs.every((k) => a[k] >= 0)) complete.push(j);
    });
    return { errors, complete, won: !a.includes(-1) && !errors.length };
  }
  function possible(p, k) {
    return p.words.map((_, i) => i).filter((v) => p.notes.every((n) => fits(n, k, v)));
  }
  function assign(a, i, v) {
    const b = a.slice(),
      j = b.indexOf(v);
    if (j >= 0 && v !== -1) b[j] = b[i];
    b[i] = v === a[i] ? -1 : v;
    return b;
  }

  function hint(p, a) {
    const mismatch = a.findIndex((v, k) => v !== -1 && v !== p.answer[k]);
    if (mismatch >= 0)
      return { k: mismatch, reason: 'Check this assignment again. It leaves no complete reading.' };
    const open = a.map((v, k) => k).filter((k) => a[k] < 0);
    const options = (k) => possible(p, k).filter((v) => !a.includes(v));
    const k = open.sort((j, l) => options(j).length - options(l).length)[0];
    if (k === undefined) return;
    const v = p.answer[k],
      strips = p.notes.flatMap((n, j) => (n.signs.includes(k) ? [j + 1] : []));
    return {
      k,
      reason:
        (options(k).length === 1
          ? 'Only “' + p.words[v] + '” fits here.'
          : 'Try “' + p.words[v] + '” here to leave a match for every other mark.') +
        ' Look at strips ' +
        strips.join(', ') +
        '.',
    };
  }
  function sentence(p, a) {
    const t = p.line.map((k) => p.words[a[k]]).join(' ');
    return t[0].toUpperCase() + t.slice(1) + '.';
  }
  function moth(u) {
    const { s, stage, el, canvas, metrics, score, hotkeys, button, say, guide, keys } = u;
    const { rect, dot, line, text, c, point, bg } = canvas(
      'Expedition notes. Tap any numbered wing mark to select it. Matching strips light up.',
      700,
      475,
    );
    const ink = '#171a31',
      paper = '#f8e6bc',
      teal = '#88f4d5',
      gold = '#ffd173',
      red = '#ff8f8d',
      violet = '#b7adf3';
    const caption = el('div', stage);
    Object.assign(caption.style, {
      textAlign: 'center',
      color: paper,
      fontSize: '14px',
      padding: '9px 12px',
      lineHeight: '1.45',
      background: '#292941',
    });
    function rack() {
      const box = el('div', keys);
      Object.assign(box.style, {
        display: 'flex',
        flexWrap: 'wrap',
        justifyContent: 'center',
        gap: '5px',
        width: '100%',
      });
      return box;
    }
    const signs = rack(),
      words = rack(),
      tabs = Array.from({ length: 7 }, (_, j) => button(String(j + 1), () => choose(j), signs)),
      cards = tabs.map((_, j) => button('', () => place(j), words));
    const clear = button('Erase', () => place(-1)),
      back = button('Undo', undo),
      test = button('Compare', audit),
      assist = button('Hint', help),
      restart = button('Reread', reset),
      book = button('Journal', journal),
      prev = button('‹ Page', () => page(-1)),
      next = button('Page ›', () => page(1));
    let p,
      a,
      k,
      checked,
      ask = false,
      reading = false,
      history = [],
      boxes = [];
    const run = () => s.entries[s.page];
    function load() {
      p = chapter(s.page);
      a = [...run().map].map((v) => +v - 1);
      history = [];
      checked = false;
      reading = false;
      k = Math.max(0, a.indexOf(-1));
      render();
    }
    function page(n) {
      if (pages[s.page + n]) {
        const inBook = reading;
        s.page += n;
        load();
        if (inBook) journal();
      }
    }
    function choose(j) {
      if (reading || j < 0 || j >= p.size) return;
      k = j;
      reading = false;
      render();
    }
    function place(v) {
      if (v >= p.size || check(p, a).won || reading) return;
      if (a[k] === -1 && v === -1) return;
      if (history.length >= 100) history.shift();
      history.push([a, k]);
      a = assign(a, k, v);
      if (v >= 0 && a[k] !== -1 && a.includes(-1)) {
        do {
          k = (k + 1) % p.size;
        } while (a[k] !== -1);
      }
      checked = false;
      const result = check(p, a);
      if (result.won) s.medals[s.page] = Math.max(s.medals[s.page], run().assisted ? 1 : 2);
      render('', 1);
    }
    function undo() {
      if (reading || !history.length || check(p, a).won) return;
      [a, k] = history.pop();
      checked = false;
      render();
    }
    function reset() {
      if (reading || (a.every((v) => v === -1) && !run().assisted)) return;
      if (!check(p, a).won && !ask) {
        render('Clear this page? Press Clear page again. Your journal stays intact.', 0, true);
        return;
      }
      s.entries[s.page] = { map: '0'.repeat(p.size), assisted: false };
      load();
    }
    function journal() {
      reading = !reading;
      render();
    }
    function audit() {
      if (reading || check(p, a).won) return;
      checked = !checked;
      render();
    }
    function help() {
      if (reading) return;
      const h = hint(p, a);
      if (!h) return;
      run().assisted = true;
      k = h.k;
      render('Mark ' + (k + 1) + ' · ' + h.reason);
    }
    function render(msg = '', actions = 0, confirm = false) {
      ask = confirm;
      run().map = a.map((v) => v + 1).join('');
      const { errors, complete, won } = check(p, a),
        marked = a.filter((v) => v !== -1).length;
      metrics(
        ['Page', s.page + 1 + '/12'],
        ['Matched', marked + '/' + p.size],
        ['Read', s.medals.filter(Boolean).length + '/12'],
        ['Gold', s.medals.filter((x) => x === 2).length + '/12'],
      );
      signs.hidden = words.hidden = reading;
      signs.style.display = words.style.display = reading ? 'none' : 'flex';
      tabs.forEach((v, i) => {
        v.hidden = cards[i].hidden = i >= p.size;
        if (i >= p.size) return;
        v.textContent = i + 1 + ' · ' + (a[i] === -1 ? '?' : p.words[a[i]]);
        v.className = i === k ? 'primary' : '';
        cards[i].textContent = (a.includes(i) ? a.indexOf(i) + 1 + ' → ' : '') + p.words[i];
        cards[i].disabled = won;
        cards[i].className = i === a[k] ? 'primary' : '';
      });
      clear.disabled = won || a[k] === -1;
      test.disabled = assist.disabled = won;
      back.disabled = won || !history.length;
      restart.disabled = !marked && !run().assisted;
      for (const b of [clear, test, back, assist, restart]) b.hidden = reading;
      restart.textContent = won ? 'Replay' : 'Clear page';
      book.textContent = reading ? 'Field notes' : 'Journal';
      test.textContent = checked ? 'Hide checks' : 'Compare';
      next.disabled = s.page === 11;
      prev.disabled = !s.page;
      next.className = won && !reading ? 'primary' : '';
      const locked = !s.medals[s.page];
      caption.textContent = reading
        ? locked
          ? 'This entry is still sealed. Read its marks to reveal the expedition log.'
          : p.story + '  “' + sentence(p, p.answer) + '”'
        : won
          ? p.story + '  “' + sentence(p, a) + '”'
          : p.story;
      say(
        msg ||
          (reading
            ? 'Use the page arrows to read recovered entries. Return to Field notes to translate.'
            : won
              ? (run().assisted ? 'Translated! Replay without hints for gold. ' : 'Gold translation! ') +
                (s.page === 11
                  ? 'The expedition ends here. Revisit the journal.'
                  : 'Turn the page for the next entry.')
              : checked
                ? errors.length
                  ? 'Conflicts on strips ' +
                    errors.map((x) => x + 1).join(', ') +
                    '. Words cannot appear on a strip without their matching mark.'
                  : complete.length + ' complete strips. No direct conflicts so far.'
                : !s.page && !marked
                  ? 'Mark 1 appears only in strip 1. Which word appears only there? Tap that word.'
                  : 'Choose a word for mark ' +
                    (k + 1) +
                    '. ' +
                    (s.page >= 6 ? 'An ink stain hides one word. ' : 'Word order is scrambled. ') +
                    (run().assisted ? 'Hint used.' : 'Free checks with Compare.')),
      );
      score(s.medals.filter(Boolean).length, actions);
      draw();
    }
    function mothArt(x, y, size) {
      for (const d of [-1, 1]) {
        for (let j = 0; j < 11; j++) {
          const w = ((11 - j) * size) / 12;
          rect(
            x + (d < 0 ? -w : 0),
            y - size * 0.55 + j * size * 0.075,
            w,
            size * 0.08,
            j % 3 === 0 ? teal : violet,
          );
        }
        dot(x + d * size * 0.48, y - size * 0.28, size * 0.15, ink);
        dot(x + d * size * 0.48, y - size * 0.28, size * 0.08, gold);
        line(x, y, x + d * size * 0.24, y - size * 0.8, paper, 3);
      }
      rect(x - 4, y - size * 0.46, 8, size * 0.78, gold);
    }

    function glyph(j, x, y, r) {
      boxes.push([x, y, r + 5, j]);
      const col = j === k ? gold : a[j] !== -1 ? teal : paper;
      dot(x, y, r, col);
      dot(x, y, r - 3, ink);
      const vertices = 3 + (j % 4);
      for (let i = 0; i < vertices; i++) {
        const z = (i * 2 * Math.PI) / vertices - Math.PI / 2;
        dot(x + Math.cos(z) * r * 0.8, y + Math.sin(z) * r * 0.8, 2.6, col);
      }
      text(j + 1, x, y, r * 1.16, col);
    }
    function draw() {
      boxes = [];
      bg('#14152d');
      text(p.name.toUpperCase(), 17, 25, 22, paper, 'left');
      text(
        reading ? 'JOURNAL' : run().assisted ? 'HINT USED' : 'FIELD NOTES',
        682,
        25,
        20,
        teal,
        'right',
      );
      if (reading) {
        mothArt(350, 167, 113);
        for (let j = 0; j < 12; j++) {
          const x = 101 + 99 * (j % 6),
            y = 302 + Math.floor(j / 6) * 72;
          dot(x, y, 30, j === s.page ? gold : s.medals[j] ? teal : '#384562');
          dot(x, y, 25, ink);
          text(j + 1, x, y, 22, s.medals[j] ? teal : paper);
        }
        text('SELECT A PAGE', 350, 445, 21, paper);
        return;
      }
      const { won, errors, complete } = check(p, a);
      const spacing = 335 / p.notes.length;
      p.notes.forEach((note, j) => {
        const y = 53 + spacing * (j + 0.5),
          mark = note.signs.includes(k),
          bad = checked && errors.includes(j);
        const col = bad ? red : (won || checked) && complete.includes(j) ? teal : mark ? gold : violet;
        rect(13, y - spacing / 2 + 2, 674, spacing - 4, bad ? '#572c41' : mark ? '#41384a' : '#292b4a');
        rect(13, y - spacing / 2 + 2, 5, spacing - 4, col);
        text(j + 1, 40, y, 23, col);
        note.signs.forEach((id, z) => glyph(id, 82 + z * 49, y, 20));
        line(263, y - 17, 263, y + 17, col);
        const str = note.cards.map((i) => (i === -1 ? '▧' : p.words[i])).join(' · ');
        text(str, 279, y, Math.min(23, 635 / str.length), paper, 'left');
      });
      rect(13, 397, 674, 69, '#1e3543');
      text('READ', 62, 432, 20, teal);
      p.line.forEach((j, z) => glyph(j, 152 + z * 81, 432, 24));
    }
    c.onpointerdown = (e) => {
      const [x, y] = point(e);
      if (reading) {
        for (let i = 0; i < 12; i++)
          if (Math.hypot(x - 101 - 99 * (i % 6), y - 302 - Math.floor(i / 6) * 72) <= 35) {
            s.page = i;
            load();
            journal();
            break;
          }
        return;
      }
      for (const [u, v, r, j] of boxes)
        if (Math.hypot(x - u, y - v) <= r) {
          choose(j);
          return;
        }
    };
    hotkeys({
      ...Object.fromEntries(tabs.map((_, i) => [i + 1, () => choose(i)])),
      ...Object.fromEntries(tabs.map((_, i) => ['abcdefg'[i], () => place(i)])),
      Backspace: () => place(-1),
      z: undo,
      h: help,
      x: audit,
      j: journal,
      r: reset,
      ArrowLeft: () => page(-1),
      ArrowRight: () => page(1),
    });
    guide(
      'Each numbered mark means one word. Every strip lists the same words on both sides in different orders. Match their appearances across strips. ▧ hides one word. Tap a mark or press 1–7, then tap a word or press A–G in tray order. Selecting a used word swaps it. X compares, Z undoes and H gives a hint. Read the bottom line to reveal the message. Solve without hints for gold. J opens the journal. Use ← → to change pages.',
    );
    load();
  }
  if (typeof module !== 'undefined')
    module.exports = { moth, pages, chapter, assign, possible, check, hint, sentence };
  else root.Cabinets.games.moth = moth;
})(globalThis);
