(function (root) {
  'use strict';
  // A route is a string of answer indices. Replay it to reconstruct every promise and prop.
  const endings = [
    [
      'New management',
      'You sign. The office swivels around you. The next applicant walks in wearing your old coat. You recognize the question in their eyes.',
      'Wear the badge. Make the quarterly numbers work.',
    ],
    [
      'A day off',
      'Outside, the lamps blink out in a wave. Every bus waits for its last passenger. From the roof, someone rings the old lunch bell twice.',
      'Show the night crew where the company keeps its time.',
    ],
    [
      'Return to sender',
      'You hear the train ease back onto the platform. A child reaches the window in time to wave goodbye. The little envelope in your hand is empty.',
      'Find a lost minute and the name of the person who missed it.',
    ],
    [
      'Permanent lunch',
      'Nobody comes looking. All afternoon the chairs scrape on the linoleum as people pull up seats. There is always another bowl of soup.',
      'Bring a small kindness to the break room.',
    ],
    [
      'The whistle',
      'The morning paper runs two identical front pages, exactly a minute apart. Only the second one lists the names of the missing workers.',
      'A witness and a paper record could get the word out.',
    ],
    [
      'A clean exit',
      'A push bar clicks. For a moment you see the street as it was when you arrived. Your watch is still yours. You take the long way home.',
      'You can always walk out.',
    ],
    [
      'The extra hour',
      'All sixty chairs at the table are occupied by you. Sixty copies of the same minute, finally in the same room. Nobody asks the first question. You have time.',
      'Hear three endings. Then take the message on the empty line.',
    ],
  ];
  const bitCount = (n) => n.toString(2).replaceAll('0', '').length;
  function scene(s) {
    let item = '',
      witness = false,
      proof = false,
      ally = false,
      name = false,
      badge = false,
      line = false;
    let node = 'door',
      end = -1;
    function read() {
      switch (node) {
        case 'door':
          return [
            'Reception · 08:59',
            'You have applied to be Keeper of Lost Minutes. A brass tray reads “Please leave your time here.” The receptionist is asleep.',
            [
              ['Put down your watch', 'desk', () => (badge = true)],
              ['Take the ticking envelope', 'desk', () => (item = 'minute')],
              [
                'Split your sandwich with the receptionist',
                'desk',
                () => {
                  item = 'lunch';
                  ally = true;
                },
              ],
              ...(bitCount(s.ends) >= 3
                ? [['Answer the silent phone', 'call', () => (line = true)]]
                : []),
            ],
          ];
        case 'call':
          return [
            'Extension 60',
            'A familiar voice asks you to remember a number. “Count the chairs. Include the empty one.” The line goes quiet.',
            [
              ['Write 59 on your palm', 'desk', () => (line = false)],
              ['Write 60 on your palm', 'desk'],
              [
                'Ask who is calling',
                'desk',
                () => {
                  line = false;
                  witness = true;
                },
              ],
            ],
          ];
        case 'desk':
          return [
            'Mr. Noon · Personnel',
            badge
              ? '“An excellent start.” He pins your watch to a velvet board and gives you a badge marked ACTING SUPERVISOR. “What do you value most?”'
              : ally
                ? 'The receptionist slips you a note. “Look behind the clocks.” Mr. Noon clears his throat. “What do you value most?”'
                : 'Mr. Noon has a clock face where his tie should be. “We find a use for every second that anyone wastes. What do you value most?”',
            [
              ['Accuracy. Ask to see the ledger', 'ledger'],
              ['People. Meet the night crew', 'crew'],
              ['Independence. Find the exit', 'lift'],
            ],
          ];
        case 'ledger':
          return [
            'Accounts · Shelf 9',
            'The ledger is warm. One entry reads “Platform 4, last wave, 60 seconds.” A carbon sheet is tucked inside the cover.',
            [
              ['Keep the carbon copy', 'test', () => (proof = true)],
              ['Read the name on the ticket', 'test', () => (name = true)],
              ['Ask the clerk to come along', 'crew', () => (witness = true)],
            ],
          ];
        case 'crew':
          return [
            'Canteen · Night shift',
            'The crew sorts lost time into tiny envelopes. One worker has been stirring the same cup of tea since Tuesday.' +
              (ally ? ' Your friend has saved you a seat.' : ''),
            [
              ['Invite the worker to testify', 'test', () => (witness = true)],
              ['Trade your seat for the storeroom key', 'store', () => (ally = true)],
              ...(item === 'lunch' ? [['Share the other half', 3]] : []),
              ...(witness ? [['Compare the time sheets', 'test', () => (proof = true)]] : []),
            ],
          ];
        case 'store':
          return [
            'The minute vault',
            'A thousand tiny clocks sit behind the glass. A red cord runs from the cabinet into the ceiling. The night crew is watching through the door.',
            [
              ['Pull the cord', 1],
              ['Pocket the delivery label', 'test', () => (name = true)],
              ['Take a photograph', 'test', () => (proof = true)],
            ],
          ];
        case 'test':
          return [
            'Mr. Noon · Practical test',
            '“A train leaves at nine. One small passenger needs one more minute. What would you do?”' +
              (name
                ? ' You remember the child’s name. Iris.'
                : item === 'minute'
                  ? ' Something in your pocket begins to tick.'
                  : ''),
            [
              ['Send the train on time', 'offer'],
              ['Stop the train', 'platform'],
              ['Ask where the minutes go', 'lift'],
              ...(witness && proof ? [['Give your evidence to the paper', 4]] : []),
            ],
          ];
        case 'platform':
          return [
            'Platform 4 · 08:59',
            'A small hand appears at the window. The conductor holds out his palm. “One minute. Addressed to whom?”',
            [
              ...(name && item === 'minute' ? [['Deliver the envelope to Iris', 2]] : []),
              ['Pay with company time', 'offer'],
              ['Run back to the office', 'lift'],
            ],
          ];
        case 'offer':
          return [
            'The contract',
            '“We can offer you an excellent past,” says Mr. Noon. “Please show your badge.”' +
              (badge
                ? ' The second hand inside the wall starts to move.'
                : ' Your pockets contain no badge.'),
            [
              ...(badge ? [['Accept the position', 0]] : []),
              ['Ask for your time back', 'lift'],
              ['Leave the contract behind', 5],
            ],
          ];
        case 'lift':
          return [
            'The service lift',
            'The doors close without a sound. The panel has a button for the street and a small round indentation.' +
              (line ? ' The mark on your palm is a perfect fit.' : ''),
            [
              ['Press Street', 5],
              ...(line ? [['Press your palm against the panel', 6]] : []),
              ...(ally ? [['Follow the smell of soup', 3]] : []),
              ...(proof && witness ? [['Meet the reporter in the lobby', 4]] : []),
            ],
          ];
      }
    }
    for (const v of s.path) {
      if (end !== -1) return null;
      const choice = read()[2][Number(v)];
      if (!choice) return null;
      choice[2]?.();
      if (typeof choice[1] === 'number') end = choice[1];
      else node = choice[1];
    }
    const props = [
      item === 'minute' && 'Sealed minute',
      item === 'lunch' && 'Sandwich',
      badge && 'Staff badge',
      name && 'Iris',
      ally && 'Friend',
      proof && 'Evidence',
      witness && 'Witness',
      line && '60',
    ].filter(Boolean);
    const [title, body, choices] = end === -1 ? read() : [endings[end][0], endings[end][1], []];
    return { title, body, choices: choices.map((x) => x[0]), end, props, node };
  }
  function choose(s, n) {
    const view = scene(s);
    if (!view?.choices[n]) return false;
    s.path += n;
    const end = scene(s).end;
    if (end !== -1) s.ends |= 1 << end;
    return true;
  }
  function interview(u) {
    const { guide, button, s, metrics, stage, el, say, canvas, score } = u;
    if (!scene(s)) s.path = '';
    guide(
      'Take a seat at the Ministry of Minutes. Your answers change who will help you and what you carry. Use the casebook for clues to missing endings. Step back to explore a different path. Every unlocked ending stays on file.',
    );
    const { rect, dot, line, text, c } = canvas(
      'Clock-faced interviewer at the Ministry of Minutes',
      680,
      162,
    );
    c.style.width = 'min(100%,680px)';
    const paper = el('div', stage, undefined, 'story-paper'),
      heading = el('h2', paper),
      body = el('p', paper),
      choices = el('div', paper, undefined, 'story-choices');
    let book = false;
    const back = button('Step back', () => {
      book = false;
      s.path = s.path.slice(0, -1);
      render();
    });
    const journal = button('Casebook', () => {
      book = !book;
      render();
    });
    button('New interview', () => {
      book = false;
      s.path = '';
      render();
    });
    function draw(v) {
      rect(0, 0, 680, 162, '#222238');
      for (let i = 0; i < 18; i++) rect(i * 39, 0, 4, 145, '#37344b');
      for (let i of [40, 480]) {
        rect(i, 12, 158, 108, '#141324');
        rect(i + 6, 18, 146, 96, v.end >= 0 ? '#feab76' : '#85aaa2');
        for (let j = 0; j < 7; j++) {
          rect(i + 6 + j * 21, 74 - ((j * 21) % 43), 18, 77, '#534761');
          rect(i + 10 + j * 21, 84 - ((j * 21) % 43), 5, 10, '#f7d273');
        }
        for (let j = 0; j < 8; j++) rect(i + 6, 20 + j * 12, 146, 5, '#16183293');
      }
      rect(270, 90, 140, 62, '#151526');
      rect(324, 80, 32, 72, '#faf4dc');
      rect(335, 83, 10, 66, '#be554c');
      dot(340, 56, 48, '#111126');
      dot(340, 56, 43, '#f0bf74');
      dot(340, 56, 38, '#f9e8bc');
      for (let j = 0; j < 12; j++)
        dot(
          340 + 32 * Math.sin((j * Math.PI) / 6),
          56 + 32 * Math.cos((j * Math.PI) / 6),
          2.6,
          '#363148',
        );
      const a = s.path.length * 0.55;
      line(340, 56, 340 + 28 * Math.sin(a), 56 - 28 * Math.cos(a), '#9e423c', 4);
      line(340, 56, 320, 56, '#31334f', 6);
      dot(340, 56, 5, '#41314d');
      rect(0, 134, 680, 28, '#6d3d4c');
      rect(0, 134, 680, 5, '#cf8567');
      rect(275, 126, 130, 30, '#ffda94');
      text('M. NOON', 340, 142, 21, '#371d2a');
      rect(437, 124, 75, 16, '#f8dfb8');
      rect(443, 113, 75, 12, '#c7a383');
    }
    function render() {
      const v = scene(s),
        count = bitCount(s.ends);
      draw(v);
      score(count);
      metrics(['Endings', count + ' / 7'], ['Answers', s.path.length]);
      back.disabled = !s.path.length;
      journal.textContent = book ? 'Resume' : 'Casebook';
      choices.replaceChildren();
      heading.textContent = book
        ? 'Personnel files'
        : (v.end < 0 ? '' : 'Ending 0' + (v.end + 1) + ' · ') + v.title;
      body.textContent = book ? 'Open any file for a clue or a memory.' : v.body;
      if (book)
        endings.forEach(([name, epilogue, hint], i) => {
          const found = s.ends & (1 << i);
          button(
            '0' + (i + 1) + ' · ' + (found ? name : 'Sealed'),
            () => (body.textContent = found ? epilogue : hint),
            choices,
          );
        });
      else if (v.end !== -1)
        button(
          'Return to reception',
          () => {
            s.path = '';
            render();
          },
          choices,
          'primary',
        );
      else
        v.choices.forEach((label, i) =>
          button(
            label,
            () => {
              choose(s, i);
              render();
            },
            choices,
          ),
        );
      say(count === 7 ? 'All seven endings on file.' : v.props.join(' · ') || 'Your pockets are empty.');
    }
    render();
  }
  if (typeof module !== 'undefined') module.exports = { interview, scene, choose, endings };
  else root.Cabinets.games.interview = interview;
})(globalThis);
