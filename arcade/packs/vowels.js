(function (root) {
  'use strict';
  const mail = [
    ['Jetty', 'A whale stole my hat.', 'A very large thief with a blowhole.'],
    ['Cafe', 'The cook ate my cake.', 'The baker may owe me a replacement.'],
    ['Night bus', 'A tiny ghost paid the fare.', 'Even spirits need a ticket.'],
    ['Bazaar', 'I sold my coat for a kite.', 'My new purchase flies in the wind.'],
    ['Post office', 'A mouse lives in box six.', 'One tenant likes cheese.'],
    ['Hotel', 'The lift only goes sideways.', 'Getting to the top floor is a problem.'],
    ['Concert', 'Our brass band woke the moon.', 'The trumpets were rather loud.'],
    ['Cavern', 'My echo asked for a day off.', 'Repeating every word is tiring.'],
    ['Library', 'Someone put the sea in a book.', 'A very wet chapter.'],
    ['Airport', 'Three clouds missed the plane.', 'The passengers can already fly.'],
    ['Camp', 'The lake froze around our boat.', 'We may need skates to get home.'],
    ['Circus', 'A lion taught me how to whistle.', 'An unusual music lesson in the big top.'],
    ['Greenhouse', 'The roses grow toward the radio.', 'These flowers have a favourite station.'],
    ['Island', 'I found a map inside a coconut.', 'Tropical fruit with directions.'],
    ['Railway', 'Our last train is a week early.', 'The station clock has given up.'],
    ['Observatory', 'My telescope can see tomorrow.', 'This instrument looks into the future.'],
    ['Workshop', 'The clockmaker lost an entire hour.', 'A missing piece of the afternoon.'],
    ['Aquarium', 'A jellyfish won the spelling contest.', 'A floating champion with no bones.'],
    ['Opera', 'My umbrella burst into song at noon.', 'A performance in the rain.'],
    ['Museum', 'The portraits trade places after dark.', 'Morning visitors see the wrong faces.'],
    ['Bakery', 'We send warm bread by hot air balloon.', 'A flying delivery service.'],
    ['Theatre', 'The villain forgot the secret handshake.', 'The bad guy cannot get into the club.'],
    ['Harbour', 'Our lighthouse is afraid of the dark.', 'It keeps a night light on for a reason.'],
    ['Ice rink', 'A penguin borrowed my roller skates.', 'An Antarctic bird wants wheels.'],
  ];
  const alphabet = 'AEIOU';
  const vowel = (c) => alphabet.includes(c);
  function letter(i) {
    const [name, raw, hint] = mail[i],
      words = raw.toUpperCase().split(' '),
      answer = [],
      indexes = [];
    let n = 0;
    const map = words.map((word, j) =>
      [...word].map((c) => {
        if (!vowel(c)) return c;
        answer.push(c);
        indexes.push(j);
        return n++;
      }),
    );
    return { name, raw, hint, words, map, answer, indexes, n };
  }
  function tray(l, draft) {
    const a = [0, 0, 0, 0, 0];
    for (const c of l.answer) a[alphabet.indexOf(c)]++;
    for (const c of draft) if (vowel(c)) a[alphabet.indexOf(c)]--;
    return a;
  }
  function place(l, draft, i, c) {
    if (i < 0 || i >= l.n || (!vowel(c) && c !== '-') || draft[i] === c) return;
    const a = draft.split('');
    if (c !== '-' && !tray(l, draft)[alphabet.indexOf(c)]) return;
    a[i] = c;
    return a.join('');
  }
  function swap(l, draft, i, j) {
    if (i === j || i < 0 || j < 0 || i >= l.n || j >= l.n || draft[i] === draft[j]) return;
    const a = draft.split('');
    [a[i], a[j]] = [a[j], a[i]];
    return a.join('');
  }
  function mark(l, draft) {
    const wrong = new Set();
    for (let j = 0; j < l.n; j++) if (l.answer[j] !== draft[j]) wrong.add(l.indexes[j]);
    return { wrong, won: wrong.size === 0, filled: l.n - draft.split('-').length + 1 };
  }
  // When a needed vowel is already in play, reuse it from a wrong
  // position so an assisted correction never disturbs a correct letter.
  function mend(l, draft, i) {
    if (i < 0 || i >= l.n || draft[i] === l.answer[i]) i = l.answer.findIndex((c, j) => c !== draft[j]);
    if (i < 0) return;
    const c = l.answer[i],
      v = place(l, draft, i, c);
    if (v) return v;
    const j = l.answer.findIndex((a, j) => a !== c && draft[j] === c);
    return swap(l, draft, i, j);
  }
  function layout(l) {
    const lines = [[]];
    let size = 0;
    l.map.forEach((word, i) => {
      if (size + word.length > 16) {
        lines.push([]);
        size = 0;
      }
      lines.at(-1).push(i);
      size += word.length + 1;
    });
    return lines;
  }
  function vowels(u) {
    const { s, canvas, button, hotkeys, guide, metrics, score, say } = u;
    const { c, point, bg, rect, line, dot, text, ctx } = canvas(
      'Postcard with missing vowels. Type A, E, I, O or U, or tap a letter in the tray to fill the highlighted blank.',
      736,
      524,
    );
    const paper = '#fff0ce',
      ink = '#29223a',
      blue = '#285478',
      red = '#b63449',
      gold = '#ffd37b',
      green = '#127567';
    let l,
      cursor,
      marked = false,
      carry = -1,
      positions = [],
      clued = false;
    const k = () => s.page,
      draft = () => s.drafts[k()],
      stack = () => s.history[k()];
    function draw() {
      bg('#30253c');
      rect(12, 12, 712, 373, paper);
      for (let x = 18; x < 709; x += 44)
        for (const y of [15, 372]) {
          line(x, y + 7, x + 10, y, red, 4);
          line(x + 20, y + 7, x + 30, y, blue, 4);
        }
      text('AIR MAIL', 38, 56, 26, red, 'left');
      text(l.name, 356, 56, 27, ink);
      const done = mark(l, draft()).won;
      rect(603, 32, 92, 60, blue);
      rect(608, 37, 82, 50, '#96cfcc');
      dot(672, 50, 10, gold);
      for (let i = 0; i < 4; i++) dot(619 + i * 19, 82, 13 + 5 * Math.sin(i + k()), green);
      rect(603, 87, 92, 12, paper);
      for (let i = 0; i < 3; i++) line(547, 50 + 10 * i, 650, 61 + 10 * i, ink, 2);
      const lines = layout(l),
        width = 41;
      positions = [];
      lines.forEach((row, j) => {
        const len = row.map((i) => l.words[i]).join(' ').length;
        let x = 368 - ((len - 1) * width) / 2;
        const y = 210 + (j - (lines.length - 1) / 2) * 63;
        for (const w of row) {
          const start = x;
          for (const symbol of l.map[w]) {
            if (typeof symbol === 'string') text(symbol, x, y, 34, ink);
            else {
              positions[symbol] = [x, y];
              const active = cursor === symbol,
                letter = draft()[symbol];
              rect(
                x - 19,
                y - 24,
                38,
                48,
                done ? '#bce2ca' : carry === symbol ? gold : active ? blue : '#e8d7b7',
              );
              text(
                letter === '-' ? '_' : letter,
                x,
                y,
                33,
                done ? green : active && carry !== symbol ? paper : blue,
              );
            }
            x += width;
          }
          if (marked && mark(l, draft()).wrong.has(w))
            line(start - 17, y + 27, x - width + 17, y + 27, red, 4);
          x += width;
        }
      });
      text(
        done ? 'DELIVERED' : carry >= 0 ? 'Choose another slot to swap' : 'Pick a blank or type a vowel',
        368,
        350,
        23,
        done ? green : blue,
      );
      const stock = tray(l, draft());
      for (let i = 0; i < 5; i++) {
        const x = 22 + 140 * i;
        rect(x, 400, 132, 101, stock[i] ? gold : '#564e66');
        rect(x + 5, 405, 122, 91, ink);
        text(alphabet[i], x + 66, 437, 38, stock[i] ? paper : '#9e96b0');
        text('× ' + stock[i], x + 66, 477, 25, stock[i] ? gold : '#9e96b0');
      }
    }
    function view(msg = '', n = 0) {
      const v = mark(l, draft());
      if (v.won) s.best[k()] = Math.max(s.best[k()], s.help[k()] ? 1 : 2);
      metrics(
        ['Card', k() + 1 + '/24'],
        ['Vowels', v.filled + '/' + l.n],
        ['Assists', s.help[k()]],
        ['Clean', s.best.filter((n) => n === 2).length + '/24'],
      );
      buttons.forEach((btn, i) => (btn.disabled = v.won || !tray(l, draft())[i]));
      erase.disabled = v.won || draft()[cursor] === '-';
      check.disabled = clue.disabled = fix.disabled = v.won;
      exchange.disabled = v.won || (carry < 0 && draft()[cursor] === '-');
      exchange.textContent = carry < 0 ? 'Swap' : carry === cursor ? 'Cancel swap' : 'Swap here';
      undo.disabled = !stack().length;
      say(
        msg ||
          (v.won
            ? 'Delivered! ' + l.raw
            : carry >= 0
              ? 'Move to a second slot and swap, or tap it directly.'
              : clued
                ? l.hint
                : 'Use the exact letters in the tray. You can swap filled slots if the tray is empty.'),
      );
      draw();
      score(s.best.filter(Boolean).length, n);
    }
    function open() {
      l = letter(k());
      marked = clued = false;
      carry = -1;
      if (draft().length !== l.n || tray(l, draft()).some((n) => n < 0)) s.drafts[k()] = '-'.repeat(l.n);
      cursor = Math.max(0, draft().indexOf('-'));
      view();
    }
    function change(v, step = false) {
      if (!v || v === draft()) return;
      stack().push(draft());
      if (stack().length > 40) stack().shift();
      s.drafts[k()] = v;
      carry = -1;
      marked = false;
      if (step)
        for (let j = 1; j <= l.n; j++)
          if (v[(cursor + j) % l.n] === '-') {
            cursor = (cursor + j) % l.n;
            break;
          }
      view('', 1);
    }
    function enter(c) {
      if (mark(l, draft()).won) return;
      const v = place(l, draft(), cursor, c);
      if (!v) return view('That vowel is already in use. Erase a letter or swap two positions.');
      change(v, true);
    }
    function remove(back = false) {
      if (mark(l, draft()).won) return;
      if (back && draft()[cursor] === '-') cursor = (cursor + l.n - 1) % l.n;
      if (draft()[cursor] === '-') return view();
      change(place(l, draft(), cursor, '-'));
    }
    function select(i) {
      if (mark(l, draft()).won) return;
      if (carry >= 0) {
        const a = carry;
        carry = -1;
        const v = swap(l, draft(), a, i);
        cursor = i;
        if (v) return change(v);
      }
      cursor = i;
      view();
    }
    function exchangeNow() {
      if (mark(l, draft()).won) return;
      if (carry >= 0) return select(cursor);
      if (draft()[cursor] === '-') return view('Select a filled slot to start swapping.');
      carry = cursor;
      view();
    }
    function navigate(d) {
      cursor = (cursor + d + l.n) % l.n;
      view();
    }
    function assist(n) {
      if (mark(l, draft()).won) return;
      s.help[k()] = Math.min(99, s.help[k()] + 1);
      carry = -1;
      if (n === 0) {
        clued = true;
        view(l.hint);
      }
      if (n === 1) {
        marked = true;
        view('Underlined words still need work. Check the gaps in each word.');
      }
      if (n === 2) change(mend(l, draft(), cursor), true);
    }
    function back() {
      if (!stack().length) return;
      const prior = stack().pop();
      if (prior.length === l.n && tray(l, prior).every((n) => n >= 0)) s.drafts[k()] = prior;
      open();
    }
    function restart() {
      s.drafts[k()] = '-'.repeat(l.n);
      s.history[k()] = [];
      s.help[k()] = 0;
      open();
    }
    const page = (d) => () => {
      s.page = (s.page + d + mail.length) % mail.length;
      open();
    };
    const buttons = [...alphabet].map((c) => button(c, () => enter(c)));
    const erase = button('Erase', () => remove()),
      exchange = button('', exchangeNow),
      undo = button('Undo', back);
    const clue = button('Clue', () => assist(0)),
      check = button('Check', () => assist(1)),
      fix = button('Restore one', () => assist(2));
    button('Replay card', restart);
    button('Previous', page(-1));
    button('Next card', page(1));
    hotkeys({
      ...Object.fromEntries(
        [...(alphabet + alphabet.toLowerCase())].map((c) => [c, () => enter(c.toUpperCase())]),
      ),
      ArrowLeft: () => navigate(-1),
      ArrowRight: () => navigate(1),
      BackSpace: () => remove(true),
      Backspace: () => remove(true),
      Delete: () => remove(),
      s: exchangeNow,
      z: back,
      h: () => assist(0),
      c: () => assist(1),
      r: () => assist(2),
      n: page(1),
      p: page(-1),
    });
    c.onpointerdown = (e) => {
      const [x, y] = point(e);
      if (y >= 400 && y <= 501 && x >= 22 && x < 722) return enter(alphabet[Math.floor((x - 22) / 140)]);
      const i = positions.findIndex(([a, b]) => Math.abs(x - a) < 21 && Math.abs(y - b) < 30);
      if (i >= 0) select(i);
    };
    guide(
      'Fill the missing vowels in 24 postcards. Tap any slot or use left/right to move. Type a vowel or tap the tray. Y stays printed. Backspace erases. S starts a swap, then tap the other slot or move there and press S again. Z undoes. H shows a clue, C checks words, R restores a vowel. Each counts as an assist. Deliver the card without assists for a clean mark. N/P switch cards.',
    );
    open();
  }
  if (typeof module !== 'undefined')
    module.exports = { vowels, mail, letter, layout, mark, tray, place, swap, mend };
  else root.Cabinets.games.vowels = vowels;
})(globalThis);
