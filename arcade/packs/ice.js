(function (root) {
  'use strict';
  const house = [548, 188],
    radius = 15,
    tee = 115;
  function dist(b) {
    return Math.hypot(b.x - house[0], b.y - house[1]);
  }
  function standings(stones) {
    const inPlay = stones
      .filter((b) => !b.out && dist(b) <= tee + radius)
      .slice()
      .sort((a, b) => dist(a) - dist(b));
    if (!inPlay.length) return [0, 0];
    const color = inPlay[0].team;
    const rival = inPlay.find((b) => b.team !== color);
    const n = inPlay.filter((b) => b.team === color && (!rival || dist(b) < dist(rival) - 0.01)).length;
    return color === 0 ? [n, 0] : [0, n];
  }
  const tickSize = 1 / 120;
  function launch(stones, team, angle, power, spin) {
    const rad = (angle * Math.PI) / 180,
      v = Math.sqrt(2 * 118 * power * 6);
    return {
      stones: [
        ...stones.map((b) => ({ ...b })),
        { x: 60, y: 188, vx: v * Math.cos(rad), vy: v * Math.sin(rad), team, spin, out: false },
      ],
      clock: 0,
      brush: 0.55,
      contact: false,
      rest: false,
    };
  }
  function tick(g, sweeping) {
    if (g.rest) return;
    g.clock += tickSize;
    const shooter = g.stones.at(-1);
    let moving = false;
    for (const b of g.stones) {
      if (b.out) continue;
      const speed = Math.hypot(b.vx, b.vy);
      if (!speed) continue;
      moving = true;
      const brush = b === shooter && sweeping && g.brush > 0;
      if (brush) g.brush = Math.max(0, g.brush - tickSize);
      const drag = (brush ? 56 : 118) * tickSize;
      const w = b.spin * (brush ? 0.019 : 0.105) * tickSize;
      const scale = Math.max(0, (speed - drag) / speed);
      const dx = (b.vx * Math.cos(w) - b.vy * Math.sin(w)) * scale;
      const dy = (b.vy * Math.cos(w) + b.vx * Math.sin(w)) * scale;
      b.x += (b.vx + dx) * tickSize * 0.5;
      b.y += (b.vy + dy) * tickSize * 0.5;
      b.vx = dx;
      b.vy = dy;
    }
    for (let i = 0; i < g.stones.length; i++)
      for (let j = i + 1; j < g.stones.length; j++) {
        const a = g.stones[i],
          b = g.stones[j];
        if (a.out || b.out) continue;
        const dx = b.x - a.x,
          dy = b.y - a.y,
          d = Math.hypot(dx, dy);
        if (d >= 2 * radius || !d) continue;
        const x = dx / d,
          y = dy / d,
          overlap = (2 * radius - d) * 0.5 + 0.001;
        a.x -= x * overlap;
        a.y -= y * overlap;
        b.x += x * overlap;
        b.y += y * overlap;
        const speed = (a.vx - b.vx) * x + (a.vy - b.vy) * y;
        if (speed <= 0) continue;
        if (b === shooter) g.contact = true;
        const impulse = speed * 0.96;
        a.vx -= impulse * x;
        a.vy -= impulse * y;
        b.vx += impulse * x;
        b.vy += impulse * y;
        a.spin *= 0.35;
        b.spin *= 0.35;
      }
    for (const b of g.stones) {
      if (b.x < 22 || b.x > 710 || b.y < 31 || b.y > 345) {
        b.out = true;
        b.vx = b.vy = 0;
      }
    }
    if (!moving || g.clock > 10) {
      g.rest = true;
      if (shooter.x < 275 && !g.contact) shooter.out = true;
      for (const b of g.stones) b.vx = b.vy = b.spin = 0;
    }
  }
  function simulate(stones, team, a, p, spin) {
    const g = launch(stones, team, a, p, spin);
    while (!g.rest) tick(g, false);
    return g.stones;
  }
  function value(stones, team) {
    const tally = standings(stones);
    let points = (tally[team] - tally[1 - team]) * 65;
    for (const b of stones)
      if (!b.out) points += (b.team === team ? 1 : -1) * Math.max(0, 49 - dist(b) * 0.42);
    return points;
  }
  const clubs = ['Dockside', 'Timberline', 'Aurora'];
  function plan(stones, team, club, seed) {
    const aims = [
      [548, 188],
      [515, 188],
      [551, 155],
      [551, 221],
    ];
    for (const b of stones) if (!b.out && b.team !== team) aims.push([b.x, b.y, true]);
    const options = [];
    for (const [x, y, hit] of aims) {
      const d = Math.hypot(x - 60, y - 188);
      for (const spin of club === 0 ? [0] : [-1, 0, 1]) {
        for (const power of hit ? (club === 2 ? [91, 109, 125] : [110]) : [Math.round(d / 6)]) {
          const bend = hit ? 2.7 : 5.7;
          const angle = Math.round((Math.atan2(y - 188, x - 60) * 180) / Math.PI - spin * bend);
          const score = value(simulate(stones, team, angle, power, spin), team);
          options.push({ angle, power, spin, score });
        }
      }
    }
    const choice = options.sort((a, b) => b.score - a.score)[0];
    const noise = Math.sin(seed * 83.73 + club + stones.length * 41.7);
    const jitter = [5, 2, 1][club];
    choice.angle = Math.max(-22, Math.min(22, choice.angle + Math.round(noise * jitter)));
    choice.power = Math.max(
      42,
      Math.min(125, choice.power + Math.round(Math.cos(seed * 11.82 + stones.length * 3.67) * jitter)),
    );
    return choice;
  }
  function scorecard(rounds) {
    const total = [0, 0];
    for (const r of rounds) total[r[0] > 0 ? 0 : 1] += Math.max(...r);
    return total;
  }
  function teamAt(rounds, shot) {
    let first = 0;
    for (const [red, blue] of rounds) if (red || blue) first = blue ? 1 : 0;
    return (first + shot) % 2;
  }
  function finished(rounds) {
    const [a, b] = scorecard(rounds);
    return rounds.length >= 3 && (a !== b || rounds.length >= 5);
  }
  const parked = (x, y, team) => ({ x, y, team, spin: 0, vx: 0, vy: 0, out: false });
  const drills = [
    ['Draw to the pin', [[567, 188, 1]], 1, 'Stop close to the center. Try 79 power.'],
    [
      'Double score',
      [
        [500, 210, 0],
        [581, 131, 1],
        [430, 214, 1],
      ],
      2,
      'Guard the red stone and land another closer than either blue.',
    ],
    [
      'Around the guard',
      [
        [406, 188, 1],
        [578, 188, 1],
      ],
      1,
      'Curl around the guard or knock it out. Aim nine degrees wide and spin back toward the middle.',
    ],
    [
      'Clear the button',
      [
        [541, 188, 1],
        [580, 213, 0],
        [509, 146, 0],
      ],
      3,
      'Bump blue out of scoring range. All three reds must count.',
    ],
    [
      'Thread the needle',
      [
        [484, 163, 1],
        [492, 230, 1],
        [580, 219, 0],
        [570, 153, 0],
      ],
      3,
      'Slip between the two guards. Watch the path to first contact.',
    ],
    [
      'Last stone',
      [
        [524, 222, 1],
        [552, 186, 1],
        [538, 158, 0],
        [583, 166, 0],
        [442, 146, 1],
      ],
      2,
      'Split the blue pair or push a teammate closer.',
    ],
  ].map(([name, setup, goal, tip]) => ({ name, stones: setup.map((b) => parked(...b)), goal, tip }));
  function restore(log) {
    const rounds = [];
    let stones = [];
    for (let i = 0; i < log.length; i++) {
      const [angle, power, spin, brush] = log[i];
      const g = launch(stones, teamAt(rounds, stones.length), angle, power, spin);
      let n = 0;
      while (!g.rest) tick(g, brush.includes(n++));
      stones = g.stones;
      if (stones.length === 6) {
        rounds.push(standings(stones));
        if (!finished(rounds)) stones = [];
      }
    }
    return { rounds, stones };
  }
  function ice(u) {
    const { s, canvas, metrics, button, score, loop, guide, say, keys, hotkeys } = u;
    const { rect, line, dot, text, c, point } = canvas(
      'Pebble Ice. Aim on the rink and choose power below. Tap the rink during a throw to sweep.',
      732,
      430,
    );
    const red = '#db3d51',
      blue = '#3760bc',
      ink = '#102946',
      snow = '#f4feff',
      gold = '#ffca5e',
      teams = ['Red', 'Blue'];
    const modes = ['Practice', ...clubs, 'Two players'];
    let angle = 0,
      power = 79,
      spin = 0,
      g = null,
      finishedDrill = false,
      preview = [],
      land = null,
      brushing = false,
      fast = false,
      buffer = 0,
      entry,
      delay = 0,
      rounds,
      stones,
      trail = [],
      lastResult = '';
    const practice = () => s.mode === 0,
      club = () => s.mode > 0 && s.mode < 4;
    const team = () => (practice() ? 0 : teamAt(rounds, stones.length));
    const cpu = () => club() && team() === 1;
    const ended = () => (practice() ? finishedDrill : finished(rounds));
    const current = () => drills[s.drill];
    const total = () => (s.drills | (s.titles << 6)).toString(2).split('1').length - 1;
    function adjust(delta, dp) {
      if (g || ended() || cpu()) return;
      angle = Math.min(22, Math.max(-22, angle + delta));
      power = Math.min(125, Math.max(42, power + dp));
      predict();
      ui();
    }
    function curl() {
      if (g || ended() || cpu()) return;
      spin = spin === 0 ? 1 : spin === 1 ? -1 : 0;
      predict();
      ui();
    }
    const fire = button('Slide', send, keys, 'primary'),
      sweep = button('Sweep', brush, keys, 'primary');
    const setup = [
      button('Aim ↑', () => adjust(-1, 0)),
      button('Aim ↓', () => adjust(1, 0)),
      button('−5', () => adjust(0, -5)),
      button('−1', () => adjust(0, -1)),
      button('+1', () => adjust(0, 1)),
      button('+5', () => adjust(0, 5)),
      button('Straight', curl),
    ];
    const finishShot = button('Finish shot', skip);
    function skip() {
      if (!g && cpu() && !ended()) sendComputer();
      if (!g) return;
      while (g) advance();
    }
    function advance() {
      if (brushing && g.brush > 0) entry[3].push(Math.round(g.clock / tickSize));
      tick(g, brushing);
      if ((g.brush <= 0 || g.stones.at(-1).out) && brushing) {
        brushing = false;
        ui();
      }
      const b = g.stones.at(-1),
        past = trail.at(-1);
      if (!past || Math.hypot(b.x - past[0], b.y - past[1]) > 8) trail.push([b.x, b.y]);
      if (g.rest) settle();
    }
    function sendComputer() {
      const p = plan(stones, 1, s.mode - 1, s.seeds[s.mode - 1] + rounds.length * 3);
      startThrow(p.angle, p.power, p.spin);
    }
    const speed = button('Fast play', () => {
      fast = !fast;
      ui();
    });
    const retry = button('Try again', () => load());
    const prev = button('‹ Shot', () => {
        s.drill--;
        load();
      }),
      next = button('Next shot ›', () => {
        s.drill++;
        load();
      });
    const mode = button('', () => {
      s.mode = (s.mode + 1) % 5;
      load();
    });
    const again = button('New match', () => {
      s.logs[s.mode - 1] = [];
      s.seeds[s.mode - 1] = (s.seeds[s.mode - 1] + 1) % 1000000;
      load();
    });
    function predict() {
      preview = [];
      land = null;
      if (cpu() || ended()) return;
      const trial = launch(stones, team(), angle, power, spin);
      for (let i = 0; !trial.rest; i++) {
        tick(trial, false);
        const b = trial.stones.at(-1);
        if (trial.contact || b.out) break;
        if (i % 8 === 0) preview.push([b.x, b.y]);
      }
      land = trial.stones.at(-1);
    }
    function load() {
      g = null;
      delay = 0;
      finishedDrill = false;
      lastResult = '';
      trail = [];
      if (practice()) {
        stones = current().stones;
        rounds = [];
      } else ({ stones, rounds } = restore(s.logs[s.mode - 1]));
      aim();
      ui();
    }
    function aim() {
      angle = 0;
      power = 79;
      spin = 0;
      brushing = false;
      buffer = 0;
      delay = 0.8;
      predict();
    }
    function send() {
      if (g || ended() || cpu()) return;
      startThrow(angle, power, spin);
    }
    function startThrow(a, p, k) {
      angle = a;
      power = p;
      spin = k;
      entry = [a, p, k, []];
      g = launch(stones, team(), a, p, k);
      brushing = false;
      trail = [];
      buffer = 0;
      lastResult = '';
      ui();
    }
    function brush() {
      if (!g || cpu() || g.brush <= 0 || g.stones.at(-1).out) return;
      brushing = !brushing;
      ui();
    }
    function settle() {
      const shot = g.stones.at(-1);
      stones = g.stones;
      g = null;
      lastResult = shot.out ? 'Stone removed. ' : '';
      if (practice()) {
        finishedDrill = true;
        if (standings(stones)[0] >= current().goal) s.drills |= 1 << s.drill;
      } else {
        s.logs[s.mode - 1].push(entry);
        if (stones.length === 6) {
          const tally = standings(stones);
          rounds.push(tally);
          lastResult += 'End ' + rounds.length + ' scored ' + tally.join('–') + '. ';
          if (!finished(rounds)) stones = [];
          if (finished(rounds) && club()) {
            const [a, b] = scorecard(rounds);
            if (a > b) s.titles |= 1 << (s.mode - 1);
          }
        }
        aim();
      }
      ui();
    }
    function ui() {
      const gameOver = ended(),
        ai = cpu(),
        t = team(),
        points = scorecard(rounds);
      finishShot.hidden = gameOver || (!ai && !g);
      finishShot.textContent = ai ? 'Finish blue shot' : 'Finish shot';
      mode.disabled = !!g;
      mode.textContent = 'Mode · ' + modes[s.mode];
      speed.textContent = fast ? 'Normal speed' : 'Fast play';
      fire.hidden = gameOver || !!g || ai;
      fire.textContent = 'Slide ' + teams[t];
      sweep.hidden = !g || ai;
      sweep.disabled = !g || g.brush <= 0 || g.stones.at(-1).out;
      sweep.textContent = brushing ? 'Stop sweeping' : 'Sweep';
      for (const b of setup) b.hidden = gameOver || !!g || ai;
      setup[6].textContent = spin === 0 ? 'Straight' : spin > 0 ? 'Curl down' : 'Curl up';
      setup[0].disabled = angle === -22;
      setup[1].disabled = angle === 22;
      setup[2].disabled = setup[3].disabled = power === 42;
      setup[4].disabled = setup[5].disabled = power === 125;
      retry.hidden = !practice() || !!g;
      prev.hidden = next.hidden = !practice() || !!g;
      prev.disabled = !s.drill;
      next.disabled = s.drill === 5;
      again.hidden = practice() || !gameOver;
      const tally = standings(stones);
      metrics(
        practice()
          ? ['Shot', s.drill + 1 + ' / 6']
          : [
              'End',
              Math.min(rounds.length + (gameOver ? 0 : 1), 5) +
                ' / ' +
                Math.max(3, rounds.length + (gameOver ? 0 : 1)),
            ],
        practice() ? ['Red needs', current().goal] : ['Match', points.join(' – ')],
        ['Aim', (angle === 0 ? '0' : (angle < 0 ? '↑ ' : '↓ ') + Math.abs(angle)) + '°'],
        ['Power', power],
      );
      const won = practice() && tally[0] >= current().goal;
      say(
        gameOver
          ? practice()
            ? won
              ? '★ Made it! Red scores ' + tally[0] + '.'
              : 'Red scored ' + tally[0] + '. ' + current().tip
            : points[0] === points[1]
              ? 'Draw after five ends.'
              : (points[0] > points[1] ? 'Red' : club() ? modes[s.mode] : 'Blue') +
                ' wins ' +
                points.join('–') +
                '!'
          : g
            ? ai
              ? modes[s.mode] + ' slides blue.'
              : sweep.disabled
                ? 'No sweep remaining.'
                : brushing
                  ? 'Sweeping straightens the shot and adds distance.'
                  : 'Tap Sweep to carry the stone farther.'
            : practice()
              ? current().tip
              : lastResult +
                (ai
                  ? modes[s.mode] + ' is lining up a shot.'
                  : teams[t] + ' to throw. Closest to the center scores.'),
      );
      score(total());
    }
    c.onclick = (e) => {
      if (g) {
        brush();
        return;
      }
      if (cpu() || ended()) return;
      const [x, y] = point(e);
      if (y >= 372) power = Math.max(42, Math.min(125, Math.round(42 + ((x - 50) * 83) / 632)));
      else if (x > 110)
        angle = Math.max(-22, Math.min(22, Math.round((Math.atan2(y - 188, x - 60) * 180) / Math.PI)));
      predict();
      ui();
    };
    hotkeys({
      ArrowUp: () => adjust(-1, 0),
      ArrowDown: () => adjust(1, 0),
      ArrowLeft: () => adjust(0, -1),
      ArrowRight: () => adjust(0, 1),
      c: curl,
      x: () => (g ? brush() : send()),
      f: () => speed.click(),
      q: skip,
    });
    guide(
      'Tap the ice to aim or use ↑ ↓. Tap the power bar or use ← →. C cycles spin. The dotted line predicts travel to first contact. Slide with X, then tap Sweep or X again for up to half a second of straighter, longer travel. Finish shot (Q) plays out the current throw immediately. Stones short of the gold line without contact or beyond the boards are removed. Score one point for each of your stones touching the rings closer than the nearest opposing stone. Each match lasts three ends of six throws, with up to two tiebreaks. The scoring side leads off. Cycle Mode for three computer clubs and local two-player play. Each match saves between throws. Win six practice shots and beat all three clubs for the badge.',
    );
    function stone(b) {
      if (b.out) return;
      const color = b.team ? blue : red;
      dot(b.x + 2, b.y + 4, 16, '#202e5155');
      dot(b.x, b.y, 16, ink);
      dot(b.x, b.y, 14, color);
      dot(b.x, b.y, 9, '#ffffff51');
      rect(b.x - 8, b.y - 3, 16, 6, snow);
      if (b.team) rect(b.x - 3, b.y - 8, 6, 16, snow);
    }
    function paint() {
      rect(0, 0, 732, 430, ink);
      rect(7, 16, 718, 344, '#d2e9f2');
      for (let i = 0; i < 132; i++)
        rect(14 + ((i * 557) % 657), 28 + ((i * 131) % 317), 15 + (i % 41), 2, '#ffffff50');
      for (const [r, col] of [
        [115, blue],
        [85, snow],
        [56, red],
        [25, snow],
      ])
        dot(548, 188, r, col);
      line(548, 16, 548, 360, '#1029466e', 2);
      line(7, 188, 725, 188, '#10294654', 2);
      line(275, 16, 275, 360, '#cf922d', 4);
      text(
        practice()
          ? current().name
          : modes[s.mode] +
              '  ·  ' +
              (ended() ? 'Final' : teams[team()] + ' ' + (stones.length + 1) + '/6'),
        27,
        47,
        23,
        ink,
        'left',
      );
      const active = g?.stones || stones;
      const tally = standings(active);
      text('RED ' + tally[0] + '   BLUE ' + tally[1], 704, 47, 22, ink, 'right');
      const badges = (practice() ? s.drills & (1 << s.drill) : club() && s.titles & (1 << (s.mode - 1)))
        ? '★ '
        : '';
      text(
        badges + (practice() ? 'Goal ' + current().goal : rounds.map((r) => r.join('–')).join('   ')),
        26,
        331,
        22,
        ink,
        'left',
      );
      if (!g && !ended() && !cpu()) {
        for (const [x, y] of preview) dot(x, y, 3.5, '#142847a1');
        if (land && !land.out) {
          dot(land.x, land.y, 15, '#1e1c4244');
          dot(land.x, land.y, 5, ink);
        }
        stone({ x: 60, y: 188, team: team() });
      } else if (g) {
        for (const [x, y] of trail) dot(x, y, 3, '#ffffffa2');
        const b = g.stones.at(-1);
        if (brushing && !b.out) {
          line(b.x + 24, b.y - 25, b.x + 24, b.y + 25, ink, 8);
          rect(b.x + 20, b.y + Math.sin(g.clock * 90) * 18 - 10, 8, 20, gold);
        }
      }
      for (const b of active) stone(b);
      if (ended()) {
        const points = scorecard(rounds);
        rect(30, 109, 288, 158, ink);
        text(
          practice()
            ? tally[0] >= current().goal
              ? '★ Nice shot!'
              : 'Try again'
            : points[0] === points[1]
              ? 'Draw'
              : points[0] > points[1]
                ? 'Red wins'
                : 'Blue wins',
          174,
          154,
          27,
          gold,
        );
        text(practice() ? 'Red scores ' + tally[0] : points.join('  –  '), 174, 207, 25, snow);
      }
      const pct = g ? g.brush / 0.55 : (power - 42) / 83;
      rect(50, 402, 632, 10, '#536889');
      rect(50, 402, pct * 632, 10, gold);
      dot(50 + pct * 632, 407, 9, snow);
      text(g ? 'SWEEP' : 'POWER ' + power + '   ·   ' + setup[6].textContent, 366, 382, 20, snow);
    }
    load();
    loop((dt) => {
      if (g) {
        buffer += dt * (fast ? 3 : 1.3);
        while (g && buffer >= tickSize) {
          buffer -= tickSize;
          advance();
        }
      } else if (cpu() && !ended() && (delay -= dt) <= 0) sendComputer();
      paint();
    });
  }
  if (typeof module !== 'undefined')
    module.exports = {
      ice,
      standings,
      dist,
      launch,
      tick,
      plan,
      scorecard,
      finished,
      teamAt,
      simulate,
      restore,
      drills,
      parked,
    };
  else root.Cabinets.games.ice = ice;
})(globalThis);
