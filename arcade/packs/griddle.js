(function (root) {
  'use strict';
  const menu = {
    p: ['Pancake', '#ffd089', [2.4, 1.8]],
    e: ['Egg', '#fff3d3', [2.2]],
    t: ['Toast', '#f8b869', [1.7, 1.7]],
    b: ['Bacon', '#ff8a7f', [1.6, 1.5, 1.3]],
    w: ['Waffle', '#e8ad5e', [3.2, 2.6]],
  };
  // Each lane is a ticket rail. A new ticket starts after a short cooling break.
  const tick = 0.05;
  const shifts = [
    ['First order', ['pp', '', ''], 1, 1.1],
    ['Early birds', ['ep', 'pe', ''], 1, 1],
    ['Toast club', ['tet', 'pte', ''], 1, 0.88],
    ['Hash house', ['bep', 'pbt', ''], 1, 0.8],
    ['Three burners', ['pe', 'et', 'tp'], 1, 0.98],
    ['Maple avenue', ['wtp', 'pep', 'etw'], 1, 0.86],
    ['The night train', ['bpb', 'twt', 'pee'], 1, 0.81],
    ['Full moon', ['etwp', 'wbpe', 'tebt'], 1.06, 0.75],
    ['After the show', ['bwpt', 'petb', 'wtbw'], 1.1, 0.68],
    ['Last call', ['bwpbt', 'wtetb', 'ptbwe'], 1.15, 0.64],
  ];
  function kitchen(i) {
    const [title, base, rate, span] = shifts[i];
    const rails = base.map((line) => (i < 4 ? line : line + [...line].reverse().join('')));
    const total = rails.join('').length;
    return {
      title,
      rails,
      rate,
      span,
      total,
      need: Math.ceil(total * 0.75),
      time: 0,
      served: 0,
      perfect: 0,
      chain: 0,
      best: 0,
      pans: rails.map((line, j) => ({
        ticket: 0,
        side: 0,
        elapsed: -j * 1.05,
        clean: true,
        note: '',
        until: 0,
      })),
    };
  }
  function recipe(a, j) {
    return menu[a.rails[j][a.pans[j].ticket]];
  }
  function target(a, j) {
    const item = recipe(a, j);
    return item ? item[2][a.pans[j].side] : 0;
  }
  function status(a, j) {
    const pan = a.pans[j];
    if (!recipe(a, j)) return 'done';
    if (pan.elapsed < 0) return 'next';
    const d = pan.elapsed - target(a, j);
    return d < -a.span
      ? 'cook'
      : d < -a.span * 0.4
        ? 'ready'
        : d <= a.span * 0.4
          ? 'gold'
          : d <= a.span
            ? 'ready'
            : 'burn';
  }
  function done(a) {
    return a.pans.every((p, j) => !recipe(a, j));
  }
  function resolve(a, j, hit) {
    const p = a.pans[j],
      state = status(a, j);
    if (state === 'done' || state === 'next') return false;
    const good = hit && (state === 'ready' || state === 'gold');
    p.clean &&= state === 'gold';
    p.note = !good ? (hit ? 'Too soon' : 'Burnt') : state === 'gold' ? 'Perfect' : 'Good';
    p.until = a.time + 0.65;
    if (good && p.side + 1 < recipe(a, j)[2].length) {
      p.side++;
      p.elapsed = 0;
      return true;
    }
    if (good) {
      a.served++;
      a.chain++;
      a.best = Math.max(a.best, a.chain);
      if (p.clean) a.perfect++;
      p.note = p.clean ? '★ Served' : 'Served';
    } else a.chain = 0;
    p.ticket++;
    p.clean = true;
    p.elapsed = -1.1;
    p.side = 0;
    return true;
  }
  function advance(a, seconds) {
    if (done(a)) return;
    const step = seconds * a.rate * 0.8;
    a.time += step;
    for (let j = 0; j < 3; j++) {
      const p = a.pans[j];
      if (!recipe(a, j)) continue;
      p.elapsed += step;
      if (status(a, j) === 'burn') resolve(a, j, false);
    }
  }
  function medal(a) {
    return a.served < a.need ? 0 : a.perfect === a.total ? 3 : a.served === a.total ? 2 : 1;
  }

  function restore(i, save) {
    const a = kitchen(i);
    let j = 0;
    for (let t = 0; t <= save.t && !done(a); t++) {
      if (t) advance(a, tick);
      while (j < save.hits.length && Math.floor(save.hits[j] / 3) === t) {
        resolve(a, save.hits[j] % 3, true);
        j++;
      }
    }
    return a;
  }
  function griddle(u) {
    const { s, canvas, button, metrics, score, hotkeys, say, guide, loop, keys } = u;
    const { c, point, ctx, rect, text, line, dot, bg } = canvas(
      'Three griddles. Tap a pan in the green or gold zone to flip or serve.',
      690,
      444,
    );
    const cream = '#fff1cc',
      gold = '#ffd665',
      mint = '#87f2b2',
      pink = '#ff8a87',
      ink = '#19162b';
    let a,
      active = false,
      paused = false,
      clock = 0,
      ask = false;
    const save = () => s.runs[s.page];
    const pans = [0, 1, 2].map((j) => button('Pan ' + (j + 1), () => tap(j)));
    for (const b of pans) b.style.minWidth = '7.4em';
    const start = button('Open diner', go, keys, 'primary'),
      slow = button('Practice', pace),
      retry = button('Retry', retryShift),
      prev = button('‹ Shift', () => page(-1)),
      next = button('Shift ›', () => page(1));
    function load() {
      a = restore(s.page, save());
      active = false;
      clock = 0;
      paused = !!(save().t || save().hits.length) && !done(a);
      update();
    }
    function page(n) {
      if (active || !shifts[s.page + n]) return;
      s.page += n;
      load();
    }
    function pace() {
      if (active || paused) return;
      save().slow = !save().slow;
      if (done(a)) clear();
      else update();
    }
    function go() {
      if (done(a)) {
        clear();
        return;
      }
      if (active) {
        pause();
        return;
      }
      active = true;
      paused = false;
      update();
    }
    function pause() {
      if (active) {
        paused = true;
        active = false;
        update();
      }
    }
    function clear() {
      s.runs[s.page] = { slow: save().slow, t: 0, hits: [] };
      load();
    }
    function retryShift() {
      if (active || !paused) return;
      if (paused && !ask) {
        update('Retry again to discard the paused shift.', true);
        return;
      }
      clear();
    }
    function finish(actions = 0) {
      active = false;
      paused = false;
      if (!save().slow) {
        s.medals[s.page] = Math.max(s.medals[s.page], medal(a));
        s.streak[s.page] = Math.max(s.streak[s.page], a.best);
      }
      update('', false, actions);
    }
    function tap(j) {
      if (!active || !recipe(a, j)) return;
      const p = a.pans[j];
      if (p.elapsed < 0 || (p.side && p.elapsed < 0.22)) return;
      if (resolve(a, j, true)) {
        save().hits.push(3 * save().t + j);
        if (done(a)) finish(1);
        else update('', false, 1);
      }
    }
    function stats() {
      metrics(
        ['Shift', s.page + 1 + '/10'],
        ['Serve', a.served + ' / ' + a.need],
        ['Perfect', a.perfect],
        ['Streak', a.chain],
      );
    }
    const ranks = ['Missed quota', 'Bronze', 'Silver', 'Gold'];
    function update(msg = '', confirm = false, actions = 0) {
      ask = confirm;
      stats();
      const over = done(a),
        rank = medal(a);
      start.textContent = over ? 'Replay' : active ? 'Pause' : paused ? 'Resume' : 'Open diner';
      pans.forEach((b, j) => {
        b.disabled = !active || !recipe(a, j);
        b.textContent = j + 1 + ' · ' + (recipe(a, j)?.[0] || 'Closed');
      });
      slow.disabled = active || paused;
      slow.textContent = save().slow ? 'Normal speed' : 'Practice';
      retry.hidden = !paused;
      retry.textContent = ask ? 'Confirm retry' : 'Retry';
      prev.disabled = active || !s.page;
      next.disabled = active || s.page === 9;
      next.className = over && rank ? 'primary' : '';
      say(
        msg ||
          (over
            ? (save().slow ? 'Practice · ' : '') +
              ranks[rank] +
              ' · ' +
              a.served +
              ' of ' +
              a.total +
              ' served. ' +
              (save().slow
                ? 'Switch to normal speed to earn medals.'
                : rank === 3
                  ? 'Every side perfect!'
                  : rank === 2
                    ? 'Aim for the gold strip on every flip.'
                    : 'Serve every plate for silver.')
            : paused
              ? 'Service paused. Resume when ready.'
              : !active
                ? save().slow
                  ? 'Practice runs at half speed. Medals stay unchanged.'
                  : 'Open the diner. Tap a pan when its marker reaches green. Hit gold for a perfect side.'
                : 'Wait for green. Tap once per side. Watch for a second or third flip.'),
      );
      score(s.medals.filter(Boolean).length, actions);
      draw();
    }
    function food(k, x, y, brown) {
      if (k === 'b') {
        for (let n = -1; n <= 1; n++)
          for (let j = 0; j < 10; j++) {
            const yy = y - 48 + j * 10,
              xx = x + n * 37 + 5 * Math.sin(j * 1.4);
            rect(xx - 14, yy, 29, 11, brown ? '#a53b3d' : '#ec7265');
            rect(xx - 7, yy, 7, 11, '#ffd9b3');
          }
      } else if (k === 'e') {
        for (let j = 0; j < 8; j++)
          dot(x + 31 * Math.cos(j * 0.785), y + 28 * Math.sin(j * 0.785), 26, cream);
        dot(x - 4, y, 25, '#ed9339');
        dot(x - 4, y - 4, 22, gold);
        dot(x - 12, y - 11, 6, cream);
      } else if (k === 't') {
        rect(x - 42, y - 39, 84, 86, '#b05b3d');
        dot(x, y - 36, 28, '#b05b3d');
        rect(x - 36, y - 35, 72, 75, brown ? '#dd8e4c' : cream);
        dot(x, y - 31, 24, brown ? '#dd8e4c' : cream);
        rect(x - 12, y - 9, 25, 21, gold);
      } else {
        dot(x, y + 4, 55, '#a95932');
        dot(x, y, 54, brown ? '#da863d' : '#ffbf6e');
        if (k === 'w')
          for (let i = -2; i <= 2; i++)
            for (let j = -2; j <= 2; j++)
              if (i * i + j * j < 7) rect(x + i * 18 - 6, y + j * 18 - 6, 12, 12, '#b6622c');
        if (k === 'p') {
          dot(x - 7, y - 6, 35, brown ? '#b76233' : '#ec9f4c');
          for (let n = 0; n < 15; n++)
            dot(x + 44 * Math.cos(n * 2), y + 44 * Math.sin(n * 2), 3, '#bd7337');
        }
        rect(x - 14, y - 11, 28, 22, gold);
        rect(x - 12, y - 10, 24, 5, cream);
      }
    }
    function cues() {
      for (let j = 0; j < 3; j++) {
        const r = recipe(a, j),
          v = status(a, j);
        const ready = active && (v === 'ready' || v === 'gold');
        const title =
          j +
          1 +
          ' · ' +
          (ready
            ? (v === 'gold' ? '★' : '') + (a.pans[j].side + 1 === r[2].length ? 'Serve' : 'Flip')
            : r?.[0] || 'Closed');
        if (pans[j].textContent !== title) pans[j].textContent = title;
        const col = ready ? (v === 'gold' ? gold : mint) : '';
        if (pans[j].cue !== col) {
          pans[j].cue = col;
          pans[j].style.backgroundColor = col;
          pans[j].style.color = ready ? ink : '';
        }
      }
    }
    function draw() {
      cues();
      bg('#17182e');
      text(a.title.toUpperCase(), 16, 23, 22, cream, 'left');
      const best = s.medals[s.page];
      text(
        save().slow
          ? 'PRACTICE'
          : best
            ? ranks[best].toUpperCase() + ' · ' + s.streak[s.page] + ' STREAK'
            : 'GOAL ' + a.need + ' OF ' + a.total,
        674,
        23,
        20,
        gold,
        'right',
      );
      a.pans.forEach((p, j) => {
        const x = 115 + 230 * j,
          r = recipe(a, j),
          mode = status(a, j),
          note = p.until > a.time ? p.note : '';
        rect(x - 109, 47, 218, 382, j === 1 ? '#34304a' : '#292940');
        rect(x - 105, 51, 210, 51, cream);
        text(j + 1 + '  ' + (r ? r[0].toUpperCase() : 'CLOSED'), x, 77, 24, ink);
        const up = menu[a.rails[j][p.ticket + 1]];
        text(up ? 'Next ' + up[0] : r ? 'Last plate' : '', x, 123, 19, cream);
        rect(x + 50, 213, 47, 21, '#605879');
        dot(x, 221, 87, mode === 'gold' ? gold : mode === 'ready' ? mint : '#645773');
        dot(x, 221, 80, '#151728');
        dot(x, 221, 71, '#23243c');
        if (r && mode !== 'next') {
          const f = p.side && p.elapsed < 0.42 ? p.elapsed / 0.42 : 1;
          ctx.save();
          ctx.translate(x, 221 - 25 * Math.sin(f * Math.PI));
          ctx.scale(1, Math.max(0.08, Math.abs(Math.cos(f * Math.PI))));
          food(a.rails[j][p.ticket], 0, 0, p.side > 0);
          ctx.restore();
        }
        if (mode === 'next')
          text(Math.ceil(-p.elapsed / (a.rate * (save().slow ? 0.4 : 0.8))), x, 221, 36, cream);
        if (mode === 'done') text(a.rails[j] ? 'DONE' : '—', x, 221, 26, mint);
        if (note) {
          rect(x - 95, 242, 190, 36, ink);
          text(note, x, 260, 21, ['Burnt', 'Too soon'].includes(note) ? pink : gold);
        }
        const d = target(a, j),
          step = mode === 'ready' || mode === 'gold',
          last = r && p.side + 1 === r[2].length;
        if (r) {
          text(
            p.side +
              1 +
              '/' +
              r[2].length +
              '  ' +
              (mode === 'next' ? 'SOON' : step ? (last ? 'SERVE!' : 'FLIP!') : 'WAIT'),
            x,
            329,
            24,
            mode === 'gold' ? gold : step ? mint : cream,
          );
          const scale = 182 / (d + a.span),
            start = x - 91;
          rect(start, 358, 182, 27, ink);
          rect(start + (d - a.span) * scale, 358, a.span * 2 * scale, 27, mint);
          rect(start + (d - 0.4 * a.span) * scale, 358, a.span * 0.8 * scale, 27, gold);
          const q = start + Math.max(0, p.elapsed) * scale;
          rect(q - 5, 350, 10, 43, ink);
          rect(q - 3, 350, 6, 43, cream);
          text(p.ticket + 1 + ' / ' + a.rails[j].length, x, 409, 18, cream);
        } else text(p.ticket ? 'All orders in' : 'Off duty', x, 370, 21, cream);
      });
      if (done(a) || paused) {
        rect(0, 156, 690, 123, '#16162af5');
        text(paused ? 'PAUSED' : ranks[medal(a)].toUpperCase(), 345, 196, 34, gold);
        text(
          paused
            ? 'Resume to keep cooking'
            : a.served + ' served  ·  ' + a.perfect + ' perfect  ·  ' + a.best + ' streak',
          345,
          241,
          23,
          cream,
        );
      }
    }
    c.onpointerdown = (e) => {
      const [x, y] = point(e);
      if (y >= 47 && y < 430 && x >= 0 && x < 690) tap(Math.floor(x / 230));
    };
    hotkeys({
      1: () => tap(0),
      2: () => tap(1),
      3: () => tap(2),
      p: go,
      x: go,
      r: retryShift,
      b: () => page(-1),
      n: () => page(1),
      s: pace,
    });
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) pause();
    });
    window.addEventListener('pagehide', pause);
    window.addEventListener('blur', pause);
    guide(
      'Open with X. Hit 1, 2 or 3 or tap a pan when the marker reaches green. Each tap flips or serves one side. Eggs take one tap, bacon takes three and the rest take two. Early taps spoil the plate. Bronze needs the quota, silver needs every plate and gold needs every side in the yellow strip. P pauses, S toggles half-speed practice before opening, B and N change shifts while paused. Each shift saves separately.',
    );
    load();
    loop((dt) => {
      if (!active) return;
      clock += dt * (save().slow ? 0.5 : 1);
      while (clock + 1e-9 >= tick && active) {
        clock -= tick;
        save().t++;
        const count = a.pans.reduce((n, p) => n + p.ticket, 0);
        advance(a, tick);
        if (done(a)) {
          finish();
          return;
        }
        if (a.pans.reduce((n, p) => n + p.ticket, 0) > count) update();
        else if (save().t % 10 === 0) score(s.medals.filter(Boolean).length);
      }
      draw();
    });
  }
  if (typeof module !== 'undefined')
    module.exports = {
      griddle,
      kitchen,
      advance,
      resolve,
      restore,
      status,
      done,
      medal,
      target,
      shifts,
      tick,
    };
  else root.Cabinets.games.griddle = griddle;
})(globalThis);
