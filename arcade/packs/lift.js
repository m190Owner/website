(function (root) {
  'use strict';
  // Pickup, destination, release, last arrival, floor space.
  const shifts = [
    [
      'First bell',
      [
        [0, 3, 0, 7, 1],
        [0, 5, 0, 10, 1],
        [3, 5, 2, 12, 1],
      ],
    ],
    [
      'Bellhop',
      [
        [0, 4, 0, 7, 2],
        [2, 5, 1, 9, 1],
        [4, 0, 0, 17, 2],
        [3, 1, 6, 16, 1],
      ],
    ],
    [
      'Late checkout',
      [
        [2, 0, 0, 9, 1],
        [1, 4, 3, 14, 2],
        [0, 5, 0, 17, 1],
        [4, 5, 4, 18, 2],
      ],
    ],
    [
      'Dress rehearsal',
      [
        [0, 5, 0, 15, 2],
        [0, 2, 0, 6, 1],
        [2, 3, 3, 8, 1],
        [3, 5, 1, 14, 1],
        [5, 1, 6, 19, 2],
      ],
    ],
    [
      'Laundry day',
      [
        [1, 5, 0, 8, 3],
        [3, 0, 1, 18, 1],
        [4, 0, 4, 19, 2],
        [0, 3, 12, 21, 2],
        [1, 3, 7, 25, 1],
      ],
    ],
    [
      'Storm warning',
      [
        [1, 4, 0, 12, 1],
        [0, 2, 0, 14, 2],
        [3, 0, 0, 21, 2],
        [2, 3, 5, 15, 1],
        [4, 5, 11, 17, 1],
        [3, 0, 8, 24, 1],
      ],
    ],
    [
      'Party of three',
      [
        [0, 3, 1, 11, 3],
        [2, 1, 0, 17, 1],
        [4, 2, 3, 13, 2],
        [1, 5, 7, 27, 1],
        [0, 5, 12, 22, 2],
        [3, 4, 4, 11, 1],
      ],
    ],
    [
      'Double booking',
      [
        [1, 5, 0, 14, 1],
        [0, 3, 0, 11, 2],
        [2, 0, 1, 16, 1],
        [4, 0, 2, 23, 2],
        [5, 2, 3, 19, 1],
        [0, 5, 12, 23, 3],
      ],
    ],
    [
      'The bouquet',
      [
        [0, 2, 0, 12, 1],
        [1, 3, 1, 14, 2],
        [3, 5, 4, 11, 2],
        [2, 4, 3, 13, 1],
        [5, 1, 7, 24, 2],
        [4, 2, 9, 15, 1],
        [1, 5, 15, 23, 3],
      ],
    ],
    [
      'Closing night',
      [
        [0, 1, 2, 7, 3],
        [2, 5, 0, 17, 2],
        [1, 4, 4, 15, 1],
        [5, 3, 11, 16, 3],
        [3, 0, 10, 22, 2],
        [2, 1, 12, 26, 1],
        [0, 5, 21, 28, 3],
      ],
    ],
  ];
  const people = ['Kit', 'Lou', 'Mia', 'Nico', 'Oli', 'Pia', 'Ren'];
  const moves = '+-=ABCDEFG';
  function start() {
    return { floor: 0, time: 0, on: 0, off: 0, status: 'open' };
  }
  function space(t, a) {
    return t.reduce((n, r, i) => n + (a.on & (1 << i) ? r[4] : 0), 0);
  }
  function act(t, a, key) {
    if (a.status !== 'open') return null;
    const b = { ...a };
    if (key === '+' || key === '-' || key === '=') {
      b.floor += key === '+' ? 1 : key === '-' ? -1 : 0;
      if (b.floor < 0 || b.floor > 5) return null;
    } else {
      const i = moves.indexOf(key) - 3,
        r = t[i];
      if (!r || (a.on | a.off) & (1 << i) || a.time < r[2] || a.floor !== r[0] || space(t, a) + r[4] > 3)
        return null;
      b.on |= 1 << i;
    }
    b.time++;
    for (const [i, r] of t.entries()) {
      if (b.on & (1 << i) && r[1] === b.floor) {
        b.on ^= 1 << i;
        b.off |= 1 << i;
      }
    }
    if (b.off === (1 << t.length) - 1) b.status = 'done';
    else if (t.some((r, i) => !(b.off & (1 << i)) && b.time >= r[3])) b.status = 'late';
    return b;
  }
  function replay(t, log) {
    let a = start();
    for (const k of log) {
      const next = act(t, a, k);
      if (!next) break;
      a = next;
    }
    return a;
  }
  function route(t, from = start()) {
    const q = [[from, '']],
      seen = new Set();
    for (const [a, log] of q) {
      if (a.status === 'done') return log;
      if (a.status !== 'open') continue;
      const code = ((a.time * 6 + a.floor) * 128 + a.on) * 128 + a.off;
      if (seen.has(code)) continue;
      seen.add(code);
      if (
        t.some(([p, d, r, end], i) => {
          const bit = 1 << i;
          if (a.off & bit) return false;
          const arrival =
            a.on & bit
              ? a.time + Math.abs(a.floor - d)
              : Math.max(r, a.time + Math.abs(a.floor - p)) + 1 + Math.abs(p - d);
          return arrival > end;
        })
      )
        continue;
      for (const k of 'ABCDEFG=+-') {
        const b = act(t, a, k);
        if (b) q.push([b, log + k]);
      }
    }
    return null;
  }
  const floors = ['Lobby', 'Cafe', 'Laundry', 'Suites', 'Theatre', 'Roof'];
  const letters = 'ABCDEFG';
  const palette = ['#ffb767', '#68e8ee', '#d1f481', '#f5a1c5', '#a6a8ff', '#ff9273', '#abd6ea'];
  const place = (k) => (k === 0 ? 'L' : String(k));
  const tally = (x) => x.toString(2).replaceAll('0', '').length;
  function lift(u) {
    const { s, button, stage, keys, guide, canvas, score, metrics, say, hotkeys, loop, el } = u;
    const { c, rect, point, line, dot, text } = canvas(
      'Hotel lift. Select a passenger row to board them at the current floor.',
      760,
      450,
    );
    const cream = '#fbeccf',
      gold = '#ffbf64',
      ink = '#15172c',
      mint = '#92efd0';
    const info = el('div', stage);
    Object.assign(info.style, {
      textAlign: 'center',
      background: '#2f2635',
      color: cream,
      padding: '8px',
      fontSize: '14px',
    });
    const list = el('details', stage);
    list.open =
      typeof window.matchMedia === 'function' && window.matchMedia('(max-width: 580px)').matches;
    Object.assign(list.style, {
      maxWidth: '610px',
      margin: 'auto',
      fontSize: '14px',
      padding: '6px 10px',
    });
    const summary = el('summary', list, 'Guest list · pickup and deadlines');
    Object.assign(summary.style, { cursor: 'pointer', color: gold, padding: '5px' });
    const cards = people.map((p, i) => {
      const row = el('div', list);
      Object.assign(row.style, {
        display: 'flex',
        alignItems: 'center',
        borderTop: '1px solid #55465b',
        gap: '5px',
        padding: '4px 0',
      });
      const label = el('div', row);
      label.style.flex = '1';
      const name = el('b', label);
      name.style.color = palette[i];
      const time = el('div', label);
      const board = button('Board', () => go(letters[i]), row);
      board.setAttribute('aria-label', 'Pick up ' + p);
      return { row, name, time, board };
    });
    const up = button('↑ Up', () => go('+')),
      down = button('↓ Down', () => go('-')),
      wait = button('Wait', () => go('='));
    const rows = people.map((p, i) => button(p, () => go(letters[i])));
    const undo = button('Undo', back),
      redo = button('Redo', forward),
      hint = button('Radio', help),
      reset = button('Retry', again),
      prev = button('‹ Shift', () => page(-1)),
      next = button('Shift ›', () => page(1));
    let a,
      t,
      par,
      tray = [],
      pos,
      focus = -1;
    const log = () => s.logs[s.page];
    function page(n) {
      if (s.page + n < 0 || s.page + n > 9) return;
      s.page += n;
      open();
    }
    function open() {
      t = shifts[s.page][1];
      par = route(t).length;
      a = replay(t, log());
      s.logs[s.page] = log().slice(0, a.time);
      tray = [];
      focus = -1;
      pos = a.floor;
      display();
    }
    function again() {
      s.logs[s.page] = '';
      s.help &= ~(1 << s.page);
      open();
    }
    function back() {
      if (!log()) return;
      tray.push(log().at(-1));
      s.logs[s.page] = log().slice(0, -1);
      a = replay(t, log());
      focus = -1;
      display();
    }
    function forward() {
      if (tray.length) go(tray.pop(), true);
    }
    function help() {
      if (a.status !== 'open') return;
      const path = route(t, a);
      s.help |= 1 << s.page;
      if (!path) {
        display('No schedule works from here. Undo a move and call again.');
        return;
      }
      const i = letters.indexOf(path[0]);
      focus = i;
      display(
        'Radio · ' +
          (i >= 0
            ? 'Board ' + people[i]
            : path[0] === '='
              ? 'Wait one tick'
              : path[0] === '+'
                ? 'Go up'
                : 'Go down') +
          '. ' +
          path.length +
          ' ticks to finish from here.',
      );
    }
    function request(i) {
      focus = i;
      const [from, to, r, end, size] = t[i];
      const msg =
        a.off & (1 << i)
          ? 'Delivered.'
          : a.on & (1 << i)
            ? 'Already aboard.'
            : a.time < r
              ? 'Ready at tick ' + r + '.'
              : a.floor !== from
                ? 'Waiting on ' + floors[from] + '.'
                : space(t, a) + size > 3
                  ? 'Needs ' + size + ' free spaces.'
                  : 'Ready to board.';
      return people[i] + ' · ' + floors[from] + ' → ' + floors[to] + ' by ' + end + '. ' + msg;
    }
    function go(k, redoing = false) {
      const b = act(t, a, k),
        i = letters.indexOf(k);
      if (!b) {
        if (t[i] && a.status === 'open') display(request(i));
        return;
      }
      const left = b.off ^ a.off;
      a = b;
      s.logs[s.page] += k;
      if (!redoing) tray = [];
      focus = i;
      if (a.status === 'done') {
        s.best[s.page] = Math.min(s.best[s.page] || 99, a.time);
        if (a.time === par && !(s.help & (1 << s.page))) s.gold |= 1 << s.page;
      }
      display(
        left
          ? 'Arrived · ' +
              people.filter((p, j) => left & (1 << j)).join(', ') +
              ' at ' +
              floors[b.floor] +
              '.'
          : i >= 0
            ? people[i] + ' boarded for ' + floors[t[i][1]] + '.'
            : '',
        1,
      );
    }
    function display(msg = '', action = 0) {
      const finished = a.status !== 'open',
        miss = t.findIndex((r, i) => !(a.off & (1 << i)) && a.time >= r[3]);
      metrics(
        ['Shift', s.page + 1 + '/10'],
        ['Tick', a.time],
        ['Space', space(t, a) + '/3'],
        ['Gold', par],
      );
      up.disabled = finished || a.floor === 5;
      down.disabled = finished || !a.floor;
      wait.disabled = hint.disabled = finished;
      undo.disabled = !a.time;
      redo.disabled = !tray.length;
      prev.disabled = !s.page;
      next.disabled = s.page === 9;
      next.className = a.status === 'done' ? 'primary' : '';
      rows.forEach((b, i) => {
        const ready = !!act(t, a, letters[i]);
        b.hidden = !ready;
        const { row, name, time, board } = cards[i],
          r = t[i],
          bit = 1 << i;
        row.hidden = !r;
        if (r) {
          name.textContent =
            people[i] +
            ' · ' +
            place(r[0]) +
            ' → ' +
            place(r[1]) +
            ' · ' +
            r[4] +
            ' space' +
            (r[4] === 1 ? '' : 's');
          time.textContent =
            a.off & bit
              ? 'Delivered'
              : (a.on & bit ? 'Aboard' : a.time < r[2] ? 'Ready at ' + r[2] : 'Waiting') +
                ' · Due ' +
                r[3];
          board.disabled = !ready;
          board.textContent = a.off & bit ? 'Done' : a.on & bit ? 'In lift' : 'Board';
        }
        b.disabled = !ready;
        b.textContent = 'Board ' + people[i];
        b.className = 'primary';
      });
      const passengers = people.filter((_, i) => a.on & (1 << i));
      info.textContent =
        floors[a.floor] +
        ' · ' +
        (passengers.length ? passengers.join(', ') : 'Empty car') +
        ' · ' +
        tally(a.off) +
        ' / ' +
        t.length +
        ' delivered';
      say(
        a.status === 'late'
          ? people[miss] + ' missed the deadline at ' + t[miss][3] + '. Undo to change the route.'
          : a.status === 'done'
            ? (a.time === par && !(s.help & (1 << s.page)) ? 'Gold key! ' : 'Shift complete. ') +
              a.time +
              ' ticks · ' +
              s.best.filter(Boolean).length +
              ' of 10 shifts · ' +
              tally(s.gold) +
              ' gold.'
            : msg ||
              (s.help & (1 << s.page)
                ? 'Radio used. Retry the shift to earn gold.'
                : 'Tap a row to board. Travel and boarding each cost one tick. Passengers leave automatically.'),
      );
      score(s.best.filter(Boolean).length, action);
      draw();
    }
    const Y = (f) => 382 - f * 60;
    function person(x, y, i) {
      const col = palette[i];
      rect(x - 9, y - 18, 18, 16, col);
      rect(x - 8, y - 4, 5, 6, ink);
      rect(x + 3, y - 4, 5, 6, ink);
      dot(x, y - 26, 9, '#ffd49c');
      rect(x - 10, y - 35, 19, 6, ink);
      rect(x - 9, y - 32, 4, 7, ink);
      rect(x + 3, y - 26, 2, 2, ink);
      text(letters[i], x, y - 10, 14, ink);
    }
    function draw() {
      rect(0, 0, 760, 450, '#1a172c');
      rect(0, 0, 760, 45, '#33253b');
      text(shifts[s.page][0].toUpperCase(), 14, 24, 22, cream, 'left');
      text(
        (s.gold & (1 << s.page) ? '★ ' : '') + 'BEST ' + (s.best[s.page] || '—'),
        740,
        24,
        19,
        gold,
        'right',
      );
      rect(148, 45, 125, 405, '#101526');
      line(208, 45, 208, Y(pos), gold, 3);
      for (let f = 0; f < 6; f++) {
        const y = Y(f);
        rect(0, y - 28, 147, 58, f === a.floor ? '#6b4650' : '#45304a');
        rect(0, y + 26, 147, 4, '#a57358');
        text(place(f), 17, y, 23, f === a.floor ? gold : cream);
        for (let j = 0; j < 3; j++) {
          rect(34 + j * 35, y - 22, 28, 44, '#31273e');
          rect(36 + j * 35, y - 19, 24, 4, '#efab7180');
        }
        let j = 0;
        t.forEach((r, i) => {
          if (r[0] === f && r[2] <= a.time && !((a.off | a.on) & (1 << i)))
            person(49 + j++ * 35, y + 18, i);
        });
      }
      const y = Y(pos);
      rect(150, y - 29, 117, 58, gold);
      rect(154, y - 25, 109, 50, '#373043');
      let j = 0;
      t.forEach((r, i) => {
        if (a.on & (1 << i)) {
          person(176 + j * 33, y + 17, i);
          j++;
          for (let n = 1; n < r[4]; n++) {
            rect(164 + j * 33, y - 4, 25, 19, palette[i]);
            rect(171 + j * 33, y - 10, 11, 6, palette[i]);
            rect(174 + j * 33, y - 8, 5, 4, ink);
            j++;
          }
        }
      });
      for (const [title, x] of [
        ['GUEST', 337],
        ['FROM', 423],
        ['TO', 482],
        ['SIZE', 539],
        ['READY', 611],
        ['DUE', 702],
      ])
        text(title, x, 67, 16, gold);
      for (const [i, r] of t.entries()) {
        const y = 100 + 42 * i,
          off = a.off & (1 << i),
          on = a.on & (1 << i),
          can = act(t, a, letters[i]);
        rect(280, y - 19, 472, 38, off ? '#1d3636' : on ? '#534361' : can ? '#305367' : '#292941');
        if (focus === i) rect(280, y - 19, 4, 38, gold);
        text(letters[i], 300, y, 20, palette[i]);
        text(people[i], 322, y, 19, cream, 'left');
        text(place(r[0]), 425, y, 20, cream);
        text('→', 454, y, 18, cream);
        text(place(r[1]), 483, y, 20, cream);
        text(r[4], 541, y, 20, cream);
        text(
          off ? '✓' : on ? 'IN' : r[2] <= a.time ? 'NOW' : r[2],
          612,
          y,
          19,
          off || can ? mint : cream,
        );
        text(r[3], 701, y, 21, !off && r[3] - a.time <= 3 ? '#ff9781' : cream);
      }
      text('GUEST LIFT', 21, 432, 17, gold, 'left');
      text('L = Lobby     ·     1 floor = 1 tick', 515, 421, 18, cream);
    }
    c.onpointerdown = (e) => {
      const [x, y] = point(e),
        i = Math.round((y - 100) / 42);
      if (x >= 280 && t[i]) go(letters[i]);
    };
    const map = {
      ArrowUp: () => go('+'),
      ArrowDown: () => go('-'),
      w: () => go('='),
      z: back,
      y: forward,
      h: help,
      n: () => page(1),
      p: () => page(-1),
    };
    for (const c of letters) map[c.toLowerCase()] = () => go(c);
    hotkeys(map);
    guide(
      'L means Lobby. Tap a guest or press A–G to board at their floor once ready. SIZE includes bags. The lift holds three spaces. Each floor (↑ ↓), boarding or wait (W) costs one tick. Get each guest to their destination by DUE, including that tick. They leave automatically. Undo (Z) and redo (Y) freely. Radio (H) suggests a step and disables gold for this attempt. Retry clears it. Finish at the gold time for a key. Each shift saves separately.',
    );
    open();
    loop((dt) => {
      if (pos === a.floor) return;
      pos += Math.sign(a.floor - pos) * Math.min(Math.abs(a.floor - pos), dt * 7);
      draw();
    });
  }
  if (typeof module !== 'undefined') module.exports = { lift, shifts, route, act, replay, start, space };
  else root.Cabinets.games.lift = lift;
})(globalThis);
