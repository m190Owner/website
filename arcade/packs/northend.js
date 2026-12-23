(function (root) {
  'use strict';
  const episodes = [
    [
      'Platform',
      'One ghost train',
      'An empty station',
      'TRAIN SEVEN JUST ARRIVED',
      'NO TRACKS REACH HERE',
      'At 11:03 two people called the same number. Both said they were at North End.',
    ],
    [
      'Ticket',
      'The destination',
      'The date',
      'MY TICKET SAYS NORTH END',
      'HER STAMP READS NEXT YEAR',
      'The station had been closed for eleven months. A ticket clattered into the tray.',
    ],
    [
      'Cold snap',
      'Weather outside',
      'Weather on board',
      'SNOW COVERS THE OLD CLOCK',
      'HOT SUN FILLS OUR CARRIAGE',
      'A few seconds of January snow fell out of the receiver. Then came the smell of cut grass.',
    ],
    [
      'Station cat',
      'The cat on the bench',
      'The cat on the train',
      'A GREY CAT IS ASLEEP',
      'THAT SAME CAT LOOKS OLDER',
      'Both cats wore a red collar with my number written on it.',
    ],
    [
      'Clock hands',
      'The station clock',
      'A pocket watch',
      'OUR BIG CLOCK RUNS BACKWARDS',
      'MY LITTLE WATCH KEEPS STOPPING',
      'The station clock stopped at 11:03. My watch advanced eleven minutes.',
    ],
    [
      'Voices',
      'Who owns the radio',
      'A family resemblance',
      'MY MOTHER BUILT THIS RADIO',
      'YOUR VOICE SOUNDS LIKE HERS',
      'I reached under the desk and found a faded note in my handwriting.',
    ],
    [
      'Paper',
      'Instructions for the driver',
      'What to avoid',
      'KEEP THE TRAIN DOORS SHUT',
      'NEVER LET THE TWO CATS MEET',
      'The note ended with a smudge. There were tiny paw prints on the other side.',
    ],
    [
      'Freight',
      'A sound beneath the seats',
      'The parcel label',
      'SOMETHING TICKS UNDER MY SEAT',
      'THE BOX IS ADDRESSED TO YOU',
      'Parcel 7 was warm to the touch. Inside was a reel of blank tape.',
    ],
    [
      'Playback',
      'Finding the sound',
      'Taking a message',
      'TURN THE TAPE OVER ONCE',
      'WRITE DOWN THE LAST THREE WORDS',
      'I flipped the reel. A woman was counting down to a signal.',
    ],
    [
      'The warning',
      'The first instruction',
      'The other instruction',
      'LET THE DRIVER HEAR THIS',
      'LEAVE THE RED LEVER ALONE',
      'Over the hiss, three words came through. “Send the summer.”',
    ],
    [
      'Points',
      'Choosing a track',
      'A second clue',
      'BLUE ROUTES THE TRAIN HOME',
      'RED BRINGS THE STATION ABOARD',
      'A blue lever was hidden behind the timetable. It was covered in frost.',
    ],
    [
      'Conductor',
      'The key holder',
      'Where to look',
      'THE CAT CARRIES A KEY',
      'LOOK UNDER ITS RED COLLAR',
      'The sleeping cat opened one eye and stretched its neck.',
    ],
    [
      'Turn',
      'How to unlock it',
      'When to stop',
      'TURN THE KEY TOWARD MIDNIGHT',
      'STOP WHEN THE CLOCK CHIMES TWICE',
      'Two bells rang. The platform lights came on for the first time in a year.',
    ],
    [
      'Last call',
      'The promise',
      'What to keep',
      'TELL MY DAUGHTER I AM SAFE',
      'SAVE ONE TICKET FOR NEXT SUMMER',
      'I recognized the passenger at last. My mother waved at me through two windows, a year apart.',
    ],
    [
      'Return',
      'Bring the train back',
      'Protect the station',
      'PULL BLUE AFTER TWO BELLS',
      'KEEP BOTH CATS ON SEPARATE SIDES',
      'Two bells. The rails hummed under my feet. One lever would bring the train home.',
    ],
  ];
  function tape([title, a, b, lineA, lineB, story], i) {
    const lines = [lineA.split(' '), lineB.split(' ')],
      left = lines.map((a) => a.slice()),
      feed = [],
      route = [];
    let seed = 19 + 41 * i;
    while (left[0].length + left[1].length) {
      seed = (seed * 16807) % 2147483647;
      let side = seed % 2;
      if (route.length > 1 && route.at(-1) === side && route.at(-2) === side) side = 1 - side;
      if (!left[side].length) side = 1 - side;
      route.push(side);
      feed.push(left[side].shift());
    }
    return { title, clues: [a, b], lines, story, feed };
  }
  const calls = episodes.map(tape);
  function decode(f, log) {
    const words = [[], []];
    let count = 0;
    for (const s of log) {
      if ((s !== 0 && s !== 1) || count >= f.feed.length || words[s].length >= f.lines[s].length) break;
      words[s].push(f.feed[count++]);
    }
    const complete = count === f.feed.length;
    const wrong = words.map((row, k) => row.findIndex((v, i) => v !== f.lines[k][i]));
    return { words, count, complete, wrong, done: complete && wrong.every((i) => i < 0) };
  }
  // Repeated words can be sent to either channel if the rest still fits.
  function solve(f, log = []) {
    const r = decode(f, log);
    if (r.count !== log.length || r.wrong.some((i) => i >= 0)) return null;
    function follow(i, j) {
      if (i + j === f.feed.length) return [];
      for (let k = 0; k < 2; k++) {
        if (f.feed[i + j] !== f.lines[k][k ? j : i]) continue;
        const path = follow(i + Number(!k), j + k);
        if (path) return [k, ...path];
      }
      return null;
    }
    return follow(r.words[0].length, r.words[1].length);
  }
  const endings = [
    [
      'Blue · Summer',
      'I pulled blue. The train rolled away. The cat settled on the warm ticket. Next June, a woman with my eyes stepped off the first train to North End and asked me why I was crying.',
    ],
    [
      'Red · Transit',
      'The whole station lurched. We passed through a year of seasons before breakfast. Mother and I run the ticket desk on opposite shifts now. The two cats take turns sleeping on the radio.',
    ],
    [
      'Wait · Repeat',
      'I let both levers freeze. At 11:03 the telephone rang. This time I was the passenger, trying to tell a stranger how to bring me home. I put my voice on the tape.',
    ],
  ];
  function northend(u) {
    const { s, canvas, button, metrics, guide, say, score, hotkeys, loop } = u;
    const { c, rect, dot, line, text, point, ctx } = canvas(
      'Restore the North End radio calls',
      840,
      474,
    );
    const ink = '#141727',
      white = '#ffeac3',
      gold = '#ffcd67',
      colors = ['#7adcec', '#ff9c95'];
    const log = () => s.logs[s.page],
      count = () => s.heard.reduce((n, m) => n + m, 0);
    let f,
      r,
      tip = '',
      final = -1,
      phase = 0;
    function words(str, x, y, limit, size, col) {
      let line = '';
      for (const word of str.split(' ')) {
        if (line.length + word.length >= limit) {
          text(line, x, y, size, col, 'left');
          line = '';
          y += size + 9;
        }
        line += (line ? ' ' : '') + word;
      }
      text(line, x, y, size, col, 'left');
    }
    function station() {
      const g = ctx.createLinearGradient(0, 0, 0, 104);
      g.addColorStop(0, '#292445');
      g.addColorStop(1, '#db7870');
      rect(0, 0, 840, 110, g);
      dot(728, 43, 28, white);
      for (let i = 0; i < 64; i++) dot((i * 127) % 838, (i * 83) % 90, 1.6, '#fff4cd9c');
      for (let i = 0; i < 5; i++) {
        rect(336 + i * 70, 39, 6, 69, ink);
        rect(319 + i * 70, 30, 39, 11, ink);
        rect(322 + i * 70, 40, 33, 5, gold);
      }
      for (let i = 0; i < 4; i++) {
        const x = ((i * 98 + 475 + Math.floor(phase * 2)) % 1232) - 100;
        rect(x, 61, 95, 38, ink);
        rect(x + 3, 89, 89, 4, colors[0]);
        for (let j = 0; j < 5; j++) rect(x + 6 + j * 17, 67, 13, 14, (j + i) % 3 ? gold : '#784251');
      }
      rect(0, 99, 840, 11, ink);
      rect(14, 11, 275, 76, ink);
      text('NORTH END', 151, 36, 29, white);
      text(final >= 0 ? 'LAST SIGNAL' : f.title, 151, 67, 21, gold);
    }
    function draw() {
      rect(0, 0, 840, 474, ink);
      station();
      if (final >= 0) {
        text(endings[final][0], 420, 157, 32, colors[final % 2]);
        words(endings[final][1], 50, 225, 48, 25, white);
        text('Endings ' + s.ends.reduce((a, b) => a + b, 0) + ' / 3', 420, 426, 25, gold);
        return;
      }
      for (let k = 0; k < 2; k++) {
        const y = 118 + k * 128;
        rect(12, y, 816, 118, '#272941');
        rect(12, y, 69, 118, colors[k]);
        text(k ? 'B' : 'A', 46, y + 57, 37, ink);
        text(f.clues[k], 101, y + 26, 26, colors[k], 'left');
        text(r.words[k].length + ' / ' + f.lines[k].length, 782, y + 26, 23, colors[k], 'right');
        const row = f.lines[k].map((v, i) => r.words[k][i] || '·'.repeat(v.length)).join(' ');
        text(row, 101, y + 76, Math.min(30, Math.floor(1140 / row.length)), white, 'left');
      }
      if (r.done) {
        rect(12, 377, 816, 86, '#3c3243');
        words(f.story, 29, 397, 59, 21, white);
        return;
      }
      for (let i = 0; i < f.feed.length; i++) {
        const x = 12 + (i % 6) * 137,
          y = 377 + Math.floor(i / 6) * 46;
        rect(x, y, 132, 41, i === r.count ? gold : i < r.count ? '#212538' : '#3c3652');
        text(
          f.feed[i],
          x + 66,
          y + 22,
          Math.min(25, Math.floor(203 / f.feed[i].length)),
          i === r.count ? ink : i < r.count ? colors[log()[i]] : white,
        );
      }
    }
    function show(actions = 0) {
      r = decode(f, log());
      if (r.done) s.heard[s.page] = 1;
      const end = final >= 0;
      route.forEach(
        (b, k) => (b.disabled = end || r.complete || r.words[k].length === f.lines[k].length),
      );
      undo.disabled = retry.disabled = end || !log().length;
      hint.disabled = end || r.done;
      restore.disabled = end || r.done || !s.heard[s.page];
      levers.forEach((b) => (b.hidden = count() !== calls.length));
      back.hidden = !end;
      metrics(
        ['Call', s.page + 1 + '/15'],
        ['Words', r.count + '/' + f.feed.length],
        ['Restored', count() + '/15'],
        ['Endings', s.ends.reduce((n, v) => n + v, 0) + '/3'],
      );
      const msg = end
        ? endings[final][1]
        : r.done
          ? count() === calls.length
            ? f.story + ' All calls restored. Pull blue, pull red, or wait.'
            : f.story + ' N for next call.'
          : tip ||
            (r.complete
              ? 'The voices are crossed. H finds the earliest wrong word. U rewinds.'
              : 'Route ' + f.feed[r.count] + ' to A or B. Each dot stands for one missing letter.');
      say(msg);
      c.setAttribute(
        'aria-label',
        end
          ? msg
          : [
              f.title,
              ...r.words.map(
                (row, i) =>
                  f.clues[i] +
                  '. ' +
                  row.join(' ') +
                  '. Lengths ' +
                  f.lines[i].map((v) => v.length).join(' '),
              ),
              r.complete ? 'Queue empty' : 'Queue ' + f.feed.slice(r.count).join(' '),
              msg,
            ].join('. '),
      );
      draw();
      score(count() + s.ends.reduce((a, b) => a + b, 0), actions);
    }
    function push(k) {
      if (route[k].disabled) return;
      tip = '';
      log().push(k);
      show(1);
    }
    const route = ['A · Blue', 'B · Coral'].map((v, k) => button(v, () => push(k)));
    const undo = button('Rewind', () => {
      log().pop();
      tip = '';
      show();
    });
    const retry = button('Retry', () => {
      log().length = 0;
      tip = '';
      show();
    });
    const hint = button('Hint', () => {
      const next = solve(f, log());
      if (next) tip = 'Send ' + f.feed[r.count] + ' to ' + (next[0] ? 'B' : 'A') + '.';
      else {
        let i = r.count - 1;
        while (i && !solve(f, log().slice(0, i))) i--;
        tip =
          'Rewind ' +
          (r.count - i) +
          (r.count - i === 1 ? ' word. The first mix-up is ' : ' words. The first mix-up is ') +
          f.feed[i] +
          ' at position ' +
          (i + 1) +
          '.';
      }
      show();
    });
    const restore = button('Read again', () => {
      s.logs[s.page] = solve(f);
      show();
    });
    button('Previous', () => open(-1));
    button('Next call', () => open(1));
    const levers = ['Pull blue', 'Pull red', 'Wait'].map((name, k) =>
      button(name, () => {
        if (count() !== calls.length) return;
        final = k;
        s.ends[k] = 1;
        show(1);
      }),
    );
    const back = button('Back to radio', () => open(0));
    function open(d) {
      s.page = (s.page + d + 15) % 15;
      f = calls[s.page];
      log().length = decode(f, log()).count;
      tip = '';
      final = -1;
      show();
    }
    c.onpointerdown = (e) => {
      const [, y] = point(e);
      if (final >= 0) {
        back.click();
        return;
      }
      if (y >= 118 && y <= 364) push(y < 246 ? 0 : 1);
      else if (r.done && y >= 377) open(1);
    };
    hotkeys({
      a: () => push(0),
      b: () => push(1),
      ArrowUp: () => push(0),
      ArrowDown: () => push(1),
      u: () => undo.click(),
      Backspace: () => undo.click(),
      h: () => hint.click(),
      r: () => retry.click(),
      v: () => restore.click(),
      j: () => open(-1),
      n: () => open(1),
      1: () => levers[0].click(),
      2: () => levers[1].click(),
      3: () => levers[2].click(),
      Escape: () => back.click(),
    });
    loop((dt) => {
      phase = (phase + dt * 22) % 616;
      station();
    });
    guide(
      'Two radio messages arrived together. Read the queue left to right, top row first. Route each gold word to one of the two clues with A/B, ↑/↓ or a tap. Keep each sentence in order. Dots show word lengths. U rewinds and H helps find a mix-up. R retries, V restores a solved call and J/N change calls. Recover all fifteen to choose the station’s fate. Try all three endings with 1–3.',
    );
    open(0);
  }
  if (typeof module !== 'undefined') module.exports = { northend, calls, solve, decode, endings };
  else root.Cabinets.games.northend = northend;
})(globalThis);
