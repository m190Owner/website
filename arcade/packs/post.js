(function (root) {
  'use strict';
  // Houses are numbered west to east. Each envelope links to one physical clue
  // and a checkable constraint. References are envelope indices, never answers.
  const letters = ['A', 'B', 'C', 'D', 'E'];
  const cases = [
    [
      'Water under the door',
      'Mara · Teo · Nell · Oren',
      'The river burst its banks. Four letters washed up inside a bread tin.',
      'Mara hangs a sheet from the west window. In blue thread it says EVERYONE SAFE.',
      [
        [
          'I dried your violin. Only the low string sounds like rain now.',
          'A blue impression in the paper says HOUSE THREE.',
          'at',
          3,
        ],
        [
          'Please keep the spare oar. I am staying on higher ground.',
          'A stamp shows the westernmost doorstep.',
          'at',
          1,
        ],
        [
          'Here is the second boot. The first is already on its way.',
          'A sorting slip says immediately east of B.',
          'right',
          1,
        ],
        [
          'We found your missing duck. She found us first.',
          'A tiny map marks a house east of A.',
          'east',
          0,
        ],
      ],
    ],
    [
      'The bell rope',
      'Pia · Ren · Sol · Kit',
      'The flood took the bridge and the bell rope. The four keepers made a promise.',
      'At noon the keepers ring four cooking pots in perfect time. A boat answers.',
      [
        [
          'When you hear my pot, strike yours twice.',
          'A pencil line connects this doorstep to a neighbor, D.',
          'near',
          3,
        ],
        ['I will start at the west end. Be ready.', 'A brass stamp reads NUMBER ONE.', 'at', 1],
        [
          'Do you still have the old copper pan? We need its high note.',
          'Two houses separate this door from B.',
          'gap',
          1,
          3,
        ],
        [
          'No bell? My soup pot will do. I even found a wooden spoon.',
          'A postal arrow points west from A to this house.',
          'west',
          0,
        ],
      ],
    ],
    [
      'Borrowed light',
      'Bea · Ellis · Fern · Gil · Yara',
      'The boat brought a generator, a spool of wire and five instructions on seed packets.',
      'At dusk the greenhouse lights up like a paper lantern. Something is growing inside.',
      [
        [
          'Bring your rubber gloves. The switch is a little temperamental.',
          'This house sits between B and C, touching both.',
          'between',
          1,
          2,
        ],
        [
          'We have just enough cable if we go through the orchard.',
          'The stamp has an odd house number.',
          'odd',
        ],
        [
          'I saved a jar of glowworms in case the lights go out.',
          'A mark points to the eastern end of the street.',
          'at',
          5,
        ],
        [
          'The kettle works! We have tea for the whole night shift.',
          'This doorstep lies west of E.',
          'west',
          4,
        ],
        [
          'We can use my old bicycle to run the fan.',
          'A green arrow points one step west from B.',
          'left',
          1,
        ],
      ],
    ],
    [
      'The glass orchard',
      'Dara · Finn · Jo · Lin · Mina',
      'Salt water killed the apple trees. Someone hid five grafts in the warm greenhouse.',
      'The last graft takes. Jo ties a red thread to its stem, the old sign for home.',
      [
        [
          'Keep the roots in wet newspaper. The boat is late.',
          'A red line places this letter immediately east of D.',
          'right',
          3,
        ],
        ['A pear can live on a quince root. Imagine that.', 'The number ends in an even digit.', 'even'],
        [
          'Save one branch for the children. They remember the taste.',
          'This house is two doors east of E.',
          'offset',
          4,
          2,
        ],
        ['Tell the growers we found a living bud.', 'This letter goes to one end of the street.', 'end'],
        [
          'I miss the orchard most when the bees arrive.',
          'One house stands between here and D.',
          'gap',
          3,
          2,
        ],
      ],
    ],
    [
      'A light at sea',
      'Ada · Bo · Cato · Dove · Eve',
      'Three short flashes each night. The lighthouse has been empty for twenty years.',
      'Dove develops the plate. There is a girl in the lamp room holding a mirror.',
      [
        [
          'The first flash came just as the tide turned.',
          'The rider passed D immediately before this porch going east.',
          'right',
          3,
        ],
        ['The old keeper always said that light had a voice.', 'The house number is odd.', 'odd'],
        [
          'Bring your camera. The clouds should clear by nine.',
          'The route from here to D passes two houses.',
          'gap',
          3,
          3,
        ],
        [
          'I saw it too. No one will believe us without a picture.',
          'This porch is next door to B.',
          'near',
          1,
        ],
        [
          'Mirror glass, perhaps. Can you check the angle?',
          'A faded number is smaller than the one on B.',
          'west',
          1,
        ],
      ],
    ],
    [
      'The missing crossing',
      'Iris · Jun · Lee · Mo · Pip',
      'There is no path to the tower. The old keeper drew one on the backs of five receipts.',
      'At low tide, five stepping stones rise out of the water. Small footprints lead both ways.',
      [
        [
          'Follow the line of mussels until the water turns green.',
          'One house separates this address from D.',
          'gap',
          3,
          2,
        ],
        [
          'I hid dry socks in the old bait locker.',
          'The door is strictly between A and E, in either order.',
          'inside',
          0,
          4,
        ],
        [
          'The third stone rocks from side to side. Step lightly.',
          'This house is next to A.',
          'near',
          0,
        ],
        ['Bring a lantern even in daylight. The stair is dark.', 'The number is even.', 'even'],
        [
          'The white stones are safe when the moon is thin.',
          'The number on this door is smaller than C.',
          'west',
          2,
        ],
      ],
    ],
    [
      'A name in salt',
      'Ash · Bly · Cal · Dew · Flo',
      'The girl is a glassmaker. She has been flashing the letters of a name into the night.',
      'The name is Lark. The glassmaker has been looking for the keeper’s daughter.',
      [
        [
          'Look on the back of the portrait. Someone wrote a date there.',
          'The number here is twice the number on C.',
          'double',
          2,
        ],
        ['The school register has one page missing.', 'This is an end house.', 'end'],
        [
          'My mother kept a brass key on a blue string. Is that it?',
          'This house is west of D.',
          'west',
          3,
        ],
        [
          'There is a signature scratched into the lens.',
          'E and this address are neighbors.',
          'near',
          4,
        ],
        [
          'I think that is my handwriting. Can you send the original?',
          'This address and C have the same parity, both odd or both even.',
          'parity',
          2,
        ],
      ],
    ],
    [
      'Return address',
      'Nia · Rio · Mae · Kai · Lark',
      'The girl made five panes for a new lighthouse. Deliver the dedications before sunrise.',
      'Lark lights the lamp. The girl opens a bread tin full of dry letters. Tomorrow you will have a real post office.',
      [
        [
          'For the keepers of the bell, who taught the water to sing.',
          'This house is next to neither B nor D.',
          'apart',
          1,
          3,
        ],
        [
          'For the growers, who kept one green thing alive.',
          'This number equals the distance in doors from C to D.',
          'distance',
          2,
          3,
        ],
        [
          'For the first child to cross the river in spring.',
          'The house number is larger than E.',
          'east',
          4,
        ],
        ['For the boat that followed the sound of the pots.', 'The number here is odd.', 'odd'],
        [
          'For my mother. I knew you would see the light.',
          'The address lies between A and D, in either order.',
          'inside',
          0,
          3,
        ],
      ],
    ],
  ].map(([name, street, intro, ending, mail]) => ({
    name,
    houses: street.split(' · '),
    intro,
    ending,
    mail,
  }));
  function matches(c, p, i) {
    const [, , op, j, k] = c.mail[i],
      n = p[i],
      a = p[j],
      b = p[k];
    switch (op) {
      case 'at':
        return n === j;
      case 'end':
        return n === 1 || n === p.length;
      case 'even':
        return n % 2 === 0;
      case 'odd':
        return n % 2 === 1;
      case 'east':
        return n > a;
      case 'west':
        return n < a;
      case 'left':
        return n === a - 1;
      case 'right':
        return n === a + 1;
      case 'near':
        return Math.abs(n - a) === 1;
      case 'gap':
        return Math.abs(n - a) === k;
      case 'between':
        return Math.abs(n - a) === 1 && Math.abs(n - b) === 1;
      case 'offset':
        return n === a + k;
      case 'inside':
        return (n - a) * (n - b) < 0;
      case 'parity':
        return n % 2 === a % 2;
      case 'double':
        return n === 2 * a;
      case 'apart':
        return Math.abs(n - a) !== 1 && Math.abs(n - b) !== 1;
      case 'distance':
        return n === Math.abs(a - b);
      default:
        throw Error('Unknown postal mark');
    }
  }
  function solutions(c, p = []) {
    if (p.length === c.mail.length) return p.every((_, i) => matches(c, p, i)) ? [p] : [];
    return c.mail.flatMap((_, i) => (p.includes(i + 1) ? [] : solutions(c, [...p, i + 1])));
  }
  function assign(route, i, n) {
    const row = route.split('').map(Number),
      index = row.indexOf(n);
    if (index >= 0) row[index] = row[i];
    row[i] = row[i] === n ? 0 : n;
    return row.join('');
  }
  function post(u) {
    const { s, button, keys, el, stage, metrics, say, score, canvas, loop, hotkeys, guide } = u;
    const { c, rect, line, text, dot, point } = canvas(
      'West to east. Select an envelope below and tap its house.',
      690,
      180,
    );
    const ink = '#392639',
      wax = '#bd413f',
      paper = '#fff1c9';
    let draft,
      marking = false,
      chapter,
      sel = 0,
      done = false,
      incorrect = -1,
      flying = null;
    const address = el('div', stage);
    address.style.cssText =
      'background:#f6dfaa;color:#382537;padding:12px 16px;font-size:14px;line-height:1.45';
    const heading = el('strong', address);
    heading.style.cssText = 'font:bold 16px monospace;display:block;margin-bottom:6px;color:#8e3332';
    const note = el('div', address);
    const desk = el('div', stage);
    desk.style.cssText = 'display:grid;gap:5px;padding:10px;background:#332537';
    const rows = letters.map((_, i) => {
      const b = button('', () => select(i), desk);
      b.style.cssText =
        'padding:9px 12px;text-align:left;line-height:1.4;white-space:normal;border-radius:5px;';
      return b;
    });
    const destinations = letters.map((_, i) => {
      const b = button('', () => place(i + 1));
      b.style.cssText = 'padding:10px 11px';
      return b;
    });
    const check = button('Send mail', deliver, keys, 'primary'),
      pencil = button('Pencil', toggle),
      help = button('Help', hint),
      prev = button('‹ Case', () => open(s.page - 1)),
      next = button('Next case ›', () => open(s.page + 1)),
      replay = button('Sort again', () => {
        draft.route = '0'.repeat(chapter.mail.length);
        draft.notes.fill(0);
        draft.sent = false;
        open(s.page);
      });
    function select(i) {
      if (done || i >= chapter.mail.length) return;
      sel = i;
      show();
    }
    function open(i) {
      if (i < 0 || i >= cases.length || i > s.cleared) return;
      s.page = i;
      chapter = cases[i];
      draft = s.drafts[i];
      sel = Math.max(0, draft.route.indexOf('0'));
      marking = false;
      incorrect = -1;
      flying = null;
      done = draft.sent;
      if (done && wrong() !== -1) draft.sent = done = false;
      say(done ? 'Delivered. Replay this case or move on.' : chapter.intro);
      show();
    }
    function show() {
      const size = chapter.mail.length;
      const empty = draft.route.includes('0');
      heading.textContent =
        s.page +
        1 +
        ' / ' +
        cases.length +
        '   ·   ' +
        chapter.name +
        (s.gold & (1 << s.page) ? '   ★' : '');
      note.textContent = done ? chapter.ending : '“' + chapter.mail[sel][0] + '”';
      for (let i = 0; i < 5; i++) {
        const b = rows[i],
          d = destinations[i];
        b.hidden = i >= size || done;
        d.hidden = b.hidden;
        if (i >= size) continue;
        const assigned = Number(draft.route[i]),
          mark = assigned ? ' → ' + assigned : ' → ?';
        b.textContent = letters[i] + mark + '   ·   ' + chapter.mail[i][1];
        b.setAttribute('aria-pressed', sel === i);
        b.style.color = sel === i ? ink : paper;
        b.style.background = sel === i ? paper : '#473347';
        b.style.borderColor = i === incorrect ? '#ff8168' : sel === i ? '#ffba4d' : '#75536a';
        const excluded = draft.notes[sel] & (1 << i);
        d.textContent = (excluded ? '× ' : '') + (i + 1) + ' ' + chapter.houses[i];
        d.style.textDecoration = excluded ? 'line-through' : 'none';
        d.setAttribute('aria-pressed', Number(draft.route[sel]) === i + 1);
      }
      pencil.hidden = check.hidden = help.hidden = done;
      pencil.textContent = marking ? 'Address mode' : 'Pencil';
      pencil.setAttribute('aria-pressed', marking);
      check.disabled = empty;
      prev.disabled = !s.page;
      next.disabled = s.page >= s.cleared || s.page === cases.length - 1;
      replay.hidden = !done;
      metrics(
        ['Case', s.page + 1 + ' / 8'],
        ['Addressed', draft.route.replaceAll('0', '').length + ' / ' + size],
        ['Delivered', s.cleared + ' / 8'],
        ['Gold seals', s.gold.toString(2).split('1').length - 1],
      );
      score(s.cleared);
    }
    function toggle() {
      if (done) return;
      marking = !marking;
      say(
        marking
          ? 'Pencil active. Tap houses to cross them off for the selected letter.'
          : 'Address mode. Choose a house to assign this letter.',
      );
      show();
    }
    function place(n) {
      if (done || n > chapter.mail.length) return;
      if (marking) {
        if (Number(draft.route[sel]) !== n) draft.notes[sel] ^= 1 << (n - 1);
        else say('Erase this address before ruling it out.');
        show();
        return;
      }
      const original = sel;
      draft.route = assign(draft.route, sel, n);
      for (let i = 0; i < draft.route.length; i++)
        if (+draft.route[i]) draft.notes[i] &= ~(1 << (Number(draft.route[i]) - 1));
      incorrect = -1;
      if (draft.route[sel] !== '0') {
        flying = { n, i: sel, t: 0 };
        for (let j = 1; j < chapter.mail.length; j++) {
          const i = (sel + j) % chapter.mail.length;
          if (draft.route[i] === '0') {
            sel = i;
            break;
          }
        }
      } else flying = null;
      say(
        draft.route[original] === '0'
          ? 'Pencil mark erased.'
          : draft.route.includes('0')
            ? 'Address letter ' +
              letters[sel] +
              '. You can swap two letters by assigning an occupied house.'
            : 'All addressed. Send the mail when the clues agree.',
      );
      show();
    }
    function wrong() {
      const p = draft.route.split('').map(Number);
      return p.findIndex((_, i) => !matches(chapter, p, i));
    }
    function hint() {
      if (done) return;
      if (!draft.route.includes('0') && wrong() === -1) {
        say('Every mark agrees. Send the mail.');
        return;
      }
      marking = false;
      draft.assisted = true;
      if (!draft.route.includes('0') && wrong() !== -1) {
        incorrect = sel = wrong();
        say(
          'Check the highlighted clue for ' + letters[sel] + '. One of the addresses it uses is wrong.',
        );
      } else {
        const solution = solutions(chapter)[0];
        const i = solution.findIndex((n, j) => Number(draft.route[j]) !== n);
        if (i < 0) say('Every mark agrees. Send the mail.');
        else {
          sel = i;
          say(
            'The old postmaster remembers ' +
              letters[i] +
              ' going to ' +
              chapter.houses[solution[i] - 1] +
              ', number ' +
              solution[i] +
              '.',
          );
        }
      }
      show();
    }
    function deliver() {
      if (done || draft.route.includes('0')) return;
      if (wrong() !== -1) {
        marking = false;
        draft.assisted = true;
        say('Returned to sender. At least one clue disagrees. Try a swap or choose Help.');
        show();
        return;
      }
      if (!draft.assisted) s.gold |= 1 << s.page;
      s.cleared = Math.max(s.cleared, s.page + 1);
      draft.sent = done = true;
      marking = false;
      draft.assisted = false;
      flying = null;
      say(
        (s.gold & (1 << s.page) ? '★ Gold seal. ' : 'Delivered. ') +
          (s.cleared === 8 ? 'All eight stories delivered.' : 'The next mailbag is ready.'),
      );
      show();
    }
    const map = { p: toggle, s: deliver, '?': hint };
    letters.forEach((x, i) => {
      map[x.toLowerCase()] = () => select(i);
      map[i + 1] = () => place(i + 1);
    });
    hotkeys(map);
    c.onclick = (e) => {
      const [x, y] = point(e);
      if (y > 32 && x >= 0 && x < 690) place(1 + Math.floor((x / 690) * chapter.mail.length));
    };
    guide(
      'Read the recovered marks on each letter. Choose a letter A–E, then a house 1–5. Numbers increase from west to east. Every house gets one letter. Assign an occupied house to swap, or tap your own house to erase. Send mail to finish. A first delivery without help earns a gold seal. Help reveals a clue or an address. Use Pencil (P) to cross off unlikely houses for each letter. Choose Address mode to resume sorting. Each case saves its own draft.',
    );
    function landscape(dt, t) {
      const size = chapter.mail.length,
        w = 690 / size;
      const sky = [
        '#b3d5d2',
        '#e99b7e',
        '#87bbd1',
        '#f8c984',
        '#787398',
        '#afc3dc',
        '#b688a0',
        '#efb47e',
      ][s.page];
      rect(0, 0, 690, 180, sky);
      dot(540, 49, 31, '#fff2c3');
      for (let i = 0; i < 7; i++) {
        const x = ((131 * i + t * 0.006) % 820) - 80;
        rect(x, 17 + ((i * 21) % 40), 53, 5, '#fff6da88');
        rect(x + 13, 11 + ((i * 21) % 40), 24, 9, '#fff6da88');
      }
      rect(0, 95, 690, 60, '#4e767a');
      for (let i = 0; i < 40; i++)
        rect((i * 113 + t * 0.012) % 690, 99 + ((i * 13) % 52), 22, 3, '#c3f2db55');
      rect(0, 148, 690, 32, ink);
      text('W', 17, 18, 19, ink);
      text('E', 671, 18, 19, ink);
      for (let i = 0; i < size; i++) {
        const x = Math.round(w * (i + 0.5)),
          y = 77 + Math.round(5 * Math.sin(i * 4 + s.page));
        const col = ['#ffbb63', '#f58968', '#99e0bc', '#dfadcf', '#98bfe1'][(i + s.page) % 5];
        for (let k of [-1, 1]) rect(x + 31 * k - 4, y + 47, 8, 47, ink);
        rect(x - 43, y, 86, 58, col);
        rect(x - 47, y + 52, 94, 7, ink);
        rect(x + 18, y - 23, 13, 23, ink);
        for (let j = 0; j < 12; j++) rect(x - 5 - j * 4, y - 29 + j * 3, 10 + j * 8, 3, ink);
        for (let k of [-1, 1]) {
          rect(x + k * 27 - 9, y + 13, 18, 20, ink);
          rect(x + k * 27 - 6, y + 16, 12, 14, done ? '#fffd99' : '#83a3aa');
        }
        rect(x - 12, y + 12, 24, 40, ink);
        text(i + 1, x, y + 31, 23, paper);
        text(chapter.houses[i], x, 164, 21, paper);
        const id = draft.route.indexOf(String(i + 1));
        if (id >= 0 && flying?.i !== id) letter(x, 26, id, done);
      }
      if (flying) {
        flying.t = Math.min(1, flying.t + dt * 3.8);
        const p = flying.t;
        letter(
          345 + ((flying.n - 0.5) * w - 345) * p,
          160 - 134 * p - 63 * Math.sin(Math.PI * p),
          flying.i,
          false,
        );
        if (p === 1) flying = null;
      }
    }
    function letter(x, y, i, sealed) {
      rect(x - 24, y - 16, 48, 34, ink);
      rect(x - 22, y - 14, 44, 30, paper);
      line(x - 22, y - 12, x, y + 4, '#c09b81');
      line(x + 22, y - 12, x, y + 4, '#c09b81');
      dot(x, y, 13, sealed ? '#ffc65f' : wax);
      text(sealed ? '✓' : letters[i], x, y + 1, 19, sealed ? ink : paper);
    }
    open(s.page);
    loop(landscape);
  }
  if (typeof module !== 'undefined') module.exports = { post, cases, assign, matches, solutions };
  else root.Cabinets.games.post = post;
})(globalThis);
