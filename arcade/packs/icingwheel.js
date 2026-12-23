(function (root) {
  'use strict';
  // One character per sector, starting at the nozzle and progressing clockwise.
  // A dot is bare icing. 1–3 indicate the active piping lane.
  const cakes = [
    ['Strawberry', '1111....1111....'],
    ['Sunrise', '111122223333....'],
    ['Pinwheel', '112233..112233..'],
    ['Tuxedo', '33..22..11..22..33..'],
    ['Marigold', '11223322112233221122'],
    ['Bookmarks', '111.33.222.33.111...'],
    ['Seashell', '321..123..321..123..'],
    ['Sparklers', '113311..223322..331133..'],
    ['Wedding', '123321..123321..123321..'],
    ['Clover', '332.123.332.123.332.123.'],
    ['Confetti', '12.31.23.12.31.23.12.31.'],
    ['Carousel', '123.321.12.32.123.321.12.32.'],
  ].map(([name, pattern], i) => ({
    name,
    plan: Array.from(pattern, (k) => (k === '.' ? 0 : Number(k))),
    period: i < 3 ? 0.72 : i < 6 ? 0.6 : i < 9 ? 0.49 : 0.42,
  }));
  const blank = () => Array(24).fill(0);
  function rate(f, log) {
    let hits = 0,
      chain = 0,
      longest = 0;
    for (let i = 0; i < log.length; i++) {
      if (f.plan[i] === log[i]) {
        hits++;
        longest = Math.max(longest, ++chain);
      } else chain = 0;
    }
    const done = log.length === f.plan.length,
      miss = log.length - hits;
    const stars =
      done && hits >= Math.ceil(f.plan.length * 0.75) ? 1 + Number(miss <= 2) + Number(!miss) : 0;
    return { hits, longest, chain, miss, done, stars };
  }
  function icingwheel(u) {
    const { s, metrics, canvas, score, say, button, hotkeys, guide, loop } = u;
    const { c, ctx, point, dot, rect, line, text } = canvas('Decorate a rotating cake', 800, 470);
    const ink = '#261731',
      pink = '#ff7699',
      mint = '#6ce6d7',
      gold = '#ffcd63',
      white = '#fff0d1',
      frost = ['#88504a', pink, gold, mint],
      names = ['Rest', 'Berry', 'Lemon', 'Mint'];
    const studio = () => s.page === 12;
    const log = () => (studio() ? s.custom : s.logs[s.page]),
      best = () => s.best[s.page];
    const size = () => (studio() ? 24 : f.plan.length);
    const active = () => (studio() ? s.cursor : log().length);
    const done = () => !studio() && active() === size();
    const period = () => f.period * (s.slow ? 1.8 : 1);
    let f,
      run = false,
      time = 0,
      review = -1,
      juice = 0;
    const center = [239, 237],
      radius = [0, 179, 132, 84];
    const angle = (i) => (i * Math.PI * 2) / size() - Math.PI / 2;
    function spot(i, lane, rot) {
      const a = angle(i - rot);
      return [center[0] + radius[lane] * Math.cos(a), center[1] + radius[lane] * Math.sin(a)];
    }
    function rosette(x, y, lane, r) {
      dot(x, y + 3, r + 1, ink);
      for (let j = 0; j < 6; j++)
        dot(
          x + Math.cos((j * Math.PI) / 3) * r * 0.52,
          y + Math.sin((j * Math.PI) / 3) * r * 0.52,
          r * 0.53,
          frost[lane],
        );
      dot(x, y, r * 0.53, frost[lane]);
      dot(x - r * 0.2, y - r * 0.32, r * 0.28, white);
    }
    function draw() {
      rect(0, 0, 800, 470, ink);
      for (let i = 0; i < 8; i++)
        for (let j = 0; j < 8; j++) if ((i + j) % 2) rect(i * 60, j * 60, 60, 60, '#371e39');
      const past = review >= 0,
        arr = past ? best() : log(),
        idx = past ? review : active(),
        finish = idx === size();
      const rot = finish || studio() ? 0 : idx + (run ? Math.max(0, time / period() - 0.62) / 0.38 : 0);
      dot(239, 244, 220, '#160f24');
      dot(239, 237, 218, '#c3c6de');
      dot(239, 237, 209, white);
      dot(239, 237, 200, '#c27a60');
      dot(239, 237, 195, '#744044');
      for (let lane = 1; lane <= 3; lane++) {
        const radiusDot = Math.min(15, ((radius[lane] * Math.PI) / size()) * 0.88);
        for (let i = 0; i < size(); i++) {
          const [x, y] = spot(i, lane, rot),
            picked = studio() || i < idx;
          const goal = !studio() && f.plan[i] === lane;
          if (!finish && idx === i) dot(x, y, radiusDot + 6, white);
          dot(x, y, radiusDot + 2, goal ? '#ffe6ac' : '#96575b');
          dot(x, y, radiusDot, '#533040');
          if (goal && !picked) text(lane, x, y, Math.min(22, radiusDot * 1.75), white);
          if (picked && arr[i] === lane) rosette(x, y, lane, radiusDot);
          if (picked && !studio() && arr[i] !== f.plan[i] && (goal || arr[i] === lane)) {
            line(x - 9, y - 9, x + 9, y + 9, white, 4);
            line(x - 9, y + 9, x + 9, y - 9, white, 4);
          }
        }
      }
      dot(239, 237, 59, '#593044');
      dot(239, 237, 54, white);
      if (finish) {
        const a = rate(f, arr);
        text(a.stars ? '★'.repeat(a.stars) : 'Retry', 239, 237, 26, ink);
      } else {
        text(studio() ? 'EDIT' : past ? 'BEST' : run ? 'PIPE' : 'READY', 239, 221, 21, ink);
        text(idx + 1, 239, 253, 30, ink);
      }
      if (!finish && !studio()) {
        const x = 239,
          y = 25;
        rect(x - 17, 0, 34, y, frost[s.lane] || white);
        ctx.beginPath();
        ctx.moveTo(x - 17, y);
        ctx.lineTo(x + 17, y);
        ctx.lineTo(x, y + 14);
        ctx.fillStyle = white;
        ctx.fill();
      }
      rect(485, 10, 303, 450, '#3a2446');
      text(studio() ? 'Your cake' : f.name, 637, 42, 29, white);
      text(
        studio() ? 'Tap any bead' : finish ? 'Finished' : past ? 'Recorded icing' : 'Next six',
        637,
        84,
        22,
        white,
      );
      for (let i = 0; i < 6; i++) {
        const j = idx + i;
        if (!studio() && j >= size()) break;
        const v = studio() ? arr[j % size()] : past ? arr[j] : f.plan[j],
          x = 517 + 48 * i;
        rect(x - 21, 108, 42, 50, i === 0 ? white : ink);
        if (v) rosette(x, 132, v, 15);
        text(v || '–', x, 134, 22, v || !i ? ink : white);
      }
      rect(500, 171, 273, 12, ink);
      rect(500, 171, 273 * (run ? time / period() : finish ? 1 : 0), 12, juice > 0 ? mint : gold);
      for (let i = 0; i < 4; i++) {
        const lane = [1, 2, 3, 0][i],
          y = 197 + i * 64,
          chosen = lane === s.lane;
        rect(499, y, 275, 56, chosen ? white : ink);
        rect(505, y + 6, 263, 44, chosen ? frost[lane] || ink : '#513154');
        text((lane || '0') + '  ' + names[lane], 636, y + 29, 27, chosen && lane ? ink : white);
      }
    }
    function show(action = 0) {
      const past = review >= 0,
        free = studio(),
        ended = done(),
        a = free ? null : rate(f, log());
      if (ended && !past && (!best().length || a.hits > rate(f, best()).hits))
        s.best[s.page] = log().slice();
      if (ended) run = false;
      lanes.forEach((b) => (b.disabled = ended || past));
      spin.hidden = speed.hidden = watch.hidden = free;
      spin.disabled = ended || past;
      spin.textContent = run ? 'Pause' : 'Spin';
      advance.disabled = (ended && !past) || run;
      advance.textContent = past ? 'Step' : free ? 'Stamp' : 'Pipe once';
      if (past && review >= size()) advance.disabled = true;
      speed.textContent = s.slow ? 'Slow' : 'Normal';
      watch.disabled = !free && !best().length;
      watch.textContent = past ? 'Return' : 'Best cake';
      undo.disabled = past || run || (!free && !log().length) || (free && !s.history.length);
      reset.disabled = past || run || (!free && !log().length) || (free && !s.custom.some(Boolean));
      reset.textContent = free ? 'Clear cake' : 'Retry';
      studioBtn.textContent = free ? 'Orders' : 'Studio';
      if (free)
        metrics(
          ['Cake', 'Studio'],
          ['Bead', s.cursor + 1],
          ['Icing', names[s.lane]],
          ['Flowers', s.custom.filter(Boolean).length],
        );
      else {
        const v = past ? rate(f, best().slice(0, review)) : a;
        metrics(
          ['Order', s.page + 1 + '/12'],
          ['Piped', (past ? review : active()) + '/' + size()],
          ['Correct', v.hits],
          ['Streak', v.longest],
        );
      }
      const msg = free
        ? 'Tap a spot to decorate. Tap a flower again to erase. Your cake saves as you go.'
        : past
          ? 'Best cake. Step through your recorded icing.'
          : ended
            ? a.stars
              ? 'Order served! ' + a.stars + '/3 stars. N for next.'
              : 'Missed the order. Retry or undo to fix a bead.'
            : run
              ? 'Change icing before the bar fills. P pauses.'
              : names[s.lane] +
                ' selected. Next is ' +
                names[f.plan[active()]] +
                '. Spin or pipe one bead.';
      say(msg);
      c.setAttribute(
        'aria-label',
        msg +
          (free
            ? ''
            : ' Pattern ' + f.plan.map((i) => i || '–').join(' ') + '. Selected ' + names[s.lane]),
      );
      draw();
      score(
        s.best.reduce((sum, row, i) => sum + rate(cakes[i], row).stars, 0),
        action,
      );
    }
    function choose(lane) {
      if (review >= 0 || done()) return;
      s.lane = lane;
      show();
    }
    function stamp(i, lane) {
      s.history.push([s.cursor, s.custom.slice()]);
      if (s.history.length > 32) s.history.shift();
      s.custom[i] = lane;
      s.cursor = (i + 1) % 24;
      show();
    }
    function pipe() {
      if (review >= 0) {
        if (review < size()) review++;
        show();
        return;
      }
      if (studio()) {
        stamp(s.cursor, s.lane);
        return;
      }
      if (done()) return;
      log().push(s.lane);
      juice = 0.13;
      show(1);
    }
    const lanes = [1, 2, 3, 0].map((i) => button((i || '0') + ' ' + names[i], () => choose(i)));
    const spin = button('Spin', () => {
      if (studio()) return;
      run = !run;
      show();
    });
    const advance = button('Pipe once', pipe);
    const speed = button('Speed', () => {
      if (studio()) return;
      const fraction = time / period();
      s.slow = !s.slow;
      time = fraction * period();
      show();
    });
    const undo = button('Undo', () => {
      if (studio()) {
        const [pos, row] = s.history.pop();
        s.custom = row;
        s.cursor = pos;
      } else log().pop();
      time = 0;
      show();
    });
    const reset = button('Retry', () => {
      if (studio()) {
        s.history.push([s.cursor, s.custom.slice()]);
        if (s.history.length > 32) s.history.shift();
        s.custom = blank();
        s.cursor = 0;
      } else log().length = 0;
      time = 0;
      show();
    });
    const watch = button('Best cake', () => {
      if (studio()) return;
      run = false;
      time = 0;
      review = review < 0 ? 0 : -1;
      show();
    });
    button('Previous', () => open((s.page + 12) % 13));
    button('Next order', () => open((s.page + 1) % 13));
    const studioBtn = button('Studio', () => open(studio() ? s.last : 12));
    function open(i) {
      if (i !== 12) s.last = i;
      s.page = i;
      f = cakes[i];
      review = -1;
      run = false;
      time = juice = 0;
      show();
    }
    c.onpointerdown = (e) => {
      const [x, y] = point(e);
      if (x >= 495 && x <= 780 && y >= 194 && y < 450) {
        choose([1, 2, 3, 0][Math.floor((y - 194) / 64)]);
        return;
      }
      if (studio() && x < 475) {
        const dx = x - center[0],
          dy = y - center[1],
          r = Math.hypot(dx, dy);
        if (r < 60 || r > 205) return;
        const i = (Math.round(((Math.atan2(dy, dx) + Math.PI / 2) * 24) / (2 * Math.PI)) + 24) % 24;
        const lane = r > 155 ? 1 : r > 108 ? 2 : 3;
        stamp(i, s.custom[i] === lane ? 0 : lane);
      }
    };
    hotkeys({
      1: () => choose(1),
      2: () => choose(2),
      3: () => choose(3),
      0: () => choose(0),
      Enter: () => advance.click(),
      p: () => spin.click(),
      f: () => speed.click(),
      u: () => undo.click(),
      r: () => reset.click(),
      v: () => watch.click(),
      n: () => open((s.page + 1) % 13),
      j: () => open((s.page + 12) % 13),
      t: () => studioBtn.click(),
    });
    loop((dt) => {
      if (run) {
        time += dt;
        if (time >= period()) {
          time -= period();
          pipe();
        }
      }
      if (juice > 0 || run) {
        juice = Math.max(0, juice - dt);
        draw();
      }
    });
    document.addEventListener('visibilitychange', () => {
      if (document.hidden && run) {
        run = false;
        show();
      }
    });
    guide(
      'Follow the cues as the cake rotates. The strip shows up to six upcoming beats. Use 1 Berry outside, 2 Lemon in the middle, 3 Mint inside or 0 to rest. A dash means no icing. P spins or pauses. Change selection before each bar fills. F toggles slow speed or press Enter to pipe a single bead while paused. Match 75% to serve, miss up to two for two stars and pipe perfectly for three. U undoes, R retries, V reviews, N/J change orders. T opens your saved cake studio.',
    );
    cakes.forEach((f, i) => {
      s.logs[i].length = Math.min(s.logs[i].length, f.plan.length);
      if (s.best[i].length !== f.plan.length) s.best[i] = [];
    });
    open(s.page);
  }
  if (typeof module !== 'undefined') module.exports = { icingwheel, cakes, rate };
  else root.Cabinets.games.icingwheel = icingwheel;
})(globalThis);
