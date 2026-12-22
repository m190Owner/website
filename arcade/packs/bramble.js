(function (root) {
  'use strict';
  // Two gardeners share a 7 by 7 orchard. Move a gardener in a straight line, then
  // plant along any clear line from the landing square, including back down the path.
  const gardens = [
    ['Gatehouse', 43, 5, [16, 32, 24]],
    ['Twin wells', 45, 3, [15, 19, 29, 33]],
    ['The terrace', 42, 6, [9, 10, 17, 31, 38, 39]],
    ['Crossroads', 28, 20, [0, 6, 42, 48, 23, 25, 17, 31]],
    ['The hollow', 44, 4, [10, 11, 16, 18, 30, 32, 37, 38]],
    ['Old abbey', 35, 13, [1, 8, 12, 15, 18, 30, 33, 36, 40, 47]],
    ['Glass orchard', 47, 1, [6, 7, 9, 13, 17, 23, 25, 31, 35, 39, 41, 42]],
    ['Coronation', 42, 6, [3, 9, 11, 19, 24, 29, 37, 39, 45]],
  ];
  const alphabet = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVW';
  const label = (q) => 'ABCDEFG'[q % 7] + (1 + Math.floor(q / 7));
  function initial(i) {
    const [, a, b, rocks] = gardens[i];
    return { at: [a, b], blocked: new Set(rocks), turn: 0, history: [] };
  }
  function steps(a, from, other) {
    const result = [];
    for (const [dx, dy] of [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ]) {
      let x = (from % 7) + dx,
        y = Math.floor(from / 7) + dy;
      while (x >= 0 && x < 7 && y >= 0 && y < 7) {
        const q = 7 * y + x;
        if (q === other || a.blocked.has(q)) break;
        result.push(q);
        x += dx;
        y += dy;
      }
    }
    return result;
  }
  const destinations = (a, side = a.turn) => steps(a, a.at[side], a.at[1 - side]);
  function plant(a, to, tree) {
    if (!destinations(a).includes(to) || !steps(a, to, a.at[1 - a.turn]).includes(tree)) return null;
    const at = a.at.slice();
    at[a.turn] = to;
    return {
      at,
      blocked: new Set([...a.blocked, tree]),
      turn: 1 - a.turn,
      history: [...a.history, [to, tree]],
    };
  }
  const encode = ([to, tree]) => alphabet[to] + alphabet[tree];
  function replay(i, path) {
    let a = initial(i);
    for (let j = 0; j + 1 < path.length; j += 2) {
      const next = plant(a, alphabet.indexOf(path[j]), alphabet.indexOf(path[j + 1]));
      if (!next) break;
      a = next;
    }
    return a;
  }
  function moves(a) {
    const list = [];
    for (const to of destinations(a))
      for (const tree of steps(a, to, a.at[1 - a.turn])) list.push([to, tree]);
    return list;
  }
  function space(a, side) {
    const seen = new Set([a.at[side]]);
    for (const q of seen)
      for (const d of [-7, -1, 1, 7]) {
        const v = q + d;
        if (
          v < 0 ||
          v >= 49 ||
          v === a.at[1 - side] ||
          a.blocked.has(v) ||
          Math.abs((v % 7) - (q % 7)) > 1
        )
          continue;
        seen.add(v);
      }
    return seen.size - 1;
  }
  function evaluate(a, side) {
    const enemy = 1 - side,
      them = destinations(a, enemy).length,
      us = destinations(a, side).length;
    if (!destinations(a).length) return a.turn === side ? -10000 : 10000;
    return (us - them) * 3 + (space(a, side) - space(a, enemy)) * 4;
  }
  function pick(a, level) {
    const side = a.turn,
      options = moves(a);
    if (!options.length) return null;
    const candidates = options
      .map((m) => {
        const b = plant(a, ...m);
        const value = !destinations(b).length
          ? 10000
          : level === 0
            ? destinations(b, side).length
            : evaluate(b, side);
        return { m, b, value };
      })
      .sort((x, y) => y.value - x.value);
    if (level < 2 || candidates[0].value === 10000) return candidates[0].m;
    // The master compares the strongest replies to the most promising placements.
    let best = -Infinity,
      chosen;
    for (const { m, b, value } of candidates.slice(0, 10)) {
      let worst = Infinity;
      for (const reply of moves(b)) {
        const v = evaluate(plant(b, ...reply), side);
        worst = Math.min(worst, v + 0.15 * value);
        if (worst <= best) break;
      }
      if (worst > best) {
        best = worst;
        chosen = m;
      }
    }
    return chosen;
  }
  function bramble(u) {
    const { s, canvas, metrics, button, keys, score, guide, hotkeys, say } = u;
    const { c, point, bg, text, line, dot, rect } = canvas(
      'Orchard. Select a lit square to move, then a second square to plant.',
      684,
      502,
    );
    const cream = '#fff0c8',
      pink = '#ff8d80',
      mint = '#9cf0b8',
      sky = '#8cd4ff',
      gold = '#ffd478',
      ink = '#152339';
    const names = ['Saffron', 'Frost'],
      col = [gold, sky],
      ranks = ['Sprout', 'Holly', 'Elder'];
    const level = () => (s.page < 3 ? 0 : s.page < 6 ? 1 : 2);
    const slot = () => s.page + (s.local ? 8 : 0),
      log = () => s.logs[slot()];
    let a,
      to = null,
      cursor = 0,
      tree = null,
      ask = false,
      reveal = false;
    const over = () => !destinations(a).length;
    const valid = () => (to === null ? destinations(a) : steps(a, to, a.at[1 - a.turn]));
    const commit = button('Plant', play, keys, 'primary'),
      cancel = button('Reselect', resetSelection),
      show = button('Rival paths', paths),
      undo = button('Undo', back),
      help = button('Advice', advice),
      newGame = button('New game', restart),
      prev = button('‹ Grove', () => page(-1)),
      next = button('Grove ›', () => page(1)),
      mode = button('Local duel', toggle);
    function load() {
      a = replay(s.page, log());
      s.logs[slot()] = log().slice(0, 2 * a.history.length);
      if (!s.local && a.turn === 1 && !over()) {
        const m = pick(a, level());
        a = plant(a, ...m);
        s.logs[slot()] += encode(m);
      }
      resetSelection();
    }
    function resetSelection() {
      to = tree = null;
      cursor = a.at[a.turn];
      reveal = false;
      update();
    }
    function page(d) {
      if (!gardens[s.page + d]) return;
      s.page += d;
      load();
    }
    function toggle() {
      s.local = !s.local;
      load();
    }
    function restart() {
      if (log() && !over() && !ask) {
        update('Confirm reset to restart this grove. Wins stay saved.', 0, true);
        return;
      }
      s.logs[slot()] = '';
      load();
    }
    function back() {
      if (!log()) return;
      s.logs[slot()] = log().slice(0, s.local || a.turn === 1 ? -2 : -4);
      load();
    }
    function paths() {
      if (over()) return;
      reveal = !reveal;
      update();
    }
    function advice() {
      if (s.local || over()) return;
      const m = pick(a, 2);
      [to, tree] = m;
      cursor = tree;
      update(
        'Try ' + label(to) + ', plant on ' + label(tree) + '. Review the rival paths before committing.',
      );
    }
    function choose(q) {
      if (over()) return;
      cursor = q;
      if (to !== null && q === to) {
        resetSelection();
        return;
      }
      if (!valid().includes(q)) {
        update('Choose a lit square in the same row or column. Trees block both gardeners.');
        return;
      }
      if (to === null) to = q;
      else tree = q;
      update();
    }
    function moveCursor(dx, dy) {
      if (over()) return;
      const x = Math.max(0, Math.min(6, (cursor % 7) + dx)),
        y = Math.max(0, Math.min(6, Math.floor(cursor / 7) + dy));
      cursor = x + 7 * y;
      update();
    }
    function play() {
      if (to === null || tree === null || over()) return;
      const m = [to, tree];
      a = plant(a, ...m);
      s.logs[slot()] += encode(m);
      if (!s.local) {
        if (over()) s.won |= 1 << s.page;
        else {
          const reply = pick(a, level());
          a = plant(a, ...reply);
          s.logs[slot()] += encode(reply);
        }
      }
      to = tree = null;
      cursor = a.at[a.turn];
      reveal = false;
      update('', 1);
    }
    function update(msg = '', actions = 0, confirm = false) {
      ask = confirm;
      const done = over(),
        last = a.history.at(-1),
        other = 1 - a.turn;
      const actor = s.local ? names[a.turn] : 'You',
        opponent = s.local ? names[other] : ranks[level()];
      const victor = s.local ? names[other] : other === 0 ? 'You' : opponent;
      metrics(
        ['Grove', s.page + 1 + '/8'],
        ['Player', done ? 'End' : actor],
        ['Trees', a.history.length],
        ['Won', s.won.toString(2).replaceAll('0', '').length + '/8'],
      );
      commit.disabled = done || tree === null;
      commit.textContent = tree === null ? 'Plant' : 'Plant ' + label(tree);
      cancel.disabled = to === null;
      show.disabled = done;
      show.textContent = reveal ? 'Hide paths' : 'Rival paths';
      undo.disabled = !log();
      help.hidden = s.local;
      help.disabled = done;
      newGame.textContent = ask ? 'Confirm reset' : 'New game';
      mode.textContent = s.local ? 'Solo' : 'Local duel';
      prev.disabled = !s.page;
      next.disabled = s.page === 7;
      next.className = !s.local && done && a.turn === 1 ? 'primary' : '';
      const result = done
        ? victor + (victor === 'You' ? ' win! ' : ' wins! ') + names[a.turn] + ' has no move.'
        : null;
      say(
        msg ||
          result ||
          (to === null
            ? (last
                ? (s.local ? names[other] : opponent) +
                  ' moved to ' +
                  label(last[0]) +
                  ' and planted ' +
                  label(last[1]) +
                  '. '
                : '') +
              (s.local ? actor + ' moves. ' : '') +
              'Choose a green dot to move.'
            : tree === null
              ? 'Choose a seed spot in a straight line from ' + label(to) + '. Your old square is open.'
              : 'Move to ' +
                label(to) +
                ' and plant ' +
                label(tree) +
                '. ' +
                (destinations(plant(a, to, tree)).length
                  ? 'Press Plant to commit.'
                  : 'This traps your rival!')),
      );
      score(s.won.toString(2).replaceAll('0', '').length, actions);
      draw();
    }
    const X = (q) => 53 + 62 * (q % 7),
      Y = (q) => 67 + 62 * Math.floor(q / 7);
    function draw() {
      bg('#14192d');
      const done = over(),
        last = a.history.at(-1);
      const preview = tree === null ? a : plant(a, to, tree);
      const positions = a.at.slice();
      if (to !== null) positions[a.turn] = to;
      const choices = done ? [] : valid(),
        threat = steps(preview, positions[1 - a.turn], positions[a.turn]);
      for (let j = 0; j < 7; j++) {
        text('ABCDEFG'[j], X(j), 19, 19, cream);
        text(String(j + 1), 11, Y(j), 19, cream);
      }
      for (let q = 0; q < 49; q++) {
        const x = X(q),
          y = Y(q);
        rect(x - 30, y - 30, 60, 60, q % 2 ? '#245044' : '#21463f');
        if (q % 3 === 1) {
          line(x - 15, y + 7, x - 21, y - 2, '#376454', 3);
          line(x - 15, y + 7, x - 11, y - 5, '#376454', 3);
        }
        if (a.blocked.has(q) || q === tree) {
          if (gardens[s.page][3].includes(q)) {
            dot(x, y + 4, 23, '#192f3c');
            dot(x - 2, y, 21, '#646e83');
            dot(x - 5, y - 4, 16, '#83919a');
            rect(x - 15, y - 13, 13, 5, '#adbfbc');
          } else {
            rect(x - 6, y, 12, 22, '#b37846');
            dot(x, y - 6, 21, ink);
            dot(x, y - 7, 18, q === tree ? gold : '#65b16a');
            dot(x - 8, y - 11, 10, q === tree ? cream : '#9cd67c');
            dot(x + 5, y - 3, 5, pink);
          }
        }
        if (last && last[1] === q) {
          rect(x - 23, y + 23, 46, 4, col[1 - a.turn]);
        }
        if (reveal && threat.includes(q)) {
          line(x - 20, y - 21, x + 19, y - 21, pink, 4);
        }
        if (choices.includes(q) && q !== tree) {
          dot(x, y, 11, ink);
          dot(x, y, 7, to === null ? mint : gold);
        }
        if (q === cursor && !done) {
          for (const sign of [-1, 1]) {
            rect(x - 27, y + sign * 26, 54, 3, cream);
            rect(x + sign * 26, y - 26, 3, 54, cream);
          }
        }
      }
      if (to !== null) {
        line(X(a.at[a.turn]), Y(a.at[a.turn]), X(to), Y(to), mint, 4);
        if (tree !== null) line(X(to), Y(to), X(tree), Y(tree), gold, 3);
      }
      positions.forEach((q, i) => {
        const x = X(q),
          y = Y(q);
        dot(x, y + 3, 24, ink);
        dot(x, y + 3, 20, col[i]);
        rect(x - 17, y - 5, 34, 13, ink);
        for (const d of [-1, 1]) rect(x + d * 8 - 3, y - 2, 6, 6, cream);
        rect(x - 19, y - 18, 38, 8, col[i]);
        rect(x - 13, y - 25, 26, 8, col[i]);
        if (i === a.turn && !done) rect(x - 8, y + 25, 16, 3, col[i]);
      });
      const right = 568;
      text(gardens[s.page][0].toUpperCase(), right, 44, 22, cream);
      text(s.local ? 'LOCAL DUEL' : 'VS ' + ranks[level()].toUpperCase(), right, 80, 22, sky);
      rect(464, 110, 208, 95, '#2a3048');
      text(done ? 'WINNER' : to === null ? '1 · MOVE' : '2 · PLANT', right, 138, 21, cream);
      const player = done ? 1 - a.turn : a.turn;
      text(names[player].toUpperCase(), right, 177, 26, col[player]);
      text(tree === null ? 'OPEN SQUARES' : 'AFTER PLANT', right, 248, 20, cream);
      for (let i = 0; i < 2; i++) {
        const count = steps(preview, positions[i], positions[1 - i]).length;
        text(names[i], 474, 284 + 55 * i, 20, col[i], 'left');
        text(count, 657, 284 + 55 * i, 22, cream, 'right');
        for (let k = 0; k < 12; k++)
          rect(475 + k * 15, 301 + 55 * i, 12, 7, k < count ? col[i] : '#384058');
      }
      text(reveal ? 'RED = RIVAL' : 'CURSOR ' + label(cursor), right, 406, 19, reveal ? pink : mint);
      text(s.won & (1 << s.page) ? '★ CLEARED' : 'GROVE ' + (s.page + 1), right, 448, 19, gold);
    }
    c.onpointerdown = (e) => {
      const [x, y] = point(e),
        u = Math.floor((x - 22) / 62),
        v = Math.floor((y - 36) / 62);
      if (u >= 0 && u < 7 && v >= 0 && v < 7) choose(v * 7 + u);
    };
    hotkeys({
      ArrowUp: () => moveCursor(0, -1),
      ArrowDown: () => moveCursor(0, 1),
      ArrowLeft: () => moveCursor(-1, 0),
      ArrowRight: () => moveCursor(1, 0),
      x: () => (tree !== null ? play() : choose(cursor)),
      Escape: resetSelection,
      z: back,
      h: advice,
      r: restart,
      v: paths,
      n: () => page(1),
      b: () => page(-1),
    });
    guide(
      'You are Saffron. Slide any distance in a row or column, then plant one tree on a clear line from your new square. The square you left is fair game. No jumping. The first player unable to move on their turn loses, even if both are trapped. Tap to choose or use arrows and X to select and commit. Escape reselects. V previews rival paths, H suggests a turn, Z undoes. Local duels save separately. B and N change groves.',
    );
    load();
  }
  if (typeof module !== 'undefined')
    module.exports = {
      bramble,
      gardens,
      initial,
      steps,
      destinations,
      plant,
      moves,
      encode,
      replay,
      pick,
      space,
    };
  else root.Cabinets.games.bramble = bramble;
})(globalThis);
