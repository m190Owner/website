(function (root) {
  'use strict';
  const tau = 2 * Math.PI,
    period = 16;
  const weather = [
    ['Dawn', 28, '0 2 4 6 8 10 12 14 0 2 1 0'],
    ['Flares', 26, '0 3 h 4 2 l 0 14 11 f 9 7 5 a'],
    ['Gale', 25, '0+ 2+ 3+ a 1- 15- 14- d 13+ 12+ 10+ c 12- 14- 15-'],
    ['Fork', 24, '0 3 4:5 2 l 0:15 13 11 9:10 c 8 6:5 4 1'],
    ['Twilight', 23, '0+ 3:4+ g 6- 8- 10:11- m 12+ 14+ 0:1+ c 2- 15- 12- 10:9- 7'],
    ['Eclipse', 22, '0 3 6 9 12 15 2 5 8 11 14 1 4 7 10 13'],
    ['Aurora', 21, '0:1 a 3+ 4- e 6:7 5+ 3- e 1 15:14- b 13+ 11+ 12- 14- 1:2'],
    ['Blizzard', 20, '0:1+ 2+ 4:5+ c 7- 10- 9:8- j 7+ 5:4+ 3+ e 1- 14:15- 12- n 11- 14+ 0:1'],
    ['Meridian', 19, '0 a 2 5 8 i 10:11+ 13+ 0+ a 15- 12:11- 9- 6 g 4+ 1:2 15- 12+ 9'],
    [
      'Last light',
      18,
      '0:15+ a 3+ 5:6+ g 8- 11:12- j 14- 1+ c 3:4+ 6+ g 8- 11- 14:13- o 1+ 4+ 7:6+ h 10- 13- 0:1',
    ],
  ];
  function chart(j) {
    if (j === 10) return gauntlet();
    const [name, space, pattern] = weather[j],
      units = [];
    pattern.split(' ').forEach((chunk, i) => {
      const spin = chunk.endsWith('+') ? 1 : chunk.endsWith('-') ? -1 : 0;
      for (const token of chunk.replace(/[+-]/g, '').split(':')) {
        const warm = /[a-p]/.test(token);
        units.push({
          warm,
          slot: warm ? token.charCodeAt(0) - 97 : Number(token),
          spin,
          when: 80 + i * space,
        });
      }
    });
    return { name, units, end: units.at(-1).when };
  }
  function gap(a, b) {
    return ((a - b + 40) % period) - 8;
  }
  function start(j) {
    return {
      j,
      wave: chart(j),
      angle: 0,
      aim: 0,
      time: 0,
      health: 3,
      points: 0,
      streak: 0,
      energy: 0,
      flare: 0,
      events: [],
      over: false,
    };
  }
  function frame(v, target, pulse) {
    if (v.over) return;
    v.aim = target;
    v.time++;
    if (pulse && v.energy >= 5) {
      v.energy = 0;
      v.flare = 13;
    }
    v.angle = (v.angle + Math.max(-0.27, Math.min(0.27, gap(v.aim, v.angle))) + period) % period;
    for (const u of v.wave.units) {
      if (u.when !== v.time) continue;
      const covered = Math.abs(gap(u.slot, v.angle)) < 1.37;
      const ok = v.flare > 0 || covered !== u.warm;
      if (ok) {
        v.streak++;
        v.points += 10 + Math.min(10, v.streak);
        v.energy = Math.min(5, v.energy + 1);
      } else {
        v.streak = 0;
        v.health = Math.max(0, v.health - 1);
      }
      v.events.push({ ...u, ok });
    }
    if (v.flare > 0) v.flare--;
    v.over = v.health <= 0 || v.time >= v.wave.end;
  }
  const alphabet = '0123456789abcdefghijklmnopqrstuv';
  function encode(aim, pulse) {
    return alphabet[aim + (pulse ? 16 : 0)];
  }
  function update(v, key) {
    const num = alphabet.indexOf(key);
    frame(v, num % 16, num >= 16);
  }
  function replay(j, code) {
    const v = start(j);
    for (const key of code) update(v, key);
    return v;
  }
  function forecast(v) {
    return v.wave.units.find((u) => u.when > v.time);
  }
  function gauntlet() {
    const units = [];
    let when = 80,
      slot = 0;
    for (let i = 0; i < 100; i++) {
      const warm = i % 7 === 4 || i % 11 === 6;
      const spin = i > 15 ? Math.sign(Math.sin(i * 5)) : 0;
      if (!warm) slot = (slot + (((i * 13) % 7) - 3) + period) % period;
      units.push({ when, slot: warm ? (slot + 2 + (i % 5)) % period : slot, warm, spin });
      if (i % 6 === 1 && !warm) units.push({ when, slot: (slot + 1) % period, warm, spin });
      when += Math.max(14, 25 - Math.floor(i / 7));
    }
    return { name: 'Century', units, end: units.at(-1).when };
  }
  const updateFrame = update;
  function halo({ s, metrics, canvas, button, loop, guide, hotkeys, say, score }) {
    const { c, point, dot, line, rect, ctx, text, bg } = canvas(
      'A moving shield circles a green planet. Catch ice diamonds and let sunlight through.',
      620,
      530,
    );
    const ice = '#84e9ff',
      sun = '#ffd16c',
      ink = '#141332',
      mint = '#8bffc1',
      pink = '#ff6e90',
      white = '#fcf8e6';
    let v,
      aim,
      active = false,
      film = null,
      extra = 0,
      pending = false,
      touch = null;
    const go = button('Launch', toggle),
      ccw = button('↶ Left', () => turn(-1)),
      cw = button('Right ↷', () => turn(1)),
      flare = button('Flare', boost),
      again = button('Retry', reset),
      speed = button('Practice', practice),
      best = button('Replay', watch);
    button('‹ Orbit', () => load(-1));
    button('Orbit ›', () => load(1));
    const idx = () => s.page + (s.slow ? 11 : 0);
    function polar(a, r) {
      return [310 + Math.sin((a * tau) / 16) * r, 265 - Math.cos((a * tau) / 16) * r];
    }
    function ring(r, a, w, col, thick = 2) {
      ctx.beginPath();
      ctx.strokeStyle = col;
      ctx.lineWidth = thick;
      ctx.arc(310, 265, r, ((a - w) * tau) / 16 - Math.PI / 2, ((a + w) * tau) / 16 - Math.PI / 2);
      ctx.stroke();
    }
    function draw() {
      bg('#101333');
      const t = v.time;
      ring(233, 0, 8, '#272849');
      ring(110, 0, 8, '#4d517a', 4);
      for (let a = 0; a < 16; a++) {
        const [x, y] = polar(a, 110),
          [u, z] = polar(a, 217);
        line(x, y, u, z, '#303657', 1);
        dot(x, y, 4, '#686888');
        text(a, ...polar(a, 139), 17, '#afbde0');
      }
      for (const u of v.wave.units) {
        const wait = u.when - t;
        if (wait < 1 || wait > 70) continue;
        const color = u.warm ? sun : ice,
          r = 110 + wait * 1.9;
        const pos = u.slot + (wait * u.spin) / 19;
        let [x, y] = polar(pos, r);
        if (wait < 36) {
          let x0 = x,
            y0 = y;
          for (let k = wait - 1; k >= 0; k--) {
            const [a, b] = polar(u.slot + (k * u.spin) / 19, 110 + k * 1.9);
            line(x0, y0, a, b, color + '6e', 2);
            x0 = a;
            y0 = b;
          }
        }
        const [gx, gy] = polar(u.slot, 110);
        ring(110, u.slot, 0.19, color, 6);
        const [ex, ey] = polar(u.slot, 100);
        line(gx, gy, ex, ey, color, 4);
        dot(x, y, 17, color + '28');
        if (u.warm) {
          dot(x, y, 10, sun);
          for (let i = 0; i < 8; i++) {
            const a = (i * tau) / 8;
            line(
              x + 12 * Math.sin(a),
              y + 12 * Math.cos(a),
              x + 17 * Math.sin(a),
              y + 17 * Math.cos(a),
              sun,
              3,
            );
          }
        } else {
          for (let k = -14; k <= 14; k++) {
            const w = (14 - Math.abs(k)) * 0.85;
            rect(x - w, y + k, 2 * w, 1.5, k > 0 ? '#5db7ff' : ice);
          }
          line(x - 6, y, x, y - 9, white, 3);
        }
      }
      const recent = v.events.at(-1),
        hurt = recent && !recent.ok && t - recent.when < 9;
      dot(310, 265, 82, hurt ? '#ef668c50' : '#63bcf114');
      dot(310, 265, 71, '#315f91');
      dot(306, 261, 64, '#3e90ac');
      for (let i = 0; i < 5; i++) {
        const a = i * 1.37 + t * 0.005;
        dot(309 + Math.sin(a) * 44, 265 + Math.cos(a) * 43, 14 + (i % 3) * 5, '#4eb696');
        dot(312 + Math.sin(a) * 40, 268 + Math.cos(a) * 42, 11, mint);
      }
      dot(310, 265, 45, '#111c43db');
      text(v.health > 0 ? '♥'.repeat(v.health) : '×', 310, 250, 23, pink);
      text('×' + v.streak, 310, 281, 22, white);
      ring(110, v.angle, 1.37, mint + '44', 23);
      ring(110, v.angle, 1.37, mint, 10);
      if (v.flare) ring(109, 0, 8, white, 6);
      const [ax, ay] = polar(aim, 92);
      dot(ax, ay, 7, mint);
      for (const e of v.events.slice(-4)) {
        const dt = t - e.when;
        if (dt >= 15) continue;
        const [x, y] = polar(e.slot, 110 + dt * 2);
        for (let k = 0; k < 8; k++)
          dot(
            x + dt * 1.6 * Math.sin((k * tau) / 8),
            y + dt * 1.6 * Math.cos((k * tau) / 8),
            3,
            e.ok ? mint : pink,
          );
      }
      text('ICE', 20, 22, 21, ice, 'left');
      text('SUN', 600, 22, 21, sun, 'right');
      text('Catch', 20, 48, 20, white, 'left');
      text('Pass', 600, 48, 20, white, 'right');
      rect(15, 505, 590, 9, '#343b5b');
      rect(15, 505, (t / v.wave.end) * 590, 9, mint);
      for (let k = 0; k < 5; k++) rect(20 + k * 20, 464, 15, 21, k < v.energy ? mint : '#434963');
      text(v.energy === 5 ? 'READY' : 'FLARE', 63, 445, 20, mint);
      const u = forecast(v);
      if (u) {
        text('NEXT', 557, 445, 20, white);
        const targets = v.wave.units
          .filter((e) => e.when === u.when)
          .map((e) => e.slot)
          .join('+');
        text(targets, 557, 474, 24, u.warm ? sun : ice);
      }
      if (!active) {
        const won = v.over && v.health > 0;
        rect(116, 210, 388, 110, '#0c112df0');
        text(
          v.over
            ? won
              ? v.health === 3
                ? '★ PERFECT'
                : 'ORBIT SAFE'
              : 'WORLD FROZEN'
            : v.time
              ? 'PAUSED'
              : 'SHIELD READY',
          310,
          246,
          31,
          won ? mint : white,
        );
        text(
          v.over ? v.points + ' points' : v.time ? 'Resume to continue' : 'Tap Launch to start',
          310,
          287,
          22,
          ice,
        );
      }
    }
    function update(save = false) {
      const record = s.records[idx()],
        clears = s.records.slice(0, 10).filter(Boolean).length;
      if (save) score(clears, save === 2 ? 1 : 0);
      metrics(
        ['Orbit', s.page === 10 ? 'Bonus' : s.page + 1 + '/10'],
        ['Shield', v.health + '/3'],
        ['Points', v.points],
        ['Best', record ? recordPoints : '–'],
      );
      go.textContent = active ? 'Pause' : v.over ? 'Again' : v.time ? 'Resume' : 'Launch';
      best.disabled = !record || !!film;
      again.textContent = film ? 'Exit replay' : 'Retry';
      speed.textContent = s.slow ? 'Go normal' : 'Practice ×½';
      ccw.disabled = cw.disabled = !!film || v.over;
      flare.disabled = !!film || !active || v.energy < 5;
      say(
        v.wave.name +
          ' · ' +
          (film
            ? 'Record replay. Exit to return to your round.'
            : v.over
              ? v.health
                ? 'Safe! ' + clears + '/10 normal orbits clear.'
                : 'Three impacts. Watch the landing marks beside the shield.'
              : (s.slow ? 'Practice saves separately. ' : '') +
                'Point at the next blue landing mark. Keep the shield away from gold.'),
      );
      draw();
    }
    let recordPoints = 0;

    function load(d) {
      s.page = (s.page + 11 + d) % 11;
      active = false;
      film = null;
      pending = false;
      extra = 0;
      touch = null;
      v = replay(s.page, s.runs[idx()]);
      aim = v.aim;
      recordPoints = replay(s.page, s.records[idx()]).points;
      update(true);
    }
    function reset() {
      if (!film) s.runs[idx()] = '';
      load(0);
    }
    function practice() {
      s.slow = !s.slow;
      load(0);
    }
    function toggle() {
      if (v.over) reset();
      active = !active;
      extra = 0;
      update(!film);
    }
    function boost() {
      if (active && !film && v.energy >= 5) pending = true;
    }
    function turn(n) {
      if (!film && !v.over) {
        aim = (aim + n + 16) % 16;
        draw();
      }
    }
    function watch() {
      if (!s.records[idx()] || film) return;
      film = s.records[idx()];
      v = start(s.page);
      pending = false;
      extra = aim = 0;
      active = true;
      update();
    }
    function step() {
      const key = film ? film[v.time] : encode(aim, pending);
      if (key === undefined) {
        load(0);
        return;
      }
      const n = v.events.length;
      updateFrame(v, key);
      pending = false;
      if (film) {
        aim = v.aim;
        if (v.over) {
          load(0);
          say('Replay complete. Your current orbit is restored.');
          return;
        }
      } else {
        s.runs[idx()] += key;
        if (v.over) {
          active = false;
          if (v.health > 0 && v.points > recordPoints) {
            s.records[idx()] = s.runs[idx()];
            recordPoints = v.points;
          }
        }
      }
      if (v.events.length !== n || v.over || v.time % 15 === 0) update(film ? false : v.over ? 2 : true);
    }
    loop((dt) => {
      if (!active) return;
      extra += dt * (s.slow ? 15 : 30);
      while (extra >= 1 && active) {
        extra--;
        step();
      }
      draw();
    });
    function steer(e) {
      if (film || v.over) return;
      const [x, y] = point(e);
      if (Math.hypot(x - 310, y - 265) < 65) return;
      aim = (16 + Math.round((Math.atan2(x - 310, 265 - y) * 16) / tau)) % 16;
      draw();
    }
    c.onpointerdown = (e) => {
      const [x, y] = point(e);
      if (Math.hypot(x - 310, y - 265) < 65) {
        if (!active) toggle();
        else boost();
        return;
      }
      touch = e.pointerId;
      c.setPointerCapture?.(touch);
      steer(e);
    };
    c.onpointermove = (e) => {
      if (touch !== null && touch === e.pointerId) steer(e);
    };
    c.onpointerup = c.onpointercancel = c.onlostpointercapture = () => (touch = null);
    hotkeys({
      ArrowLeft: () => turn(-1),
      ArrowRight: () => turn(1),
      a: () => turn(-1),
      d: () => turn(1),
      p: toggle,
      x: toggle,
      ' ': boost,
      f: boost,
      r: reset,
      b: watch,
      n: () => load(1),
      v: practice,
    });
    window.addEventListener('blur', () => {
      if (active) toggle();
    });
    for (const [i, log] of s.records.entries()) {
      if (!log) continue;
      const result = replay(i % 11, log);
      if (!result.over || !result.health || result.time !== log.length) s.records[i] = '';
    }
    guide(
      'Launch with X. Tap or drag anywhere around the planet to steer, or nudge with arrows. Catch blue diamonds. Let gold suns pass. Follow landing marks for curving shots. Five good calls charge a flare. Tap the planet or use F to protect every direction briefly. X pauses. V switches to half-speed practice with separate saves. B shows your best replay. Ten normal clears earn the badge. Try the bonus Century survival run.',
    );
    load(0);
  }
  if (typeof module !== 'undefined')
    module.exports = { halo, start, chart, forecast, replay, frame, encode, gap };
  else root.Cabinets.games.halo = halo;
})(globalThis);
