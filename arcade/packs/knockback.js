(function (root) {
  'use strict';
  const songs = [
    ['First knock', '111', 340],
    ['Hollow', '112', 330],
    ['Answer', '2112', 290],
    ['Sparrows', '1211', 278],
    ['Blue door', '3112', 275],
    ['Lanterns', '12211', 268],
    ['Slow walk', '13221', 256],
    ['Downpour', '111311', 239],
    ['Call home', '221121', 248],
    ['Quick feet', '1121122', 227],
    ['Cathedral', '1312121', 220],
    ['Sea cave', '2131132', 222],
    ['Footbridge', '11121231', 218],
    ['Paper moon', '22133111', 205],
    ['Midnight', '311212131', 210],
    ['Reunion', '1232112132', 201],
  ].map(([name, rhythm, unit]) => ({ name, rhythm: [...rhythm].map(Number), unit }));
  const total = (a) => a.reduce((x, y) => x + y, 0);
  function marks(a) {
    let z = 0;
    return [0, ...a.map((v) => (z += v))];
  }
  // Compare intervals in fractions of the whole phrase so the performer can change tempo.
  function rate(song, a) {
    if (a.length !== song.rhythm.length || a.some((n) => n < 70 || n > 4000)) return null;
    const scale = total(a) / total(song.rhythm);
    const errors = a.map((n, i) => n / scale - song.rhythm[i]);
    const loss = total(errors.map((n) => Math.abs(n))) / a.length;
    const pct = Math.max(0, Math.round(100 - 95 * loss));
    return { errors, pct, stars: pct >= 85 ? 3 : pct >= 70 ? 2 : pct >= 50 ? 1 : 0 };
  }
  function knockback(u) {
    const { s, score, say, button, metrics, guide, hotkeys, canvas, loop } = u;
    const { c, rect, dot, line, text, point } = canvas('Knock Back', 800, 452);
    const ink = '#1a1d37',
      gold = '#ffdd83',
      green = '#79ead9',
      pink = '#ee98ac',
      paper = '#fff7e2',
      plum = '#423561';
    let elapsed = 0,
      playing = null,
      recording = false,
      last = 0,
      blink = 0,
      note = '',
      selected = 0,
      highlight = -1,
      audio;
    const now = () => (root.requestAnimationFrame ? root.performance.now() / 1000 : elapsed);
    let take = [];
    const studio = () => s.page === 16,
      song = () => (studio() ? { name: 'Studio', unit: 260, rhythm: s.pattern } : songs[s.page]);
    const log = () => (recording ? take : s.logs[s.page]),
      best = () => s.best[s.page];
    const heard = () => rate(song(), log());
    function sound(hz) {
      blink = 0.105;
      if (s.mute || !root.AudioContext) return;
      try {
        audio ??= new root.AudioContext();
        if (audio.state === 'suspended') audio.resume().catch(() => {});
        const time = audio.currentTime;
        for (const [pitch, decay, volume] of [
          [hz, 0.17, 0.14],
          [hz * 2.6, 0.07, 0.05],
        ]) {
          const src = audio.createOscillator(),
            amp = audio.createGain();
          src.frequency.setValueAtTime(pitch * 1.6, time);
          src.frequency.exponentialRampToValueAtTime(pitch, time + 0.045);
          amp.gain.setValueAtTime(0.0001, time);
          amp.gain.exponentialRampToValueAtTime(volume, time + 0.005);
          amp.gain.exponentialRampToValueAtTime(0.0001, time + decay);
          src.connect(amp);
          amp.connect(audio.destination);
          src.start(time);
          src.stop(time + decay + 0.01);
        }
      } catch {
        note = 'Audio unavailable. Watch the drum flash.';
      }
    }
    function draw() {
      const f = song(),
        a = log(),
        r = heard();
      rect(0, 0, 800, 452, ink);
      text(studio() ? 'Studio' : s.page + 1 + '/16  ' + f.name, 22, 32, 26, paper, 'left');
      text(
        playing
          ? playing.label
          : recording
            ? 'Recording'
            : r
              ? 'Take ' + r.pct + '%'
              : f.rhythm.length + 1 + ' taps',
        774,
        32,
        25,
        gold,
        'right',
      );
      function row(label, arr, y, hue, lit, hide) {
        text(label, 20, y, 21, hue, 'left');
        line(130, y, 753, y, plum, 7);
        if (hide) {
          text('Listen for the gaps', 442, y, 23, paper);
          return;
        }
        if (!arr.length) return;
        const v = marks(arr),
          w = 623 / total(arr);
        v.forEach((n, i) => {
          let x = 130 + n * w;
          if (i && label === 'You' && r) {
            const e = r.errors[i - 1],
              c = Math.abs(e) < 0.22 ? green : pink;
            text(Math.abs(e) < 0.22 ? '✓' : e < 0 ? '−' : '+', x - (arr[i - 1] * w) / 2, y + 27, 22, c);
          }
          dot(x, y, i === lit ? 15 : 9, hue);
          if (i === lit) dot(x, y, 7, ink);
        });
      }
      const reveal = s.chart || studio() || (r && !playing);
      row('Call', f.rhythm, 93, gold, playing?.label === 'Call' ? highlight : -1, !reveal);
      const isBest = playing?.label === 'Best';
      row(
        isBest ? 'Best' : 'You',
        isBest ? best() : a,
        161,
        green,
        playing && playing.label !== 'Call' ? highlight : recording ? a.length : -1,
        false,
      );
      const col = playing?.label === 'Call' ? gold : green;
      const pulse = blink > 0;
      for (let i = 0; i < 2; i++) {
        const a = i ? 560 : 240;
        dot(a, 315, 97, pulse && i === Number(playing?.label !== 'Call') ? paper : plum);
        dot(a, 315, 88, ink);
        dot(a, 315, 76, i ? green : gold);
        dot(a, 315, 65, ink);
        for (let k = 0; k < 12; k++) {
          const t = (k * Math.PI) / 6;
          dot(a + 82 * Math.cos(t), 315 + 82 * Math.sin(t), 4, i ? green : gold);
        }
        const live = pulse && (i ? playing?.label !== 'Call' : playing?.label === 'Call');
        if (live) dot(a, 315, 64, col);
        text(i ? 'TAP' : 'CALL', a, 315, 33, live ? ink : i ? green : gold);
      }
      const count = f.rhythm.length + 1;
      const filled = playing ? highlight + 1 : recording ? a.length + 1 : r ? count : 0;
      text(filled + '/' + count, 400, 315, 24, paper);
      if (studio()) {
        s.pattern.forEach((v, i) => {
          const x = 400 + (i - (s.pattern.length - 1) / 2) * 58;
          rect(x - 25, 413, 50, 34, selected === i ? gold : plum);
          text(v, x, 430, 23, selected === i ? ink : paper);
        });
      } else
        text(
          recording
            ? 'Keep tapping'
            : playing
              ? 'Watch the flashes'
              : r
                ? '− too short     ✓ on time     + too long'
                : 'Listen first, then tap the green drum',
          400,
          429,
          22,
          paper,
        );
    }
    function update(n = 0) {
      const f = song(),
        r = heard(),
        b = rate(f, best()),
        sum = songs.reduce((a, g, i) => a + (rate(g, s.best[i])?.stars || 0), 0);
      metrics(
        ['Taps', f.rhythm.length + 1],
        ['Take', r ? r.pct + '%' : '—'],
        ['Best', b ? b.pct + '%' : '—'],
        ['Stars', sum + '/48'],
      );
      mine.disabled = !r;
      record.disabled = !b;
      tap.disabled = !!playing;
      call.textContent = playing ? 'Stop' : 'Listen';
      tap.textContent = recording ? 'Tap' : 'Start tapping';
      slow.textContent = s.slow ? 'Normal speed' : 'Slow call';
      mute.textContent = s.mute ? 'Sound on' : 'Mute';
      chart.textContent = s.chart ? 'Hide rhythm' : 'Show rhythm';
      lab.textContent = studio() ? 'Back to tour' : 'Studio';
      tools.forEach((b) => {
        b.hidden = !studio();
        b.disabled = !studio() || !!playing || recording;
      });
      const msg = playing
        ? 'Playing ' + playing.label + '. Watch the pulses.'
        : recording
          ? 'Keep tapping. You set the tempo.'
          : note ||
            (r
              ? report(r)
              : studio()
                ? 'Pick a gap below the drums. Set it to 1, 2 or 3 beats.'
                : 'Listen to the call, then repeat the rhythm at your own pace.');
      say(msg);
      c.setAttribute(
        'aria-label',
        f.name +
          '. ' +
          msg +
          ' ' +
          (f.rhythm.length + 1) +
          ' taps. ' +
          (s.chart || studio() || (r && !playing) ? 'Beat gaps ' + f.rhythm.join(' ') : '') +
          (studio() ? ' Selected gap ' + (selected + 1) : ''),
      );
      score(sum, n);
      draw();
    }
    function report(r) {
      const i = r.errors.reduce((a, v, i) => (Math.abs(v) > Math.abs(r.errors[a]) ? i : a), 0);
      return (
        r.pct +
        '% · ' +
        (studio() ? 'Studio' : r.stars + ' of 3 stars') +
        '. ' +
        (r.pct >= 95
          ? 'Beautiful timing.'
          : 'Gap ' + (i + 1) + ' was ' + (r.errors[i] < 0 ? 'too short.' : 'too long.'))
      );
    }
    function stop() {
      playing = null;
      recording = false;
      note = '';
      blink = 0;
      highlight = -1;
    }
    function open(i) {
      stop();
      selected = 0;
      s.page = i;
      if (!studio()) s.back = i;
      update();
    }
    function play(label, row) {
      stop();
      elapsed = 0;
      playing = { label, beats: marks(row) };
      highlight = 0;
      sound(label === 'Call' ? 210 : 150);
      update();
    }
    function hit() {
      if (playing) return;
      if (!recording) {
        stop();
        recording = true;
        take = [];
        last = now();
      } else {
        const stamp = now(),
          gap = Math.round((stamp - last) * 1000);
        if (gap < 70) return;
        if (gap > 4000) {
          stop();
          note = 'Long pause. Start another take.';
          return update();
        }
        take.push(gap);
        last = stamp;
        const r = heard();
        if (r) {
          s.logs[s.page] = take.slice();
          recording = false;
          if (r.pct > (rate(song(), best())?.pct ?? -1)) s.best[s.page] = log().slice();
        }
      }
      sound(150);
      update(1);
    }
    const call = button('Listen', () => {
      if (playing) {
        stop();
        return update();
      }
      const f = song();
      play(
        'Call',
        f.rhythm.map((n) => n * f.unit * (s.slow ? 1.5 : 1)),
      );
    });
    const tap = button('Start tapping', hit);
    const mine = button('My take', () => play('You', log()));
    const record = button('Best take', () => play('Best', best()));
    const slow = button('Slow call', () => {
      s.slow = !s.slow;
      update();
    });
    const chart = button('Show rhythm', () => {
      s.chart = !s.chart;
      update();
    });
    const mute = button('Mute', () => {
      s.mute = !s.mute;
      update();
    });
    const lab = button('Studio', () => open(studio() ? s.back : 16));
    function edit(i) {
      if (!studio() || playing || recording) return;
      const a = s.pattern;
      if (i === 4 && a.length < 10) {
        a.push(1);
        selected = a.length - 1;
      } else if (i === 5 && a.length > 3) {
        a.splice(selected, 1);
        selected = Math.min(selected, a.length - 1);
      } else if (i < 4 && a[selected] !== i) a[selected] = i;
      else return;
      s.logs[16] = [];
      s.best[16] = [];
      note = '';
      update();
    }
    const tools = ['1 beat', '2 beats', '3 beats', 'Add gap', 'Remove gap'].map((v, i) =>
      button(v, () => edit(i + 1)),
    );
    const prev = () => open((s.back + 15) % 16),
      next = () => open((s.back + 1) % 16);
    button('Previous', prev);
    button('Next call', next);
    const move = (d) => {
      if (studio()) {
        selected = (selected + d + s.pattern.length) % s.pattern.length;
        update();
      }
    };
    hotkeys({
      l: () => call.click(),
      Enter: hit,
      ' ': hit,
      t: hit,
      y: () => mine.click(),
      b: () => record.click(),
      s: () => slow.click(),
      m: () => mute.click(),
      g: () => chart.click(),
      e: () => lab.click(),
      n: next,
      j: prev,
      ArrowLeft: () => move(-1),
      ArrowRight: () => move(1),
      1: () => edit(1),
      2: () => edit(2),
      3: () => edit(3),
    });
    c.onpointerdown = (e) => {
      const [x, y] = point(e);
      if (y >= 411 && studio()) {
        const k = Math.round((x - 400) / 58 + (s.pattern.length - 1) / 2);
        if (k >= 0 && k < s.pattern.length) {
          selected = k;
          update();
        }
      } else if (y >= 210 && y < 411) {
        if (x < 400) call.click();
        else hit();
      }
    };
    loop((dt) => {
      elapsed += dt;
      if (blink > 0) {
        blink -= dt;
        if (blink <= 0) draw();
      }
      if (playing) {
        const t = elapsed * 1000;
        if (t >= playing.beats[highlight + 1]) {
          highlight++;
          sound(playing.label === 'Call' ? 210 : 150);
          draw();
        }
        if (t > playing.beats.at(-1) + 260) {
          stop();
          note = 'Your turn. Tap the green drum.';
          update();
        }
      } else if (recording && now() - last > 4) {
        stop();
        note = 'Long pause. Start a fresh take.';
        update();
      }
    });
    guide(
      'Press L or the left drum to listen. Echo on the right drum with T or Enter. The first tap starts your take. Match the gaps at any tempo, leaving less than four seconds between taps. Stars at 50%, 70% and 85%. S slows the call, G reveals its rhythm, Y plays your take, B your best. J/N change calls. E opens the studio. Use arrows and 1–3 to edit the gaps. Editing clears studio takes only.',
    );
    for (let i = 0; i <= 16; i++) {
      const f = i === 16 ? { rhythm: s.pattern } : songs[i];
      if (!rate(f, s.best[i])) s.best[i] = [];
      if (!rate(f, s.logs[i])) s.logs[i] = [];
    }
    open(s.page);
  }
  if (typeof module !== 'undefined') module.exports = { knockback, songs, rate, marks };
  else root.Cabinets.games.knockback = knockback;
})(globalThis);
