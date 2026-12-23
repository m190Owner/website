(function (root) {
  'use strict';
  const dir = [-9, 1, 9, -1],
    words = ['North', 'East', 'South', 'West'];
  function rink([name, home, posts, marks, par]) {
    return { name, home, posts, marks, par, full: (1 << marks.length) - 1 };
  }
  const inside = (f, p) => p >= 9 && p < 54 && p % 9 !== 0 && p % 9 !== 8 && !f.posts.includes(p);
  const start = (f) => ({ p: f.home, ice: 0, wet: [] });
  function sweep(f, q, d) {
    const p = q.p + dir[d % 4];
    if (!inside(f, p) || q.wet.includes(p)) return null;
    const fresh = d < 4 ? [p + dir[(d + 1) % 4], p + dir[(d + 3) % 4]].filter((x) => inside(f, x)) : [];
    let ice = q.ice;
    for (const x of fresh) {
      const i = f.marks.indexOf(x);
      if (i >= 0) ice |= 1 << i;
    }
    return { p, ice, wet: fresh };
  }
  const done = (f, q) => q.p === f.home && q.ice === f.full;
  function replay(f, log) {
    let q = start(f);
    for (const d of log) {
      if (done(f, q)) return null;
      q = sweep(f, q, d);
      if (!q) return null;
    }
    return q;
  }
  function plan(f, q = start(f)) {
    const pool = [{ q, path: '' }],
      seen = new Set();
    for (let i = 0; i < pool.length; i++) {
      const { q, path } = pool[i];
      if (done(f, q)) return [...path].map(Number);
      for (let d = 0; d < 8; d++) {
        const v = sweep(f, q, d);
        if (!v) continue;
        const code = (v.ice * 54 + v.p) * 3 + (d < 4 ? d % 2 : 2);
        if (seen.has(code)) continue;
        seen.add(code);
        pool.push({ q: v, path: path + d });
      }
    }
    return null;
  }
  const rinks = [
    ['Blue line', 28, [], [20, 21, 22, 23], 8],
    ['Corner kick', 10, [], [11, 19, 31, 40], 10],
    ['The slot', 13, [29, 31, 33], [12, 14, 23, 47, 49, 51], 16],
    ['Net practice', 31, [20, 24, 38, 42], [11, 15, 47, 51, 29, 33], 18],
    ['Two wings', 49, [], [10, 16, 46, 52], 22],
    ['Keyhole', 28, [22, 40], [12, 15, 25, 31, 39, 42], 22],
    ['High boards', 51, [21, 23, 40], [10, 14, 16, 29, 33, 39, 41, 47], 24],
    ['The benches', 22, [19, 21, 23, 25, 37, 39, 41, 43], [10, 12, 14, 16, 28, 34, 46, 48, 50, 52], 26],
    ['Scrimmage', 10, [21, 24, 38, 41, 31], [12, 15, 20, 22, 33, 39, 40, 47, 50], 28],
    ['Last whistle', 16, [21, 22, 25, 30, 33, 40], [10, 13, 19, 24, 28, 31, 34, 37, 42, 49, 52], 28],
    ['Penalty box', 34, [12, 30, 32, 50, 23], [10, 11, 19, 21, 22, 40, 42, 49, 52], 30],
    ['Zigzag', 19, [12, 22, 32, 42], [11, 13, 15, 20, 31, 41, 49, 34], 32],
  ].map(rink);
  function icecrew(u) {
    const { canvas, s, guide, hotkeys, metrics, say, button, score } = u;
    const { c, ctx, rect, dot, text, line, point } = canvas('Ice Crew', 744, 564);
    const ink = '#122645',
      navy = '#244768',
      paper = '#ddf7ff',
      rose = '#d64067',
      mint = '#6df0d1',
      gold = '#ffcd56';
    let q,
      f,
      tip = -1,
      view = false,
      note = '';
    const log = () => s.logs[s.page],
      record = () => s.best[s.page],
      route = () => (view ? record() : log());
    const xy = (p) => [72 + ((p % 9) - 1) * 100, 96 + (Math.floor(p / 9) - 1) * 96];
    const rank = (f, r) => (!r.length ? 0 : r.length <= f.par ? 3 : r.length <= f.par + 4 ? 2 : 1);
    function draw() {
      rect(0, 0, 744, 564, ink);
      text(s.page + 1 + '/12  ' + f.name, 22, 24, 25, paper, 'left');
      text(
        view ? 'BEST ROUTE' : s.up ? 'BRUSHES UP' : 'BRUSHES DOWN',
        722,
        24,
        23,
        s.up ? gold : mint,
        'right',
      );
      rect(15, 41, 714, 494, gold);
      rect(22, 48, 700, 480, paper);
      for (let p = 10; p <= 52; p++) {
        if (!inside(f, p)) continue;
        const [x, y] = xy(p);
        rect(x - 48, y - 46, 96, 92, q.wet.includes(p) ? '#6ce2e9' : p % 2 ? '#c4eaf9' : '#caefff');
      }
      for (let i of [222, 372, 522]) rect(i - 3, 48, 6, 480, i === 372 ? '#ed527d42' : '#2178cd38');
      for (const [x, y] of [
        [372, 288],
        [135, 168],
        [609, 168],
        [135, 408],
        [609, 408],
      ]) {
        ctx.beginPath();
        ctx.arc(x, y, x === 372 ? 92 : 54, 0, 2 * Math.PI);
        ctx.strokeStyle = '#e358703d';
        ctx.lineWidth = 5;
        ctx.stroke();
      }
      for (const p of f.posts) {
        const [x, y] = xy(p);
        rect(x - 45, y - 43, 90, 86, navy);
        for (let j = 0; j < 3; j++)
          line(x - 31 + j * 23, y + 22, x - 15 + j * 23, y - 22, '#7798ad', 10);
      }
      const [home, base] = xy(f.home);
      rect(home - 39, base - 39, 78, 78, navy);
      rect(home - 33, base - 33, 66, 66, gold);
      text('IN', home, base, 31, ink);
      f.marks.forEach((p, j) => {
        const [x, y] = xy(p);
        if (q.ice & (1 << j)) {
          dot(x, y, 15, '#57abbb');
          text('✓', x, y, 23, paper);
          return;
        }
        for (let i = -1; i <= 1; i++) {
          line(x - 21 + 14 * i, y + 23, x + 14 * i, y, rose, 7);
          line(x + 14 * i, y, x + 19 + 14 * i, y - 24, rose, 7);
        }
      });
      if (view) {
        let p = f.home;
        route().forEach((d, i) => {
          const t = p + dir[d % 4],
            offset = ((i % 3) - 1) * 9;
          line(
            ...xy(p).map((n) => n + offset),
            ...xy(t).map((n) => n + offset),
            d < 4 ? '#17789f9e' : '#e78426cf',
            8,
          );
          p = t;
        });
      }
      for (const p of q.wet) {
        const [x, y] = xy(p);
        text('≈', x + 28, y - 25, 30, navy);
      }
      if (!done(f, q))
        dir.forEach((v, d) => {
          const t = sweep(f, q, d + (s.up ? 4 : 0));
          if (!t) return;
          const [a, b] = xy(t.p),
            x = a - 22,
            y = b + 21;
          dot(x, y, tip % 4 === d ? 25 : 21, tip % 4 === d ? gold : navy);
          text('↑→↓←'[d], x, y, 29, tip % 4 === d ? ink : paper);
        });
      const [x, y] = xy(q.p);
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(((route().at(-1) ?? 1) * Math.PI) / 2);
      if (view ? record().at(-1) < 4 : !s.up) {
        for (const i of [-1, 1]) {
          rect(26 * i - 8, -19, 16, 51, ink);
          rect(26 * i - 6, -16, 12, 45, mint);
        }
      }
      rect(-23, -36, 46, 72, ink);
      rect(-19, -32, 38, 64, gold);
      rect(-16, -21, 32, 16, navy);
      rect(-13, 6, 26, 18, '#f89134');
      for (const i of [-1, 1]) dot(i * 11, -29, 5, 'white');
      ctx.restore();
      if (q.p === f.home || (f.marks.includes(q.p) && !(q.ice & (1 << f.marks.indexOf(q.p))))) {
        dot(x + 31, y + 30, 17, q.p === f.home ? gold : rose);
        text(q.p === f.home ? 'IN' : '!', x + 31, y + 31, 20, ink);
      }
      text('RED = SCRATCH    ≈ = WET    IN = GARAGE', 372, 548, 19, paper);
    }
    function update(actions = 0) {
      q = replay(f, route());
      const won = done(f, q),
        missing = f.marks.filter((_, i) => !(q.ice & (1 << i)));
      if (won && !view && (!record().length || record().length > log().length))
        s.best[s.page] = log().slice();
      const stars = s.best.reduce((a, r, i) => a + rank(rinks[i], r), 0);
      metrics(
        ['Scratches', missing.length],
        ['Moves', route().length + '/' + f.par],
        ['Best', record().length || '—'],
        ['Stars', stars + '/36'],
      );
      lift.textContent = s.up ? 'Lower brushes' : 'Lift brushes';
      lift.disabled = won;
      show.disabled = !record().length;
      show.textContent = view ? 'Back to run' : 'Best route';
      undo.disabled = view || !log().length;
      arrows.forEach((b, i) => (b.disabled = won || !sweep(f, q, i)));
      advice.disabled = won;
      const status = view
        ? 'Blue marks show brushing. Orange marks show raised brushes.'
        : won
          ? 'Parked! ' + rank(f, route()) + ' of 3 stars. N for the next rink.'
          : note ||
            (!missing.length
              ? 'Ice is clean. Return to IN.'
              : s.up
                ? 'Brushes raised. Move freely after the ice dries.'
                : 'Brushes clean both sides of your landing square. Wet ice blocks one move.');
      say(status);
      const pos = (p) => 'ABCDEFG'[(p % 9) - 1] + Math.floor(p / 9);
      c.setAttribute(
        'aria-label',
        f.name +
          '. ' +
          status +
          ' Truck ' +
          pos(q.p) +
          ', garage ' +
          pos(f.home) +
          ', scratches ' +
          missing.map(pos).join(' ') +
          ', wet ' +
          q.wet.map(pos).join(' ') +
          ', barriers ' +
          f.posts.map(pos).join(' '),
      );
      draw();
      score(stars, actions);
    }
    function clear() {
      note = '';
      tip = -1;
    }
    function go(d) {
      if (done(f, q)) return;
      clear();
      const k = d + (s.up ? 4 : 0);
      if (!sweep(f, q, k)) {
        note = q.wet.includes(q.p + dir[d])
          ? 'Wet ice. Move elsewhere first.'
          : 'Blocked by the boards.';
        return update();
      }
      if (log().length >= 120) {
        note = 'Shift over. Undo a move or restart.';
        return update();
      }
      log().push(k);
      update(1);
    }
    function open(d) {
      view = false;
      clear();
      s.lifted[s.page] = Number(s.up);
      s.page = (s.page + d + 12) % 12;
      s.up = Boolean(s.lifted[s.page]);
      f = rinks[s.page];
      update();
    }
    const arrows = ['↑', '→', '↓', '←'].map((v, i) => button(v, () => go(i)));
    const lift = button('Lift brushes', () => {
      if (tip < 0) note = '';
      s.up = !s.up;
      update();
    });
    const undo = button('Undo', () => {
      clear();
      s.up = log().pop() >= 4;
      update();
    });
    const advice = button('Hint', () => {
      const a = plan(f, q);
      tip = a[0];
      note =
        (tip >= 4 ? 'Brushes up' : 'Brushes down') +
        ' then ' +
        words[tip % 4] +
        '. ' +
        a.length +
        (a.length === 1 ? ' move' : ' moves') +
        ' left by the shortest route.';
      update();
    });
    const show = button('Best route', () => {
      clear();
      view = !view;
      update();
    });
    const reset = button('Restart rink', () => {
      s.logs[s.page] = [];
      s.up = false;
      open(0);
    });
    button('Previous', () => open(-1));
    button('Next rink', () => open(1));
    hotkeys({
      ArrowUp: () => go(0),
      ArrowRight: () => go(1),
      ArrowDown: () => go(2),
      ArrowLeft: () => go(3),
      b: () => lift.click(),
      u: () => undo.click(),
      r: () => reset.click(),
      h: () => advice.click(),
      v: () => show.click(),
      n: () => open(1),
      j: () => open(-1),
    });
    c.onpointerdown = (e) => {
      const [x, y] = point(e);
      if (x < 22 || x >= 722 || y < 48 || y >= 528) return;
      const p = 10 + Math.floor((x - 22) / 100) + 9 * Math.floor((y - 48) / 96);
      if (p === q.p) return lift.click();
      const d = dir.indexOf(p - q.p);
      if (d >= 0) go(d);
    };
    guide(
      'Drive with arrows or tap beside the truck. Moving horizontally sweeps above and below the new square. Moving vertically sweeps left and right. The truck never cleans directly underneath. Fresh ice blocks turns for one step. Tap the truck or B to lift both brushes before a tight turn. Clear all red scratches and park at IN. Meet par for three stars. H hints, U undoes, R restarts, V shows your record, J/N switch rinks.',
    );
    rinks.forEach((g, i) => {
      if (!replay(g, s.logs[i])) s.logs[i] = [];
      const bestRun = replay(g, s.best[i]);
      if (!bestRun || !done(g, bestRun)) s.best[i] = [];
    });
    open(0);
  }
  if (typeof module !== 'undefined')
    module.exports = { icecrew, rinks, plan, replay, sweep, start, done };
  else root.Cabinets.games.icecrew = icecrew;
})(globalThis);
