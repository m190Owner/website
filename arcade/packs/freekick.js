(function (root) {
  'use strict';
  // Metres in goal coordinates. A marker sets the intended finish. The approach
  // to that point depends on speed, bend and the distance to the wall.
  const speeds = [16, 21, 27, 33];
  const pitches = [
    ['First whistle', 18, 0, [], 0, 0, 2.6, 1.6],
    ['Near post', 19, -4, [-2.1, -1.4], 0, -0.3, -2.9, 0.6],
    ['Over the top', 20, 0, [-0.7, 0, 0.7], 0, -1, 0.8, 2],
    ['Outside boot', 18, 3, [1.7, 2.4, 3.1], 0, 1.6, 2.9, 0.5],
    ['Side street', 22, -7, [-5.4, -4.7, -4, -3.3], 0.48, -1, -2.8, 1.5],
    ['Underpass', 21, 1, [-0.6, 0.1, 0.8, 1.5, 2.2], 0.29, 1.5, -0.6, 0.2],
    ['Wrong foot', 23, 5, [2.5, 3.2, 3.9], 0.35, 1.9, 2.6, 0.8],
    ['Floodlights', 25, -1, [-2.4, -1.7, -1, -0.3, 0.4], 0.5, -0.8, -0.6, 1.4],
    ['Far flag', 21, 9, [4.3, 5, 5.7, 6.4], 0.42, -1, -2.6, 0.6],
    ['The derby', 26, -3, [-2.2, -1.5, -0.8, -0.1, 0.6], 0.5, 1.6, 1, 2.1],
    ['Last gasp', 24, 3, [0.2, 0.9, 1.6, 2.3, 3, 3.7], 0.35, -1.4, -1.6, 1.2],
    ['Cup final', 28, 0, [-1.4, -0.7, 0, 0.7, 1.4], 0.56, 0.3, 0.6, 1.7],
  ].map(([name, d, start, wall, jump, keeper, x, z], i) => ({
    name,
    d,
    start,
    wall,
    jump,
    keeper,
    x,
    z,
    i,
    ring: i < 4 ? 0.55 : i < 8 ? 0.45 : 0.36,
  }));
  function encode(x, z, spin, power) {
    return ((power * 9 + spin + 4) * 17 + z) * 45 + x + 22;
  }
  function decode(n) {
    const x = (n % 45) - 22,
      b = Math.floor(n / 45),
      z = b % 17,
      a = Math.floor(b / 17);
    return { x, z, spin: (a % 9) - 4, power: Math.floor(a / 9) };
  }
  function kick(f, code) {
    const { x, z, spin, power } = decode(code);
    const dx = x / 5 - f.start,
      dz = z / 5 - 0.11,
      T = Math.hypot(f.d, dx) / speeds[power];
    const curl = spin * 0.46 * (f.d / 20) * (0.75 + 0.35 * T);
    const lift = 4.905 * T * T;
    function at(t) {
      return { x: f.start + dx * t + curl * 4 * t * (1 - t), z: 0.11 + dz * t + lift * t * (1 - t) };
    }
    const w = 9.15 / f.d,
      pass = at(w);
    const jumpAt = (t) =>
      f.jump ? Math.max(0, (f.i === 5 ? 0.82 : 0.56) - 9 * (T * t - f.jump) ** 2) : 0;
    const rise = jumpAt(w);
    const wall = f.wall.find(
      (v) => Math.abs(pass.x - v) < 0.46 && pass.z < 1.94 + rise && pass.z > rise - 0.1,
    );
    // Keeper anticipates the bend better on slow, looping shots.
    // A curling ball can sell the wrong corner and come back inside the post.
    const disguise = Math.max(0.12, 1.05 - Math.abs(T - 0.88) * 1.85);
    const guess = x / 5 + curl * disguise;
    const dive = Math.max(0, T - 0.32);
    const reach = Math.min(2.65, dive * 4.1);
    const glove = f.keeper + Math.max(-reach, Math.min(reach, guess - f.keeper));
    const hand = 1 + Math.max(-0.59, Math.min(0.67, (z / 5 - 1) * 0.8)) * Math.min(1, dive * 3);
    const saved = Math.hypot((x / 5 - glove) / 0.89, (z / 5 - hand) / 1.01) <= 1;
    const miss = Math.abs(x / 5) > 3.55 || z / 5 > 2.33 || z === 0;
    const off = Math.hypot(x / 5 - f.x, z / 5 - f.z);
    const result = wall !== undefined ? 'Wall' : miss ? 'Wide' : saved ? 'Saved' : 'Goal';
    const under = pass.z <= rise - 0.1 && f.wall.some((v) => Math.abs(pass.x - v) < 0.46);
    const over = pass.z >= 1.94 + rise && f.wall.some((v) => Math.abs(pass.x - v) < 0.46);
    const flair = [
      true,
      true,
      over,
      Math.abs(spin) >= 3,
      power === 1,
      under,
      Math.abs(glove - x / 5) > 1.6,
      power === 3,
      power === 2,
      over && power >= 1,
      power >= 2,
      power === 2 && Math.abs(spin) <= 3,
    ][f.i];
    const stars = result !== 'Goal' ? 0 : off <= f.ring && flair ? 3 : off <= f.ring + 1 ? 2 : 1;
    return {
      at,
      jumpAt,
      T,
      curl,
      w,
      pass,
      wall,
      rise,
      glove,
      hand,
      result,
      stars,
      off,
      under,
      over,
      flair,
      stop: wall === undefined ? 1 : w,
      guess,
    };
  }
  const tricks = [
    'Hit the gold ring',
    'Hit the gold ring',
    'Over the wall',
    'Bend 3 or 4 either way',
    'Use 21 m/s',
    'Under the wall',
    'Beat gloves by 1.6 m sideways',
    'Use 33 m/s',
    'Use 27 m/s',
    'Over wall at 21+ m/s',
    'Use 27+ m/s',
    '27 m/s with bend 0–3 either way',
  ];
  function coach(f, code) {
    const now = decode(code);
    let best,
      price = Infinity;
    for (let x = -17; x <= 17; x++)
      for (let z = 1; z <= 11; z++) {
        if (Math.hypot(x / 5 - f.x, z / 5 - f.z) > f.ring) continue;
        for (let spin = -4; spin <= 4; spin++)
          for (let p = 0; p < 4; p++) {
            const i = encode(x, z, spin, p);
            const cost =
              Math.abs(x - now.x) +
              Math.abs(z - now.z) +
              3 * Math.abs(spin - now.spin) +
              5 * Math.abs(p - now.power);
            if (cost < price && kick(f, i).stars === 3) {
              best = i;
              price = cost;
            }
          }
      }
    return best;
  }
  function freekick(u) {
    const { s, metrics, button, guide, say, score, loop, canvas, hotkeys } = u;
    const { c, point, text, rect, dot, line, bg } = canvas(
      'Free kick. Tap the net to aim, or use the arrow keys.',
      720,
      572,
    );
    const pad = u.el('div', u.stage);
    pad.style.cssText =
      'margin:0 auto;padding:6px 4px;display:flex;align-items:center;gap:4px;max-width:580px';
    function adjust(symbol, label, key, d) {
      const b = button(symbol, () => inc(key, d), pad);
      b.setAttribute('aria-label', label);
      b.style.cssText = 'min-width:40px;min-height:42px;padding:5px;font-size:20px';
      return b;
    }
    const left = adjust('←', 'Aim left', 'x', -1),
      right = adjust('→', 'Aim right', 'x', 1);
    const targetInfo = u.el('div', pad);
    targetInfo.style.cssText = 'flex:1;text-align:center;font:600 13px/1.35 monospace;color:#ffdb66';
    const down = adjust('↓', 'Aim lower', 'z', -1),
      up = adjust('↑', 'Aim higher', 'z', 1);
    const cream = '#fff7d8',
      night = '#14203b',
      gold = '#ffdb66',
      rose = '#ff7784',
      mint = '#86ffc5';
    const clamp = (n, l, h) => Math.max(l, Math.min(n, h));
    const bendLabel = (n) => (n === 0 ? 'Straight' : (n > 0 ? 'R' : 'L') + Math.abs(n));
    const total = () => s.best.reduce((v, n, i) => v + (n < 0 ? 0 : kick(pitches[i], n).stars), 0);
    let f,
      shot,
      cfg,
      t = 0,
      flying = false,
      watch = false,
      trace = false,
      drag = false,
      done = false;
    function net(x, z, time = 1) {
      const k = 64 + 28 * (1 - time);
      const y = 218 + (1 - time) * 275 - z * k;
      return [360 + (x - f.start * (1 - time)) * k, y > 64 ? y : 44 + 20 * Math.exp((y - 64) / 20), k];
    }
    function ball(x, y, r, angle) {
      dot(x, y, r + 2, night);
      dot(x, y, r, cream);
      dot(x, y, r * 0.35, night);
      for (let j = 0; j < 5; j++) {
        const a = (j * 2 * Math.PI) / 5 + angle;
        dot(x + Math.cos(a) * r * 0.77, y + Math.sin(a) * r * 0.77, r * 0.21, night);
      }
    }
    function player(x, y, k, shirt, i, reach = 0) {
      const h = k / 64,
        b = x + reach * 20 * h;
      dot(x, y - 100 * h, 12 * h, '#ffb981');
      rect(x - 12 * h, y - 113 * h, 24 * h, 9 * h, night);
      for (let d of [-1, 1]) {
        const a = x + d * 9 * h;
        line(x + d * 6 * h, y - 45 * h, a + d * 3 * h, y - h * 5, night, 10 * h);
        line(a + d * 2 * h, y - 20 * h, a + d * 3 * h, y - 6 * h, cream, 7 * h);
        line(a + d * 3 * h, y - 4 * h, a + d * 9 * h, y - 4 * h, night, 7 * h);
        const gy = y - (i ? 50 : shot.hand * 64) * h;
        line(x + d * 13 * h, y - 80 * h, b + d * 20 * h, gy, shirt, 7 * h);
        dot(b + d * 20 * h, gy, 5 * h, i ? '#ffb981' : cream);
      }
      rect(x - 15 * h, y - 88 * h, 30 * h, 39 * h, shirt);
      rect(x - 15 * h, y - 52 * h, 30 * h, 10 * h, night);
      text(i || 'K', x, y - 69 * h, Math.floor(16 * h), night);
    }
    function draw() {
      bg('#222544');
      for (let i = 0; i < 8; i++) {
        rect(0, 15 * i, 720, 14, i % 2 ? '#374169' : '#303454');
        for (let j = 0; j < 62; j++)
          rect(
            12 * j + (i % 2) * 6,
            i * 15 + 4,
            5,
            6,
            [rose, '#788ac2', cream, night, mint][(j * j + i * 31 + j * i) % 5],
          );
      }
      rect(0, 115, 720, 410, '#187265');
      for (let i = 0; i < 7; i++) rect(0, 129 + i * 56, 720, 27, '#1b8067');
      for (let i = 0; i < 20; i++) {
        const x = 126 + i * 24;
        line(x, 62, x, 218, '#d1faff63', 2);
      }
      for (let y = 62; y <= 218; y += 13) line(126, y, 594, y, '#d1faff77', 2);
      line(0, 218, 720, 218, cream, 4);
      line(126, 60, 126, 219, cream, 7);
      line(594, 60, 594, 219, cream, 7);
      line(126, 62, 594, 62, cream, 7);
      const [tx, ty] = net(f.x, f.z);
      dot(tx, ty, f.ring * 64, gold);
      dot(tx, ty, f.ring * 64 - 6, '#825333');
      dot(tx, ty, 7, gold);
      const dive = clamp((t - 0.32 / shot.T) / (1 - 0.32 / shot.T), 0, 1);
      const [kx, ky] = net(f.keeper + (shot.glove - f.keeper) * dive, 0);
      player(kx, ky, 64, mint, 0, clamp((shot.glove - f.keeper) * dive, -1, 1));
      const lineY = net(0, 0, shot.w)[1];
      line(0, lineY, 720, lineY, '#a0f3cb88', 3);
      for (const [i, v] of f.wall.entries()) {
        const [x, y, k] = net(v, trace && !flying && !done ? shot.rise : shot.jumpAt(t), shot.w);
        dot(x, lineY, 10, '#0b5343');
        player(x, y, k, rose, i + 2);
      }
      const mark = (step) => {
        const p = shot.at(step);
        return net(p.x, p.z, step);
      };
      for (let j = 0; j <= 40; j++) {
        const time = j / 40;
        if (time <= t || (!flying && !done && time <= (trace ? 1 : 0.28))) {
          const [x, y] = mark(time);
          dot(x, y, 3, time <= t ? cream : gold);
        }
      }
      if (trace && !flying && !done && f.wall.length) {
        const [a, b] = mark(shot.w);
        dot(a, b, 10, shot.result === 'Wall' ? rose : mint);
        dot(a, b, 5, night);
      }
      const [x, y, k] = mark(t),
        [sx, sy] = net(shot.at(t).x, 0, t);
      dot(sx, sy, 8, '#104b42');
      ball(x, y, 0.12 * k, t * (14 + cfg.spin * 3));
      if (!flying && !done) {
        const [a, b] = net(cfg.x / 5, cfg.z / 5);
        dot(a, b, 14, night);
        dot(a, b, 11, cream);
        dot(a, b, 7, night);
        for (const d of [-1, 1]) {
          line(a + 6 * d, b, a + 19 * d, b, cream, 3);
          line(a, b + 6 * d, a, b + 19 * d, cream, 3);
        }
      }
      rect(0, 0, 720, 36, night);
      text(s.page + 1 + ' · ' + f.name, 12, 19, 21, cream, 'left');
      text('★ ' + tricks[f.i], 706, 19, 19, gold, 'right');
      rect(0, 518, 720, 54, night);
      text(
        (cfg.x / 5).toFixed(1) + ' m  /  ↑' + (cfg.z / 5).toFixed(1) + ' m',
        17,
        545,
        21,
        cream,
        'left',
      );
      text(bendLabel(cfg.spin), 368, 545, 22, mint);
      text(speeds[cfg.power] + ' m/s', 700, 545, 22, cream, 'right');
      if (done || watch) {
        rect(170, 441, 380, 58, night);
        text(
          (watch ? 'Replay · ' : '') +
            (done ? shot.result + (shot.stars ? '  ' + '★'.repeat(shot.stars) : '') : 'Best shot'),
          360,
          470,
          24,
          done && !shot.stars ? rose : gold,
        );
      }
    }
    function status(msg, action = 0) {
      const best = s.best[s.page];
      metrics(
        ['Range', f.d + ' m'],
        ['Wall', f.jump ? 'Jumps' : f.wall.length ? 'Still' : 'None'],
        ['Best', best < 0 ? '—' : kick(f, best).stars + '/3'],
        ['Stars', total() + '/36'],
      );
      targetInfo.textContent = f.name + ' · ' + tricks[f.i];
      for (const b of [left, right, up, down]) b.disabled = flying;
      fire.textContent = flying ? 'Skip flight' : 'Shoot';
      replay.disabled = flying || best < 0;
      hint.disabled = flying;
      show.setAttribute('aria-pressed', trace);
      say(msg);
      score(total(), action);
      draw();
    }
    function load() {
      f = pitches[s.page];
      watch = done = flying = drag = false;
      t = 0;
      const code = s.shots[s.page];
      cfg = decode(code);
      shot = kick(f, code);
      status(
        'Aim the white cross at the gold ring. ' +
          (f.i < 2
            ? 'Try a fast drive past the keeper.'
            : 'For three stars, hit the ring and meet the condition below the pitch.'),
      );
    }
    function aim(update) {
      if (flying) return;
      const a = { ...decode(s.shots[s.page]), ...update };
      s.shots[s.page] = encode(
        clamp(a.x, -22, 22),
        clamp(a.z, 0, 16),
        clamp(a.spin, -4, 4),
        clamp(a.power, 0, 3),
      );
      load();
    }
    function inc(key, amount) {
      aim({ [key]: decode(s.shots[s.page])[key] + amount });
    }
    function launch(old) {
      if (flying) return;
      const n = (old ? s.best : s.shots)[s.page];
      if (n < 0) return;
      cfg = decode(n);
      shot = kick(f, n);
      t = 0;
      watch = old;
      done = drag = false;
      flying = true;
      status(old ? 'Playing your best shot.' : 'Ball in flight…');
    }
    function end() {
      if (!flying) return;
      t = shot.stop;
      done = true;
      flying = false;
      const i = s.page,
        b = s.best[i],
        prev = b < 0 ? null : kick(f, b);
      if (
        !watch &&
        shot.stars &&
        (!prev || shot.stars > prev.stars || (shot.stars === prev.stars && shot.off < prev.off))
      )
        s.best[i] = s.shots[i];
      const msg =
        shot.result === 'Wall'
          ? 'Blocked. Add more bend, slow the shot for extra lift or try under a jump.'
          : shot.result === 'Wide'
            ? 'Outside the frame. Keep the cross inside the posts and above the turf.'
            : shot.result === 'Saved'
              ? 'Saved. Try a faster strike or bend the path to draw the keeper away.'
              : shot.stars === 3
                ? 'Perfect finish! Try the next pitch.'
                : shot.off > f.ring
                  ? 'Goal! You finished ' +
                    shot.off.toFixed(2) +
                    ' m from center. Aim inside the gold ring.'
                  : 'Right on target. For gold, ' + tricks[i].toLowerCase() + '.';
      status(watch ? 'Replay complete. Return to aim restores your working shot.' : msg, watch ? 0 : 1);
    }
    function visit(d) {
      s.page = (s.page + d + 12) % 12;
      load();
    }
    function advice() {
      if (flying) return;
      if (watch || done) load();
      const goal = decode(coach(f, s.shots[s.page]));
      say(
        cfg.power !== goal.power
          ? 'Coach · Try ' + speeds[goal.power] + ' m/s.'
          : cfg.spin !== goal.spin
            ? 'Coach · Set bend to ' + bendLabel(goal.spin) + '.'
            : cfg.x !== goal.x
              ? 'Coach · Aim ' +
                Math.abs(goal.x - cfg.x) +
                ' steps ' +
                (goal.x < cfg.x ? 'left.' : 'right.')
              : cfg.z !== goal.z
                ? 'Coach · Aim ' +
                  Math.abs(goal.z - cfg.z) +
                  ' steps ' +
                  (goal.z < cfg.z ? 'down.' : 'up.')
                : 'Coach · That should take all three stars. Shoot!',
      );
    }
    function target(e) {
      const [a, b] = point(e);
      if (a < 60 || a > 660 || b < 32 || b > 245) return;
      aim({ x: Math.round((a - 360) / 12.8), z: Math.round((218 - b) / 12.8) });
      drag = true;
    }
    c.onpointerdown = (e) => {
      if (!flying) {
        target(e);
        c.setPointerCapture?.(e.pointerId);
      }
    };
    c.onpointermove = (e) => {
      if (drag) target(e);
    };
    c.onpointercancel =
      c.onlostpointercapture =
      c.onpointerup =
        () => {
          drag = false;
        };
    const fire = button('Shoot', () => (flying ? end() : launch(false)));
    button('Bend L', () => inc('spin', -1));
    button('Bend R', () => inc('spin', 1));
    button('Slower', () => inc('power', -1));
    button('Faster', () => inc('power', 1));
    const show = button('Trace', () => {
      trace = !trace;
      if (done) load();
      else
        status(
          trace
            ? 'Wall at impact. A red dot means a block. Mint means a clear shot past the wall.'
            : 'Short preview.',
        );
    });
    const hint = button('Coach', advice);
    const replay = button('Best shot', () => launch(true));
    button('Return to aim', load);
    button('Previous', () => visit(-1));
    button('Next pitch', () => visit(1));
    hotkeys({
      ArrowLeft: () => inc('x', -1),
      ArrowRight: () => inc('x', 1),
      ArrowUp: () => inc('z', 1),
      ArrowDown: () => inc('z', -1),
      a: () => inc('spin', -1),
      d: () => inc('spin', 1),
      s: () => inc('power', -1),
      w: () => inc('power', 1),
      ' ': () => (flying ? end() : launch(false)),
      f: () => (flying ? end() : launch(false)),
      h: advice,
      t: () => show.click(),
      r: load,
      b: () => launch(true),
      n: () => visit(1),
      p: () => visit(-1),
    });
    loop((dt) => {
      if (!flying) return;
      t += dt / (shot.T * 1.45);
      if (t >= shot.stop) end();
      else draw();
    });
    guide(
      'Tap or drag on the net. Use the arrows below the pitch or on your keyboard to fine-tune. The ball finishes at your cross. A/D curve its approach left or right. S/W change pace. Slower shots climb higher, faster shots give the keeper less time. F shoots or skips the animation. T previews the path and H gives one adjustment. Score a goal for one star, finish within a metre of the ring for two, or hit the ring and meet its condition for three. B replays your best goal. R restores your aim. N/P change pitches.',
    );
    load();
  }
  if (typeof module !== 'undefined')
    module.exports = { freekick, pitches, kick, encode, decode, coach, speeds };
  else root.Cabinets.games.freekick = freekick;
})(globalThis);
