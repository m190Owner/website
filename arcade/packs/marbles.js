(function (root) {
  'use strict';
  // Height values increase towards the floor. Each straight rail conserves
  // gravitational energy, losing a small amount of speed on steep bends.
  const step = 1 / 120,
    g = 730;
  const pegX = [158, 276, 394, 512];
  const heights = [94, 132, 170, 208, 246, 284, 322, 360, 398];
  const names = [
    'First flight',
    'Hopscotch',
    'High road',
    'The bowl',
    'Waterfall',
    'Kestrel',
    'Side draft',
    'Jet stream',
    'Dusk',
    'Night ferry',
    'Crosswind',
    'Over the moon',
  ];
  function run(l, p) {
    const rail = [[40, 65], ...p.map((v, i) => [pegX[i], heights[v]])];
    let x = 40,
      y = 65,
      speed = 70,
      angle = 0,
      vx = 0,
      vy = 0,
      seg = 0,
      air = false;
    const path = [[x, y]],
      events = [],
      passes = l.rings.map(() => false);
    let status = 'Stalled',
      finish = -1,
      impact = 0;
    for (let j = 1; j < 850; j++) {
      if (!air) {
        const [ax, ay] = rail[seg],
          [bx, by] = rail[seg + 1],
          slope = (by - ay) / (bx - ax);
        const next = Math.atan(slope);
        if (x === ax && seg > 0) speed *= 1 - 0.2 * (1 - Math.cos(next - angle));
        angle = next;
        speed += step * (g * Math.sin(angle) - 24);
        if (speed <= 0) break;
        x += speed * Math.cos(angle) * step;
        if (x >= bx) {
          x = bx;
          seg++;
          if (seg === 4) {
            air = true;
            vx = speed * Math.cos(angle);
            vy = speed * Math.sin(angle);
          }
        }
        y = ay + (x - ax) * slope;
      } else {
        vx += step * l.wind;
        vy += step * g;
        x += vx * step;
        y += vy * step;
      }
      path.push([x, y]);
      l.rings.forEach(([cx, cy], i) => {
        if (!passes[i] && Math.hypot(x - cx, y - cy) <= 21) {
          passes[i] = true;
          events.push([j, i]);
        }
      });
      const lip = l.lip;
      if (air && vy > 0 && y >= lip && path[j - 1][1] < lip) {
        const ratio = (lip - path[j - 1][1]) / (y - path[j - 1][1]);
        const land = path[j - 1][0] + (x - path[j - 1][0]) * ratio;
        impact = land;
        if (Math.abs(land - l.cup) <= l.width) {
          status = 'Caught';
          finish = j;
          path[j] = [land, lip];
          break;
        }
      }
      if (y > 474 || x > 823 || x < 0) {
        status = impact ? (impact < l.cup ? 'Short' : 'Long') : 'Missed';
        break;
      }
    }
    const caught = finish >= 0,
      stars = passes.filter(Boolean).length;
    return { path, passes, events, status, impact, stars, caught, score: caught ? stars + 1 : 0 };
  }
  function options(k) {
    const spread = k < 3 ? 2 : k < 7 ? 3 : 4;
    return Array.from({ length: 4 }, (_, i) =>
      [0, 1, 2, 3, 4, 5, 6, 7, 8].filter((x) => Math.abs(x - [3, 5, 5, 4][i]) <= spread),
    );
  }
  function each(k, fn) {
    const a = options(k);
    for (const i of a[0])
      for (const j of a[1]) for (const m of a[2]) for (const n of a[3]) fn([i, j, m, n]);
  }
  const courses = [
    {
      wind: 0,
      lip: 396,
      rings: [
        [197, 221],
        [316, 246],
        [460, 267],
      ],
      width: 28,
      cup: 699,
    },
    {
      wind: 0,
      lip: 380,
      rings: [
        [126, 114],
        [352, 259],
        [458, 205],
      ],
      width: 27,
      cup: 685,
    },
    {
      wind: 0,
      lip: 406,
      rings: [
        [195, 234],
        [318, 222],
        [459, 225],
      ],
      width: 26,
      cup: 766,
    },
    {
      wind: 0,
      lip: 370,
      rings: [
        [195, 234],
        [353, 282],
        [457, 281],
      ],
      width: 24,
      cup: 689,
    },
    {
      wind: 0,
      lip: 414,
      rings: [
        [126, 114],
        [316, 259],
        [582, 351],
      ],
      width: 23,
      cup: 686,
    },
    {
      wind: 0,
      lip: 333,
      rings: [
        [196, 260],
        [351, 305],
        [582, 315],
      ],
      width: 22,
      cup: 645,
    },
    {
      wind: -150,
      lip: 378,
      rings: [
        [194, 292],
        [318, 384],
        [581, 254],
      ],
      width: 20,
      cup: 762,
    },
    {
      wind: 140,
      lip: 420,
      rings: [
        [126, 141],
        [351, 174],
        [581, 221],
      ],
      width: 19,
      cup: 713,
    },
    {
      wind: -235,
      lip: 380,
      rings: [
        [194, 185],
        [317, 172],
        [582, 318],
      ],
      width: 18,
      cup: 652,
    },
    {
      wind: 230,
      lip: 350,
      rings: [
        [196, 347],
        [353, 324],
        [581, 247],
      ],
      width: 16,
      cup: 738,
    },
    {
      wind: -280,
      lip: 390,
      rings: [
        [125, 168],
        [320, 346],
        [582, 221],
      ],
      width: 15,
      cup: 670,
    },
    {
      wind: 320,
      lip: 408,
      rings: [
        [194, 272],
        [351, 318],
        [581, 295],
      ],
      width: 14,
      cup: 661,
    },
  ];
  const trophies = [];
  function bests(k) {
    if (!trophies[k]) {
      const l = courses[k],
        wins = [];
      each(k, (p) => {
        const [x, y] = l.rings[0];
        const y0 = x < 158 ? 65 : heights[p[0]],
          y1 = x < 158 ? heights[p[0]] : heights[p[1]];
        if (Math.abs(y - (y0 + ((x - (x < 158 ? 40 : 158)) * (y1 - y0)) / 118)) > 64) return;
        if (run(l, p).score === 4) wins.push(p);
      });
      trophies[k] = wins;
    }
    return trophies[k];
  }
  function advice(k, p) {
    let min = Infinity,
      result;
    for (const win of bests(k)) {
      const d = p.reduce((sum, n, i) => sum + Math.abs(win[i] - n), 0);
      if (d < min) {
        min = d;
        result = win;
      }
    }
    return result;
  }
  const initial = () => [3, 5, 5, 4];
  function layout(k, v) {
    const choices = options(k);
    return v.map((n, i) => (choices[i].includes(n) ? n : initial()[i]));
  }
  function marbles(u) {
    const { s, canvas, loop, button, metrics, score, say, hotkeys, guide } = u;
    const { c, point, rect, dot, line, text, bg, ctx } = canvas(
      'Marble workshop. Drag any of the four vertical sliders to reshape the track. Catch the marble in the striped cup.',
      820,
      524,
    );
    const white = '#fff6dc',
      mint = '#90ffd4',
      ink = '#151a36',
      blue = '#70d9fa',
      gold = '#ffd46a',
      coral = '#ff9376';
    const idx = () => s.page,
      board = () => s.track[idx()],
      history = () => s.undo[idx()];
    let l,
      p,
      v,
      age,
      current = 0,
      playing = false,
      ghost = false,
      carry = 0,
      drag = -1,
      prior;
    function draw() {
      bg('#1a2040');
      const slots = options(idx()),
        frame = v.path[age],
        atEnd = age === v.path.length - 1;
      const ring = (x, y, r, color, w) => {
        ctx.beginPath();
        ctx.arc(x, y, r, 0, 2 * Math.PI);
        ctx.strokeStyle = color;
        ctx.lineWidth = w;
        ctx.stroke();
      };
      rect(0, 0, 820, 43, ink);
      text(names[idx()], 18, 22, 25, white, 'left');
      text(
        l.wind ? (l.wind < 0 ? 'Wind ← ' : 'Wind → ') + Math.abs(l.wind) : 'Calm air',
        800,
        22,
        24,
        blue,
        'right',
      );
      const metal = '#424971';
      for (let x = 40; x <= 800; x += 39) for (let j = 0; j < 11; j++) dot(x, 67 + 38 * j, 1.6, metal);
      rect(0, 459, 820, 65, ink);
      for (let i = 0; i < 4; i++) {
        const x = pegX[i],
          track = slots[i];
        line(x, heights[track[0]], x, heights[track.at(-1)], '#111830', 13);
        for (const n of track) dot(x, heights[n], 5, n === p[i] ? white : metal);
        rect(x - 45, 469, 90, 44, current === i ? blue : '#33395d');
        text('ABCD'[i] + ' ' + (p[i] + 1), x, 492, 26, current === i ? ink : white);
      }
      let last = [40, 65];
      for (let i = 0; i < 4; i++) {
        const x = pegX[i],
          y = heights[p[i]];
        line(last[0], last[1] + 9, x, y + 9, ink, 17);
        line(last[0], last[1] + 9, x, y + 9, '#879dd1', 9);
        line(last[0], last[1] + 6, x, y + 6, white, 3);
        last = [x, y];
      }
      for (let i = 0; i < 4; i++) {
        const x = pegX[i],
          y = heights[p[i]];
        dot(x, y + 8, 19, ink);
        dot(x, y + 8, 15, i === current ? blue : '#939dcd');
        dot(x, y + 8, 7, ink);
      }
      const x = l.cup,
        w = l.width,
        y = l.lip;
      rect(x - w - 7, y, 2 * w + 14, 36, coral);
      rect(x - w, y, 2 * w, 26, ink);
      rect(x - w - 11, y - 4, 11, 11, white);
      rect(x + w, y - 4, 11, 11, white);
      for (let i = -w; i < w; i += 13) rect(x + i, y + 27, 7, 8, white);
      if (s.trace && !playing && !age) {
        for (let j = 0; j < v.path.length; j += 4) {
          const [x, y] = v.path[j];
          if (x > 512 && y < 455 && y > 40) dot(x, y, 3, blue);
        }
      }
      l.rings.forEach(([x, y], i) => {
        const hit = v.events.some(([t, n]) => n === i && t <= age);
        ring(x, y, 24, ink, 10);
        ring(x, y, 23, hit ? mint : gold, 5);
        if (hit) text('✓', x, y, 27, mint);
      });
      for (let j = 1; j <= 6 && age >= j; j++) dot(...v.path[age - j], 9 - j, '#ffada945');
      const [mx, my] = frame;
      if (my < 459 && my >= 42) {
        dot(mx, my, 14, ink);
        dot(mx, my, 11, coral);
        dot(mx - 3, my - 4, 4, white);
      }
      const status = ghost
        ? 'Replay'
        : atEnd
          ? v.score === 4
            ? 'Perfect!'
            : v.status
          : playing
            ? 'Rolling'
            : age
              ? 'Paused'
              : 'Ready';
      text(status, 688, 492, 26, atEnd && !v.caught ? coral : mint);
    }
    function view(msg = '', n = 0) {
      const end = age === v.path.length - 1,
        locked = playing || ghost || (age > 0 && !end);
      metrics(
        ['Run', idx() + 1 + '/12'],
        ['Rings', v.events.filter(([j]) => j <= age).length + '/3'],
        ['Best', s.best[idx()] + '/4'],
        ['Tempo', s.slow ? 'Half' : 'Full'],
      );
      launch.textContent = playing ? 'Pause' : age && !end ? 'Resume' : 'Release';
      up.disabled = locked || p[current] === options(idx())[current][0];
      down.disabled = locked || p[current] === options(idx())[current].at(-1);
      undo.disabled = !history().length || locked;
      tip.disabled = locked;
      replay.disabled = !s.best[idx()];
      trace.textContent = s.trace ? 'Hide path' : 'Show path';
      slow.textContent = s.slow ? 'Full speed' : 'Half speed';
      say(
        msg ||
          (ghost
            ? 'Watching your best layout. Return to editing to keep working on your own rails.'
            : end
              ? v.caught
                ? v.stars === 3
                  ? 'Perfect catch! You collected all three rings.'
                  : 'Caught with ' +
                    v.stars +
                    (v.stars === 1 ? ' ring.' : ' rings.') +
                    ' Collect all three for a perfect run.'
                : v.status === 'Stalled'
                  ? 'The marble rolled to a stop. Make the climb gentler.'
                  : v.impact
                    ? 'Missed the centre by ' +
                      Math.round(Math.abs(v.impact - l.cup)) +
                      ' units ' +
                      (v.impact < l.cup ? 'left.' : 'right.')
                    : 'The marble missed the cup. Change the angle of the final rail.'
              : playing
                ? 'Watch the marble. The wind only acts after it leaves rail D.'
                : age
                  ? 'Paused. Resume the run or return to editing.'
                  : 'Drag a support or select A–D and use the arrows. Catch the marble for one point, plus one per ring.'),
      );
      draw();
      score(s.best.filter((n) => n > 0).length, n);
    }
    function open() {
      l = courses[idx()];
      playing = ghost = false;
      drag = -1;
      carry = 0;
      s.track[idx()] = layout(idx(), board());
      p = board();
      v = run(l, p);
      age = s.age[idx()] = Math.min(s.age[idx()], v.path.length - 1);
      view();
    }
    function edit() {
      s.age[idx()] = 0;
      open();
    }
    function select(i) {
      if (drag < 0) {
        current = i;
        view();
      }
    }
    function remember(old) {
      if (old.some((n, i) => n !== p[i])) {
        history().push(old);
        if (history().length > 40) history().shift();
      }
    }
    function adjust(n, save = true) {
      if (
        playing ||
        ghost ||
        (age > 0 && age !== v.path.length - 1) ||
        p[current] === n ||
        !options(idx())[current].includes(n)
      )
        return;
      const before = p.slice();
      p[current] = n;
      if (save) remember(before);
      s.age[idx()] = age = 0;
      v = run(l, p);
      view('', Number(save));
    }
    function back() {
      if (!history().length || playing || ghost || (age > 0 && age !== v.path.length - 1)) return;
      s.track[idx()] = history().pop();
      edit();
    }
    function advise() {
      if (tip.disabled) return;
      const q = advice(idx(), p),
        i = q.findIndex((n, i) => n !== p[i]);
      if (i === -1) return view('All three rings and the cup are lined up. Release the marble.');
      current = i;
      view(
        'Move ' +
          'ABCD'[i] +
          (p[i] < q[i] ? ' down' : ' up') +
          ' to slot ' +
          (q[i] + 1) +
          ' for a route to all three rings.',
      );
    }
    function toggle() {
      if (drag >= 0) return;
      if (playing) {
        playing = false;
        view();
        return;
      }
      if (age === v.path.length - 1) {
        age = 0;
        if (!ghost) s.age[idx()] = 0;
      }
      carry = 0;
      playing = true;
      view('', ghost ? 0 : 1);
    }
    function watch() {
      if (drag >= 0) return;
      if (!s.best[idx()]) return;
      p = layout(idx(), s.record[idx()]);
      v = run(l, p);
      ghost = playing = true;
      carry = age = 0;
      view();
    }
    function pace() {
      s.slow = !s.slow;
      view();
    }
    function show() {
      s.trace = !s.trace;
      view();
    }
    const page = (d) => () => {
      s.page = (idx() + d + 12) % 12;
      open();
    };
    const launch = button('Release', toggle),
      up = button('Raise', () => adjust(p[current] - 1)),
      down = button('Lower', () => adjust(p[current] + 1)),
      undo = button('Undo', back);
    button('Edit track', edit);
    const tip = button('Hint', advise),
      trace = button('', show),
      slow = button('', pace),
      replay = button('Replay best', watch);
    button('Reset rails', () => {
      const old = board().slice();
      s.track[idx()] = initial();
      edit();
      remember(old);
      view();
    });
    button('Previous', page(-1));
    button('Next run', page(1));
    hotkeys({
      ' ': toggle,
      a: () => select(0),
      b: () => select(1),
      c: () => select(2),
      d: () => select(3),
      ArrowLeft: () => select((current + 3) % 4),
      ArrowRight: () => select((current + 1) % 4),
      ArrowUp: () => adjust(p[current] - 1),
      ArrowDown: () => adjust(p[current] + 1),
      z: back,
      h: advise,
      t: show,
      s: pace,
      r: watch,
      e: edit,
      p: page(-1),
      n: page(1),
    });
    function slide(y) {
      const choices = options(idx())[drag];
      const n = choices.reduce((a, b) => (Math.abs(y - heights[a]) < Math.abs(y - heights[b]) ? a : b));
      adjust(n, false);
    }
    c.onpointerdown = (e) => {
      if (playing || ghost || drag >= 0) return;
      const [x, y] = point(e),
        i = Math.round((x - 158) / 118);
      if (i < 0 || i > 3) return;
      select(i);
      if (y >= 459 || (age && age !== v.path.length - 1)) return;
      c.setPointerCapture?.(e.pointerId);
      prior = p.slice();
      drag = i;
      slide(y);
    };
    c.onpointermove = (e) => {
      if (drag >= 0) slide(point(e)[1]);
    };
    c.onpointerup = c.onpointercancel = () => {
      if (drag >= 0) {
        remember(prior);
        drag = -1;
        view('', 1);
      }
    };
    document.addEventListener('visibilitychange', () => {
      if (document.hidden && playing) toggle();
    });
    loop((dt) => {
      if (!playing) return;
      carry += dt * (s.slow ? 0.5 : 1);
      const before = age;
      while (carry >= step && age < v.path.length - 1) {
        age++;
        carry -= step;
      }
      if (!ghost) s.age[idx()] = age;
      if (age === v.path.length - 1) {
        playing = false;
        if (ghost) {
          open();
          view('Replay finished. Your previous track is restored.');
          return;
        }
        if (v.score > s.best[idx()]) {
          s.best[idx()] = v.score;
          s.record[idx()] = p.slice();
        }
        view();
        return;
      }
      if (
        v.events.some(([t]) => before < t && t <= age) ||
        Math.floor(before / 45) !== Math.floor(age / 45)
      )
        view();
      else draw();
    });
    guide(
      'Route the marble into the striped cup. A steeper drop gains speed, sharp bends lose speed and a rising final rail launches it upward. Drag supports or choose A–D and use ↑/↓. Space rolls or pauses. E returns to editing, H hints, Z undoes, T previews the flight and S slows it down. R watches your best run. N/P change courses. A perfect run needs all three rings before the catch.',
    );
    open();
  }
  if (typeof module !== 'undefined')
    module.exports = { marbles, courses, options, initial, run, bests, advice, layout };
  else root.Cabinets.games.marbles = marbles;
})(globalThis);
