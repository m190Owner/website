(function (root) {
  'use strict';
  // Both halves use the same nine positions, numbered from the net back.
  // A clear gives the striker time to recover to the middle row.
  const shots = ['Clear', 'Drop', 'Drive', 'Smash'];
  const rivals = [
    ['Kit', 0, 'Loves clears. Wait for a smash.'],
    ['Gale', 1, 'Uses a deep clear to buy time.'],
    ['Ollie', 2, 'Drives down the sidelines.'],
    ['Uma', 3, 'Likes quick changes of depth.'],
    ['Remi', 4, 'Saves energy for a long reach.'],
    ['Ines', 5, 'Looks for a two-shot finish.'],
    ['Jin', 6, 'Punishes tired returns.'],
    ['Sage', 7, 'Reads three shots ahead.'],
  ];
  const col = (p) => p % 3,
    row = (p) => Math.floor(p / 3);
  const dist = (a, b) => Math.abs(col(a) - col(b)) + Math.abs(row(a) - row(b));
  const code = (shot, p) => shot * 9 + p;
  function serve(points = [0, 0]) {
    const total = points[0] + points[1];
    return {
      points,
      turn: total % 2,
      pos: [4, 4],
      energy: total % 2 ? [4, 3] : [3, 4],
      beat: 0,
      high: false,
      stretched: false,
      reason: '',
    };
  }
  function options(r) {
    if (r.points.includes(5)) return [];
    const types = r.beat ? [0, 1, 2] : [0, 1];
    if (r.high && !r.stretched && r.energy[r.turn] >= 2) types.push(3);
    return types.flatMap((t) =>
      [0, 1, 2].flatMap((x) => {
        if (t === 0) return [code(t, x + 6)];
        if (t === 1) return [code(t, x)];
        if (t === 2) return [code(t, x + 3)];
        return [code(t, x), code(t, x + 3)];
      }),
    );
  }
  function recover(p, t) {
    return t === 0 ? col(p) + 3 : p;
  }
  function flight(r, m) {
    return options(r).includes(m) ? hit(r, m) : r;
  }
  function hit(r, m) {
    const i = r.turn,
      j = 1 - i,
      t = Math.floor(m / 9),
      p = m % 9;
    const distance = dist(r.pos[j], p),
      free = [1, 1, 0, 0][t] + Number(r.stretched);
    const need = Math.max(0, distance - free) + (t === 3 ? 1 : 0);
    const pos = r.pos.slice(),
      energy = r.energy.slice();
    pos[i] = recover(pos[i], t);
    pos[j] = p;
    energy[i] = Math.min(4, energy[i] + [1, 0, 0, -2][t]);
    energy[j] -= need;
    const beat = r.beat + 1;
    if (energy[j] < 0 || beat === 14) {
      const points = r.points.slice(),
        winner = energy[j] < 0 || energy[i] >= energy[j] ? i : j;
      points[winner]++;
      return { ...serve(points), reason: energy[j] < 0 ? 'Out of reach' : 'Endurance', winner };
    }
    return {
      turn: j,
      energy,
      pos,
      beat,
      points: r.points,
      high: t === 0 && r.beat > 0,
      stretched: need >= 2,
      reason: '',
    };
  }
  function replay(log) {
    let r = serve(),
      used = 0;
    for (const m of log) {
      if (!options(r).includes(m)) break;
      r = flight(r, m);
      used++;
    }
    return { r, used };
  }
  function value(r, i) {
    const j = 1 - i;
    return (
      (r.points[i] - r.points[j]) * 100 +
      (r.energy[i] - r.energy[j]) * 4 +
      (dist(4, r.pos[j]) - dist(4, r.pos[i])) * 1.5 +
      (r.turn === i ? 1 : -1) * ((r.high && !r.stretched ? 4 : 0) - (r.stretched ? 2 : 0))
    );
  }
  function rank(r, depth) {
    const i = r.turn;
    const choices = options(r);
    return choices
      .map((m) => {
        const next = hit(r, m);
        return {
          m,
          v:
            depth <= 1 || !next.beat
              ? value(next, i)
              : -Math.max(...rank(next, depth - 1).map((o) => o.v)),
        };
      })
      .sort((a, b) => b.v - a.v || a.m - b.m);
  }
  function reply(r, k) {
    if (k >= 5) {
      const best = rank(r, k === 7 ? 3 : 2);
      const ties = best.filter((a) => a.v === best[0].v);
      return k === 5 && r.beat % 4 === 2
        ? best[2].m
        : ties[(r.points[0] + r.points[1] + k + r.beat) % ties.length].m;
    }
    const pick = [0, 0, 2, 1, 2][k],
      bias = [9, 4, 5, 3, 1][k];
    const list = rank(r, 1);
    let high = -Infinity,
      move;
    for (const { m, v } of list) {
      const score =
        v +
        (Math.floor(m / 9) === pick ? bias : 0) +
        ((m * 13 + r.beat * 7 + k * 11 + r.points[1] * 3 + r.points[0] * 13) % 17) * (4 - k) * 0.15;
      if (score > high) {
        high = score;
        move = m;
      }
    }
    return move;
  }

  // Find the shortest winning rally against this opponent's actual choices.
  function coach(r, k) {
    const memo = new Map(),
      replies = new Map();
    function search(s, limit) {
      if (s.winner != null && s.points.join() !== r.points.join()) return s.winner === 0 ? [] : null;
      if (!limit || s.points.includes(5)) return null;
      const id = [limit, ...s.pos, ...s.energy, s.turn, +s.high, +s.stretched, s.beat].join();
      if (memo.has(id)) return memo.get(id);
      let best = null;
      const state = id.slice(id.indexOf(',') + 1);
      if (s.turn && !replies.has(state)) replies.set(state, reply(s, k));
      for (const m of s.turn ? [replies.get(state)] : options(s)) {
        const next = hit(s, m);
        const path = search(next, limit - 1);
        if (path) {
          best = [m, ...path];
          break;
        }
      }
      memo.set(id, best);
      return best;
    }
    for (let i = 1; i <= 14 - r.beat; i++) {
      const p = search(r, i);
      if (p) return p;
    }
    return null;
  }
  function shuttle(u) {
    const { s, button, canvas, metrics, guide, hotkeys, say, loop, score } = u;
    const { c, point, rect, line, dot, text, bg } = canvas(
      'Shuttle Club badminton court. Tap a target, choose a shot and hit.',
      680,
      608,
    );
    const mint = '#84f4cf',
      pink = '#ff978f',
      gold = '#ffcf61',
      white = '#f5f3de',
      ink = '#182039';
    const pos = (side, p) => [210 + 130 * col(p), 272 + (side ? -1 : 1) * (66 + row(p) * 60)];
    const name = (i) => (s.local ? 'P' + (i + 1) : i ? rivals[s.page][0] : 'You');
    let r,
      k,
      log,
      shot,
      aim,
      review = -1,
      frames = [],
      elapsed = 0;
    function load() {
      k = s.local ? 8 : s.page;
      log = s.logs[k];
      const state = replay(log);
      log.length = state.used;
      r = state.r;
      frames = [];
      elapsed = 0;
      review = -1;
      if (!s.local) answer();
      ready();
    }
    function ready(act = 0) {
      if (!s.local && r.points[0] === 5) s.wins |= 1 << s.page;
      shot = 0;
      aim = 7;
      refresh('', act);
    }
    function answer() {
      while (r.turn && !r.points.includes(5)) play(reply(r, s.page));
    }
    function play(m) {
      const before = r;
      r = flight(r, m);
      if (r === before) return;
      log.push(m);
      frames.push({ before, m, after: r });
    }
    function strike() {
      if (review >= 0 || !options(r).includes(code(shot, aim))) return;
      frames = [];
      elapsed = 0;
      play(code(shot, aim));
      if (!s.local) answer();
      ready(1);
    }
    function sprite(x, y, i) {
      const color = i ? pink : mint,
        d = i ? -1 : 1;
      dot(x, y + 5, 20, '#0f313c88');
      for (const a of [-1, 1]) {
        line(x + 4 * a, y, x + 12 * a, y + d * 13, ink, 8);
        dot(x + 12 * a, y + d * 13, 5, white);
        line(x + a * 9, y - d * 5, x + a * 22, y - d * (a === 1 ? 17 : 1), '#f3ba83', 7);
      }
      dot(x, y - 3 * d, 15, color);
      dot(x, y - 12 * d, 12, '#ffcd99');
      dot(x, y - 16 * d, 11, '#462d37');
      rect(x - 12, y - 13 * d - 2, 24, 4, color);
      line(x + 21, y - 17 * d, x + 32, y - 27 * d, white, 4);
      dot(x + 34, y - 28 * d, 11, color);
      dot(x + 34, y - 28 * d, 8, ink);
      for (const z of [-4, 0, 4]) line(x + 28, y - 28 * d + z, x + 40, y - 28 * d + z, white, 1);
    }
    function draw() {
      const frame = frames[0],
        a = frame ? frame.before : r,
        t = Math.min(1, elapsed / 0.37);
      bg('#151a33');
      rect(122, 51, 436, 442, '#1f5362');
      rect(145, 64, 390, 416, '#267468');
      for (const side of [0, 1]) {
        const colr = side ? pink : mint;
        for (let p = 0; p < 9; p++) {
          const [x, y] = pos(side, p);
          rect(x - 64, y - 29, 128, 58, (row(p) + col(p)) % 2 ? '#296f64' : '#2d7d70');
          if (side !== r.turn && !frame && review < 0 && !r.points.includes(5)) {
            const valid = options(r).includes(code(shot, p));
            if (valid) {
              rect(x - 60, y - 26, 120, 52, aim === p ? '#ad7732' : '#408990');
              text('LMR'[col(p)], x - 44, y, 22, white);
              if (p === aim) {
                dot(x, y, 19, gold);
                dot(x, y, 13, ink);
                dot(x, y, 6, gold);
              }
            }
          }
        }
        text(name(side), 65, side ? 90 : 347, 23, colr);
        text(a.points[side], 65, side ? 135 : 392, 43, white);
        for (let j = 0; j < 4; j++)
          rect(591, (side ? 86 : 344) + j * 26, 54, 18, j < a.energy[side] ? colr : '#38405e');
        text('Energy', 618, side ? 64 : 320, 20, white);
        if (a.turn === side && !a.points.includes(5))
          text(a.beat ? 'HIT' : 'SERVE', 64, side ? 196 : 455, 21, gold);
      }
      for (const x of [145, 535]) line(x, 64, x, 480, white, 4);
      for (const y of [64, 237, 307, 480]) line(145, y, 535, y, white, 3);
      for (let x = 126; x < 556; x += 12) line(x, 262, x, 283, '#c1fff7', 2);
      for (const y of [262, 272, 282]) line(126, y, 554, y, white, 3);
      for (const x of [121, 559]) dot(x, 272, 8, gold);
      for (const i of [1, 0]) {
        const [x, y] = pos(i, a.pos[i]);
        const dest = frame
          ? a.turn === i
            ? recover(a.pos[i], Math.floor(frame.m / 9))
            : frame.m % 9
          : a.pos[i];
        const [v, w] = pos(i, dest);
        const k = frame && frame.after.winner === a.turn && a.turn !== i ? t * 0.6 : t;
        sprite(x + (v - x) * k, y + (w - y) * k, i);
      }
      let [x, y] = pos(a.turn, a.pos[a.turn]);
      x += 36;
      y += a.turn ? 27 : -27;
      if (frame) {
        const [v, w] = pos(1 - a.turn, frame.m % 9),
          arc = Math.sin(t * Math.PI) * [82, 40, 12, 8][Math.floor(frame.m / 9)];
        const dx = x + (v - x) * t,
          dy = y + (w - y) * t;
        dot(dx, dy, 6, '#14294399');
        x = dx;
        y = dy - arc;
      } else if (review < 0 && !r.points.includes(5)) {
        const [v, w] = pos(1 - r.turn, aim);
        for (let i = 1; i < 14; i++) dot(x + ((v - x) * i) / 14, y + ((w - y) * i) / 14, 3, gold);
      }
      for (let j = -1; j <= 1; j++) line(x, y, x + 6 * j, y + (a.turn ? -12 : 12), white, 3);
      dot(x, y, 5, gold);
      const msg =
        review >= 0
          ? 'Replay  ' + review + ' / ' + log.length
          : frame
            ? name(a.turn) + ' · ' + shots[Math.floor(frame.m / 9)]
            : r.points.includes(5)
              ? name(r.points.indexOf(5)) + ' · Match won'
              : r.stretched
                ? 'Stretched · slow return'
                : r.high
                  ? options(r).includes(27)
                    ? 'High return · smash ready'
                    : 'Too tired to smash'
                  : r.beat
                    ? 'Rally ' + r.beat + ' / 14'
                    : 'Serve · ' + name(r.turn);
      text(msg, 340, 25, 25, white);
      for (const [i, label] of shots.entries()) {
        const ok = options(r).some((v) => Math.floor(v / 9) === i) && review < 0;
        rect(13 + 166 * i, 513, 156, 70, !ok ? '#282b44' : shot === i ? gold : '#325869');
        text(label, 91 + 166 * i, 548, 25, !ok ? '#9392ad' : shot === i ? ink : white);
      }
    }
    function refresh(note = '', act = 0) {
      const end = r.points.includes(5),
        lock = end || review >= 0;
      metrics(
        [name(0), r.points[0]],
        [name(1), r.points[1]],
        ['Rally', r.beat + ' / 14'],
        ['Club', s.local ? 'Local' : s.page + 1 + ' / 8' + (s.wins & (1 << s.page) ? ' ✓' : '')],
      );
      score(s.wins.toString(2).split('1').length - 1, act);
      const choices = options(r);
      types.forEach((b, i) => (b.disabled = lock || !choices.some((m) => Math.floor(m / 9) === i)));
      left.disabled = right.disabled = hitBtn.disabled = lock;
      depth.disabled = lock || shot !== 3;
      back.disabled = !log.length || review >= 0;
      advice.hidden = s.local;
      advice.disabled = lock || s.local;
      prev.disabled = next.disabled = s.local;
      duel.textContent = s.local ? 'Club games' : 'Local duel';
      rewind.disabled = !log.length;
      rewind.textContent = review < 0 ? 'Replay' : 'Return';
      step.hidden = prior.hidden = review < 0;
      step.disabled = review < 0 || review >= log.length;
      prior.disabled = review <= 0;
      const outcome = end
        ? name(r.points.indexOf(5)) + ' took the match. Rematch or choose a new rival.'
        : r.reason
          ? name(r.winner) + ' scored · ' + r.reason + '. '
          : '';
      const upcoming = lock ? null : flight(r, code(shot, aim));
      const forecast = lock
        ? ''
        : shots[shot] +
          ' ' +
          ['left', 'center', 'right'][col(aim)] +
          (shot === 3 ? (row(aim) ? ' mid' : ' short') : '') +
          ' · ' +
          (upcoming.winner != null
            ? 'Point to ' + name(upcoming.winner)
            : 'Receiver has ' + upcoming.energy[1 - r.turn] + ' energy left') +
          '.';
      const msg =
        review >= 0
          ? (review ? shots[Math.floor(log[review - 1] / 9)] + ' · ' : '') +
            'Step through the match. Return to continue.'
          : outcome + (!end ? ' ' + forecast : '');
      say(note || msg);
      c.setAttribute(
        'aria-label',
        name(r.turn) +
          (end ? ' · Match over. ' : ' to play. ') +
          [0, 1]
            .map(
              (i) =>
                name(i) +
                ' at ' +
                ['front', 'middle', 'back'][row(r.pos[i])] +
                ' ' +
                ['left', 'center', 'right'][col(r.pos[i])] +
                ' with ' +
                r.energy[i] +
                ' energy. ',
            )
            .join(' ') +
          msg,
      );
      draw();
    }
    function select(t, p) {
      if (t < 0 || review >= 0 || !options(r).some((m) => Math.floor(m / 9) === t)) return;
      const d = t === 0 ? 6 : t === 2 ? 3 : 0;
      shot = t;
      aim = p ?? d + col(aim);
      frames = [];
      refresh();
    }
    function side(d) {
      if (review >= 0 || r.points.includes(5)) return;
      select(shot, row(aim) * 3 + ((col(aim) + d + 3) % 3));
    }
    function reviewAt(n) {
      frames = [];
      review = n;
      r = replay(log.slice(0, n)).r;
      refresh();
    }
    const types = shots.map((v, i) => button(v, () => select(i))),
      left = button('←', () => side(-1)),
      right = button('→', () => side(1)),
      depth = button('Depth', () => select(3, (aim + 3) % 6)),
      hitBtn = button('Hit', strike),
      advice = button('Coach', () => {
        const path = coach(r, s.page);
        if (!path) {
          refresh('No winning return found. Undo your last shot to change the rally.');
          return;
        }
        select(Math.floor(path[0] / 9), path[0] % 9);
        refresh(
          'Coach set up ' +
            shots[shot] +
            ' ' +
            ['left', 'center', 'right'][col(aim)] +
            '. Hit to follow this ' +
            path.length +
            '-shot finish.',
        );
      }),
      back = button('Undo', () => {
        do {
          log.pop();
        } while (!s.local && log.length && replay(log).r.turn);
        load();
      }),
      rewind = button('Replay', () => (review < 0 ? reviewAt(0) : load())),
      prior = button('Back', () => reviewAt(review - 1)),
      step = button('Step', () => reviewAt(review + 1)),
      duel = button('Local duel', () => {
        s.local = !s.local;
        load();
      }),
      prev = button('Previous', () => page(-1)),
      next = button('Next club', () => page(1));
    function page(d) {
      s.page = (s.page + d + 8) % 8;
      load();
      if (!log.length) refresh(rivals[s.page][2]);
    }
    button('Rematch', () => {
      s.logs[k] = [];
      load();
    });
    c.onpointerdown = (e) => {
      const [x, y] = point(e);
      if (y > 500) {
        select(Math.min(3, Math.floor(x / 170)));
        return;
      }
      if (review >= 0) return;
      for (let p = 0; p < 9; p++) {
        const [a, b] = pos(1 - r.turn, p);
        if (Math.abs(x - a) > 65 || Math.abs(y - b) > 31) continue;
        const v = shot === 3 && row(p) < 2 ? 3 : [1, 2, 0][row(p)];
        if (!options(r).includes(code(v, p))) {
          refresh('Serve with a clear or drop.');
          return;
        }
        if (p === aim && shot === v) strike();
        else select(v, p);
        return;
      }
    };
    hotkeys({
      1: () => select(0),
      2: () => select(1),
      3: () => select(2),
      4: () => select(3),
      ArrowLeft: () => left.click(),
      ArrowRight: () => right.click(),
      d: () => depth.click(),
      f: strike,
      ' ': strike,
      u: () => back.click(),
      h: () => advice.click(),
    });
    guide(
      'First to five. Tap a shot and a court target, then Hit (F). A second tap on the selected target also hits. Keys 1–4 select shots, arrows aim and D changes smash depth. Each step costs one energy. Clears and drops give a free step. Clears also recover one energy and return you to midcourt. Spending two or more on a return gives the other side an extra free step. Smash after a rally clear if unstretched. It costs two and taxes the receiver one extra. At 14 shots, more energy wins, with ties going to the striker.',
    );
    load();
    loop((dt) => {
      if (!frames.length) return;
      elapsed += dt;
      if (elapsed >= 0.37) {
        elapsed -= 0.37;
        frames.shift();
      }
      draw();
    });
  }
  if (typeof module !== 'undefined')
    module.exports = { shuttle, rivals, serve, flight, options, coach, reply, replay, rank };
  else root.Cabinets.games.shuttle = shuttle;
})(globalThis);
