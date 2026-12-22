(function (root) {
  'use strict';
  const moves = ['Step', 'Retreat', 'Thrust', 'Lunge', 'Parry', 'Feint'];
  const cost = [0, 0, 1, 2, 1, 1];
  const rivals = [
    ['Finch', 3, 'Opens aggressively. Parry the long blade.', ['330', '320', '032', '023']],
    ['Gull', 5, 'Steps in, then strikes twice.', ['022', '032', '003', '230']],
    ['Stoat', 3, 'Loves to parry up close. Try a feint.', ['442', '040', '424', '244']],
    ['Fox', 4, 'Tries to draw a parry with a feint.', ['052', '053', '523', '552']],
    ['Lark', 5, 'Retreats to lunge range and returns.', ['132', '031', '313', '213']],
    ['Heron', 3, 'Patient on defense. Punishes a missed attack.', ['143', '124', '423', '241']],
    ['Rook', 4, 'Studies your last exchange. Vary your opening.', ['032', '243', '425', '513']],
    ['Lynx', 5, 'Anticipates repeated sequences and closes distance.', ['034', '025', '003', '452']],
  ];
  function start(i) {
    const gap = rivals[i][1];
    return {
      x: [Math.floor((10 - gap) / 2), Math.floor((10 - gap) / 2) + gap],
      energy: [4, 4],
      points: [0, 0],
      round: 0,
    };
  }
  function room(energy, seq) {
    for (const v of seq) {
      const n = Number(v);
      if (!/^[0-5]$/.test(v) || cost[n] > energy) return -1;
      energy = Math.min(4, energy - cost[n] + Number(n === 1));
    }
    return energy;
  }
  function beat(state, a, b) {
    const s = {
      ...state,
      points: state.points.slice(),
      energy: [room(state.energy[0], a), room(state.energy[1], b)],
    };
    if (s.energy.includes(-1)) return null;
    const plan = [+a, +b],
      x = state.x.slice();
    for (let i = 0; i < 2; i++)
      if (plan[i] === 1) x[i] = i ? Math.min(10, x[i] + 1) : Math.max(0, x[i] - 1);
    const space = x[1] - x[0] - 1;
    if (space >= Number(plan[0] === 0) + Number(plan[1] === 0)) {
      if (plan[0] === 0) x[0]++;
      if (plan[1] === 0) x[1]--;
    }
    s.x = x;
    const gap = x[1] - x[0];
    const hit = plan.map((m, i) =>
      m === 2 ? gap <= 2 : m === 3 ? gap >= 2 && gap <= 3 : m === 5 && gap <= 2 && plan[1 - i] === 4,
    );
    let winner = -1,
      msg = gap > 3 ? 'Out of reach' : 'Footwork';
    if (hit[0] && hit[1]) {
      if (a === b) msg = 'Blades clash';
      else {
        winner = a === '2' ? 0 : 1;
        msg = 'Quick thrust';
      }
    } else if (hit[0] || hit[1]) {
      const i = hit[0] ? 0 : 1;
      if (plan[i] === 5) {
        winner = i;
        msg = 'Feint beats parry';
      } else if (plan[1 - i] === 4) {
        winner = 1 - i;
        msg = 'Riposte';
      } else {
        winner = i;
        msg = moves[plan[i]];
      }
    } else if (plan.some((m) => m >= 2)) msg = 'No touch';
    if (winner !== -1) s.points[winner]++;
    return { s, winner, msg, plan };
  }
  function outcome(s) {
    if (!s.points.includes(3) && s.round < 9) return null;
    return s.points[0] === s.points[1] ? 2 : Number(s.points[1] > s.points[0]);
  }
  function exchange(state, a, b) {
    if (
      outcome(state) !== null ||
      [a, b].some((v, i) => typeof v !== 'string' || v.length !== 3 || room(state.energy[i], v) < 0)
    )
      return null;
    let s = state;
    const steps = [];
    for (let i = 0; i < 3; i++) {
      const step = beat(s, a[i], b[i]);
      steps.push(step);
      s = step.s;
      if (s.points.includes(3)) break;
    }
    return { steps, s: { ...s, energy: s.energy.map((v) => Math.min(4, v + 2)), round: s.round + 1 } };
  }
  function replay(i, log) {
    let s = start(i);
    const history = [];
    for (let n = 0; n + 6 <= log.length; n += 6) {
      const a = log.slice(n, n + 3),
        b = log.slice(n + 3, n + 6),
        fight = exchange(s, a, b);
      if (!fight) break;
      history.push({ ...fight, a, b, before: s });
      s = fight.s;
    }
    return { s, history };
  }
  function plans(energy) {
    const list = [];
    for (let n = 0; n < 216; n++) {
      const seq = n.toString(6).padStart(3, '0');
      if (room(energy, seq) >= 0) list.push(seq);
    }
    return list;
  }
  function fit(energy, seq) {
    let v = '';
    for (const move of seq) v += room(energy, v + move) < 0 ? '1' : move;
    return v;
  }
  // The opponent commits before the player begins typing. Later rivals weigh
  // several plausible openings and can only observe completed exchanges.
  function opponent(i, { s, history }) {
    const scripts = rivals[i][3],
      round = s.round;
    if (i < 4) return fit(s.energy[1], scripts[round % 4]);
    const expected = ['022', '034', '423', '113', '052', '302'];
    if (history.length) {
      const last = history.at(-1).a;
      expected.push(last, last);
      if (i > 5) expected.push(last, last, ...history.slice(-3).map((h) => h.a));
    }
    const samples = expected.map((v) => fit(s.energy[0], v));
    let best = -Infinity,
      choice;
    const pool = i < 6 ? scripts.map((v) => fit(s.energy[1], v)) : plans(s.energy[1]);
    for (const plan of pool) {
      let total = plan === scripts[round % 4] ? 1 : 0;
      for (const v of samples) {
        const r = exchange(s, v, plan).s;
        const gap = r.x[1] - r.x[0];
        total += 9 * (r.points[1] - r.points[0]) + r.energy[1] * 0.4 - Math.abs(2 - gap) * 0.6;
        if (outcome(r) === 1) total += 20;
        if (outcome(r) === 0) total -= 20;
      }
      if (total > best) {
        choice = plan;
        best = total;
      }
    }
    return choice;
  }
  function foil(u) {
    const { s, canvas, stage, el, button, keys, metrics, score, guide, hotkeys, say, loop } = u;
    const { c, point, text, rect, line, dot, bg } = canvas(
      'Fencing piste. Program three beats with the move buttons. Tap an empty beat to review the rules.',
      710,
      384,
    );
    const ink = '#131930',
      blue = '#75d8ff',
      coral = '#ff8e88',
      paper = '#fff5da',
      gold = '#ffda76',
      green = '#91efb4';
    const actions = el('div', stage);
    Object.assign(actions.style, {
      display: 'flex',
      flexWrap: 'wrap',
      justifyContent: 'center',
      gap: '5px',
      padding: '8px 3px',
      background: '#242540',
    });
    const choices = moves.map((m, i) =>
      button(
        i + 1 + ' ' + m + ' ' + (i === 1 ? '+1' : cost[i] ? '−' + cost[i] : '0'),
        () => add(i),
        actions,
      ),
    );
    const go = button('Fence', commit, keys, 'primary'),
      erase = button('Erase', remove),
      review = button('Replay', again),
      rules = button('Moves', toggleRules),
      scout = button('Scout', reveal),
      restart = button('Rematch', reset),
      local = button('Two players', changeMode),
      prev = button('‹ Rival', () => change(-1)),
      next = button('Rival ›', () => change(1));
    let r,
      b,
      book = false,
      ask = false,
      film = null,
      passing = false;
    const slot = () => s.page + (s.local ? 8 : 0),
      log = () => s.logs[slot()],
      draft = () => s.drafts[slot()],
      end = () => outcome(r.s) !== null;
    const player = () => Number(s.local && draft().length >= 3 && s.ready[s.page]);
    const hand = () => draft().slice(player() * 3);
    const side = (i) => (i ? (s.local ? 'Rose' : rivals[s.page][0]) : 'Sky');
    function load() {
      r = replay(s.page, log());
      s.logs[slot()] = log().slice(0, r.history.length * 6);
      if (!s.local) b = end() ? '' : opponent(s.page, r);
      if (
        end() ||
        room(r.s.energy[0], draft().slice(0, 3)) < 0 ||
        room(r.s.energy[1], draft().slice(3)) < 0
      ) {
        s.drafts[slot()] = '';
        if (s.local) s.ready[s.page] = 0;
      }
      passing = s.local && draft().length >= 3 && !!s.ready[s.page];
      book = false;
      film = null;
      update();
    }
    function change(d) {
      if (!film && rivals[s.page + d]) {
        s.page += d;
        load();
      }
    }
    function changeMode() {
      if (!film) {
        s.local = !s.local;
        load();
      }
    }
    function reset() {
      if (film) return;
      if (!end() && (draft() || log()) && !ask) {
        update('Rematch again to clear this bout. Earned medals stay.', true);
        return;
      }
      s.logs[slot()] = s.drafts[slot()] = '';
      if (s.local) s.ready[s.page] = 0;
      else s.scouted[s.page] = 0;
      load();
    }
    function toggleRules() {
      if (film || passing) return;
      book = !book;
      update();
    }
    function reveal() {
      if (film || passing || s.local || s.page < 2 || end()) return;
      s.scouted[s.page] = 1;
      book = false;
      update();
    }
    function add(i) {
      if (film || passing || book || end() || hand().length === 3) return;
      if (room(r.s.energy[player()], hand() + i) < 0) {
        update('Not enough energy. Retreat to recover one, or step for free.');
        return;
      }
      s.drafts[slot()] += i;
      update();
    }
    function remove() {
      if (!film && !passing && !book && hand()) {
        s.drafts[slot()] = draft().slice(0, -1);
        update();
      }
    }
    function commit() {
      if (film) {
        finish();
        return;
      }
      if (book) {
        toggleRules();
        return;
      }
      if (end()) return;
      if (passing) {
        passing = false;
        update();
        return;
      }
      if (hand().length !== 3) {
        update('Choose three moves. Each number beside a move shows its energy change.');
        return;
      }
      if (s.local && !player()) {
        s.ready[s.page] = 1;
        passing = true;
        update();
        return;
      }
      const code = draft() + (s.local ? '' : b);
      if (!exchange(r.s, code.slice(0, 3), code.slice(3))) return;
      s.logs[slot()] += code;
      s.drafts[slot()] = '';
      if (s.local) s.ready[s.page] = 0;
      r = replay(s.page, log());
      if (!s.local && outcome(r.s) === 0) {
        const rank = s.scouted[s.page] ? 1 : r.s.points[1] ? 2 : 3;
        s.medals[s.page] = Math.max(rank, s.medals[s.page]);
      }
      score(s.medals.filter(Boolean).length, 1);
      again();
    }
    function again() {
      if (!r.history.length || film || passing) return;
      film = { t: 0, fight: r.history.at(-1) };
      book = false;
      update();
    }
    function finish() {
      film = null;
      if (!s.local && !end()) b = opponent(s.page, r);
      const fight = r.history.at(-1);
      update(
        end()
          ? ''
          : fight.steps.map((v) => v.msg + (v.winner < 0 ? '' : ' · ' + side(v.winner))).join('  /  '),
      );
    }
    function update(msg = '', confirm = false) {
      ask = confirm;
      const done = end(),
        during = !!film,
        who = player(),
        left = room(r.s.energy[who], hand()),
        busy = during || passing;
      const a = film ? film.fight.before : r.s;
      metrics(
        ['Rival', s.local ? 'Local' : s.page + 1 + '/8'],
        ['Exchange', Math.min(9, a.round + 1) + '/9'],
        ['Score', a.points.join(' – ')],
        ['Gap', a.x[1] - a.x[0]],
      );
      choices.forEach((v, i) => {
        v.disabled = busy || book || done || hand().length >= 3 || cost[i] > left;
      });
      go.textContent = during
        ? 'Skip'
        : book
          ? 'Back'
          : passing
            ? 'Ready, Rose'
            : s.local && !who
              ? 'Seal plan'
              : 'Fence';
      go.disabled = !busy && !book && (done || hand().length !== 3);
      erase.disabled = busy || done || book || !hand();
      review.disabled = busy || !r.history.length;
      rules.disabled = busy;
      rules.textContent = book ? 'Close moves' : 'Moves';
      scout.disabled = busy || s.local || s.page < 2 || done || !!s.scouted[s.page];
      scout.textContent = !s.local && s.scouted[s.page] ? 'Scouted' : 'Scout';
      restart.textContent = ask ? 'Confirm rematch' : 'Rematch';
      restart.disabled = during;
      local.disabled = during;
      local.textContent = s.local ? 'Solo' : 'Two players';
      prev.disabled = during || !s.page;
      next.disabled = during || s.page === 7;
      next.className = done && outcome(r.s) === 0 && !s.local ? 'primary' : '';
      const winner = outcome(r.s);
      say(
        msg ||
          (during
            ? 'Watch the footwork and touches, or skip to the next exchange.'
            : passing
              ? 'Sky’s plan is sealed. Pass the device to Rose, then press Ready.'
              : book
                ? 'Movement happens first. At gap 2 a thrust beats a lunge. Equal attacks clash. A parry counters either attack.'
                : done
                  ? (winner === 2 ? 'Draw!' : side(winner) + ' wins!') +
                    (!s.local && winner === 0
                      ? ' ' +
                        ['', 'Bronze', 'Silver', 'Gold'][s.scouted[s.page] ? 1 : r.s.points[1] ? 2 : 3] +
                        ' medal.'
                      : ' Try a rematch.')
                  : s.local
                    ? side(who) + ' chooses three moves. Energy remaining ' + left + '.'
                    : !s.page && !log()
                      ? 'Finch will lunge twice. Try Parry, Parry, Thrust. The first to three touches wins.'
                      : rivals[s.page][2] +
                        ' ' +
                        (s.scouted[s.page]
                          ? 'Scouting limits this bout to bronze.'
                          : 'Choose three moves.')),
      );
      score(s.medals.filter(Boolean).length);
      draw();
    }
    function fencer(pos, d, y, col, m, phase, hit, distance, scored) {
      const x = 65 + pos * 58,
        reach = scored
          ? distance - 7
          : Math.min(distance - 9, m === 3 ? 162 : m === 2 ? 106 : m === 5 ? 75 : 52),
        lean = m === 3 ? 23 : m === 2 ? 12 : 0;
      const chest = x + d * lean * phase;
      const extend = (reach - 44) * phase;
      const h =
        m === 4 ? -52 * phase * (scored ? Math.max(0, 1 - phase * 1.5) : 1) : m === 5 ? 19 * phase : 0;
      for (const q of [-1, 1]) {
        const foot = x + q * (15 + phase * lean * 0.55);
        line(chest, y - 41, foot + 7 * d, y - 21, col, 9);
        line(foot + 7 * d, y - 21, foot, y, col, 8);
        line(foot - 5, y, foot + 8, y, ink, 7);
      }
      line(chest, y - 38, chest, y - 70, col, 18);
      line(chest, y - 62, chest - 19 * d, y - 44, col, 7);
      dot(chest, y - 83, 16, col);
      rect(chest + (d === 1 ? -1 : -15), y - 90, 16, 11, ink);
      const hand = chest + d * (20 + phase * lean * 0.3);
      line(chest, y - 64, hand, y - 57, col, 8);
      line(hand, y - 58, x + d * (44 + extend), y - 64 + h, paper, 3);
      dot(hand, y - 58, 6, gold);
      if (hit) {
        for (let i = 0; i < 8; i++) {
          const angle = (i * Math.PI) / 4;
          line(
            chest + 18 * Math.cos(angle),
            y - 59 + 18 * Math.sin(angle),
            chest + 31 * Math.cos(angle),
            y - 59 + 31 * Math.sin(angle),
            gold,
            4,
          );
        }
      }
    }
    function draw() {
      bg(ink);
      if (passing) {
        text('PLAN SEALED', 355, 144, 35, blue);
        text('Pass to Rose', 355, 206, 32, coral);
        text('Press Ready to begin', 355, 261, 23, paper);
        return;
      }
      if (book) {
        text('BLADE SCHOOL', 355, 31, 27, gold);
        [
          'Step     · Close the gap by 1',
          'Retreat  · Move back 1 and gain energy',
          'Thrust   · Hits at gap 1 or 2',
          'Lunge    · Hits at gap 2 or 3',
          'Parry    · Counter an incoming hit',
          'Feint    · Beats parry at gap 1 or 2',
        ].forEach((v, i) => text(v, 39, 88 + i * 46, 24, i % 2 ? paper : blue, 'left'));
        text('Recover 2 energy between exchanges.', 355, 360, 22, gold);
        return;
      }
      const fight = film?.fight,
        step = film ? Math.floor(film.t) : 0,
        frame = fight?.steps[step],
        f = film ? film.t - step : 0;
      const a = frame ? (step ? fight.steps[step - 1].s : fight.before) : r.s;
      const phase = Math.sin(Math.PI * Math.max(0, (f - 0.2) / 0.8));
      const stage = frame && f >= 0.55 ? frame.s : a;
      text('SKY  ' + stage.points[0], 22, 27, 27, blue, 'left');
      text(side(1).toUpperCase() + '  ' + stage.points[1], 689, 27, 27, coral, 'right');
      text(frame ? frame.msg.toUpperCase() : end() ? 'BOUT OVER' : 'FIRST TO 3', 355, 27, 22, gold);
      for (let i = 0; i < 13; i++) {
        rect(i * 62 - 21, 57, 24, 135, '#243149');
        rect(i * 62 - 25, 59, 32, 9, '#364760');
      }
      rect(0, 189, 710, 22, '#71839a');
      rect(0, 189, 710, 4, paper);
      for (let i = 0; i <= 10; i++) rect(63 + 58 * i, 190, 4, 14, ink);
      for (let i = 0; i < 2; i++) {
        const x = a.x[i] + (frame ? frame.s.x[i] - a.x[i] : 0) * Math.min(1, f * 3);
        fencer(
          x,
          i ? -1 : 1,
          186,
          i ? coral : blue,
          frame?.plan[i],
          phase,
          frame && frame.winner === 1 - i && f > 0.45 && f < 0.85,
          frame ? (frame.s.x[1] - frame.s.x[0]) * 58 : 174,
          frame?.winner === i,
        );
      }
      const reveal = s.page < 2 || s.scouted[s.page] ? 3 : s.page < 6 ? 2 : 1;
      const seq = film
        ? [fight.a, fight.b]
        : end()
          ? [r.history.at(-1).a, r.history.at(-1).b]
          : s.local
            ? [player() ? '***' : hand(), player() ? hand() : '***']
            : [hand(), b.slice(0, reveal) + '?'.repeat(3 - reveal)];
      for (let i = 0; i < 2; i++) {
        const y = 244 + i * 61,
          col = i ? coral : blue;
        const power = !film && !end() && player() === i ? room(a.energy[i], hand()) : stage.energy[i];
        text(side(i), 16, y - 8, 22, col, 'left');
        for (let j = 0; j < 4; j++) rect(16 + 23 * j, y + 9, 18, 8, power > j ? col : '#424362');
        for (let j = 0; j < 3; j++) {
          const x = 125 + j * 193,
            code = seq[i][j];
          rect(x, y - 24, 184, 48, film && step === j ? col : '#30314b');
          text(
            code === undefined
              ? '—'
              : code === '*'
                ? 'Sealed'
                : code === '?'
                  ? '?'
                  : moves[Number(code)],
            x + 92,
            y,
            24,
            film && step === j ? ink : paper,
          );
        }
      }
      text(
        film
          ? 'BEAT ' + (step + 1)
          : s.local
            ? 'LOCAL DUEL'
            : end()
              ? 'BEST MEDAL · ' + ['NONE', 'BRONZE', 'SILVER', 'GOLD'][s.medals[s.page]]
              : s.page < 2
                ? 'RIVAL PLAN VISIBLE'
                : s.scouted[s.page]
                  ? 'SCOUTED · BRONZE LIMIT'
                  : 'SCOUT REVEALS ? · BRONZE LIMIT',
        355,
        357,
        21,
        gold,
      );
    }
    c.onpointerdown = (e) => {
      if (point(e)[1] > 212) toggleRules();
    };
    hotkeys({
      ...Object.fromEntries(moves.map((_, i) => [i + 1, () => add(i)])),
      x: commit,
      z: remove,
      r: reset,
      b: () => change(-1),
      n: () => change(1),
      m: toggleRules,
      v: again,
      h: reveal,
      l: changeMode,
    });
    guide(
      'Pick three moves using buttons or keys 1–6. Read the gap and watch the rival’s visible beats. X locks or skips. Z erases. M shows reach and counters. V replays. Win three touches or lead after nine exchanges. A shutout earns gold. H scouts hidden moves for a bronze cap. L toggles pass-and-play with separate saved bouts. B and N change rivals.',
    );
    load();
    loop((dt) => {
      if (!film) return;
      film.t += dt * 1.12;
      if (film.t >= film.fight.steps.length) finish();
      else draw();
    });
  }
  if (typeof module !== 'undefined')
    module.exports = { foil, beat, room, exchange, outcome, start, opponent, replay, plans };
  else root.Cabinets.games.foil = foil;
})(globalThis);
