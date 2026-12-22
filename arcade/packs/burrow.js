(function (root) {
  'use strict';
  // Two dice pick the sum on a shaft. The third sets drill depth.
  const fields = [
    ['Honey hill', 5, 3, 0, [], 42],
    ['Blue clay', 5, 3, 1, [3, 11], 51],
    ['Lucky seven', 5, 2, 2, [], 41],
    ['Crystal lake', 4, 3, 3, [4, 10], 43],
    ['Hollow log', 5, 2, 4, [6], 40],
    ['Frost line', 4, 3, 5, [8], 49],
    ['Amber road', 5, 2, 6, [5, 9], 42],
    ['Peach pit', 4, 2, 7, [3, 11], 34],
    ['Glass roots', 4, 3, 8, [7], 48],
    ['Last lantern', 4, 2, 9, [6, 8], 39],
  ].map(([name, shifts, slots, k, closed, target]) => {
    const depth = Array.from({ length: 11 }, (_, j) =>
      closed.includes(j + 2) ? 0 : 4 + ((j * 3 + k * 5 + j * k) % 4) + (Math.abs(j - 5) < 2 ? 2 : 0),
    );
    const gems = depth.map((d, j) => (d ? 1 + ((2 * k + 3 * j + 2) % (d - 1)) : 0));
    const prize = depth.map((_, j) => (Math.abs(j - 5) >= 4 ? 7 : 3 + ((k + j) % 3)));
    return { name, shifts, slots, depth, gems, prize, target };
  });
  const initial = () => ({
    done: Array(11).fill(0),
    work: Array(11).fill(0),
    shift: 0,
    total: 0,
    haul: 0,
    brace: true,
    rolled: 0,
  });
  const strength = (n) => Math.ceil(n / 2);
  const faces = (n) => [(n % 6) + 1, (Math.floor(n / 6) % 6) + 1, (Math.floor(n / 36) % 6) + 1];
  function roll(seed, n) {
    let x = (seed + Math.imul(n + 1, 0x9e3779b9)) | 0;
    x = Math.imul(x ^ (x >>> 16), 0x7feb352d);
    x = Math.imul(x ^ (x >>> 15), 0x846ca68b);
    return ((x ^ (x >>> 16)) >>> 0) % 216;
  }
  function moves(f, r, face) {
    if (r.shift >= f.shifts) return [];
    const dice = faces(face),
      options = [];
    const slots = r.work.filter(Boolean).length;
    for (let i = 0; i < 3; i++) {
      const j = dice[(i + 1) % 3] + dice[(i + 2) % 3] - 2;
      if (!r.work[j] && slots === f.slots) continue;
      const start = r.done[j] + r.work[j],
        force = strength(dice[i]);
      for (const step of r.brace && force > 1 ? [force, 1] : [force]) {
        const end = start + step;
        if (end > f.depth[j]) continue;
        const gem = end === f.gems[j] ? f.prize[j] : 0;
        const floor = end === f.depth[j] ? 4 : 0;
        options.push({
          key: i + (step !== force ? 3 : 0),
          j,
          step,
          end,
          gem,
          floor,
          gain: step + gem + floor,
        });
      }
    }
    return options;
  }
  // All ordered triples have equal weight. A brace rescue only counts if
  // every unbraced pairing fails.
  function odds(f, r) {
    let bust = 0,
      rescue = 0;
    for (let n = 0; n < 216; n++) {
      const a = moves(f, r, n);
      if (!a.length) bust++;
      else if (a.every((m) => m.key >= 3)) rescue++;
    }
    return { bust, rescue };
  }
  function finish(r, bust) {
    return {
      ...initial(),
      shift: r.shift + 1,
      rolled: r.rolled,
      done: r.done.map((v, j) => v + (bust ? 0 : r.work[j])),
      total: r.total + (bust ? 0 : r.haul),
    };
  }
  function step(f, r, seed, key) {
    if (r.shift >= f.shifts) return;
    if (key === 6) {
      if (r.pending !== undefined || !r.haul) return;
      return finish(r, false);
    }
    if (key === 7) {
      if (r.pending !== undefined) return;
      const n = roll(seed, r.rolled);
      const next = { ...r, rolled: r.rolled + 1, pending: n };
      if (!moves(f, r, n).length) return { ...finish(next, true), bust: n, lost: r.haul };
      return next;
    }
    if (r.pending === undefined) return;
    const m = moves(f, r, r.pending).find((a) => a.key === key);
    if (!m) return;
    const work = r.work.slice();
    work[m.j] += m.step;
    return {
      work,
      done: r.done,
      shift: r.shift,
      total: r.total,
      haul: r.haul + m.gain,
      brace: r.brace && key < 3,
      rolled: r.rolled,
    };
  }
  function replay(f, seed, row) {
    let state = initial(),
      used = 0;
    for (const k of row) {
      const next = step(f, state, seed, k);
      if (!next) break;
      state = next;
      used++;
    }
    return { state, used };
  }
  function advice(f, r) {
    if (r.shift >= f.shifts) return;
    if (r.pending !== undefined) {
      const a = moves(f, r, r.pending);
      const evalMove = (m) => {
        const space = f.depth[m.j] - m.end;
        const potential = m.end < f.gems[m.j] && f.gems[m.j] - m.end <= 3 ? 1.25 : 0;
        return m.gain + potential + Math.min(3, space) * 0.22 + (m.key < 3 ? 1.3 : 0);
      };
      return a.sort((a, b) => evalMove(b) - evalMove(a))[0].key;
    }
    if (!r.haul) return 7;
    if (r.total + r.haul >= f.target) return 6;
    if (r.shift + 1 === f.shifts) return 7;
    const { bust } = odds(f, r);
    return r.haul >= Math.ceil((f.target - r.total) / (f.shifts - r.shift)) || r.haul * bust > 660
      ? 6
      : 7;
  }
  const seeds = [104, 250, 403, 552, 701, 851, 1007, 1163, 1300, 1454];
  function burrow(u) {
    const { s, stage, el, canvas, button, metrics, say, score, guide, hotkeys, loop } = u;
    const { dot, rect, line, text, bg, c, point } = canvas(
      'Mole dig site. Tap a shaft to inspect buried gems and remaining space.',
      680,
      432,
    );
    const clay = '#714035',
      honey = '#ffcb6c',
      cream = '#fff1cf',
      glow = '#91ffcb',
      pink = '#ff909a',
      ink = '#251e39',
      blue = '#8edbff';
    const panel = el('div', stage);
    panel.style.cssText =
      'max-width:710px;margin:auto;display:grid;gap:7px;padding:10px 12px;color:#fff0d6;text-align:center;font-size:14px;line-height:1.45';
    const index = () => s.page + (s.wild ? 10 : 0);
    const log = () => s.rows[index()];
    const winners = () => fields.filter((f, i) => s.high[i] >= f.target).length;
    const seed = () => (s.wild ? s.seeds[s.page] : seeds[s.page]);
    const pile = (j) => r.done[j] + r.work[j];
    const pct = (n) => ((100 * n) / 216).toFixed(1) + '%';
    let f,
      r,
      focus,
      summary = false,
      history = false,
      spin = 0;
    const x = (j) => 40 + 60 * j,
      y = (k) => 106 + 33 * (k - 1);
    const diceColor = [honey, glow, blue];
    function die(x, y, n, i) {
      rect(x - 23, y - 22, 46, 48, '#5f5373');
      rect(x - 23, y - 24, 46, 46, diceColor[i]);
      for (const [k, p] of [
        [1, [0, 0]],
        [2, [-1, -1]],
        [2, [1, 1]],
        [4, [1, -1]],
        [4, [-1, 1]],
        [6, [-1, 0]],
        [6, [1, 0]],
      ]) {
        if (k === 1 ? n % 2 : n >= k) dot(x + p[0] * 13, y + p[1] * 13 - 1, 4, ink);
      }
    }
    function draw() {
      bg('#23263e');
      rect(0, 79, 680, 353, '#402838');
      for (let j = 0; j < 120; j++) rect((j * 113) % 680, 85 + ((j * 77) % 343), 13, 3, clay);
      rect(0, 68, 680, 11, '#82995a');
      const dice = r.pending ?? r.bust;
      text(s.page + 1 + ' · ' + f.name, 11, 29, 22, cream, 'left');
      if (dice !== undefined) {
        const a = faces(dice);
        for (let i = 0; i < 3; i++) die(282 + i * 62, 26 - Math.round(2 * Math.sin(spin * 38)), a[i], i);
      } else text(s.wild ? 'SHUFFLED' : 'CONTRACT', 340, 30, 22, honey);
      text(r.brace ? 'Brace ready' : 'Brace used', 666, 29, 20, r.brace ? glow : pink, 'right');
      for (let j = 0; j < 11; j++) {
        const h = f.depth[j],
          a = x(j);
        if (j === focus) rect(a - 28, 54, 56, 343, '#ffffff21');
        rect(a - 24, 54, 48, 32, h ? (r.work[j] ? glow : honey) : '#a86a69');
        text(j + 2, a, 70, 24, ink);
        if (h === 0) {
          text('×', a, 108, 30, pink);
          continue;
        }
        for (let k = 1; k <= h; k++) {
          const b = y(k);
          const dug = k <= r.done[j],
            work = !dug && k <= pile(j);
          rect(a - 24, b - 15, 48, 30, dug ? ink : work ? '#1c7564' : k % 2 ? clay : '#884f43');
          if (work || dug) {
            line(a - 11, b - 16, a - 11, b + 16, work ? glow : '#84678a', 3);
            line(a + 11, b - 16, a + 11, b + 16, work ? glow : '#84678a', 3);
            line(a - 11, b, a + 11, b, work ? glow : '#84678a', 3);
          } else if (k === f.gems[j]) {
            for (let z = -13; z <= 13; z++)
              rect(a - 18 + Math.abs(z), b + z, 36 - Math.abs(z) * 2, 1, blue);
            text(f.prize[j], a, b, 20, ink);
          } else if (k === h) text('+4', a, b, 20, honey);
          else dot(a - 8 + ((j + k * 4) % 16), b, 3, '#bf7e59');
        }
        if (r.work[j]) {
          const b = y(pile(j));
          dot(a, b, 16, ink);
          dot(a, b + 6, 9, '#d88c82');
          dot(a - 6, b - 3, 3, cream);
          dot(a + 6, b - 3, 3, cream);
          rect(a - 16, b - 14, 32, 6, honey);
          rect(a - 10, b - 21, 20, 9, honey);
          dot(a, b - 16, 5, cream);
        }
      }
      rect(0, 397, 680, 35, ink);
      text('Rigs ' + r.work.filter(Boolean).length + '/' + f.slots, 12, 415, 21, glow, 'left');
      text('Best ' + s.high[index()], 334, 415, 21, cream);
      text('Contracts ' + winners() + '/10', 666, 415, 21, honey, 'right');
    }
    function desc(m) {
      return (
        'Shaft ' +
        (m.j + 2) +
        ' · dig ' +
        m.step +
        ' · +' +
        m.gain +
        (m.gem ? ' gem' : m.floor ? ' floor' : '')
      );
    }
    function inspect(j) {
      if (j < 0 || j > 10) return;
      focus = j;
      draw();
      const d = f.depth[j];
      say(
        'Shaft ' +
          (j + 2) +
          ' · ' +
          (!d
            ? 'Closed.'
            : d -
              pile(j) +
              ' steps left. ' +
              (f.gems[j] > pile(j)
                ? 'Land ' + (f.gems[j] - pile(j)) + ' down for a +' + f.prize[j] + ' gem.'
                : 'Gem passed.') +
              ' Finish exactly for +4.'),
      );
    }
    function row() {
      const d = el('div', panel);
      d.style.cssText = 'display:flex;gap:6px;flex-wrap:wrap;justify-content:center';
      return d;
    }
    function render(msg = '', action = 0) {
      const done = r.shift >= f.shifts,
        pending = r.pending !== undefined;
      metrics(
        ['Shift', Math.min(f.shifts, r.shift + 1) + '/' + f.shifts],
        ['In cart', r.haul],
        ['Bank', r.total + '/' + f.target],
        ['Bust risk', done ? 'Done' : pending ? 'Choose' : pct(summary.bust)],
      );
      panel.replaceChildren();
      if (done) {
        el(
          'strong',
          panel,
          (r.total >= f.target ? 'Contract filled! ' : 'Short by ' + (f.target - r.total) + '. ') +
            r.total +
            ' points banked.',
        ).style.color = honey;
        button(s.wild ? 'Shuffle again' : 'Retry contract', restart, panel);
      } else if (pending) {
        const dice = faces(r.pending),
          opts = moves(f, r, r.pending);
        el('div', panel, 'Pick a drill die. The other two add up to the shaft number.');
        const tray = row();
        opts.sort((a, b) => a.key - b.key);
        for (const m of opts) {
          const slim = m.key >= 3,
            i = m.key % 3;
          const same = opts.filter((o) => o.j === m.j && o.step === m.step);
          if (same[0] !== m) continue;
          const shortcut = same.map((o) => o.key + 1).join('/');
          const b = button(
            shortcut + ' · ' + (slim ? 'Brace' : 'Drill') + ' ' + dice[i] + '  →  ' + desc(m),
            () => play(m.key),
            tray,
          );
          b.style.cssText =
            'flex:1 1 280px;padding:10px 5px;font-size:14px;color:' +
            diceColor[i] +
            ';border-color:' +
            (slim ? '#5a557a' : diceColor[i]);
          b.onfocus = b.onpointerenter = () => {
            focus = m.j;
            draw();
          };
        }
      } else {
        el(
          'div',
          panel,
          'Fair dice · ' +
            summary.bust +
            ' of 216 rolls bust. ' +
            (summary.rescue ? summary.rescue + ' more need your brace.' : '') +
            (r.haul ? ' ' + r.haul + ' at risk.' : ''),
        );
        const d = row();
        const rollBtn = button('Roll dice', () => play(7), d);
        rollBtn.style.cssText = 'color:#142322;background:' + glow + ';min-width:110px';
        const take = button('Bank ' + r.haul, () => play(6), d);
        take.disabled = !r.haul;
        if (r.haul) take.style.color = honey;
      }
      if (history) {
        let past = initial(),
          shift = 1,
          events = [];
        for (const key of log()) {
          const next = step(f, past, seed(), key);
          if (key < 6) {
            const m = moves(f, past, past.pending).find((m) => m.key === key);
            events.push((m.key >= 3 ? 'Brace · ' : '') + desc(m));
          }
          if (next.shift > past.shift) {
            el(
              'div',
              panel,
              shift +
                '. ' +
                events.join(' / ') +
                ' — ' +
                (next.bust !== undefined ? 'lost ' + next.lost : 'banked ' + past.haul),
            ).style.color = next.bust !== undefined ? pink : glow;
            events = [];
            shift++;
          }
          past = next;
        }
        if (events.length) el('div', panel, shift + '. ' + events.join(' / '));
      }
      mode.textContent = s.wild ? 'Contracts' : 'Shuffled play';
      undo.disabled = s.wild || !log().length;
      hint.disabled = done;
      book.textContent = history ? 'Close ledger' : 'Ledger';
      again.disabled = !log().length && !s.wild;
      say(
        msg ||
          (r.bust !== undefined
            ? 'No legal drill. The cart lost ' + r.lost + '. Earlier deposits are safe.'
            : done
              ? 'Try another mine or replay this one.'
              : pending
                ? 'Land on blue gems for bonuses. Brace cuts one drill to a single step.'
                : 'Bank to finish a shift or roll for more. A bust costs the cart and ends this shift.'),
      );
      score(winners(), action);
      draw();
    }
    function load() {
      history = false;
      spin = 0;
      focus = -1;
      f = fields[s.page];
      if (s.wild && !s.seeds[s.page]) s.seeds[s.page] = 1 + Math.floor(Math.random() * 2147483646);
      const a = replay(f, seed(), log());
      r = a.state;
      log().length = a.used;
      summary = odds(f, r);
      render();
    }
    function play(key) {
      const next = step(f, r, seed(), key);
      if (!next) return;
      const m = key < 6 ? moves(f, r, r.pending).find((m) => m.key === key) : null;
      log().push(key);
      spin = key === 7 ? 0.28 : 0;
      focus = m ? m.j : -1;
      r = next;
      if (r.shift === f.shifts) s.high[index()] = Math.max(s.high[index()], r.total);
      summary = odds(f, r);
      render(
        m
          ? desc(m) + '. Bank or risk another roll.'
          : key === 6
            ? 'Deposit saved. ' +
              (r.shift === f.shifts ? 'Shift log complete.' : 'A fresh brace is ready.')
            : '',
        1,
      );
    }
    function restart() {
      if (s.wild) s.seeds[s.page] = 1 + Math.floor(Math.random() * 2147483646);
      log().length = 0;
      load();
    }
    function visit(d) {
      s.page = (s.page + d + 10) % 10;
      load();
    }
    function advise() {
      const k = advice(f, r);
      if (k === undefined) return;
      say(
        k === 6
          ? 'Foreman · Bank now to protect this haul.'
          : k === 7
            ? 'Foreman · Try another roll. Watch how many shafts are open.'
            : 'Foreman · Try ' +
              (k + 1) +
              '. ' +
              desc(moves(f, r, r.pending).find((m) => m.key === k)) +
              '.',
      );
    }
    const hint = button('Foreman', advise),
      book = button('Ledger', () => {
        history = !history;
        render();
      }),
      undo = button('Undo', () => {
        log().pop();
        load();
      }),
      again = button('Restart mine', restart);
    const mode = button('Shuffled play', () => {
      s.wild = !s.wild;
      load();
    });
    button('Previous', () => visit(-1));
    button('Next mine', () => visit(1));
    const keys = {
      r: () => play(7),
      b: () => play(6),
      h: advise,
      l: () => book.click(),
      u: () => undo.click(),
      m: () => mode.click(),
      p: () => visit(-1),
      n: () => visit(1),
      ArrowLeft: () => inspect(focus < 0 ? 10 : (focus + 10) % 11),
      ArrowRight: () => inspect((focus + 1) % 11),
    };
    for (let i = 0; i < 6; i++) keys[i + 1] = () => play(i);
    hotkeys(keys);
    c.onpointerdown = (e) => {
      const [a, b] = point(e);
      if (b >= 50 && b < 397) inspect(Math.floor((a - 10) / 60));
    };
    loop((dt) => {
      if (spin > 0) {
        spin = Math.max(0, spin - dt);
        draw();
      }
    });
    guide(
      'Roll (R), then pick a drill (1–3). Dice 1–2 dig one step, 3–4 dig two, 5–6 dig three. The two other dice select a shaft by sum. Each step pays one point. Land exactly on gems or the floor for bonuses. Use a brace (4–6) once per shift to reduce a drill to one step. Matching dice share a button. Each new shaft uses a rig until you bank (B) or bust. Overshooting is forbidden. If no drill fits, lose this cart. Tap shafts for details. H offers advice. Fixed contracts repeat the roll order and allow undo (U). Only fixed contracts count for the badge. Shuffled mines (M) have separate records and no undo. Risk assumes fresh fair dice.',
    );
    load();
  }
  if (typeof module !== 'undefined')
    module.exports = { burrow, fields, seeds, faces, roll, initial, moves, step, replay, odds, advice };
  else root.Cabinets.games.burrow = burrow;
})(globalThis);
