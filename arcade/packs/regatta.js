(function (root) {
  'use strict';
  const compass = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'],
    dx = [0, 1, 1, 1, 0, -1, -1, -1],
    dy = [-1, -1, 0, 1, 1, 1, 0, -1];
  const charts = [
    ['Tacking school', 75, [5], '0', [], []],
    ['Harbour wall', 73, [39, 12], '001', [37, 38, 47, 48, 49, 59], []],
    ['Cape Rose', 79, [31, 19], '0440', [23, 24, 25, 44, 45, 46, 67, 68], []],
    ['Mail run', 74, [17, 48, 11], '0216', [32, 33, 34, 35, 65, 66, 67], [[5, 2]]],
    [
      'The narrows',
      11,
      [28, 61, 79],
      '2364',
      [15, 25, 33, 34, 35, 43, 45, 55, 56, 57, 65, 75],
      [[4, 6]],
    ],
    [
      'Twin islands',
      78,
      [14, 51, 39],
      '001776',
      [23, 24, 33, 34, 46, 47, 56, 57],
      [
        [3, 2],
        [6, 6],
      ],
    ],
    [
      'Leeward',
      43,
      [9, 77, 70],
      '46230',
      [12, 22, 27, 32, 37, 47, 52, 62, 67, 72],
      [
        [1, 6],
        [5, 2],
      ],
    ],
    [
      'Silk passage',
      72,
      [19, 8, 51, 78],
      '041726',
      [23, 24, 35, 44, 46, 55, 64, 65, 66],
      [
        [2, 6],
        [4, 2],
        [7, 6],
      ],
    ],
    [
      'Black squall',
      2,
      [69, 73, 17, 10],
      '365701',
      [14, 16, 23, 28, 33, 44, 45, 46, 55, 57, 67],
      [
        [3, 6],
        [5, 6],
        [6, 2],
      ],
    ],
    [
      'The long way',
      75,
      [31, 9, 68, 11, 76],
      '0104657',
      [14, 15, 21, 24, 27, 34, 37, 43, 46, 52, 56, 63, 66],
      [
        [1, 6],
        [3, 2],
        [5, 6],
        [7, 2],
      ],
    ],
  ];
  // Numbers encode grid cells as 10 * row + column. The flag gives the direction the wind comes FROM.
  function chart(i) {
    const [name, start, marks, wind, rocks, tides] = charts[i];
    return {
      name,
      start,
      marks,
      wind: [...wind].map(Number),
      rocks: new Set(rocks),
      tides: new Map(tides),
    };
  }
  function initial(p) {
    return { q: p.start, t: 0, last: 8, mark: 0 };
  }
  function shift(p, q, h) {
    const x = (q % 10) + dx[h],
      y = Math.floor(q / 10) + dy[h],
      to = 10 * y + x;
    if (x < 0 || x >= 10 || y < 0 || y >= 8 || p.rocks.has(to)) return -1;
    if (dx[h] && dy[h] && p.rocks.has(q + dx[h]) && p.rocks.has(q + dy[h] * 10)) return -1;
    return to;
  }
  const angle = (a, b) => Math.min(Math.abs(a - b), 8 - Math.abs(a - b));
  function sail(p, a, h) {
    if (a.mark === p.marks.length || a.t >= 99 || !Number.isInteger(h) || h < 0 || h > 8) return null;
    const wind = p.wind[a.t % p.wind.length],
      off = angle(wind, h);
    if (h === wind) return null;
    const speed = h === 8 ? 0 : off === 1 || off === 4 ? 1 : 2;
    const momentum = h !== 8 && a.last === h && off >= 2 && off <= 3;
    const length = speed + Number(momentum),
      track = [a.q];
    let q = a.q,
      mark = a.mark;
    const step = (d) => {
      const to = shift(p, q, d);
      if (to === -1) return false;
      q = to;
      track.push(q);
      if (q === p.marks[mark]) mark++;
      return true;
    };
    for (let i = 0; i < length && mark < p.marks.length; i++) if (!step(h)) return null;
    const drift = p.tides.get(Math.floor(q / 10));
    const carried = mark < p.marks.length && drift !== undefined && step(drift);
    return { q, t: a.t + 1, mark, last: h, track, carried, momentum };
  }
  function replay(p, log) {
    let a = initial(p);
    for (const c of log) {
      const b = sail(p, a, +c);
      if (!b) break;
      a = b;
    }
    return a;
  }
  function route(p, a = initial(p)) {
    const queue = [[a, '']],
      seen = new Set();
    for (let j = 0; j < queue.length; j++) {
      const [b, path] = queue[j];
      if (b.mark === p.marks.length) return path;
      const id = ((b.mark * 80 + b.q) * 9 + b.last) * p.wind.length + (b.t % p.wind.length);
      if (seen.has(id)) continue;
      seen.add(id);
      for (let h = 0; h <= 8; h++) {
        const v = sail(p, b, h);
        if (v) queue.push([v, path + h]);
      }
    }
    return null;
  }
  const par = [8, 11, 9, 12, 21, 13, 15, 22, 20, 28];
  function regatta(u) {
    const { s, metrics, score, hotkeys, say, guide, canvas, button, keys, loop, el, stage } = u;
    const { bg, rect, text, line, dot, ctx, c, point } = canvas(
      'Regatta. Tap a compass heading or a square relative to your boat to preview. Sail to commit.',
      760,
      490,
    );
    const cream = '#ffefd4',
      gold = '#ffce69',
      mint = '#83f5c6',
      ink = '#10243b',
      pink = '#ff8384',
      sky = '#9ac9ff';
    const info = el('div', stage);
    Object.assign(info.style, {
      padding: '8px 6px',
      background: '#212540',
      fontSize: '14px',
      textAlign: 'center',
      color: cream,
    });
    let p,
      a,
      h,
      ask = false,
      animation = null,
      ghost = true;
    // Only a complete, legal recording can be raced as a ghost.
    s.best = s.best.map((path, i) => {
      if (!path) return '';
      const course = chart(i),
        finish = replay(course, path);
      return finish.t === path.length && finish.mark === course.marks.length ? path : '';
    });
    const log = () => s.paths[s.page],
      record = () => s.best[s.page],
      over = () => a.mark === p.marks.length;
    const labels = [...compass, 'Wait'];
    const controls = labels.map((name, d) => button(name, () => preview(d)));
    const launch = button('Sail', commit, keys, 'primary'),
      undo = button('Undo', back),
      tip = button('Navigator', hint),
      pace = button('Ghost', toggle),
      restart = button('Restart', reset),
      prev = button('‹ Race', () => page(-1)),
      next = button('Race ›', () => page(1));
    function load() {
      p = chart(s.page);
      a = replay(p, log());
      s.paths[s.page] = log().slice(0, a.t);
      h = null;
      animation = null;
      update();
    }
    function toggle() {
      if (record()) {
        ghost = !ghost;
        update();
      }
    }
    function page(n) {
      if (charts[s.page + n]) {
        s.page += n;
        load();
      }
    }
    function back() {
      if (!a.t) return;
      const prior = +log().at(-1);
      s.paths[s.page] = log().slice(0, -1);
      load();
      preview(prior);
    }
    function reset() {
      if (!a.t) return;
      if (!ask && !over()) {
        update('Restart again to return to port. Your best race stays.', 0, true);
        return;
      }
      s.paths[s.page] = '';
      load();
    }
    function preview(d) {
      if (over()) return;
      animation = null;
      h = d;
      update();
    }
    function hint() {
      if (over()) return;
      const path = route(p, a);
      if (!path) {
        update('No finish in 99 turns from here. Undo or restart the race.');
        return;
      }
      animation = null;
      h = +path[0];
      update(
        'Navigator · ' +
          labels[h] +
          ' now. ' +
          path.length +
          (path.length === 1 ? ' turn' : ' turns') +
          ' to finish by the fastest route.',
      );
    }
    function commit() {
      const v = sail(p, a, h);
      if (!v) return;
      animation = { track: v.track, t: 0 };
      a = v;
      s.paths[s.page] += h;
      h = null;
      if (over() && (!record() || a.t < record().length)) s.best[s.page] = log();
      update('', 1);
    }
    const wind = (offset = 0) => p.wind[(a.t + offset) % p.wind.length];
    function update(msg = '', action = 0, confirm = false) {
      ask = confirm;
      const trial = sail(p, a, h),
        done = over(),
        best = record().length;
      metrics(
        ['Race', s.page + 1 + '/10'],
        ['Turns', a.t + ' / ' + par[s.page]],
        ['Buoys', a.mark + '/' + p.marks.length],
        ['Best', best ? (best === par[s.page] ? '★ ' : '') + best : '—'],
      );
      controls.forEach((b, k) => {
        b.disabled = done;
        b.className = k === h ? 'primary' : '';
      });
      launch.disabled = !trial;
      launch.textContent = h === 8 ? 'Wait 1 turn' : h !== null ? 'Sail ' + labels[h] : 'Sail';
      tip.disabled = done;
      prev.disabled = !s.page;
      next.disabled = s.page === 9;
      next.className = done ? 'primary' : '';
      restart.textContent = ask ? 'Confirm restart' : 'Restart';
      undo.disabled = restart.disabled = !a.t;
      pace.hidden = !best;
      pace.textContent = ghost ? 'Hide ghost' : 'Show ghost';
      const distance = trial ? trial.track.length - 1 - Number(trial.carried) : 0;
      const forecast = [0, 1, 2, 3].map((n) => compass[wind(n)]).join(' → ');
      info.textContent = done
        ? (a.t === par[s.page] ? 'Gold · Fastest possible time' : 'Finished · Gold in ' + par[s.page]) +
          ' · ' +
          a.t +
          ' turns'
        : 'Wind from ' +
          forecast +
          (h !== null
            ? '  ·  ' +
              labels[h] +
              ' ' +
              (trial
                ? distance +
                  (distance === 1 ? ' square' : ' squares') +
                  (trial.momentum ? ' with speed bonus' : '') +
                  (trial.carried ? ' + drift' : '')
                : 'blocked')
            : '');
      say(
        msg ||
          (done
            ? 'Replay against your best ghost or switch races.'
            : a.t >= 99
              ? 'Turn limit. Undo or restart to try again.'
              : h === wind()
                ? 'You cannot sail into the wind. Try cutting across it.'
                : h !== null && !trial
                  ? 'The full move would hit land or run off the chart. Try another heading.'
                  : trial
                    ? (trial.track.length === 1
                        ? 'Hold position and lose momentum. '
                        : 'The dotted line shows your move. ') +
                      (trial.mark > a.mark ? 'Buoy reached! ' : '') +
                      (h === 8 ? 'Press Wait 1 turn to commit.' : 'Press Sail to commit.')
                    : !s.page && !a.t
                      ? 'The wind comes from the north. Try NE, then Sail. Reach buoy 1 by crossing its square.'
                      : p.tides.size
                        ? 'Striped currents move you one square after sailing. Wait also drifts.'
                        : 'Round the gold buoys in order. Repeat a fast heading to gain a square.'),
      );
      score(s.best.filter(Boolean).length, action);
      draw();
    }
    const X = (q) => 35 + 48 * (q % 10),
      Y = (q) => 76 + 48 * Math.floor(q / 10);
    function ring(x, y, r, col, w = 2) {
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.strokeStyle = col;
      ctx.lineWidth = w;
      ctx.stroke();
    }
    function arrow(x, y, heading, col) {
      const u = dx[heading],
        v = dy[heading];
      for (const k of [-1, 1])
        line(x + u * 8, y + v * 8, x - u * 4 + k * v * 8, y - v * 4 + k * u * 8, col, 3);
    }
    function boat(x, y, heading, shade) {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(((heading === 8 ? 0 : heading) * Math.PI) / 4);
      for (let i = 0; i < 34; i++) {
        const w = Math.min(11, 3 + i * 0.65, 43 - i);
        rect(-w, i - 17, w * 2, 2, shade ? sky : cream);
      }
      rect(-8, -4, 16, 16, ink);
      rect(-5, -1, 10, 10, shade ? sky : pink);
      line(0, -11, 0, 12, cream, 2);
      ctx.restore();
    }
    const compassPoint = (d) =>
      d === 8
        ? [624, 221]
        : [624 + Math.sin((d * Math.PI) / 4) * 93, 221 - Math.cos((d * Math.PI) / 4) * 93];
    function draw() {
      bg('#11192c');
      text(p.name.toUpperCase(), 12, 24, 22, cream, 'left');
      text(over() ? 'FINISH' : 'BUOY ' + (a.mark + 1), 487, 24, 21, gold, 'right');
      const trial = sail(p, a, h);
      for (let q = 0; q < 80; q++) {
        const x = X(q),
          y = Y(q),
          drift = p.tides.get(Math.floor(q / 10));
        rect(x - 23, y - 23, 46, 46, q % 2 ? '#184360' : '#163e5b');
        if (drift !== undefined) {
          rect(x - 23, y - 19, 46, 38, '#246882');
          arrow(x, y, drift, '#66a9bf');
        } else if (q % 3 === 1) line(x - 13, y + 7, x + 2, y + 7, '#286183', 2);
        if (p.rocks.has(q)) {
          dot(x, y + 3, 22, '#c9a967');
          dot(x - 3, y - 3, 18, '#638967');
          dot(x + 6, y - 7, 12, '#85ad78');
          dot(x - 9, y + 2, 7, '#385f55');
        }
      }
      if (ghost && record() && !over()) {
        const v = replay(p, record().slice(0, a.t));
        if (v.q !== a.q) {
          ring(X(v.q), Y(v.q), 20, sky, 2);
          boat(X(v.q), Y(v.q), v.last, true);
        }
      }
      let previous = initial(p);
      for (const c of log()) {
        const b = sail(p, previous, +c);
        for (let j = 1; j < b.track.length; j++)
          line(X(b.track[j - 1]), Y(b.track[j - 1]), X(b.track[j]), Y(b.track[j]), '#ffefcd50', 3);
        previous = b;
      }
      p.marks.forEach((q, k) => {
        const x = X(q),
          y = Y(q),
          col = k === a.mark ? gold : k < a.mark ? mint : sky;
        dot(x, y, 19, ink);
        ring(x, y, 17, col, 3);
        text(k < a.mark ? '✓' : k + 1, x, y, 22, col);
        if (k === a.mark) ring(x, y, 22, gold);
      });
      if (trial) {
        const path = trial.track;
        for (let j = 1; j < path.length; j++) {
          const from = path[j - 1],
            to = path[j],
            col = trial.carried && j === path.length - 1 ? sky : mint;
          for (let z = 1; z <= 4; z++)
            dot(X(from) + ((X(to) - X(from)) * z) / 5, Y(from) + ((Y(to) - Y(from)) * z) / 5, 3, col);
        }
        ring(X(trial.q), Y(trial.q), 21, mint, 4);
      }
      let x = X(a.q),
        y = Y(a.q);
      if (animation && animation.track.length > 1) {
        const path = animation.track,
          t = animation.t * (path.length - 1),
          n = Math.floor(t),
          m = n + 1;
        x = X(path[n]) + (X(path[m]) - X(path[n])) * (t - n);
        y = Y(path[n]) + (Y(path[m]) - Y(path[n])) * (t - n);
      }
      boat(x, y, a.last, false);
      text('WIND FROM ' + compass[wind()], 624, 34, 22, cream);
      text('NEXT ' + compass[wind(1)] + ' / ' + compass[wind(2)], 624, 69, 19, sky);
      ring(624, 221, 93, '#455579', 3);
      for (let d = 0; d < 9; d++) {
        const [u, v] = compassPoint(d),
          open = sail(p, a, d);
        dot(u, v, 30, d === h ? mint : d === wind() ? pink : open ? '#40577a' : '#242844');
        text(
          d === 8 ? 'WAIT' : compass[d],
          u,
          v,
          d === 8 ? 18 : 22,
          d === h || d === wind() ? ink : open ? cream : '#8895ad',
        );
        if (d !== 8 && d === wind()) line(u - 16, v + 14, u + 16, v - 14, ink, 3);
      }
      text('REPEAT FAST = +1', 624, 374, 19, cream);
      text('STRIPES = DRIFT', 624, 407, 19, sky);
      text('GOLD ' + par[s.page] + ' TURNS', 624, 441, 20, gold);
      text('NORTH ↑', 12, 464, 19, sky, 'left');
      text(
        ghost && record() && !over() ? 'BLUE BOAT · BEST RUN' : 'TAP A HEADING TO PLAN',
        485,
        464,
        18,
        cream,
        'right',
      );
    }
    c.onpointerdown = (e) => {
      const [x, y] = point(e);
      if (x > 495) {
        for (let d = 0; d < 9; d++) {
          const [u, v] = compassPoint(d);
          if (Math.hypot(x - u, y - v) <= 34) {
            preview(d);
            break;
          }
        }
        return;
      }
      const u = x - X(a.q),
        v = y - Y(a.q);
      if (y >= 52 && y < 436)
        preview(Math.hypot(u, v) < 22 ? 8 : (Math.round((Math.atan2(u, -v) * 4) / Math.PI) + 8) % 8);
    };
    hotkeys({
      ...Object.fromEntries([8, 9, 6, 3, 2, 1, 4, 7, 5].map((key, d) => [key, () => preview(d)])),
      x: commit,
      z: back,
      h: hint,
      g: toggle,
      r: reset,
      n: () => page(1),
      b: () => page(-1),
    });
    guide(
      'Pass each numbered buoy in order, including mid-move. Tap a heading or use the number pad (8 north, 5 wait). X sails. The red heading is blocked by wind. Sail one square diagonally into wind or directly downwind, two in other directions. Repeat a two-square heading for a third square. On a striped row the current then pushes one square unless blocked. Wait changes the wind and breaks momentum. Z undoes, H plans a fastest move, G shows your best boat. B and N change races.',
    );
    load();
    loop((dt) => {
      if (animation) {
        animation.t += dt * 3.7;
        if (animation.t >= 1) animation = null;
        draw();
      }
    });
  }
  if (typeof module !== 'undefined')
    module.exports = { regatta, chart, charts, par, initial, sail, replay, route, shift };
  else root.Cabinets.games.regatta = regatta;
})(globalThis);
