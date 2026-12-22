(function (root) {
  'use strict';
  // Timed races. Road grades, wind and feed stations are common to the pack for each sector.
  const tours = [
    ['Promenade', '....F...', 9],
    ['Sunset', '..UU.DD..', 10],
    ['The pines', 'U.UFUDD.W.', 10],
    ['Salt flats', 'WWW..F.WWW.', 10],
    ['Broad pass', 'UUUDD.FUUUDD', 10],
    ['Copper Hill', 'DWWUUU.FD..UU', 11],
    ['Bay road', 'D.FWWUDDUWUF..', 9],
    ['Ridgeline', 'UUDFDUUUWFDD.WW', 10],
    ['Saint Claude', 'UWWW.DDFUUUUDDDU', 11],
    ['Highland cup', 'WWUUD.FDWWUUUFDWU.', 10],
  ];
  const terrain = { '.': 'Flat', U: 'Climb', D: 'Descent', F: 'Feed', W: 'Headwind' };
  const efforts = ['Coast', 'Tempo', 'Attack', 'Sprint'];
  const teams = ['You', 'Finch', 'Rosa', 'Ajax'];
  function start(k) {
    return {
      k,
      lap: 0,
      field: teams.map((name, i) => ({
        name,
        x: 0,
        energy: tours[k][2] + (i && k >= 5 ? 1 : 0),
        fatigue: false,
        last: 0,
      })),
    };
  }
  function effect(t, i, m) {
    const r = t.field[i],
      mark = tours[t.k][1][t.lap];
    if (!mark || !Number.isInteger(m) || m < 0 || m > 3) return null;
    const draft = t.field.some((v, j) => i !== j && v.x > r.x && v.x - r.x <= 5) && mark !== 'U';
    const cost = [-3, 0, 2, 5][m] + Number(mark === 'U' && m > 0);
    if (cost > r.energy || (m === 3 && r.fatigue)) return null;
    const gain =
      { '.': [3, 6, 9, 13], U: [1, 3, 7, 10], D: [9, 10, 11, 12], F: [3, 6, 9, 13], W: [2, 4, 6, 9] }[
        mark
      ][m] + (draft ? (mark === 'W' ? 4 : 2) : 0);
    const energy = Math.min(14, r.energy - cost + (mark === 'F' ? 4 : 0));
    return { ...r, energy, x: r.x + gain, draft, gain, last: m, fatigue: m === 3 };
  }
  function plan(t, i) {
    const road = tours[t.k][1],
      mark = road[t.lap],
      left = road.length - t.lap;
    const r = t.field[i],
      gap = Math.max(...t.field.map((p) => p.x)) - r.x;
    let preferred;
    if (!t.k && left === 1) preferred = 1;
    else if (left <= 2) preferred = 3;
    else if (mark === 'D') preferred = r.energy >= 11 ? 1 : 0;
    else if (mark === 'F' && r.energy >= 5) preferred = 3;
    else if (i === 1) preferred = r.energy > 6 && mark !== 'W' ? 3 : r.energy >= 3 ? 2 : 0;
    else if (i === 2)
      preferred = mark === 'U' ? 3 : r.energy >= 9 || gap > 7 ? 2 : r.energy <= 4 ? 0 : 1;
    else
      preferred =
        left <= 4 ? 2 : mark === 'W' && gap <= 5 ? 1 : r.energy >= 8 ? 2 : r.energy < 4 ? 0 : 1;
    if (t.k >= 6 && left > 2 && mark === 'U' && r.energy >= 3) preferred = Math.max(2, preferred);
    while (!effect(t, i, preferred)) preferred--;
    return preferred;
  }
  function advance(t, m) {
    if (!effect(t, 0, m)) return;
    return { ...t, lap: t.lap + 1, field: t.field.map((r, i) => effect(t, i, i ? plan(t, i) : m)) };
  }
  function replay(k, log) {
    let t = start(k);
    for (const v of log) t = advance(t, +v) || t;
    return t;
  }
  function margin(t) {
    return t.field[0].x - Math.max(...t.field.slice(1).map((r) => r.x));
  }
  // Forecast a promising finish by retaining pack positions and energy, not just the leader.
  function coach(t) {
    const road = tours[t.k][1];
    let states = [{ t, log: '' }];
    for (let i = t.lap; i < road.length; i++) {
      const visited = new Map();
      for (const { t, log } of states)
        for (let m = 0; m < 4; m++) {
          const v = advance(t, m);
          if (!v) continue;
          const key = v.field.map((r) => [r.x, r.energy, +r.fatigue].join('.')).join(',');
          if (!visited.has(key))
            visited.set(key, { t: v, log: log + m, rank: margin(v) + v.field[0].energy * 1.25 });
        }
      states = Array.from(visited.values())
        .sort((a, b) => b.rank - a.rank)
        .slice(0, 180);
    }
    const best = states.sort((a, b) => margin(b.t) - margin(a.t))[0];
    return { log: best.log, margin: margin(best.t) };
  }
  function velo(u) {
    const { s, say, score, metrics, button, hotkeys, canvas, loop, guide } = u;
    const { rect, line, dot, text, c, point, ctx } = canvas(
      'Timed cycling. Pick an effort along the bottom. Rider labels show distance and next effort.',
      760,
      516,
    );
    const ink = '#181b36',
      white = '#fff4db',
      gold = '#ffd264',
      mint = '#72e9c4',
      pink = '#ff8da0';
    const jerseys = [gold, '#9ae6ff', pink, mint];
    const log = () => s.logs[s.page],
      road = () => tours[s.page][1];
    let t, old, progress, advice;
    function bike(x, y, i) {
      const col = jerseys[i];
      ctx.save();
      ctx.translate(x, y);
      for (const h of [-23, 23]) {
        dot(h, 9, 16, ink);
        dot(h, 9, 12, '#71919e');
        dot(h, 9, 9, '#343452');
        dot(h, 9, 3, white);
      }
      for (const [a, b, d, e] of [
        [-23, 9, -9, -8],
        [-9, -8, 0, 9],
        [0, 9, -23, 9],
        [-9, -8, 15, -8],
        [15, -8, 23, 9],
        [15, -8, 0, 9],
        [16, -8, 16, -15],
      ])
        line(a, b, d, e, col, 3);
      line(-9, -10, 5, -23, col, 11);
      line(5, -23, 16, -14, white, 4);
      dot(10, -29, 8, white);
      rect(2, -36, 19, 6, col);
      const foot = 7 * Math.sin((i + 2) * Math.PI * progress);
      line(-9, -10, 3, -5, ink, 6);
      line(3, -5, foot, 10, ink, 5);
      line(foot, 10, foot + 7, 10, white, 3);
      ctx.restore();
    }
    function draw() {
      const track = road(),
        mark = track[t.lap];
      rect(0, 0, 760, 516, ink);
      text(tours[s.page][0], 16, 27, 25, white, 'left');
      text(mark ? terrain[mark] : 'Finish', 740, 27, 25, gold, 'right');
      const w = 730 / track.length;
      [...track].forEach((m, i) => {
        const x = 15 + w * i,
          y = 78;
        rect(x, 53, w - 3, 49, t.lap === i ? gold : t.lap > i ? '#303349' : '#494b70');
        const col = i === t.lap ? ink : m === 'F' ? mint : m === 'W' ? pink : white;
        if (m === 'U' || m === 'D')
          line(x + 7, y + (m === 'U' ? 10 : -10), x + w - 10, y + (m === 'U' ? -10 : 10), col, 5);
        else text(m === 'F' ? '+4' : m === 'W' ? '«' : '—', x + w / 2 - 2, y, 22, col);
      });
      const where = t.field.map((p, i) => p.x + (old.field[i].x - p.x) * (1 - progress));
      const lead = Math.max(...where),
        scale = Math.min(19, 343 / Math.max(1, lead - Math.min(...where)));
      for (let i = 0; i < 4; i++) {
        const y = 148 + 66 * i,
          r = t.field[i],
          x = 567 - (lead - where[i]) * scale;
        rect(0, y - 36, 760, 64, i % 2 ? '#373b56' : '#31354d');
        rect(0, y - 36, 176, 64, '#20243f');
        for (let j = 0; j < 9; j++) rect(184 + j * 50 - ((lead * 3) % 50), y + 24, 28, 3, '#ffffff44');
        if (mark && effect(t, i, 0).draft)
          for (let h = 0; h < 3; h++) line(x + 42, y - 14 + h * 9, x + 63, y - 14 + h * 9, mint, 3);
        bike(x, y, i);
        text(r.name, 13, y - 14, 23, jerseys[i], 'left');
        text(r.x + 'm', 163, y - 14, 22, white, 'right');
        for (let j = 0; j < 14; j++)
          rect(13 + 11 * j, y + 7, 8, 10, j < r.energy ? jerseys[i] : '#464760');
        const label = !mark
          ? r.x === Math.max(...t.field.map((p) => p.x))
            ? 'Lead'
            : '–' + (Math.max(...t.field.map((p) => p.x)) - r.x) + 'm'
          : i
            ? efforts[plan(t, i)]
            : effect(t, i, 0).draft
              ? 'Draft'
              : r.fatigue
                ? 'Cooling'
                : 'Pick';
        text(label, 744, y - 3, 23, i ? white : gold, 'right');
      }
      text(
        mark ? 'Distance gained  /  Energy left' : 'Race over  •  Rewind or change stage',
        380,
        395,
        22,
        white,
      );
      efforts.forEach((m, i) => {
        const v = effect(t, 0, i),
          x = 7 + 188 * i;
        rect(x, 416, 181, 91, v ? '#354a62' : '#292d42');
        text(i + 1 + ' ' + m, x + 90, 441, 23, v ? gold : '#8992a8');
        text(
          v
            ? '+' + v.gain + 'm / ' + v.energy
            : mark
              ? i === 3 && t.field[0].fatigue
                ? 'Rest'
                : 'Tired'
              : '—',
          x + 90,
          479,
          22,
          v ? mint : '#8992a8',
        );
      });
    }
    function refresh(msg, action = 0) {
      const mark = road()[t.lap],
        p = t.field[0],
        gap = margin(t);
      if (!mark && gap > 0) s.best[s.page] = Math.max(p.x, s.best[s.page]);
      metrics(
        ['Stage', s.page + 1 + '/10'],
        ['Energy', p.energy + '/14'],
        ['Lead', (gap > 0 ? '+' : '') + gap + 'm'],
        ['Win best', s.best[s.page] ? s.best[s.page] + 'm' : '—'],
      );
      say(
        msg ||
          (!mark
            ? gap > 0
              ? 'Victory by ' + gap + 'm. Try to beat your winning distance.'
              : gap === 0
                ? 'Dead heat! Rewind to find one more metre.'
                : 'Behind by ' + -gap + 'm. Rewind and time your break.'
            : t.lap +
              1 +
              '/' +
              road().length +
              ' · ' +
              (effect(t, 0, 0).draft
                ? 'Draft active. Gain ' + (mark === 'W' ? 4 : 2) + ' extra metres. '
                : mark === 'U'
                  ? 'No drafting uphill. Pedaling costs one extra energy. '
                  : mark === 'D'
                    ? 'Recover downhill with a coast. '
                    : mark === 'F'
                      ? 'Feed stop restores four energy. '
                      : 'Watch the rival plans on the right. ') +
              (p.fatigue ? 'Sprint needs a turn to cool.' : 'Tap an effort to ride.')),
      );
      score(s.best.filter(Boolean).length, action);
      draw();
    }
    function start() {
      old = t = replay(s.page, log());
      progress = 1;
      advice = '';
      refresh();
    }
    function ride(m) {
      const next = advance(t, m);
      if (!next) return;
      old = t;
      t = next;
      progress = 0;
      s.logs[s.page] += m;
      advice = advice[0] === String(m) ? advice.slice(1) : '';
      refresh('', 1);
    }
    function hint() {
      if (!road()[t.lap]) return;
      if (!advice) advice = coach(t).log;
      const gap = margin(replay(s.page, log() + advice));
      refresh(
        'Coach suggests ' +
          efforts[+advice[0]] +
          '. Forecast ' +
          (gap > 0
            ? 'lead of ' + gap + 'm.'
            : gap === 0
              ? 'a tie. Try rewinding.'
              : 'short by ' + -gap + 'm. Try rewinding.'),
      );
    }
    const page = (d) => () => {
      s.page = (s.page + 10 + d) % 10;
      start();
    };
    const back = () => {
        s.logs[s.page] = log().slice(0, -1);
        start();
      },
      reset = () => {
        s.logs[s.page] = '';
        start();
      };
    button('Coach', hint);
    button('Rewind', back);
    button('Restart stage', reset);
    button('Previous', page(-1));
    button('Next stage', page(1));
    hotkeys({
      1: () => ride(0),
      2: () => ride(1),
      3: () => ride(2),
      4: () => ride(3),
      h: hint,
      z: back,
      r: reset,
      n: page(1),
      p: page(-1),
    });
    c.onpointerdown = (e) => {
      const [x, y] = point(e);
      if (y > 411) ride(Math.min(3, Math.floor(x / 190)));
    };
    loop((dt) => {
      if (progress < 1) {
        progress = Math.min(1, progress + dt * 2.8);
        draw();
      }
    });
    guide(
      'Cover the most ground by the final sector. Choose 1–4 or tap an effort. Coast restores three energy. Sprint needs a turn to recover. Follow within 1–5m for a draft bonus, doubled in headwinds («) and lost uphill. Slopes show climbs and descents. Feed (+4) refills everyone. H gives coaching, Z rewinds, N/P switch stages.',
    );
    start();
  }
  if (typeof module !== 'undefined')
    module.exports = { velo, tours, start, effect, advance, plan, margin, coach, replay };
  else root.Cabinets.games.velo = velo;
})(globalThis);
