(function (root) {
  'use strict';
  // Each group is one bar of eighth notes. The four keys play a voicing over a changing bass.
  const tracks = [
    [
      'Soft launch',
      78,
      48,
      '00557750',
      '1.2.3.4. 4.3.2.1. 1.1.2.2. 3.4.3... 1.2.3.4. 4.3.2.1. 1.3.2.4. 3.2.1...',
    ],
    [
      'Violet hour',
      86,
      45,
      '03753070',
      '1.3.1.2. 1.3.2... 2.4.2.3. 2.4.3... 3.1.3.2. 4.2.4.3. 1.2.3.4. 2.3.1...',
    ],
    [
      'Skip stones',
      90,
      50,
      '05073570',
      '1...2.34 3...2.12 1...3.24 4.3.2... 2...3.41 1...4.32 1.23..43 2.3.1...',
    ],
    [
      'Glass elevator',
      97,
      43,
      '057a7530',
      '1.23..34 2.34..43 3.41..32 4...2.1. 4.32..21 3.21..12 2.14..23 1...3.4.',
    ],
    [
      'Pocket brass',
      102,
      46,
      '07357050',
      '1..2.3.4 .3.2.1.. 2..3.4.1 .4.3.2.. 1..3.2.4 .2.3.1.. 2..4.1.3 .4.2.1..',
    ],
    [
      'Twin rails',
      110,
      48,
      '053a7350',
      '12.12.3. 34.34.2. 13.13.4. 24.24.1. 21.21.4. 43.43.1. 31.42.3. 4.32..1.',
    ],
    [
      'Tinsel rain',
      114,
      47,
      '30573050',
      '1.234.3. 4.321.2. 2.134.2. 3.421... 1.432.1. 4.123.4. 3.214.3. 2.341...',
    ],
    [
      'After hours',
      122,
      44,
      '00a75530',
      '1..23.4. .343.21. 2..34.1. .414.32. 3..41.2. .121.43. 4..12.3. .232.14.',
    ],
    [
      'Crossfade',
      130,
      49,
      '503757a0',
      '121.343. 232.414. 31.42.31 .243.21. 434.212. 323.141. 24.13.24 .312.41.',
    ],
    [
      'City of glass',
      140,
      46,
      '057a3570',
      '12.34.21 4.321.23 1.32.431 2.341.43 43.21.34 1.234.32 4.23.124 3.214.1.',
    ],
  ].map(([name, bpm, key, bass, pattern]) => ({
    name,
    bpm,
    key,
    bass: [...bass].map((x) => parseInt(x, 16)),
    pattern: pattern.replaceAll(' ', ''),
  }));
  function chart(f, slow = false) {
    const beat = 60 / (f.bpm * (slow ? 0.7 : 1));
    const notes = [];
    for (let i = 0; i < f.pattern.length; i++) {
      if (f.pattern[i] === '.') continue;
      notes.push({ lane: Number(f.pattern[i]) - 1, time: (i * beat) / 2 });
    }
    return { notes, beat, span: 32 * beat, window: slow ? 0.21 : 0.145 };
  }
  function session(data) {
    return {
      data,
      marks: data.notes.map(() => null),
      combo: 0,
      peak: 0,
      wrong: 0,
      points: 0,
      hits: 0,
      label: '',
      feedback: -10,
      pad: -1,
    };
  }
  function expire(r, now) {
    r.data.notes.forEach(({ time }, i) => {
      if (r.marks[i] === null && time + r.data.window < now) {
        r.marks[i] = 0;
        r.combo = 0;
        r.label = 'MISS';
        r.feedback = now;
        r.pad = -1;
      }
    });
  }
  function strike(r, lane, now) {
    expire(r, now);
    const { notes, window } = r.data;
    if (now < -window || now >= r.data.span) return;
    let near = window,
      index = -1;
    notes.forEach(({ time, lane: key }, i) => {
      const diff = Math.abs(time - now);
      if (key === lane && r.marks[i] === null && diff <= near) {
        near = diff;
        index = i;
      }
    });
    r.feedback = now;
    r.pad = lane;
    if (index < 0) {
      r.combo = 0;
      r.wrong++;
      r.label = 'EXTRA';
      return;
    }
    const points = near <= window * 0.42 ? 100 : near <= window * 0.75 ? 75 : 45;
    r.label =
      points === 100
        ? 'PERFECT'
        : (now < notes[index].time ? 'EARLY ' : 'LATE ') + Math.round(near * 1000) + 'ms';
    r.marks[index] = points;
    r.points += points;
    r.combo++;
    r.hits++;
    r.peak = Math.max(r.peak, r.combo);
  }
  const accuracy = (r) => Math.max(0, Math.floor((r.points - r.wrong * 40) / r.marks.length));
  const medal = (p) => (p >= 90 ? 3 : p >= 75 ? 2 : p >= 55 ? 1 : 0);
  // Score, backing and visuals share one musical timeline. Negative ticks count in.
  function music(f, i) {
    if (i < 0) return i % 2 ? [] : [[i === -2 ? 1120 : 780, 0.055, 0.075, 'sine']];
    const base = f.key + f.bass[Math.floor(i / 8)];
    const hz = (n) => 440 * 2 ** ((n - 69) / 12);
    const tones = [[i % 2 ? 3900 : 5200, 0.035, 0.012, 'triangle']];
    if (i % 4 === 0) tones.push([76, 0.16, 0.14, 'sine'], [hz(base - 12), 0.58, 0.12, 'triangle']);
    if (i % 4 === 2) tones.push([177, 0.1, 0.075, 'triangle'], [hz(base - 5), 0.32, 0.09, 'triangle']);
    if (i % 8 === 0 || i % 8 === 5)
      for (const offset of [0, 7, 14]) tones.push([hz(base + offset), 0.52, 0.034, 'sine']);
    if (f.pattern[i] !== '.') {
      const note = hz(base + [12, 15, 19, 22][Number(f.pattern[i]) - 1]);
      tones.push([note, 0.32, 0.125, 'triangle'], [note * 2, 0.21, 0.026, 'sine']);
    }
    return tones;
  }
  function quartet(u) {
    const { s, button, guide, say, metrics, score, hotkeys, loop, canvas } = u;
    const { c, rect, line, dot, text, point } = canvas(
      'Four illuminated pads. From left to right D, F, J, K.',
      800,
      480,
    );
    const colors = ['#ff839c', '#ffdc83', '#71edcd', '#8dc2ff'],
      pale = '#fff5d9',
      dark = '#101429',
      keys = 'dfjk';
    let f,
      data,
      r,
      mode = 'ready',
      time = 0,
      origin = 0,
      demo = false,
      context,
      bus,
      schedule = 0,
      quiet = false,
      resumeFrom = null;
    const clock = () => performance.now() * 0.001 - origin;
    const slot = () => s.page + (s.slow ? 10 : 0);
    function silence() {
      if (bus) bus.disconnect();
      bus = null;
    }
    function sound() {
      silence();
      if (s.mute) return;
      const Audio = root.AudioContext || root.webkitAudioContext;
      if (!Audio) {
        quiet = true;
        return;
      }
      try {
        context ??= new Audio();
        const current = (bus = context.createGain());
        current.connect(context.destination);
        quiet = false;
        Promise.resolve(context.resume()).catch(() => {
          if (bus === current) {
            quiet = true;
            silence();
          }
        });
      } catch {
        quiet = true;
        silence();
      }
    }
    function queue() {
      if (!bus || context.state !== 'running') return;
      // Audio keeps playing between animation frames, including during slower repaints.
      while (schedule < 64 && (schedule * data.beat) / 2 < time + 1.5) {
        const tick = schedule++,
          t = (tick * data.beat) / 2;
        if (t < time - 0.08) continue;
        const when = context.currentTime + Math.max(0, t - time);
        for (const [hz, length, volume, wave] of music(f, tick)) {
          const node = context.createOscillator(),
            gain = context.createGain(),
            end = when + length;
          node.type = wave;
          node.frequency.value = hz;
          gain.gain.setValueAtTime(0, when);
          gain.gain.linearRampToValueAtTime(volume, when + 0.006);
          gain.gain.exponentialRampToValueAtTime(0.0001, end);
          node.connect(gain);
          gain.connect(bus);
          node.start(when);
          node.stop(end + 0.01);
        }
      }
    }
    function draw() {
      const { beat, notes, span } = data;
      const end = mode === 'result',
        ready = mode === 'ready',
        view = ready ? -beat : time;
      rect(0, 0, 800, 480, dark);
      const glow = (1 - ((((view / beat) % 1) + 1) % 1)) ** 4;
      for (let j = 0; j < 4; j++) {
        const x = 16 + 124 * j;
        rect(x, 12, 119, 456, ['#291d38', '#2c2632', '#122f35', '#172545'][j]);
        rect(x, 12, 2, 454, colors[j] + '48');
        rect(x + 117, 12, 2, 454, colors[j] + '48');
      }
      for (let i = 0; i <= 32; i++) {
        const y = 354 + (view / beat - i) * 95;
        if (y > 10 && y < 398) line(16, y, 508, y, i % 4 ? '#ffffff23' : '#ffffff77', i % 4 ? 2 : 3);
      }
      for (let j = 0; j < 4; j++) {
        const x = 16 + 124 * j,
          active = r.pad === j && time >= r.feedback && time - r.feedback < 0.16;
        rect(x + 3, 403, 113, 61, active ? pale : colors[j]);
        text(keys[j].toUpperCase(), x + 59, 436, 36, dark);
      }
      rect(16, 349, 491, 10, pale);
      rect(16, 344 - glow * 6, 491, 20 + glow * 12, '#ffffff35');
      if (!end)
        notes.forEach(({ time: t, lane }, i) => {
          if (r.marks[i] !== null) return;
          const y = 354 + (95 * (view - t)) / beat,
            x = 26 + 124 * lane;
          if (y < 20 || y > 396) return;
          rect(x, y - 14, 98, 27, colors[lane]);
          rect(x + 3, y - 12, 92, 5, pale);
          text(keys[lane].toUpperCase(), x + 49, y + 1, 23, dark);
        });
      rect(519, 12, 268, 455, '#1b1a36');
      text('SIDE ' + String(s.page + 1).padStart(2, '0'), 653, 48, 24, colors[2]);
      text(f.name, 653, 93, 25, pale);
      text(Math.round(60 / beat) + ' BPM', 653, 135, 25, colors[3]);
      for (let i = 0; i < 4; i++)
        dot(
          581 + i * 48,
          190,
          ((Math.floor(view / beat) % 4) + 4) % 4 === i ? 12 + glow * 6 : 8,
          colors[i],
        );
      const lead = resumeFrom ?? 0;
      const count = Math.ceil((lead - view) / beat);
      const title = ready
        ? 'READY'
        : end
          ? demo
            ? 'LISTENED'
            : accuracy(r) + '%'
          : mode === 'pause'
            ? 'PAUSED'
            : count > 0
              ? String(count)
              : demo
                ? 'DEMO'
                : time >= r.feedback && time - r.feedback < 0.46
                  ? r.label
                  : '×' + r.combo;
      text(title, 653, 252, title.length > 8 ? 30 : 42, pale);
      text(end ? 'Peak ×' + r.peak : 'Combo ×' + r.combo, 653, 308, 28, colors[1]);
      for (let i = 0; i < 8; i++) {
        const x = 535 + i * 30;
        rect(x, 345, 26, 36, '#343759');
        const fill = Math.max(0, Math.min(1, view / (4 * beat) - i));
        rect(x, 345, 26, 36 * fill, colors[i % 4]);
      }
      text('Best ' + s.best[slot()] + '%', 653, 423, 28, pale);
      if (end) {
        rect(31, 38, 462, 320, '#16162cec');
        text(demo ? 'DEMO COMPLETE' : 'TRACK REPORT', 262, 88, 34, colors[2]);
        if (demo) text('Your turn!', 262, 199, 36, pale);
        else {
          text(r.marks.filter((n) => n === 100).length + ' perfect', 262, 157, 32, pale);
          text(notes.length - r.hits + ' missed  /  ' + r.wrong + ' extra', 262, 212, 27, colors[0]);
          text(['Try again', '★', '★★', '★★★'][medal(accuracy(r))], 262, 289, 42, colors[1]);
        }
      }
    }
    function show(actions = 0) {
      const playing = mode === 'play',
        locked = playing || mode === 'pause';
      const stars = s.best.slice(0, 10).reduce((sum, n) => sum + medal(n), 0);
      start.textContent = playing ? 'Pause' : mode === 'pause' ? 'Resume' : 'Play';
      listen.disabled = slow.disabled = prev.disabled = next.disabled = locked;
      stop.disabled = mode === 'ready';
      slow.textContent = s.slow ? 'Practice 70%' : 'Full speed';
      mute.textContent = s.mute ? 'Sound off' : 'Sound on';
      metrics(
        ['Track', s.page + 1 + '/10'],
        ['Hits', r.hits + '/' + data.notes.length],
        ['Chain', r.peak],
        ['Stars', stars + '/30'],
      );
      say(
        (quiet && !s.mute ? 'Audio unavailable. ' : '') +
          (mode === 'pause'
            ? 'Paused. Resume with a two-beat count-in.'
            : mode === 'result'
              ? demo
                ? 'Listen complete. Play the song when ready.'
                : 'Accuracy ' +
                  accuracy(r) +
                  '% · ' +
                  (s.slow ? 'Practice result saved separately.' : '55% bronze, 75% silver, 90% gold.')
              : demo
                ? 'Demonstration. Watch the pads flash to the melody.'
                : s.slow
                  ? 'Practice at 70% speed. Stars are earned at full speed.'
                  : 'Play D F J K or tap a lane as the notes cross the white stripe.'),
      );
      draw();
      score(stars, actions);
    }
    function load(delta = 0) {
      silence();
      s.page = (s.page + delta + tracks.length) % tracks.length;
      f = tracks[s.page];
      data = chart(f, s.slow);
      r = session(data);
      time = -data.beat * 4;
      resumeFrom = null;
      mode = 'ready';
      demo = false;
      show();
    }
    function run(preview) {
      if (mode === 'pause') {
        resumeFrom = time;
        time -= 2 * data.beat;
      } else {
        r = session(data);
        demo = preview;
        time = -4 * data.beat;
        resumeFrom = null;
      }
      mode = 'play';
      origin = performance.now() * 0.001 - time;
      schedule = Math.max(-8, Math.ceil(((resumeFrom ?? time) * 2) / data.beat));
      sound();
      queue();
      show();
    }
    function pause() {
      if (mode !== 'play') return;
      time = resumeFrom ?? time;
      mode = 'pause';
      silence();
      show();
    }
    function advance() {
      if (mode !== 'play') return;
      const now = clock();
      if (!demo && now - time > 1.5) {
        pause();
        return;
      }
      time = now;
      queue();
      if (resumeFrom !== null && time < resumeFrom) {
        draw();
        return;
      }
      resumeFrom = null;
      const before = r.hits;
      if (demo) {
        data.notes.forEach(({ time: t, lane }, i) => {
          if (t <= time && r.marks[i] === null) strike(r, lane, t);
        });
      } else expire(r, time);
      if (time >= data.span) {
        time = data.span;
        mode = 'result';
        silence();
        if (!demo) s.best[slot()] = Math.max(s.best[slot()], accuracy(r));
        show(demo ? 0 : 1);
      } else if (r.hits !== before) show();
      else draw();
    }
    function tap(j) {
      if (mode !== 'play' || demo) return;
      advance();
      if (mode !== 'play' || resumeFrom !== null) return;
      strike(r, j, time);
      show();
    }
    const start = button('Play', () => (mode === 'play' ? pause() : run(false)));
    const stop = button('Reset track', () => load());
    const listen = button('Listen', () => run(true));
    const slow = button('Full speed', () => {
      s.slow = !s.slow;
      load();
    });
    const mute = button('Sound on', () => {
      s.mute = !s.mute;
      if (mode === 'play') {
        schedule = Math.ceil(((resumeFrom ?? time) * 2) / data.beat);
        sound();
      }
      show();
    });
    const prev = button('Previous', () => load(-1)),
      next = button('Next track', () => load(1));
    const map = {
      p: () => start.click(),
      ' ': () => start.click(),
      r: () => stop.click(),
      l: () => listen.click(),
      m: () => mute.click(),
      t: () => slow.click(),
      n: () => next.click(),
      b: () => prev.click(),
    };
    for (let i = 0; i < 4; i++) map[keys[i]] = map[i + 1] = () => tap(i);
    hotkeys(map);
    c.onpointerdown = (e) => {
      const [x] = point(e);
      if (x >= 16 && x < 512) tap(Math.floor((x - 16) / 124));
      else if (x >= 519) start.click();
    };
    loop(advance);
    window.addEventListener('blur', pause);
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) pause();
    });
    guide(
      'P plays or pauses. Wait four beats, then tap each note on the stripe using D F J K, 1–4 or any point in its lane. Extra hits cost 40 points. A perfect hit earns 100. L plays a demonstration, T switches practice speed, M toggles audio, R resets the track, N/B change songs. The ten full-speed tracks award stars at 55%, 75% and 90%.',
    );
    load();
  }
  if (typeof module !== 'undefined')
    module.exports = { quartet, tracks, chart, session, strike, expire, accuracy, medal, music };
  else root.Cabinets.games.quartet = quartet;
})(globalThis);
