(function (root) {
  'use strict';
  // Gate x, centre, amplitude and phase. Magnets attract (+) or repel (-).
  const arenas = [
    [
      'Summer rink',
      [
        [354, 210, 0, 0],
        [578, 148, 0, 0],
      ],
      [],
    ],
    [
      'Cross town',
      [
        [256, 170, 54, 0],
        [465, 251, 50, 2],
        [609, 230, 0, 0],
      ],
      [],
    ],
    [
      'The slingshot',
      [
        [248, 164, 0, 0],
        [517, 219, 36, 1],
      ],
      [[373, 241, 1]],
    ],
    [
      'Blue machine',
      [
        [230, 212, 56, 1],
        [430, 105, 39, 0],
        [590, 142, 37, 2],
      ],
      [[315, 225, -1]],
    ],
    [
      'Two suns',
      [
        [265, 112, 0, 0],
        [432, 116, 42, 1],
        [605, 222, 0, 0],
      ],
      [
        [330, 234, 1],
        [506, 196, 1],
      ],
    ],
    [
      'Late train',
      [
        [231, 230, 80, 2],
        [419, 215, 110, 1],
        [608, 201, 100, 5],
      ],
      [],
    ],
    [
      'The funnel',
      [
        [224, 195, 36, 2],
        [454, 237, 69, 4],
        [617, 184, 65, 1],
      ],
      [
        [344, 115, -1],
        [344, 296, -1],
      ],
    ],
    [
      'Orbit club',
      [
        [249, 141, 54, 2],
        [412, 244, 67, 0],
        [602, 227, 89, 3],
      ],
      [
        [315, 238, 1],
        [485, 214, -1],
      ],
    ],
    [
      'Riptide',
      [
        [202, 300, 31, 0],
        [374, 248, 74, 3],
        [509, 227, 52, 0],
        [624, 143, 61, 4],
      ],
      [
        [319, 170, -1],
        [456, 292, 1],
      ],
    ],
    [
      'Electric final',
      [
        [212, 146, 82, 0],
        [332, 238, 94, 1],
        [482, 289, 58, 3],
        [624, 195, 102, 5],
      ],
      [
        [284, 125, 1],
        [405, 215, -1],
        [560, 295, 1],
      ],
    ],
  ];
  const dt = 1 / 120,
    gateY = (g, t) => g[1] + g[2] * Math.sin(t * 3 + g[3]);
  function simulate(i, angle, power, delay) {
    const [, gates, poles] = arenas[i],
      theta = (angle * Math.PI) / 180;
    let x = 84,
      y = 210,
      vx = (220 + power * 45) * Math.cos(theta),
      vy = (220 + power * 45) * Math.sin(theta),
      mask = 0,
      banks = 0,
      finish = false,
      combo = 0;
    const path = [[x, y, 0, 0]],
      events = [],
      crossings = [];
    for (let n = 1; n <= 720; n++) {
      const t = n * dt + delay * 0.25;
      for (const [u, v, s] of poles) {
        const dx = u - x,
          dy = v - y,
          z = (6500000 * s * dt) / Math.pow(1500 + dx * dx + dy * dy, 1.5);
        vx += dx * z;
        vy += dy * z;
      }
      const old = x;
      x += vx * dt;
      y += vy * dt;
      vx *= 0.9989;
      vy *= 0.9989;
      if (y < 48 || y > 372) {
        y = y < 48 ? 96 - y : 744 - y;
        vy *= -0.96;
        banks++;
      }
      if (x < 36) {
        x = 72 - x;
        vx *= -0.96;
        banks++;
      }
      for (const [j, g] of gates.entries()) {
        if (mask & (1 << j)) continue;
        if (old < g[0] && x >= g[0]) {
          crossings[j] = { n, y, delta: y - gateY(g, t) };
          if (Math.abs(crossings[j].delta) > 36) continue;
          if (mask === (1 << j) - 1) combo++;
          mask |= 1 << j;
          events.push(n);
        }
      }
      path.push([x, y, mask, banks]);
      if (x >= 684) {
        finish = Math.abs(y - 210) <= 76;
        break;
      }
    }
    const hits = events.length,
      all = hits === gates.length;
    const score = hits * 10 + combo * 2 + (finish ? 8 : 0) + (hits ? Math.min(banks, 3) * 2 : 0);
    return {
      path,
      events,
      crossings,
      hits,
      banks,
      finish,
      score,
      won: all && finish,
      gold: all && finish && combo === hits && banks > 0,
    };
  }
  const solutions = [
    [50, 1, 0],
    [-50, 8, 4],
    [-68, 2, 1],
    [2, 3, 0],
    [-34, 10, 1],
    [-60, 2, 7],
    [-20, 8, 3],
    [-4, 7, 6],
    [40, 10, 2],
    [-68, 8, 7],
  ];
  const tint = ['#ffad61', '#71e4ed'];
  function standings(match) {
    const result = [0, 0];
    match.shots.forEach(
      ([a, p, d], j) =>
        (result[j % 2] += simulate((match.home + Math.floor(j / 2)) % 10, a, p, d).score),
    );
    return result;
  }
  function rink(u) {
    const { s, stage, el, keys, canvas, metrics, button, say, hotkeys, loop, score, guide } = u;
    const { rect, dot, line, text, ctx, c, point } = canvas(
      'Puck rink. Tap ahead of the puck to aim at a gate.',
      720,
      425,
    );
    const ink = '#11152a',
      cream = '#fff5cf',
      lime = '#b7fc83',
      pink = '#fe849e';
    const info = el('div', stage);
    Object.assign(info.style, {
      padding: '9px 10px',
      fontSize: '14px',
      background: '#242642',
      textAlign: 'center',
      color: cream,
    });
    const aimUp = button('Aim ↑', () => change(0, -2)),
      aimDown = button('Aim ↓', () => change(0, 2)),
      soft = button('Power −', () => change(1, -1)),
      hard = button('Power +', () => change(1, 1)),
      delay = button('Delay +', () => change(2, 1)),
      shoot = button('Shoot', proceed, keys, 'primary'),
      skip = button('Finish shot', finish),
      lineup = button('Trace', assist),
      coach = button('Coach', hint),
      prev = button('‹ Rink', () => page(-1)),
      next = button('Rink ›', () => page(1)),
      mode = button('Local match', toggle),
      restart = button('New match', newMatch);
    const local = () => s.local,
      match = () => s.match;
    const over = () => local() && match().shots.length === 6;
    const index = () =>
      local() ? (match().home + Math.floor(Math.min(5, match().shots.length) / 2)) % 10 : s.page;
    const settings = () => (local() ? (result ? match().shots[turn] : match().aim) : s.aim[s.page]);
    const players = ['Coral', 'Ice'];
    let f,
      frame = 0,
      moving = false,
      result = false,
      trace = false,
      ask = false,
      record = '',
      round = 0,
      turn = 0,
      totals = [0, 0];
    function open() {
      moving = false;
      result = false;
      trace = false;
      frame = 0;
      ask = false;
      record = '';
      turn = local() ? match().shots.length : 0;
      if (local()) totals = standings(match());
      round = index();
      if (over()) {
        turn = 5;
        result = true;
        f = simulate(round, ...settings());
        frame = f.path.length - 1;
        display();
        return;
      }
      refresh();
    }
    function page(n) {
      if (local() || moving || s.page + n < 0 || s.page + n >= arenas.length) return;
      s.page += n;
      open();
    }
    function toggle() {
      if (moving) return;
      if (!s.local && !s.match.shots.length) s.match.home = s.page;
      s.local = !s.local;
      open();
    }
    function newMatch() {
      if (!local() || moving) return;
      if (match().shots.length && !over() && !ask) {
        ask = true;
        display('Confirm to start over. Take the next shot to keep playing.');
        return;
      }
      s.match = { home: s.page, shots: [], aim: [0, 6, 0] };
      open();
    }
    function refresh() {
      result = false;
      frame = 0;
      ask = false;
      record = '';
      f = simulate(round, ...settings());
      display();
    }
    function change(i, n) {
      if (moving || over() || (local() && result)) return;
      const p = settings();
      if (i === 0) p[0] = Math.min(68, Math.max(-68, p[0] + n));
      if (i === 1) p[1] = Math.min(10, Math.max(1, p[1] + n));
      if (i === 2) p[2] = (p[2] + n + 8) % 8;
      refresh();
    }
    function assist() {
      if (local() || moving) return;
      result = false;
      frame = 0;
      trace = !trace;
      display();
    }
    function hint() {
      if (local() || moving) return;
      const [a, p, d] = solutions[round];
      result = false;
      frame = 0;
      trace = true;
      display(
        'Coach · Aim near ' +
          Math.max(-68, Math.min(68, Math.round(a / 10) * 10)) +
          '°, power ' +
          p +
          ', delay ' +
          (d / 4).toFixed(2) +
          ' s. Fine-tune the angle with ↑ ↓.',
      );
    }
    function fire() {
      if (moving || over()) return;
      if (local() && turn % 2 && match().shots.at(-1).join() === settings().join()) {
        display('Choose a different shot from your opponent. Change power, angle or delay.');
        return;
      }
      result = false;
      moving = true;
      ask = false;
      frame = 0;
      record = '';
      display();
    }
    function finish() {
      if (!moving) return;
      moving = false;
      result = true;
      frame = f.path.length - 1;
      if (local()) {
        match().shots.push([...match().aim]);
        match().aim = [0, 6, 0];
        totals = standings(match());
        record = players[turn % 2] + ' scored ' + f.score + '. ';
      } else {
        s.best[round] = Math.max(s.best[round], f.score);
        if (f.won) s.won |= 1 << round;
        if (f.gold) s.gold |= 1 << round;
        record = f.gold ? 'Gold bank! ' : f.won ? 'Clean run! ' : f.finish ? 'Goal! ' : 'Missed goal. ';
      }
      display('', 1);
    }
    function proceed() {
      if (local() && result) {
        if (!over()) {
          open();
        }
        return;
      }
      fire();
    }
    function display(msg = '', action = 0) {
      const [a, p, d] = settings(),
        gates = arenas[round][1].length;
      metrics(
        ['Rink', round + 1 + '/10'],
        ['Aim', a + '°'],
        ['Power', p],
        ['Delay', (d / 4).toFixed(2) + 's'],
      );
      for (const b of [aimUp, aimDown, soft, hard, delay])
        b.disabled = moving || over() || (local() && result);
      soft.disabled ||= p === 1;
      hard.disabled ||= p === 10;
      aimUp.disabled ||= a === -68;
      aimDown.disabled ||= a === 68;
      shoot.hidden = moving || over();
      shoot.textContent = local() && result ? 'Next shot' : 'Shoot';
      skip.hidden = !moving;
      mode.disabled = moving;
      mode.textContent = local() ? 'Solo' : 'Local match';
      restart.hidden = !local();
      restart.disabled = moving;
      restart.textContent = ask ? 'Confirm restart' : 'New match';
      prev.hidden = next.hidden = lineup.hidden = coach.hidden = local();
      prev.disabled = moving || !s.page;
      next.disabled = moving || s.page === 9;
      lineup.disabled = coach.disabled = moving;
      lineup.textContent = trace ? 'Hide trace' : 'Trace';
      next.className = !local() && result && f.won ? 'primary' : '';
      const tally = 'Coral ' + totals[0] + ' · Ice ' + totals[1];
      const winner = totals[0] === totals[1] ? 'Draw' : players[totals[0] > totals[1] ? 0 : 1] + ' wins';
      info.textContent = local()
        ? tally +
          ' · ' +
          (over() ? winner : result ? 'Pass the controls' : players[turn % 2] + ' shoots')
        : result
          ? f.hits + ' / ' + gates + ' gates · ' + f.banks + ' banks · ' + f.score + ' points'
          : trace
            ? 'Trace · ' +
              arenas[round][1]
                .map((_, j) => {
                  const gap = f.crossings[j];
                  return (
                    j +
                    1 +
                    ' ' +
                    (!gap
                      ? '—'
                      : Math.abs(gap.delta) <= 36
                        ? '✓'
                        : (gap.delta < 0 ? '↑' : '↓') + Math.ceil(Math.abs(gap.delta) - 36))
                  );
                })
                .join(' · ') +
              ' · ' +
              (f.finish ? 'Goal' : 'Miss')
            : 'Best ' +
              s.best[round] +
              ' · ' +
              (s.gold & (1 << round)
                ? '★ Gold'
                : s.won & (1 << round)
                  ? 'Cleared'
                  : 'Hit every gate and the green goal');
      say(
        msg ||
          (moving
            ? 'Puck in play. Finish shot skips the animation.'
            : over()
              ? record + winner + '. New match starts on the current solo rink.'
              : result
                ? record +
                  (local()
                    ? 'Next shot hands over the rink.'
                    : f.gold
                      ? 'All gates in order with a bank.'
                      : f.won
                        ? 'Try banking off a rail for gold.'
                        : 'Adjust the aim or toggle Trace for crossing distances.')
                : local()
                  ? 'Three rounds, one shot each. The second player must choose a different shot.'
                  : trace
                    ? 'Circles mark each gate when the puck arrives. Arrows show how far above or below you missed.'
                    : 'Tap the rink to aim. Orange magnets pull, blue push. Try Trace to see the whole shot.'),
      );
      score(s.won.toString(2).replaceAll('0', '').length, action);
      draw();
    }
    function draw() {
      const [title, gates, poles] = arenas[round],
        n = Math.floor(frame),
        [x, y, mask, banks] = f.path[n];
      rect(0, 0, 720, 425, ink);
      rect(18, 30, 684, 360, '#244856');
      rect(28, 40, 664, 340, '#122b43');
      text(title.toUpperCase(), 20, 15, 19, cream, 'left');
      text(
        local()
          ? 'ROUND ' + (Math.floor(Math.min(turn, 5) / 2) + 1) + ' / 3'
          : 'GATES  ' + mask.toString(2).replaceAll('0', '').length + ' / ' + gates.length,
        698,
        15,
        17,
        lime,
        'right',
      );
      function ring(x, y, r, col, width = 2) {
        ctx.beginPath();
        ctx.arc(x, y, r, 0, 2 * Math.PI);
        ctx.lineWidth = width;
        ctx.strokeStyle = col;
        ctx.stroke();
      }
      for (let i = 0; i < 11; i++)
        for (let j = 0; j < 6; j++) dot(60 + i * 60, 60 + j * 60, 1.6, '#29546b');
      line(360, 41, 360, 379, '#284762', 3);
      ring(360, 210, 92, '#25465c', 4);
      for (const by of [34, 383]) for (let j = 0; j < 13; j++) rect(32 + j * 51, by, 32, 3, '#508694');
      rect(685, 134, 14, 152, lime);
      for (let j = 0; j < 9; j++) rect(688, 140 + j * 17, 8, 7, ink);
      for (const [u, v, pol] of poles) {
        const col = tint[pol === 1 ? 0 : 1];
        for (let j = 1; j <= 3; j++) ring(u, v, 16 * j, col + '52');
        dot(u, v, 17, col);
        text(pol === 1 ? '+' : '−', u, v, 24, ink);
      }
      const showTrace = trace && !local() && !moving && !result;
      const stop =
        moving || result ? n : showTrace ? f.path.length - 1 : Math.min(46, f.path.length - 1);
      for (let j = 1; j <= stop; j++) {
        const [u, v] = f.path[j],
          prior = f.path[j - 1];
        if (result || moving) line(prior[0], prior[1], u, v, '#f7ce8585', 3);
        else if (j % 5 === 0) dot(u, v, 2.8, cream);
      }
      gates.forEach((g, j) => {
        const gy = gateY(g, n * dt + settings()[2] / 4),
          col = mask & (1 << j) ? lime : cream;
        line(g[0], g[1] - g[2], g[0], g[1] + g[2], '#ffffff38', 3);
        line(g[0], gy - 35, g[0], gy + 35, col + '72', 3);
        for (const sign of [-1, 1]) {
          dot(g[0], gy + sign * 36, 7, col);
          dot(g[0], gy + sign * 36, 3, ink);
        }
        text(j + 1, g[0] + 17, gy, 20, col);
        if (showTrace && f.crossings[j]) {
          const hit = f.crossings[j],
            y = hit.y - hit.delta;
          ring(g[0], y, 36, Math.abs(hit.delta) <= 36 ? lime : pink, 3);
        }
      });
      dot(x, y + 3, 12, '#04091c');
      dot(x, y, 11, local() ? tint[turn % 2] : cream);
      dot(x, y, 6, ink);
      text('BANKS ' + banks, 22, 408, 17, cream, 'left');
      text('PULL +    PUSH −', 360, 408, 17, cream);
      text((n / 120).toFixed(2) + ' s', 696, 408, 18, cream, 'right');
    }
    c.onpointerdown = (e) => {
      if (moving || over() || (local() && result)) return;
      const [x, y] = point(e);
      if (x > 90)
        change(0, Math.round((Math.atan2(y - 210, x - 84) * 90) / Math.PI) * 2 - settings()[0]);
    };
    hotkeys({
      ArrowUp: () => change(0, -2),
      ArrowDown: () => change(0, 2),
      ArrowLeft: () => change(1, -1),
      ArrowRight: () => change(1, 1),
      d: () => change(2, 1),
      a: () => change(2, -1),
      x: proceed,
      f: finish,
      t: assist,
      h: hint,
      n: () => page(1),
      b: () => page(-1),
    });

    guide(
      'Aim with a tap or ↑ ↓. Set power with ← → and shift the gate timing with A or D. X shoots, F skips the animation. Pass left to right between each pair of posts and finish on the green stripe. Gold requires all gates in order and at least one rail bounce. Trace (T) shows the predicted path, Coach (H) suggests settings. Local play scores 10 per gate, 2 extra per gate in sequence, 8 for a goal and 2 for each of the first three banks after hitting any gate. Three rounds save separately from solo. New match starts on the selected solo rink.',
    );
    open();
    loop((delta) => {
      if (!moving) return;
      frame = Math.min(frame + delta * 120, f.path.length - 1);
      if (frame >= f.path.length - 1) finish();
      else draw();
    });
  }
  if (typeof module !== 'undefined')
    module.exports = { rink, simulate, arenas, solutions, standings, gateY };
  else root.Cabinets.games.rink = rink;
})(globalThis);
