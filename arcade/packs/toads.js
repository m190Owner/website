(function (root) {
  'use strict';
  const tracks = [
    ['Mill Pond', [], []],
    ['Rushes', [3, 9, 14], [6, 12]],
    ['Tea garden', [2, 7, 10], [5, 8, 13]],
    ['Reed bend', [4, 8, 15], [3, 7, 12]],
    ['Rills', [1, 6, 13], [4, 9, 14]],
    ['Quarry', [3, 7, 11, 16], [1, 5, 9, 14]],
    ['Dusk', [2, 5, 12, 15], [3, 7, 9, 13]],
    ['High marsh', [1, 4, 10, 14], [2, 6, 8, 12, 15]],
  ];
  const names = ['Pip', 'Dot', 'Red', 'Bud'];
  function start(k) {
    return { k, p: [0, 0, 0, 0], order: '0123', hands: [15, 15], turn: 0 };
  }
  const player = (a) => a.turn % 2;
  function moves(a) {
    const m = [];
    if (a.turn >= 16) return m;
    for (let j = 0; j < 8; j++) if (a.hands[player(a)] & (1 << (j % 4))) m.push(j);
    return m;
  }
  function ride(a, id) {
    const x = a.p[id];
    return x === 0
      ? String(id)
      : [...a.order.slice(a.order.indexOf(id))].filter((v) => a.p[v] === x).join('');
  }
  function landing(a, m) {
    const who = player(a) * 2 + (m >> 2),
      raw = a.p[who] + 1 + (m % 4),
      [, plus, minus] = tracks[a.k];
    const offset = plus.includes(raw) ? 2 : minus.includes(raw) ? -1 : 0;
    return { who, raw, offset, pos: raw + offset, stack: ride(a, who) };
  }
  function play(a, m) {
    const b = { ...a, hands: [...a.hands], p: [...a.p], turn: a.turn + 1 },
      r = landing(a, m);
    if (r.pos !== a.p[r.who]) {
      for (const i of r.stack) b.p[i] = r.pos;
      b.order = [...a.order].filter((c) => !r.stack.includes(c)).join('') + r.stack;
    }
    b.hands[player(a)] ^= 1 << (m % 4);
    if (!b.hands[player(a)]) b.hands[player(a)] = 15;
    return b;
  }
  function scoreTeam(a, t) {
    const i = t * 2,
      x = a.p[i],
      y = a.p[i + 1];
    return x + y + Math.min(x, y);
  }
  const margin = (a) => scoreTeam(a, 0) - scoreTeam(a, 1);
  function replay(k, log) {
    let a = start(k);
    for (const ch of log) {
      if (!moves(a).includes(+ch)) break;
      a = play(a, +ch);
    }
    return a;
  }
  function value(a) {
    if (a.turn === 16) return margin(a) * 10;
    let v = margin(a) * 10;
    for (let i = 0; i < 4; i++) {
      const stack = ride(a, i);
      for (let j = 1; j < stack.length; j++) if (+stack[j] >> 1 !== i >> 1) v += i < 2 ? -18 : 18;
    }
    return v;
  }
  function search(a, depth, lo, hi) {
    if (!depth || a.turn >= 16) return value(a);
    const max = !player(a);
    let v = max ? -Infinity : Infinity;
    for (const m of moves(a)) {
      const b = search(play(a, m), depth - 1, lo, hi);
      if (max) {
        v = Math.max(v, b);
        lo = Math.max(lo, v);
      } else {
        v = Math.min(v, b);
        hi = Math.min(hi, v);
      }
      if (hi <= lo) break;
    }
    return v;
  }
  function choose(a, depth) {
    let best = null,
      v = -Infinity;
    for (const m of moves(a)) {
      const w = (player(a) ? -1 : 1) * search(play(a, m), depth - 1, -Infinity, Infinity);
      if (w > v) {
        v = w;
        best = m;
      }
    }
    return best;
  }
  const difficulty = (k) => [1, 1, 2, 2, 2, 3, 3, 4][k];

  function toads({ s, metrics, score, guide, hotkeys, button, canvas, say, loop }) {
    const { c, point, dot, rect, text, line, bg } = canvas(
      'The two team lanes show frog positions. Choose a frog and a jump card below to preview a ride.',
      660,
      514,
    );
    const lime = '#b6f481',
      pink = '#ff93a3',
      gold = '#ffd365',
      white = '#fff7e0',
      dark = '#14233d',
      water = '#143853',
      muted = '#94b2d9',
      colors = [lime, pink],
      blue = '#69dff1';
    let k,
      id,
      log,
      a,
      pick = 0,
      card,
      delay = 0,
      last = '',
      done;
    const label = (i) => names[+i];
    const side = (t) => (t ? 'Rose' : 'Lime');
    const team = () => player(a);
    const selected = () => team() * 2 + pick;
    const selection = () => pick * 4 + card;
    const pending = () => !s.local && team() === 1;
    const xy = (i) => [
      56 + 110 * (Math.floor(i / 6) % 2 ? 5 - (i % 6) : i % 6),
      353 - Math.floor(i / 6) * 86,
    ];
    function frog(x, y, id, r) {
      const col = colors[id >> 1];
      dot(x, y + 3, r + 2, dark);
      dot(x, y, r, col);
      for (const sign of [-1, 1]) {
        const u = x + sign * r * 0.61,
          v = y - r * 0.72;
        dot(u, v, r * 0.47, col);
        dot(u, v, r * 0.32, white);
        dot(u, v, r * 0.19, dark);
      }
      text(names[id][0], x, y + 4, Math.round(r * 1.17), dark);
    }
    function paint() {
      bg(water);
      const r = done ? null : landing(a, selection());
      const max = r ? r.pos : Math.max(...a.p),
        offset = Math.max(0, Math.ceil((max - 23) / 6) * 6);
      function at(i) {
        return xy(i - offset);
      }
      for (let i = offset; i < offset + 23; i++) line(...at(i), ...at(i + 1), '#527986', 7);
      for (let i = offset; i <= offset + 23; i++) {
        const [x, y] = at(i),
          plus = tracks[k][1].includes(i),
          minus = tracks[k][2].includes(i);
        const col = plus ? blue : minus ? pink : muted;
        dot(x, y, 37, '#102e47');
        dot(x, y, 34, r && r.pos === i ? gold : '#246354');
        if (plus || minus) text(plus ? '+2' : '−1', x + 34, y - 23, 19, col);
        text(i || 'GO', x, y + 22, 21, r && r.pos === i ? dark : white);
        for (let j = 0; j < 3; j++) dot(x - 28 + j * 6, y + 7 - j * 5, 2, '#6eb098');
      }
      for (let i = offset; i <= offset + 23; i++) {
        const [x, y] = at(i);
        const stack = [...a.order].filter((v) => a.p[v] === i);
        stack.forEach((v, j) => {
          const fx = x + (j - (stack.length - 1) / 2) * (stack.length > 2 ? 21 : 29),
            fy = y - 3 - j * 4;
          if (+v === selected() && !done) dot(fx, fy, 19, gold);
          frog(fx, fy, +v, stack.length > 2 ? 12 : 15);
        });
      }
      rect(0, 0, 660, 54, dark);
      for (let i = 0; i < 4; i++) {
        const x = 78 + 165 * i;
        frog(x - 53, 29, i, 16);
        text(names[i] + ' ' + a.p[i], x + 17, 29, 24, colors[i >> 1]);
      }
      rect(0, 398, 660, 116, dark);
      if (done) {
        text(
          margin(a) ? side(+(margin(a) < 0)) + ' wins by ' + Math.abs(margin(a)) : 'Even race!',
          330,
          434,
          31,
          gold,
        );
        text('Lime ' + scoreTeam(a, 0) + '     Rose ' + scoreTeam(a, 1), 330, 483, 25, white);
        return;
      }
      for (let j = 0; j < 2; j++) {
        const x = 61 + j * 112;
        rect(x - 51, 410, 102, 48, j === pick ? colors[team()] : water);
        text(label(team() * 2 + j), x, 435, 24, j === pick ? dark : white);
      }
      for (let m = 0; m < 4; m++) {
        const x = 281 + m * 105,
          free = a.hands[team()] & (1 << m);
        rect(x - 47, 410, 94, 48, card === m ? gold : water);
        text(free ? '+' + (m + 1) : '–', x, 435, 25, card === m ? dark : free ? white : muted);
      }
      const cargo = [...r.stack].map(label).join(' + ');
      text(
        pending()
          ? 'Rose is choosing a jump…'
          : cargo + ' → ' + r.raw + (r.offset ? (r.offset > 0 ? ' + 2' : ' − 1') + ' = ' + r.pos : ''),
        330,
        487,
        23,
        gold,
      );
    }
    function update(action = 0) {
      const v = margin(a);
      done = a.turn === 16;
      if (done && v > 0 && !s.local) s.best[k] = Math.max(s.best[k], v);
      const wins = s.best.filter(Boolean).length;
      metrics(
        [k + 1 + '/8', tracks[k][0]],
        ['Turn', Math.min(8, Math.floor(a.turn / 2) + 1) + '/8'],
        ['Lime', scoreTeam(a, 0)],
        ['Rose', scoreTeam(a, 1)],
      );
      jump.disabled = swap.disabled = done || pending();
      jump.textContent = done
        ? 'Finished'
        : pending()
          ? 'Thinking…'
          : 'Jump ' + label(selected()) + ' +' + (card + 1);
      undo.disabled = !log.length || s.local;
      mode.textContent = s.local ? 'Play CPU' : 'Two players';
      say(
        done
          ? (v === 0 ? 'Draw.' : side(+(v < 0)) + ' wins!') +
              (s.local
                ? ' Swap seats for a rematch.'
                : ' ' + wins + '/8 ponds won. Best lead here +' + s.best[k] + '.')
          : last ||
              (k === 0
                ? 'Choose a frog and a card. A frog on top rides free.'
                : 'Blue springs add two. Pink mud costs one.') +
                ' ' +
                side(team()) +
                ' to jump.',
      );
      paint();
      score(wins, action);
    }
    function prepare() {
      pick = 0;
      card = moves(a)[0] ?? 0;
      delay = pending() ? 0.62 : 0;
    }
    function load() {
      k = s.page;
      id = k + (s.local ? 8 : 0);
      log = s.logs[id];
      a = replay(k, log);
      last = '';
      prepare();
      update();
    }
    function make(m) {
      const r = landing(a, m);
      last =
        [...r.stack].map(label).join(' + ') +
        ' landed on ' +
        r.pos +
        '. ' +
        side(1 - team()) +
        ' to jump.';
      if (r.pos === a.p[r.who]) last = 'Mud! ' + label(r.who) + ' stayed put.';
      a = play(a, m);
      s.logs[id] = log += m;
      prepare();
      update(1);
    }
    function go() {
      if (!done && !pending()) make(selection());
    }
    function chooseFrog(n) {
      if (done || pending()) return;
      pick = n;
      update();
    }
    function chooseCard(n) {
      if (done || pending() || !(a.hands[team()] & (1 << n))) return;
      card = n;
      update();
    }
    function page(d) {
      s.page = (k + d + 8) % 8;
      load();
    }
    function back() {
      if (s.local || !log.length) return;
      s.logs[id] = log.slice(0, pending() ? -1 : -2);
      load();
    }
    function change() {
      s.local = !s.local;
      load();
    }
    const jump = button('Jump', go),
      swap = button('Swap frog', () => chooseFrog(1 - pick)),
      undo = button('Undo', back);
    button('Rematch', () => {
      s.logs[id] = '';
      load();
    });
    const mode = button('Two players', change);
    button('‹ Pond', () => page(-1));
    button('Pond ›', () => page(1));
    c.onpointerdown = (e) => {
      const [x, y] = point(e);
      if (y >= 400 && y < 470) {
        if (x < 226) chooseFrog(x < 116 ? 0 : 1);
        else chooseCard(Math.max(0, Math.min(3, Math.floor((x - 228) / 105))));
      } else if (y < 55 && Math.floor(x / 330) === team()) chooseFrog(Math.floor(x / 165) % 2);
    };
    const keys = {
      a: () => chooseFrog(0),
      d: () => chooseFrog(1),
      x: go,
      ' ': go,
      z: back,
      m: change,
      ArrowRight: () => page(1),
      ArrowLeft: () => page(-1),
    };
    for (let j = 0; j < 4; j++) keys[j + 1] = () => chooseCard(j);
    hotkeys(keys);
    guide(
      'Choose a frog (A/D) and card (1–4), then jump (X). Use each card once per four turns. Landing on a frog puts you on top (rightmost on the pad). A jumper carries everyone above it except at GO. Each step scores one and your trailing frog scores twice. Highest total after eight jumps each wins. Beat the CPU on all eight ponds. M for a local duel.',
    );
    load();
    loop((dt) => {
      if (pending() && (delay -= dt) <= 0) make(choose(a, difficulty(k)));
    });
  }
  if (typeof module !== 'undefined')
    module.exports = {
      toads,
      start,
      landing,
      play,
      scoreTeam,
      replay,
      choose,
      difficulty,
      margin,
      moves,
    };
  else root.Cabinets.games.toads = toads;
})(globalThis);
