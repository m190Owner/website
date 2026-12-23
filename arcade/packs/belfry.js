(function (root) {
  'use strict';
  const scale = 'CDEGAB';
  const masks = Array.from({ length: 31 }, (_, i) => i + 1).filter((n) => !(n & (n >> 1)));
  const cost = (n) => n.toString(2).split('1').length - 1;
  function change(row, n) {
    const a = [...row];
    for (let i = 0; i < 5; i++) if (n & (1 << i)) [a[i], a[i + 1]] = [a[i + 1], a[i]];
    return a.join('');
  }
  function fits(row, cue) {
    return [...cue].every((v, i) => v === '.' || v === row[i]);
  }
  function replay(f, log) {
    let row = scale,
      spent = 0;
    const rows = [];
    for (const m of log) {
      if (!masks.includes(m) || rows.length === f.cues.length) break;
      const next = change(row, m);
      if (!fits(next, f.cues[rows.length])) break;
      spent += cost(m);
      row = next;
      rows.push(row);
    }
    return { rows, spent, row, done: rows.length === f.cues.length };
  }
  // A suffix depends only on the current bell order and the next cue.
  function solve(f, r = replay(f, [])) {
    const cache = new Map();
    function best(row, i) {
      if (i === f.cues.length) return { cost: 0, path: [], ways: 1 };
      const key = row + i;
      if (cache.has(key)) return cache.get(key);
      let out = null;
      for (const m of masks) {
        const a = change(row, m);
        if (!fits(a, f.cues[i])) continue;
        const b = best(a, i + 1);
        if (!b) continue;
        const total = b.cost + cost(m);
        if (!out || total < out.cost) out = { cost: total, path: [m, ...b.path], ways: b.ways };
        else if (total === out.cost) out.ways += b.ways;
      }
      cache.set(key, out);
      return out;
    }
    return best(r.row, r.rows.length);
  }
  const songs = [
    { name: 'First call', cues: ['DCGEAB', 'DGCEBA'], par: 4 },
    { name: 'Day watch', cues: ['.E..BA', '...B..', 'E.B...'], par: 5 },
    { name: 'Abbey', cues: ['D....B', '..C.E.', '.DACB.'], par: 7 },
    { name: 'North wind', cues: ['..D.B.', 'E..B..', 'EDC.AG'], par: 6 },
    { name: 'Roundelay', cues: ['D..G..', '...E.B', '....B.', 'G..DA.'], par: 8 },
    { name: 'Tollgate', cues: ['.E...B', 'E...B.', '.EA...', 'EC.A.D'], par: 10 },
    { name: 'Runaway', cues: ['..D...', '.....G', '...E..', '.A....', 'A...EG'], par: 8 },
    { name: 'Long peal', cues: ['....B.', '.G....', '...A..', 'G.....', 'DG..C.'], par: 10 },
    { name: 'Starfall', cues: ['...A..', 'C.....', '...A..', '....A.', '...C..', '.BEC.A'], par: 8 },
    { name: 'Solstice', cues: ['.....B', 'C.....', '....G.', '....B.', 'A.....', '.AB.G.'], par: 9 },
    {
      name: 'Silver rain',
      cues: ['....B.', '...E..', '...G..', '...E..', 'C.....', 'G.....', 'C.BA..'],
      par: 11,
    },
    { name: 'Final call', cues: ['......', '......', '......', '......', '......', 'BAGEDC'], par: 15 },
  ];
  songs.push({ name: 'Free play', cues: Array(8).fill('......'), par: 0 });
  const hz = [261.63, 293.66, 329.63, 392, 440, 493.88];
  function belfry(u) {
    const { s, score, metrics, canvas, button, guide, hotkeys, say, loop } = u;
    const { ctx, c, point, rect, text, dot, line } = canvas('Ring the bells in order', 810, 480);
    const hues = ['#ff9075', '#ffd571', '#b5e988', '#62e3e0', '#80baff', '#de9afc'];
    const hue = (v) => hues[scale.indexOf(v)] || '#786987';
    const ink = '#1b1330',
      white = '#fff7dc',
      gold = '#ffce6d',
      green = '#89f3bd',
      red = '#ff9075';
    const log = () => s.logs[s.page],
      best = () => s.best[s.page];
    let f,
      r,
      m = 0,
      notice = '',
      preview = '',
      cue = '',
      audio = null,
      performance = null;
    const stars = (song, a) => {
      const x = replay(song, a);
      return x.done ? 1 + Number(x.spent <= song.par + 2) + Number(x.spent <= song.par) : 0;
    };
    function stop() {
      if (performance?.gain) performance.gain.disconnect();
      performance = null;
    }
    function listen(rows) {
      stop();
      const notes = rows.join('');
      if (!notes.length) return;
      performance = { notes, rows, index: -1, elapsed: 0 };
      if (!s.mute && root.AudioContext) {
        try {
          audio ??= new root.AudioContext();
          if (audio.state === 'suspended') audio.resume().catch(() => {});
          const bus = (performance.gain = audio.createGain());
          bus.connect(audio.destination);
          performance.origin = audio.currentTime + 0.04;
          for (const [i, v] of [...notes].entries()) {
            const t = performance.origin + i * 0.23;
            for (const [ratio, volume, decay] of [
              [1, 0.105, 0.88],
              [2.02, 0.032, 0.43],
              [3.1, 0.013, 0.29],
            ]) {
              const src = audio.createOscillator(),
                amp = audio.createGain();
              src.frequency.value = hz[scale.indexOf(v)] * ratio;
              amp.gain.setValueAtTime(0.0001, t);
              amp.gain.exponentialRampToValueAtTime(volume, t + 0.008);
              amp.gain.exponentialRampToValueAtTime(0.0001, t + decay);
              src.connect(amp);
              amp.connect(bus);
              src.start(t);
              src.stop(t + decay + 0.01);
            }
          }
        } catch {
          say('Audio unavailable. Follow the highlighted notes.');
        }
      }
    }
    function bell(v, x, y, lit) {
      const col = hue(v);
      if (lit) dot(x, y, 44, white);
      dot(x, y + 30, 9, gold);
      rect(x - 5, y - 43, 10, 22, gold);
      dot(x, y - 8, 28, col);
      rect(x - 28, y - 8, 56, 28, col);
      rect(x - 34, y + 15, 68, 10, col);
      rect(x - 18, y - 22, 6, 10, white);
      text(v, x, y, 30, ink);
    }
    const x = (i) => 62 + 90 * i;
    function draw() {
      rect(0, 0, 810, 480, ink);
      rect(18, 19, 538, 12, '#965560');
      const n = performance?.index ?? -1;
      for (let i = 0; i < 6; i++) {
        line(x(i), 26, x(i), 63, gold, 3);
        bell(r.row[i], x(i), 83, performance?.notes[n] === r.row[i]);
        const dest = m & (1 << i) ? i + 1 : m & (1 << (i - 1)) ? i - 1 : i;
        line(x(i), 128, x(dest), 241, hue(r.row[i]), 5);
        rect(x(i) - 36, 241, 72, 63, hue(preview[i]));
        text(preview[i], x(i), 274, 34, ink);
        const color = cue[i] === '.' ? white : preview[i] === cue[i] ? green : red;
        rect(x(i) - 36, 324, 72, 60, color);
        rect(x(i) - 32, 328, 64, 52, ink);
        text(cue[i] === '.' ? '·' : cue[i], x(i), 357, 34, color);
      }
      for (let i = 0; i < 5; i++) {
        const a = x(i) + 45,
          on = m & (1 << i);
        dot(a, 185, 31, on ? gold : '#593962');
        text(i + 1 + (on ? '×' : '='), a, 186, 24, on ? ink : white);
      }
      text(r.done ? (f.par ? '★'.repeat(stars(f, log())) : 'Complete') : f.name, 287, 422, 29, gold);
      text(
        r.done ? 'Listen to your piece' : f.par ? 'Match the outlined notes' : 'Write eight rows',
        287,
        457,
        22,
        white,
      );
      rect(575, 15, 220, 450, '#322445');
      const sheet = performance?.rows.length > 1 ? performance.rows : r.rows;
      text(sheet !== r.rows ? 'REPLAY' : 'SCORE', 685, 43, 23, white);
      for (let j = 0; j < f.cues.length; j++) {
        const y = 85 + j * 45,
          a = sheet[j] || f.cues[j];
        if (j === sheet.length) rect(579, y - 21, 212, 42, gold);
        for (let i = 0; i < 6; i++) {
          const cx = 600 + 34 * i;
          const live = n >= 0 && performance.notes.length > 6 && Math.floor(n / 6) === j && i === n % 6;
          rect(cx - 15, y - 17, 30, 34, live ? white : j < sheet.length ? hue(a[i]) : ink);
          text(a[i], cx, y + 1, 24, live || j < sheet.length ? ink : hue(a[i]));
        }
      }
      text(n >= 0 ? '♪  ' + performance.notes[n] : s.mute ? 'SILENT' : '♪  ON', 685, 448, 22, gold);
    }
    function show(action = 0) {
      r = replay(f, log());
      cue = f.cues[r.rows.length] || '......';
      preview = change(r.row, m);
      if (r.done && f.par && (!best().length || r.spent < replay(f, best()).spent))
        s.best[s.page] = log().slice();
      metrics(
        ['Piece', f.name],
        ['Rows', r.rows.length + '/' + f.cues.length],
        ['Swaps', r.spent + ' + ' + (m ? cost(m) : 0)],
        ['Par', f.par || '—'],
      );
      swaps.forEach((b, i) => {
        b.disabled = r.done;
        b.textContent = i + 1 + ' ' + r.row[i] + r.row[i + 1] + (m & (1 << i) ? ' ✓' : '');
      });
      ring.disabled = r.done || !m || !fits(preview, cue);
      undo.disabled = retry.disabled = !log().length && !m;
      hint.disabled = r.done || !f.par;
      hear.disabled = !log().length;
      mute.textContent = s.mute ? 'Sound off' : 'Sound on';
      record.disabled = !best().length;
      const message =
        notice ||
        (r.done
          ? f.par
            ? 'Peal complete! ' + stars(f, log()) + '/3 stars. Listen or press N.'
            : 'Piece complete. Listen or undo to edit.'
          : !m
            ? 'Swap neighboring bells. Match ' + cue.split('').join(' ') + ' · dots are free.'
            : ring.disabled
              ? 'Adjust the red notes. Each bell can swap once per row.'
              : 'Ready. Ring this row with Enter.');
      say(message);
      c.setAttribute(
        'aria-label',
        message +
          ' Current ' +
          [...r.row].join(' ') +
          '. Preview ' +
          [...preview].join(' ') +
          '. Target ' +
          [...cue].join(' '),
      );
      draw();
      score(
        s.best.reduce((sum, a, i) => sum + (songs[i].par ? stars(songs[i], a) : 0), 0),
        action,
      );
    }
    function select(i) {
      if (r.done) return;
      stop();
      notice = '';
      const bit = 1 << i;
      m = (m & ~((bit * 2) | (bit >> 1))) ^ bit;
      s.pending[s.page] = m;
      show();
    }
    const swaps = Array.from({ length: 5 }, (_, i) => button('Swap', () => select(i)));
    const ring = button('Ring row', () => {
      log().push(m);
      m = s.pending[s.page] = 0;
      notice = '';
      listen([preview]);
      show(1);
    });
    const undo = button('Undo', () => {
      stop();
      if (!m) log().pop();
      m = s.pending[s.page] = 0;
      notice = '';
      show();
    });
    const retry = button('Retry', () => {
      log().length = 0;
      s.pending[s.page] = 0;
      open(0);
    });
    const hint = button('Hint', () => {
      const a = solve(f, r);
      notice = a
        ? 'A shortest finish starts with pairs ' +
          swaps
            .map((_, i) => i + 1)
            .filter((i) => a.path[0] & (1 << (i - 1)))
            .join(' and ') +
          '.'
        : 'This order blocks a later row. Undo the last change.';
      show();
    });
    button('Preview', () => listen([preview]));
    const hear = button('Listen', () => listen(r.rows));
    const record = button('Best take', () => listen(replay(f, best()).rows));
    const mute = button('Sound', () => {
      s.mute = !s.mute;
      stop();
      show();
    });
    button('Previous', () => open(-1));
    button('Next piece', () => open(1));
    function open(d) {
      stop();
      notice = '';
      s.page = (s.page + d + songs.length) % songs.length;
      f = songs[s.page];
      const a = replay(f, log());
      log().length = a.rows.length;
      m = s.pending[s.page] = !a.done && masks.includes(s.pending[s.page]) ? s.pending[s.page] : 0;
      show();
    }
    c.onpointerdown = (e) => {
      const [a, b] = point(e);
      if (b > 139 && b < 230 && a > 62 && a < 512) select(Math.floor((a - 62) / 90));
      else if (a < 557 && b < 139 && a > 17) listen([r.row[Math.floor((a - 17) / 90)]]);
      else if (b >= 230 && b <= 306 && a < 560) ring.click();
    };
    hotkeys({
      1: () => select(0),
      2: () => select(1),
      3: () => select(2),
      4: () => select(3),
      5: () => select(4),
      Enter: () => ring.click(),
      u: () => undo.click(),
      r: () => retry.click(),
      l: () => hear.click(),
      h: () => hint.click(),
      n: () => open(1),
      j: () => open(-1),
      m: () => mute.click(),
    });
    loop((dt) => {
      if (!performance) return;
      performance.elapsed += dt;
      const elapsed =
        performance.origin && audio.state === 'running'
          ? audio.currentTime - performance.origin
          : performance.elapsed;
      const index = Math.floor(elapsed / 0.23);
      if (elapsed > performance.notes.length * 0.23 + 0.68) {
        stop();
        draw();
      } else if (index >= 0 && index !== performance.index && index < performance.notes.length) {
        performance.index = index;
        draw();
      }
    });
    guide(
      'Ring every outlined note in order. Dots accept any bell. Toggle adjacent swaps with 1–5 or tap the cords. Overlapping swaps replace each other. Make at least one swap per row. Check future cues at right before pressing Enter. Match par for three stars, or finish within two extra swaps for two. Tap a bell to hear it. U undoes, H hints, L plays your piece, M toggles sound and J/N change pieces. Piece 13 is a free studio.',
    );
    s.best.forEach((a, i) => {
      if (!songs[i].par || !replay(songs[i], a).done || a.length !== songs[i].cues.length)
        s.best[i] = [];
    });
    open(0);
  }
  if (typeof module !== 'undefined')
    module.exports = { belfry, songs, change, solve, replay, masks, fits };
  else root.Cabinets.games.belfry = belfry;
})(globalThis);
