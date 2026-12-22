(function (root) {
  'use strict';
  const names = ['Kick', 'Snare', 'Hat', 'Bell'],
    colors = ['#ff9169', '#ff87c7', '#6beddd', '#ffde79'];
  // Read the tape from the chosen offset. Negative settings play backwards.
  function voice(tape, setting) {
    const size = tape.length;
    const reverse = setting >= size;
    return Array.from(
      { length: size },
      (_, j) => +tape[((setting % size) + (reverse ? -j : j) + size) % size],
    );
  }
  function mix(tapes, settings) {
    const layers = tapes.map((t, i) => voice(t, settings[i]));
    return layers[0].map((_, i) => layers.reduce((n, v) => n + v[i], 0));
  }
  function rotate(tape, setting, delta) {
    const n = tape.length;
    return setting - (setting % n) + ((setting + delta + n) % n);
  }
  function flip(tape, setting) {
    return (setting + tape.length) % (2 * tape.length);
  }
  function cost(n, a, b) {
    const d = Math.abs((a % n) - (b % n));
    return Math.min(d, n - d) + Number(a < n !== b < n);
  }
  const tapes = [
    ['First light', ['10001000', '01000010'], [0, 1]],
    ['Rim shot', ['11001000', '11010000'], [2, 7]],
    ['After hours', ['10010100', '01001100'], [9, 5]],
    ['Cab fare', ['10010010', '01001100', '01010101'], [2, 11, 1]],
    ['Bodega', ['11010000', '10001100', '01110001'], [9, 6, 3]],
    ['Roundabout', ['101000100000', '000100100010', '010101010101'], [10, 14, 1]],
    ['Overpass', ['100101000100', '010000110100', '011001011010'], [2, 21, 11]],
    ['Third rail', ['110010010100', '010001101000', '101001010011', '001000010000'], [12, 9, 13, 2]],
    ['Night shift', ['100100011000', '110001001000', '001011001101', '001000001010'], [21, 10, 3, 14]],
    [
      'Turnstile',
      ['1001010010001001', '0010100010011010', '0110011100101010', '1000010001100000'],
      [14, 18, 2, 16],
    ],
    [
      'Roof party',
      ['1001010110010000', '1000010011000101', '0101100100110101', '0010100000010010'],
      [3, 15, 18, 20],
    ],
    [
      'Last train',
      ['1100001100100100', '1010001100000101', '0111010011010100', '0100010010000101'],
      [20, 11, 19, 15],
    ],
  ];
  const tracks = tapes.map(([name, rows, key]) => ({
    name,
    rows,
    key,
    n: rows[0].length,
    target: mix(rows, key),
  }));
  function matches(r, settings) {
    return mix(r.rows, settings).every((v, j) => v === r.target[j]);
  }
  function hint(r, settings) {
    // Search only prefixes whose summed beats still fit the requested mix.
    const choices = r.rows.map((t, i) =>
      Array.from({ length: 2 * r.n }, (_, k) => ({
        k,
        notes: voice(t, k),
        steps: cost(r.n, settings[i], k),
      })).sort((a, b) => a.steps - b.steps),
    );
    let best = Infinity,
      path;
    function find(i, need, steps, seq) {
      if (i === r.rows.length) {
        if (need.every((v) => !v)) {
          best = steps;
          path = seq;
        }
        return;
      }
      for (const v of choices[i]) {
        if (steps + v.steps >= best) break;
        const next = need.map((n, j) => n - v.notes[j]);
        if (next.some((n) => n < 0 || n > r.rows.length - i - 1)) continue;
        find(i + 1, next, steps + v.steps, [...seq, v.k]);
      }
    }
    find(0, r.target, 0, []);
    if (!best) return null;
    const i = path.findIndex((v, i) => v !== settings[i]),
      from = settings[i],
      to = path[i];
    return { i, move: from < r.n !== to < r.n ? 0 : (to - from + r.n) % r.n <= r.n / 2 ? 1 : -1, best };
  }
  function beats(u) {
    const { s, canvas, metrics, button, guide, hotkeys, score, say, loop, keys } = u;
    const { rect, dot, text, line, c, point } = canvas(
      'Night Bus. Tap an instrument, rotate its loop or reverse the tape. In Studio, tap cells to write notes.',
      756,
      424,
    );
    const ink = '#19192e',
      white = '#fff3dc',
      mint = '#8effbd',
      coral = '#ff8586';
    let audio,
      master,
      noise,
      scheduled,
      interval,
      playing = false,
      audible = false,
      studio = false,
      position = 0,
      base = 0,
      t = 0,
      stepTime = 0,
      selected = 0,
      par,
      r;
    function settings() {
      return s.tuning[s.page].slice(0, r.rows.length);
    }
    function rows() {
      return studio ? s.song : r.rows.map((t, i) => voice(t, s.tuning[s.page][i]).join(''));
    }
    function done() {
      return !studio && matches(r, settings());
    }
    function total() {
      return s.records.filter(Boolean).length;
    }
    function initAudio() {
      if (!root.AudioContext) return false;
      try {
        if (!audio) {
          audio = new root.AudioContext();

          noise = audio.createBuffer(1, Math.round(audio.sampleRate * 0.22), audio.sampleRate);
          const data = noise.getChannelData(0);
          for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
        }
        audio.resume();
        return true;
      } catch {
        return false;
      }
    }
    function sound(i, at) {
      const gain = audio.createGain();
      gain.connect(master);
      const vol = [0.62, 0.31, 0.12, 0.26][i],
        duration = [0.25, 0.16, 0.065, 0.32][i];
      gain.gain.setValueAtTime(0.0001, at);
      gain.gain.exponentialRampToValueAtTime(vol, at + 0.004);
      gain.gain.exponentialRampToValueAtTime(0.0001, at + duration);
      let src;
      if (i === 0 || i === 3) {
        src = audio.createOscillator();
        src.type = i ? 'triangle' : 'sine';
        src.frequency.setValueAtTime(i ? 660 : 155, at);
        if (!i) src.frequency.exponentialRampToValueAtTime(44, at + 0.1);
        src.connect(gain);
      } else {
        src = audio.createBufferSource();
        src.buffer = noise;
        const filter = audio.createBiquadFilter();
        filter.type = 'highpass';
        filter.frequency.value = i === 2 ? 6400 : 900;
        src.connect(filter);
        filter.connect(gain);
      }
      src.start(at);
      src.stop(at + duration);
    }
    function schedule() {
      if (!playing || !audible) return;
      const data = rows(),
        n = data[0].length;
      const now = audio.currentTime;
      scheduled = Math.max(scheduled, Math.ceil((now - base) / stepTime));
      while (base + scheduled * stepTime < now + 0.09) {
        const beat = scheduled % n;
        data.forEach((t, i) => {
          if (t[beat] === '1') sound(i, base + scheduled * stepTime);
        });
        scheduled++;
      }
    }
    function stop() {
      clearInterval(interval);
      playing = false;
      position = 0;
      if (master) {
        master.gain.value = 0;
        master.disconnect();
        master = null;
      }
    }
    function start() {
      stop();
      playing = true;
      position = 0;
      t = 0;
      stepTime = 30 / s.bpm;
      if (audible) {
        master = audio.createGain();
        master.gain.value = 0.28;
        master.connect(audio.destination);
        scheduled = 0;
        base = audio.currentTime + 0.045;
        schedule();
        interval = setInterval(schedule, 25);
      }
    }
    function toggle() {
      if (playing) stop();
      else start();
      ui();
    }
    function listen() {
      if (!audible && !initAudio()) {
        say('Audio unavailable here. Use Play to follow the beat visually.');
        return;
      }
      audible = !audible;
      if (playing || audible) start();
      ui();
    }
    if (root.addEventListener) root.addEventListener('pagehide', stop);
    if (root.document)
      root.document.addEventListener('visibilitychange', () => {
        if (root.document.hidden && playing) {
          stop();
          ui();
        }
      });
    const history = [];
    function remember() {
      if (history.length === 64) history.shift();
      history.push(s.song.slice());
    }
    function note(j) {
      remember();
      const v = s.song[selected];
      s.song[selected] = v.slice(0, j) + (v[j] === '1' ? '0' : '1') + v.slice(j + 1);
      ui();
    }
    const panel = u.el('div', u.stage);
    panel.style.cssText = 'max-width:600px;margin:auto;padding:6px 10px 12px';
    const pads = u.el('div', panel);
    pads.style.cssText = 'display:grid;grid-template-columns:repeat(8,minmax(0,1fr));gap:4px';
    const padsList = Array.from({ length: 16 }, (_, j) => {
      const b = button(String(j + 1), () => note(j), pads);
      b.style.cssText = 'padding:10px 0;font-size:14px';
      return b;
    });
    const play = button('Play', toggle, keys, 'primary'),
      volume = button('Sound off', listen);
    const instruments = names.map((name, i) => button(name, () => choose(i)));
    const early = button('← Earlier', () => shift(1)),
      late = button('Later →', () => shift(-1)),
      reverse = button('Reverse', () => shift(0));
    const undo = button('Undo', back),
      reset = button('Reset loops', () => {
        selected = s.page === 0 ? 1 : 0;
        s.tuning[s.page].fill(0);
        s.logs[s.page] = '';
        s.help &= ~(1 << s.page);
        ui();
      });
    const assist = button('Hint', help);
    const prev = button('‹ Track', () => load(s.page - 1)),
      next = button('Next track ›', () => load(s.page + 1), keys, 'primary');
    const room = button('Studio', () => {
      stop();
      studio = !studio;
      selected = 0;
      ui();
    });
    const slower = button('−10 BPM', () => tempo(-10)),
      faster = button('+10 BPM', () => tempo(10));
    const erase = button('Clear row', () => {
      remember();
      s.song[selected] = '0'.repeat(16);
      ui();
    });
    const copy = button('Copy to studio', () => {
      remember();
      s.song = Array.from({ length: 4 }, (_, i) => (rows()[i] || '0').repeat(16).slice(0, 16));
      stop();
      studio = true;
      selected = 0;
      ui();
    });
    function load(i) {
      if (i < 0 || i > total() || i >= tracks.length) return;
      stop();
      s.page = i;
      r = tracks[i];
      selected = i === 0 ? 1 : 0;
      studio = false;
      par = hint(
        r,
        r.rows.map(() => 0),
      ).best;
      ui();
    }
    function tempo(d) {
      s.bpm = Math.min(160, Math.max(60, s.bpm + d));
      if (playing) start();
      ui();
    }
    function choose(i) {
      if (i < rows().length) {
        selected = i;
        ui();
      }
    }
    function shift(d) {
      if (done()) return;
      if (studio) {
        remember();
        const tape = s.song[selected];
        s.song[selected] = voice(tape, d === 0 ? 16 : d === 1 ? 1 : 15).join('');
      } else {
        if (s.logs[s.page].length >= 200) {
          say('The tape log is full. Undo or reset loops.');
          return;
        }
        const k = s.tuning[s.page][selected],
          tape = r.rows[selected];
        s.tuning[s.page][selected] = d ? rotate(tape, k, d) : flip(tape, k);
        s.logs[s.page] += String.fromCharCode(65 + selected * 3 + d + 1);
        if (done()) {
          const moves = s.logs[s.page].length;
          s.records[s.page] = Math.min(s.records[s.page] || 200, moves);
          if (moves <= par && !(s.help & (1 << s.page))) s.gold |= 1 << s.page;
          if (!playing) start();
        }
      }
      ui();
    }
    function back() {
      if (studio) {
        if (history.length) {
          s.song = history.pop();
          ui();
        }
        return;
      }
      if (!s.logs[s.page]) return;
      const log = s.logs[s.page],
        cmd = log.charCodeAt(log.length - 1) - 65;
      selected = Math.floor(cmd / 3);
      const d = (cmd % 3) - 1,
        k = s.tuning[s.page][selected],
        tape = r.rows[selected];
      s.tuning[s.page][selected] = d ? rotate(tape, k, -d) : flip(tape, k);
      s.logs[s.page] = log.slice(0, -1);
      ui();
    }
    function help() {
      if (studio || done()) return;
      const { i, move, best } = hint(r, settings());
      selected = i;
      s.help |= 1 << s.page;
      ui();
      say(
        names[i] +
          ' · ' +
          (move === 0 ? 'Reverse' : move === 1 ? 'Earlier' : 'Later') +
          '. ' +
          best +
          (best === 1 ? ' move to finish.' : ' moves left on a shortest route.'),
      );
    }
    function ui() {
      const ok = done(),
        log = s.logs[s.page];
      play.textContent = playing ? 'Stop' : 'Play';
      volume.textContent = audible ? 'Sound on' : 'Sound off';
      instruments.forEach((b, i) => {
        b.hidden = !studio && i >= r.rows.length;
        b.setAttribute('aria-pressed', i === selected);
      });
      for (const b of [prev, next, assist, reset, copy]) b.hidden = studio;
      erase.hidden = !studio;
      copy.hidden = !ok;
      for (const b of [early, late, reverse, assist]) b.disabled = ok;
      undo.hidden = false;
      undo.disabled = studio ? !history.length : !log;
      panel.hidden = !studio;
      if (studio)
        padsList.forEach((b, j) => {
          b.setAttribute('aria-pressed', s.song[selected][j] === '1');
          b.setAttribute('aria-label', names[selected] + ' step ' + (j + 1));
          b.style.background = s.song[selected][j] === '1' ? colors[selected] : ink;
          b.style.color = s.song[selected][j] === '1' ? ink : white;
        });
      reset.disabled = !log && !(s.help & (1 << s.page));
      slower.disabled = s.bpm === 60;
      faster.disabled = s.bpm === 160;
      prev.disabled = !s.page;
      next.disabled = s.page >= total() || s.page === 11;
      room.textContent = studio ? 'Track puzzles' : 'Studio';
      const hits = studio ? 0 : mix(r.rows, settings()).filter((v, i) => v === r.target[i]).length;
      metrics(
        ['Track', studio ? 'Studio' : s.page + 1 + ' / 12'],
        ['Tempo', s.bpm + ' BPM'],
        studio ? ['Length', '16 beats'] : ['Matched', hits + ' / ' + r.n],
        studio
          ? ['Notes', s.song.join('').replaceAll('0', '').length]
          : ['Moves', log.length + ' · par ' + par],
      );
      say(
        studio
          ? names[selected] + ' · Tap the numbered pads or grid to edit. Your loop saves separately.'
          : ok
            ? (s.gold & (1 << s.page) ? '★ Perfect mix! ' : 'Track mixed! ') +
              (total() === 12
                ? 'The bus has reached the depot. All twelve tracks are mixed.'
                : 'Play it, try for par or move to the next stop.')
            : s.page === 0 && !log
              ? 'Select Snare and move it one beat earlier so both drums hit together on beat one.'
              : names[selected] +
                ' selected. Match every column count to the gold target above it. ' +
                (s.page >= 2 ? 'Try reversing the tape.' : ''),
      );
      score(total());
    }
    hotkeys({
      ArrowLeft: () => shift(1),
      ArrowRight: () => shift(-1),
      r: () => shift(0),
      z: back,
      p: toggle,
      1: () => choose(0),
      2: () => choose(1),
      3: () => choose(2),
      4: () => choose(3),
    });
    guide(
      'Each column is a beat. The gold number tells you how many instruments should play there. Match all columns. Pick a row with 1–4 or tap its name. Shift one beat with arrows or reverse with R, keeping the first cell fixed. Z undoes. Earn a star by matching par without hints. Play (P) moves a cursor. Sound is optional. In Studio, tap cells to add or erase notes. Copy to studio replaces your 16 beats with the finished mix, repeated or trimmed to fit.',
    );
    c.onclick = (e) => {
      const [x, y] = point(e),
        i = Math.floor((y - 95) / 60);
      if (i < 0 || i >= rows().length) return;
      selected = i;
      if (studio && x >= 132 && x < 740) {
        return note(Math.floor((x - 132) / 38));
      }
      ui();
    };
    function draw(dt) {
      const tapes = rows(),
        n = tapes[0].length,
        w = 608 / n;
      t += dt;
      if (playing)
        position = Math.max(0, Math.floor((audible ? audio.currentTime - base : t) / stepTime)) % n;
      const sum = mix(
        tapes,
        tapes.map(() => 0),
      );
      rect(0, 0, 756, 424, ink);
      text(studio ? 'FREE PLAY' : r.name, 18, 25, 25, white, 'left');
      text(
        studio ? '16 STEPS' : (s.gold & (1 << s.page) ? '★ ' : '') + total() + ' / 12 MIXED',
        738,
        25,
        21,
        colors[3],
        'right',
      );
      text(studio ? 'STEP' : 'GOAL', 20, 70, 22, colors[3], 'left');
      text(studio ? 'HITS' : 'MIX', 20, 361, 22, white, 'left');
      for (let j = 0; j < n; j++) {
        const x = 132 + j * w,
          lit = playing && position === j;
        const col = studio ? white : sum[j] === r.target[j] ? mint : coral;
        if (lit) rect(x, 48, w, 338, '#ffffff22');
        if (!(j % 4)) line(x, 50, x, 383, '#ffffff44', 2);
        text(studio ? j + 1 : r.target[j], x + w / 2, 70, 24, colors[3]);
        text(sum[j], x + w / 2, 361, 24, col);
        rect(x + 4, 383, w - 8, 4, col);
        for (let i = 0; i < 4; i++) {
          const y = 95 + i * 60,
            on = tapes[i]?.[j] === '1',
            c = colors[i];
          if (!tapes[i]) continue;
          rect(x + 3, y + 3, w - 6, 52, on ? c : selected === i ? '#434061' : '#2d2b49');
          if (on) {
            dot(x + w / 2, y + 29, lit ? 13 : 8, ink);
            if (lit) dot(x + w / 2, y + 29, 7, white);
          } else if (lit) rect(x + w / 2 - 2, y + 18, 4, 21, white);
        }
      }
      tapes.forEach((_, i) => {
        const y = 95 + i * 60;
        rect(10, y + 3, 114, 52, selected === i ? colors[i] : '#2a2945');
        text(
          names[i] + (!studio && s.tuning[s.page][i] >= n ? ' ‹' : ''),
          67,
          y + 29,
          22,
          selected === i ? ink : colors[i],
        );
      });
      if (!studio && tapes.length < 4) {
        const base = 330;
        for (let i = 0; i < 41; i++) {
          const x = i * 19,
            y = base - 14 - ((i * 109) % ((4 - tapes.length) * 60 - 20));
          rect(x, y, 17, base - y, '#353459');
          for (let j = 0; j < 4 && y + j * 10 + 8 < base; j++)
            rect(x + 5, y + 5 + j * 10, 6, 4, playing && i % n === position ? colors[3] : '#8580ac');
        }
        const x = playing ? 40 + position * (635 / n) : 40;
        rect(x, base - 34, 78, 25, colors[3]);
        for (let i = 0; i < 4; i++) rect(x + 5 + i * 18, base - 30, 12, 10, ink);
        for (const i of [12, 63]) dot(x + i, base - 8, 7, ink);
      }
      text(playing ? '▶  ' + (position + 1) + ' / ' + n : '■  READY', 18, 406, 18, white, 'left');
      text(audible ? 'SOUND ON' : 'VISUAL MODE', 736, 406, 18, white, 'right');
    }
    load(s.page);
    loop(draw);
  }
  if (typeof module !== 'undefined')
    module.exports = { beats, tracks, voice, mix, hint, matches, rotate, flip, cost };
  else root.Cabinets.games.beats = beats;
})(globalThis);
