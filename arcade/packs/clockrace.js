(function (root) {
  'use strict';
  const mod = (x) => ((x % 12) + 12) % 12;
  const actions = ['Ride', 'In', 'Out', 'Boost'];
  function port(f, t) {
    return mod(f.dock + f.spin * t);
  }
  function init(f) {
    return { lane: 2, pos: 0, keys: 0, boost: f.boost, t: 0, dead: false, done: false };
  }
  function tick(f, r, m) {
    if (r.done || r.dead || r.t >= 48 || (m === 3 && !r.boost)) return null;
    let lane = r.lane + (m === 1 ? -1 : m === 2 ? 1 : 0);
    if (lane < 0 || lane > 2) return null;
    const pos = mod(r.pos + f.speed[lane] * (m === 3 ? 2 : 1)),
      t = r.t + 1;
    const cell = 12 * lane + pos;
    const star = f.stars.indexOf(cell),
      keys = star < 0 ? r.keys : r.keys | (1 << star);
    const dead = f.rocks.includes(cell);
    return {
      lane,
      pos,
      t,
      keys,
      boost: r.boost - Number(m === 3),
      dead,
      done: !dead && cell === port(f, t) && keys === 7,
    };
  }
  function replay(f, row) {
    let r = init(f);
    for (const v of row) {
      let a = tick(f, r, v);
      if (!a) break;
      r = a;
    }
    return r;
  }
  function solve(f, r = init(f)) {
    let q = [[r, []]],
      seen = new Set();
    for (const [a, path] of q) {
      if (a.done) return path;
      const id = [a.lane, a.pos, a.keys, a.boost, a.t % 12].join();
      if (seen.has(id)) continue;
      seen.add(id);
      for (let i = 0; i < 4; i++) {
        const b = tick(f, a, i);
        if (b && !b.dead) q.push([b, path.concat(i)]);
      }
    }
    return null;
  }
  const races = [
    {
      speed: [1, 1, 1],
      spin: 0,
      dock: 9,
      stars: [8, 13, 27],
      rocks: [],
      boost: 0,
      par: 9,
      name: 'First light',
    },
    {
      speed: [1, -1, 1],
      spin: 0,
      dock: 3,
      stars: [2, 12, 34],
      rocks: [],
      boost: 0,
      par: 11,
      name: 'Counterturn',
    },
    {
      speed: [2, 1, -1],
      spin: 0,
      dock: 3,
      stars: [11, 22, 32],
      rocks: [],
      boost: 0,
      par: 10,
      name: 'Far side',
    },
    {
      speed: [2, -1, 1],
      spin: 1,
      dock: 7,
      stars: [1, 23, 29],
      rocks: [18],
      boost: 1,
      par: 9,
      name: 'Comet',
    },
    {
      speed: [-1, 1, 2],
      spin: -1,
      dock: 9,
      stars: [4, 20, 27],
      rocks: [22],
      boost: 1,
      par: 11,
      name: 'Red eye',
    },
    {
      speed: [-2, 1, -1],
      spin: 1,
      dock: 3,
      stars: [8, 20, 28],
      rocks: [29, 22],
      boost: 1,
      par: 12,
      name: 'Long arc',
    },
    {
      speed: [1, 2, -2],
      spin: -1,
      dock: 1,
      stars: [5, 13, 30],
      rocks: [14, 35],
      boost: 1,
      par: 11,
      name: 'Ice belt',
    },
    {
      speed: [-1, -2, 1],
      spin: 1,
      dock: 0,
      stars: [1, 12, 29],
      rocks: [16, 32, 27],
      boost: 1,
      par: 12,
      name: 'Dusk',
    },
    {
      speed: [2, 1, -2],
      spin: -1,
      dock: 5,
      stars: [6, 23, 26],
      rocks: [27, 33, 12],
      boost: 2,
      par: 11,
      name: 'Double sun',
    },
    {
      speed: [-2, 2, -1],
      spin: 1,
      dock: 3,
      stars: [9, 19, 26],
      rocks: [27, 33, 14, 23],
      boost: 2,
      par: 12,
      name: 'Dust cloud',
    },
    {
      speed: [1, -2, 3],
      spin: -1,
      dock: 6,
      stars: [4, 12, 34],
      rocks: [22, 35, 29, 16],
      boost: 2,
      par: 13,
      name: 'Umbra',
    },
    {
      speed: [-2, 3, -1],
      spin: 1,
      dock: 7,
      stars: [3, 22, 35],
      rocks: [28, 34, 14, 19, 17],
      boost: 2,
      par: 13,
      name: 'Last orbit',
    },
  ];
  function stars(f, r) {
    return r.done ? 1 + Number(r.t <= f.par + 3) + Number(r.t === f.par) : 0;
  }
  function clockrace(u) {
    const { s, canvas, hotkeys, button, say, guide, score, loop, metrics } = u;
    const { c, ctx, bg, rect, line, dot, text, point } = canvas('Clockwork Orbit', 800, 540);
    let f,
      r,
      live = false,
      queued = 0,
      clock = 0,
      note = '',
      review = -1,
      from = null,
      age = 0;
    const log = () => s.logs[s.page],
      best = () => s.best[s.page],
      cyan = '#6ee9ff',
      mint = '#93f7b5',
      pink = '#ff8495',
      gold = '#ffdf7a',
      ink = '#0b152d',
      hues = ['#cdacff', cyan, mint];
    const hour = (k) => mod(k) || 12;
    const label = (v) => 'ABC'[v.lane] + hour(v.pos);
    const position = (k, lane) => [
      268 + Math.sin((k * Math.PI) / 6) * (87 + 62 * lane),
      270 - Math.cos((k * Math.PI) / 6) * (87 + 62 * lane),
    ];
    function circle(x, y, r, col, w) {
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.lineWidth = w;
      ctx.strokeStyle = col;
      ctx.stroke();
    }
    function draw() {
      bg(ink);
      for (let i = 0; i < 12; i++) {
        const [x, y] = position(i, 2.57);
        text(hour(i), x, y, 21, '#a0b4ce');
        line(...position(i, 0), ...position(i, 2), '#2a364e', 1);
      }
      for (let lane = 0; lane < 3; lane++) {
        const col = hues[lane],
          v = f.speed[lane];
        circle(268, 270, 87 + 62 * lane, col + '88', 3);
        for (let k = 0; k < 12; k++) {
          const [x, y] = position(k, lane),
            id = lane * 12 + k,
            index = f.stars.indexOf(id);
          dot(x, y, 8, ink);
          circle(x, y, 7, col, 2);
          if (index >= 0 && !(r.keys & (1 << index))) {
            dot(x, y, 16, gold);
            text('✦', x, y, 25, ink);
          }
          if (f.rocks.includes(id)) {
            dot(x, y, 15, '#7d364c');
            text('×', x, y, 28, pink);
          }
          if (k % 3 === 1) {
            const a = k + 0.48,
              b = a + Math.sign(v) * 0.13;
            for (let d of [-0.09, 0.09]) line(...position(a, lane + d), ...position(b, lane), col, 3);
          }
        }
      }
      const dock = port(f, r.t);
      for (const k of [dock, port(f, r.t + 1)]) {
        const [x, y] = position(k, 0);
        circle(x, y, 19, k === dock ? '#fff' : '#ffffff57', 3);
      }
      for (let i = 0; i < 3; i++) dot(246 + i * 22, 270, 8, r.keys & (1 << i) ? gold : '#394764');
      let moving = from && age < 1;
      for (let i = 0; i < 4; i++) {
        let v = tick(f, r, i),
          y = 222 + i * 65;
        const lit = live && i === queued,
          col = v ? (v.dead ? pink : hues[v.lane]) : '#677894';
        rect(537, y, 252, 59, lit ? cyan : '#243353');
        rect(541, y + 4, 244, 51, ink);
        text(i + 1 + ' ' + actions[i], 552, y + 30, 22, v ? '#fff' : col, 'left');
        text(
          v ? label(v) + (v.dead ? ' ×' : v.done ? ' ✓' : v.keys !== r.keys ? ' ✦' : '') : '—',
          773,
          y + 30,
          23,
          col,
          'right',
        );
        if (v && !moving) {
          let [x, y] = position(v.pos, v.lane);
          dot(x + 14, y - 12, 11, v.dead ? pink : lit ? cyan : '#344568');
          text(i + 1, x + 14, y - 11, 17, '#fff');
        }
      }
      const t = moving ? 1 - (1 - age) ** 2 : 1;
      let [x, y] = moving
        ? position(from.pos + from.jump * t, from.lane + (r.lane - from.lane) * Math.min(1, 3 * t))
        : position(r.pos, r.lane);
      if (moving)
        for (let j = 1; j <= 5; j++) {
          let t0 = Math.max(0, t - 0.055 * j);
          dot(
            ...position(
              from.pos + from.jump * t0,
              from.lane + (r.lane - from.lane) * Math.min(1, 3 * t0),
            ),
            9 - j,
            '#92eaff77',
          );
        }
      dot(x, y, 15, r.dead ? pink : '#fff');
      dot(x, y, 10, ink);
      dot(x, y, 6, r.dead ? pink : cyan);
      text(s.page + 1 + '/12  ' + f.name, 661, 31, 24, gold);
      for (let k = 0; k < 3; k++) {
        const v = f.speed[k];
        text(['A  Inner', 'B  Middle', 'C  Outer'][k], 542, 73 + k * 34, 22, hues[k], 'left');
        text((v > 0 ? '+' : '') + v, 779, 73 + k * 34, 23, hues[k], 'right');
      }
      text('Dock ' + hour(dock) + ' → ' + hour(dock + f.spin), 661, 188, 23);
      text(
        review >= 0
          ? 'REPLAY ' + review + '/' + best().length
          : live
            ? 'LIVE  ' + actions[queued]
            : 'PAR ' + f.par + '   ' + label(r),
        662,
        507,
        23,
        gold,
      );
      if (live) rect(536, 529, 250 * (1 - clock / 1.25), 6, mint);
    }
    function show(n = 0) {
      const starsNow = stars(f, r),
        past = review >= 0,
        lock = r.done || r.dead || r.t >= 48;
      if (lock) live = false;
      if (!past && starsNow && (!best().length || best().length > r.t)) s.best[s.page] = log().slice();
      metrics(
        ['Beacons', f.stars.filter((_, i) => r.keys & (1 << i)).length + '/3'],
        ['Ticks', r.t],
        ['Boosts', r.boost],
        ['Best', stars(f, replay(f, best())) + '/3'],
      );
      controls.forEach((b, i) => (b.disabled = past || !tick(f, r, i)));
      auto.disabled = past || lock;
      auto.textContent = live ? 'Pause' : 'Live';
      undo.disabled = reset.disabled = past || !r.t;
      hint.disabled = lock || past;
      film.textContent = past ? 'Return' : 'Best run';
      film.disabled = !best().length;
      step.hidden = !past;
      step.disabled = !past || review === best().length;
      const msg = past
        ? 'Replay · Enter advances a tick.'
        : r.done
          ? 'Docked! ' + starsNow + '/3 stars in ' + r.t + ' ticks. N for next.'
          : lock
            ? (r.dead ? 'Meteor impact!' : 'Out of time.') + ' Undo a tick or retry.'
            : live
              ? 'Queued ' + actions[queued] + '. Choose before the bar empties.'
              : note ||
                (!s.page && !r.t
                  ? 'Start with In to catch the beacon at B1.'
                  : 'Land on all three gold beacons, then meet the white ring.');
      say(msg);
      c.setAttribute(
        'aria-label',
        msg +
          ' You are at ' +
          label(r) +
          '. Dock next A' +
          hour(port(f, r.t + 1)) +
          '. ' +
          actions
            .map((a, i) => {
              let v = tick(f, r, i);
              return v
                ? a + ' to ' + label(v) + (v.dead ? ' danger' : v.keys !== r.keys ? ' beacon' : '')
                : '';
            })
            .filter(Boolean)
            .join('. '),
      );
      draw();
      score(
        s.best.reduce((total, row, i) => total + stars(races[i], replay(races[i], row)), 0),
        n,
      );
    }
    function open(d) {
      s.page = (s.page + d + 12) % 12;
      f = races[s.page];
      r = replay(f, log());
      log().length = r.t;
      queued = clock = 0;
      review = -1;
      note = '';
      live = false;
      from = null;
      show();
    }
    function go(i) {
      const v = tick(f, r, i);
      if (!v) return;
      from = { ...r, jump: f.speed[v.lane] * (i === 3 ? 2 : 1) };
      age = 0;
      if (review < 0) log().push(i);
      else review++;
      r = v;
      queued = 0;
      note = '';
      show(review < 0 ? 1 : 0);
    }
    const controls = actions.map((a, i) =>
      button(a, () => {
        if (live) {
          queued = i;
          show();
        } else go(i);
      }),
    );
    const auto = button('Live', () => {
      live = !live;
      queued = clock = 0;
      note = '';
      show();
    });
    const undo = button('Undo', () => {
        log().pop();
        open(0);
      }),
      reset = button('Retry', () => {
        log().length = 0;
        open(0);
      });
    const hint = button('Hint', () => {
      live = false;
      const path = solve(f, r);
      note = path
        ? 'Try ' + actions[path[0]] + '. Shortest finish from here takes ' + path.length + ' more ticks.'
        : 'No route left. Undo or retry.';
      show();
    });
    const film = button('Best run', () => {
      if (review >= 0) return open(0);
      review = 0;
      live = false;
      from = null;
      r = init(f);
      show();
    });
    const step = button('Step', () => go(best()[review]));
    button('Previous', () => open(-1));
    button('Next race', () => open(1));
    hotkeys({
      ...Object.fromEntries(controls.map((b, i) => [i + 1, () => b.click()])),
      ArrowUp: () => controls[1].click(),
      ArrowDown: () => controls[2].click(),
      Enter: () => (review >= 0 ? step.click() : controls[0].click()),
      p: () => auto.click(),
      h: () => hint.click(),
      v: () => film.click(),
      u: () => undo.click(),
      r: () => reset.click(),
      j: () => open(-1),
      n: () => open(1),
    });
    c.onpointerdown = (e) => {
      const [x, y] = point(e);
      if (x > 530) {
        controls[Math.floor((y - 222) / 65)]?.click();
        return;
      }
      let d = 36,
        k = -1;
      for (let i = 0; i < 4; i++) {
        const v = tick(f, r, i);
        if (!v) continue;
        const [a, b] = position(v.pos, v.lane),
          m = Math.hypot(a - x, b - y);
        if (m < d) {
          d = m;
          k = i;
        }
      }
      controls[k]?.click();
    };
    loop((dt) => {
      if (!live && (!from || age >= 1)) return;
      age += dt * 3;
      if (live) {
        clock += dt;
        if (clock >= 1.25) {
          clock -= 1.25;
          go(queued);
          return;
        }
      }
      draw();
    });
    guide(
      'Tracks A to C run from inside to outside. Positive speeds go clockwise. Ride (1) stays on track. In (2) or Out (3) changes track before moving. Boost (4) travels twice as far. Only landings count. Collect all gold beacons and meet the dock at its next hour. Avoid red crosses. Tap a destination or action. P starts live play with automatic rides. Finish within 48 ticks, within par + 3 for two stars or at par for three. U undoes, H hints, R retries, V reviews with Enter and J/N change races.',
    );
    s.best.forEach((row, i) => {
      const a = replay(races[i], row);
      if (!a.done || a.t !== row.length) s.best[i] = [];
    });
    open(0);
  }
  if (typeof module !== 'undefined')
    module.exports = { clockrace, races, init, tick, port, replay, solve, stars };
  else root.Cabinets.games.clockrace = clockrace;
})(globalThis);
