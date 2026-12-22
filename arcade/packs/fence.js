(function (root) {
  'use strict';
  const farms = [
    ['Clover', 3, 2, '123231', [], 0],
    ['Millpond', 3, 3, '221303122', [2, 7, 10, 15, 18], 0],
    ['Thicket', 3, 3, '143210321', [1, 3, 8, 17, 23], 1],
    ['Sunflower', 4, 3, '121240421312', [2, 6, 14, 18, 20, 27], 1],
    ['Hedgerow', 4, 3, '313124202131', [0, 5, 9, 12, 17, 21, 29], 1],
    ['Twin pond', 4, 4, '4112102112012114', [0, 5, 14, 19, 23, 26, 33, 34], 2],
    ['Alpine', 4, 4, '2123112410324421', [4, 6, 11, 13, 21, 23, 25, 38], 2],
    ['Harvest', 4, 4, '3212203134311124', [0, 2, 9, 12, 18, 25, 27, 31, 36], 2],
  ].map(([name, w, h, values, given, skill]) => {
    const edges = [],
      cells = [];
    for (let y = 0; y <= h; y++) for (let x = 0; x < w; x++) edges.push([x, y, 1, 0]);
    for (let y = 0; y < h; y++) for (let x = 0; x <= w; x++) edges.push([x, y, 0, 1]);
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        const k = w * y + x,
          v = (h + 1) * w + (w + 1) * y + x;
        cells.push({ x, y, value: +values[k], sides: [k, k + w, v, v + 1] });
      }
    return { name, w, h, edges, cells, given, skill };
  });
  function start(j) {
    const farm = farms[j];
    return {
      farm,
      turn: 1,
      score: [0, 0],
      owners: farm.cells.map(() => 0),
      rails: farm.edges.map((_, i) => (farm.given.includes(i) ? 3 : 0)),
    };
  }
  const open = (v) => v.rails.flatMap((p, i) => (p ? [] : [i]));
  function lay(v, i) {
    if (v.rails[i] !== 0) return null;
    const player = v.turn,
      boxes = [];
    v.rails[i] = player;
    v.farm.cells.forEach(({ sides, value }, k) => {
      if (!v.owners[k] && sides.includes(i) && sides.every((e) => v.rails[e])) {
        v.owners[k] = player;
        v.score[player - 1] += value;
        boxes.push(k);
      }
    });
    if (!boxes.length) v.turn = 3 - player;
    return { player, boxes };
  }
  function replay(j, log) {
    const v = start(j);
    for (const i of log) if (!lay(v, i)) break;
    return v;
  }
  function consequences(v, i) {
    let gain = 0,
      risk = 0,
      boxes = 0;
    for (const { sides, value } of v.farm.cells) {
      if (!sides.includes(i)) continue;
      const left = sides.filter((e) => !v.rails[e]).length;
      if (left === 1) {
        gain += value;
        boxes++;
      }
      if (left === 2) risk += value + 0.5;
    }
    return { gain, risk, boxes };
  }
  function order(v) {
    return open(v)
      .map((i) => ({ i, ...consequences(v, i) }))
      .sort((a, b) => (b.boxes - a.boxes) * 10 + (b.gain - a.gain) + a.risk - b.risk || a.i - b.i);
  }
  const endgames = new WeakMap();
  function choose(v, skill = v.farm.skill) {
    const moves = order(v);
    if (!moves.length) return -1;
    if (skill === 0) return moves.find((m) => m.gain > 0)?.i ?? moves.sort((a, b) => a.i - b.i)[0].i;
    if (skill === 1 || moves.length > 12) return moves[0].i;
    if (!endgames.has(v.farm)) endgames.set(v.farm, new Map());
    const cache = endgames.get(v.farm);
    if (cache.size > 40000) cache.clear();
    const who = v.turn,
      memo = cache;
    function plan(position, depth) {
      const sign = position.turn === who ? 1 : -1;
      if (!depth) return { value: 0 };
      const key =
        position.rails.reduce((n, x) => 2 * n + (x ? 1 : 0), 0) * 4 + 2 * (position.turn - 1) + who;
      if (memo.has(key)) return memo.get(key);
      let best;
      for (const { i, gain } of order(position)) {
        const next = {
          ...position,
          rails: position.rails.slice(),
          owners: position.owners.slice(),
          score: position.score.slice(),
        };
        lay(next, i);
        const value = sign * gain + plan(next, depth - 1).value;
        if (!best || sign * (value - best.value) > 0) best = { value, i };
      }
      memo.set(key, best);
      return best;
    }
    return plan(v, moves.length).i;
  }
  function match(j, log, local) {
    const v = start(j);
    let used = 0,
      last = -1,
      round = [],
      moves = [];
    for (const edge of log) {
      if (!lay(v, edge)) break;
      moves.push(edge);
      last = edge;
      used++;
      round = [edge];
      while (!local && v.turn === 2) {
        const next = choose(v);
        if (next < 0) break;
        lay(v, next);
        last = next;
        round.push(next);
        moves.push(next);
      }
    }
    return { v, used, round, last, moves };
  }
  function result(v) {
    return open(v).length ? 0 : v.score[0] === v.score[1] ? 3 : v.score[0] > v.score[1] ? 1 : 2;
  }
  function coords(f, i) {
    const [x, y, dx, dy] = f.edges[i],
      u = 320 - 56 * f.w + 112 * x,
      w = 252 - 56 * f.h + 112 * y;
    return [u, w, u + 112 * dx, w + 112 * dy];
  }
  function fence({ s, button, canvas, metrics, hotkeys, guide, say, score }) {
    const { c, point, line, dot, rect, text, bg } = canvas(
      'Parcel board. Select an open fence and confirm. Closing the fourth side claims the points and another turn.',
      640,
      508,
    );
    const ink = '#121926',
      blue = '#83e9fc',
      gold = '#ffce72',
      cream = '#fff4d4',
      pink = '#ff9bbe',
      colors = ['#517874', blue, gold, '#d4dcd2'];
    let v,
      board,
      j,
      selected,
      review = null,
      notice = '',
      cache;
    const idx = () => j + 8 * Number(s.local),
      log = () => s.logs[idx()];
    const prev = button('‹ Rail', () => cycle(-1)),
      place = button('Fence', claim),
      next = button('Rail ›', () => cycle(1)),
      advisor = button('Scout', hint),
      undo = button('Undo', rewind),
      history = button('Replay', show);
    const exit = button('Return', close),
      mode = button('Two players', switchMode);
    button('Retry', reset);
    button('‹ Farm', () => load(-1));
    button('Farm ›', () => load(1));
    function draw(action = 0) {
      const over = result(v),
        film = review !== null;
      const total = s.medals.filter(Boolean).length;
      score(total, action);
      metrics(
        ['Farm', j + 1 + ' · ' + board.name],
        [s.local ? 'Blue' : 'You', v.score[0]],
        [s.local ? 'Gold' : ['Fern', 'Oak', 'Cedar'][board.skill], v.score[1]],
        ['Won', total + '/8'],
      );
      mode.textContent = s.local ? 'Solo' : 'Two players';
      history.textContent = film ? 'From start' : 'Replay';
      history.disabled = !cache.moves.length;
      exit.hidden = !film;
      advisor.disabled = !!over || film || s.local;
      undo.disabled = !log().length || film;
      prev.disabled = film ? review === 0 : !!over;
      next.disabled = film ? review === cache.moves.length : !!over;
      prev.textContent = film ? '‹ Step' : '‹ Rail';
      next.textContent = film ? 'Step ›' : 'Rail ›';
      place.disabled = film || !!over;
      place.textContent = film
        ? 'Review'
        : over
          ? 'Finished'
          : v.turn === 1
            ? 'Fence · Blue'
            : 'Fence · Gold';
      bg('#153831');
      const f = board;
      for (let k = 0; k < f.cells.length; k++) {
        const { x, y, value } = f.cells[k],
          owner = v.owners[k],
          u = 320 - f.w * 56 + x * 112 + 56,
          w = 252 - f.h * 56 + y * 112 + 56;
        rect(u - 48, w - 48, 96, 96, owner ? colors[owner] + '4a' : value ? '#255145' : '#22536a');
        if (!value)
          for (let z = -1; z < 2; z++) line(u - 32, w + z * 17, u + 32, w + z * 17, '#66d5e4', 4);
        if (owner) {
          rect(u - 20, w - 18, 40, 37, colors[owner]);
          for (let q = 0; q < 19; q++) rect(u - q - 7, w - 37 + q, 2 * q + 14, 2, colors[owner]);
          text(value, u, w + 2, 26, ink);
          text(owner === 1 ? 'BLUE' : 'GOLD', u, w + 34, 17, colors[owner]);
        } else {
          if (value) text(value, u, w, 34, cream);
          if (value > 1)
            for (let a = 0; a < value; a++) dot(u + (a - (value - 1) / 2) * 12, w + 27, 4, gold);
        }
      }
      f.edges.forEach((edge, i) => {
        const [x, y, u, w] = coords(f, i),
          owner = v.rails[i];
        if (owner) line(x, y, u, w, colors[owner], 10);
        else for (let t = 0.1; t < 1; t += 0.15) dot(x + (u - x) * t, y + (w - y) * t, 2.8, '#89a99f');
      });
      const last = film ? cache.moves[review - 1] : cache.last;
      if (last >= 0) {
        const [x, y, u, w] = coords(f, last);
        dot((x + u) / 2, (y + w) / 2, 9, ink);
        dot((x + u) / 2, (y + w) / 2, 5, cream);
      }
      if (!film && !over) {
        const [x, y, u, w] = coords(f, selected);
        line(x, y, u, w, colors[v.turn], 16);
        line(x, y, u, w, ink, 6);
        text('◆', (x + u) / 2, (y + w) / 2, 25, pink);
      }
      for (let i = 0; i <= f.w; i++)
        for (let a = 0; a <= f.h; a++) {
          const x = 320 - f.w * 56 + i * 112,
            y = 252 - f.h * 56 + a * 112;
          dot(x, y, 11, ink);
          dot(x, y, 7, cream);
        }
      for (const who of [1, 2]) {
        const x = who === 1 ? 44 : 596;
        dot(x, 234, 31, colors[who]);
        text(v.score[who - 1], x, 234, 26, ink);
        if (!over && v.turn === who) text('▼', x, 178, 29, colors[who]);
        text(who === 1 ? 'BLUE' : 'GOLD', x, 295, 20, colors[who]);
      }
      if (film) {
        say(
          'Rail ' +
            review +
            ' of ' +
            cache.moves.length +
            '. The white pin marks the last fence. Step through the game or Return.',
        );
        return;
      }
      if (over) {
        say(
          (over === 3 ? 'Draw!' : over === 1 ? 'Blue wins!' : 'Gold wins!') +
            ' ' +
            v.score.join(' to ') +
            '. Replay to review each choice or retry the farm.',
        );
        return;
      }
      const { gain, risk, boxes } = consequences(v, selected);
      say(
        (notice || '') +
          (v.turn === 1 ? 'Blue' : 'Gold') +
          ' · ' +
          (boxes
            ? 'Claim ' + gain + ' points and move again.'
            : risk
              ? 'This gives away a fourth side.'
              : 'No open fourth side here.') +
          ' Tap the highlighted rail again to build.',
      );
    }
    function refresh(action = 0) {
      cache = match(j, log(), s.local);
      log().length = cache.used;
      v = cache.v;
      board = v.farm;
      review = null;
      if (result(v) === 1 && !s.local) s.medals[j] = Math.max(s.medals[j], v.score[0] - v.score[1]);
      selected = open(v)[0];
      notice = '';
      draw(action);
    }
    function load(d) {
      s.page = j = (s.page + 8 + d) % 8;
      refresh();
    }
    function cycle(d) {
      if (review !== null) {
        review = Math.max(0, Math.min(cache.moves.length, review + d));
        v = replay(j, cache.moves.slice(0, review));
        draw();
        return;
      }
      if (result(v)) return;
      const choices = open(v);
      selected = choices[(choices.indexOf(selected) + d + choices.length) % choices.length];
      notice = '';
      draw();
    }
    function claim() {
      if (review !== null || result(v) || v.rails[selected]) return;
      log().push(selected);
      refresh(1);
      if (!s.local && cache.round.length > 1) {
        notice = 'Rival placed ' + (cache.round.length - 1) + '. ';
        draw();
      }
    }
    function hint() {
      if (s.local || review !== null || result(v)) return;
      selected = choose(v, 2);
      notice = open(v).length <= 12 ? 'Endgame search. ' : 'Scout suggests this rail. ';
      draw();
    }
    function rewind() {
      if (review === null) {
        log().pop();
        refresh();
      }
    }
    function reset() {
      s.logs[idx()] = [];
      refresh();
    }
    function switchMode() {
      s.local = !s.local;
      refresh();
    }
    function show() {
      if (cache.moves.length) {
        review = 0;
        v = start(j);
        draw();
      }
    }
    function close() {
      v = cache.v;
      review = null;
      draw();
    }
    c.onpointerdown = (e) => {
      if (review !== null) {
        cycle(1);
        return;
      }
      if (result(v)) return;
      const [x, y] = point(e);
      let best = -1,
        dist = 42;
      for (const i of open(v)) {
        const [a, b, u, w] = coords(board, i),
          d = Math.hypot(x - (a + u) / 2, y - (b + w) / 2);
        if (d < dist) {
          best = i;
          dist = d;
        }
      }
      if (best < 0) return;
      if (best === selected) claim();
      else {
        selected = best;
        notice = '';
        draw();
      }
    };
    hotkeys({
      ArrowLeft: () => cycle(-1),
      ArrowRight: () => cycle(1),
      x: claim,
      h: hint,
      u: rewind,
      r: reset,
      b: show,
      Escape: close,
      n: () => load(1),
      p: () => load(-1),
      t: switchMode,
    });
    guide(
      'Fence a farm with a friend on one device or challenge three solo rivals. Tap the middle of a rail to highlight it, tap again to build. Or use Left and Right then X. Claim the fourth side for the printed points and another move. A blue pond is worth zero but still grants a move. Gray fences are fixed. Highest total wins. H scouts a solo move. U undoes your last choice and any replies. B reviews a game one rail at a time. Solo and local boards save separately.',
    );
    load(0);
  }
  if (typeof module !== 'undefined')
    module.exports = {
      fence,
      farms,
      start,
      open,
      choose,
      lay,
      consequences,
      replay,
      match,
      result,
      coords,
    };
  else root.Cabinets.games.fence = fence;
})(globalThis);
