(function (root) {
  'use strict';
  const animals = ['Heron', 'Fox', 'Otter', 'Tern'];
  const poses = ['fishing', 'leaping', 'floating', 'diving'];
  const requests = [
    ['First light', [0], -1, []],
    ['The crossing', [1], -1, [0]],
    ['Still water', [2], 2, []],
    ['Wing tip', [3], 3, []],
    ['High jump', [1], 1, [3]],
    ['Breakfast', [0], 0, [1]],
    ['Two fishers', [0, 2], -1, [1]],
    ['Low pass', [2, 3], 3, []],
    ['The chase', [1, 3], 1, [0]],
    ['Family print', [0, 1, 2], -1, [3]],
  ];
  const lenses = [110, 172, 250];
  const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
  const cycle = 720;
  function scene(i, t) {
    const a = (t * Math.PI * 2) / cycle + i * 0.61;
    const bird = a * 2 + 0.5,
      fox = a * 3 + 1.4,
      otter = a * 2 - 1.1,
      tern = a * 4 + 0.7;
    const pose = [
      Math.sin(bird) > 0.4,
      Math.cos(fox) > 0.36,
      Math.cos(otter) > 0.12,
      Math.sin(tern) > 0.56,
    ];
    return [
      {
        x: 360 + 206 * Math.sin(a + 0.3),
        y: 275 + 27 * Math.sin(bird),
        w: 34,
        h: 46,
        dir: Math.sign(Math.cos(a + 0.3)),
        pose: pose[0],
      },
      {
        x: 360 + 252 * Math.sin(a * 2),
        y: 215 - 55 * Math.max(0, Math.cos(fox)),
        w: 53,
        h: 32,
        dir: Math.sign(Math.cos(a * 2)),
        pose: pose[1],
      },
      {
        x: 360 + 205 * Math.sin(otter),
        y: 324 + 28 * Math.sin(a * 4),
        w: 47,
        h: 24,
        dir: Math.sign(Math.cos(otter)),
        pose: pose[2],
      },
      {
        x: 360 + 262 * Math.sin(a * 3 + 0.8),
        y: 141 + 113 * Math.sin(tern),
        w: 39,
        h: 27,
        dir: Math.sign(Math.cos(a * 3 + 0.8)),
        pose: pose[3],
      },
    ];
  }
  function reeds(i) {
    if (i === 6)
      return [
        { x: 195, y: 215 },
        { x: 330, y: 248 },
      ];
    if (i === 7)
      return [
        { x: 130, y: 189 },
        { x: 426, y: 210 },
      ];
    if (i === 9)
      return [
        { x: 60, y: 215 },
        { x: 480, y: 229 },
        { x: 612, y: 275 },
      ];

    return i === 0
      ? []
      : [
          { x: 210 + ((i * 7) % 45), y: 238 },
          { x: 536 - ((i * 5) % 43), y: 190 },
          ...(i > 4 ? [{ x: 365, y: 300 }] : []),
        ];
  }
  function camera(x, y, l) {
    const w = lenses[l],
      h = w * 0.72;
    return {
      x: clamp(Math.round(x), w, 720 - w),
      y: clamp(Math.round(y), Math.ceil(50 + h), Math.floor(430 - h)),
      w,
      h,
    };
  }
  function compose(i, t) {
    const [, want, pose, avoid] = requests[i],
      all = scene(i, t);
    const group = want.map((k) => all[k]);
    const left = Math.min(...group.map((v) => v.x - v.w)),
      right = Math.max(...group.map((v) => v.x + v.w));
    const top = Math.min(...group.map((v) => v.y - v.h)),
      bottom = Math.max(...group.map((v) => v.y + v.h));
    const x = (left + right) / 2,
      y = (top + bottom) / 2;
    const l = lenses.findIndex((w) => w * 1.68 >= right - left && w * 1.2 >= bottom - top);
    return { x, y, l: l < 0 ? 2 : l, all, group, avoid, pose };
  }
  function grade(i, [t, x, y, l]) {
    const ideal = compose(i, t),
      cam = camera(x, y, l);
    const visible = ideal.group.every(
      (v) => Math.abs(v.x - cam.x) + v.w <= cam.w && Math.abs(v.y - cam.y) + v.h <= cam.h,
    );
    const apart = ideal.group.every((v) =>
      ideal.all.every(
        (o) =>
          v === o || Math.abs(v.x - o.x) > (v.w + o.w) * 0.8 || Math.abs(v.y - o.y) > (v.h + o.h) * 0.8,
      ),
    );
    const clear = ideal.group.every(
      (v) => !reeds(i).some((r) => Math.abs(v.x - r.x) < v.w + 19 && v.y + v.h * 0.85 > r.y),
    );
    const alone = ideal.avoid.every((k) => {
      const v = ideal.all[k];
      return Math.abs(v.x - cam.x) > cam.w + v.w || Math.abs(v.y - cam.y) > cam.h + v.h;
    });
    const acting = ideal.pose < 0 || ideal.all[ideal.pose].pose;
    const error = Math.hypot((cam.x - ideal.x) / cam.w, (cam.y - ideal.y) / cam.h);
    const points = Math.max(
      0,
      100 - Math.round(Math.max(0, error - 0.055) * 88) - Math.abs(ideal.l - l) * 17,
    );
    const reason = !visible
      ? 'Keep the whole subject inside'
      : !apart
        ? 'Wait for separation'
        : !clear
          ? 'Wait for clear reeds'
          : !alone
            ? 'Keep ' + animals[ideal.avoid[0]] + ' out'
            : !acting
              ? 'Wait for ' + poses[ideal.pose]
              : l !== ideal.l
                ? l < ideal.l
                  ? 'Try a wider frame'
                  : 'Try a tighter frame'
                : points < 94
                  ? 'Center the group'
                  : 'Ready';
    return {
      points: visible && apart && clear && alone && acting ? points : 0,
      reason,
      visible,
      clear,
      acting,
      alone,
    };
  }
  function hide(u) {
    const { s, canvas, button, stage, el, score, metrics, say, guide, hotkeys, loop } = u;
    const { point, c, ctx, rect, line, dot, text, bg } = canvas(
      'Marsh wildlife. Tap or drag to aim. Scrub the bottom time bar to find a moment, then take a photo.',
      720,
      506,
    );
    const ink = '#132638',
      cream = '#fff4d7',
      gold = '#ffcc77',
      green = '#91ffc9',
      sky = '#b0e4ee',
      dark = '#192738';
    const brief = el('div', stage);
    Object.assign(brief.style, {
      color: cream,
      padding: '8px',
      fontSize: '14px',
      textAlign: 'center',
      background: '#1c3945',
    });
    let running = false,
      album = false,
      drag = null,
      dt = 0,
      flash = 0,
      report = '',
      last = '';
    const page = () => s.page,
      shot = () => s.drafts[page()],
      saved = () => s.album[page()],
      view = () => (album ? saved() : shot());
    const snap = button('Shutter', capture, u.keys, 'primary'),
      play = button('Play', toggle),
      minus = button('− 1', () => step(-1)),
      plus = button('+ 1', () => step(1)),
      lens = button('Lens', zoom),
      gallery = button('Album', review),
      help = button('Meter', meter),
      prev = button('‹ Brief', () => change(-1)),
      next = button('Brief ›', () => change(1));
    function toggle() {
      if (album) return;
      running = !running;
      report = '';
      dt = 0;
      update();
    }
    function review() {
      if (!saved().length) return;
      running = false;
      album = !album;
      report = '';
      update();
    }
    function change(d) {
      if (!requests[page() + d]) return;
      s.page += d;
      album = album && !!saved().length;
      running = false;
      report = '';
      drag = null;
      update();
    }
    function meter() {
      s.meter = !s.meter;
      update();
    }
    function step(n) {
      if (album) return;
      running = false;
      shot()[0] = (shot()[0] + cycle + n) % cycle;
      report = '';
      update();
    }
    function zoom() {
      if (album) return;
      shot()[3] = (shot()[3] + 1) % 3;
      aim(shot()[1], shot()[2]);
    }
    function aim(x, y) {
      if (album) return;
      const a = shot(),
        v = camera(x, y, a[3]);
      a[1] = v.x;
      a[2] = v.y;
      report = '';
      update();
    }
    function pan(dx, dy) {
      aim(shot()[1] + dx, shot()[2] + dy);
    }
    function capture() {
      if (album) return;
      running = false;
      const g = grade(page(), shot()),
        prior = saved().length ? grade(page(), saved()).points : 0;
      if (g.points > prior) s.album[page()] = shot().slice();
      flash = 0.12;
      const rank = g.points >= 94 ? 'Gold print! ' : g.points >= 75 ? 'Accepted! ' : 'Try again. ';
      report =
        rank +
        g.points +
        ' / 100. ' +
        (g.points >= 94 ? 'Review your best photo in the album.' : g.reason + '.');
      update(1);
    }
    function count() {
      return s.album.filter((v, i) => v.length && grade(i, v).points >= 75).length;
    }
    function update(action = 0) {
      const [name, want, pose, avoid] = requests[page()],
        a = view(),
        best = saved().length ? grade(page(), saved()).points : 0;
      metrics(
        ['Brief', page() + 1 + '/10'],
        ['Frame', a[0] + 1],
        ['Best', best + '/100'],
        ['Accepted', count() + '/10'],
      );
      snap.disabled = play.disabled = minus.disabled = plus.disabled = lens.disabled = album;
      play.textContent = running ? 'Pause' : 'Play';
      lens.textContent = ['Close', 'Medium', 'Wide'][a[3]] + ' ↻';
      gallery.textContent = album ? 'Camera' : 'Album';
      gallery.disabled = !saved().length;
      help.disabled = album;
      help.textContent = s.meter ? 'Meter on' : 'Meter off';
      prev.disabled = !page();
      next.disabled = page() === 9;
      next.className = best >= 75 ? 'primary' : '';
      brief.textContent =
        name +
        ' · ' +
        want.map((i) => animals[i] + (i === pose ? ' ' + poses[i] : '')).join(' + ') +
        (avoid.length ? ' · Exclude ' + animals[avoid[0]] : '');
      say(
        album
          ? 'Your highest scoring photo for this assignment. Browse with the brief arrows.'
          : report ||
              (!page()
                ? 'Tap the long-legged heron to center it. Press Shutter for a score.'
                : 'Press Play or scrub the bottom bar to find your moment. Keep an eye on the meter.'),
      );
      score(count(), action);
      last = String(shot());
      draw();
    }
    function feather(x, y, d, col) {
      for (let k = 0; k < 10; k++) rect(x + (d > 0 ? 0 : -2 * k), y + k, 2 * k + 1, 2, col);
    }
    function animal(k, o, t) {
      const { x, y, dir: d, pose } = o;
      if (k === 0) {
        for (const v of [-1, 1]) line(x + v * 7, y + 4, x + v * 9, y + 37, '#a45727', 4);
        dot(x, y, 17, cream);
        dot(x - d * 9, y, 13, '#aac0cf');
        const h = pose ? y + 22 : y - 32,
          b = x + d * (pose ? 22 : 9);
        line(x + d * 8, y - 2, b, h, cream, 9);
        dot(b, h, 9, cream);
        line(b, h - 1, b + d * 14, h + (pose ? 11 : 0), gold, 5);
        dot(b + d * 3, h - 3, 3, ink);
      } else if (k === 1) {
        const fur = '#dd632c',
          lift = pose ? 10 : 0;
        for (const z of [-1, 1]) line(x + z * 12, y + 4, x + z * (17 + lift), y + 22 - lift, dark, 6);
        line(x - 14 * d, y, x - 43 * d, y - 11, fur, 16);
        dot(x - 45 * d, y - 12, 7, cream);
        for (const z of [-12, 0, 12]) dot(x + z, y, 14, fur);
        dot(x + 24 * d, y - 9, 14, fur);
        feather(x + 29 * d, y - 12, d, cream);
        dot(x + 44 * d, y - 4, 4, ink);
        line(x + 16 * d, y - 17, x + 13 * d, y - 29, fur, 8);
        dot(x + d * 30, y - 13, 3, ink);
      } else if (k === 2) {
        const fur = '#734034';
        line(x - d * 19, y + 4, x - d * 43, y + 12, fur, 7);
        for (const z of [-17, 0, 13]) dot(x + z, y + 3, 13, fur);
        dot(x + d * 24, y - 3, 16, fur);
        dot(x + 15 * d, y - 15, 6, fur);
        dot(x + d * 32, y + 1, 8, cream);
        dot(x + d * 38, y - 3, 4, dark);
        dot(x + 25 * d, y - 9, 3, dark);
        if (pose) {
          line(x - 12, y - 2, x + 8, y - 2, '#dfad7b', 12);
          dot(x, y - 9, 6, gold);
        }
        line(x - 44, y + 14, x + 42, y + 14, sky, 4);
      } else {
        const lift = pose ? -23 : Math.sin(t * 0.13) * 18;
        for (const z of [-1, 1]) {
          line(x, y, x + z * 19, y + lift, cream, 9);
          line(x + z * 19, y + lift, x + z * 34, y + lift * 0.7, dark, 6);
        }
        dot(x, y, 10, cream);
        dot(x + 10 * d, y + (pose ? 9 : -3), 8, dark);
        line(x + 16 * d, y + (pose ? 12 : -3), x + 22 * d, y + (pose ? 22 : -3), gold, 4);
      }
    }
    function draw() {
      const [t, x, y, l] = view(),
        cam = camera(x, y, l),
        cx = cam.x - cam.w,
        cy = cam.y - cam.h;
      const g = grade(page(), view()),
        all = scene(page(), t);
      const dusk = page() % 3 === 1,
        skyColor = dusk ? '#ed9977' : '#6fb2d4';
      bg(skyColor);
      dot(596, 117, 44, '#ffe3a4');
      for (let i = 0; i < 14; i++) {
        const h = 140 + 29 * Math.sin(i * 1.6);
        dot(56 * i, 227, 235 - h, dusk ? '#936576' : '#508797');
      }
      rect(0, 208, 720, 41, '#85aa6e');
      rect(0, 248, 720, 191, dusk ? '#96727c' : '#388398');
      for (let j = 0; j < 85; j++)
        rect(
          ((j * 159 + t * 0.29) % 754) - 30,
          251 + ((53 * j) % 181),
          12 + (j % 30),
          2,
          dusk ? '#ffc9a3' : '#9adad8',
        );
      for (let i = 0; i < 22; i++) {
        const x = i * 35;
        line(x, 235, x - 9, 206 - ((i * 23) % 30), '#447964', 5);
        line(x, 239, x + 14, 209, '#5c8c68', 6);
      }
      for (const k of [1, 0, 2, 3]) animal(k, all[k], t);
      for (const pos of reeds(page()))
        for (let j = -3; j <= 3; j++) {
          const x = pos.x + j * 6,
            y = pos.y + Math.abs(j) * 11;
          line(x, 434, x - j * 3, y, '#304c3f', 7);
          line(x - j * 3, y + 23, x - j * 3, y, '#855034', 10);
        }
      if (album) {
        ctx.drawImage(c, cx, cy, cam.w * 2, cam.h * 2, 65, 49, 590, 425);
        rect(0, 0, 720, 49, ink);
        rect(0, 49, 65, 457, ink);
        rect(655, 49, 65, 457, ink);
        rect(0, 474, 720, 32, ink);
        text(requests[page()][0].toUpperCase(), 18, 25, 23, cream, 'left');
        text(g.points + ' / 100', 700, 25, 23, gold, 'right');
        text('PRINT ' + (page() + 1) + '   ·   FRAME ' + (t + 1), 360, 490, 19, cream);
        return;
      }
      const dim = '#10213788';
      rect(0, 50, 720, cy - 50, dim);
      rect(0, cy + 2 * cam.h, 720, 435 - cy - 2 * cam.h, dim);
      rect(0, cy, cx, cam.h * 2, dim);
      rect(cx + 2 * cam.w, cy, 720 - cx - 2 * cam.w, cam.h * 2, dim);
      for (const v of [-1, 1]) {
        const col = g.points >= 75 ? green : cream;
        line(x + v * cam.w, cy, x + v * cam.w, y + cam.h, col, 4);
        line(cx, y + v * cam.h, x + cam.w, y + v * cam.h, col, 4);
      }
      line(x - 9, y, x + 9, y, cream, 2);
      line(x, y - 9, x, y + 9, cream, 2);
      rect(0, 0, 720, 50, ink);
      text(
        s.meter ? g.reason.toUpperCase() : 'MANUAL',
        14,
        25,
        22,
        g.points >= 75 ? green : cream,
        'left',
      );
      text(['CLOSE', 'MEDIUM', 'WIDE'][l], 704, 25, 23, gold, 'right');
      rect(0, 435, 720, 71, ink);
      line(29, 466, 691, 466, sky, 5);
      for (let i = 0; i <= 12; i++) rect(27 + (i * 662) / 12, 456, 4, 20, cream);
      dot(29 + (t * 662) / 719, 466, 12, gold);
      text('DRAG TO SCRUB     ·     ' + (t + 1) + ' / 720', 360, 491, 17, cream);
      if (flash > 0) rect(cx, cy, cam.w * 2, cam.h * 2, '#fff8');
    }
    function touch(e) {
      const [x, y] = point(e);
      if (drag?.scrub) {
        shot()[0] = clamp(Math.round(((x - 29) * 719) / 662), 0, 719);
        report = '';
        update();
      } else aim(x, y);
    }
    c.onpointerdown = (e) => {
      if (album) return;
      drag = { id: e.pointerId, scrub: point(e)[1] >= 435 };
      if (drag.scrub) running = false;
      c.setPointerCapture?.(e.pointerId);
      touch(e);
    };
    c.onpointermove = (e) => {
      if (drag && drag.id === e.pointerId) touch(e);
    };
    c.onpointerup =
      c.onlostpointercapture =
      c.onpointercancel =
        () => {
          drag = null;
        };
    hotkeys({
      ArrowLeft: () => pan(-12, 0),
      ArrowRight: () => pan(12, 0),
      ArrowUp: () => pan(0, -12),
      ArrowDown: () => pan(0, 12),
      x: capture,
      z: zoom,
      p: toggle,
      a: () => step(-1),
      d: () => step(1),
      j: () => step(-30),
      k: () => step(30),
      v: review,
      m: meter,
      b: () => change(-1),
      n: () => change(1),
    });
    guide(
      'Frame the requested animals and keep them clear of reeds and each other. An otter floats when it shows a shell. Center the group and choose a close, medium or wide frame with Z. P plays or pauses. Drag the timeline or use A and D for single frames, J and K for seconds. Aim by touch or arrows. X takes a photo. Score 75 to publish or 94 for gold. V opens your best print. B and N browse briefs.',
    );
    update();
    loop((delta) => {
      if (flash > 0) {
        flash = Math.max(0, flash - delta);
        draw();
      }
      if (!running) return;
      dt += 30 * delta;
      if (dt < 1) return;
      const prev = shot()[0];
      shot()[0] = (prev + Math.floor(dt)) % cycle;
      dt %= 1;
      if (Math.floor(prev / 15) !== Math.floor(shot()[0] / 15)) update();
      else draw();
    });
    root.addEventListener?.('pagehide', () => {
      if (last !== String(shot())) score(count());
    });
  }
  if (typeof module !== 'undefined') module.exports = { hide, grade, compose, camera, scene, requests };
  else root.Cabinets.games.hide = hide;
})(globalThis);
