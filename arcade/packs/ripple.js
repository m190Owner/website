(function (root) {
  'use strict';
  const lakes = [
    {
      name: 'Blue Pond',
      wind: [0],
      finish: 923,
      gates: [],
      rings: [
        [90, 76],
        [878, 32],
      ],
    },
    {
      name: 'Tall Grass',
      wind: [0],
      finish: 1005,
      gates: [
        [529, 49],
        [769, 49],
      ],
      rings: [
        [131, 135],
        [960, 32],
      ],
    },
    {
      name: 'Mill Bridge',
      wind: [0],
      finish: 874,
      gates: [
        [255, -54],
        [638, -54],
      ],
      rings: [
        [90, 76],
        [829, 90],
      ],
    },
    {
      name: 'East Wind',
      wind: [2, 1, -1],
      finish: 1262,
      gates: [
        [666, 49],
        [861, -54],
        [1217, 49],
      ],
      rings: [
        [131, 135],
        [402, 90],
        [1008, 32],
        [1217, 90],
      ],
    },
    {
      name: 'Reed Beds',
      wind: [-1, 2],
      finish: 1379,
      gates: [
        [489, -54],
        [681, 49],
        [1132, -54],
        [1334, 49],
      ],
      rings: [
        [90, 76],
        [296, 90],
        [929, 90],
        [1334, 90],
      ],
    },
    {
      name: 'Jetty',
      wind: [1, 0, -2],
      finish: 1310,
      gates: [
        [490, -54],
        [665, 49],
        [1041, 49],
        [1265, 49],
      ],
      rings: [
        [131, 135],
        [342, 32],
        [845, 32],
        [1265, 90],
      ],
    },
    {
      name: 'Dragonfly',
      wind: [-2, 1, 2],
      finish: 1553,
      gates: [
        [550, -54],
        [762, 49],
        [1098, -54],
        [1310, 49],
      ],
      rings: [
        [131, 135],
        [370, 90],
        [960, 32],
        [1508, 32],
      ],
    },
    {
      name: 'Driftwood',
      wind: [2, -2, -1, 1],
      finish: 1475,
      gates: [
        [449, 49],
        [665, 49],
        [1114, -54],
        [1257, -54],
      ],
      rings: [
        [90, 76],
        [265, 32],
        [905, 90],
        [1430, 90],
      ],
    },
    {
      name: 'Low Tide',
      wind: [-1, 2, -2],
      finish: 1594,
      gates: [
        [296, 49],
        [489, -54],
        [673, 49],
        [844, -54],
        [991, -54],
        [1176, 49],
        [1346, -54],
        [1549, 49],
      ],
      rings: [
        [90, 76],
        [296, 90],
        [844, 32],
        [1346, 32],
        [1549, 90],
      ],
    },
    {
      name: 'Heron Lake',
      wind: [2, -2, 0, 2],
      finish: 1825,
      gates: [
        [402, 49],
        [600, -54],
        [782, 49],
        [1038, 49],
        [1255, -54],
        [1397, -54],
        [1579, 49],
        [1780, -54],
      ],
      rings: [
        [131, 135],
        [402, 90],
        [1038, 90],
        [1579, 90],
        [1780, 32],
      ],
    },
    {
      name: 'Blue Hour',
      wind: [1, -2, 2, -1],
      finish: 1965,
      gates: [
        [312, 49],
        [544, 49],
        [729, -54],
        [921, 49],
        [1161, 49],
        [1393, 49],
        [1578, -54],
        [1725, -54],
        [1920, 49],
      ],
      rings: [
        [90, 76],
        [312, 90],
        [921, 90],
        [1578, 32],
        [1920, 90],
      ],
    },
    {
      name: 'Night Ferry',
      wind: [-2, 2, 1, 0, -1],
      finish: 2235,
      gates: [
        [328, -54],
        [526, 49],
        [790, 49],
        [989, -54],
        [1172, 49],
        [1346, -54],
        [1544, 49],
        [1808, 49],
        [2007, -54],
        [2190, 49],
      ],
      rings: [
        [131, 135],
        [328, 32],
        [989, 32],
        [1544, 90],
        [2190, 90],
      ],
    },
  ];
  function launch(k, arc) {
    return {
      x: 0,
      y: 46,
      vx: 3.75,
      vy: arc ? 5.6 : 3.3,
      age: 0,
      skips: 0,
      spin: 3,
      armed: 0,
      rings: 0,
      reason: '',
      k,
    };
  }
  function drop(t) {
    const b = t.vy + 0.09;
    return Math.ceil((b + Math.sqrt(b * b + 0.36 * t.y)) / 0.18);
  }
  function flick(t, m) {
    if (t.reason || t.armed || drop(t) > 16 || m < 1 || m > 2) return false;
    t.armed = m;
    return true;
  }
  function step(t, l = lakes[t.k]) {
    if (t.reason) return;
    t.age++;
    t.x += t.vx;
    t.y += t.vy;
    t.vy -= 0.18;
    if (t.y <= 0) {
      t.y = 0;
      t.skips++;
      if (!t.armed && !--t.spin) {
        t.reason = 'Sank';
        return;
      }
      if (t.armed) t.vy = t.armed === 2 ? 5.6 : 3.3;
      else t.vy = 2.6;
      t.vx = 3.75 + l.wind[(t.skips - 1) % l.wind.length] * 0.25;
      t.armed = 0;
    }
    for (const [x, h] of l.gates)
      if (Math.abs(t.x - x) <= 9 && (h > 0 ? t.y <= h : t.y >= -h)) {
        t.reason = h > 0 ? 'Reeds' : 'Bridge';
        return;
      }
    l.rings.forEach(([x, y], i) => {
      if (Math.hypot(t.x - x, t.y - y) < 28) t.rings |= 1 << i;
    });
    if (t.x >= l.finish) t.reason = 'Across';
  }
  function replay(k, log, age, clean) {
    if (!log.length) return null;
    clean?.push(log[0]);
    let t = launch(k, log[0]),
      i = 1;
    // A save can land between queuing a flick and advancing the next frame.
    while (!t.reason) {
      while (i < log.length && Math.floor(log[i] / 3) <= t.age) {
        if (Math.floor(log[i] / 3) === t.age && flick(t, log[i] % 3)) clean?.push(log[i]);
        i++;
      }
      if (t.age >= age) break;
      step(t);
    }
    return t;
  }
  function rank(t) {
    return !t
      ? 0
      : t.reason === 'Across'
        ? 2 + Number(t.rings === (1 << lakes[t.k].rings.length) - 1)
        : t.age
          ? 1
          : 0;
  }
  function ripple(u) {
    const { s, metrics, button, say, score, hotkeys, canvas, guide, loop } = u;
    const { rect, text, dot, line, point, c, ctx } = canvas(
      'Stone skipping. A or left half for low, D or right half for high.',
      760,
      456,
    );
    const gold = '#ffe27d',
      ice = '#acffe3',
      ink = '#191938',
      white = '#fffbec';
    const slot = () => s.page + (s.study ? 12 : 0),
      log = () => s.logs[slot()],
      lake = () => lakes[s.page];
    let t, paused, carry, watch, i, trails, spray;
    // Once the flag is closer than the next bounce, coast to the finish.
    const needsBounce = (a) => a.x + drop(a) * a.vx <= lake().finish;
    const ready = () => t && !t.reason && !t.armed && drop(t) <= 16 && needsBounce(t);
    const medals = ['Open', 'Tried', 'Across', 'Gold'];
    function draw() {
      const l = lake(),
        x = t?.x || 0,
        cam = x - 118,
        Y = 318,
        night = s.page >= 10;
      const sky = ctx.createLinearGradient(0, 0, 0, Y);
      sky.addColorStop(0, night ? '#161343' : '#535ba0');
      sky.addColorStop(1, night ? '#ac709c' : '#ffa97f');
      rect(0, 0, 760, Y, sky);
      dot(575 - x * 0.025, 135, 55, night ? white : '#ffdd91');
      if (night) dot(597 - x * 0.025, 114, 49, '#47396a');
      for (let j = 0; j < 24; j++)
        dot((j * 151 + 760 - x * 0.06) % 760, 54 + ((j * j) % 96), 1 + (j % 2), white);
      function hill(px, py, h, col) {
        for (let j = 0; j < h; j += 3) rect(px - j, py - h + j, 2 * j, 4, col);
      }
      for (let j = 0; j < 15; j++) hill(j * 88 - 80 - x * 0.13, Y, 70 + ((j * 37) % 82), '#51456a');
      for (let j = 0; j < 42; j++) {
        const a = j * 39 - x * 0.32;
        hill(a, Y, 18 + ((j * 7) % 59), '#273760');
      }
      rect(0, Y, 760, 70, '#287898');
      rect(0, Y, 760, 5, '#a0fbff');
      for (let j = 0; j < 100; j++) {
        const a = ((((j * 89 - x * 0.9) % 790) + 790) % 790) - 20;
        rect(a, Y + 9 + ((j * 17) % 52), 12 + (j % 15), 2, Math.abs(a - 575) < 62 ? gold : '#5da9bb');
      }
      if (cam < 0) {
        rect(0, Y - 46, -cam, 55, '#713d48');
        rect(0, Y - 54, -cam, 12, '#a7b469');
      }
      for (const [a, h] of l.gates) {
        const b = a - cam;
        if (b < -40 || b > 800) continue;
        if (h > 0) {
          for (let j = -12; j < 16; j += 6) {
            line(b + j, Y + 5, b + j * 1.4, Y - h + 7 + Math.abs(j), ice, 4);
            rect(b + j * 1.4 - 3, Y - h + Math.abs(j), 7, 16, '#ff785d');
          }
        } else {
          rect(b - 11, 0, 22, Y + h, '#4a2b41');
          rect(b - 19, Y + h - 16, 38, 16, '#ee865d');
          for (let j = 0; j < 5; j++) rect(b - 10, 65 + 45 * j, 20, 7, '#a66b63');
        }
      }
      const end = l.finish - cam;
      line(end, Y, end, Y - 158, white, 5);
      rect(end, Y - 158, 61, 41, white);
      for (let j = 0; j < 6; j++)
        for (let k = 0; k < 4; k++) if ((j + k) % 2) rect(end + j * 10, Y - 158 + 10 * k, 10, 10, ink);
      function ring(a, b, r, color) {
        ctx.beginPath();
        ctx.arc(a, b, r, 0, Math.PI * 2);
        ctx.lineWidth = 5;
        ctx.strokeStyle = color;
        ctx.stroke();
      }
      l.rings.forEach(([a, b], j) => {
        if (!((t?.rings >> j) & 1)) {
          ring(a - cam, Y - b, 23, ink);
          ring(a - cam, Y - b, 20, gold);
          dot(a - cam, Y - b, 4, gold);
        }
      });
      if (!t || ready() || t.armed) {
        const from = t || launch(s.page, 0),
          start = t ? from.x + drop(from) * from.vx : 0;
        for (const m of [1, 2]) {
          if (t?.armed && t.armed !== m) continue;
          const v = t ? { ...from } : launch(s.page, m - 1);
          if (t) v.armed = m;
          for (let j = 0; j < 100; j++) {
            step(v);
            if (v.x >= start && j % 3 === 0) dot(v.x - cam, Y - v.y, 4, m === 1 ? ice : gold);
            if (v.reason || v.skips > from.skips + Number(!!t)) break;
          }
        }
      }
      for (const [a, b] of trails) dot(a - cam, Y - b, 4, '#ffffff99');
      if (spray) {
        for (let j = -3; j <= 3; j++)
          dot(
            spray.x - cam + j * spray.age,
            Y - (4 - Math.abs(j)) * 0.5 * spray.age * (1 - spray.age / 15) * 3,
            3,
            white,
          );
      }
      const y = Y - (t ? t.y : 46);
      dot(118, y, 13, ink);
      dot(118, y - 2, 10, ready() ? gold : white);
      rect(111, y - 4, 13, 5, '#6b789c');
      rect(0, 0, 760, 53, ink);
      text(l.name, 16, 27, 25, white, 'left');
      text('Spin ' + (t?.spin ?? 3), 378, 27, 23, ice);
      text(watch ? 'Replay' : s.study ? 'Practice' : 'Live', 688, 27, 23, gold);
      rect(473, 20, 122, 13, '#444262');
      rect(473, 20, 122 * Math.min(1, x / l.finish), 13, ice);
      const active = !t || t.reason || ready() || paused;
      for (let j = 0; j < 2; j++) {
        const col = j ? gold : ice;
        rect(380 * j, 387, 380, 69, ink);
        rect(380 * j + 6, 392, 368, 58, active ? col : '#303154');
        text(
          (j ? 'D  HIGH' : 'A  LOW') + (t?.armed === j + 1 ? '  OK' : ''),
          380 * j + 190,
          422,
          27,
          active ? ink : col,
        );
      }
      let tip = !t
        ? 'Choose a throw'
        : t.reason
          ? t.reason === 'Across' && rank(t) === 3
            ? 'Gold crossing!'
            : t.reason
          : paused
            ? 'Paused'
            : ready()
              ? 'Flick!'
              : t.armed
                ? 'Ready'
                : 'Wait';
      if (watch && t.reason) tip = 'Replay over';
      rect(206, 65, 348, 49, ink);
      text(tip, 380, 90, 28, ready() ? gold : white);
      if (t && !t.reason) {
        rect(214, 117, 332, 7, ink);
        rect(214, 117, 332 * Math.min(1, drop(t) / 64), 7, ready() ? gold : ice);
      }
    }
    function refresh(n = 0, msg = '') {
      const l = lake();
      if (!watch && t) {
        s.age[slot()] = t.age;
        if (rank(t) > s.best[slot()]) {
          s.best[slot()] = rank(t);
          if (rank(t) >= 2) s.records[slot()] = log().slice();
        }
      }
      metrics(
        ['Lake', s.page + 1 + '/12'],
        ['Skips', t?.skips || 0],
        ['Rings', l.rings.filter((_, j) => (t?.rings >> j) & 1).length + '/' + l.rings.length],
        ['Best', medals[s.best[slot()]]],
      );
      mode.textContent = s.study ? 'Live play' : 'Practice';
      playBtn.textContent = watch
        ? 'Exit replay'
        : !t
          ? 'Throw low'
          : t.reason
            ? 'Retry'
            : paused
              ? 'Resume'
              : 'Pause';
      review.disabled = watch || !s.records[slot()].length;
      undo.disabled = watch || !t;
      low.disabled = high.disabled = watch || !!(t?.armed && !paused && !t.reason);
      say(
        msg ||
          (watch
            ? 'Watching your best crossing. X exits.'
            : !t
              ? 'Tap low or high to launch. Collect all rings and cross the flag for gold.'
              : t.reason
                ? t.reason === 'Across'
                  ? 'Across! Try the next lake or watch your replay.'
                  : t.reason + '. Rewind to the last bounce or throw again.'
                : paused
                  ? 'Resume with X or tap a throw.'
                  : ready()
                    ? 'Flick now. Choose low under a bridge or high over reeds.'
                    : t.armed
                      ? 'Flick queued for contact.'
                      : 'Wait until the stone glows gold. Each missed flick costs a spin.'),
      );
      draw();
      if (!watch) score(s.best.slice(0, 12).filter((v) => v >= 2).length, n);
    }
    function resetScene() {
      carry = 0;
      trails = [];
      spray = null;
    }
    function load() {
      watch = false;
      resetScene();
      const clean = [];
      t = replay(s.page, log(), s.age[slot()], clean);
      s.logs[slot()] = clean;
      paused = !!t && !t.reason;
      refresh();
    }
    function reset() {
      s.logs[slot()] = [];
      s.age[slot()] = 0;
      load();
    }
    function toss(m) {
      if (watch) return;
      if (!t || t.reason) {
        resetScene();
        s.logs[slot()] = [m - 1];
        t = launch(s.page, m - 1);
        paused = false;
        return refresh(1);
      }
      paused = false;
      if (!needsBounce(t)) return refresh(0, 'Coast to the flag.');
      if (flick(t, m)) {
        log().push(t.age * 3 + m);
        return refresh(1);
      }
      refresh(0, t.armed ? 'Already queued.' : 'Too early. Wait for gold.');
    }
    function pause() {
      if (watch) return load();
      if (!t) return toss(1);
      if (t.reason) return reset();
      if (s.study && ready() && !paused) return refresh(0, 'Practice is waiting. Choose low or high.');
      paused = !paused;
      carry = 0;
      refresh();
    }
    function rewind() {
      if (watch || !t) return;
      // Back up to the previous decision, including a bounce where no flick was made.
      const a = launch(s.page, log()[0]);
      let j = 1,
        last = 0;
      while (a.age < t.age && !a.reason) {
        if (drop(a) === 16 && needsBounce(a)) last = a.age;
        if (j < log().length && Math.floor(log()[j] / 3) === a.age) flick(a, log()[j++] % 3);
        step(a);
      }
      if (!last) return reset();
      s.logs[slot()] = log().filter((v, k) => k === 0 || Math.floor(v / 3) < last);
      s.age[slot()] = last;
      load();
    }
    function reviewBest() {
      if (watch || !s.records[slot()].length) return;
      watch = true;
      paused = false;
      resetScene();
      i = 1;
      t = launch(s.page, s.records[slot()][0]);
      refresh();
    }
    const page = (n) => () => {
        s.page = (s.page + n + 12) % 12;
        load();
      },
      switchMode = () => {
        s.study = !s.study;
        load();
      };
    const low = button('Low', () => toss(1)),
      high = button('High', () => toss(2)),
      playBtn = button('', pause),
      undo = button('Rewind', rewind),
      mode = button('', switchMode),
      review = button('Best replay', reviewBest);
    button('New throw', reset);
    button('Previous', page(-1));
    button('Next lake', page(1));
    hotkeys({
      a: () => toss(1),
      d: () => toss(2),
      x: pause,
      z: rewind,
      m: switchMode,
      b: reviewBest,
      n: page(1),
      p: page(-1),
    });
    c.onpointerdown = (e) => {
      if (watch) return load();
      toss(point(e)[0] < 380 ? 1 : 2);
    };
    document.addEventListener('visibilitychange', () => {
      if (document.hidden && t && !t.reason && !paused && !watch) pause();
    });
    loop((dt) => {
      if (!t || paused || t.reason || (s.study && !watch && ready())) return;
      carry += dt * 48;
      let update = false;
      while (carry >= 1 && !t.reason) {
        carry--;
        if (watch) {
          const a = s.records[slot()];
          while (i < a.length && Math.floor(a[i] / 3) <= t.age) flick(t, a[i++] % 3);
        }
        const prev = t.skips,
          r = t.rings;
        if (spray && ++spray.age > 15) spray = null;
        trails.push([t.x, t.y]);
        if (trails.length > 8) trails.shift();
        step(t);
        if (t.skips !== prev) spray = { x: t.x, age: 0 };
        update ||= r !== t.rings || t.age % 24 === 0 || t.skips !== prev || drop(t) === 16;
        if (s.study && !watch && ready()) {
          carry = 0;
          break;
        }
      }
      if (t.reason || update) refresh();
      else draw();
    });
    guide(
      'A/D or tap left/right to throw low/high. Flick again as the stone turns gold before each bounce. A miss costs one spin. Watch the dotted paths for wind, reeds and low bridges. Cross the flag to win. Z rewinds, X pauses, B replays, N/P switch lakes. M switches to separate practice that waits for each flick.',
    );
    load();
  }
  if (typeof module !== 'undefined')
    module.exports = { ripple, launch, drop, step, flick, replay, rank, lakes };
  else root.Cabinets.games.ripple = ripple;
})(globalThis);
