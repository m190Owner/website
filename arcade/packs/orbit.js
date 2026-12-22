(function (root) {
  'use strict';
  const places = ['Bridge', 'Garden', 'Relay', 'Hangar', 'Archive'];
  const colors = ['#7adbef', '#a1e79a', '#dfacf4', '#ffab89', '#ffdb76'];
  const discoveries = [
    ['Second sunrise', 'At minute 3, the garden prism catches the second sun. It can power a beam.'],
    ['Old frequency', 'The miners used channel 8. Broadcast from Relay with a charged prism.'],
    [
      'Flight key',
      'Sol lends you the launch key in the hangar during minutes 1–3. Ask for it each loop.',
    ],
    ['Seed vault', 'After the gardener arrives at minute 3, help her pack the living seed trays.'],
    ['Message from June', 'Someone aboard the tug is waiting for a reply at minute 5 or 6.'],
    [
      'Manual release',
      'With the garden fuse installed, pull the red lever on the bridge to cut the failing ring loose.',
    ],
    [
      'Loop origin',
      'The clock is a rescue beacon. Once the tug replies, take its answer to the Archive.',
    ],
    [
      'Home signal',
      'June is your future self. Send the reply backward from the Archive during the last minute.',
    ],
  ];
  const endings = [
    [
      'Lifeboat',
      'Sol pilots the launch beneath the falling ring. The station disappears in a streak of white. You have a long trip home.',
    ],
    [
      'A tiny spring',
      'The launch is crowded with leaves. On the long coast to Earth, the first green shoot grows through a crack in the deck.',
    ],
    [
      'Freefall',
      'The outer ring drifts into the sunrise. For the first time in years the crew can hear the little station breathe.',
    ],
    [
      'The answering ship',
      'Eight blue lights appear in the dark. June has brought the mining tug. The last worker crosses as the clock falls silent.',
    ],
    [
      'Dear yesterday',
      'You send your own voice six minutes into the past. This time the crew recognizes it. The tug and station reach port together.',
    ],
  ];
  const start = () => ({
    time: 1,
    items: [],
    ending: -1,
    place: 0,
    line: 'The clock reads six minutes to impact. A familiar voice says, “Try again.”',
  });
  const has = (bits, id) => !!(bits & (1 << id));
  function options(a, notes, place) {
    if (a.ending >= 0 || a.time > 6 || !places[place]) return [];
    const t = a.time,
      got = (item) => a.items.includes(item);
    const actions = [];
    function offer(label, line, item = '', learn = [], ending = -1) {
      actions.push({
        label,
        line,
        item,
        learn,
        ending,
        code: String.fromCharCode(65 + place * 3 + actions.length),
      });
    }
    if (place === 0) {
      offer(
        'Read alarm',
        'Two suns rise three minutes apart. The second reflection in the garden can run a transmitter. A crack in the ring grows wider.',
        '',
        [0],
      );
      if (!got('Fuse'))
        offer(
          'Test release',
          'The lever is dead. An empty fuse socket bears the garden emblem.',
          '',
          [5],
        );
      else offer('Cut ring', 'You throw the lever. The workers strap in.', '', [], 2);
      if (got('Reply')) offer('Guide the tug', 'You beam the docking pattern to June.', '', [], 3);
      else
        offer(
          'Hail the tug',
          'Static. A woman hums the tune your mother taught you. The signal will return in the last two minutes.',
          '',
          [4],
        );
    }
    if (place === 1) {
      if (t === 3 && !got('Prism'))
        offer(
          'Charge prism',
          'A second sunrise floods the dome. Your prism glows blue. Take it to Relay.',
          'Prism',
          [0],
        );
      else
        offer(
          'Study sun',
          t < 3
            ? 'The prism is cold. Its second shadow is due in minute 3.'
            : 'The beam has moved off the mirror. It crossed at minute 3.',
          '',
          [0],
        );
      if (t >= 3 && !got('Seeds'))
        offer(
          'Pack seeds',
          'Nia helps you seal the seed trays. “If you launch, take these with you.”',
          'Seeds',
          [3],
        );
      else
        offer(
          'Read seed tags',
          'Nia will be here from minute 3 to prepare the trays. Her evacuation list starts with Sol in the hangar.',
          '',
          [3, 2],
        );
      if (!got('Fuse'))
        offer(
          'Take fuse',
          'Nia left a spare fuse beside the pumps. It fits the release socket on the bridge.',
          'Fuse',
          [5],
        );
    }
    if (place === 2) {
      if (!got('Beam') && got('Prism') && has(notes, 1))
        offer(
          'Send on 8',
          'The prism empties into the transmitter. A tug answers with a rising tone. Listen here at minute 5 or 6.',
          'Beam',
          [4],
        );
      else
        offer(
          'Tune radio',
          !got('Prism')
            ? 'No power. The garden prism catches a beam at minute 3.'
            : !has(notes, 1)
              ? 'Power is good. Look in the archive for the miners’ frequency.'
              : 'Channel 8 is transmitting. Listen in the final two minutes.',
          '',
          [0],
        );
      if (got('Beam') && t >= 5 && !got('Reply'))
        offer(
          'Answer June',
          '“It’s me, June. Send docking instructions from the bridge. Or take my reply to the archive. You know why.”',
          'Reply',
          [4, 6],
        );
      else
        offer(
          'Listen',
          t < 5
            ? 'The receiver display predicts a return signal after minute 4.'
            : 'An empty carrier. Send a beam on the miners’ channel first.',
          '',
          [4],
        );
      offer(
        'Trace cable',
        'The cable winds through a door marked ARCHIVE. Behind it a second clock ticks backward.',
        '',
        [6],
      );
    }
    if (place === 3) {
      if (t <= 3 && !got('Key'))
        offer(
          'Ask Sol',
          'Sol slides you a launch key. “Nia is still packing the seed trays. Can we wait for her?”',
          'Key',
          [2, 3],
        );
      else
        offer(
          'Check locker',
          got('Key')
            ? 'The launch key is already in your hand.'
            : 'Empty. Sol left the hangar at the end of minute 3.',
          '',
          [2],
        );
      if (got('Key'))
        offer(
          'Launch',
          got('Seeds')
            ? 'You strap down the trays. Nia closes the hatch.'
            : 'You turn the key and leave the stricken ring.',
          '',
          [],
          got('Seeds') ? 1 : 0,
        );
      else
        offer(
          'Check launch',
          'The launch needs a key. Sol works the early shift in this hangar, minutes 1 through 3.',
          '',
          [2],
        );
      offer(
        'Inspect tug map',
        'The tug runs between the mines and the ring. Its old radio channel is in the Archive.',
        '',
        [4],
      );
    }
    if (place === 4) {
      offer(
        'Read manifest',
        'The miners’ register lists channel 8. A handwritten note in the margin says, “Don’t forget the second sunrise.”',
        '',
        [1, 0],
      );
      if (got('Reply') && has(notes, 7) && t === 6)
        offer('Send backward', 'You read June’s words into the clock.', '', [], 4);
      else if (got('Reply'))
        offer(
          'Decode reply',
          'The voiceprint matches your own. June is you, six minutes older. On your next loop bring her reply back here in minute 6.',
          '',
          [7],
        );
      else
        offer(
          'Study clock',
          'This is no clock. It sends a rescue call back through time. There is a slot for the tug’s recorded answer.',
          '',
          [6],
        );
      offer(
        'Read repair log',
        'A spare garden fuse powers the manual release. The bridge can jettison the damaged ring.',
        '',
        [5],
      );
    }
    return actions;
  }
  function apply(a, notes, code) {
    const place = Math.floor((code.charCodeAt(0) - 65) / 3);
    const act = options(a, notes, place).find((v) => v.code === code);
    if (!act) return null;
    return {
      a: {
        time: a.time + 1,
        place,
        line: act.line,
        items: act.item ? [...a.items, act.item] : a.items,
        ending: act.ending,
      },
      notes: act.learn.reduce((b, i) => b | (1 << i), notes),
      label: act.label,
    };
  }
  function replay(log, notes, context = []) {
    let a = start(),
      history = [];
    for (const code of log) {
      const r = apply(a, context[history.length] ?? notes, code);
      if (!r) break;
      notes = r.notes;
      a = r.a;
      history.push(r.label);
    }
    return { a, notes, history };
  }
  function orbit(u) {
    const { s, canvas, button, stage, el, metrics, score, say, guide, hotkeys, loop } = u;
    const { c, point, line, dot, rect, text, bg } = canvas(
      'Station map. Select a module to preview its actions. Choosing an action advances the clock by one minute.',
      720,
      304,
    );
    const paper = '#ffeed0',
      gold = '#ffda81',
      ink = '#121a30',
      mint = '#99f5c3';
    const story = el('div', stage),
      tray = el('div', stage),
      inventory = el('div', stage);
    Object.assign(story.style, {
      maxWidth: '680px',
      margin: 'auto',
      padding: '10px 12px',
      fontSize: '15px',
      lineHeight: '1.44',
      background: '#222740',
      color: paper,
    });
    Object.assign(tray.style, {
      display: 'flex',
      justifyContent: 'center',
      gap: '6px',
      flexWrap: 'wrap',
      padding: '9px 3px',
    });
    Object.assign(inventory.style, {
      textAlign: 'center',
      fontSize: '14px',
      color: mint,
      padding: '5px',
    });
    const actions = [0, 1, 2].map((i) => button('', () => act(i), tray, 'primary'));
    const left = button('‹ Module', () => browse(-1)),
      right = button('Module ›', () => browse(1)),
      journal = button('Journal', () => mode(1)),
      album = button('Endings', () => mode(2)),
      rewind = button('Rewind', back),
      reset = button('New loop', again);
    let a,
      history,
      selection,
      book = 0,
      entry = 0,
      confirm = false,
      time = 0;
    const memory = () => s.notes,
      finished = () => a.ending !== -1 || a.time > 6;
    const list = () => (book === 1 ? discoveries : endings);
    const known = (i) => has(book === 1 ? s.notes : s.found, i);
    const total = (bits) => bits.toString(2).split('1').length - 1;
    function load() {
      const r = replay(s.log, s.base, s.context);
      history = r.history;
      a = r.a;
      s.log = s.log.slice(0, history.length);
      s.context.length = history.length;
      s.notes |= r.notes;
      if (a.ending >= 0) s.found |= 1 << a.ending;
      selection = a.place;
      book = 0;
      update();
    }
    function select(i) {
      if (book) {
        if (i < list().length) entry = i;
      } else if (i < 5 && !finished()) selection = i;
      update();
    }
    function browse(d) {
      const n = book ? list().length : 5;
      select(((book ? entry : selection) + d + n) % n);
    }
    function mode(n) {
      book = book === n ? 0 : n;
      entry = book
        ? Math.max(
            0,
            list().findIndex((_, i) => known(i)),
          )
        : 0;
      update();
    }
    function act(i) {
      if (book || finished()) return;
      const action = options(a, memory(), selection)[i];
      if (!action) return;
      const r = apply(a, s.notes, action.code);
      // Save the context needed to replay this minute, even if a later discovery
      // changes the meaning of a button in an earlier loop.
      s.context.push(s.notes);
      s.log += action.code;
      s.notes = r.notes;
      a = r.a;
      history.push(r.label);
      if (a.ending >= 0) s.found |= 1 << a.ending;
      update(1);
    }
    function back() {
      if (!s.log) return;
      s.context.pop();
      s.log = s.log.slice(0, -1);
      load();
    }
    function again() {
      if (!finished() && s.log && !confirm) {
        update(0, true);
        return;
      }
      if (!s.log) return;
      s.context = [];
      s.log = '';
      s.base = s.notes;
      s.loop = Math.min(99999, s.loop + 1);
      load();
    }
    function update(action = 0, ask = false) {
      confirm = ask;
      metrics(
        ['Loop', s.loop],
        ['Minute', Math.min(a.time, 6) + '/6'],
        ['Notes', total(s.notes) + '/8'],
        ['Endings', total(s.found) + '/5'],
      );
      const choices = options(a, s.notes, selection);
      actions.forEach((b, i) => {
        b.hidden = !!book || !choices[i];
        b.textContent = choices[i] ? ['A', 'S', 'D'][i] + ' · ' + choices[i].label : '';
      });
      journal.textContent = book === 1 ? 'Back' : 'Journal';
      album.textContent = book === 2 ? 'Back' : 'Endings';
      rewind.disabled = !s.log;
      reset.disabled = !s.log;
      reset.textContent = ask ? 'Confirm loop' : 'New loop';
      left.disabled = right.disabled = !book && finished();
      left.textContent = book ? '‹ Entry' : '‹ Module';
      right.textContent = book ? 'Entry ›' : 'Module ›';
      story.textContent = book
        ? known(entry)
          ? list()[entry].join(' · ')
          : book === 1
            ? 'Undiscovered. ' +
              [
                'Read the alarm.',
                'Check the miners’ records.',
                'Find Sol before minute 4.',
                'Visit the garden.',
                'Listen at Relay.',
                'Check the bridge lever.',
                'Study the second clock.',
                'Take June’s reply to the clock.',
              ][entry]
            : [
                'Find a way off the station.',
                'Bring a living passenger.',
                'Save the station by losing a part.',
                'Bring the tug home.',
                'Complete the time loop.',
              ][entry]
        : a.ending >= 0
          ? endings[a.ending].join(' · ')
          : a.line;
      inventory.textContent = book
        ? 'Entry ' +
          (entry + 1) +
          ' / ' +
          list().length +
          ' · ' +
          (known(entry) ? 'Recorded' : 'Unknown')
        : 'Carrying · ' + (a.items.join(' · ') || 'Nothing');
      say(
        ask
          ? 'Start over with your notes and endings? Press Confirm loop.'
          : book
            ? 'Browse with the arrows. Your clock is stopped.'
            : a.ending >= 0
              ? 'Ending recorded. Rewind to explore another choice or start a new loop.'
              : a.time > 6
                ? 'Impact. The last message survives. Start a new loop with your notes or rewind a minute.'
                : !s.log
                  ? 'Choose a module and an action. Every action spends one minute. Reading your journal is free.'
                  : 'Last action · ' +
                    history.at(-1) +
                    ' · ' +
                    (7 - a.time) +
                    ' min left. Explore freely before acting.',
      );
      score(total(s.found), action);
      draw();
    }
    const X = (i) => 72 + 144 * i;
    function draw() {
      bg(ink);
      dot(619, 311, 237, '#344e81');
      dot(630, 322, 225, '#21506b');
      for (let j = 0; j < 7; j++) dot(616 + Math.cos(j) * 134, 297 + Math.sin(j) * 128, 51, '#376f78');
      dot(78, 77, 39, '#ed9e60');
      dot(78, 77, 30, gold);
      if (a.time >= 3) {
        dot(136, 61, 19, '#ec8379');
        dot(136, 61, 14, paper);
      }
      const pulse = Math.sin(time * 2) * 3;
      for (let i = 0; i < 6; i++) {
        const x = 234 + i * 48;
        rect(x, 25, 41, 13, i < a.time - 1 ? '#51435e' : i === a.time - 1 ? gold : mint);
      }
      if (book) {
        const data = list();
        for (let i = 0; i < data.length; i++) {
          const x = 360 + (i - (data.length - 1) / 2) * 78;
          if (i === entry) rect(x - 35, 99, 70, 85, gold);
          rect(x - 31, 103, 62, 77, known(i) ? '#275c61' : '#343550');
          text(i + 1, x, 127, 24, paper);
          text(known(i) ? '✓' : '?', x, 157, 24, known(i) ? mint : paper);
        }
        rect(0, 217, 720, 65, ink);
        text(book === 1 ? 'FLIGHT JOURNAL' : 'POSSIBLE FUTURES', 360, 250, 26, gold);
        return;
      }
      rect(59, 136, 603, 25, '#798aa9');
      rect(59, 141, 603, 8, paper);
      for (let i = 0; i < 5; i++) {
        const x = X(i),
          y = 146 + Math.sin(time + i) * 1.6,
          col = colors[i];
        if (i === selection) dot(x, y, 59 + pulse, gold);
        dot(x, y, 54, ink);
        dot(x, y, 47, col);
        dot(x, y, 39, '#263755');
        if (i === 0) {
          rect(x - 27, y - 17, 54, 28, sky());
          rect(x - 18, y + 14, 36, 5, paper);
          line(x, y + 12, x, y + 21, paper, 4);
        }
        if (i === 1)
          for (const d of [-1, 1]) {
            line(x, y + 22, x + d * 16, y - 19, mint, 4);
            dot(x + 16 * d, y - 15, 10, mint);
            dot(x + d * 5, y - 5, 9, mint);
          }
        if (i === 2) {
          line(x, y + 18, x + 14, y - 17, paper, 5);
          line(x - 18, y - 16, x + 22, y + 11, col, 9);
          dot(x + 13, y - 19, 6, gold);
        }
        if (i === 3) {
          rect(x - 11, y - 21, 22, 42, paper);
          dot(x, y - 17, 11, paper);
          dot(x, y - 12, 6, ink);
          for (const d of [-1, 1]) line(x, y - 8, x + d * 23, y + 21, col, 8);
          rect(x - 6, y + 20, 12, 7 + pulse, gold);
        }
        if (i === 4) {
          dot(x, y, 27, paper);
          dot(x, y, 22, ink);
          line(x, y, x - 14, y - 6, col, 4);
          line(x, y, x, y - 18, col, 4);
        }
        rect(x - 67, 213, 134, 36, ink);
        text(i + 1 + ' ' + places[i], x, 232, 22, i === selection ? gold : paper);
      }
      rect(0, 260, 720, 44, '#232a48');
      text(
        a.ending >= 0
          ? 'ENDING ' + (a.ending + 1) + ' / 5'
          : a.time > 6
            ? 'SIGNAL LOST'
            : places[selection].toUpperCase() + '   ·   MINUTE ' + a.time,
        360,
        282,
        23,
        gold,
      );
    }
    function sky() {
      return a.time >= 3 ? gold : colors[0];
    }
    c.onpointerdown = (e) => {
      const [x, y] = point(e);
      if (book) {
        const i = Math.round((x - 360) / 78 + (list().length - 1) / 2);
        if (i >= 0 && y >= 90 && y < 200) select(i);
      } else if (x >= 0 && x < 720 && y >= 79 && y <= 255) select(Math.floor(x / 144));
    };
    hotkeys({
      ...Object.fromEntries(Array.from({ length: 8 }, (_, i) => [i + 1, () => select(i)])),
      ArrowLeft: () => browse(-1),
      ArrowRight: () => browse(1),
      a: () => act(0),
      s: () => act(1),
      d: () => act(2),
      z: back,
      j: () => mode(1),
      v: () => mode(2),
      r: again,
    });
    guide(
      'Explore the five modules with 1–5, then choose A, S or D. Each decision takes one minute. You have six before impact. J opens your journal and V browses endings. Rewind with Z to undo one minute. R starts another loop. Knowledge and endings persist, physical items reset. Time only advances when you act.',
    );
    load();
    loop((dt) => {
      time += dt;
      draw();
    });
  }
  if (typeof module !== 'undefined')
    module.exports = { orbit, start, apply, options, replay, endings, discoveries };
  else root.Cabinets.games.orbit = orbit;
})(globalThis);
