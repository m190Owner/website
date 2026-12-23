(function (root) {
  'use strict';
  const period = 240;
  function compose(seed, n, power, hazards, range) {
    let v = seed;
    const pick = (k) => {
      v = (v * 16807) % 2147483647;
      return v % k;
    };
    const voices = Array.from({ length: n + hazards }, (_, id) => {
      const bass = id < power,
        mute = id >= n;
      const a = 42 + pick(55),
        b = 22 + pick(52);
      const x = 32 + a + pick(736 - 2 * a),
        y = 78 + b + pick(344 - 2 * b);
      const h = pick(period),
        j = pick(period),
        dir = pick(2) ? 1 : -1,
        speed = pick(3) ? 1 : 2;
      const path = Array.from({ length: period }, (_, t) => ({
        x: Math.round(x + a * Math.cos(((h + dir * t) * Math.PI) / 120)),
        y: Math.round(y + b * Math.sin(((j + t * speed) * Math.PI) / 120)),
      }));
      return { id, bass, mute, path, r: bass ? range + 50 : range };
    });
    return { voices, n };
  }
  function sing(f, t, id) {
    if (id < 0 || id >= f.n) return null;
    const active = new Set(f.voices);
    const bursts = [];
    function pop(v, k) {
      active.delete(v);
      bursts.push({
        ...v.path[(t + k) % period],
        id: v.id,
        born: k,
        r: v.r,
        mute: v.mute,
        bass: v.bass,
      });
    }
    pop(f.voices[id], 0);
    for (let k = 1; k <= (f.n + 1) * 18; k++) {
      let waves = bursts.filter((b) => !b.mute && k - b.born <= 17);
      if (!waves.length) break;
      for (const v of active) {
        const p = v.path[(t + k) % period];
        if (
          waves.some((b) => (p.x - b.x) ** 2 + (p.y - b.y) ** 2 <= Math.min(b.r, 12 * (k - b.born)) ** 2)
        )
          pop(v, k);
      }
    }
    const red = bursts.filter((b) => b.mute).length;
    const value = Math.max(0, bursts.length - red * 4);
    return { bursts, red, value, t, id, end: bursts.at(-1).born + 20 };
  }
  function stars(f, a) {
    return !a
      ? 0
      : a.value >= f.n
        ? 3
        : a.value >= Math.ceil(0.85 * f.n)
          ? 2
          : a.value >= Math.ceil(0.65 * f.n)
            ? 1
            : 0;
  }
  const songs = [
    [485, 9, 0, 0, 148],
    [10137, 10, 0, 0, 145],
    [20080, 11, 1, 0, 142],
    [31187, 12, 1, 1, 139],
    [40548, 13, 1, 1, 136],
    [50200, 14, 2, 1, 133],
    [69795, 16, 2, 2, 141],
    [97198, 17, 2, 2, 139],
    [99672, 18, 3, 2, 137],
    [128482, 20, 3, 2, 133],
  ].map((data, i) => ({
    ...compose(...data),
    title: [
      'Warm up',
      'Two wings',
      'Bass solo',
      'Hush',
      'Side stage',
      'Duet',
      'Low tide',
      'Overture',
      'Aria',
      'Curtain call',
    ][i],
  }));
  // Open on a playable chord for the first lesson.
  for (const v of songs[0].voices) v.path.push(...v.path.splice(0, 138));
  function unpack(f, m) {
    return sing(f, Math.floor(m / 32), m % 32);
  }
  function opera(u) {
    const { s, canvas, button, guide, metrics, score, hotkeys, say, loop } = u;
    const { c, point, ctx, rect, dot, text, line } = canvas('Bubble Opera', 800, 470);
    let record = 0,
      f,
      t,
      id,
      run,
      k,
      clock = 0,
      audio = null,
      playing = false,
      review = false,
      note = '';
    const mint = '#72ffe1',
      gold = '#ffda76',
      red = '#ff687e',
      bg = '#071835';
    const best = () => (s.best[s.page].length ? unpack(f, s.best[s.page][0]) : null);
    function tone(v) {
      if (!audio || !s.sound) return;
      const o = audio.createOscillator(),
        gain = audio.createGain(),
        at = audio.currentTime;
      o.type = v.mute ? 'triangle' : 'sine';
      o.frequency.value = v.mute
        ? 75
        : (v.bass ? 130.81 : 261.63) * 2 ** ([0, 2, 4, 7, 9, 12, 14, 16][v.id % 8] / 12);
      gain.gain.setValueAtTime(0.0001, at);
      gain.gain.exponentialRampToValueAtTime(0.042, at + 0.018);
      gain.gain.exponentialRampToValueAtTime(0.0001, at + 0.38);
      o.connect(gain);
      gain.connect(audio.destination);
      o.start();
      o.stop(at + 0.4);
    }
    function ring(x, y, r, col, w) {
      ctx.strokeStyle = col;
      ctx.lineWidth = w;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, 2 * Math.PI);
      ctx.stroke();
    }
    function draw() {
      const now = (t + k) % period;
      rect(0, 0, 800, 470, bg);
      for (let i = 0; i < 5; i++) line(0, 130 + 60 * i, 800, 130 + 60 * i, '#ffffff10');
      for (let a = 0; a < 110; a++)
        dot((a * 89) % 800, 55 + ((a * 151) % 395), (a % 3) + 0.5, '#87bfff30');
      rect(0, 0, 800, 50, '#182b51');
      text(s.page + 1 + '/10  ' + f.title, 20, 25, 24, gold, 'left');
      text(
        run
          ? (review ? 'ENCORE' : 'CHAIN') +
              '  ' +
              run.bursts.filter((b) => b.born <= k && !b.mute).length +
              '/' +
              f.n
          : (playing ? 'LIVE' : 'FROZEN') + '   ' + String(t).padStart(3, '0'),
        779,
        25,
        23,
        mint,
        'right',
      );
      rect(0, 451, 800, 19, '#253657');
      rect(0, 451, (800 * now) / 240, 19, gold);
      const gone = new Set();
      for (const b of run?.bursts || []) {
        let age = k - b.born;
        if (age < 0) continue;
        gone.add(b.id);
        if (age > 19) continue;
        const col = b.mute ? red : b.bass ? gold : mint;
        ctx.globalAlpha = 1 - age / 20;
        if (!b.mute) {
          let r = Math.min(b.r, age * 12);
          dot(b.x, b.y, r, col + '1c');
          ring(b.x, b.y, r, col, 3);
        }
        text(b.mute ? '−3' : '♪', b.x, b.y - age * 1.4, 32, col);
        ctx.globalAlpha = 1;
      }
      const focus = f.voices[id],
        p = focus.path[now];
      if (!run) {
        dot(p.x, p.y, focus.r, '#ffffff09');
        ring(p.x, p.y, focus.r, '#bdefff66', 2);
      }
      for (const v of [...f.voices.filter((v) => v.id !== id), focus]) {
        if (gone.has(v.id)) continue;
        const { x, y } = v.path[now],
          col = v.mute ? red : v.bass ? gold : mint,
          R = v.bass ? 25 : 20;
        dot(x, y, R, bg);
        dot(x, y, R, col + '33');
        ring(x, y, R, col, 3);
        dot(x - 9, y - 10, 3, '#fff');
        text(v.mute ? '×' : v.id + 1, x, y + 2, v.mute ? 30 : 20, col);
        if (v === focus && !run) ring(x, y, R + 6, '#ffffff', 3);
      }
      if (run && k >= run.end) {
        rect(90, 185, 620, 105, '#061328f5');
        text(stars(f, run) + '/3 STARS   ' + run.value + ' of ' + f.n, 400, 219, 32, gold);
        text('R to retry   •   N for next   •   V for best', 400, 261, 21, mint);
      }
    }
    function update(a = 0) {
      const done = run && k >= run.end;
      const hall = best(),
        rating = (record = stars(f, hall));
      metrics(['Voice', id + 1], ['Start beat', t], ['Perfect', f.n], ['Best', rating + '/3']);
      freeze.textContent = playing ? 'Freeze' : 'Play';
      sound.textContent = s.sound ? 'Mute' : 'Sound on';
      for (const b of [prev, next, back, forward, go, freeze]) b.disabled = !!run;
      film.disabled = !hall;
      const msg = done
        ? (review ? 'Encore. ' : '') +
          (run.bursts.length - run.red) +
          ' voices, ' +
          run.red +
          ' red. ' +
          stars(f, run) +
          '/3 stars. Retry or change stage.'
        : run
          ? 'Listen for the last voice…'
          : note ||
            (!s.page
              ? 'Start frozen. Select voice 4 and burst it.'
              : 'Burst one voice. Gold reaches farther. Avoid red crosses.');
      say(msg);
      c.setAttribute(
        'aria-label',
        f.title + '. ' + msg + ' Voice ' + (id + 1) + ' at beat ' + t + ', best ' + rating + ' stars.',
      );
      draw();
      score(
        s.best.reduce(
          (v, row, i) => v + (row.length ? stars(songs[i], unpack(songs[i], row[0])) : 0),
          0,
        ),
        a,
      );
    }
    function start(past = false) {
      if (run && !past) return;
      if (s.sound && typeof AudioContext !== 'undefined') {
        audio ??= new AudioContext();
        audio.resume();
      }
      if (past) {
        const a = best();
        id = a.id;
        t = a.t;
      }
      run = sing(f, t, id);
      k = 0;
      clock = 0;
      playing = false;
      review = past;
      tone(run.bursts[0]);
      if (!past) {
        s.logs[s.page] = [t * 32 + id];
        if (run.value > (best()?.value || 0)) s.best[s.page] = [t * 32 + id];
      }
      update(past ? 0 : 1);
    }
    function adjust(d, step) {
      if (run) return;
      id = (f.n + id + d) % f.n;
      t = (period + t + step) % period;
      if (step) playing = false;
      s.logs[s.page] = [t * 32 + id];
      note = '';
      update();
    }
    function open(d) {
      s.page = (s.page + 10 + d) % 10;
      f = songs[s.page];
      const m = s.logs[s.page][0] || 0;
      t = Math.floor(m / 32);
      id = m % 32;
      playing = review = false;
      k = clock = 0;
      run = null;
      note = '';
      update();
    }
    const prev = button('Voice −', () => adjust(-1, 0)),
      next = button('Voice +', () => adjust(1, 0));
    const go = button('Burst', () => start()),
      freeze = button('Play', () => {
        playing = !playing;
        adjust(0, 0);
      });
    const back = button('Beat −', () => adjust(0, -1)),
      forward = button('Beat +', () => adjust(0, 1));
    button('Retry', () => open(0));
    const film = button('Best chain', () => start(true));
    const sound = button('Sound on', () => {
      if (typeof AudioContext === 'undefined') note = 'Audio unavailable. All cues appear on screen.';
      else {
        s.sound = !s.sound;
        if (s.sound) {
          audio ??= new AudioContext();
          audio.resume();
          tone(f.voices[id]);
        }
      }
      update();
    });
    button('Previous', () => open(-1));
    button('Next stage', () => open(1));
    hotkeys({
      ArrowLeft: () => prev.click(),
      ArrowRight: () => next.click(),
      ArrowUp: () => forward.click(),
      ArrowDown: () => back.click(),
      Enter: () => go.click(),
      ' ': () => freeze.click(),
      p: () => freeze.click(),
      r: () => open(0),
      j: () => open(-1),
      n: () => open(1),
      v: () => film.click(),
      m: () => sound.click(),
    });
    c.onpointerdown = (e) => {
      if (run) return;
      const [x, y] = point(e);
      if (y > 450) {
        playing = false;
        adjust(0, Math.max(0, Math.min(239, Math.floor((240 * x) / 800))) - t);
        return;
      }
      let d = 40,
        hit = -1;
      for (const v of f.voices.slice(0, f.n)) {
        const p = v.path[t],
          dist = Math.hypot(p.x - x, p.y - y);
        if (dist < d) {
          d = dist;
          hit = v.id;
        }
      }
      if (hit >= 0) {
        id = hit;
        start();
      }
    };
    loop((dt) => {
      if (!playing && (!run || k >= run.end)) return;
      clock += dt * 24;
      while (clock >= 1) {
        clock--;
        if (playing) t = (t + 1) % period;
        else if (++k <= run.end) {
          for (const b of run.bursts) if (b.born === k) tone(b);
          if (k === run.end) {
            update();
            return;
          }
        }
      }
      if (playing)
        metrics(['Voice', id + 1], ['Start beat', t], ['Perfect', f.n], ['Best', record + '/3']);
      draw();
    });
    guide(
      'Tap a bubble to burst it, or select with left/right and press Enter. Each wave sings for 17 beats and triggers moving neighbors. Gold bass notes reach farther. Each red cross costs three voices. Score 65%, 85% or all for stars. P plays or freezes the 240-beat loop. Step with up/down or scrub along the bottom edge. R returns to your last shot, V replays your best, M toggles sound and J/N change songs.',
    );
    for (const rows of [s.logs, s.best])
      rows.forEach((row, i) => {
        if (row.length && row[0] % 32 >= songs[i].n) rows[i] = [];
      });
    open(0);
  }
  if (typeof module !== 'undefined') module.exports = { opera, songs, sing, stars, unpack };
  else root.Cabinets.games.opera = opera;
})(globalThis);
