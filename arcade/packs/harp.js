(function (root) {
  'use strict';
  // Each peg turns from −4 to +4 and changes several strings at once.
  // Rows of the response matrix are the effects of single pegs, in 4-cent steps.
  const charts = [
    ['Dawn', 'C4 E4 G4', '100 010 001', [-2, 1, 1], '12321231'],
    ['Dew', 'D4 F4 A4', '210 021 002', [1, 2, -1], '12331321'],
    ['Updraft', 'G3 B3 D4', '201 120 012', [2, -2, 1], '13231231'],
    ['Low tide', 'A3 C4 E4', '210 0b1 102', [-2, 1, -3], '32131231'],
    ['String lights', 'C4 E4 G4 B4', '2100 0210 0021 1002', [-1, 2, 1, -2], '123432143421'],
    ['Drifting', 'D4 F4 A4 C5', '2a00 0210 00b1 1002', [1, 1, 2, -3], '412314324321'],
    ['Skyline', 'F3 A3 C4 G4', '2010 1200 012a 1012', [2, -2, 2, -2], '132413421321'],
    ['Bells', 'E3 G3 B3 D4', '210a 0210 1021 0102', [3, -1, -3, 2], '143231243121'],
    ['Footsteps', 'G3 B3 D4 F4 A4', '21000 02100 00210 00021 10002', [-3, 1, 2, -2, 2], '123454325321'],
    ['Maple', 'C4 E4 G4 A4 D5', '2a000 02101 10200 0102a 00102', [-2, 3, -1, 2, 3], '123513214351'],
    ['Fern', 'A3 C4 E4 G4 B4', '2100a 12010 0a201 10120 010a2', [2, -3, 2, 3, -2], '123145324351'],
    [
      'Daybreak',
      'D3 A3 C4 E4 F4',
      '21a00 020a1 10201 0a120 101a2',
      [3, 2, -2, 3, -4],
      '1253425145321231',
    ],
  ];
  const notes = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
  const pitch = (note) => 440 * 2 ** ((notes[note[0]] - 9 + 12 * (Number(note[1]) - 4)) / 12);
  function response(matrix, pegs) {
    return pegs.map((_, i) => pegs.reduce((out, p, j) => out + p * matrix[j][i], 0));
  }
  const songs = charts.map(([name, staff, gears, initial, phrase]) => {
    const matrix = gears
      .split(' ')
      .map((g) => [...g].map((x) => (x === 'a' ? -1 : x === 'b' ? -2 : Number(x))));
    const names = staff.split(' ');
    return {
      name,
      names,
      hz: names.map(pitch),
      matrix,
      offset: response(matrix, initial),
      phrase: [...phrase].map((x) => x - 1),
    };
  });
  const errors = (f, pegs) => response(f.matrix, pegs).map((v, i) => v + f.offset[i]);
  function solve(f) {
    const a = f.names.map(() => 0);
    function visit(k) {
      if (k === a.length) return errors(f, a).every((x) => x === 0) ? a.slice() : null;
      for (let n = -4; n <= 4; n++) {
        a[k] = n;
        const partial = f.offset.some((v, i) => {
          let room = 0;
          for (let j = 0; j < a.length; j++)
            if (j <= k) v += f.matrix[j][i] * a[j];
            else room += 4 * Math.abs(f.matrix[j][i]);
          return Math.abs(v) > room;
        });
        if (partial) continue;
        const solved = visit(k + 1);
        if (solved) return solved;
      }
    }
    return visit(0);
  }
  function tune(pegs, code) {
    const k = Math.floor(code / 2);
    if (k >= pegs.length || code < 0) return pegs;
    const value = pegs[k] + (code % 2 ? 1 : -1);
    if (Math.abs(value) > 4) return pegs;
    const next = pegs.slice();
    next[k] = value;
    return next;
  }
  function replay(f, log) {
    let pegs = f.names.map(() => 0),
      used = 0;
    for (const code of log) {
      if (errors(f, pegs).every((x) => x === 0)) break;
      const next = tune(pegs, code);
      if (next === pegs) break;
      pegs = next;
      used++;
    }
    return { pegs, used };
  }
  const dist = (a, b) => a.reduce((v, n, i) => v + Math.abs(n - b[i]), 0);
  const shift = (hz, offset) => hz * 2 ** ((4 * offset) / 1200);
  const pulse = (hz, offset, t) => Math.abs(Math.cos(Math.PI * (shift(hz, offset) - hz) * t));
  function voice(out, rate, start, seconds, hz, gain) {
    const offset = Math.round(start * rate),
      length = Math.min(out.length - offset, Math.floor(rate * seconds));
    for (let i = 0; i < length; i++) {
      const t = i / rate,
        a = Math.PI * 2 * hz * t;
      const env = Math.min(1, t / 0.018, (length - i - 1) / (0.06 * rate)) * Math.exp(-1.5 * t);
      out[offset + i] += env * gain * (Math.sin(a) + 0.28 * Math.sin(a * 2) + 0.09 * Math.sin(a * 3));
    }
  }
  function render(f, pegs, mode, index, rate) {
    const offsets = errors(f, pegs);
    const out = new Float32Array(Math.ceil(rate * (mode === 'song' ? f.phrase.length * 0.28 + 1 : 2.4)));
    if (mode === 'song') {
      f.phrase.forEach((i, j) => voice(out, rate, 0.28 * j, 1.1, shift(f.hz[i], offsets[i]), 0.14));
    } else {
      const hz = f.hz[index],
        played = shift(hz, offsets[index]);
      if (mode === 'duet') {
        voice(out, rate, 0, 2.4, hz, 0.16);
        voice(out, rate, 0, 2.4, played, 0.16);
      } else {
        voice(out, rate, 0, 1, hz, 0.21);
        voice(out, rate, 1.14, 1.18, played, 0.21);
      }
    }
    return out;
  }
  function harp(u) {
    const { s, stage, el, canvas, score, hotkeys, button, guide, say, metrics, loop } = u;
    const { c, point, bg, text, rect, dot, line } = canvas(
      'Harp workshop. Select a string to listen. The lower dial on each string changes all the strings marked in its row.',
      750,
      430,
    );
    const gold = '#ffcf84',
      mint = '#86ffcf',
      rose = '#ff8ba2',
      blue = '#89caff',
      cream = '#fff6dc',
      ink = '#19162c',
      wood = '#905440';
    let startedAt = 0,
      f,
      pegs,
      target,
      tuned,
      chosen = 0,
      listen = 0,
      context,
      source,
      serial = 0,
      play = null,
      clock = 0,
      view = -1,
      drag = null;
    const slot = () => s.page + (s.ear ? 12 : 0);
    const log = () => s.logs[slot()];
    const tab = 'ABCDE';
    const x = (i) => 375 + (i - (pegs.length - 1) / 2) * 133;
    const y = (v) => 226 - Math.max(-11, Math.min(11, v)) * 7;
    const plus = (v) => (v > 0 ? '+' + v : '' + v);
    const rack = el('div', stage);
    rack.style.cssText = 'text-align:center;color:#fff6dc;font-size:14px;padding:8px';
    const controls = el('div', stage);
    controls.style.cssText =
      'display:flex;flex-wrap:wrap;justify-content:center;gap:6px;margin:auto;padding:4px';
    const select = Array.from({ length: 5 }, (_, i) => button(tab[i], () => pick(i), controls));
    function draw() {
      const err = errors(f, pegs);
      bg(ink);
      text(s.page + 1 + ' · ' + f.name, 15, 21, 24, gold, 'left');
      text(
        (view >= 0 ? 'Review ' + view + '/' + log().length : s.ear ? 'By ear' : 'Workshop') +
          ' · ' +
          (tuned ? 'Tuned' : play === 'song' ? 'Playing' : 'Peg ' + tab[chosen]),
        732,
        21,
        22,
        cream,
        'right',
      );
      rect(20, 52, 710, 15, wood);
      rect(20, 52, 710, 5, gold);
      rect(20, 304, 710, 18, wood);
      rect(20, 304, 710, 4, gold);
      for (let i = 0; i < pegs.length; i++) {
        const xx = x(i),
          note = f.names[i],
          focus = chosen === i;
        const isPlaying =
          play === 'song' ? f.phrase[Math.floor(clock / 0.28)] === i : !!play && listen === i;
        const freq = f.hz[i],
          delta = err[i];
        const color = tuned || (!delta && !s.ear) ? mint : !s.ear ? (delta > 0 ? rose : blue) : gold;
        rect(xx - 57, 70, 114, 230, focus ? '#403353' : '#292340');
        if (!s.ear) {
          for (let j = -10; j <= 10; j++)
            line(xx - 25, y(j), xx + 25, y(j), j === 0 ? mint : '#413b54', j === 0 ? 3 : 1);
        } else {
          for (let j = 0; j < 7; j++) dot(xx - 39 + j * 13, 246, 3, '#956388');
        }
        const envelope = pulse(freq, delta, clock);
        const vibration = isPlaying ? (play === 'duet' ? envelope : 1) : 0;
        for (let j = 0; j < 30; j++) {
          const bend = (k) => vibration * 11 * Math.sin((Math.PI * k) / 30) * Math.sin(clock * 29);
          line(
            xx + bend(j),
            65 + 8 * j,
            xx + bend(j + 1),
            73 + 8 * j,
            focus || isPlaying ? gold : '#c3a389',
            isPlaying ? 5 : 3,
          );
        }
        dot(xx, 59, 10, gold);
        rect(xx - 45, 78, 90, 32, ink);
        text(note, xx, 94, 24, cream);
        if (!s.ear || tuned) {
          rect(xx - 49, 113, 98, 27, ink);
          text(delta ? plus(delta * 4) + '¢' : '✓', xx, 127, 22, color);
          dot(xx, y(delta), 10, color);
          if (f.matrix[chosen][i] && view < 0 && !tuned && pegs[chosen] < 4) {
            const yy = y(delta + f.matrix[chosen][i]);
            dot(xx + 23, yy, 7, cream);
          }
        } else {
          const amp = Math.abs(shift(freq, delta) - freq);
          for (let k = 0; k < 88; k++) {
            const h = pulse(freq, delta, (k / 87) * Math.min(2, 16 / Math.max(amp, 1)));
            line(xx - 44 + k, 182 - 23 * h, xx - 44 + k, 182 + 23 * h, color, 1);
          }
          text(delta ? 'beats' : 'steady', xx, 266, 19, delta ? gold : mint);
        }
        if (isPlaying) dot(xx, 295, 6 + 8 * vibration, mint);
        const a = pegs[i] * 0.55 - Math.PI / 2;
        dot(xx, 361, 36, focus ? gold : '#72566c');
        dot(xx, 361, 30, '#462e46');
        line(
          xx + 13 * Math.cos(a),
          361 + 13 * Math.sin(a),
          xx + 24 * Math.cos(a),
          361 + 24 * Math.sin(a),
          cream,
          6,
        );
        text(tab[i], xx, 361, 23, cream);
        text(plus(pegs[i]), xx, 412, 22, focus ? gold : cream);
      }
    }
    function silence() {
      serial++;
      if (source) {
        source.stop();
        source = null;
      }
      play = null;
      clock = 0;
    }
    function audition(mode) {
      silence();
      const id = serial;
      play = mode;
      clock = 0;
      startedAt = performance.now();
      listen = chosen;
      say(
        mode === 'song'
          ? 'Your arrangement · ' + f.name
          : mode === 'duet'
            ? 'Reference and string together. Listen for a steady tone.'
            : 'Reference first, then your string.',
      );
      draw();
      const Audio = root.AudioContext || root.webkitAudioContext;
      if (!Audio) {
        say('Audio unavailable. Use the string display and beat patterns.');
        return;
      }
      try {
        context ??= new Audio();
        const sound = context;
        Promise.resolve(sound.resume())
          .then(() => {
            if (serial !== id) return;
            const data = render(f, pegs, mode, listen, sound.sampleRate);
            const buffer = sound.createBuffer(1, data.length, sound.sampleRate);
            buffer.getChannelData(0).set(data);
            const node = sound.createBufferSource();
            node.buffer = buffer;
            node.connect(sound.destination);
            node.start();
            source = node;
            startedAt = performance.now();
            clock = 0;
          })
          .catch(() => {
            if (id === serial) say('Use the string display while sound is unavailable.');
          });
      } catch {
        say('Audio unavailable. Use the visible tuner.');
      }
    }
    function show(msg = '', actions = 0) {
      silence();
      const r = replay(f, view >= 0 ? s.best[slot()].slice(0, view) : log());
      pegs = r.pegs;
      if (view < 0) log().length = r.used;
      tuned = errors(f, pegs).every((e) => !e);
      const par = target.reduce((a, b) => a + Math.abs(b), 0);
      const k = slot(),
        studio = view >= 0,
        locked = tuned || studio || log().length >= 100;
      if (tuned && !studio) {
        const mark = s.help[k] ? 1 : log().length <= par ? 3 : 2;
        if (mark > s.medals[k] || (mark === s.medals[k] && s.best[k].length > log().length)) {
          s.medals[k] = mark;
          s.best[k] = log().slice();
        }
      }
      const sum = s.medals.reduce((a, b) => a + b, 0);
      metrics(
        ['Piece', s.page + 1 + '/12'],
        ['Turns', r.used + ' / ' + par],
        ['Best', s.best[k].length || '–'],
        ['Stars', sum + '/72'],
      );
      rack.textContent =
        'Peg ' +
        tab[chosen] +
        ' clockwise · ' +
        f.matrix[chosen]
          .map((n, i) => (n ? f.names[i] + ' ' + plus(n * 4) + '¢' : ''))
          .filter(Boolean)
          .join(' · ');
      select.forEach((b, i) => {
        b.hidden = i >= pegs.length;
        b.disabled = b.hidden;
        if (!b.hidden) b.textContent = i + 1 + ' · ' + tab[i] + ' ' + f.names[i];
        b.setAttribute('aria-pressed', i === chosen);
      });
      down.disabled = locked || pegs[chosen] <= -4;
      up.disabled = locked || pegs[chosen] >= 4;
      undo.disabled = studio || !log().length;
      hint.disabled = locked;
      reset.disabled = studio;
      review.disabled = !s.best[k].length;
      review.textContent = studio ? 'Return' : 'Review best';
      prev.hidden = next.hidden = !studio;
      prev.disabled = view <= 0;
      next.disabled = !studio || view === s.best[k].length;
      mode.textContent = s.ear ? 'Workshop' : 'By ear';
      say(
        msg ||
          (studio
            ? 'Review your best turns. Play the piece at any step.'
            : tuned
              ? 'In tune! Play the piece or try the next one.'
              : locked
                ? 'Turn limit reached. Undo a turn or retry.'
                : s.ear
                  ? 'Make each beat pattern steady. Compare the two pitches to find the direction.'
                  : 'Aim for zero cents. White dots preview one clockwise turn.'),
      );
      draw();
      score(sum, actions);
    }
    function pick(i) {
      if (i < 0 || i >= pegs.length) return;
      chosen = i;
      show();
    }
    function turn(right) {
      log().push(chosen * 2 + Number(right));
      show('', 1);
    }
    const down = button('− Turn', () => turn(false)),
      up = button('+ Turn', () => turn(true));
    button('Compare', () => audition('pair'));
    button('Together', () => audition('duet'));
    button('Play piece', () => audition('song'));
    button('Stop', () => show());
    const undo = button('Undo', () => {
      log().pop();
      show();
    });
    const hint = button('Hint', () => {
      s.help[slot()] = 1;
      chosen = pegs.findIndex((v, i) => v !== target[i]);
      show(
        'Try peg ' +
          tab[chosen] +
          ' ' +
          (pegs[chosen] < target[chosen] ? 'clockwise (+)' : 'counterclockwise (−)') +
          '. Hints earn one star.',
      );
    });
    const reset = button('Retry', () => {
      log().length = 0;
      s.help[slot()] = 0;
      show();
    });
    const review = button('Review best', () => {
      view = view < 0 ? 0 : -1;
      show();
    });
    const prev = button('Back', () => {
        view--;
        show();
      }),
      next = button('Step', () => {
        view++;
        show();
      });
    const mode = button('By ear', () => {
      s.ear = !s.ear;
      visit(0);
    });
    function visit(d) {
      s.page = (s.page + d + songs.length) % songs.length;
      f = songs[s.page];
      target = solve(f);
      view = -1;
      chosen = 0;
      drag = null;
      show();
    }
    button('Previous', () => visit(-1));
    button('Next piece', () => visit(1));
    const keys = {
      ArrowUp: () => up.click(),
      ArrowDown: () => down.click(),
      ArrowLeft: () => (view < 0 ? pick((chosen + pegs.length - 1) % pegs.length) : prev.click()),
      ArrowRight: () => (view < 0 ? pick((chosen + 1) % pegs.length) : next.click()),
      a: () => audition('pair'),
      d: () => audition('duet'),
      g: () => audition('song'),
      Escape: () => show(),
      u: () => undo.click(),
      v: () => review.click(),
      m: () => mode.click(),
      r: () => reset.click(),
      h: () => hint.click(),
      n: () => visit(1),
      p: () => visit(-1),
    };
    select.forEach((b, i) => (keys[i + 1] = () => b.click()));
    hotkeys(keys);
    c.style.touchAction = 'none';
    c.onpointerdown = (e) => {
      const [px, py] = point(e);
      const i = pegs.findIndex((_, i) => Math.abs(px - x(i)) < 60);
      if (i < 0) return;
      pick(i);
      drag = py;
      c.setPointerCapture?.(e.pointerId);
    };
    c.onpointermove = (e) => {
      if (drag === null) return;
      const [, py] = point(e);
      while (Math.abs(py - drag) >= 30) {
        const plus = py < drag;
        const b = plus ? up : down;
        if (b.disabled) {
          drag = py;
          break;
        }
        b.click();
        drag += plus ? -30 : 30;
      }
    };
    c.onpointerup = c.onpointercancel = () => {
      drag = null;
    };
    loop((dt, now) => {
      if (!play) return;
      clock = Math.max(clock + dt, (now - startedAt) / 1000 || 0);
      if (clock >= (play === 'song' ? f.phrase.length * 0.28 + 1 : 2.4)) play = null;
      draw();
    });
    function suspend() {
      silence();
      drag = null;
      draw();
    }
    window.addEventListener('blur', suspend);
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) suspend();
    });
    guide(
      'Tune every string to zero cents. A peg can tighten one string and loosen another. Select 1–5, turn with up/down or drag a string vertically. Compare (A) plays the reference then your string. Together (D) reveals beating. G plays the melody, Esc stops it. M switches to an independent by-ear challenge with a visual beat display. Match the turn target for three stars. H helps for one. U undoes, R retries, V reviews the best with left/right. N/P switch pieces.',
    );
    visit(0);
  }
  if (typeof module !== 'undefined')
    module.exports = { harp, songs, pitch, shift, pulse, render, errors, replay, tune, solve, dist };
  else root.Cabinets.games.harp = harp;
})(globalThis);
