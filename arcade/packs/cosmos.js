(function (root) {
  'use strict';
  const ages = [
    ['Particle', 1, 'Capture the first speck. Point the stream at the center.'],
    ['Atom', 2, 'A cloud of atoms is starting to form.'],
    ['Nebula', 3, 'Dust is gathering. Gravity is getting stronger.'],
    ['Star', 4, 'Feed the star without touching the orbiting debris.'],
    ['Star cluster', 5, 'Two bands of debris guard the cluster.'],
    ['Galaxy', 6, 'Bright arms form around a dense center.'],
    ['Blue planet', 1, 'Launch a seed into the green band. Keep it there for a full orbit.'],
    ['Life', 0, 'A single cell opens to the first sunrise.'],
  ];
  const colors = [
    '#ffe998',
    '#72e9e8',
    '#f199c6',
    '#ffb85e',
    '#d1afff',
    '#86c7ff',
    '#86f5be',
    '#cdff7f',
  ];
  const TAU = 2 * Math.PI,
    step = 1 / 120;
  const radius = (s) => [12, 19, 22, 29, 34, 37, 31, 38][s.age];
  const gravity = (s) => [50000, 88000, 140000, 220000, 320000, 470000, 980000, 980000][s.age];
  const side = (s) => (s.age < 1 || s.age > 5 ? 0 : (s.dust + s.age) % 2 ? -1 : 1);
  function seed(s) {
    // Position and velocity in a plane centered on the core.
    const direction = (s.angle * Math.PI) / 180;
    const speed = s.thrust;
    return {
      x: -165,
      y: 0,
      vx: speed * Math.cos(direction),
      vy: speed * Math.sin(direction),
      time: 0,
      sweep: 0,
      trail: [],
      result: '',
    };
  }
  function debris(s, t) {
    const n = s.age === 3 ? 1 : s.age === 4 || s.age === 5 ? 2 : 0;
    return Array.from({ length: n }, (_, i) => {
      const a = t * (i ? -0.83 : 1.32) + i * 2 + s.dust * 0.75 + s.age * 0.5,
        r = i ? 125 : 82;
      return { x: r * Math.cos(a), y: r * Math.sin(a), r: 11 + 2 * i };
    });
  }
  function tick(s, b, dt = step) {
    if (b.result) return b.result;
    const r = Math.hypot(b.x, b.y),
      acc = -gravity(s) / (r * r * r),
      x = b.x,
      y = b.y;
    b.vx += x * acc * dt;
    b.vy += y * acc * dt;
    b.x += b.vx * dt;
    b.y += b.vy * dt;
    b.time += dt;
    const d = Math.hypot(b.x, b.y);
    if (d <= radius(s) + 5)
      b.result =
        s.age === 6 ? 'impact' : side(s) && b.y * side(s) < radius(s) * 0.22 ? 'shield' : 'caught';
    else if (d > 236 || b.time > 24) b.result = 'lost';
    else if (debris(s, b.time).some((o) => Math.hypot(b.x - o.x, b.y - o.y) < o.r + 5))
      b.result = 'debris';
    else if (s.age === 6) {
      b.sweep =
        d >= 116 && d <= 184 ? b.sweep + Math.abs(Math.atan2(x * b.y - y * b.x, x * b.x + y * b.y)) : 0;
      if (b.sweep >= TAU) b.result = 'orbit';
    }
    return b.result;
  }
  function run(s, max = 24) {
    const b = seed(s);
    while (!b.result && b.time < max) {
      tick(s, b);
      if (b.trail.length === 0 || Math.hypot(b.x - b.trail.at(-1)[0], b.y - b.trail.at(-1)[1]) >= 7)
        b.trail.push([b.x, b.y]);
    }
    return b;
  }
  function complete(s, outcome) {
    if (s.age === 7) return false;
    s.shots++;
    if (outcome !== (s.age === 6 ? 'orbit' : 'caught')) return false;
    s.dust++;
    if (s.dust >= ages[s.age][1]) {
      s.dust = 0;
      s.age++;
      s.angle = s.age === 6 ? -40 : [0, 20, -22, 25, -20, 32, 0, 0][s.age];
      s.thrust = [95, 90, 100, 125, 110, 100, 100, 80][s.age];
    }
    return true;
  }
  const advice = [
    'Tilt toward 0° for a direct hit.',
    'Aim a little closer to 0°.',
    'A slower launch bends more.',
    'Change speed to slip past the moving rock.',
    'Try 0° and vary speed. Check where the dots end.',
    'A near miss can swing around for a second pass.',
    'Launch straight up at −90° with a speed close to 75.',
    'Life has a foothold.',
  ];
  function cosmos(u) {
    const { s, button, metrics, say, guide, score, loop, hotkeys, canvas } = u;
    const { rect, line, dot, text, bg, c, point } = canvas(
      'Aim a particle from the left launcher at the central gravity well. A dotted trail predicts the flight.',
      760,
      470,
    );
    let body = null,
      forecast = null,
      launched = 0,
      flash = 0,
      slower = false,
      stageTime = 0;
    const gold = '#ffdc8b',
      white = '#fff3e1',
      dark = '#131832',
      cx = 239,
      cy = 235;
    function adjust(a, t) {
      if (body || s.age === 7) return;
      s.angle = Math.max(-110, Math.min(110, s.angle + a));
      s.thrust = Math.max(40, Math.min(185, s.thrust + t));
      update();
    }
    const fine = button('Fine · off', () => {
      slower = !slower;
      fine.textContent = slower ? 'Fine · on' : 'Fine · off';
      fine.setAttribute('aria-pressed', slower);
    });
    const aim = [
      button('↖ Angle', () => adjust(slower ? -1 : -5, 0)),
      button('↙ Angle', () => adjust(slower ? 1 : 5, 0)),
      button('− Speed', () => adjust(0, slower ? -1 : -5)),
      button('+ Speed', () => adjust(0, slower ? 1 : 5)),
    ];
    const launch = button('Launch · Space', () => {
      if (s.age === 7) return;
      if (body) {
        body = null;
        update();
        say('Flight recalled. Adjust your aim and try again.');
        return;
      }
      body = seed(s);
      launched = performance.now();
      update();
      say(s.age === 6 ? 'Watch the orbit meter. Leaving the band resets it.' : 'Particle in flight.');
    });
    const help = button('Hint', () => {
      if (!side(s)) return say(advice[s.age]);
      for (let a = 5; a <= 60; a += 5)
        for (let speed = 80; speed <= 185; speed += 5) {
          if (run({ ...s, angle: a * side(s), thrust: speed }).result === 'caught')
            return say(
              'Try ' + a * side(s) + '° at speed ' + speed + '. Hit the gold edge of the core.',
            );
        }
      say(advice[s.age]);
    });
    const restart = button('New universe', () => {
      if (s.age !== 7) return;
      s.age = s.dust = s.shots = s.angle = 0;
      s.thrust = 95;
      stageTime = 0;
      update();
      say(ages[0][2]);
    });
    function update() {
      metrics(
        ['Age', ages[s.age][0]],
        ['Angle', s.angle + '°'],
        ['Speed', s.thrust],
        ['Shots', s.shots],
      );
      for (const b of [...aim, fine]) b.disabled = !!body || s.age === 7;
      launch.disabled = s.age === 7;
      launch.textContent = body ? 'Recall' : 'Launch · Space';
      restart.hidden = s.age !== 7;
      if (!body && s.age < 7) forecast = run(s, s.age === 6 ? 5 : 4);
      score(s.age);
    }
    c.onpointerdown = (e) => {
      const [x, y] = point(e);
      if (x > 470 || body || s.age === 7) return;
      const dx = x - (cx - 165),
        dy = y - cy;
      const angle = Math.round((Math.atan2(dy, dx) * 180) / Math.PI),
        speed = Math.round(Math.hypot(dx, dy) * 0.72);
      adjust(angle - s.angle, speed - s.thrust);
    };
    hotkeys({
      ArrowUp: () => aim[0].click(),
      ArrowDown: () => aim[1].click(),
      ArrowLeft: () => aim[2].click(),
      ArrowRight: () => aim[3].click(),
      ' ': () => launch.click(),
    });
    function finish() {
      const last = s.age,
        result = body.result;
      body = null;
      const ok = complete(s, result);
      flash = 1;
      if (ok) {
        if (last !== s.age) stageTime = 0;
        say(
          last !== s.age
            ? ages[s.age][2]
            : 'Captured! ' + (ages[s.age][1] - s.dust) + ' more for ' + ages[s.age + 1][0] + '.',
        );
      } else
        say(
          {
            shield: 'Wrong side. Aim for the gold edge of the core.',
            impact: 'Too close. Launch more sideways to avoid hitting the planet.',
            lost: 'Escaped. Lower speed or point toward the center.',
            debris: 'Debris collision. Vary the speed to arrive at a different time.',
          }[result],
        );
      update();
    }
    function draw(t) {
      bg('#0d1027');
      const accent = colors[s.age],
        r = radius(s),
        time = body?.time || 0;
      if (s.age === 6) {
        dot(cx, cy, 184, '#6fffba37');
        dot(cx, cy, 116, '#0d1027');
      }
      for (const rock of debris(s, time)) {
        const orbit = Math.hypot(rock.x, rock.y);
        for (let a = 0; a < TAU; a += 0.08)
          dot(cx + Math.cos(a) * orbit, cy + Math.sin(a) * orbit, 1, '#b8bde85e');
        dot(cx + rock.x, cy + rock.y, rock.r, '#b26369');
        dot(cx + rock.x - 3, cy + rock.y - 3, rock.r * 0.43, '#7b4250');
      }
      if (s.age < 7 && !body)
        for (const [x, y] of forecast.trail) {
          if (x + cx < 474) dot(cx + x, cy + y, 1.9, '#fff5dc9e');
        }
      for (let i = 5; i >= 1; i--) dot(cx, cy, r + 6 * i + flash * 10, accent + '14');
      if (s.age === 5 || s.age === 4) {
        for (let i = 0; i < 260; i++) {
          const a = i * 0.087 + ((i % 3) * TAU) / 3 + t * 0.2,
            q = 10 + (i % 112) * 0.9;
          dot(
            cx + q * Math.sin(a),
            cy + q * 0.6 * Math.cos(a),
            i % 7 === 0 ? 2.5 : 1.4,
            i % 3 === 0 ? white : accent + '9d',
          );
        }
      }
      if (s.age === 1 || s.age === 2)
        for (let j = 0; j < 3; j++)
          for (let i = 0; i < 60; i++) {
            const x = 60 * Math.sin(i * 0.105 + t),
              y = 16 * Math.cos(i * 0.105 + t),
              a = (j * TAU) / 3;
            dot(
              cx + x * Math.cos(a) - y * Math.sin(a),
              cy + x * Math.sin(a) + y * Math.cos(a),
              i === 1 ? 5 : 1.2,
              accent,
            );
          }
      if (s.age === 3)
        for (let i = 0; i < 24; i++)
          dot(
            cx + Math.sin((i * TAU) / 24) * (r + 3),
            cy + Math.cos((i * TAU) / 24) * (r + 3),
            6 + 3 * Math.sin(i + t * 4),
            accent,
          );
      dot(cx, cy, r, s.age >= 6 ? '#449de1' : accent);
      dot(cx - 5, cy - 6, r * 0.59, s.age >= 6 ? '#55d69e' : white);
      if (side(s)) {
        for (let a = 0.22; a < Math.PI - 0.22; a += 0.05)
          dot(cx + (r + 4) * Math.cos(a), cy + side(s) * (r + 4) * Math.sin(a), 3, gold);
        text(side(s) < 0 ? 'HIT UPPER ARC' : 'HIT LOWER ARC', cx, 438, 21, gold);
      }
      if (s.age >= 6) {
        dot(cx + 14, cy + 8, 12, '#4fd391');
        dot(cx + 4, cy + 16, 9, '#4fd391');
        if (s.age === 7)
          for (let i = 0; i < 28; i++) {
            const a = i * 2.4 + t * 0.2,
              d = Math.min(1, stageTime * 0.33) * (56 + i * 4.2);
            const x = cx + d * Math.cos(a),
              y = cy + d * Math.sin(a);
            dot(x, y, 6 + (i % 5), accent + '68');
            dot(x + 2, y, 3, accent);
          }
      }
      if (s.age < 7) {
        const a = (s.angle * Math.PI) / 180,
          x = cx - 165;
        line(x - Math.cos(a) * 30, cy - Math.sin(a) * 30, x, cy, accent, 16);
        dot(x, cy, 9, gold);
      }
      if (body) {
        body.trail.forEach(([x, y], i) =>
          dot(cx + x, cy + y, 1 + (4 * i) / body.trail.length, gold + '9b'),
        );
        dot(cx + body.x, cy + body.y, 7, white);
      }
      rect(480, 0, 280, 470, dark);
      text('POCKET UNIVERSE', 620, 34, 21, gold);
      for (let i = 0; i < 8; i++) {
        const y = 78 + i * 39;
        if (i === s.age) rect(493, y - 17, 254, 34, accent + '26');
        dot(514, y, 8, i <= s.age ? colors[i] : '#464968');
        text(ages[i][0], 535, y, 20, i === s.age ? white : i < s.age ? colors[i] : '#838ba2', 'left');
        if (i < s.age) text('✓', 723, y, 20, colors[i]);
      }
      const progress =
        s.age === 6 ? (body?.sweep || 0) / TAU : s.age === 7 ? 1 : s.dust / ages[s.age][1];
      rect(504, 398, 232, 10, '#393d62');
      rect(504, 398, 232 * progress, 10, accent);
      text(
        s.age === 7
          ? 'LIFE FOUND'
          : s.age === 6
            ? 'ORBIT ' + Math.floor(progress * 100) + '%'
            : s.dust + ' / ' + ages[s.age][1] + ' CAPTURES',
        620,
        435,
        20,
        accent,
      );
    }
    guide(
      'Aim from the gold launcher with a tap or the arrows. The dots predict your first few seconds. Hit the gold edge of the core and dodge orbiting rocks. The open side switches after each capture. Higher speed bends the path less. At the blue planet, keep a seed inside the green band for one full orbit. Fine mode changes angle or speed by one. Recall a bad launch to retry. This is a miniature fictional universe.',
    );
    update();
    say(ages[s.age][2]);
    loop((dt, t) => {
      stageTime += dt;
      flash = Math.max(0, flash - dt * 2);
      if (body) {
        const target = Math.min(25, (t - launched) * 0.0024);
        while (body && body.time + step <= target) {
          tick(s, body);
          if (body.result) finish();
          else if (Math.round(body.time / step) % 4 === 0) {
            body.trail.push([body.x, body.y]);
            if (body.trail.length > 40) body.trail.shift();
          }
        }
      }
      draw(t / 1000);
    });
  }
  if (typeof module !== 'undefined')
    module.exports = { cosmos, seed, run, tick, complete, debris, ages };
  else root.Cabinets.games.cosmos = cosmos;
})(globalThis);
