(function (root) {
  'use strict';
  const base = 388,
    centers = [210, 310, 410, 510, 610],
    powers = [148, 225, 302];
  const start = () => ({ center: 2, side: -1, power: 1, round: 0, stars: 0 });
  function flight(r, code) {
    const center = code % 5,
      lean = Math.floor(code / 5) - 3;
    const x0 = centers[r.center] + r.side * 120;
    const x1 = x0 + lean * (44 + 8 * r.power);
    const reach = (x1 - centers[center]) * r.side;
    const power = reach < 73 ? 0 : reach < 120 ? 1 : 2;
    const peak = powers[r.power];
    return { center, lean, x0, x1, reach, power, peak };
  }
  function spot(v, t) {
    return [v.x0 + (v.x1 - v.x0) * t, base - 4 * v.peak * t * (1 - t)];
  }
  function assess(f, r, code) {
    if (r.round >= f.acts.length || !Number.isInteger(code) || code < 0 || code >= 35) return null;
    const v = flight(r, code),
      props = f.acts[r.round];
    const found = props.map(() => false);
    for (let j = 0; j <= 100; j++) {
      const [x, y] = spot(v, j / 100);
      props.forEach(([a, b], i) => {
        if ((x - a) ** 2 + (y - b) ** 2 <= 24 ** 2) found[i] = true;
      });
    }
    const catchable = v.reach >= 35 && v.reach <= 158;
    const hit = found.slice(2).some(Boolean);
    const stars = Number(found[0]) + Number(found[1]);
    return { ...v, found, catchable, hit, stars, ok: catchable && !hit };
  }
  function move(f, r, code) {
    const v = assess(f, r, code);
    if (!v?.ok) return null;
    return {
      center: v.center,
      side: -r.side,
      power: v.power,
      round: r.round + 1,
      stars: r.stars + v.stars,
    };
  }
  function replay(f, log) {
    let r = start();
    for (const code of log) {
      const v = move(f, r, code);
      if (!v) break;
      r = v;
    }
    return r;
  }
  function solve(f, initial = start()) {
    const memo = new Map();
    function go(r) {
      if (r.round === f.acts.length) return { gain: 0, path: [] };
      const key = [r.round, r.power, r.center].join();
      if (memo.has(key)) return memo.get(key);
      let best = null;
      for (let i = 0; i < 35; i++) {
        const v = move(f, r, i);
        if (!v) continue;
        const rest = go(v);
        if (!rest) continue;
        const gain = v.stars - r.stars + rest.gain;
        if (!best || gain > best.gain) best = { gain, path: [i, ...rest.path] };
        if (gain === 2 * (f.acts.length - r.round)) break;
      }
      memo.set(key, best);
      return best;
    }
    return go(initial);
  }
  const tents = [
    [
      'First flight',
      [
        [301, 239],
        [321, 172],
      ],
      [
        [554, 301],
        [614, 252],
      ],
      [
        [376, 168],
        [353, 103],
      ],
      [
        [557, 261],
        [624, 172],
      ],
    ],
    [
      'Pink lemonade',
      [
        [254, 229],
        [190, 181],
      ],
      [
        [339, 255],
        [362, 176],
      ],
      [
        [212, 304],
        [278, 257],
      ],
      [
        [539, 255],
        [563, 178],
      ],
    ],
    [
      'Fire hoops',
      [
        [269, 244],
        [219, 192],
      ],
      [
        [461, 218],
        [538, 98],
        [329, 226],
      ],
      [
        [353, 224],
        [290, 181],
        [469, 224],
      ],
      [
        [418, 229],
        [398, 176],
      ],
    ],
    [
      'Tiny dancer',
      [
        [299, 255],
        [321, 172],
      ],
      [
        [509, 280],
        [472, 255],
        [575, 240],
      ],
      [
        [212, 210],
        [266, 106],
        [129, 86],
      ],
      [
        [555, 224],
        [597, 181],
      ],
      [
        [401, 210],
        [427, 103],
        [269, 121],
      ],
    ],
    [
      'Sunbeam',
      [
        [302, 224],
        [326, 195],
      ],
      [
        [501, 286],
        [446, 252],
      ],
      [
        [178, 229],
        [156, 186],
        [92, 178],
      ],
      [
        [352, 304],
        [412, 249],
        [283, 241],
      ],
      [
        [219, 168],
        [269, 117],
        [146, 156],
      ],
    ],
    [
      'Jubilee',
      [
        [326, 229],
        [390, 181],
      ],
      [
        [606, 301],
        [539, 261],
        [691, 241],
      ],
      [
        [326, 229],
        [396, 192],
        [171, 224],
      ],
      [
        [651, 280],
        [682, 245],
        [559, 297],
      ],
      [
        [501, 239],
        [522, 174],
        [361, 261],
      ],
    ],
    [
      'Matinee',
      [
        [270, 249],
        [223, 181],
      ],
      [
        [459, 168],
        [508, 113],
        [430, 86],
      ],
      [
        [368, 304],
        [303, 255],
      ],
      [
        [564, 202],
        [651, 121],
      ],
      [
        [479, 239],
        [458, 176],
        [522, 176],
      ],
      [
        [620, 286],
        [601, 253],
        [539, 261],
      ],
    ],
    [
      'Night bloom',
      [
        [280, 244],
        [259, 172],
      ],
      [
        [449, 286],
        [482, 245],
        [370, 259],
      ],
      [
        [271, 255],
        [224, 178],
        [290, 164],
      ],
      [
        [464, 202],
        [538, 98],
        [335, 87],
        [398, 87],
      ],
      [
        [380, 249],
        [357, 178],
        [439, 164],
      ],
      [
        [521, 293],
        [503, 249],
      ],
    ],
    [
      'Thunder roll',
      [
        [310, 249],
        [358, 183],
      ],
      [
        [639, 261],
        [665, 192],
        [590, 224],
      ],
      [
        [461, 286],
        [407, 250],
      ],
      [
        [587, 168],
        [509, 121],
        [630, 90],
      ],
      [
        [299, 290],
        [316, 246],
        [228, 241],
      ],
      [
        [550, 249],
        [598, 183],
        [530, 163],
        [492, 211],
      ],
    ],
    [
      'Parade',
      [
        [300, 244],
        [321, 172],
      ],
      [
        [522, 301],
        [504, 246],
        [626, 271],
      ],
      [
        [300, 244],
        [324, 186],
        [401, 203],
        [200, 169],
      ],
      [
        [523, 304],
        [501, 255],
        [640, 304],
      ],
      [
        [311, 244],
        [359, 186],
      ],
      [
        [639, 261],
        [666, 195],
        [594, 195],
        [742, 207],
      ],
      [
        [460, 283],
        [402, 257],
      ],
    ],
    [
      'Starlight',
      [
        [324, 234],
        [393, 186],
      ],
      [
        [608, 304],
        [546, 252],
        [722, 264],
      ],
      [
        [260, 249],
        [184, 192],
        [290, 166],
        [412, 234],
      ],
      [
        [319, 234],
        [299, 170],
        [364, 183],
      ],
      [
        [119, 286],
        [173, 250],
      ],
      [
        [402, 255],
        [325, 189],
        [459, 166],
      ],
      [
        [112, 304],
        [180, 259],
        [61, 255],
      ],
    ],
    [
      'Curtain call',
      [
        [254, 229],
        [187, 186],
      ],
      [
        [320, 249],
        [298, 174],
        [410, 163],
      ],
      [
        [107, 297],
        [143, 246],
      ],
      [
        [420, 218],
        [393, 103],
        [527, 202],
        [467, 103],
      ],
      [
        [161, 286],
        [100, 259],
        [224, 283],
      ],
      [
        [362, 210],
        [436, 96],
        [281, 210],
        [262, 92],
      ],
      [
        [315, 224],
        [356, 178],
        [176, 211],
        [290, 164],
      ],
    ],
  ].map(([name, ...acts]) => ({ name, acts }));
  const height = ['Low', 'Mid', 'High'];
  function teeter(u) {
    const { s, canvas, score, metrics, hotkeys, button, say, guide, loop } = u;
    const { c, point, rect, line, dot, text, ctx } = canvas(
      'Two acrobats and a sliding seesaw',
      820,
      564,
    );
    const ink = '#1c1733',
      cream = '#fff7dc',
      rose = '#ff6583',
      blue = '#6de4ff',
      mint = '#86f2bd',
      gold = '#ffdb71';
    const log = () => s.logs[s.page],
      record = () => s.best[s.page];
    let f,
      r,
      v,
      preview = false,
      elapsed = 0,
      launched = 0,
      flying = false,
      review = -1,
      notice = '',
      drag = false;
    const choice = () => s.plans[s.page];
    function actor(x, y, tint, t) {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(t * 2 * Math.PI * r.side);
      line(-8, -2, -19, -15, tint, 6);
      line(8, -2, 19, -15, tint, 6);
      line(-4, 5, -12, 18, cream, 6);
      line(4, 5, 12, 18, cream, 6);
      dot(0, 0, 12, tint);
      dot(0, -17, 11, cream);
      dot(4, -18, 2, ink);
      rect(-13, -27, 26, 5, tint);
      rect(-7, -35, 14, 10, tint);
      ctx.restore();
    }
    function prop(x, y, fire, col) {
      if (fire) {
        dot(x, y, 18, rose);
        line(x - 8, y - 8, x + 8, y + 8, ink, 6);
        line(x + 8, y - 8, x - 8, y + 8, ink, 6);
      } else
        for (let i = 0; i < 5; i++) {
          const a = (i * 2 * Math.PI) / 5 - Math.PI / 2;
          line(x, y, x + 14 * Math.cos(a), y + 14 * Math.sin(a), col, 7);
        }
    }
    function draw() {
      const { round, side } = r;
      const time = flying ? Math.min(1, elapsed / (0.82 + r.power * 0.19)) : 0;
      rect(0, 0, 820, 564, ink);
      for (let i = 0; i < 11; i++) {
        const x = 40 + i * 74;
        dot(x, 52, 38, i % 2 ? '#8d3250' : '#632842');
        line(x, 88, x, 349, '#34203b', 4);
        for (let j = 0; j < 3; j++) dot(x + 10 + j * 22, 318 + 10 * Math.sin(i + j * 7), 7, '#48344e');
      }
      rect(0, 0, 820, 57, '#29172e');
      text(f.name, 18, 29, 29, cream, 'left');
      text(
        review >= 0 ? 'REPLAY' : preview ? 'NEXT LEAP' : side === -1 ? 'ROSE' : 'SKY',
        793,
        29,
        27,
        side === -1 ? rose : blue,
        'right',
      );
      if (!v) {
        text('BRAVO!', 410, 154, 68, gold);
        text(r.stars + ' / ' + 2 * round + ' stars', 410, 226, 36, cream);
        text(
          r.stars === 2 * round ? 'Perfect show' : 'Undo to improve your routine',
          410,
          286,
          27,
          mint,
        );
        return;
      }
      const a = preview && v.ok ? move(f, r, choice()) : r;
      const props = f.acts[a.round];
      const q = preview ? flight(a, 15 + a.center) : v;
      const cx = preview
        ? centers[a.center]
        : centers[r.center] + (centers[v.center] - centers[r.center]) * (flying ? time : 1);
      const reach = preview ? a.side : side;

      if (preview) {
        line(45, base - q.peak, 775, base - q.peak, blue, 2);
        text(height[a.power] + ' apex', 410, base - q.peak - 18, 23, blue);
      } else {
        for (let j = 0; j <= 40; j++) {
          const [x, y] = spot(v, j / 40);
          dot(x, y, 3, j / 40 <= time ? cream : '#ffffff77');
        }
      }
      props.forEach(([x, y], i) => prop(x, y, i > 1, preview || v.found[i] ? gold : '#c28b59'));
      for (let j = 0; j < 5; j++) {
        const x = centers[j];
        dot(x, 522, 31, j === q.center ? gold : '#463351');
        text(j + 1, x, 524, 33, j === q.center ? ink : cream);
      }
      line(20, 458, 800, 458, cream, 3);
      line(cx - 28, 456, cx, 417, gold, 9);
      line(cx + 28, 456, cx, 417, gold, 9);
      line(cx - 158, 418 + reach * 11, cx + 158, 418 - reach * 11, cream, 10);
      for (const [start, end, col] of [
        [35, 73, blue],
        [73, 120, mint],
        [120, 158, gold],
      ])
        line(cx + start * reach, 418 - start * 0.07, cx + end * reach, 418 - end * 0.07, col, 14);
      actor(cx - reach * 120, 405, reach === -1 ? blue : rose, 0);
      if (preview) actor(q.x0, base, reach === -1 ? rose : blue, 0);
      else {
        dot(v.x1, 398, 8, v.ok ? mint : rose);
        const [x, y] = spot(v, time);
        // Show the launch position even when the proposed landing moves the whole plank.
        if (!flying && v.center !== r.center) {
          line(x - 27, y + 22, x + 27, y + 22, cream, 4);
          text('START', x, y + 49, 21, cream);
        }
        actor(x, y, side === -1 ? rose : blue, time);
      }
      text('PLANK', 87, 522, 28, cream);
      text('1 – 5', 727, 522, 27, gold);
    }
    function show(actions = 0) {
      const past = review >= 0;
      r = replay(f, past ? record().slice(0, review) : log());
      v = assess(f, r, past ? record()[review] : choice());
      if (!v && !past && (!record().length || r.stars > replay(f, record()).stars))
        s.best[s.page] = log().slice();
      const best = replay(f, record()).stars,
        total = tents.reduce((sum, field, j) => sum + replay(field, s.best[j]).stars, 0);
      metrics(
        ['Show', s.page + 1 + '/12'],
        ['Leap', Math.min(f.acts.length, r.round + 1) + '/' + f.acts.length],
        ['Stars', r.stars + '/' + 2 * f.acts.length],
        ['Best', best],
      );
      const locked = flying || past || !v;
      minus.disabled = locked || preview || v.lean === -3;
      plus.disabled = locked || preview || v.lean === 3;
      left.disabled = locked || preview || v.center === 0;
      right.disabled = locked || preview || v.center === 4;
      jump.disabled = locked || preview;
      peek.disabled = locked || !v.ok || r.round + 1 === f.acts.length;
      peek.textContent = preview ? 'Back to leap' : 'Look ahead';
      undo.disabled = reset.disabled = past || flying || !log().length;
      hint.disabled = locked || preview;
      watch.disabled = flying || !record().length;
      watch.textContent = past ? 'Return' : 'Best show';
      back.hidden = forward.hidden = !past;
      back.disabled = review <= 0;
      forward.disabled = !past || !v;
      skip.disabled = !flying;
      let msg = !v
        ? 'Show complete. N takes you to the next tent.'
        : preview
          ? 'Your partner will start from this side. Match the next stars to the height of the arc.'
          : v.hit
            ? 'Red firework on the flight path. Change the lean.'
            : !v.catchable
              ? 'Move the striped half of the plank under the landing dot.'
              : v.stars + ' of 2 stars · ' + height[v.power] + ' launch for your partner.';
      if (v)
        msg = 'Lean ' + (v.lean > 0 ? '+' : '') + v.lean + ' · Plank ' + (v.center + 1) + ' · ' + msg;
      if (past) msg = 'Best show · ' + review + ' of ' + record().length + ' leaps. Step with ← →.';
      say(notice || msg);
      c.setAttribute('aria-label', msg);
      draw();
      score(total, actions);
    }
    function adjust(lean, where) {
      if (flying || review >= 0 || !v || preview) return;
      s.plans[s.page] = Math.max(0, Math.min(6, lean + 3)) * 5 + Math.max(0, Math.min(4, where));
      notice = '';
      show();
    }
    const minus = button('Lean −', () => adjust(v.lean - 1, v.center)),
      plus = button('Lean +', () => adjust(v.lean + 1, v.center));
    const left = button('Plank ←', () => adjust(v.lean, v.center - 1)),
      right = button('Plank →', () => adjust(v.lean, v.center + 1));
    const jump = button('Leap', () => {
      drag = false;
      elapsed = 0;
      launched = performance.now();
      flying = true;
      notice = '';
      show();
    });
    function finish() {
      if (!flying) return;
      flying = false;
      if (v.ok) {
        log().push(choice());
        s.plans[s.page] = 15 + v.center;
      } else
        notice = v.hit
          ? 'Caught a firework! Try a new lean.'
          : 'Missed the plank. Adjust the landing and try again.';
      show(1);
    }
    const skip = button('Land now', finish);
    const peek = button('Look ahead', () => {
      preview = !preview;
      notice = '';
      show();
    });
    const hint = button('Hint', () => {
      const result = solve(f, r);
      if (!result) notice = 'No safe finish. Undo the last jump.';
      else {
        const h = flight(r, result.path[0]);
        notice =
          'Try lean ' +
          h.lean +
          ' and plank ' +
          (h.center + 1) +
          ' for a finish worth ' +
          (r.stars + result.gain) +
          ' stars.';
      }
      show();
    });
    const undo = button('Undo', () => {
      preview = false;
      s.plans[s.page] = log().pop();
      notice = '';
      show();
    });
    const reset = button('Retry', () => {
      log().length = 0;
      s.plans[s.page] = 17;
      visit(0);
    });
    const watch = button('Best show', () => {
      preview = false;
      review = review >= 0 ? -1 : 0;
      notice = '';
      show();
    });
    const back = button('Back', () => {
        review--;
        show();
      }),
      forward = button('Step', () => {
        review++;
        show();
      });
    function visit(d) {
      if (flying) return;
      s.page = (s.page + d + 12) % 12;
      review = -1;
      preview = drag = false;
      f = tents[s.page];
      notice = '';
      log().length = replay(f, log()).round;
      if (replay(f, record()).round !== f.acts.length || record().length !== f.acts.length)
        s.best[s.page] = [];
      show();
    }
    button('Previous', () => visit(-1));
    button('Next tent', () => visit(1));
    const keys = {
      ArrowLeft: () => (review >= 0 ? back.click() : minus.click()),
      ArrowRight: () => (review >= 0 ? forward.click() : plus.click()),
      a: () => left.click(),
      d: () => right.click(),
      g: () => (flying ? finish() : jump.click()),
      h: () => hint.click(),
      v: () => watch.click(),
      u: () => undo.click(),
      p: () => peek.click(),
      r: () => reset.click(),
      n: () => visit(1),
      j: () => visit(-1),
    };
    centers.forEach(
      (x, i) =>
        (keys[i + 1] = () => {
          if (v) adjust(v.lean, i);
        }),
    );
    hotkeys(keys);
    function aim(e) {
      if (!v) return;
      const [x] = point(e);
      if (drag === 'plank') adjust(v.lean, Math.round((x - 210) / 100));
      else adjust(Math.round((x - v.x0) / (44 + 8 * r.power)), v.center);
    }
    c.onpointerdown = (e) => {
      if (flying || review >= 0 || !v || preview) return;
      drag = point(e)[1] > 405 ? 'plank' : 'air';
      c.setPointerCapture?.(e.pointerId);
      aim(e);
    };
    c.onpointermove = (e) => {
      if (drag) aim(e);
    };
    c.onpointerup = c.onpointercancel = () => {
      drag = false;
    };
    loop((dt) => {
      if (!flying) return;
      elapsed = Math.max(elapsed + dt, (performance.now() - launched) / 1000);
      if (elapsed >= 0.82 + r.power * 0.19) finish();
      else draw();
    });
    guide(
      'Lean with ← → or drag in the air to set your landing. Slide the seesaw with A/D, 1–5 or the numbered rail. Land on its striped half. Blue launches your partner low, green medium, gold high. Collect both stars and dodge red fireworks. P previews the next leap. G jumps or skips the animation, H gives a hint, U undoes, V opens your best show and N/J changes tents.',
    );
    visit(0);
  }
  if (typeof module !== 'undefined')
    module.exports = { teeter, tents, start, flight, spot, assess, move, replay, solve };
  else root.Cabinets.games.teeter = teeter;
})(globalThis);
