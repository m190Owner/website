(function (root) {
  'use strict';
  const stages = [
    ['Back yard', '..>...>...<.', '..R...L...R.'],
    ['Laundry day', '.<...<<...>...', '...L....R...L.'],
    ['Town hall', '..>>..<<..>>..', '..R...L...R...'],
    ['First snow', '.<<..>....<.>...', '...R...L...R..L.'],
    ['Bell tower', '..>R...L...R..>.', '..R..L...R...L..'],
    ['Rain check', '..LL...>>...RR....', '..L...R...L....R..'],
    ['Little birds', '..><..RL..><..LR..', '...L..R..L...R..L.'],
    ['Gorge', '..>R..R...LL...>>...', '..R..L...R..L....R..'],
    ['Floodlights', '..R..>..LL...R<...L.', '...L...R...L..R...L.'],
    ['Ridgeline', '..LR..><..LL..R..>..L.', '..R...L..R...L..R...L.'],
    ['Crosswind', '..LL...RR..><...LL..RR..', '..L...R..L...R..L...R..L'],
    ['City of lights', '..RL..LL..R.>>..LR..LL..RR..', '..R...L..R...L..R...L...R..L'],
  ].map(([name, pattern, lanterns]) => ({
    name,
    wind: [...pattern].map((ch) => 'L<.>R'.indexOf(ch) - 2),
    bells: [...lanterns].map((ch) => 'L.R'.indexOf(ch) - 1),
    end: pattern.length,
    total: lanterns.replaceAll('.', '').length,
  }));
  const start = () => ({ angle: 0, v: 0, step: 0, bells: 0, out: false, pole: 0 });
  function walk(f, r, d) {
    if (r.out || r.step === f.end || !Number.isInteger(d) || d < 0 || d > 2) return null;
    const pole = d - 1;
    const v = Math.round((r.v * 0.62 + r.angle * 0.12 + f.wind[r.step] * 1.35 + pole * 5.7) * 10) / 10;
    const angle = Math.round((r.angle + v) * 10) / 10,
      out = Math.abs(angle) > 15;
    const bell = f.bells[r.step],
      caught = !out && bell && angle * bell >= 5;
    return { angle, v, out, pole, bells: r.bells + Number(!!caught), step: r.step + 1 };
  }
  function replay(f, log) {
    let r = start();
    for (const d of log) {
      const a = walk(f, r, d);
      if (!a) break;
      r = a;
    }
    return r;
  }
  const stars = (f, r) =>
    r.out || r.step !== f.end
      ? 0
      : 1 + Number(r.bells >= Math.ceil(f.total * 0.6)) + Number(r.bells === f.total);
  function solve(f, r = start()) {
    let q = [{ r, path: [] }];
    if (r.out) return null;
    for (let i = r.step; i < f.end; i++) {
      const map = new Map();
      for (const a of q)
        for (let d = 0; d < 3; d++) {
          const b = walk(f, a.r, d);
          if (b.out) continue;
          const key = Math.round(b.angle * 2) * 1000 + Math.round(b.v * 2);
          const score = b.bells * 100 - Math.abs(b.angle + b.v);
          if (!map.has(key) || score > map.get(key).score)
            map.set(key, { r: b, path: a.path.concat(d), score });
        }
      q = Array.from(map.values());
    }
    return q.sort((a, b) => b.score - a.score)[0] || null;
  }
  const side = (n) => (n < 0 ? 'Left' : n > 0 ? 'Right' : 'Center');
  const degrees = (n) => Math.round(n * 10) / 10 + '°';
  function highwire(u) {
    const { s, canvas, button, hotkeys, guide, say, metrics, loop, score } = u;
    const { c, ctx, dot, rect, text, line, point } = canvas('Balance on a wire over the city', 840, 512);
    const ink = '#11172f',
      sky = '#83e9ff',
      gold = '#ffd568',
      rose = '#ff8292',
      white = '#fff4d5',
      green = '#97ecb0';
    let f,
      r,
      review = -1,
      live = false,
      elapsed = 0,
      lean = 1,
      anim = null,
      msg = '';
    const log = () => s.logs[s.page],
      record = () => s.best[s.page],
      beat = () => (s.fast ? 0.65 : 1.15);
    function bell(x, y, k) {
      line(x, y - 24 * k, x, y - 10 * k, white, 3 * k);
      dot(x, y, 13 * k, gold);
      rect(x - 13 * k, y, 26 * k, 12 * k, gold);
      rect(x - 17 * k, y + 7 * k, 34 * k, 5 * k, white);
      dot(x, y + 16 * k, 4 * k, gold);
    }
    function draw() {
      const a = anim?.t ?? 1;
      const phase = r.step - (1 - a),
        angle = anim ? anim.angle * (1 - a) + r.angle * a : r.angle;
      const fall = r.out ? Math.min(1, a) * 60 : 0;
      const gradient = ctx.createLinearGradient(0, 30, 0, 420);
      gradient.addColorStop(0, '#252456');
      gradient.addColorStop(0.39, '#ec8793');
      gradient.addColorStop(0.41, '#8b587b');
      gradient.addColorStop(1, '#191936');
      rect(0, 0, 840, 512, gradient);
      dot(114, 118, 45, white);
      for (let j = 0; j < 2; j++)
        for (let i = 0; i < 14; i++) {
          const h = 63 + ((i * 43 + j * 89) % 105),
            x = 65 * i - 35 * j,
            base = 281 + j * 119;
          rect(x, base - h, 59, h + 30, j ? '#202448' : '#464069');
          for (let w = 0; w < 3; w++)
            for (let q = 0; q < 5; q++)
              if ((w + q + i) % 3)
                rect(
                  x + 8 + 16 * w,
                  base - h + 11 + q * 19,
                  7,
                  9,
                  (i * q + w) % 3 ? '#655c8b' : '#ffd488',
                );
        }
      for (let i = 0; i < 7; i++) line(418, 161, 30 + i * 126, 432, '#20223855', 3);
      for (let i = 6; i >= 0; i--) {
        const j = Math.floor(phase) + i,
          d = j - phase,
          k = 1 / (1 + Math.max(-0.5, d) * 0.46),
          y = 160 + 208 * k;
        if (j > f.end || d < -0.5) continue;
        if (j === f.end) {
          rect(420 - 169 * k, y, 338 * k, 32 * k, ink);
          rect(420 - 169 * k, y, 338 * k, 6, green);
        }
        if (j > r.step && f.bells[j - 1]) {
          const x = 420 + f.bells[j - 1] * 158 * k;
          line(x, y - 104 * k, x, y - 126 * k, white, 2);
          bell(x, y - 96 * k, k);
        }
      }
      line(420, 185, 420, 430, ink, 11);
      line(420, 185, 420, 430, white, 5);
      ctx.save();
      ctx.translate(420 + Math.sign(angle) * fall, 368 + fall);
      ctx.rotate(((angle + Math.sign(angle) * fall) * Math.PI) / 180);
      for (const d of [-1, 1]) {
        const lift = Math.max(0, d * Math.sin(phase * Math.PI)) * 18;
        const knee = (7 + lift * 0.55) * d;
        line(4 * d, -63, knee, -31 - lift / 2, ink, 11);
        line(knee, -31 - lift / 2, 0, -lift, ink, 10);
        line(-8, -lift, 8, -lift, white, 5);
      }
      line(0, -67, 0, -117, ink, 30);
      line(0, -73, 0, -115, sky, 23);
      for (let d of [-1, 1]) {
        line(0, -112, 27 * d, -90, sky, 10);
        line(27 * d, -90, 56 * d, -99, ink, 9);
        dot(56 * d, -99, 7, white);
      }
      dot(0, -139, 21, ink);
      dot(0, -135, 16, '#efa977');
      rect(-19, -150, 38, 10, rose);
      rect(-5, -166, 12, 19, rose);
      line(-144, -99, 144, -99, ink, 10);
      line(-144, -100, 144, -100, white, 5);
      for (const d of [-1, 1]) dot(d * 144, -100, 10, gold);
      ctx.restore();
      rect(0, 0, 840, 78, ink);
      for (let i = 0; i < 7; i++) {
        const j = r.step + i,
          x = 242 + i * 90;
        if (j >= f.end) continue;
        const v = f.wind[j],
          b = f.bells[j];
        rect(x - 42, 6, 84, 65, i ? '#2a3252' : '#67466a');
        text(['⇇', '←', '·', '→', '⇉'][v + 2], x, 24, 32, sky);
        text(b ? (b < 0 ? 'L' : 'R') : '–', x, 54, 25, b ? gold : white);
      }
      text('Wind', 24, 23, 22, sky, 'left');
      text('Bell', 24, 53, 22, gold, 'left');
      text('NEXT', 145, 39, 20, white);
      rect(0, 399, 840, 113, ink);
      const scale = (n) => 420 + n * 20;
      rect(96, 416, 648, 10, rose);
      rect(120, 416, 600, 10, green);
      rect(320, 416, 200, 10, white);
      const b = f.bells[r.step];
      if (b) rect(b < 0 ? 120 : 520, 410, 200, 22, gold);
      for (let j = -15; j <= 15; j += 5) rect(scale(j) - 1, 411, 2, 19, ink);
      dot(scale(Math.max(-16, Math.min(16, angle))), 421, 13, sky);
      dot(scale(Math.max(-16, Math.min(16, angle))), 421, 7, ink);
      text('−15°', 48, 420, 22, rose);
      text('+15°', 792, 420, 22, rose);
      for (let i = 0; i < 3; i++) {
        const x = 10 + i * 276,
          next = walk(f, r, i),
          col = next?.out ? rose : lean === i ? sky : '#454467';
        rect(x, 450, 266, 49, col);
        text(
          side(i - 1) + (next ? ' ' + degrees(next.angle) : ''),
          x + 133,
          475,
          24,
          col === '#454467' ? white : ink,
        );
      }
      if (live) rect(0, 443, (elapsed / beat()) * 840, 5, gold);
      if (r.out || r.step === f.end) {
        rect(263, 123, 314, 63, ink);
        text(
          r.out ? 'Safety net!' : 'Across · ' + stars(f, r) + '/3',
          420,
          156,
          30,
          r.out ? rose : green,
        );
      }
    }
    function show(actions = 0) {
      const past = review >= 0,
        done = r.out || r.step === f.end,
        locked = done || past;
      if (locked) live = false;
      if (!past && stars(f, r) && (!record().length || r.bells > replay(f, record()).bells))
        s.best[s.page] = log().slice();
      const total = s.best.reduce((sum, a, i) => sum + stars(stages[i], replay(stages[i], a)), 0);
      buttons.forEach((b) => (b.disabled = locked));
      ride.disabled = hint.disabled = locked;
      ride.textContent = live ? 'Pause' : 'Walk live';
      pace.textContent = s.fast ? 'Fast' : 'Slow';
      pace.disabled = past;
      undo.disabled = reset.disabled = past || (!log().length && !live);
      film.disabled = !record().length;
      film.textContent = past ? 'Return' : 'Best walk';
      back.hidden = step.hidden = !past;
      back.disabled = review <= 0;
      step.disabled = !past || review >= record().length;
      metrics(
        ['Roof', s.page + 1 + '/12'],
        ['Steps', r.step + '/' + f.end],
        ['Tilt', degrees(r.angle)],
        ['Bells', r.bells + '/' + f.total],
      );
      const b = f.bells[r.step],
        wind = f.wind[r.step] || 0,
        breeze = !wind ? 'Calm' : (Math.abs(wind) === 2 ? 'Gust ' : 'Wind ') + side(wind).toLowerCase(),
        cue =
          breeze +
          ' · ' +
          (b ? 'Tilt ' + side(b).toLowerCase() + ' by at least 5° now.' : 'Stay within ±15°.');
      const line = past
        ? 'Replay · step through with ← and →.'
        : r.out
          ? 'Caught by the net. Undo to try that step again.'
          : done
            ? stars(f, r) + '/3 stars. N for the next roof.'
            : msg || (live ? 'Live · ' + side(lean - 1) + ' queued. ' : '') + cue;
      say(f.name + ' · ' + line);
      c.setAttribute(
        'aria-label',
        line +
          ' Tilt ' +
          degrees(r.angle) +
          ', drift ' +
          degrees(r.v) +
          '. ' +
          (done
            ? ''
            : buttons.map((_, i) => side(i - 1) + ' ' + degrees(walk(f, r, i).angle)).join('. ')),
      );
      score(total, actions);
      draw();
    }
    function play(i) {
      const next = walk(f, r, i);
      if (!next || review >= 0) return;
      if (live) {
        lean = i;
        msg = '';
        show();
        return;
      }
      advance(i, next);
    }
    function advance(i, next) {
      anim = { angle: r.angle, t: 0 };
      r = next;
      log().push(i);
      lean = 1;
      msg = '';
      show(1);
    }
    const buttons = ['Left', 'Center', 'Right'].map((l, i) => button(l, () => play(i)));
    const ride = button('Walk live', () => {
      live = !live;
      elapsed = 0;
      msg = '';
      lean = 1;
      show();
    });
    const pace = button('Slow', () => {
      s.fast = 1 - s.fast;
      elapsed = 0;
      show();
    });
    const undo = button('Undo', () => {
      log().pop();
      open(0);
    });
    const reset = button('Retry', () => {
      log().length = 0;
      open(0);
    });
    const hint = button('Coach', () => {
      const path = solve(f, r)?.path;
      live = false;
      lean = path ? path[0] : 1;
      msg = path
        ? 'Try ' + side(lean - 1) + '. Watch how drift affects your next step.'
        : 'No crossing found from here. Undo a step.';
      show();
    });
    function seek(i) {
      review = i;
      anim = null;
      live = false;
      msg = '';
      lean = 1;
      r = replay(f, i < 0 ? log() : record().slice(0, i));
      show();
    }
    const film = button('Best walk', () => seek(review < 0 ? 0 : -1)),
      back = button('Back', () => seek(review - 1)),
      step = button('Step', () => seek(review + 1));
    button('Previous', () => open(-1));
    button('Next roof', () => open(1));
    function open(d) {
      s.page = (s.page + d + 12) % 12;
      f = stages[s.page];
      log().length = replay(f, log()).step;
      seek(-1);
    }
    hotkeys({
      a: () => play(0),
      s: () => play(1),
      d: () => play(2),
      ArrowLeft: () => (review < 0 ? play(0) : back.click()),
      ArrowRight: () => (review < 0 ? play(2) : step.click()),
      ArrowDown: () => play(1),
      h: () => hint.click(),
      u: () => undo.click(),
      g: () => ride.click(),
      r: () => reset.click(),
      p: () => pace.click(),
      n: () => open(1),
      j: () => open(-1),
      v: () => film.click(),
    });
    c.onpointerdown = (e) => play(Math.min(2, Math.max(0, Math.floor(point(e)[0] / 280))));
    loop((dt) => {
      if (anim) {
        anim.t += dt * 4;
        if (anim.t >= 1) anim = null;
        draw();
      }
      if (!live) return;
      elapsed += dt;
      if (elapsed >= beat()) {
        elapsed -= beat();
        advance(lean, walk(f, r, lean));
      } else draw();
    });
    guide(
      'Cross the wire using A, S, D or tap left, center or right. Momentum carries over. The bottom strip predicts your next tilt after wind. Stay within ±15°. On bell steps land in gold, at least 5° to the indicated side. Cross for a star, ring 60% for two or all for three. G toggles live play. Queue a lean each step or default to center. P changes speed, H coaches, U rewinds, V replays and N/J change roofs.',
    );
    s.best.forEach((a, i) => {
      const z = replay(stages[i], a);
      if (z.step !== a.length || !stars(stages[i], z)) s.best[i] = [];
    });
    open(0);
  }
  if (typeof module !== 'undefined')
    module.exports = { highwire, stages, start, walk, replay, stars, solve };
  else root.Cabinets.games.highwire = highwire;
})(globalThis);
