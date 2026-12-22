(function (root) {
  'use strict';
  // Name, swarms, moths, throws, silver requirement. Times are tenths of a second.
  const gardens = [
    ['Fern path', 2, 0, 3, 7],
    ['Duck pond', 3, 1, 4, 10],
    ['Rushes', 3, 2, 4, 11],
    ['Fireweed', 4, 3, 4, 12],
    ['Copse', 4, 4, 4, 13],
    ['Lilac', 4, 5, 4, 14],
    ['Low mist', 5, 6, 5, 16],
    ['Pines', 5, 7, 5, 17],
    ['The creek', 5, 8, 5, 18],
    ['Mulberry', 6, 9, 6, 21],
    ['Green lake', 6, 11, 6, 22],
    ['Nightfall', 6, 12, 6, 23],
  ];
  const sizes = [47, 80, 118],
    delay = [3, 7, 12],
    clamp = (x, a, b) => Math.max(a, Math.min(x, b));
  function swarm(k) {
    const [, groups, moths] = gardens[k];
    return Array.from({ length: groups * 5 + moths }, (_, i) => {
      const moth = i >= groups * 5,
        j = moth ? i : Math.floor(i / 5);
      return {
        moth,
        gold: !moth && i % 5 === 0,
        a: j * 3.73 + k * 2.3,
        b: j * 1.19 - k * 0.75,
        rate: (1 + (j % 3) * 0.14) * (1 + k * 0.032),
        phase: i * 1.8 + k,
      };
    });
  }
  function fly(f, t) {
    const h = t * f.rate * 0.051;
    return [
      350 + 237 * Math.sin(f.a + h) + 59 * Math.sin(f.phase + h * 2.1),
      225 + 109 * Math.cos(f.b + 1.38 * h) + 47 * Math.sin(f.phase + h * 2.4),
    ];
  }
  function tally(bugs, caught, shot) {
    const [at, x, y, net] = shot;
    const hits = [],
      moths = [];
    bugs.forEach((f, i) => {
      if (caught.has(i)) return;
      const [a, b] = fly(f, at + delay[net]);
      if (Math.hypot(a - x, b - y) <= sizes[net]) (f.moth ? moths : hits).push(i);
    });
    const score = moths.length ? 0 : hits.reduce((v, j) => v + (bugs[j].gold ? 2 : 1), 0);
    return { score, hits, moths };
  }
  function begin(k) {
    return { k, bugs: swarm(k), caught: new Set(), score: 0, used: 0, time: 0 };
  }
  function cast(t, shot) {
    const [at, x, y, n] = shot;
    if (
      t.used >= gardens[t.k][3] ||
      at < t.time ||
      at > 300 ||
      x < 0 ||
      x > 700 ||
      y < 50 ||
      y > 400 ||
      !sizes[n]
    )
      return false;
    const v = tally(t.bugs, t.caught, shot);
    if (!v.moths.length) v.hits.forEach((j) => t.caught.add(j));
    t.used++;
    t.time = at + delay[n];
    t.score += v.score;
    t.last = v;
    return true;
  }
  function replay(k, log) {
    const t = begin(k);
    for (const shot of log) cast(t, shot);
    return t;
  }
  function glade(u) {
    const { s, button, metrics, say, score, canvas, hotkeys, guide, loop } = u;
    const { ctx, rect, line, dot, text, c, point } = canvas(
      'Firefly garden. Drag your net to aim. Tap Cast to throw. Pink moths break the catch.',
      700,
      498,
    );
    const ink = '#11172f',
      gold = '#ffcc66',
      mint = '#afff97',
      rose = '#ff7d9e',
      white = '#fff2d9';
    let t,
      x,
      y,
      net,
      clock,
      playing,
      flight,
      trail,
      drag = false;
    const log = () => s.logs[s.page],
      g = () => gardens[s.page];
    const end = () => t.used >= g()[3] || t.time > 300 || t.caught.size === g()[1] * 5;
    const shot = () => [Math.round(clock), x, y, net];
    const netNames = ['Quick', 'Medium', 'Wide'];
    function ring(x, y, r, col, width) {
      ctx.beginPath();
      ctx.arc(x, y, r, 0, 2 * Math.PI);
      ctx.strokeStyle = col;
      ctx.lineWidth = width;
      ctx.stroke();
    }
    function draw() {
      const sky = ctx.createLinearGradient(0, 0, 0, 406);
      sky.addColorStop(0, ['#192044', '#39245c', '#152944'][s.page % 3]);
      sky.addColorStop(1, '#39747d');
      rect(0, 0, 700, 498, sky);
      dot(545, 99, 35, '#ffefcc');
      dot(534, 93, 33, ['#202a4c', '#3a315d', '#1b3450'][s.page % 3]);
      for (let j = 0; j < 46; j++)
        dot((j * 139) % 700, 50 + ((j * 71) % 173), j % 3 === 0 ? 2 : 1, '#ffffff66');
      for (let j = 0; j < 39; j++) {
        const a = j * 19,
          h = 230 + Math.sin(j * 0.53) * 50;
        line(a, h, a, 410, '#14284466', 6);
        dot(a, h, 29, '#14284466');
      }
      rect(0, 346, 700, 57, '#17334a');
      for (let j = 0; j < 22; j++) rect((j * 179) % 700, 350 + ((j * 9) % 50), 33, 3, '#61ccd355');
      for (let j = 0; j < 30; j++) {
        const a = 9 + j * 24;
        line(a, 408, a - 7, 378 + 19 * Math.sin(j), ink, 4);
        line(a, 407, a + 7, 369 + 25 * Math.cos(j), ink, 3);
      }
      const at = clock,
        preview = !flight && !end() && s.forecast;
      if (preview || flight)
        t.bugs.forEach((f, i) => {
          if (t.caught.has(i)) return;
          const p = fly(f, at),
            q = fly(f, flight ? flight[0] + delay[net] : Math.round(at) + delay[net]);
          line(...p, ...q, f.moth ? '#ff8aa380' : '#b2ffc757', 2);
          ring(...q, 6, f.moth ? rose : white, 2);
        });
      t.bugs.forEach((f, i) => {
        if (t.caught.has(i)) return;
        const [a, b] = fly(f, at);
        if (f.moth) {
          const d = 7 + 2 * Math.sin(f.phase + at);
          for (const side of [-1, 1]) {
            dot(a + d * side, b - 4, 8, rose);
            dot(a + d * 0.72 * side, b + 5, 5, '#ee567f');
            dot(a + d * side, b - 4, 3, ink);
          }
          rect(a - 2, b - 9, 4, 18, ink);
        } else {
          const col = f.gold ? gold : mint;
          dot(a, b, 16 + 3 * Math.sin(at * 0.4 + f.phase), col + '29');
          dot(a, b, f.gold ? 10 : 7, col);
          dot(a, b, 3, white);
          if (f.gold) {
            line(a - 14, b, a + 14, b, white, 2);
            line(a, b - 14, a, b + 14, white, 2);
          }
        }
      });
      const r = sizes[net] * (flight ? 1 + 0.45 * (1 - (clock - flight[0]) / delay[net]) : 1);
      if (!end()) {
        dot(x, y, r, '#ffffff0e');
        ring(x, y, r, ink, 6);
        ring(x, y, r, flight ? gold : white, 3);
        line(x - 10, y, x + 10, y, white, 2);
        line(x, y - 10, x, y + 10, white, 2);
      }
      if (trail > 0 && t.last) {
        const col = t.last.moths.length ? rose : mint;
        ring(x, y, r + 18 * (1 - trail), col, 4);
        text(t.last.moths.length ? 'MOTH!' : '+' + t.last.score, x, clamp(y - 30, 80, 374), 30, col);
      }
      rect(0, 0, 700, 50, ink);
      rect(0, 402, 700, 96, ink);
      text(g()[0], 14, 25, 24, white, 'left');
      text(
        end() ? 'Finished' : flight ? 'Casting' : playing ? 'In motion' : 'Paused',
        363,
        25,
        22,
        gold,
      );
      text(((300 - Math.min(at, 300)) / 10).toFixed(1) + 's', 680, 25, 24, white, 'right');
      netNames.forEach((v, i) => {
        rect(8 + i * 232, 413, 220, 76, i === net ? gold : '#303858');
        text(i + 1 + ' ' + v, 118 + i * 232, 435, 24, i === net ? ink : white);
        text(delay[i] / 10 + 's delay', 118 + i * 232, 468, 21, i === net ? ink : white);
      });
    }
    function update(msg, action = 0) {
      const target = g()[4],
        complete = t.score >= target;
      s.best[s.page] = Math.max(s.best[s.page], t.score);
      metrics(
        ['Garden', s.page + 1 + '/12'],
        ['Glow', t.score + '/' + target],
        ['Throws', g()[3] - t.used],
        ['Best', s.best[s.page]],
      );
      run.textContent = playing ? 'Pause' : 'Play';
      assist.textContent = s.forecast ? 'Hide paths' : 'Show paths';
      run.disabled = !!flight || end() || clock >= 300;
      fire.disabled = step.disabled = !!flight || end();
      say(
        msg ||
          (end()
            ? t.caught.size === g()[1] * 5
              ? 'Perfect night! Every light is yours.'
              : complete
                ? 'Garden lit! Try a perfect catch or visit the next garden.'
                : 'Too few lights. Undo a throw and watch the landing circles.'
            : complete
              ? 'Garden lit! Catch the rest for a perfect night.'
              : s.forecast
                ? 'Aim with a tap or drag. Hollow circles show where the bugs will be when the net lands.'
                : 'Time your cast to catch green and gold fireflies. Avoid pink moths.'),
      );
      score(s.best.filter((v, i) => v >= gardens[i][4]).length, action);
      draw();
    }
    function start() {
      t = replay(s.page, log());
      clock = t.time;
      flight = null;
      playing = drag = false;
      trail = 0;
      [, x, y, net] = log().at(-1) || [0, 350, 225, 1];
      update();
    }
    function toggle() {
      if (flight || end() || clock >= 300) return;
      playing = !playing;
      update(
        playing
          ? 'Cast while they move, or pause and line up a catch.'
          : 'Time stopped. Step through the next tenth of a second.',
      );
    }
    function nudge(d) {
      if (flight || end()) return;
      playing = false;
      clock = clamp(Math.round(clock) + d, t.time, 300);
      update();
    }
    function launch() {
      if (flight || end()) return;
      playing = false;
      trail = 0;
      flight = shot();
      clock = flight[0];
      update('Net in the air…');
    }
    function aim(a, b) {
      if (!flight && !end()) {
        trail = 0;
        x = clamp(Math.round(a), 0, 700);
        y = clamp(Math.round(b), 50, 400);
        draw();
      }
    }
    function choose(i) {
      if (!flight && !end()) {
        net = i;
        trail = 0;
        draw();
      }
    }
    function undo() {
      const prev = flight || log().pop();
      start();
      if (prev) {
        [clock, x, y, net] = prev;
        update('Rewound to just before the cast. Adjust the net or change the timing.');
      }
    }
    const page = (d) => () => {
      s.page = (s.page + d + 12) % 12;
      start();
    };
    const fire = button('Cast', launch),
      run = button('Play', toggle);
    button('−0.1s', () => nudge(-1));
    const step = button('+0.1s', () => nudge(1));
    const assist = button('Hide paths', () => {
      s.forecast = !s.forecast;
      update(
        s.forecast
          ? 'Rings mark landing positions.'
          : 'Follow the glowing paths by eye. Gold lights are worth two.',
      );
    });
    button('Undo', undo);
    button('Retry', () => {
      s.logs[s.page] = [];
      start();
    });
    button('Previous', page(-1));
    button('Next garden', page(1));
    c.onpointerdown = (e) => {
      const [a, b] = point(e);
      if (b >= 403) return choose(Math.min(2, Math.floor(a / 233)));
      c.setPointerCapture?.(e.pointerId);
      drag = true;
      aim(a, b);
    };
    c.onpointermove = (e) => {
      if (drag) aim(...point(e));
    };
    c.onpointerup = c.onpointercancel = () => (drag = false);
    hotkeys({
      ArrowUp: () => aim(x, y - 10),
      ArrowDown: () => aim(x, y + 10),
      ArrowLeft: () => aim(x - 10, y),
      ArrowRight: () => aim(x + 10, y),
      1: () => choose(0),
      2: () => choose(1),
      3: () => choose(2),
      f: toggle,
      x: launch,
      ',': () => nudge(-1),
      '.': () => nudge(1),
      z: undo,
      n: page(1),
      p: page(-1),
    });
    loop((dt) => {
      if (playing) {
        clock = Math.min(300, clock + dt * 10);
        if (clock >= 300) {
          playing = false;
          return update('Final moment! Make your last cast.');
        }
      } else if (flight) {
        clock += dt * 10;
        if (clock >= flight[0] + delay[net]) {
          const current = flight;
          flight = null;
          if (cast(t, current)) log().push(current);
          clock = t.time;
          trail = 1;
          return update(
            !end() && t.last.moths.length
              ? 'A moth slipped in. The whole catch escaped.'
              : !end() && !t.last.score
                ? 'Empty net. Use the hollow circles to judge the landing.'
                : '',
            1,
          );
        }
      } else if (trail > 0) trail = Math.max(0, trail - dt * 1.6);
      else return;
      draw();
    });
    guide(
      'Reach the glow target in 30 seconds. Drag or use arrows to aim. 1–3 change net size and flight time. X casts, F plays or pauses. Comma and period step through time. Gold fireflies count twice. One pink moth spoils a throw. Z undoes a cast, N/P switch gardens.',
    );
    start();
  }
  if (typeof module !== 'undefined')
    module.exports = { glade, swarm, gardens, fly, tally, cast, begin, replay, delay };
  else root.Cabinets.games.glade = glade;
})(globalThis);
