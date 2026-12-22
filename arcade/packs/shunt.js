(function (root) {
  'use strict';
  // Each siding reads west to east. The locomotive pulls a block onto the
  // headshunt, then pushes it onto the same end of a different track.
  function choices(p, tracks) {
    const out = [];
    for (let side = 0; side <= (p.both ? 1 : 0); side++)
      for (let from = 0; from < tracks.length; from++)
        for (let n = 1; n <= Math.min(p.power, tracks[from].length); n++) {
          const cars = side ? tracks[from].slice(-n) : tracks[from].slice(0, n);
          if (cars.includes('X')) break;
          for (let to = 0; to < tracks.length; to++) {
            if (from === to || tracks[to].length + n > p.capacity[to]) continue;
            const next = tracks.slice();
            next[from] = side ? tracks[from].slice(0, -n) : tracks[from].slice(n);
            next[to] = side ? tracks[to] + cars : cars + tracks[to];
            out.push({
              side,
              from,
              n,
              to,
              cars,
              next,
              code: String.fromCharCode(33 + side * 48 + from * 12 + (n - 1) * 4 + to),
            });
          }
        }
    return out;
  }
  const key = (tracks, side) => tracks.join('/') + side;
  const solved = (p, tracks) => tracks.every((t, i) => t === p.goal[i]);
  function replay(p, log) {
    let tracks = p.start,
      side = 0,
      cost = 0;
    const moves = [];
    for (const ch of log) {
      if (solved(p, tracks)) break;
      const m = choices(p, tracks).find((m) => m.code === ch);
      if (!m) break;
      cost += 1 + Number(m.side !== side);
      tracks = m.next;
      side = m.side;
      moves.push(m);
    }
    return { tracks, side, cost, moves, won: solved(p, tracks) };
  }
  // Reverse search. A shunt and a trip around the yard each cost one tick.
  function timetable(p) {
    const queue = [],
      distance = new Map();
    function add(t, side, d) {
      const k = key(t, side);
      if (distance.has(k)) return;
      distance.set(k, d);
      queue.push({ t, side, d });
    }
    add(p.goal, 0, 0);
    if (p.both) add(p.goal, 1, 0);
    for (let j = 0; j < queue.length; j++) {
      const { t, side, d } = queue[j];
      if (p.both) add(t, 1 - side, d + 1);
      for (const m of choices(p, t)) if (m.side === side) add(m.next, side, d + 1);
    }
    const left = (t, s) => distance.get(key(t, s));
    function suggest(t, s) {
      return choices(p, t).find((m) => left(m.next, m.side) + 1 + Number(m.side !== s) === left(t, s));
    }
    return { left, suggest, par: left(p.start, 0), size: queue.length };
  }

  const yards = [
    ['Mail call', 'BA/B/A', 'AA/BB/', '222', 1],
    ['Brickworks', 'BA/AB/BA', 'AAA/BBB/', '333', 1],
    ['Cider mill', 'BA/CB/AC', 'AAB/BC/C', '333', 2],
    ['Coal docks', 'AC/C/AB/BA', 'AAA/BB/CC/', '3322', 2],
    ['Sunrise', 'C/AB/AC/BC', 'AAB/BCC/C/', '3322', 2],
    ['Timber line', 'C/CBA/A/BC', 'AAB/BCC/C/', '3333', 3],
    ['Milk train', 'D/CA/AB/BC', 'AA/BB/CC/D', '3322', 2],
    ['Dead weight', 'XBA/AC/CB', 'AXA/BB/CC', '333', 2],
    ['Steel town', 'XA/BCB/CA', 'AAX/BB/CC', '333', 3],
    ['Twin locks', 'ACBX/CX/BA', 'AXA/BXB/CC', '433', 2],
    ['The viaduct', 'ACX/BAB/CX', 'AXA/BB/CXC', '433', 2],
    ['Last freight', 'XABC/BAX/CX', 'AXB/BXC/CXA', '433', 2],
  ];
  function yard(i) {
    const [name, start, goal, cap, power] = yards[i];
    return {
      name,
      start: start.split('/'),
      goal: goal.split('/'),
      capacity: [...cap].map(Number),
      power,
      both: i >= 4,
    };
  }
  function shunt(u) {
    const { canvas, button, el, stage, keys, score, guide, hotkeys, say, metrics, loop, s } = u;
    const { rect, line, dot, text, c, point, bg } = canvas(
      'Four rail sidings at most. Tap an end car to select it or several coupled cars, then tap a destination track.',
      696,
      488,
    );
    const ink = '#101e30',
      cream = '#fff3d7',
      gold = '#ffcf69',
      green = '#8af6b1',
      sky = '#a3cbff';
    const colors = { A: '#ff8771', B: '#75dfef', C: '#e4a5ff', D: '#b3e476', X: '#8b96a8' };
    const status = el('div', stage);
    Object.assign(status.style, {
      background: '#203b50',
      padding: '7px',
      color: cream,
      textAlign: 'center',
      fontSize: '14px',
    });
    let p,
      a,
      r,
      side,
      from = -1,
      n = 1,
      to = -1,
      ask = false,
      motion = null;
    const log = () => s.logs[s.page],
      Y = (i) => 114 + i * (315 / (p.capacity.length - 1)),
      X = (j) => 112 + 83 * j;
    const sideBtn = button('West', flip),
      size = button('1 car', cycle),
      send = button('Shunt', commit, keys, 'primary'),
      cancel = button('Deselect', clear),
      undo = button('Undo', back),
      hint = button('Dispatch', advice),
      reset = button('Retry', retry),
      prev = button('‹ Yard', () => page(-1)),
      next = button('Yard ›', () => page(1));
    function load() {
      p = yard(s.page);
      r = timetable(p);
      restore();
    }
    function restore() {
      a = replay(p, log());
      s.logs[s.page] = log().slice(0, a.moves.length);
      motion = null;
      clear();
    }
    function clear() {
      from = to = -1;
      n = 1;
      side = a.side;
      update();
    }
    function page(d) {
      if (yards[s.page + d]) {
        s.page += d;
        load();
      }
    }
    function retry() {
      if (!log()) return;
      if (!ask && !a.won) {
        update('Retry again to restart this yard. Your record stays.', 0, true);
        return;
      }
      s.logs[s.page] = '';
      restore();
    }
    function back() {
      if (log()) {
        s.logs[s.page] = log().slice(0, -1);
        restore();
      }
    }
    function flip() {
      if (!p.both || a.won) return;
      side = 1 - side;
      from = to = -1;
      n = 1;
      update();
    }
    function cycle() {
      if (a.won) return;
      n = (n % p.power) + 1;
      if (from >= 0 && !available().length) from = -1;
      to = -1;
      update();
    }
    function available() {
      return choices(p, a.tracks).filter((m) => m.from === from && m.side === side && m.n === n);
    }
    function chosen() {
      return available().find((m) => m.to === to);
    }
    function select(i, count) {
      if (a.won || i < 0 || i >= p.capacity.length) return;
      motion = null;
      if (from < 0 || (from === i && count !== undefined)) {
        const old = from;
        from = i;
        if (count !== undefined) n = count;
        to = -1;
        if (!available().length) {
          const msg =
            n > p.power
              ? 'This engine pulls at most ' + p.power + ' cars.'
              : n > a.tracks[i].length
                ? 'Too few cars on that track.'
                : (side ? a.tracks[i].slice(-n) : a.tracks[i].slice(0, n)).includes('X')
                  ? 'The grey X car is fixed. Try the other end.'
                  : 'No siding has room for that block.';
          from = old;
          n = 1;
          update(msg);
          return;
        }
        update();
        return;
      }
      if (from === i) {
        clear();
        return;
      }
      if (!available().some((m) => m.to === i)) {
        update('Not enough empty bays on this track.');
        return;
      }
      to = i;
      commit();
    }
    function commit() {
      if (a.won) return;
      const m = chosen();
      if (!m) {
        update('Pick a car, then tap the destination track.');
        return;
      }
      if (log().length >= 120) {
        update('Undo or retry to make room for more moves.');
        return;
      }
      s.logs[s.page] += m.code;
      a = replay(p, log());
      if (a.won) s.best[s.page] = Math.min(s.best[s.page] || 241, a.cost);
      motion = { m, t: 0 };
      from = to = -1;
      n = 1;
      side = a.side;
      update('', 1);
    }
    function advice() {
      if (a.won) return;
      motion = null;
      const m = r.suggest(a.tracks, a.side);
      from = m.from;
      to = m.to;
      side = m.side;
      n = m.n;
      update(
        'Move ' +
          m.cars +
          ' from ' +
          (from + 1) +
          ' to ' +
          (to + 1) +
          ' on the ' +
          (side ? 'east' : 'west') +
          ' end. Press Shunt or X.',
      );
    }
    function update(msg = '', act = 0, confirm = false) {
      ask = confirm;
      const left = r.left(a.tracks, a.side),
        selected = available()[0],
        done = a.won;
      metrics(['Yard', s.page + 1 + '/12'], ['Time', a.cost], ['Gold', r.par], ['Pull limit', p.power]);
      sideBtn.textContent = side ? 'East →' : '← West';
      sideBtn.disabled = !p.both || done;
      size.disabled = done || p.power === 1;
      size.textContent = n === 1 ? '1 car' : n + ' cars';
      send.disabled = !chosen() || done;
      cancel.disabled = from === -1 && side === a.side && n === 1;
      hint.disabled = done;
      undo.disabled = reset.disabled = !log();
      reset.textContent = confirm ? 'Confirm retry' : 'Retry';
      prev.disabled = !s.page;
      next.disabled = s.page === 11;
      next.className = done ? 'primary' : '';
      status.textContent = done
        ? (a.cost === r.par ? 'Gold! ' : 'Ready to depart! ') +
          'Best time ' +
          s.best[s.page] +
          ' · Gold at ' +
          r.par
        : selected
          ? 'Moving ' +
            selected.cars +
            ' · ' +
            (side ? 'East' : 'West') +
            ' end · Cost ' +
            (side === a.side ? 1 : 2)
          : 'Engine ' +
            (a.side ? 'east' : 'west') +
            ' · ' +
            left +
            (left === 1 ? ' tick to finish · Best ' : ' ticks to finish · Best ') +
            (s.best[s.page] || '—');
      say(
        msg ||
          (done
            ? 'Every car matches the manifest. Undo to experiment or try another yard.'
            : !s.page && !log()
              ? 'Tap B on track 1, then track 2. The engine works from the left.'
              : from >= 0
                ? 'Tap a green destination. Pick another car on this track to change the block.'
                : 'Match the orders on the right. ' +
                  (p.both ? 'Changing ends adds one tick. ' : '') +
                  (s.page >= 7 ? 'Grey X cars stay put.' : 'Tap deeper in a row to pull a block.')),
      );
      score(s.best.filter(Boolean).length, act);
      draw();
    }
    function car(ch, x, y, k = 1, outline = false) {
      if (outline) rect(x - 40 * k, y - 33 * k, 80 * k, 66 * k, cream);
      rect(x - 38 * k, y - 30 * k, 76 * k, 61 * k, ink);
      rect(x - 34 * k, y - 25 * k, 68 * k, 45 * k, colors[ch]);
      for (const d of [-1, 1]) {
        rect(x + 24 * d * k - 2 * k, y - 24 * k, 4 * k, 42 * k, '#152a4066');
        dot(x + d * 20 * k, y + 25 * k, 6 * k, '#9eadc4');
      }
      text(ch, x, y - 2 * k, 30 * k, ink);
    }
    function draw() {
      bg(ink);
      rect(0, 0, 696, 52, '#28425b');
      text(p.name.toUpperCase(), 15, 26, 24, cream, 'left');
      text((side ? 'EAST →' : '← WEST') + (a.side !== side ? ' +1' : ''), 331, 26, 22, gold);
      text('MANIFEST', 570, 26, 22, sky);
      const options = available();
      a.tracks.forEach((t, i) => {
        const y = Y(i),
          dest = options.some((m) => m.to === i);
        rect(
          8,
          y - 45,
          680,
          91,
          i === to ? '#526b67' : i === from ? '#495477' : dest ? '#22564c' : '#203346',
        );
        text(i + 1, 36, y, 28, dest ? green : cream);
        for (let j = 0; j < p.capacity[i]; j++) {
          const x = X(j);
          rect(x - 39, y - 32, 78, 64, '#112333');
          for (let dx = -32; dx <= 32; dx += 16) rect(x + dx - 3, y - 21, 6, 42, '#624d42');
          for (let d of [-1, 1]) line(x - 41, y + d * 13, x + 42, y + d * 13, '#9db3bc', 4);
          if (t[j]) car(t[j], x, y, 1, from === i && (side ? j >= t.length - n : j < n));
        }
        const goal = p.goal[i];
        rect(458, y - 36, 222, 72, t === goal ? '#256044' : '#152637');
        if (!goal) text('EMPTY', 567, y, 22, t === goal ? green : sky);
        for (let j = 0; j < goal.length; j++)
          car(goal[j], 568 + (j - (goal.length - 1) / 2) * 60, y, 0.7);
        if (t === goal) text('✓', 657, y, 25, green);
      });
      if (motion) {
        const { m, t } = motion;
        const x = m.side ? 439 : 63,
          y = Y(m.from) + (Y(m.to) - Y(m.from)) * t;
        dot(x, y, 17, ink);
        dot(x, y, 12, gold);
        text(m.n, x, y, 17, ink);
      }
    }
    c.onpointerdown = (e) => {
      const [x, y] = point(e),
        i = Math.round(((y - 114) * (p.capacity.length - 1)) / 315);
      if (i < 0 || i >= p.capacity.length || Math.abs(y - Y(i)) > 49) return;
      const j = Math.round((x - 112) / 83),
        count = j >= 0 && j < a.tracks[i].length ? (side ? a.tracks[i].length - j : j + 1) : undefined;
      select(i, count);
    };
    hotkeys({
      1: () => select(0),
      2: () => select(1),
      3: () => select(2),
      4: () => select(3),
      f: flip,
      c: cycle,
      x: commit,
      h: advice,
      z: back,
      r: retry,
      b: () => page(-1),
      n: () => page(1),
      Escape: clear,
    });
    guide(
      'Move freight into the order on each manifest. Tap a car to take it and all cars between it and the chosen end. Tap the receiving track to push them onto that same end without reversing. Or set the block size with C and press track numbers in order. F changes ends where allowed. Each move costs one tick and switching ends costs an extra tick on your next move. Grey X cars cannot move. H previews a shortest move, X accepts, Z undoes. B and N change yards.',
    );
    load();
    loop((dt) => {
      if (!motion) return;
      motion.t += dt * 3;
      if (motion.t >= 1) motion = null;
      draw();
    });
  }
  if (typeof module !== 'undefined')
    module.exports = { shunt, yard, timetable, choices, replay, solved };
  else root.Cabinets.games.shunt = shunt;
})(globalThis);
