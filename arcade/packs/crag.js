(function (root) {
  'use strict';
  const walls = [
    ['Chalk steps', '..QQ.../.o..o../..o..o./.o.*o../..o..o./..o.o../.o.o.o./..o.o..'],
    ['Side pull', '....QQ./..o..o./.o.*..o/..o.oo./.o..o.o/..o.o../.o.o.o./..o.o..'],
    ['Pendulum', '.QQ..../o..o.../.o..o*./..o..o./.o.o..o/..o.o../...o.o./..o.o..'],
    ['High wire', '..Q.Q../.o..*.o/..o..o./.*..o../o.oo.o./..o.o../.o..oo./..o.o..'],
    ['Toe hook', '...Q.Q./..o..f./.f..h.o/.o.*.o./o..f..o/..o.o../.o.f.o./..o.o..'],
    ['Flake', 'QQ...../o..f.../.h..o../o..o.*./.f..o.o/..o.o../...o.f./..o.o..'],
    ['Overhang', '...Q.Q./..o..o./.h..f.*/..oo.o./o..f..o/.*o.o../.o.f.o./..o.o..'],
    ['The horn', '.Q..Q../o..h..*/.o..f../..o..o./.h..o../*.o.o../.f..f../..o.o..'],
    ['Catwalk', '..Q.Q../.f..ho./*..o..o/.o..f../..ho..*/..o.o../.o.f.o./..o.o..'],
    ['The nose', '....Q.Q/...o..f/.o..h.*/o..o.o./.*.f..o/..o.o../.o.f.o./..o.o..'],
    ['Eagle nest', '.QQ..../o..o.../..f.h.*/.*.o..o/o...o../..o.o../.o.f.o./..o.o..'],
    ['Skyline', '..Q.Q../.o..f.o/*..h..*/.f..o../..h..o./..o.o../.o.f.o./..o.o..'],
  ];
  const X = (i) => i % 7,
    Y = (i) => Math.floor(i / 7);
  function start(k) {
    const [name, rows] = walls[k],
      map = rows.replaceAll('/', '');
    const bells = [...map].flatMap((c, i) => (c === '*' ? [i] : []));
    return { name, map, bells, pos: [37, 39, 51, 53], mask: 0, cost: 0 };
  }
  function won(a) {
    return a.mask === (1 << a.bells.length) - 1 && a.map[a.pos[0]] === 'Q' && a.map[a.pos[1]] === 'Q';
  }
  function reach(a, limb, to) {
    const v = a.map[to];
    if (!v || v === '.' || a.pos.includes(to) || won(a)) return;
    const hand = limb < 2;
    if (hand ? v === 'f' : 'hQ*'.includes(v)) return;
    const from = a.pos[limb],
      dx = X(to) - X(from),
      dy = Y(to) - Y(from),
      len = dx * dx + dy * dy;
    if (len > 10) return;
    const pos = [...a.pos];
    pos[limb] = to;
    const [l, r, f, g] = pos,
      x = pos.map(X),
      y = pos.map(Y);
    if (X(l) > X(r) || X(f) > X(g) || Math.max(...x) - Math.min(...x) > 4) return;
    if (Math.max(Y(l), Y(r)) >= Math.min(Y(f), Y(g)) || Math.max(...y) - Math.min(...y) > 4) return;
    if (Math.abs(Y(l) - Y(r)) > 2 || Math.abs(Y(f) - Y(g)) > 2) return;
    const twist = Math.abs(X(l) + X(r) - X(f) - X(g));
    if (twist > 5) return;
    const cost = a.cost + 1 + (len > 5 ? 1 : 0) + (twist >= 4 ? 1 : 0);
    const mask = v === '*' ? a.mask | (1 << a.bells.indexOf(to)) : a.mask;
    return { ...a, pos, cost, mask };
  }
  function replay(k, log) {
    let a = start(k);
    for (const cmd of log) {
      const b = reach(a, cmd >> 6, cmd % 64);
      if (!b) break;
      a = b;
    }
    return a;
  }
  const par = [10, 10, 11, 10, 10, 12, 11, 12, 13, 11, 14, 14];
  // Find the least expensive continuation with a bucket queue, since every reach costs 1–3.
  function advice(a, budget) {
    const holds = [...a.map].flatMap((v, i) => (v === '.' ? [] : [i]));
    const q = [];
    const seen = new Map();
    q[a.cost] = [{ a }];
    for (let d = a.cost; d <= budget; d++) {
      for (const node of q[d] || []) {
        const s = node.a;
        if (won(s)) return { cmd: node.first, cost: s.cost };
        for (let i = 0; i < 4; i++)
          for (const j of holds) {
            const b = reach(s, i, j);
            if (!b || b.cost > budget) continue;
            const key = b.pos.join(',') + ':' + b.mask;
            if ((seen.get(key) ?? Infinity) <= b.cost) continue;
            seen.set(key, b.cost);
            (q[b.cost] ??= []).push({ a: b, first: node.first ?? i * 64 + j });
          }
      }
    }
  }
  function crag({ s, score, metrics, canvas, button, hotkeys, say, guide, loop }) {
    const { c, point, rect, line, dot, text, bg } = canvas(
      'Move a climber up a seven-column wall. Pick a hand or foot, then tap a highlighted hold.',
      676,
      576,
    );
    const peach = '#ffb898',
      coral = '#ff836e',
      ice = '#86e2ff',
      chalk = '#fff6df',
      lime = '#b6f299',
      ink = '#202238',
      gold = '#ffdc68',
      slate = '#8886ab';
    const labels = ['L hand', 'R hand', 'L foot', 'R foot'],
      col = [ice, coral, ice, coral];
    let k,
      a,
      log,
      budget,
      note = '',
      hint = -1,
      cursor = 0,
      limb = 0,
      from,
      phase = 0;
    const xy = (i) => [39 + X(i) * 69, 43 + Y(i) * 70];
    function figure() {
      const points = a.pos.map((i, j) => {
        const [x, y] = xy(i),
          [fx, fy] = xy(from?.[j] ?? i);
        const t = 1 - phase * phase;
        return [
          fx + (x - fx) * t,
          fy + (y - fy) * t - 10 * Math.sin(t * Math.PI) * (x === fx && y === fy ? 0 : 1),
        ];
      });
      const avg = (m, d) => (points[m][d] + points[m + 1][d]) / 2;
      const cx = (avg(0, 0) + avg(2, 0)) / 2,
        cy = (avg(0, 1) + avg(2, 1)) / 2;
      const head = [cx, cy - 36];
      const waist = [cx + (avg(2, 0) - cx) * 0.3, cy + 19];
      const shoulder = [cx + (avg(0, 0) - cx) * 0.3, cy - 13];
      const ropeX = 211;
      line(ropeX, 0, waist[0], waist[1], gold, 3);
      line(...waist, waist[0] + 10, 575, '#dbad69', 3);
      for (let i = 0; i < 4; i++) {
        const [x, y] = points[i],
          arm = i < 2,
          d = i % 2 ? 1 : -1;
        const joint = arm ? shoulder : waist,
          bx = joint[0] + d * (arm ? 14 : 10),
          by = joint[1];
        const mx = (x + bx) / 2 + d * (arm ? 9 : 14),
          my = (y + by) / 2 + (arm ? 11 : -13);
        for (const [w, tint] of [
          [16, ink],
          [10, arm ? col[i] : '#ae98cf'],
        ]) {
          line(bx, by, mx, my, tint, w);
          line(mx, my, x, y, tint, w);
          dot(mx, my, w / 2, tint);
        }
        dot(x, y, 17, ink);
        dot(x, y, 13, col[i]);
        text(i + 1, x, y + 1, 20, ink);
      }
      line(...waist, ...shoulder, ink, 38);
      line(...waist, ...shoulder, '#f16047', 29);
      dot(...waist, 14, ink);
      rect(waist[0] - 12, waist[1] - 5, 24, 8, gold);
      dot(...head, 18, ink);
      dot(...head, 14, peach);
      rect(cx - 18, cy - 47, 36, 13, gold);
      rect(cx - 21, cy - 39, 42, 6, gold);
      for (const d of [-1, 1]) dot(cx + d * 6, cy - 29, 2, ink);
    }
    function paint() {
      bg('#282945');
      for (let j = 0; j < 13; j++) {
        const x = (j * 137) % 440,
          y = (j * 173) % 485;
        line(x, y, x + 32, y + 53, '#363655', 5);
        line(x + 32, y + 53, x + 25, y + 88, '#363655', 5);
      }
      const prices = [];
      for (let i = 0; i < 56; i++) {
        const [x, y] = xy(i),
          v = a.map[i],
          b = reach(a, limb, i);
        if (cursor === i && !won(a)) {
          rect(x - 31, y - 31, 62, 62, '#ffffff15');
          rect(x - 20, y + 28, 40, 3, chalk);
        }
        if (v === '.') continue;
        const taken = v === '*' && a.mask & (1 << a.bells.indexOf(i));
        const hue =
          v === 'Q' ? lime : v === '*' && !taken ? gold : v === 'f' ? coral : v === 'h' ? ice : slate;
        if (i === hint || (i === a.pos[limb] && !won(a))) dot(x, y, 31, i === hint ? gold : chalk);
        dot(x, y + 3, 24, ink);
        dot(x, y, 22, hue);
        rect(x - 16, y + 8, 32, 6, '#1b19403d');
        text(
          v === 'Q' ? '▲' : v === '*' ? (taken ? '✓' : '★') : v === 'h' ? 'H' : v === 'f' ? 'F' : '•',
          x,
          y,
          25,
          ink,
        );
        if (b && b.cost <= budget) prices.push([x + 18, y - 16, b.cost - a.cost]);
      }
      figure();
      for (const [x, y, effort] of prices) {
        dot(x, y, 16, ink);
        dot(x, y, 14, lime);
        text(effort, x, y, 21, ink);
      }
      rect(493, 0, 183, 576, ink);
      text('CLIMB', 584, 30, 26, gold);
      for (let i = 0; i < 4; i++) {
        const y = 77 + i * 59;
        rect(505, y - 24, 159, 49, i === limb ? col[i] : '#383858');
        text(i + 1 + ' ' + labels[i], 584, y, 24, i === limb ? ink : chalk);
      }
      const list = [
        ['★', 'Collect', gold],
        ['▲', 'Summit', lime],
        ['H', 'Hands', ice],
        ['F', 'Feet', coral],
      ];
      list.forEach(([sign, title, h], i) => {
        text(sign, 526, 328 + i * 45, 25, h);
        text(title, 550, 328 + i * 45, 22, chalk, 'left');
      });
      text('Best', 584, 522, 21, slate);
      text(s.best[k] || '–', 584, 552, 27, gold);
    }
    function update(action = 0) {
      const victory = won(a);
      if (victory && (!s.best[k] || a.cost < s.best[k])) s.best[k] = a.cost;
      const wins = s.best.filter(Boolean).length;
      metrics([k + 1 + '/12', a.name], ['Energy', budget - a.cost], ['Used', a.cost], ['Gold', par[k]]);
      undo.disabled = retry.disabled = !log.length;
      help.disabled = victory;
      say(
        victory
          ? (a.cost <= par[k] ? 'Gold! ' : 'Summit! ') + wins + '/12 climbs finished.'
          : a.cost >= budget
            ? 'Out of energy. Undo to find a shorter reach.'
            : note ||
              'Green numbers show the effort for ' +
                labels[limb] +
                '. Collect each star with a hand, then place both hands on the peaks.',
      );
      paint();
      score(wins, action);
    }
    function load() {
      k = s.page;
      log = s.logs[k];
      a = replay(k, log);
      budget = par[k] + 6;
      limb = 0;
      cursor = a.pos[0];
      note = '';
      hint = -1;
      phase = 0;
      from = null;
      update();
    }
    function choose(i) {
      limb = i;
      cursor = a.pos[i];
      hint = -1;
      note = '';
      update();
    }
    function go(i) {
      if (won(a)) return;
      if (a.pos.includes(i)) return choose(a.pos.indexOf(i));
      cursor = i;
      const b = reach(a, limb, i);
      if (!b || b.cost > budget) {
        note = b
          ? 'That move needs more energy. Try undo.'
          : 'Out of reach. Hands stay above feet and left limbs stay left. Choose a numbered hold.';
        update();
        return;
      }
      note =
        b.mask !== a.mask
          ? 'Star collected!'
          : b.cost - a.cost > 1
            ? 'Long reach or lean. That cost ' + (b.cost - a.cost) + ' energy.'
            : '';
      from = a.pos;
      phase = 1;
      log.push(limb * 64 + i);
      a = b;
      hint = -1;
      update(1);
    }
    function suggest() {
      if (won(a)) return;
      const tip = advice(a, budget);
      if (!tip) {
        note = 'No finish from here on this budget. Undo a move and ask again.';
        hint = -1;
      } else {
        limb = tip.cmd >> 6;
        hint = cursor = tip.cmd % 64;
        note =
          'Move ' +
          labels[limb] +
          ' to the gold ring. X takes it. You can finish using ' +
          (tip.cost - a.cost) +
          ' more energy.';
      }
      update();
    }
    function back() {
      log.pop();
      load();
    }
    function page(d) {
      s.page = (k + d + 12) % 12;
      load();
    }
    const undo = button('Undo', back),
      help = button('Hint', suggest),
      retry = button('Retry', () => {
        s.logs[k] = [];
        load();
      });
    button('‹ Wall', () => page(-1));
    button('Wall ›', () => page(1));
    const bindings = {
      h: suggest,
      x: () => go(cursor),
      ' ': () => go(cursor),
      z: back,
      '[': () => page(-1),
      ']': () => page(1),
    };
    for (let i = 0; i < 4; i++) bindings[i + 1] = () => choose(i);
    for (const [key, dx, dy] of [
      ['ArrowUp', 0, -1],
      ['ArrowDown', 0, 1],
      ['ArrowLeft', -1, 0],
      ['ArrowRight', 1, 0],
    ])
      bindings[key] = () => {
        cursor = Math.max(0, Math.min(6, X(cursor) + dx)) + 7 * Math.max(0, Math.min(7, Y(cursor) + dy));
        paint();
      };
    hotkeys(bindings);
    c.onpointerdown = (e) => {
      const [x, y] = point(e);
      if (x >= 493) {
        const j = Math.round((y - 77) / 59);
        if (j >= 0 && j < 4) choose(j);
        return;
      }
      const i = Math.round((x - 39) / 69) + Math.round((y - 43) / 70) * 7;
      if (i >= 0 && i < 56 && Math.hypot(x - xy(i)[0], y - xy(i)[1]) <= 34) go(i);
    };
    guide(
      'Select a limb by tap or keys 1–4. Tap a numbered hold or use arrows and X. Green numbers show energy cost. Long moves and leaning sideways cost extra. H and F holds take hands or feet only. Collect stars with your hands before the summit. Z undoes, H hints, brackets change wall.',
    );
    load();
    loop((dt) => {
      if (phase > 0) {
        phase = Math.max(0, phase - dt * 6);
        paint();
      }
    });
  }
  if (typeof module !== 'undefined')
    module.exports = { crag, start, reach, advice, won, replay, walls, par };
  else root.Cabinets.games.crag = crag;
})(globalThis);
