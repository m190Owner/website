(function (root) {
  'use strict';
  function init(f) {
    return { crop: f.start.slice(), turn: 0, score: [0, 0], ice: 3, last: -1, done: false };
  }
  function harvest(f, r, move) {
    let i = move % 5,
      freeze = move >= 5,
      p = r.turn % 2;
    if (r.done || !r.crop[i] || (freeze && !(r.ice & (1 << p)))) return null;
    const score = r.score.slice(),
      points = r.crop[i] * (f.sun[r.turn] === i ? 2 : 1);
    score[p] += points;
    const lost = [];
    const crop = r.crop.map((v, j) => {
      if (i === j) return 0;
      let n = v + (freeze ? 0 : 1 + Number(Math.abs(i - j) === 1));
      if (n > 9) {
        lost.push(j);
        return 1;
      }
      return n;
    });
    const turn = r.turn + 1;
    return {
      crop,
      turn,
      score,
      points,
      last: i,
      lost,
      done: turn === f.sun.length,
      ice: freeze ? r.ice & ~(1 << p) : r.ice,
    };
  }
  function replay(f, row) {
    let r = init(f);
    for (let move of row) {
      const a = harvest(f, r, move);
      if (!a) break;
      r = a;
    }
    return r;
  }
  function bot(f, r, depth, alpha = -Infinity, beta = Infinity) {
    const p = r.turn % 2,
      diff = r.score[p] - r.score[p ^ 1];
    if (!depth || r.done) return { value: diff };
    let best = { value: -Infinity };
    const moves = [];
    for (let m = 0; m < 10; m++) {
      const a = harvest(f, r, m);
      if (a) moves.push({ a, m });
    }
    moves.sort((a, b) => b.a.points - a.a.points);
    for (const { a, m } of moves) {
      let v = -bot(f, a, depth - 1, -beta, -alpha).value;
      if (v > best.value) best = { value: v, m };
      alpha = Math.max(alpha, v);
      if (alpha >= beta) break;
    }
    return best;
  }
  function stars(r) {
    let d = r.score[0] - r.score[1];
    return r.done && d > 0 ? 1 + Number(d >= 5) + Number(d >= 10) : 0;
  }
  const orchards = [
    { start: [7, 6, 4, 6, 5], sun: [1, 1, 3, 2, 3, 0, 2, 1], depth: 1, name: 'Spring' },
    { start: [7, 8, 7, 8, 7], sun: [4, 4, 3, 4, 4, 1, 0, 1], depth: 1, name: 'Old lane' },
    { start: [6, 2, 3, 2, 4], sun: [0, 2, 1, 0, 1, 2, 3, 4], depth: 1, name: 'Copper' },
    { start: [7, 6, 8, 6, 3], sun: [0, 4, 3, 4, 4, 3, 1, 1], depth: 2, name: 'Meadow' },
    { start: [4, 7, 4, 8, 6], sun: [4, 3, 4, 3, 1, 0, 4, 0, 2, 1], depth: 2, name: 'East hill' },
    { start: [2, 5, 6, 7, 3], sun: [2, 0, 4, 2, 1, 0, 4, 4, 1, 1], depth: 2, name: 'Brambles' },
    { start: [2, 7, 6, 6, 5], sun: [3, 1, 2, 0, 4, 4, 4, 1, 4, 2], depth: 3, name: 'Beech' },
    { start: [8, 3, 3, 5, 2], sun: [0, 4, 1, 0, 1, 0, 3, 0, 2, 3], depth: 3, name: 'Fork' },
    { start: [2, 5, 4, 7, 4], sun: [3, 4, 1, 2, 0, 1, 0, 1, 0, 2, 1, 0], depth: 3, name: 'Hollow' },
    { start: [5, 5, 4, 8, 8], sun: [4, 4, 3, 1, 2, 2, 1, 0, 3, 0, 3, 3], depth: 4, name: 'Moonhill' },
    { start: [6, 8, 4, 4, 2], sun: [1, 2, 3, 2, 4, 4, 3, 0, 1, 3, 1, 3], depth: 4, name: 'Red barn' },
    { start: [2, 7, 8, 2, 8], sun: [1, 1, 0, 4, 1, 0, 3, 3, 1, 3, 3, 3], depth: 4, name: 'Solstice' },
  ];
  function windfall(u) {
    const { s, canvas, button, guide, metrics, score, say, hotkeys } = u;
    const { c, rect, line, text, dot, point } = canvas('Windfall', 800, 498);
    let f,
      r,
      id = 0,
      freeze = false,
      review = -1,
      note = '';
    const ink = '#241c3d',
      mint = '#aff79a',
      gold = '#ffdc78',
      pink = '#ff9ea6',
      blue = '#96ecff',
      cream = '#fff9e3';
    const log = () => (s.duo ? s.local : s.logs)[s.page],
      best = () => s.best[s.page];
    const player = (i) => (i ? (s.duo ? 'Rose' : 'Robin') : 'Fern'),
      move = () => id + (freeze ? 5 : 0);
    function draw(v) {
      rect(0, 0, 800, 498, ink);
      text(s.page + 1 + '/12  ' + f.name, 20, 25, 25, cream, 'left');
      text(s.duo ? 'TWO PLAYERS' : 'ROBIN  ' + f.depth + '/4', 778, 25, 22, pink, 'right');
      const active = r.turn % 2;
      for (const k of [0, 1]) {
        const x = 14 + 390 * k;
        rect(x, 50, 382, 56, active === k && !r.done ? '#4b405b' : '#332a48');
        text(player(k) + '   ' + r.score[k], x + 15, 79, 26, k ? pink : mint, 'left');
        text(
          r.ice & (1 << k) ? 'FROST' : 'SPENT',
          x + 361,
          79,
          21,
          r.ice & (1 << k) ? blue : '#b4aac4',
          'right',
        );
      }
      rect(0, 119, 800, 230, '#485466');
      dot(650, 202, 65, '#e98f67');
      for (let i = 0; i < 19; i++) dot(i * 49, 346 - (i % 5) * 7, 76, '#294752');
      rect(0, 318, 800, 31, '#426747');
      for (let i = 0; i < 5; i++) {
        let x = 92 + i * 154,
          sun = f.sun[r.turn] === i,
          h = r.crop[i];
        if (i === id && !r.done) rect(x - 72, 120, 144, 227, freeze ? '#84efff42' : '#ffffff26');
        rect(x - 10, 230, 20, 98, '#805446');
        for (let j = -1; j <= 1; j++) line(x, 293, x + j * 44, 242, '#805446', 10);
        for (let j = -1; j <= 1; j++) dot(x + j * 31, 222 + Math.abs(j) * 13, 39, '#23624e');
        dot(x, 202, 48, '#327c58');
        for (let k = 0; k < h; k++) {
          const a = k * 2.4;
          dot(x + 52 * Math.cos(a), 222 + 39 * Math.sin(a), 9, h >= 8 ? pink : '#e68d65');
        }
        dot(x, 219, 31, sun ? gold : ink);
        text(h || '–', x, 220, 36, sun ? ink : cream);
        text(sun ? '×2' : '#' + (i + 1), x, 144, 24, sun ? gold : cream);
        let col = i === id && !r.done ? (freeze ? blue : gold) : '#273651';
        rect(x - 60, 290, 120, 49, col);
        text(
          r.done ? '#' + (i + 1) : h ? '+' + h * (sun ? 2 : 1) : 'Bare',
          x,
          315,
          25,
          i === id && !r.done ? ink : cream,
        );
      }
      if (v) {
        text('After pick', 17, 377, 21, blue, 'left');
        for (let i = 0; i < 5; i++)
          text(
            i + 1 + '→' + v.crop[i] + (v.lost.includes(i) ? '!' : ''),
            202 + i * 130,
            377,
            23,
            v.lost.includes(i) ? pink : cream,
          );
      } else text(r.done ? 'HARVEST OVER' : 'Choose a tree with fruit', 400, 377, 23, gold);
      text('Double', 14, 444, 22, gold, 'left');
      const w = 672 / f.sun.length;
      f.sun.forEach((tree, i) => {
        let x = 112 + w * i;
        rect(x, 415, w - 5, 57, i === r.turn ? gold : i < r.turn ? '#39304c' : '#504363');
        text(tree + 1, x + w / 2 - 2, 444, 25, i === r.turn ? ink : i < r.turn ? '#b4a6ba' : cream);
      });
    }
    function show(n = 0) {
      const lock = r.done || review >= 0,
        p = r.turn % 2;
      const v = lock ? null : harvest(f, r, move());
      metrics(
        ['Pick', r.turn + '/' + f.sun.length],
        ['Fern', r.score[0]],
        [player(1), r.score[1]],
        ['Best', stars(replay(f, best())) + '/3'],
      );
      for (let i = 0; i < 5; i++) trees[i].disabled = lock || !r.crop[i];
      go.disabled = !v;
      ice.disabled = lock || !(r.ice & (1 << p));
      ice.textContent = freeze ? 'Frost on' : 'Frost';
      undo.disabled = review >= 0 || !log().length;
      reset.disabled = review >= 0;
      hint.disabled = lock || s.duo;
      duo.textContent = s.duo ? 'Solo' : 'Two players';
      film.disabled = s.duo || !best().length;
      film.textContent = review >= 0 ? 'Return' : 'Best match';
      step.hidden = review < 0;
      step.disabled = review < 0 || review >= best().length;
      const result =
        r.score[0] === r.score[1] ? 'Tie!' : player(Number(r.score[0] < r.score[1])) + ' wins!';
      const msg =
        review >= 0
          ? 'Best match · Enter steps through each pick.'
          : r.done
            ? result + (s.duo ? ' Rematch?' : ' ' + stars(r) + '/3 stars. N for next orchard.')
            : note ||
              player(p) +
                ' picks tree ' +
                (id + 1) +
                ' for ' +
                v.points +
                '. ' +
                (freeze
                  ? 'Growth frozen.'
                  : v.lost.length
                    ? 'Fruit falls at ' + v.lost.map((i) => i + 1).join(', ') + '.'
                    : 'No fruit falls.') +
                (r.last < 0
                  ? ''
                  : ' ' + player(1 - p) + ' just took ' + r.points + ' on ' + (r.last + 1) + '.');
      say(msg);
      c.setAttribute(
        'aria-label',
        msg +
          ' Fruit ' +
          r.crop.join(', ') +
          '. Future doubles ' +
          f.sun
            .slice(r.turn)
            .map((i) => i + 1)
            .join(', ') +
          (v ? '. After pick ' + v.crop.join(', ') : ''),
      );
      draw(v);
      score(
        s.best.reduce((v, row, i) => v + stars(replay(orchards[i], row)), 0),
        n,
      );
    }
    function refresh(n = 0) {
      if (!s.duo && !r.done && r.turn % 2) {
        const { m } = bot(f, r, f.depth);
        log().push(m);
        r = harvest(f, r, m);
      }
      if (!s.duo && stars(r)) {
        const old = replay(f, best());
        if (r.score[0] - r.score[1] > old.score[0] - old.score[1]) s.best[s.page] = log().slice();
      }
      freeze = false;
      id = r.crop.findIndex(Boolean);
      note = '';
      show(n);
    }
    function open(d) {
      s.page = (s.page + 12 + d) % 12;
      f = orchards[s.page];
      review = -1;
      r = replay(f, log());
      log().length = r.turn;
      refresh();
    }
    const trees = Array.from({ length: 5 }, (_, i) =>
      button('' + (i + 1), () => {
        id = i;
        note = '';
        show();
      }),
    );
    const go = button('Pick', () => {
      const m = move();
      log().push(m);
      r = harvest(f, r, m);
      refresh(1);
    });
    const ice = button('Frost', () => {
      freeze = !freeze;
      note = '';
      show();
    });
    const undo = button('Undo', () => {
      log().length -= s.duo ? 1 : 2;
      open(0);
    });
    const reset = button('Rematch', () => {
      log().length = 0;
      open(0);
    });
    const duo = button('Two players', () => {
      s.duo = !s.duo;
      open(0);
    });
    const hint = button('Suggest', () => {
      const { m } = bot(f, r, 5);
      id = m % 5;
      freeze = m >= 5;
      note = 'Try tree ' + (id + 1) + (freeze ? ' with frost.' : ' without frost.');
      show();
    });
    function view(v) {
      review = v;
      r = replay(f, best().slice(0, v));
      id = r.last >= 0 ? r.last : 0;
      freeze = false;
      show();
    }
    const film = button('Best match', () => (review >= 0 ? open(0) : view(0))),
      step = button('Step', () => view(review + 1));
    button('Previous', () => open(-1));
    button('Next orchard', () => open(1));
    hotkeys({
      ...Object.fromEntries(trees.map((t, i) => [i + 1, () => t.click()])),
      Enter: () => (review >= 0 ? step.click() : go.click()),
      f: () => ice.click(),
      u: () => undo.click(),
      r: () => reset.click(),
      d: () => duo.click(),
      h: () => hint.click(),
      v: () => film.click(),
      j: () => open(-1),
      n: () => open(1),
    });
    c.onpointerdown = (e) => {
      const [x, y] = point(e);
      if (y >= 119 && y < 350) trees[Math.floor((x - 15) / 154)]?.click();
    };
    guide(
      'Tap a tree or press 1–5, then Pick or Enter. The gold tree pays double. The bottom strip shows future doubles. Picked trees empty. All others grow by one, immediate neighbors by two instead. Above nine, fruit falls and leaves one. Each side can use F once to freeze all growth for that pick. Win by 1, 5 or 10 for stars. H suggests, U undoes and R restarts. D toggles two-player play. V reviews with Enter. J/N change orchards.',
    );
    s.best.forEach((row, i) => {
      const a = replay(orchards[i], row);
      if (a.turn !== row.length || !stars(a)) s.best[i] = [];
    });
    open(0);
  }
  if (typeof module !== 'undefined')
    module.exports = { windfall, orchards, harvest, init, bot, stars, replay };
  else root.Cabinets.games.windfall = windfall;
})(globalThis);
