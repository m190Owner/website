(function (root) {
  'use strict';
  const memories = [
    [
      'The first light',
      'My lamp has been dark since the last ship left. What color should we give the flame?',
      ['Amber', 'Sea green', 'Violet'],
      'our first light',
    ],
    [
      'The garden',
      'The steps up to the tower smell of wet stone. What should we plant between them?',
      ['Poppies', 'Bluebells', 'Daisies'],
      'the garden',
    ],
    [
      'The visitor',
      'Something is scratching at the kitchen door. Who do we let in?',
      ['A fox', 'A gull', 'A cat'],
      'our first guest',
    ],
    [
      'Low tide',
      'The water has pulled back. What shall we keep from the beach?',
      ['A bell', 'A bottle', 'A shell'],
      'the beach',
    ],
    [
      'The night watch',
      'The radio is picking up an old broadcast. Which sound should I record over the static?',
      ['A piano', 'A storm', 'A train'],
      'the radio',
    ],
    [
      'An old promise',
      'We owe the harbor a favor. Where should we hang the last of the lanterns?',
      ['The pier', 'The bridge', 'The ferry'],
      'the lanterns',
    ],
    [
      'The weather',
      'The morning sky is beginning to change. What was the weather when you first saw this place?',
      ['Clear', 'Misty', 'Snowing'],
      'the sky',
    ],
    [
      'The little boat',
      'There is room for one word on the bow. What will guide our last crossing?',
      ['Compass', 'Echo', 'Home'],
      'our boat',
    ],
  ];
  // Three memories enter the lantern at a time, in a different order for each crossing.
  const rounds = [
    [0],
    [1, 0],
    [0, 2, 1],
    [2, 1, 3],
    [0, 4, 2],
    [4, 1, 5],
    [3, 6, 0],
    [7, 2, 5],
    [6, 4, 7],
    [1, 3, 0],
    [2, 5, 6],
    [4, 0, 7],
  ];
  const lanterns = ['#ffc76b', '#76f7ce', '#ddb5ff'];
  const phrases = [
    ['a bit of sunshine', 'the sea itself', 'a scrap of twilight'],
    ['red poppies', 'bluebells', 'white daisies'],
    ['the fox', 'the gull', 'the cat'],
    ['that bell', 'the bottle', 'the shell'],
    ['the piano', 'a storm', 'the sound of the train'],
    ['the pier', 'the bridge', 'the ferry'],
    ['clear', 'misty', 'snowy'],
    ['Compass', 'Echo', 'Home'],
  ];
  function gap(ms) {
    for (const [unit, size] of [
      ['day', 86400000],
      ['hour', 3600000],
      ['minute', 60000],
    ]) {
      const n = Math.floor(ms / size);
      if (n) return n + ' ' + unit + (n === 1 ? '' : 's');
    }
    return 'a moment';
  }
  function visit(s, now) {
    const away = s.last ? Math.max(0, now - s.last) : 0;
    const previous = s.visits;
    s.visits++;
    s.last = Math.max(now, s.last);
    s.longest = Math.max(s.longest, away);
    if (!previous)
      return 'You found me. I am Moss, the keeper. This page remembers what we build together.';
    const n = s.choices.length;
    if (!n) return 'Welcome back. I kept the lamp dark for you.';
    const i = (s.visits - 2) % n;
    const item = phrases[i][s.choices[i]];
    const story = [
      'The lamp still holds ' + item + '.',
      'The ' + item + ' grew a little taller.',
      'I gave ' + item + ' your chair.',
      'I polished ' + item + '.',
      'I played ' + item + ' while you were gone.',
      'The lanterns on ' + item + ' still glow.',
      'It was ' + item + ' when we first met.',
      'I painted ' + item + ' on the bow.',
    ];
    return (
      'Back after ' +
      gap(away) +
      '! ' +
      story[i] +
      (away >= 86400000 ? ' Your letter has arrived at last.' : '')
    );
  }
  function choose(s, v) {
    if (s.choices.length !== s.round || s.round >= 8 || v < 0 || v > 2 || !Number.isInteger(v))
      return false;
    s.choices.push(v);
    return true;
  }
  function match(s, item, answer) {
    const order = rounds[s.round];
    if (
      !order ||
      s.choices.length <= Math.min(s.round, 7) ||
      !Number.isInteger(answer) ||
      answer < 0 ||
      answer > 2
    )
      return false;
    const id = order[s.step];
    if (id !== item || answer !== s.choices[id]) {
      s.errors++;
      s.peeked = true;
      s.step = 0;
      return false;
    }
    s.step++;
    if (s.step === order.length) {
      s.step = 0;
      if (!s.peeked) s.stars |= 1 << s.round;
      s.round++;
      s.peeked = false;
    }
    return true;
  }
  function title(s) {
    const n = s.choices[0];
    return ['The summer keeper', 'The tide keeper', 'The midnight keeper'][n] || 'The keeper';
  }
  function keepsake(u) {
    const { s, guide, button, metrics, score, stage, say, canvas, el } = u;
    const { c, rect, dot, line, text, bg } = canvas(
      'The lighthouse changes with the decisions in your journal.',
      680,
      253,
    );
    c.style.width = 'min(100%,680px)';
    const paper = el('div', stage, undefined, 'story-paper'),
      head = el('h2', paper),
      body = el('p', paper),
      options = el('div', paper, undefined, 'story-choices');
    let returning = visit(s, Date.now()),
      mode = 'welcome',
      note = '',
      wasRound = s.round;
    guide(
      'Choose eight keepsakes over twelve crossings. The fog borrows your answers. Restore each memory in the requested order. A mistake or looking at the journal during a crossing costs its gold star. Return whenever you like. Moss remembers your choices and time away only in this browser. No waiting is required. Come back after a day for a letter.',
    );
    const journal = button('Journal', () => {
      if (mode === 'journal') mode = 'play';
      else {
        mode = 'journal';
        if (s.round < 12 && (s.choices.length > s.round || s.round >= 8)) s.peeked = true;
      }
      render();
    });
    const letter = button('Letter', () => {
      mode = mode === 'letter' ? 'play' : 'letter';
      render();
    });
    function wave() {
      const col = lanterns[s.choices[0]] || '#627698';
      bg(s.round === 12 ? '#693956' : '#172140');
      dot(510, 63, 35, '#ffe3a5');
      for (let j = 0; j < 9; j++) {
        const x = j * 83;
        rect(x, 157 - ((j * 7) % 28), 93, 55, '#2c3a5c');
      }
      rect(0, 170, 680, 84, '#294969');
      for (let i = 0; i < 65; i++)
        rect((i * 71) % 670, 175 + ((i * 17) % 75), 14 + (i % 32), 2, i % 3 ? '#547198' : '#d9c48b');
      for (let i = 0; i < 8; i++) rect(0, 143 + i * 9, 233 + i * 21, 10, i < 2 ? '#6da99a' : '#3b4053');
      for (let i = 0; i < 9; i++)
        rect(113 - i * 2, 56 + i * 10, 48 + i * 4, 11, i % 4 < 2 ? '#ede4ca' : '#e76658');
      rect(100, 26, 75, 37, '#252840');
      rect(112, 30, 51, 29, col);
      rect(92, 59, 91, 8, '#343047');
      for (let i = 0; i < 5; i++) rect(101 + i * 6, 23 - i * 5, 72 - i * 12, 6, '#dc6157');
      if (s.choices.length)
        for (let j = 0; j < 340; j += 5) rect(163 + j, 44 - j * 0.118, 5, 2 + j * 0.23, col + '35');
      rect(124, 123, 23, 23, '#343047');
      dot(140, 135, 2, '#ffda89');
      if (s.choices.length > 1)
        for (let i = 0; i < 13; i++) {
          const x = 8 + i * 7,
            y = 144 - 7 - (i % 4) * 4;
          rect(x, y, 2, 144 - y, '#8fcc9e');
          dot(x, y, 4, ['#ff6262', '#759eff', '#ffffd4'][s.choices[1]]);
        }
      if (s.choices.length > 2) {
        const k = s.choices[2],
          color = ['#fa9051', '#fff9dc', '#9999af'][k];
        rect(188, 129, 29, 14, color);
        rect(204, 116, 16, 17, color);
        rect(213, 120, 4, 4, '#161626');
        if (k === 1) rect(220, 124, 12, 5, '#ffbb48');
        else {
          rect(203, 111, 6, 7, color);
          rect(215, 111, 6, 7, color);
          rect(182, 122, 7, 16, color);
        }
      }
      if (s.choices.length > 3) text(['♟', '▥', '◉'][s.choices[3]], 278, 174, 29, '#ffe993');
      if (s.choices.length > 4) text('♫', 179, 93, 24, '#fff5bc');
      if (s.choices.length > 5) {
        for (let i = 0; i < 6; i++) {
          const x = 296 + i * 43,
            y = 130 + Math.floor(19 * Math.sin(i * 0.67));
          line(x, y, x, 185, '#302c43', 5);
          dot(x, y, 8, col);
          dot(x, y, 15, col + '44');
        }
      }
      if (s.choices[6] === 1) for (let i = 0; i < 8; i++) rect(i * 82, 90 + i * 9, 166, 14, '#e5f4ff35');
      if (s.choices[6] === 2)
        for (let i = 0; i < 85; i++) dot((i * 87) % 680, (i * 43) % 245, 2, '#fff');
      if (s.choices.length === 8) {
        rect(498, 185, 157, 28, '#181d3c');
        rect(518, 211, 122, 10, '#181d3c');
        rect(532, 149, 70, 36, '#faf0d4');
        rect(540, 156, 39, 16, '#3a475e');
        text(phrases[7][s.choices[7]], 577, 200, 19, '#ffe9b1');
      }
      for (let i = 0; i < 12; i++)
        dot(119 + i * 40, 238, 7, s.stars & (1 << i) ? '#ffdc70' : i < s.round ? '#97dbff' : '#111b34');
    }
    function render() {
      wave();
      score(s.round);
      const done = s.round === 12;
      metrics(
        ['Visit', s.visits],
        ['Crossings', s.round + ' / 12'],
        ['Gold', s.stars.toString(2).replaceAll('0', '').length + ' / 12'],
      );
      journal.textContent = mode === 'journal' ? 'Close journal' : 'Journal';
      journal.disabled = !s.choices.length;
      letter.hidden = s.longest < 86400000;
      letter.textContent = mode === 'letter' ? 'Fold letter' : 'Letter';
      options.replaceChildren();
      const answer = (label, fn) =>
        button(
          label,
          () => {
            note = '';
            fn();
            render();
          },
          options,
        );
      if (mode === 'welcome') {
        head.textContent = s.visits === 1 ? 'Low water' : 'The light is still on';
        body.textContent = returning;
        answer(done ? 'Visit the lighthouse' : s.round ? 'Continue crossing' : 'Meet Moss', () => {
          mode = 'play';
        });
      } else if (mode === 'journal') {
        head.textContent = 'Moss’s journal';
        body.textContent = s.choices
          .map((v, i) => memories[i][0] + ' — ' + memories[i][2][v])
          .join(' • ');
        answer('Back to the tower', () => (mode = 'play'));
      } else if (mode === 'letter') {
        head.textContent = 'A letter, salt at the edges';
        body.textContent =
          '“The tide was high when you left. I tried asking the gulls where people go when they close a page. One brought me a little piece of glass. I have put it in the window. It makes a second tiny sun.” — Moss';
        answer('Fold the letter', () => (mode = 'play'));
      } else if (done) {
        head.textContent = title(s);
        body.textContent =
          'The ' +
          phrases[7][s.choices[7]] +
          ' has crossed the fog twelve times. The light from ' +
          phrases[0][s.choices[0]] +
          ' leads it home. On the steps, ' +
          phrases[2][s.choices[2]] +
          ' waits among the ' +
          phrases[1][s.choices[1]] +
          '. Moss puts your key under the mat.';
        answer('Sail again with these memories', () => {
          s.round = 0;
          s.step = 0;
          s.stars = 0;
          s.peeked = false;
          wasRound = 0;
        });
        answer('Start a different shore', () => {
          s.round = 0;
          s.step = 0;
          s.stars = 0;
          s.choices = [];
          s.peeked = false;
          wasRound = 0;
        });
      } else if (s.round < 8 && s.choices.length === s.round) {
        const [name, question, answers] = memories[s.round];
        head.textContent = name;
        body.textContent = question;
        answers.forEach((label, i) =>
          answer(label, () => {
            choose(s, i);
            note = 'I will remember that.';
          }),
        );
      } else {
        const order = rounds[s.round],
          id = order[s.step];
        head.textContent =
          'Fog crossing ' + (s.round + 1) + ' · ' + (s.step + 1) + ' of ' + order.length;
        const indirect = s.round >= 8;
        body.textContent = indirect
          ? 'A voice on the radio describes ' + memories[id][3] + '. Which detail rings true?'
          : 'The fog took ' + memories[id][3] + '. Which memory belongs here?';
        const choices = indirect
          ? [
              ['Honey caught in glass', 'A wave just before it breaks', 'The last streak of twilight'],
              [
                'Red petals on the stairs',
                'Little blue cups in the wind',
                'White stars with yellow centers',
              ],
              ['A russet tail by the stove', 'Feathers on a kitchen chair', 'Whiskers in the milk jug'],
              [
                'Something that used to ring',
                'A note hidden behind a cork',
                'A spiral that hums like the surf',
              ],
              [
                'Ivory keys in a quiet room',
                'Thunder rolling over the water',
                'Steel wheels on the rails',
              ],
              [
                'At the end of a wooden jetty',
                'Over the road between two shores',
                'A moving light on the water',
              ],
              ['Every star visible', 'A tower lost in haze', 'Tracks in the white garden'],
              ['A needle pointing north', 'A voice calling itself back', 'A key under the mat'],
            ][id]
          : memories[id][2];
        for (let i = 0; i < 3; i++) {
          const v = (i + s.round + s.step + s.visits) % 3;
          answer(choices[v], () => {
            if (!match(s, id, v)) note = 'The fog rolls back in. Start this crossing again.';
            else if (s.round !== wasRound) {
              note = 'The boat made it across.';
              wasRound = s.round;
            } else note = 'That is how I remember it.';
          });
        }
      }
      say(
        note ||
          (done
            ? 'Your key will be here when you come back.'
            : s.peeked
              ? 'Assisted or retried · Blue crossing'
              : 'A gold light for each crossing without a mistake or the journal.'),
      );
    }
    render();
  }
  if (typeof module !== 'undefined')
    module.exports = { keepsake, visit, choose, match, rounds, memories, title };
  else root.Cabinets.games.keepsake = keepsake;
})(globalThis);
