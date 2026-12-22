(function (root) {
  'use strict';
  const people = [
    ['Mill', 'Eli', 'I have a minute hand for a voltmeter. Seven calls until it hits zero.'],
    ['Pier', 'Jo', 'Our last boat is a smear of light behind all that fog.'],
    ['Inn', 'Sal', 'I just made up every room in the house. Even the attic.'],
    ['Radio', 'Kit', 'The old transmitter is warm. Give me something to say.'],
    ['Tower', 'Bo', 'The light is out. I can still turn the mirror by hand.'],
    ['Loft', 'Rue', 'My birds beat the mail boat here by a whole hour.'],
  ];
  // Source, destination, prerequisites, deadline, invitation, and what happens on connection.
  const wires = [
    [
      0,
      4,
      [],
      3,
      'Offer a spare belt to turn the light.',
      'Eli sends up the mill belt. Bo has to knot it twice.',
    ],
    [
      1,
      3,
      [],
      4,
      'Send the ferry call letters.',
      'Kit sounds out the letters. A faint whistle answers from the fog.',
    ],
    [
      2,
      1,
      [],
      4,
      'Ask who needs a bed.',
      'Jo reads the torn passenger list. There is a child on board traveling alone.',
    ],
    [
      5,
      2,
      [],
      3,
      'Read a note tied to a pigeon.',
      'Sal recognizes her missing brother’s handwriting. The note is ten years old.',
    ],
    [
      4,
      0,
      [0],
      5,
      'Ask Eli to start the wheel.',
      'A belt squeals. The lamp throws a narrow white path across the water.',
    ],
    [
      3,
      1,
      [1],
      5,
      'Call the ferry on the quiet band.',
      'The captain answers. He can hear breakers under the engine.',
    ],
    [
      1,
      4,
      [5],
      6,
      'Give Bo the captain’s bearing.',
      'Bo turns the mirror toward a gap in the rocks. A whistle comes back twice.',
    ],
    [
      4,
      1,
      [4, 6],
      7,
      'Sweep the beam across the safe channel.',
      'A bright railing slides past the pier. Sixty boots hit the boards.',
    ],
    [
      2,
      5,
      [2],
      5,
      'Find a bird that knows the child.',
      'Rue holds the phone out. A little grey bird says the name Flo.',
    ],
    [
      5,
      1,
      [8],
      6,
      'Send the grey bird to the ferry.',
      'Flo pockets the message. She has a room and a friend waiting ashore.',
    ],
    [
      1,
      2,
      [9],
      7,
      'Let Flo talk to Sal.',
      'Flo asks for the room with stars on the ceiling. Sal fetches a paintbrush.',
    ],
    [
      2,
      3,
      [3],
      5,
      'Read the old note over the air.',
      'Kit reads the last line twice. Meet me where the clock stopped.',
    ],
    [
      3,
      0,
      [11],
      6,
      'Ask when the mill clock stopped.',
      'Eli says it has been stuck at six since the night Sal’s brother vanished.',
    ],
    [
      0,
      2,
      [12],
      7,
      'Send Sal to the clock cupboard.',
      'A suitcase is wedged behind the pendulum. Inside are ten years of unsent postcards.',
    ],
    [
      3,
      5,
      [],
      3,
      'Borrow the loft microphone.',
      'A hundred tiny feet drum on the studio roof. Kit sets a record spinning.',
    ],
    [
      5,
      3,
      [14],
      5,
      'Turn up the rooftop choir.',
      'Two low coos. Three high. The town opens its windows to listen.',
    ],
    [
      3,
      4,
      [15],
      7,
      'Patch the rooftop choir to the foghorn.',
      'The horn sings in the key of pigeon. Every boat in the bay sings back.',
    ],
    [
      0,
      3,
      [],
      4,
      'Offer the radio a borrowed dynamo.',
      'Kit pulls the starter cord. There is enough charge for one more station.',
    ],
    [
      3,
      2,
      [17],
      6,
      'Wire the inn for a neighborhood broadcast.',
      'Sal calls the town to supper. Tables spread out into the square.',
    ],
    [
      2,
      0,
      [18],
      7,
      'Invite the mill crew to the feast.',
      'Eli clocks out early. Somebody hands him a bowl of stew.',
    ],
    [
      4,
      5,
      [4],
      6,
      'Aim the beam at the loft skylight.',
      'A glass prism scatters a hundred dots of light over the sleepy birds.',
    ],
    [
      5,
      0,
      [20],
      7,
      'Send the prism pattern down to Eli.',
      'Eli paints the pattern on the mill sails. The hillside becomes a turning sky.',
    ],
  ].map(([from, to, needs, by, request, story], i) => ({ from, to, needs, by, request, story, i }));
  const endings = [
    [
      'An ordinary dark',
      'Leave all the big plans unfinished.',
      'The last dial goes quiet. One by one, candles appear in the windows. You walk home by their light.',
      [],
    ],
    [
      'A white path',
      'Get the light turning.',
      'Bo keeps the light turning until dawn. In the morning you find a spare mill belt on your doorstep.',
      [4],
    ],
    [
      'Landfall',
      'Guide the ferry all the way home.',
      'A ferry ticket appears under your door. On the back are thirty signatures and a muddy paw print.',
      [7],
    ],
    [
      'Room seven',
      'Find a room for Flo.',
      'The paint on the ceiling is still wet when Flo falls asleep. Her grey pigeon takes the windowsill.',
      [10],
    ],
    [
      'Ten lost years',
      'Follow the note to the stopped clock.',
      'Sal puts the postcards in order. The first nine years are drawings. The last simply says I am on my way.',
      [13],
    ],
    [
      'Bird FM',
      'Put the rooftop choir on the foghorn.',
      'For years afterward, the fishing boats greet each other with two low notes and three high ones.',
      [16],
    ],
    [
      'The long table',
      'Bring the crew to supper.',
      'A spoon hits a glass. Eli raises his bowl to the voice that has been listening all night.',
      [19],
    ],
    [
      'A second sky',
      'Use the loft glass and the mill sails.',
      'The children of the town can name every star on those sails. They give the smallest one your name.',
      [21],
    ],
    [
      'A seat at supper',
      'Make room for Flo and bring the mill crew to supper.',
      'The first bowl goes to Flo. Eli plays the spoons. At midnight Sal asks you to leave the exchange and take a seat.',
      [10, 19],
    ],
    [
      'Signed, your brother',
      'Find the suitcase and put the birds on air.',
      'Halfway through the chorus the radio crackles. Sal knows that laugh. At the other end her brother is whistling along.',
      [13, 16],
    ],
  ].map(([name, clue, story, needs]) => ({ name, clue, story, needs }));
  const has = (mask, i) => !!(mask & (1 << i));
  function options(mask, t) {
    if (t >= 7) return [];
    return wires.filter((w) => !has(mask, w.i) && t < w.by && w.needs.every((i) => has(mask, i)));
  }
  function ending(mask) {
    return endings.findLastIndex((e) => e.needs.every((i) => has(mask, i)));
  }
  function read(log) {
    let mask = 0,
      t = 0;
    for (const i of log) {
      if (t >= 7) break;
      if (i !== 22) {
        if (!options(mask, t).some((w) => w.i === i)) break;
        mask |= 1 << i;
      }
      t++;
    }
    return { mask, t, end: t === 7 ? ending(mask) : -1 };
  }
  function guideTo(log, goal) {
    const { mask, t } = read(log);
    const seen = new Set();
    function visit(m, step) {
      if (step === 7) return ending(m) === goal ? [] : null;
      if (seen.has(m + ':' + step)) return null;
      seen.add(m + ':' + step);
      // Only add calls that can contribute to the requested ending.
      const needed = new Set(endings[goal].needs);
      for (const i of needed) for (const j of wires[i].needs) needed.add(j);
      const choices = options(m, step)
        .filter((w) => needed.has(w.i))
        .sort((a, b) => a.by - b.by);
      for (const w of choices) {
        const tail = visit(m | (1 << w.i), step + 1);
        if (tail) return [w.i, ...tail];
      }
      if (ending(m) === goal) return Array(7 - step).fill(22);
      return null;
    }
    return visit(mask, t);
  }
  function operator(u) {
    const { s, stage, el, button, metrics, say, guide, score, hotkeys, canvas } = u;
    const { c, point, rect, dot, line, text, bg } = canvas(
      'Coastal exchange. Choose a lit caller, then a destination.',
      720,
      225,
    );
    const panel = el('div', stage);
    panel.style.cssText =
      'margin:auto;max-width:720px;display:grid;gap:9px;padding:10px 14px 14px;line-height:1.45;font-size:15px';
    const gold = '#ffcd84',
      mint = '#83ffce',
      ink = '#15172c',
      sky = '#263461',
      rose = '#ea807f',
      white = '#fff0d6';
    const name = (i) => people[i][0],
      label = (i) => i + 1 + ' ' + name(i),
      X = (i) => 60 + 120 * i;
    const intro =
      'A storm has cut the power. The exchange battery has seven calls left. Who gets through?';
    const report = (i) => (i === 22 ? 'Only the rain on the roof.' : wires[i].story);
    let src = -1,
      journal = false,
      archive = false;
    s.log.length = read(s.log).t;
    s.records.forEach((row, i) => {
      if (read(row).end !== i) s.records[i] = [];
    });
    function town({ mask, t }, available) {
      bg(sky);
      dot(465, 30, 17, gold);
      dot(472, 24, 16, sky);
      for (let i = 0; i < 120; i++) {
        const x = i * 6,
          y = 86 + 13 * Math.sin(i * 0.19) + 6 * Math.sin(i * 0.31);
        rect(x, y, 6, 122 - y, '#413861');
      }
      const home = has(mask, 7),
        light = has(mask, 4);
      if (light)
        for (let i = 0; i < 16; i++) line(540, 43, home ? 160 : 325, 48 + i * 2, '#ffda7f44', 3);
      for (let i = 0; i < 6; i++) {
        let x = X(i);
        const floor = (y, w, h, col) => rect(x - w / 2, y, w, h, col);
        const roof = (y, w) => {
          for (let j = 0; j < 7; j++) floor(y - j * 3, w - j * 8, 3, rose);
        };
        const windows = (y, n) => {
          for (let j = 0; j < n; j++)
            rect(
              x - (n - 1) * 9 + j * 18 - 4,
              y,
              8,
              11,
              (j + i * 3) % 7 >= t || (has(mask, 18) && i === 2) ? gold : sky,
            );
        };
        if (i === 0) {
          floor(62, 42, 54, ink);
          roof(60, 58);
          windows(95, 2);
          for (let k = 0; k < 4; k++) {
            const a = (k * Math.PI) / 2 + t * 0.32,
              x1 = x + Math.cos(a) * 39,
              y1 = 63 + Math.sin(a) * 39;
            line(x, 63, x1, y1, white, 3);
            line(
              x + Math.cos(a) * 16,
              63 + Math.sin(a) * 16,
              x1,
              y1,
              has(mask, 21) ? mint : '#c08784',
              10,
            );
          }
          dot(x, 63, 6, gold);
        } else if (i === 1) {
          floor(109, 100, 7, ink);
          const bx = x + (home ? 0 : 23);
          rect(bx - 34, 94, 68, 12, rose);
          rect(bx - 26, 106, 52, 5, ink);
          rect(bx - 21, 78, 45, 16, white);
          rect(bx - 4, 60, 9, 18, ink);
          for (let j = 0; j < 3; j++) dot(bx - 12 + j * 12, 86, 4, home ? gold : sky);
          if (!home)
            for (let j = 0; j < 5; j++) rect(x - 54 + ((j * 13) % 23), 73 + j * 8, 105, 6, '#c1cfec70');
        } else if (i === 2) {
          floor(55, 78, 61, ink);
          roof(54, 94);
          windows(65, 4);
          windows(86, 4);
          floor(98, 13, 18, has(mask, 10) ? gold : sky);
        } else if (i === 3) {
          floor(89, 84, 27, ink);
          windows(96, 4);
          for (const d of [-1, 1]) {
            line(x, 29, x + 25 * d, 89, white, 4);
            for (let k = 0; k < 3; k++)
              line(x + k * 6 * d, 37 + k * 16, x - (k + 1) * 6 * d, 53 + k * 16, white);
            if (has(mask, 15)) for (let j = 0; j < 2; j++) dot(x + (15 + 11 * j) * d, 27, 3, mint);
          }
          dot(x, 27, 6, rose);
        } else if (i === 4) {
          for (let k = 0; k < 5; k++) floor(51 + k * 13, 28 + k * 4, 13, k % 2 ? rose : white);
          floor(34, 30, 17, ink);
          floor(36, 21, 12, light ? gold : sky);
          floor(50, 52, 5, ink);
          roof(32, 51);
        } else {
          floor(97, 8, 19, white);
          floor(69, 59, 30, ink);
          roof(68, 78);
          for (let j = -1; j <= 1; j++) dot(x + j * 17, 82, 6, has(mask, 20) ? mint : sky);
          for (let j = 0; j < 3; j++) {
            const bx = x - 45 + j * 27,
              by = 27 + 10 * Math.sin(j * 4 + t);
            line(bx - 8, by - 5, bx, by, white, 3);
            line(bx, by, bx + 8, by - 5, white, 3);
          }
        }
      }
      rect(0, 116, 720, 18, '#192a49');
      for (let j = 0; j < 58; j++)
        rect((j * 129) % 720, 118 + ((j * 7) % 15), 4 + (j % 17), 2, j % 6 ? '#3a5981' : gold);
      rect(0, 134, 720, 91, ink);
      const last = wires[s.log.at(-1)];
      if (last && src === -1) {
        const a = X(last.from),
          b = X(last.to);
        for (let j = 1; j <= 32; j++) {
          const y = (k) => 159 + 36 * Math.sin((k * Math.PI) / 32);
          line(a + ((b - a) * (j - 1)) / 32, y(j - 1), a + ((b - a) * j) / 32, y(j), rose, 5);
        }
      }
      people.forEach((_, i) => {
        const lit = available.some((w) => (src < 0 ? w.from === i : w.from === src && w.to === i));
        const col = src === i ? gold : lit ? mint : '#8794b9';
        dot(X(i), 159, 19, ink);
        dot(X(i), 159, 16, col);
        dot(X(i), 159, 12, ink);
        if (lit || src === i) dot(X(i), 159, 8, col);
        text(label(i), X(i), 210, 21, col);
      });
    }
    function render(action = 0, notice = '') {
      const st = read(s.log),
        available = options(st.mask, st.t),
        goal = endings[s.goal],
        found = s.records.filter((r) => r.length).length;
      const final = st.end >= 0;
      metrics(
        ['Call', final ? 'Off air' : st.t + 1 + '/7'],
        ['Requests', available.length],
        ['Endings', found + '/10'],
        ['Page', s.goal + 1 + '/10'],
      );
      town(st, available);
      panel.replaceChildren();
      const row = () => {
        const d = el('div', panel);
        d.style.cssText = 'display:flex;gap:6px;flex-wrap:wrap';
        return d;
      };
      function showLog(log) {
        log.forEach((i, j) => {
          const w = wires[i];
          const d = el('div', panel);
          el(
            'b',
            d,
            j + 1 + ' · ' + (w ? name(w.from) + ' → ' + name(w.to) : 'Silence') + '   ',
          ).style.color = mint;
          el('span', d, report(i));
        });
      }
      if (archive) {
        el('strong', panel, goal.name + ' · saved shift').style.color = gold;
        showLog(s.records[s.goal]);
        el('div', panel, goal.story);
        button(
          'Back to switchboard',
          () => {
            archive = false;
            render();
          },
          panel,
        );
      } else {
        if (final) {
          const e = endings[st.end];
          el('strong', panel, 'Midnight · ' + e.name).style.color = gold;
          el('div', panel, e.story);
        } else if (src >= 0) {
          const [, who, greeting] = people[src];
          const quote =
            [
              has(st.mask, 4)
                ? 'The wheel is turning. I can hear the belt sing from here.'
                : st.t
                  ? 'The needle is dropping. Make every call count.'
                  : null,
              has(st.mask, 7)
                ? 'The last passenger just stepped onto the pier.'
                : has(st.mask, 5)
                  ? 'I can hear the captain now. Can you see the boat?'
                  : null,
              has(st.mask, 10)
                ? 'There are little stars on the ceiling now.'
                : has(st.mask, 18)
                  ? 'I have set an extra place. Pass the word along.'
                  : has(st.mask, 3)
                    ? 'I know that handwriting. I would know it anywhere.'
                    : null,
              has(st.mask, 15)
                ? 'My studio is full of feathers. Can you hear them?'
                : has(st.mask, 11)
                  ? 'I read that note twice. Someone must remember that clock.'
                  : null,
              has(st.mask, 4)
                ? 'The light is working. Tell me where to aim it.'
                : 'The belt is on. We just need the mill to turn.',
              has(st.mask, 20)
                ? 'There is a whole sky on the floor of my loft.'
                : has(st.mask, 8)
                  ? 'My little grey bird knows the way.'
                  : null,
            ][src] || greeting;
          el('strong', panel, who + ' at ' + name(src) + ' · “' + quote + '”').style.color = gold;
          for (const w of available.filter((w) => w.from === src)) {
            const b = button(
              label(w.to) +
                ' · ' +
                w.request +
                ' ' +
                (w.by === st.t + 1 ? 'Last chance!' : 'By call ' + w.by),
              () => dial(w.to),
              panel,
            );
            b.style.cssText =
              'text-align:left;font-size:14px;border-color:' + (w.by === st.t + 1 ? rose : mint);
          }
          button('Hang up', () => dial(src), panel);
        } else {
          el('div', panel, st.t ? report(s.log.at(-1)) : intro);
          const d = row();
          for (const [i, [, who]] of people.entries()) {
            const calls = available.filter((w) => w.from === i);
            if (!calls.length) continue;
            const b = button(label(i) + ' · ' + who, () => dial(i), d);
            b.style.cssText = 'flex:auto;color:' + mint + ';padding:10px 12px';
            if (calls.some((w) => w.by === st.t + 1)) {
              b.style.borderColor = rose;
              b.setAttribute('aria-label', b.textContent + ' · request expiring now');
            }
          }
          if (!available.length)
            el('strong', panel, 'The lines are still. Wait for midnight or rewind.');
        }
        if (journal) showLog(s.log);
      }
      const sheet = el('div', panel);
      sheet.style.cssText = 'border-top:1px dashed #565472;padding-top:9px';
      el('strong', sheet, (s.records[s.goal].length ? '★ ' : '☆ ') + goal.name + ' · ').style.color =
        gold;
      el('span', sheet, goal.clue);
      const nav = row();
      button('‹ Page', () => page(-1), nav);
      button('Page ›', () => page(1), nav);
      if (s.records[s.goal].length && !archive)
        button(
          'Read saved shift',
          () => {
            archive = true;
            render();
          },
          nav,
        );
      wait.disabled = final || archive;
      undo.disabled = !st.t || archive;
      hint.disabled = final || archive;
      logButton.disabled = !st.t || archive;
      logButton.textContent = journal ? 'Close log' : 'Call log';
      reset.disabled = !st.t || archive;
      say(
        notice ||
          (archive
            ? 'Reading a saved shift. Your current calls are safe.'
            : final
              ? 'Start another shift or rewind a call to try a different ending.'
              : src < 0
                ? 'Choose a green caller. Pages suggest stories to follow.'
                : 'Choose a green destination to spend one call.'),
      );
      score(found, action);
    }
    function page(delta) {
      s.goal = (s.goal + delta + 10) % 10;
      archive = false;
      render();
    }
    function change(log, action = 0) {
      src = -1;
      journal = archive = false;
      s.log = log;
      const st = read(log);
      let msg = '';
      if (st.end >= 0) {
        if (!s.records[st.end].length) {
          s.records[st.end] = log.slice();
          msg = 'New ending saved! ';
        }
        msg += report(log.at(-1));
        s.goal = st.end;
      }
      render(action, msg);
    }
    function dial(i) {
      if (archive) return;
      const { mask, t } = read(s.log);
      if (t === 7) return;
      const a = options(mask, t);
      if (src >= 0 && src !== i) {
        const w = a.find((w) => w.from === src && w.to === i);
        if (w) change([...s.log, w.i], 1);
        else say('No request for that line. Hang up to choose another caller.');
        return;
      }
      if (i !== src && !a.some((w) => w.from === i)) {
        say('This line is quiet. Try a lit socket.');
        return;
      }
      src = src === i ? -1 : i;
      journal = false;
      render();
    }
    function nudge() {
      const plan = guideTo(s.log, s.goal);
      if (!plan) {
        say('That ending is out of reach this shift. Rewind or turn the page.');
        return;
      }
      const w = wires[plan[0]];
      say(
        w
          ? 'Next connection · ' + label(w.from) + ' → ' + label(w.to)
          : 'Wait out the remaining calls to keep this ending.',
      );
    }
    const wait = button('Wait', () => change([...s.log, 22], 1));
    const undo = button('Rewind', () => change(s.log.slice(0, -1)));
    const logButton = button('Call log', () => {
      journal = !journal;
      render();
    });
    const hint = button('Hint', nudge);
    const reset = button('New shift', () => change([]));
    const shortcuts = {
      w: () => wait.click(),
      u: () => undo.click(),
      l: () => logButton.click(),
      h: () => hint.click(),
      ArrowRight: () => page(1),
      ArrowLeft: () => page(-1),
      Escape: () => {
        src = -1;
        journal = archive = false;
        render();
      },
    };
    people.forEach((_, i) => (shortcuts[i + 1] = () => dial(i)));
    hotkeys(shortcuts);
    c.onpointerdown = (e) => {
      const [x, y] = point(e);
      if (x >= 0 && x < 720 && y >= 0 && y <= 225) dial(Math.floor(x / 120));
    };
    guide(
      'Pick two green lines in order with the board, buttons or keys 1–6. Each connection or wait (W) spends one call. A coral border marks a request on its last call. Read the log (L), rewind (U), or use ← and → to choose a story and H for a hint. When several stories finish, the highest page wins. New shifts keep your saved endings.',
    );
    render();
  }
  if (typeof module !== 'undefined')
    module.exports = { operator, people, wires, read, options, endings, guideTo, ending };
  else root.Cabinets.games.operator = operator;
})(globalThis);
