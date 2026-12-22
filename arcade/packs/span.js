(function (root) {
  'use strict';
  // Route, spans, travelling load, obstacles, auxiliary anchor points.
  const routes = [
    ['Mill race', 2, 4, [], []],
    ['Deep ford', 3, 5, ['1,1'], []],
    ['High road', 4, 5, ['2,-1'], []],
    ['Ice cut', 4, 6, ['1,1', '3,-1'], ['2,1']],
    ['Tall ship', 5, 6, ['2,1', '3,1'], ['1,1']],
    ['Trestle', 5, 7, ['1,-1', '3,1', '4,1'], ['2,1']],
    ['Two caves', 6, 7, ['2,-1', '4,-1'], ['3,1']],
    ['Hill pass', 6, 8, ['2,1', '4,-1'], ['1,-1', '5,1']],
    ['Iron port', 6, 9, ['1,-1', '5,-1', '3,1'], ['2,1', '4,1']],
    ['Last train', 6, 10, ['2,-1', '5,1'], ['1,1', '4,-1']],
  ];
  function site(k) {
    const [name, n, load, holes, piers] = routes[k],
      nodes = [],
      bars = [];
    for (const y of [0, -1, 1])
      for (let x = 0; x <= n; x++) {
        const key = x + ',' + y;
        if (holes.includes(key)) continue;
        nodes.push({ x, y, pin: (!y && (x === 0 || x === n)) || piers.includes(key) });
      }
    for (let i = 0; i < nodes.length; i++)
      for (let j = i + 1; j < nodes.length; j++) {
        const u = nodes[i],
          v = nodes[j],
          dx = v.x - u.x,
          dy = v.y - u.y;
        if (Math.abs(dx) > 1 || Math.abs(dy) > 1 || (u.pin && v.pin)) continue;
        const len = Math.hypot(dx, dy),
          road = !u.y && !v.y;
        bars.push({ i, j, dx: dx / len, dy: dy / len, len, road, cost: dx && dy ? 3 : 2 });
      }
    return { name, n, load, nodes, bars };
  }
  // Solve the free displacements for all cart positions at once. Pinned nodes have no unknowns.
  function inspect(board, build) {
    const { n, nodes, bars, load } = board;
    const free = new Map(),
      active = [],
      loads = n - 1;
    let price = 0;
    bars.forEach((b, i) => {
      const strength = b.road ? 1 : build[i] || 0;
      if (!strength) return;
      active.push({ b, i, strength });
      if (!b.road) price += b.cost * strength;
      for (const node of [b.i, b.j])
        if (!nodes[node].pin && !free.has(node)) free.set(node, 2 * free.size);
    });
    const size = free.size * 2;
    const mat = Array.from({ length: size }, () => new Float64Array(size + loads));
    for (let i = 1; i < n; i++) mat[free.get(i) + 1][size + i - 1] = load;
    for (const bar of active) {
      const { i, j, dx, dy, len } = bar.b;
      const coeff = [];
      for (const [p, sign] of [
        [i, -1],
        [j, 1],
      ])
        if (free.has(p)) {
          coeff.push([free.get(p), sign * dx], [free.get(p) + 1, sign * dy]);
        }
      bar.coeff = coeff;
      bar.stiff = bar.strength / len;
      for (const [r, v] of coeff) for (const [c, w] of coeff) mat[r][c] += v * w * bar.stiff;
    }
    // Free mechanisms are harmless if none of the loads can move them.
    const pivot = [];
    let r = 0;
    for (let j = 0; j < size; j++) {
      let best = r;
      for (let m = r + 1; m < size; m++) if (Math.abs(mat[m][j]) > Math.abs(mat[best][j])) best = m;
      if (Math.abs(mat[best][j]) < 1e-8) continue;
      [mat[r], mat[best]] = [mat[best], mat[r]];
      const f = mat[r][j];
      for (let l = j; l < size + loads; l++) mat[r][l] /= f;
      for (let m = 0; m < size; m++)
        if (m !== r) {
          const t = mat[m][j];
          if (!t) continue;
          for (let l = j; l < size + loads; l++) mat[m][l] -= t * mat[r][l];
        }
      pivot[j] = r++;
    }
    const tests = [];
    for (let h = 0; h < loads; h++) {
      const forces = [],
        shift = nodes.map((v, i) => [0, 1].map((d) => mat[pivot[free.get(i) + d]]?.[size + h] || 0));
      let peak = 0,
        weak;
      for (let j = r; j < size; j++) if (Math.abs(mat[j][size + h]) > 1e-6) peak = Infinity;
      for (const { b, i, strength, coeff, stiff } of active) {
        let force = 0;
        for (const [j, v] of coeff) force += v * (mat[pivot[j]]?.[size + h] || 0) * stiff;
        const limit = b.road ? 25 : strength * (force >= 0 ? 10 : 9 / b.len);
        forces[i] = force / limit;
        if (Math.abs(forces[i]) > peak) {
          peak = Math.abs(forces[i]);
          weak = i;
        }
      }
      tests.push({ peak, weak, forces, shift, safe: peak <= 1.000001 });
    }
    return { price, tests, pass: tests.every((t) => t.safe) };
  }
  function replay(k, log) {
    const board = site(k),
      build = [];
    for (const i of log) if (board.bars[i] && !board.bars[i].road) build[i] = ((build[i] || 0) + 1) % 3;
    return { board, build, ...inspect(board, build) };
  }
  const plans = [
    { price: 8, log: [2, 7, 12] },
    { price: 15, log: [2, 6, 7, 12, 16, 21] },
    { price: 20, log: [4, 9, 14, 16, 21, 25, 30, 31] },
    { price: 15, log: [9, 9, 13, 19, 22, 26] },
    { price: 24, log: [9, 13, 14, 14, 17, 18, 21, 22, 26] },
    { price: 25, log: [6, 11, 14, 16, 18, 19, 22, 25, 28, 29] },
    { price: 30, log: [4, 9, 15, 19, 20, 25, 25, 27, 32, 36, 41, 42] },
    { price: 24, log: [6, 11, 12, 17, 20, 25, 30, 31, 37, 42] },
    { price: 22, log: [9, 9, 14, 20, 20, 24, 29, 29] },
    { price: 34, log: [8, 8, 9, 14, 15, 19, 20, 24, 25, 26, 29, 30, 39, 43] },
  ];
  function span(u) {
    const { s, metrics, button, say, score, hotkeys, canvas, loop, guide } = u;
    const { rect, text, dot, line, point, c, ctx } = canvas(
      'Bridge shop. Tap two neighboring joints, then run the cart.',
      700,
      456,
    );
    const ink = '#141931',
      white = '#fffaeb',
      gold = '#ffcd68',
      mint = '#75ffdb',
      red = '#ff5876';
    let game,
      cursor = 0,
      selected = -1,
      tip = -1,
      pos = 0,
      test = -1,
      running = false;
    const log = () => s.logs[s.page];
    const budget = () => plans[s.page].price + 4 + 2 * s.page;
    function update(message, action = 0) {
      const { price } = game;
      metrics(
        ['Site', s.page + 1 + '/10'],
        ['Cost', price + '/' + budget()],
        ['Gold', plans[s.page].price],
        ['Record', s.best[s.page] || '—'],
      );
      say(message);
      score(s.best.filter(Boolean).length, action);
      draw();
    }
    function resetView() {
      tip = selected = test = -1;
      pos = 0;
      running = false;
    }
    function load(msg, action = 0) {
      resetView();
      game = replay(s.page, log());
      update(
        msg ||
          (s.page
            ? 'Gold joints are fixed. Triangulate the deck before testing.'
            : 'Connect both gold bolts to the top middle bolt. Brace it down to the road.'),
        action,
      );
    }
    function coords(i) {
      const { n, nodes } = game.board,
        { x, y } = nodes[i];
      const dx = Math.min(142, 558 / n);
      const shift = game.tests[test]?.shift[i];
      const drift =
        shift && game.tests[test].peak !== Infinity ? shift.map((v) => 12 * Math.tanh(v / 24)) : [0, 0];
      return [350 + (x - n / 2) * dx + drift[0], 231 + y * 115 + drift[1]];
    }
    function draw() {
      const {
        board: { name, n, load, nodes, bars },
        build,
        price,
        tests,
      } = game;
      const check = tests[test],
        free = check?.peak === Infinity;
      const sky = ctx.createLinearGradient(0, 0, 0, 380);
      sky.addColorStop(0, ['#36477b', '#3c4461', '#4a3769'][s.page % 3]);
      sky.addColorStop(1, ['#ffad7d', '#71bbc5', '#e38c9a'][s.page % 3]);
      rect(0, 0, 700, 456, sky);
      dot(532, 144, 54, '#ffdb96');
      for (let j = 0; j < 6; j++) rect((j * 170 + 80) % 630, 75 + j * 19, 90, 5, '#ffe6c941');
      for (let k = 0; k < 3; k++)
        for (let x = 0; x < 700; x += 6) {
          const y =
            Math.floor(
              (183 + k * 57 + 43 * Math.sin(0.021 * x + k * 5) + 15 * Math.cos(0.06 * x + s.page)) / 6,
            ) * 6;
          rect(x, y, 6, 400 - y, ['#584f78', '#353c62', '#1b304e'][k]);
        }
      rect(0, 361, 700, 95, '#266086');
      for (let j = 0; j < 48; j++)
        rect(
          (j * 179) % 700,
          362 + ((j * 13) % 40),
          14 + (j % 32),
          3,
          j % 3 ? '#65ceca73' : '#ffcc7455',
        );
      for (const end of [0, n]) {
        const [x, y] = coords(end);
        for (let j = 0; j < 8; j++) {
          const w = Math.min(x, 700 - x) - j * 5;
          rect(end ? 700 - w : 0, y + j * 22, w, 23, j % 2 ? '#262640' : ink);
        }
        rect(end ? x : 0, y - 5, end ? 700 - x : x, 10, white);
      }
      const beam = (b, col, w) => line(...coords(b.i), ...coords(b.j), col, w);
      bars.forEach((b, i) => {
        if (!b.road && !build[i]) return;
        const f = check?.forces[i] || 0,
          t = build[i] === 2 ? 17 : 10;
        beam(b, ink, t + 6);
        beam(
          b,
          !check || free
            ? b.road
              ? white
              : mint
            : Math.abs(f) > 1.000001
              ? red
              : Math.abs(f) > 0.82
                ? gold
                : f < 0
                  ? '#f499ff'
                  : mint,
          t,
        );
        if (t === 17) beam(b, ink, 4);
      });
      if (tip >= 0) beam(bars[tip], gold, 5);
      nodes.forEach((v, i) => {
        const p = coords(i);
        if (selected === i || (tip >= 0 && [bars[tip].i, bars[tip].j].includes(i))) dot(...p, 23, gold);
        else if (cursor === i && !check) dot(...p, 19, white);
        dot(...p, 15, ink);
        dot(...p, 10, v.pin ? gold : v.y ? '#8ca1be' : white);
        if (v.pin) rect(p[0] - 5, p[1] - 5, 10, 10, ink);
        else dot(...p, 4, ink);
      });
      const x = 350 + (pos - n / 2) * Math.min(142, 558 / n),
        y = check ? coords(test + 1)[1] : 231;
      rect(x - 29, y - 48, 41, 30, '#ca4d49');
      rect(x - 27, y - 45, 37, 6, '#fa8e5e');
      rect(x + 12, y - 41, 16, 25, gold);
      rect(x + 15, y - 38, 12, 12, ink);
      text(load, x - 9, y - 30, 20, white);
      for (const a of [-18, 18]) {
        dot(x + a, y - 13, 10, ink);
        dot(x + a, y - 13, 5, white);
      }
      rect(0, 0, 700, 54, ink);
      text(name, 19, 28, 26, white, 'left');
      text('CART ' + load + ' t', 680, 28, 23, gold, 'right');
      rect(0, 404, 700, 52, ink);
      text(
        check
          ? free
            ? 'UNBRACED  /  JOINT ' + (test + 1)
            : 'LOAD ' + (test + 1) + '   PEAK ' + Math.round(check.peak * 100) + '%'
          : tip >= 0
            ? 'HINT   /   JOIN GOLD RINGS'
            : selected < 0
              ? 'BEAM 2   /   DIAGONAL 3'
              : 'PICK A NEIGHBOR',
        350,
        430,
        24,
        (check && !check.safe) || price > budget() ? red : mint,
      );
    }
    function pick(i) {
      if (running) return;
      cursor = i;
      if (selected === -1) {
        resetView();
        selected = i;
        return update('Choose a neighboring bolt. Repeat a pair to reinforce, then again to remove.');
      }
      if (i === selected) return load('Selection cleared.');
      const a = selected,
        b = game.board.bars.findIndex(
          (b) => !b.road && b.i === Math.min(a, i) && b.j === Math.max(a, i),
        );
      if (b < 0)
        return update('Select an adjacent joint off the fixed road. Tap the same bolt to cancel.');
      if (log().length >= 240)
        s.logs[s.page] = game.board.bars.flatMap((_, j) => Array(game.build[j] || 0).fill(j));
      log().push(b);
      load(['Beam placed.', 'Double beam installed.', 'Beam removed.'][game.build[b] || 0], 1);
    }
    function run() {
      if (running) return;
      resetView();
      running = true;
      update('Mint beams stretch. Violet beams compress. Amber is near the limit. Red fails.', 1);
    }
    loop((dt) => {
      if (!running) return;
      const { n } = game.board;
      pos = Math.min(n, pos + dt * 1.65);
      test = Math.min(n - 2, Math.floor(pos) - 1);
      const t = game.tests[test];
      if (t && !t.safe) {
        running = false;
        pos = test + 1;
        return update(
          t.peak === Infinity
            ? 'The road can fold here. Tie this joint into an anchored triangle.'
            : 'Overloaded. Double red beams or spread the load through another triangle.',
        );
      }
      if (pos === n) {
        running = false;
        test = -1;
        if (game.price > budget())
          return update(
            'Safe but over budget. Remove ' + (game.price - budget()) + ' credits of steel.',
          );
        s.best[s.page] = Math.min(game.price, s.best[s.page] || Infinity);
        return update(
          game.price <= plans[s.page].price
            ? 'Gold crossing! Next site is ready.'
            : 'Crossing complete! Trim steel to earn gold or visit the next site.',
        );
      }
      draw();
    });
    function hint() {
      resetView();
      const target = replay(s.page, plans[s.page].log).build;
      tip = game.board.bars.findIndex((b, j) => (target[j] || 0) !== (game.build[j] || 0));
      if (tip < 0) return update('Gold design ready. Run the cart.');
      const from = game.build[tip] || 0,
        to = target[tip] || 0;
      update(
        'One gold design uses ' +
          (to === 2 ? 'a double beam' : to ? 'a single beam' : 'no beam') +
          ' between these rings. Select the pair ' +
          ((to - from + 3) % 3 === 1 ? 'once.' : 'twice.'),
      );
    }
    function walk(dx, dy) {
      if (running) return;
      const { nodes } = game.board,
        { x, y } = nodes[cursor];
      for (let i = 1; i <= 6; i++) {
        const j = nodes.findIndex((v) => v.x === x + i * dx && v.y === y + i * dy);
        if (j >= 0) {
          cursor = j;
          test = -1;
          pos = 0;
          draw();
          break;
        }
      }
    }
    const page = (d) => () => {
      s.page = (s.page + 10 + d) % 10;
      cursor = 0;
      load();
    };
    const undo = () => {
        log().pop();
        load('Last edit undone.');
      },
      clear = () => {
        s.logs[s.page] = [];
        load();
      };
    c.onpointerdown = (e) => {
      const [x, y] = point(e),
        i = game.board.nodes.findIndex((v, i) => {
          const [a, b] = coords(i);
          return Math.hypot(x - a, y - b) < 44;
        });
      if (i >= 0) pick(i);
    };
    button('Run cart', run);
    button('Undo', undo);
    button('Hint', hint);
    button('Clear', clear);
    button('Previous', page(-1));
    button('Next site', page(1));
    hotkeys({
      ArrowRight: () => walk(1, 0),
      ArrowLeft: () => walk(-1, 0),
      ArrowUp: () => walk(0, -1),
      ArrowDown: () => walk(0, 1),
      x: () => pick(cursor),
      r: run,
      h: hint,
      z: undo,
      n: page(1),
      p: page(-1),
    });
    guide(
      'Carry the cart under budget. Tap adjacent bolts or use arrows and X. Select a pair again to double it, a third time to remove it. Only bolts join beams. Gold bolts are anchors. R tests the cart at every road joint. Z undoes, H suggests a beam, N and P switch valleys.',
    );
    load();
  }
  if (typeof module !== 'undefined') module.exports = { span, site, inspect, replay, plans };
  else root.Cabinets.games.span = span;
})(globalThis);
