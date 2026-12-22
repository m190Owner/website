(function (root) {
  'use strict';
  const W = 8,
    H = 6,
    dirs = [1, 8, -1, -8],
    arrows = ['→', '↓', '←', '↑'];

  function move(p, d) {
    const next = p + dirs[d];
    return next >= 0 && next < W * H && Math.abs((p % W) - (next % W)) <= 1 ? next : -1;
  }
  // Every whale reads the starting direction of an eddy on a given beat.
  // It turns one quarter clockwise for each visitor after the pod moves.
  function sail(f, plan, record = true) {
    let pod = f.pod.map(([p, d]) => ({ p, d })),
      eddies = f.eddies.map((b) => b[1]),
      food = 0,
      home = 0;
    const frames = [];
    const seen = new Set();
    const save = () => {
      if (record) frames.push({ pod, eddies, food, home });
    };
    save();
    for (let tick = 0; tick < 48; tick++) {
      const key = pod.map((w) => w.p * 4 + w.d).join(',') + '/' + eddies.join('');
      if (seen.has(key)) return { frames, home, food, end: 'Loop' };
      seen.add(key);
      const next = [],
        turns = eddies.map(() => 0);
      let danger = false;
      for (const { p, d } of pod) {
        if (p < 0) {
          next.push({ p: -1, d: 0 });
          continue;
        }
        const b = f.sites.indexOf(p),
          v = f.eddies.findIndex((e) => e[0] === p);
        if (b >= 0 && plan[b] === -1) return { ask: b };
        let heading = d;
        if (b >= 0 && plan[b] > 0) heading = plan[b] - 1;
        if (v >= 0) {
          heading = eddies[v];
          turns[v]++;
        }
        const dest = move(p, heading);
        if (dest < 0 || f.rocks.includes(dest)) {
          next.push({ p, d: heading, stuck: true });
          danger = true;
        } else if (f.home.includes(dest)) {
          next.push({ p: -1, d: heading, exit: dest });
          home++;
        } else {
          food |= f.food.includes(dest) ? 1 << f.food.indexOf(dest) : 0;
          next.push({ p: dest, d: heading });
        }
      }
      pod = next;
      eddies = eddies.map((d, i) => (d + turns[i]) % 4);
      save();
      if (danger) return { frames, home, food, end: 'Reef' };
      if (home === pod.length) return { frames, home, food, end: 'Home' };
    }
    return { frames, home, food, end: 'Timeout' };
  }
  const used = (plan) => plan.filter((v) => v > 0).length;
  function solve(f) {
    const row = f.sites.map(() => -1),
      solutions = [];
    function visit(budget) {
      const r = sail(f, row, false);
      if (r.ask !== undefined) {
        for (let v = 0; v <= (budget ? 4 : 0); v++) {
          row[r.ask] = v;
          visit(budget - Number(v !== 0));
        }
        row[r.ask] = -1;
      } else if (r.end === 'Home')
        solutions.push({ plan: row.map((n) => Math.max(n, 0)), food: r.food });
    }
    visit(f.limit);
    return solutions.sort((a, b) => used(a.plan) - used(b.plan));
  }
  const bays = [
    {
      name: 'The calf',
      pod: [[0, 0]],
      home: [46],
      rocks: [47, 16, 36, 40, 37, 34, 32],
      sites: [3, 6, 19, 43],
      eddies: [],
      food: [11, 45],
      limit: 3,
      par: 2,
    },
    {
      name: 'Long way home',
      pod: [[42, 3]],
      home: [31],
      rocks: [11, 41, 12],
      sites: [2, 0, 24, 26],
      eddies: [],
      food: [8, 28],
      limit: 3,
      par: 3,
    },
    {
      name: 'Two voices',
      pod: [
        [6, 1],
        [15, 2],
      ],
      home: [42],
      rocks: [17, 47, 31, 24],
      sites: [38, 11, 22, 19, 13, 46],
      eddies: [],
      food: [20, 14],
      limit: 4,
      par: 4,
    },
    {
      name: 'Spin cycle',
      pod: [
        [4, 1],
        [16, 0],
      ],
      home: [42, 41],
      rocks: [30, 8, 45],
      sites: [44, 19, 13, 10, 15, 17],
      eddies: [
        [5, 0],
        [18, 3],
      ],
      food: [20, 34],
      limit: 4,
      par: 3,
    },
    {
      name: 'Old friends',
      pod: [
        [46, 3],
        [43, 3],
      ],
      home: [42, 0],
      rocks: [47, 8, 6, 5, 33],
      sites: [22, 3, 1, 20, 35, 11],
      eddies: [
        [37, 2],
        [21, 1],
      ],
      food: [27, 36],
      limit: 4,
      par: 3,
    },
    {
      name: 'Quiet water',
      pod: [
        [42, 3],
        [46, 3],
      ],
      home: [4, 39],
      rocks: [24, 16, 19],
      sites: [10, 38, 26, 45, 12, 28],
      eddies: [
        [0, 2],
        [14, 1],
      ],
      food: [11, 20],
      limit: 4,
      par: 4,
    },
    {
      name: 'Gyre',
      pod: [
        [42, 3],
        [5, 1],
      ],
      home: [41, 8],
      rocks: [25, 9, 40, 37, 1, 45, 22],
      sites: [18, 13, 10, 2, 24, 17, 15, 43],
      eddies: [
        [16, 0],
        [29, 3],
      ],
      food: [12, 26],
      limit: 6,
      par: 5,
    },
    {
      name: 'Crowded sea',
      pod: [
        [44, 3],
        [4, 1],
        [39, 2],
      ],
      home: [2, 32],
      rocks: [1, 33, 26, 23],
      sites: [12, 36, 42, 31, 10, 20, 22, 0],
      eddies: [
        [27, 0],
        [28, 3],
        [35, 2],
      ],
      food: [37, 30],
      limit: 6,
      par: 4,
    },
    {
      name: 'The shoals',
      pod: [
        [16, 0],
        [0, 0],
        [40, 0],
      ],
      home: [23, 42],
      rocks: [46, 31, 44, 7],
      sites: [22, 6, 41, 21, 17, 37, 45, 33],
      eddies: [
        [19, 2],
        [14, 1],
        [1, 0],
      ],
      food: [5, 18],
      limit: 6,
      par: 4,
    },
    {
      name: 'High tide',
      pod: [
        [40, 0],
        [41, 3],
        [2, 1],
      ],
      home: [43, 31],
      rocks: [8, 30, 46, 32, 22, 19],
      sites: [1, 26, 37, 10, 7, 4, 11, 44],
      eddies: [
        [15, 0],
        [12, 3],
        [14, 2],
      ],
      food: [33, 25],
      limit: 6,
      par: 4,
    },
    {
      name: 'Turnabout',
      pod: [
        [46, 3],
        [40, 0],
        [16, 0],
      ],
      home: [44, 23],
      rocks: [13, 1, 34, 21],
      sites: [14, 42, 18, 15, 12, 2, 30, 38],
      eddies: [
        [43, 2],
        [27, 1],
        [10, 0],
      ],
      food: [28, 11],
      limit: 6,
      par: 5,
    },
    {
      name: 'Last crossing',
      pod: [
        [24, 0],
        [46, 3],
        [41, 3],
      ],
      home: [1, 43],
      rocks: [20, 10, 35, 47],
      sites: [26, 22, 25, 21, 39, 45, 5, 14],
      eddies: [
        [6, 0],
        [33, 3],
        [30, 2],
      ],
      food: [28, 44],
      limit: 6,
      par: 5,
    },
  ];
  const pack = (plan) => plan.reduceRight((v, d) => v * 5 + d, 0);
  const unpack = (f, code) => f.sites.map((_, i) => Math.floor(code / 5 ** i) % 5);
  function stars(f, plan, r) {
    if (r.end !== 'Home' || used(plan) > f.limit) return 0;
    if (r.food !== 3) return 1;
    return used(plan) <= f.par ? 3 : 2;
  }
  function guideTo(f, plan) {
    const all = solve(f).filter((p) => p.food === 3 && used(p.plan) === f.par);
    const goal = all[0].plan;
    let i = plan.findIndex((v, j) => v && !goal[j]);
    if (i < 0) i = plan.findIndex((v, j) => v !== goal[j]);
    return i < 0 ? null : { i, d: goal[i] };
  }
  function whaleway(u) {
    const { s, stage, canvas, el, button, metrics, say, guide, hotkeys, loop, score } = u;
    const { dot, rect, line, bg, text, c, point, ctx } = canvas(
      'Whale migration. Swipe from a lettered buoy to set its current.',
      656,
      554,
    );
    const ink = '#111f39',
      mint = '#88ffd9',
      gold = '#ffda7e',
      ice = '#edffff',
      pink = '#ff899b',
      colors = ['#9ce2ff', '#ffb2c9', '#bba2ff'];
    const X = (p) => 48 + 80 * (p % 8),
      Y = (p) => 81 + 80 * Math.floor(p / 8);
    const heading = ['right', 'down', 'left', 'up'],
      letter = (i) => String.fromCharCode(65 + i);
    let f,
      plan,
      route,
      chosen = 0,
      cursor = 0,
      playing = false,
      preview = false,
      film = false,
      age = 0,
      anchor = null;
    const row = () => s.logs[s.page];
    const total = () =>
      s.best.reduce((sum, n, i) => {
        if (n < 0) return sum;
        const a = unpack(bays[i], n);
        return sum + stars(bays[i], a, sail(bays[i], a, false));
      }, 0);
    function arrow(x, y, d, len, color) {
      const a = (d * Math.PI) / 2,
        l = Math.cos(a),
        h = Math.sin(a);
      line(x - l * len, y - h * len, x + l * len, y + h * len, color, 5);
      for (let k of [-1, 1])
        line(
          x + l * len,
          y + h * len,
          x + l * len * 0.3 + k * h * len * 0.63,
          y + h * len * 0.3 - k * l * len * 0.63,
          color,
          5,
        );
    }
    function whale(x, y, d, i, scale) {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate((d * Math.PI) / 2);
      ctx.scale(scale, scale);
      const skin = colors[i],
        t = Math.sin(age * 7 + i) * 3;
      for (let k of [-1, 1]) {
        line(-18, 0, -29, 11 * k + t, skin, 8);
        line(-2, 0, -12, 21 * k, skin, 7);
      }
      for (let j = -20; j < 23; j++) {
        const w = (13 + j * 0.2) * Math.sqrt(Math.max(0, 1 - ((j - 2) / 22) ** 2));
        rect(j, -w, 2, w * 2, skin);
      }
      dot(11, -7, 3, ink);
      dot(11, 7, 3, ink);
      line(-8, 0, 9, 0, ice, 3);
      ctx.restore();
    }
    function draw() {
      const k = Math.floor(cursor),
        frame = route.frames[k],
        next = route.frames[k + 1],
        frac = cursor - k;
      bg('#10394d');
      for (let p = 0; p < 48; p++) {
        const x = X(p),
          y = Y(p);
        rect(x - 39, y - 39, 78, 78, (p + Math.floor(p / 8)) % 2 ? '#1b576a' : '#195064');
        for (let j = 0; j < 4; j++)
          rect(x - 31 + ((p * 17 + j * 34) % 51), y - 30 + ((j * 19 + p * 9) % 61), 11, 3, '#ffffff17');
        if (f.home.includes(p)) {
          dot(x, y, 32, mint);
          dot(x, y, 26, '#0c6868');
          text('HOME', x, y, 20, ice);
        } else if (f.rocks.includes(p)) {
          dot(x, y + 5, 33, '#103447');
          for (let j = 0; j < 3; j++) {
            const a = x + 13 * (j - 1),
              b = y + 7 * (j % 2);
            dot(a, b, 18, '#505871');
            dot(a, b - 6, 15, '#868aa2');
            rect(a - 10, b - 14, 15, 5, '#c9ccda');
          }
        } else if (f.food.includes(p) && !(frame.food & (1 << f.food.indexOf(p)))) {
          for (let j = -1; j <= 1; j++) {
            const a = x + 9 * (j % 2),
              b = y + j * 18;
            dot(a, b, 7, gold);
            line(a - 7, b, a - 14, b - 6, gold, 4);
            line(a - 7, b, a - 14, b + 6, gold, 4);
            dot(a + 3, b - 2, 2, ink);
          }
        }
      }
      if (preview || cursor > 0) {
        for (let h = 0; h < route.frames.length - 1; h++) {
          const step = route.frames[h];
          step.pod.forEach((w, i) => {
            const b = route.frames[h + 1].pod[i],
              p = b.exit ?? b.p;
            if (w.p < 0 || p < 0) return;
            const offset = (i - 1) * 6,
              color = colors[i] + (h < cursor ? 'dc' : '77');
            if (preview || h < cursor) {
              const x = X(w.p) + offset,
                y = Y(w.p) + offset;
              line(x, y, X(p) + offset, Y(p) + offset, color, 5);
              if (h >= cursor) dot((x + X(p)) / 2, (y + Y(p)) / 2, 4, ice);
            }
          });
        }
      }
      for (const [i, [p]] of f.eddies.entries()) {
        const x = X(p),
          y = Y(p);
        dot(x, y, 30, '#593788');
        for (let j = 0; j < 13; j++) {
          const a = (j + 1) * 0.39;
          dot(x + Math.cos(a) * 27, y + Math.sin(a) * 27, 2 + j * 0.19, '#d6aeff');
        }
        text('↻', x + 24, y - 25, 23, ice);
        arrow(x, y, frame.eddies[i], 15, ice);
      }
      for (const [j, p] of f.sites.entries()) {
        const x = X(p),
          y = Y(p);
        if (j === chosen && !film) rect(x - 37, y - 37, 74, 74, gold);
        rect(x - 32, y - 32, 64, 64, plan[j] ? mint : '#35697e');
        rect(x - 28, y - 28, 56, 56, ink);
        if (plan[j]) arrow(x, y, plan[j] - 1, 17, mint);
        else dot(x, y, 6, '#8cb5c7');
        dot(x - 23, y - 22, 13, j === chosen ? gold : ice);
        text(letter(j), x - 23, y - 22, 18, ink);
      }
      frame.pod.forEach((w, i) => {
        if (w.p < 0) return;
        const target = next?.pod[i],
          p = target?.exit ?? target?.p ?? w.p;
        const stacked = frame.pod.filter((v) => v.p === w.p).length > 1;
        const x = X(w.p) + (X(p) - X(w.p)) * frac,
          y = Y(w.p) + (Y(p) - Y(w.p)) * frac + (stacked ? (i - 0.5) * 16 : 0);
        if (w.stuck) dot(x, y, 32, pink);
        whale(x, y, target && (playing || frac > 0) ? target.d : w.d, i, stacked ? 0.7 : 1.12);
        if (cursor === 0)
          arrow(
            x + Math.cos((w.d * Math.PI) / 2) * 34,
            y + Math.sin((w.d * Math.PI) / 2) * 34,
            w.d,
            9,
            ice,
          );
      });
      rect(0, 0, 656, 38, ink);
      text(s.page + 1 + ' · ' + f.name, 14, 19, 23, ice, 'left');
      text('Gold · 2 fish + ' + f.par + ' arrows', 641, 19, 20, gold, 'right');
      rect(0, 524, 656, 30, ink);
      text(
        (film ? 'REPLAY' : playing ? 'At sea' : 'Buoy ' + letter(chosen)) +
          '   ·   Beat ' +
          k +
          ' / ' +
          (route.frames.length - 1),
        328,
        538,
        20,
        ice,
      );
    }
    const deck = el('div', stage);
    deck.style.cssText = 'display:flex;gap:5px;flex-wrap:wrap;justify-content:center;padding:7px 3px';
    const headingPad = el('div', stage);
    headingPad.style.cssText = deck.style.cssText;
    deck.style.gap = '3px';
    const pads = Array.from({ length: 8 }, (_, i) => button(letter(i), () => select(i), deck));
    const inputs = ['East →', 'South ↓', 'West ←', 'North ↑', 'Erase'].map((v, i) =>
      button(v, () => paint(i === 4 ? 0 : i + 1), headingPad),
    );
    function show(msg = '', actions = 0) {
      const frame = route.frames[Math.floor(cursor)],
        done = cursor === route.frames.length - 1;
      metrics(
        ['Home', frame.home + '/' + f.pod.length],
        ['Fish', Number(!!(frame.food & 1)) + Number(!!(frame.food & 2)) + '/2'],
        ['Arrows', used(plan) + '/' + f.limit],
        ['Stars', total() + '/36'],
      );
      pads.forEach((b, i) => {
        b.hidden = i >= f.sites.length;
        b.style.cssText = 'padding:9px 3px;font-size:15px;flex:1 1 32px;max-width:52px;min-height:40px';
        b.textContent = letter(i) + (plan[i] ? arrows[plan[i] - 1] : '');
        b.disabled = film;
        b.setAttribute('aria-pressed', i === chosen);
      });
      inputs.forEach((b, i) => {
        b.disabled = film;
        b.style.cssText = 'padding:10px 6px';
        b.setAttribute('aria-pressed', plan[chosen] === (i + 1) % 5);
      });
      run.textContent = playing ? 'Pause' : done ? 'Sail again' : cursor ? 'Resume' : 'Sail';
      stepBtn.disabled = done;
      undo.disabled = film || !row().length;
      assist.disabled = film;
      review.disabled = s.best[s.page] < 0;
      review.textContent = film ? 'Back to draft' : 'Best voyage';
      trace.setAttribute('aria-pressed', preview);
      say(
        msg ||
          (film
            ? 'Reviewing your best voyage. Your draft is safe.'
            : done
              ? route.end === 'Home'
                ? 'Home safe! ' +
                  stars(f, plan, route) +
                  ' of 3 stars. ' +
                  (stars(f, plan, route) === 3
                    ? 'Perfect migration.'
                    : 'Collect both fish schools within the gold arrow count.')
                : route.end === 'Timeout'
                  ? 'The tide turned after 48 beats. Try a shorter path.'
                  : route.end === 'Loop'
                    ? 'The pod is circling. Change a buoy along the repeated path.'
                    : 'Reef or shore ahead. Turn the stranded whale sooner.'
              : playing
                ? 'The pod is moving. Pause or step to examine the currents.'
                : f.eddies.length
                  ? 'Purple eddies turn clockwise once for each visitor.'
                  : 'Drag from a lettered buoy or pick a direction below. Guide every whale to HOME.'),
      );
      draw();
      score(total(), actions);
    }
    function rewind() {
      playing = false;
      cursor = 0;
      anchor = null;
      route = sail(f, plan);
    }
    function load() {
      f = bays[s.page];
      chosen = 0;
      film = false;
      s.logs[s.page] = row().filter((n) => n < 5 ** f.sites.length && used(unpack(f, n)) <= f.limit);
      plan = unpack(f, row().at(-1) || 0);
      rewind();
      show();
    }
    function select(i) {
      if (film || i >= f.sites.length) return;
      chosen = i;
      rewind();
      show();
    }
    function paint(d) {
      if (film) return;
      rewind();
      if (d && plan[chosen] === 0 && used(plan) >= f.limit) {
        show('Out of arrows. Erase a buoy or change an existing current.');
        return;
      }
      if (plan[chosen] !== d) {
        plan[chosen] = d;
        row().push(pack(plan));
        if (row().length > 100) row().shift();
      }
      rewind();
      show('', 1);
    }
    function advance(delta) {
      const was = Math.floor(cursor),
        last = route.frames.length - 1;
      cursor = Math.min(last, cursor + delta);
      if (cursor === last) {
        playing = false;
        if (!film) {
          const value = stars(f, plan, route),
            n = s.best[s.page],
            old = unpack(f, Math.max(0, n));
          const previous = n < 0 ? 0 : stars(f, old, sail(f, old, false));
          if (value && (value > previous || (value === previous && used(plan) < used(old))))
            s.best[s.page] = pack(plan);
        }
        show('', film ? 0 : 1);
      } else if (was !== Math.floor(cursor) || !playing) show();
      else draw();
    }
    function toggle() {
      if (cursor === route.frames.length - 1) rewind();
      playing = !playing;
      show();
    }
    function visit(d) {
      s.page = (s.page + d + 12) % 12;
      load();
    }
    const run = button('Sail', toggle),
      stepBtn = button('Step', () => {
        playing = false;
        advance(1 - (cursor % 1));
      });
    button('Step back', () => {
      playing = false;
      cursor = Math.max(0, Math.ceil(cursor) - 1);
      show();
    });
    const trace = button('Trace', () => {
      preview = !preview;
      show();
    });
    const undo = button('Undo', () => {
      row().pop();
      plan = unpack(f, row().at(-1) || 0);
      rewind();
      show();
    });
    const assist = button('Hint', () => {
      const h = guideTo(f, plan);
      if (!h) {
        show('Gold route set. Press Sail to make the crossing.');
        return;
      }
      select(h.i);
      show(
        'Buoy ' +
          letter(h.i) +
          ' · ' +
          (h.d ? 'point ' + heading[h.d - 1] + '.' : 'erase this current.'),
      );
    });
    const review = button('Best voyage', () => {
      film = !film;
      plan = unpack(f, film ? s.best[s.page] : row().at(-1) || 0);
      rewind();
      playing = film;
      show();
    });
    button('Previous', () => visit(-1));
    button('Next bay', () => visit(1));
    c.onpointerdown = (e) => {
      if (film) return;
      const [x, y] = point(e),
        i = f.sites.findIndex((p) => Math.abs(x - X(p)) < 40 && Math.abs(y - Y(p)) < 40);
      if (i < 0) return;
      select(i);
      anchor = { x, y };
      c.setPointerCapture?.(e.pointerId);
    };
    c.onpointerup = (e) => {
      if (!anchor) return;
      const [x, y] = point(e),
        dx = x - anchor.x,
        dy = y - anchor.y;
      anchor = null;
      if (Math.hypot(dx, dy) >= 21)
        paint(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 1 : 3) : dy > 0 ? 2 : 4);
    };
    c.onlostpointercapture = c.onpointercancel = () => {
      anchor = null;
    };
    const keys = {
      ArrowRight: () => paint(1),
      ArrowDown: () => paint(2),
      ArrowLeft: () => paint(3),
      ArrowUp: () => paint(4),
      Backspace: () => paint(0),
      ' ': toggle,
      s: toggle,
      t: () => trace.click(),
      u: () => undo.click(),
      i: () => assist.click(),
      v: () => review.click(),
      n: () => visit(1),
      p: () => visit(-1),
      '.': () => stepBtn.click(),
    };
    pads.forEach((_, i) => (keys[letter(i).toLowerCase()] = () => select(i)));
    hotkeys(keys);
    loop((dt) => {
      if (playing) {
        age += dt;
        advance(dt * 3);
      }
    });
    guide(
      'Swipe from a buoy to draw a current, or select its letter and an arrow. Whales swim straight until they reach a current. Empty buoys let them pass. All whales can share a green harbor. Reach safety in 48 beats. Purple eddies turn clockwise after each visit. Save the whole pod for one star. Gather both fish schools for two and stay within the gold arrow count for three. Sail or pause with S. Step with period. T traces, I hints, U undoes, Backspace erases and V replays. N/P switch bays.',
    );
    load();
  }
  if (typeof module !== 'undefined')
    module.exports = { whaleway, bays, solve, guideTo, stars, sail, move, pack, unpack, used };
  else root.Cabinets.games.whaleway = whaleway;
})(globalThis);
