(function (root) {
  'use strict';
  const pages = [
    [
      'home.htm',
      '★ HUSH BAY RADIO CLUB ★',
      [
        'Welcome, visitor 000042. It is August 2003 forever on our little piece of coast.',
        'Our student station stopped broadcasting the night the lighthouse went dark. The last show survives in four broken pieces. The club promised to play it again at the next meteor shower.',
        'RECOVERY NOTE • Choose a file from the menu. Look for the details that survived, then repair each part at the desk below.',
      ],
    ],
    [
      'guestbook',
      'Sign our guestbook!',
      [
        '21:04 • Finn • My photo of the ferry is back! The harbor master says I can come aboard next Saturday.',
        '22:15 • Jo • I fixed the image descriptions before the lights went out. Read the very first letter of each one, like we practiced. Album order, please!',
        '23:59 • Kit • Did anyone get a tape of the sky? I left my yellow raincoat in the studio.',
      ],
    ],
    [
      'photos/',
      'Summer album · 4 missing images',
      [
        '01 • Kites caught in the telephone wires.',
        '02 • Empty bottles from the beach clean.',
        '03 • Lights on the jetty, one by one.',
        '04 • Paper boats on their way to France.',
      ],
    ],
    [
      'studio.txt',
      'Patch panel · hand drawn by Jo',
      [
        'The recorder listened to four microphones. The tape got sliced by the power cut. To splice it, put the clips in the order the microphones came online.',
        'The pier was already live when the roof came on. The cabin came on immediately after the roof. The first microphone was in the tunnel.',
        'The lamp next to the last channel never went out.',
      ],
    ],
    [
      'radio.wav',
      'Night signal · two tracks',
      [
        'A second recording from the ferry! It started late. One track was recorded with its wires reversed.',
        'Line up all eight peaks with the studio track. Invert flips every height from high to low. Slide wraps the recording around the reel.',
      ],
    ],
    [
      'log.txt',
      'Station log · 12 August',
      [
        '22:17 • Scheduled outage. Town power off. Emergency battery starts automatically.',
        '22:18 • In the cabin, a yellow raincoat is hanging over the chair. The desk lamp is on.',
        '22:20 • A distress call comes in from the little ferry. Its radio can receive our station. Someone switches the transmitter over to the weather channel.',
        '22:29 • Ferry docked. Nine aboard, nobody hurt. The battery goes quiet.',
      ],
    ],
    [
      'staff/',
      'Webmaster credits',
      [
        'Finn • Field recorder. On the ferry all evening with the spare tape deck.',
        'Kit • Host. Keeps the cabin key on the zip of that big yellow coat.',
        'Jo • Website. At the observatory tonight for the meteor shower.',
      ],
    ],
  ];
  const stations = ['Roof', 'Pier', 'Cabin', 'Tunnel'];
  const target = [2, 6, 3, 1, 5, 4, 7, 2],
    tape = [6, 2, 5, 7, 3, 4, 1, 6].map((_, i, a) => a[(i + 3) % 8]);
  const signal = (s) =>
    tape.map((_, i) => {
      const a = tape[(i + s.offset) % 8];
      return s.invert ? 8 - a : a;
    });
  const answers = ['KELP', '3102', 'SYNC', '120'];
  const hints = [
    [
      'The guestbook explains how to read the missing photos.',
      'Read K, E and the next two initials in album order.',
    ],
    ['Read studio.txt. The roof and cabin must stay together.', 'Start with Tunnel, then Pier.'],
    [
      'The ferry peaks must match the studio heights. Invert first.',
      'Starting from zero, slide right three times after inverting.',
    ],
    [
      'Compare the station log with the credits. Who had the cabin key?',
      'Look for the yellow coat, the emergency power source and the boat in trouble.',
    ],
  ];
  function repair(s, value) {
    const n = s.fixed;
    if (n >= 4) return false;
    const correct = n === 2 ? signal(s).every((v, i) => v === target[i]) : value === answers[n];
    if (correct) {
      s.fixed++;
      s.entry = '';
      s.offset = 0;
      s.invert = false;
    } else s.mistakes++;
    return correct;
  }
  function archive(u) {
    const { stage, el, button, metrics, say, score, guide, s } = u;
    guide(
      'Explore the fictional club site. Use clues from its files to restore four fragments. Your work saves between visits. Try to finish with no incorrect repairs. Each hint has two levels. After the final broadcast you can replay the investigation.',
    );
    const site = el('div', stage, undefined, 'radio-site');
    el('div', site, '◉ HUSH BAY • LOCAL MIRROR • 12 AUG 2003', 'radio-title');
    const menu = el('div', site, undefined, 'radio-nav');
    const reader = el('div', site, undefined, 'radio-reader'),
      headline = el('h2', reader),
      copy = el('div', reader);
    const desk = el('div', site, undefined, 'radio-desk'),
      task = el('h3', desk),
      work = el('div', desk);
    const keys = el('div', desk, undefined, 'radio-nav');
    let file = [0, 3, 4, 5, 0][s.fixed],
      hint = 0;
    const nav = pages.map(([label], i) =>
      button(
        label,
        () => {
          file = i;
          read();
        },
        menu,
      ),
    );
    function read() {
      headline.textContent = pages[file][1];
      copy.replaceChildren();
      for (const paragraph of pages[file][2]) el('p', copy, paragraph);
      nav.forEach((b, i) => {
        b.hidden = i > Math.min(6, 2 + s.fixed + (s.fixed >= 3 ? 1 : 0));
        b.setAttribute('aria-pressed', file === i);
      });
      if (s.fixed === 4 && file === 0) {
        headline.textContent = 'On air again • 22:20';
        copy.replaceChildren();
        el(
          'p',
          copy,
          '“Little Star, this is Kit at Hush Bay. The lighthouse has no power. Steer for my voice. Jo has the observatory lamp pointed at the pier.”',
        );
        el(
          'p',
          copy,
          'A bell. Nine pairs of shoes on the boards. In the last second, Finn whispers into the recorder, “I got the sound of a falling star.”',
        );
        el('p', copy, '23:59 • Kit • Thanks for putting our voices back on the air.');
      }
    }
    const clue = button('Hint', () => {
      say(hints[s.fixed][Math.min(hint++, 1)]);
    });
    const clear = button('Clear entry', () => {
      s.entry = '';
      s.offset = 0;
      s.invert = false;
      render();
    });
    const fix = button(
      'Restore fragment',
      () => {
        if (repair(s, s.entry)) {
          hint = 0;
          file = [0, 3, 4, 5, 0][s.fixed];
          say(
            [
              '',
              'Album restored. The studio notes are online.',
              'Splice complete. A second tape appeared.',
              'Signal clear. Two last files recovered.',
              'Broadcast restored. Read the home page for the last transmission.',
            ][s.fixed],
          );
        } else
          say(
            [
              'That word does not fit the four captions.',
              'The tape skips. Check the order in the studio notes.',
              'The peaks still disagree. Match each column.',
              'One of the three details contradicts the log.',
            ][s.fixed],
          );
        render();
      },
      u.keys,
      'primary',
    );
    let audio;
    function play(values) {
      const Engine = window.AudioContext || window.webkitAudioContext;
      if (!Engine) {
        say('Audio unavailable. The numbered peaks show both tracks.');
        return;
      }
      audio ??= new Engine();
      audio.resume();
      if (play.busy > audio.currentTime) return;
      values.forEach((value, i) => {
        const osc = audio.createOscillator(),
          gain = audio.createGain(),
          at = audio.currentTime + i * 0.18;
        osc.frequency.value = 220 * 2 ** ([0, 0, 2, 4, 5, 7, 9, 12][value] / 12);
        gain.gain.setValueAtTime(0.0001, at);
        gain.gain.exponentialRampToValueAtTime(0.07, at + 0.012);
        gain.gain.exponentialRampToValueAtTime(0.0001, at + 0.21);
        osc.connect(gain);
        gain.connect(audio.destination);
        osc.start(at);
        osc.stop(at + 0.22);
      });
      play.busy = audio.currentTime + values.length * 0.18;
    }
    const replay = button('Investigate again', () => {
      Object.assign(s, root.Cabinets.start.archive());
      file = 0;
      hint = 0;
      say('A new copy of the archive.');
      render();
    });
    function render() {
      read();
      work.replaceChildren();
      keys.replaceChildren();
      const n = s.fixed;
      task.textContent = [
        '01 / Album · Enter the four-letter word',
        '02 / Splice · Select microphones in order',
        '03 / Sync · Match the green peaks to the white ones',
        '04 / Report · Identify the operator, power source and rescue',
        '04 / 04 · Transmission restored',
      ][n];
      clear.hidden = clue.hidden = fix.hidden = n === 4;
      replay.hidden = n !== 4;
      fix.disabled =
        n === 0
          ? s.entry.length !== 4
          : n === 1
            ? s.entry.length !== 4
            : n === 3
              ? s.entry.length !== 3
              : false;
      if (n === 0 || n === 1) {
        const opts = n === 0 ? [...'LEAFKOPR'] : stations;
        const selected = [...s.entry].map((v) => (n === 0 ? v : stations[Number(v)]));
        el('strong', work, selected.concat(Array(4 - selected.length).fill('___')).join(' · '));
        opts.forEach((v, i) => {
          const code = n === 0 ? v : String(i);
          button(
            v,
            () => {
              s.entry += code;
              render();
            },
            keys,
          ).disabled = s.entry.includes(code) || s.entry.length === 4;
        });
      }
      if (n === 2) {
        const wave = el('div', work, undefined, 'radio-wave');
        const samples = signal(s);
        button('▶ Studio', () => play(target), keys);
        button('▶ Ferry', () => play(samples), keys);
        target.forEach((v, i) => {
          const pair = el('span', wave);
          for (const height of [v, samples[i]]) el('i', pair).style.height = height * 10 + '%';
          pair.setAttribute('aria-label', 'Studio ' + v + ', ferry ' + samples[i]);
          el('small', pair, v + '/' + samples[i]);
        });
        for (const [label, d] of [
          ['← Slide', 1],
          ['Slide →', 7],
          ['Invert', 0],
        ])
          button(
            label,
            () => {
              if (d) s.offset = (s.offset + d) % 8;
              else s.invert = !s.invert;
              render();
            },
            keys,
          );
      }
      if (n === 3) {
        const lists = [
          ['Finn', 'Kit', 'Jo'],
          ['Mains', 'Generator', 'Battery'],
          ['Ferry', 'Train', 'Aircraft'],
        ];
        lists.forEach((list, k) => {
          const row = el('div', work, undefined, 'radio-nav');
          for (const [i, label] of list.entries()) {
            const b = button(
              label,
              () => {
                s.entry = s.entry.slice(0, k) + i + s.entry.slice(k + 1);
                render();
              },
              row,
            );
            b.setAttribute('aria-pressed', s.entry[k] === String(i));
            b.disabled = k > s.entry.length;
          }
        });
      }
      if (n === 4) button('▶ Station chime', () => play(target.concat([1, 3, 5, 7, 5, 3, 2, 1])), keys);
      if (n === 4)
        el(
          'strong',
          work,
          s.mistakes
            ? 'Recovered with ' + s.mistakes + ' failed repairs.'
            : 'Perfect recovery. No failed repairs.',
        );
      metrics(['Restored', n + ' / 4'], ['Misses', s.mistakes]);
      score(n);
    }
    say('Read the club files for clues.');
    render();
  }
  if (typeof module !== 'undefined') module.exports = { archive, repair, pages, signal, target };
  else root.Cabinets.games.archive = archive;
})(globalThis);
