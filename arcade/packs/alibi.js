(function (root) {
  'use strict';
  // Every witness gives two statements. Both stand or both fall.
  // A single suspect took the object. Lying is independent of guilt.
  const scenes = [
    [
      'The lantern',
      'A signal lamp vanished just before the ferry sailed.',
      'Jetty',
      'The keeper found a little boat made from the missing lamp.',
    ],
    [
      'The invitation',
      'Someone lifted a single silver ticket at the masked ball.',
      'Ballroom',
      'The ticket admitted a stray cat in a velvet mask.',
    ],
    [
      'The pearl',
      'An oyster won first prize. Its pearl went missing during the toast.',
      'Quay',
      'The pearl was mounted in a tiny crown for the oyster.',
    ],
    [
      'The baton',
      'The orchestra is tuning. The conductor is searching an empty case.',
      'Opera',
      'A retired conductor was teaching the sparrows to sing.',
    ],
    [
      'The lens',
      'The last storm cleared. Someone removed the telescope lens.',
      'Dome',
      'The glass focused moonlight onto a page of invisible ink.',
    ],
    [
      'The bell',
      'Someone silenced the bell on the last milk wagon.',
      'Market',
      'A calf was sleeping through its first thunderstorm.',
    ],
    [
      'The queen',
      'One ivory queen is missing from the championship table.',
      'Club',
      'The queen was at the jeweller for a long overdue crown repair.',
    ],
    [
      'The letter',
      'A postcard from a sunken town disappeared from the sorting tray.',
      'Post',
      'The message on its back mapped a path at low tide.',
    ],
    [
      'The seed',
      'The last seed of the midnight lily is gone from the vault.',
      'Glasshouse',
      'A single black flower opened in the old station clock.',
    ],
    [
      'The negative',
      'A photograph of the first airship vanished from a locked gallery.',
      'Gallery',
      'In the darkroom a second airship appeared in the clouds.',
    ],
    [
      'The compass',
      'Something is missing from the polar explorer’s coat.',
      'Depot',
      'Its needle pointed straight at a meteorite beneath the ice.',
    ],
    [
      'The encore',
      'The last roll of a mechanical piano is gone. The show starts at nine.',
      'Cabaret',
      'The roll came back with a new ending and a handwritten dedication.',
    ],
  ];
  const names = ['Ada', 'Bo', 'Cy', 'Dee', 'Eli'];
  // Statements encode person, polarity and subject, for example B = Bo stole it, b = Bo did not.
  // Digits in 0..4 assert honesty, 5..9 assert a lie.
  function truth(ch, who, lies) {
    if (ch.length === 3) {
      const a = Number(ch[1]),
        b = Number(ch[2]);
      if (ch[0] === '?') return who === a || who === b;
      return (!!((lies >> a) & 1) === !!((lies >> b) & 1)) === (ch[0] === '=');
    }
    const digit = Number(ch);
    if (Number.isInteger(digit)) return !!((lies >> (digit % 5)) & 1) === digit >= 5;
    return (who === ch.toUpperCase().charCodeAt(0) - 65) === (ch === ch.toUpperCase());
  }
  function words(ch) {
    if (ch.length === 3) {
      const a = names[ch[1]],
        b = names[ch[2]];
      return ch[0] === '?'
        ? a + ' or ' + b + ' took it'
        : a + ' & ' + b + (ch[0] === '=' ? ' agree' : ' differ');
    }
    const d = Number(ch);
    if (Number.isInteger(d)) return names[d % 5] + (d >= 5 ? ' lies' : ' is honest');
    return (
      names[ch.toUpperCase().charCodeAt(0) - 65] + (ch === ch.toUpperCase() ? ' took it' : ' is clear')
    );
  }
  function check(l, who, lies) {
    const bad = l.lines.map((pair, i) =>
      [...pair].map((ch) => truth(ch, who, lies) === !!((lies >> i) & 1)),
    );
    const count = names.slice(0, l.lines.length).filter((_, i) => (lies >> i) & 1).length;
    return { bad, count, pass: count === l.liars && !bad.flat().some(Boolean) };
  }
  function solve(l) {
    const answers = [];
    for (let who = 0; who < l.lines.length; who++)
      for (let lies = 0; lies < 1 << l.lines.length; lies++)
        if (check(l, who, lies).pass) answers.push({ who, lies });
    return answers;
  }
  const cases = [
    {
      liars: 1,
      lines: [
        ['A', '6'],
        ['B', '5'],
        ['c', '5'],
      ],
    },
    {
      liars: 1,
      lines: [
        ['b', '6'],
        ['a', '5'],
        ['c', '0'],
      ],
    },
    {
      liars: 2,
      lines: [
        ['7', 'b'],
        ['c', '2'],
        ['5', 'A'],
      ],
    },
    {
      liars: 1,
      lines: [
        ['d', '2'],
        ['8', 'c'],
        ['6', 'a'],
        ['2', 'a'],
      ],
    },
    {
      liars: 2,
      lines: [
        ['!23', 'd'],
        ['D', '5'],
        ['=10', 'A'],
        ['c', '7'],
      ],
    },
    {
      liars: 1,
      lines: [
        ['C', '!12'],
        ['2', 'a'],
        ['!10', 'b'],
        ['5', 'a'],
      ],
    },
    {
      liars: 2,
      lines: [
        ['C', '=31'],
        ['5', '?03'],
        ['d', '!01'],
        ['?12', '0'],
      ],
    },
    {
      liars: 2,
      lines: [
        ['d', '!41'],
        ['?12', '9'],
        ['B', '=41'],
        ['?41', '4'],
        ['b', '!01'],
      ],
    },
    {
      liars: 3,
      lines: [
        ['B', '=31'],
        ['2', '?32'],
        ['=40', 'E'],
        ['4', '?30'],
        ['=12', 'c'],
      ],
    },
    {
      liars: 1,
      lines: [
        ['b', '=42'],
        ['?23', '!34'],
        ['d', '!30'],
        ['?14', '!21'],
        ['b', '!32'],
      ],
    },
    {
      liars: 3,
      lines: [
        ['=42', 'D'],
        ['?14', '!20'],
        ['=40', 'a'],
        ['?24', '!40'],
        ['!21', 'A'],
      ],
    },
    {
      liars: 2,
      lines: [
        ['?32', '=24'],
        ['?24', '!04'],
        ['=04', '?13'],
        ['!42', '?02'],
        ['?23', '!10'],
      ],
    },
  ];
  function replay(k, log) {
    const l = cases[k],
      n = l.lines.length;
    let who = -1,
      lies = 0,
      tries = 0,
      closed = false,
      report;
    for (const m of log) {
      if (closed) break;
      if (m < n) lies ^= 1 << m;
      else if (m >= 5 && m < 5 + n) who = m - 5;
      else if (m === 10 && who >= 0) {
        report = check(l, who, lies);
        if (report.count === l.liars) {
          tries++;
          closed = report.pass;
        }
        continue;
      }
      report = null;
    }
    return { who, lies, tries, closed, report };
  }
  function clue(k, t) {
    const l = cases[k],
      answer = solve(l)[0];
    for (let i = 0; i < l.lines.length; i++) {
      if (((t.lies ^ answer.lies) >> i) & 1)
        return (
          names[i] +
          ((answer.lies >> i) & 1 ? ' must be lying. ' : ' must be honest. ') +
          'Try applying that to both statements.'
        );
    }
    return (
      'The honesty marks fit. Look at what the ' +
      (l.liars === 1 ? 'liar says' : 'liars say') +
      ' about the missing item. ' +
      names[answer.who] +
      ' is the only possible taker.'
    );
  }
  function alibi(u) {
    const { s, say, score, metrics, button, hotkeys, canvas, guide } = u;
    const { rect, dot, line, c, point, text } = canvas(
      'Witness book. Tap a witness to switch honesty. Tap a gold suspect button on the right to accuse.',
      680,
      536,
    );
    const ink = '#211933',
      paper = '#ffe6b9',
      rose = '#ff8190',
      mint = '#8df3c5',
      gold = '#ffcc67';
    let t,
      l,
      focus = 0,
      top;
    const log = () => s.logs[s.page],
      scene = () => scenes[s.page];
    function mug(i, x, y) {
      const hair = ['#b94938', '#382742', '#d1ae62', '#5d3645', '#4b444d'][i];
      const face = ['#e59163', '#965944', '#ffcc91', '#c6815a', '#efbe8a'][i];
      dot(x, y, 27, ink);
      dot(x, y - 4, 23, hair);
      if (i === 0 || i === 3) for (const d of [-1, 1]) dot(x + d * 17, y - 16, 10, hair);
      rect(x - 17, y - 9, 34, 22, face);
      dot(x, y + 7, 16, face);
      for (const d of [-1, 1]) {
        if (i === 2 || i === 4) {
          dot(x + d * 9, y + 2, 8, ink);
          dot(x + d * 9, y + 2, 6, paper);
        }
        dot(x + 8 * d, y + 2, 3, ink);
      }
      line(x - 5, y + 12, x + 5, y + 12, ink, 2);
      if (i === 1 || i === 4) {
        rect(x - 18, y - 25, 36, 12, gold);
        rect(x - 25, y - 16, 50, 5, gold);
      }
    }
    function draw() {
      rect(0, 0, 680, 536, ink);
      rect(0, 0, 680, 56, '#453052');
      text(scene()[0], 18, 28, 29, paper, 'left');
      text(scene()[2], 660, 28, 24, gold, 'right');
      text('WITNESS', 91, 83, 21, mint);
      text('TESTIMONY', 360, 83, 21, paper);
      text('TAKER', 609, 83, 21, gold);
      l.lines.forEach((p, i) => {
        const y = top + i * 80,
          lie = (t.lies >> i) & 1,
          chosen = t.who === i;
        rect(9, y - 37, 662, 74, focus === i ? paper : '#57445d');
        rect(12, y - 34, 656, 68, '#32263f');
        mug(i, 48, y);
        text(i + 1 + ' ' + names[i], 86, y - 13, 23, paper, 'left');
        text(lie ? 'Liar' : 'Honest', 86, y + 15, 22, lie ? rose : mint, 'left');
        p.forEach((ch, j) => {
          const left = 199,
            bad = t.report?.bad[i][j],
            y0 = y - 16 + j * 32;
          const col = t.report ? (bad ? rose : mint) : paper;
          text(words(ch), left, y0, 24, col, 'left');
          if (t.report) text(bad ? '×' : '✓', 515, y0, 24, col);
        });
        rect(547, y - 27, 111, 54, chosen ? gold : '#5f4a52');
        text(chosen ? 'Picked' : names[i], 602, y, 22, chosen ? ink : paper);
      });
      text(
        t.closed
          ? 'CASE CLOSED'
          : t.report && !t.report.pass
            ? 'CHECK THE × MARKS'
            : l.liars + ' LIAR' + (l.liars > 1 ? 'S' : '') + '  /  ONE TAKER',
        340,
        516,
        22,
        t.closed ? mint : t.report ? rose : gold,
      );
    }
    function update(msg, action = 0) {
      t = replay(s.page, log());
      t.tries += s.offsets[s.page];
      const count = check(l, t.who, t.lies).count;
      if (t.closed) s.best[s.page] = Math.min(s.best[s.page] || Infinity, t.tries);
      metrics(
        ['Case', s.page + 1 + '/12'],
        ['Liars', count + '/' + l.liars],
        ['Filed', t.tries],
        ['Best', s.best[s.page] || '—'],
      );
      file.disabled = t.closed;
      say(
        msg ||
          (t.closed
            ? names[t.who] + ' took it. ' + scene()[3]
            : t.report
              ? t.report.count !== l.liars
                ? 'Check the number of liars before filing.'
                : 'The marked statements contradict your theory. Each liar must give two false statements.'
              : scene()[1]),
      );
      score(s.best.filter(Boolean).length, action);
      draw();
    }
    function start() {
      l = cases[s.page];
      focus = 0;
      top = 143 + (5 - l.lines.length) * 38;
      update();
    }
    function act(m) {
      if (t.closed) return;
      if (m === 10 && t.who < 0) return say('Pick the taker in the right column before filing.');
      if (m === 10 && check(l, t.who, t.lies).count !== l.liars)
        return say(
          'Mark exactly ' + l.liars + ' liar' + (l.liars === 1 ? '' : 's') + ' in the left column.',
        );
      if (log().length >= 240) {
        const core = names.flatMap((_, i) => ((t.lies >> i) & 1 ? [i] : []));
        if (t.who >= 0) core.push(5 + t.who);
        s.logs[s.page] = core;
        s.offsets[s.page] = Math.min(99999, t.tries);
      }
      log().push(m);
      update('', 1);
    }
    function select(i, accuse = false) {
      if (i >= l.lines.length || t.closed) return;
      focus = i;
      if (!accuse || t.who !== i) act(i + (accuse ? 5 : 0));
      else draw();
    }
    function hint() {
      if (!t.closed) say(clue(s.page, t));
    }
    const page = (d) => () => {
      s.page = (s.page + 12 + d) % 12;
      start();
    };
    const walk = (d) => () => {
      focus = (focus + l.lines.length + d) % l.lines.length;
      draw();
    };
    function restart() {
      s.logs[s.page] = [];
      s.offsets[s.page] = 0;
      start();
    }
    function undo() {
      log().pop();
      update();
    }
    const file = button('File theory', () => act(10));
    button('Hint', hint);
    button('Undo', undo);
    button('Reopen', restart);
    button('Previous', page(-1));
    button('Next case', page(1));
    hotkeys({
      ArrowUp: walk(-1),
      ArrowDown: walk(1),
      x: () => select(focus),
      a: () => select(focus, true),
      f: () => act(10),
      h: hint,
      z: undo,
      n: page(1),
      p: page(-1),
      ...Object.fromEntries(names.map((_, i) => [i + 1, () => select(i)])),
    });
    c.onpointerdown = (e) => {
      const [x, y] = point(e),
        i = Math.round((y - top) / 80);
      if (i >= 0 && i < l.lines.length) select(i, x >= 540);
    };
    guide(
      'One person took the object. Honest witnesses give two truths and liars give two lies. Anyone can be the taker. “Clear” means innocent. “Agree” means both are honest or both lie. “Differ” means only one lies. Tap a witness or press 1–5 to mark a liar. Tap the right column or use arrows and A to accuse. F files, Z undoes, N/P switch cases.',
    );
    start();
  }
  if (typeof module !== 'undefined')
    module.exports = { alibi, cases, check, truth, words, solve, replay };
  else root.Cabinets.games.alibi = alibi;
})(globalThis);
