(function (root) {
  'use strict';
  // Each bar spans eight pulses. A dash extends the previous note, a dot marks a rest.
  const songs = [
    ['Dawn Patrol', 74, '11--22-- 33--22-- 1---2--- 3---1---'],
    ['Tiptoe', 84, '1-1-3-3- 2---1--- 3-3-4-4- 3---1--- 2-3-4-2- 1-------'],
    ['Long Grass', 80, '1-2-3-.. 3-2-1-.. 2-3-4-.. 4-3-2-.. 3---4-3- 1---....'],
    ['Lemon Sun', 94, '1-3-5--- 4-2-1--- 1-3-6--- 5---3-.. 4-4-2-2- 3-3-1-..'],
    ['Tail Wind', 96, '12--34-- 5---3-.. 32--12-- 3---1-.. 23--45-- 6-5-3-2- 1---3--- 1---....'],
    ['The Orchard', 102, '3--12--1 4--23--2 5--34--3 6---5-.. 5-3-4-2- 3-1-2-.. 1-3-5-3- 1-------'],
    ['Rain Waltz', 106, '1-3-5-.. 2-4-6-.. 3--54--2 3---1-.. 1-3-5-.. 2-4-6-.. 5-3-4-2- 1---....'],
    ['Glass Lake', 112, '6---54-- 3-2-1-.. 2-4-6-.. 5-32--.. 1-35--3- 2-46--4- 5-3-2-3- 1-------'],
    ['Sunshower', 116, '1--23--4 5-3-1-.. 1--23--4 6-4-2-.. 3-4-5-6- 5-4-3-2- 3.3.1-2- 1---....'],
    ['Kite Race', 120, '1-23--5- 3-21--.. 2-34--6- 4-32--.. 34--56-- 54--32-- 1.13--5- 1---....'],
    [
      'Flock at Dusk',
      126,
      '6-54--3- 2-31--.. 2-34--5- 6---5-3- 4.42--1- 3.35--6- 54--32-- 1-3-5-.. 6-4-5-3- 1---....',
    ],
    [
      'North Star',
      132,
      '1.13--5- 6-54--.. 2.24--6- 5-32--.. 3--45--6 54--32-- 1-3.5-3. 6-4.2-4. 5-32--3- 1-------',
    ],
  ];
  const pitches = [0, 261.63, 293.66, 329.63, 392, 440, 523.25];
  const names = ['Rest', 'C', 'D', 'E', 'G', 'A', 'C+'];
  function chart(i) {
    const [name, bpm, raw] = songs[i],
      notes = [];
    let length = 0;
    for (const c of raw.replaceAll(' ', '')) {
      const prev = notes.at(-1);
      if (c === '-' || (c === '.' && prev?.pitch === 0)) prev.len++;
      else notes.push({ at: length, len: 1, pitch: +c || 0 });
      length++;
    }
    return { name, bpm, notes, length };
  }
  // Allow one fifth of a pulse for transitions at either end of a note or rest.
  function judge(song, trace) {
    const hits = song.notes.map(({ at, len, pitch }) => {
      const a = at * 20 + 4,
        end = (at + len) * 20 - 4;
      let n = 0;
      for (let j = a; j < end; j++) if (trace[j] === String(pitch)) n++;
      return n / (end - a);
    });
    let streak = 0,
      best = 0;
    for (const v of hits) {
      streak = v >= 0.75 ? streak + 1 : 0;
      best = Math.max(best, streak);
    }
    const pct = Math.floor((100 * hits.reduce((a, b) => a + b, 0)) / hits.length + 1e-7);
    return { hits, pct, best };
  }
  function choir(u) {
    const { s, canvas, button, keys, metrics, hotkeys, score, guide, say, loop, stage, el } = u;
    const { c, point, text, dot, bg, rect, line } = canvas(
      'Cloud Choir. Drag up or down anywhere on the music staff. Keep the bird on the moving notes. The lowest row is silent.',
      720,
      510,
    );
    const midnight = '#171a38',
      white = '#fff8dd',
      gold = '#ffcf76',
      red = '#ff8898',
      mint = '#64ffcc';
    const colors = ['#b8bddd', '#ff9b87', '#ffcc79', '#f1f889', '#80efb1', '#84e0ff', '#d2adff'];
    const bar = el('div', stage);
    Object.assign(bar.style, {
      padding: '8px',
      background: '#222345',
      textAlign: 'center',
      fontSize: '14px',
      color: white,
    });
    let song,
      mode = '',
      lane = 1,
      t = 0,
      playing = false,
      trace = '',
      drag = null,
      audio,
      osc,
      gain,
      heard = -1,
      lastNote = -1;
    const record = () => s.records[s.page],
      best = () => (record() ? judge(song, record()).pct : 0);
    const slot = () => s.page + (s.slow ? 12 : 0),
      draft = () => s.runs[slot()],
      ticks = () => song.length * 20;
    const active = () => mode === 'play',
      complete = () => trace.length === ticks();
    const start = button('Sing', toggle, keys, 'primary'),
      retry = button('Retry', restart),
      sound = button('Sound off', listen),
      demo = button('Demo', () => play('demo')),
      replay = button('My best', () => play('replay')),
      slow = button('Practice', practice),
      prev = button('‹ Tune', () => page(-1)),
      next = button('Tune ›', () => page(1));
    const pads = el('div', stage);
    Object.assign(pads.style, {
      display: 'flex',
      gap: '4px',
      padding: '4px',
      maxWidth: '660px',
      margin: 'auto',
    });
    const controls = names.map((n, i) => {
      const b = button(i ? i + ' ' + n : '0 —', () => pick(i), pads);
      Object.assign(b.style, {
        flex: '1',
        minWidth: '0',
        padding: '10px 0',
        fontSize: '13px',
        borderColor: colors[i],
      });
      return b;
    });
    function tone(value) {
      if (!gain || heard === value) return;
      heard = value;
      const now = audio.currentTime;
      gain.gain.cancelScheduledValues(now);
      gain.gain.setTargetAtTime(value ? 0.065 : 0, now, 0.01);
      if (value) osc.frequency.setTargetAtTime(pitches[value], now, 0.006);
    }
    function mute() {
      if (!gain) return;
      tone(0);
      osc.stop(audio.currentTime + 0.06);
      gain = null;
      heard = -1;
    }
    function listen() {
      if (gain) mute();
      else {
        try {
          if (!audio) audio = new root.AudioContext();
          audio.resume();
          osc = audio.createOscillator();
          osc.type = 'triangle';
          gain = audio.createGain();
          gain.gain.value = 0;
          osc.connect(gain);
          gain.connect(audio.destination);
          osc.start();
          heard = -1;
        } catch {
          gain = null;
          say('Sound unavailable. Follow the glowing bars instead.');
          return;
        }
      }
      update();
    }
    function load() {
      tone(0);
      playing = false;
      mode = 'play';
      song = chart(s.page);
      drag = null;
      trace = draft().slice(0, ticks());
      s.runs[slot()] = trace;
      t = trace.length;
      lane = trace ? +trace.at(-1) : song.notes[0].pitch;
      update();
    }
    function page(d) {
      if (!playing && songs[s.page + d]) {
        s.page += d;
        load();
      }
    }
    function practice() {
      if (!playing) {
        s.slow = !s.slow;
        load();
      }
    }
    function pick(i) {
      if (!active()) return;
      lane = i;
      controls.forEach((b, j) => {
        b.style.background = i === j ? colors[j] : midnight;
        b.style.color = i === j ? midnight : colors[j];
      });
      if (playing && t >= trace.length) tone(lane);
      draw();
    }
    function pause() {
      playing = false;
      t = trace.length;
      tone(0);
      drag = null;
      update();
    }
    function toggle() {
      if (!active()) {
        load();
        return;
      }
      if (playing) {
        pause();
        return;
      }
      if (complete()) {
        restart();
        return;
      }
      play('play');
    }
    function restart() {
      if (playing) return;
      s.runs[slot()] = '';
      load();
      play('play');
    }
    function play(which) {
      if (playing || (which === 'replay' && !record())) return;
      mode = which;
      playing = true;
      trace = active() ? draft() : '';
      t = trace.length - 80;
      lastNote = -1;
      update();
    }
    function update() {
      const result = judge(song, trace),
        high = best(),
        finished = complete();
      metrics(
        ['Tune', s.page + 1 + '/12'],
        ['Tempo', s.slow ? '65%' : song.bpm + ' bpm'],
        ['Best', high + '%'],
        ['Cleared', s.records.filter(Boolean).length + '/12'],
      );
      start.textContent = !active()
        ? 'Back to song'
        : playing
          ? 'Pause'
          : finished
            ? 'Sing again'
            : trace
              ? 'Resume'
              : 'Sing';
      retry.disabled = playing || !draft();
      sound.textContent = gain ? 'Sound on' : 'Sound off';
      demo.disabled = playing;
      replay.disabled = playing || !record();
      slow.textContent = s.slow ? 'Full speed' : 'Practice';
      slow.disabled = playing;
      prev.disabled = playing || !s.page;
      next.disabled = playing || s.page === 11;
      next.className = finished && high >= 75 ? 'primary' : '';
      controls.forEach((b, j) => {
        b.disabled = !active();
        b.style.background = lane === j ? colors[j] : midnight;
        b.style.color = lane === j ? midnight : colors[j];
      });
      bar.textContent =
        (s.slow ? 'Practice · ' : '') +
        (finished
          ? result.pct + '% in tune · Best streak ' + result.best + ' / ' + song.notes.length
          : playing
            ? active()
              ? 'Keep the bird on the bars. Move to 0 for rests.'
              : mode === 'demo'
                ? 'Demo · Watch the bird change lanes.'
                : 'Replay · Your best performance.'
            : trace
              ? 'Paused · Resume from the saved note.'
              : 'Select a row before the first note arrives.');
      say(
        !active()
          ? 'Choose Back to song to return to your saved performance.'
          : finished
            ? s.slow
              ? 'Practice complete. Choose Full speed to earn a medal.'
              : result.pct >= 95
                ? 'Gold! The flock sings in harmony.'
                : result.pct >= 75
                  ? 'Song cleared! Aim for 95% to earn gold.'
                  : 'Try slowing down in Practice. Each note counts equally, including rests.'
            : playing
              ? 'Drag anywhere on the staff or tap the numbered keys. Your pitch stays until you change it.'
              : 'Follow each bar as it crosses the bird. Sing 75% in tune at full speed to clear this song.',
      );
      score(s.records.filter(Boolean).length);
      draw();
    }
    function advance(dt) {
      if (!playing) return;
      const before = trace.length;
      t = Math.min(ticks(), t + ((dt * song.bpm) / 30) * 20 * (s.slow ? 0.65 : 1));
      if (t < before) {
        tone(0);
        draw();
        return;
      }
      for (let i = before; i < Math.floor(t); i++) {
        const index = song.notes.findIndex((n) => (n.at + n.len) * 20 > i);
        if (mode === 'demo') lane = song.notes[index].pitch;
        if (mode === 'replay') lane = +record()[i];
        trace += lane;
        if (index !== lastNote) {
          lastNote = index;
          if (!active())
            controls.forEach((b, j) => {
              b.style.background = lane === j ? colors[j] : midnight;
              b.style.color = lane === j ? midnight : colors[j];
            });
        }
      }
      if (active()) s.runs[slot()] = trace;
      tone(lane);
      if (complete()) {
        if (active() && !s.slow) {
          const pct = judge(song, trace).pct;
          if (pct >= 75 && pct > best()) s.records[s.page] = trace;
        }
        if (active()) score(s.records.filter(Boolean).length, 1);
        pause();
        return;
      }
      if (active() && Math.floor(trace.length / 20) !== Math.floor(before / 20))
        score(s.records.filter(Boolean).length);
      draw();
    }
    const Y = (i) => 461 - 62 * i;
    function draw() {
      bg(midnight);
      const tick = trace.length,
        beat = t / 20,
        lead = playing && t < tick;
      text(song.name.toUpperCase(), 16, 25, 25, white, 'left');
      text(
        lead
          ? 'READY  ' + Math.ceil((tick - t) / 20)
          : complete()
            ? judge(song, trace).pct + '%'
            : !playing
              ? trace
                ? 'PAUSED'
                : 'READY'
              : mode === 'demo'
                ? 'DEMO'
                : mode === 'replay'
                  ? 'REPLAY'
                  : s.slow
                    ? 'PRACTICE'
                    : 'SING',
        702,
        25,
        23,
        gold,
        'right',
      );
      for (let i = 0; i <= 6; i++) {
        const y = Y(i);
        rect(0, y - 29, 720, 58, lane === i ? '#454066' : i % 2 ? '#292847' : '#222441');
        text(i, 19, y, 26, colors[i]);
        text(i ? names[i] : '—', 57, y, 24, colors[i]);
      }
      const X = (b) => 146 + (b - beat) * 64;
      for (let j = Math.max(0, Math.ceil(beat - 1)); j <= Math.min(song.length, beat + 9); j++) {
        const x = X(j);
        if (x >= 86) line(x, 60, x, 490, j % 4 ? '#464060' : '#746e89', j % 4 ? 1 : 3);
      }
      for (const n of song.notes) {
        const x = X(n.at),
          end = X(n.at + n.len),
          y = Y(n.pitch),
          col = colors[n.pitch];
        if (end < 87 || x > 720) continue;
        const l = Math.max(87, x);
        if (end - l < 6) continue;
        rect(l, y - 15, end - l - 4, 30, col);
        if (n.pitch === 0) rect(l + 3, y - 11, end - l - 10, 22, midnight);
        if (x >= 86) text(n.pitch, x + 19, y, 23, n.pitch ? midnight : white);
      }
      if (!lead)
        for (let i = Math.max(0, tick - 19); i < tick; i++) dot(X(i / 20), Y(+trace[i]), 4, white);
      line(146, 57, 146, 490, white, 3);
      const y = Y(lane),
        now = song.notes.find((n) => n.at <= beat && beat < n.at + n.len);
      const col = playing && !lead && now ? (now.pitch !== lane ? red : mint) : gold;
      dot(146, y, 23, midnight);
      dot(146, y, 19, col);
      dot(153, y - 6, 5, midnight);
      rect(162, y - 1, 13, 6, '#ff9365');
      dot(133, y + Math.round(playing ? 6 * Math.sin(beat * 4) : 3), 11, white);
      rect(10, 499, 700, 6, '#484561');
      rect(10, 499, (700 * tick) / ticks(), 6, mint);
      if (complete()) {
        const result = judge(song, trace);
        rect(91, 178, 540, 154, '#13132df5');
        text(result.pct + '% IN TUNE', 361, 213, 32, white);
        text('NOTE REPORT', 361, 253, 19, gold);
        const w = 500 / song.notes.length;
        result.hits.forEach((v, i) =>
          rect(110 + i * w, 302 - 26 * v, w - 2, 6 + 26 * v, v >= 0.75 ? mint : red),
        );
      }
    }
    function touch(e) {
      const [, y] = point(e);
      if (y < 53 || y > 492) return;
      pick(Math.max(0, Math.min(6, Math.round((461 - y) / 62))));
    }
    c.onpointerdown = (e) => {
      drag = e.pointerId;
      c.setPointerCapture?.(drag);
      touch(e);
    };
    c.onpointermove = (e) => {
      if (drag !== null && drag === e.pointerId) touch(e);
    };
    c.onlostpointercapture =
      c.onpointerup =
      c.onpointercancel =
        () => {
          drag = null;
        };
    hotkeys({
      ...Object.fromEntries(names.map((_, i) => [i, () => pick(i)])),
      ArrowUp: () => pick(Math.min(6, lane + 1)),
      ArrowDown: () => pick(Math.max(0, lane - 1)),
      x: toggle,
      r: restart,
      d: () => play('demo'),
      p: practice,
      m: listen,
      b: () => page(-1),
      n: () => page(1),
    });
    guide(
      'X starts or pauses. Pick pitch 1–6 or rest on 0 with the keys, arrows or touch. Stay on long bars and change pitch at the bird. Each bar has a little grace at both ends. D shows a perfect run. M toggles sound. P changes practice speed. B and N change tunes. R retries while paused. Your best full-speed performance at 75% or above saves for replay.',
    );
    if (root.IntersectionObserver) {
      const visibility = new root.IntersectionObserver(([entry]) => {
        if (!entry.isIntersecting && playing) pause();
      });
      visibility.observe(stage);
    }
    root.document?.addEventListener('visibilitychange', () => {
      if (root.document.hidden && playing) pause();
    });
    root.addEventListener?.('pageshow', () => {
      if (!playing) update();
    });
    root.addEventListener?.('pagehide', () => {
      if (playing) pause();
      mute();
    });
    load();
    loop(advance);
  }
  if (typeof module !== 'undefined') module.exports = { choir, songs, chart, judge };
  else root.Cabinets.games.choir = choir;
})(globalThis);
