(function (root) {
  'use strict';
  const rings = [
    [0, 1, 2, 3, 4, 5, 11, 17, 23, 29, 35, 34, 33, 32, 31, 30, 24, 18, 12, 6],
    [7, 8, 9, 10, 16, 22, 28, 27, 26, 25, 19, 13],
    [14, 15, 21, 20],
  ];
  const boards = [
    ['Meridian', [1, -1, 1], []],
    ['Crescent', [-1, 1, -1], [8, 27]],
    ['Dippers', [2, 1, -1], [12, 23, 16, 19]],
    ['Sundial', [-1, -2, 1], [1, 34, 4, 31]],
    ['Starboard', [2, -2, -1], [3, 13, 22, 32]],
    ['Eventide', [-2, 1, 2], [7, 10, 25, 28]],
    ['Sunspots', [3, 2, -1], [4, 9, 15, 20, 26, 31]],
    ['Supernova', [-3, 2, 2], [8, 16, 27, 19, 1, 34]],
  ].map(([name, speed, blocks]) => {
    const tracks = rings.map((r) => r.filter((i) => !blocks.includes(i))),
      track = Array(36).fill(-1),
      dest = Array.from({ length: 36 }, (_, i) => i);
    tracks.forEach((r, j) =>
      r.forEach((i, k) => {
        track[i] = j;
        dest[i] = r[(k + r.length + speed[j]) % r.length];
      }),
    );
    return { name, speed, blocks, tracks, track, dest };
  });
  const rows = [];
  for (let y = 0; y < 6; y++)
    for (let x = 0; x < 6; x++)
      for (const [dx, dy] of [
        [1, 0],
        [0, 1],
        [1, 1],
        [-1, 1],
      ]) {
        if (x + dx * 3 < 0 || x + dx * 3 >= 6 || y + dy * 3 >= 6) continue;
        rows.push([0, 1, 2, 3].map((j) => x + y * 6 + j * (dx + 6 * dy)));
      }
  function start(b) {
    const cells = Array(36).fill(0);
    for (const i of b.blocks) cells[i] = 3;
    return { cells, turn: 1, brakes: 3, count: 0, win: 0, lines: [], last: -1 };
  }
  function moves(s) {
    const result = [];
    if (!s.win)
      for (let i = 0; i < 36; i++)
        if (!s.cells[i]) {
          result.push(i);
          if (s.brakes & s.turn) result.push(i + 36);
        }
    return result;
  }
  // Code 0–35 places a stone before rotation. Add 36 to spend a brake.
  // Obelisks stay fixed and are skipped by moving rings.
  function play(b, s, m) {
    if (!Number.isInteger(m) || m < 0 || m >= 72 || s.win) return s;
    const i = m % 36,
      stop = m >= 36;
    if (s.cells[i] || (stop && !(s.brakes & s.turn))) return s;
    const cells = s.cells.slice();
    if (!stop) for (const j of b.tracks[b.track[i]]) cells[b.dest[j]] = s.cells[j];
    const last = stop ? i : b.dest[i];
    cells[last] = s.turn;
    let win = 0;
    const lines = [];
    for (const row of rows) {
      const v = cells[row[0]];
      if ((v === 1 || v === 2) && v === cells[row[1]] && v === cells[row[2]] && v === cells[row[3]]) {
        win |= v;
        lines.push(row);
      }
    }
    if (s.count + 1 === 36 - b.blocks.length && !win) win = 3;
    return {
      cells,
      turn: 3 - s.turn,
      brakes: stop ? s.brakes & ~s.turn : s.brakes,
      count: s.count + 1,
      win,
      lines,
      last,
    };
  }
  function replay(b, log) {
    let s = start(b);
    for (const m of log) {
      const a = play(b, s, m);
      if (a === s) break;
      s = a;
    }
    return s;
  }
  function value(s, p) {
    if (s.win) return s.win === 3 ? 0 : (s.win === p ? 1 : -1) * (1e6 - s.count);
    let score = (s.brakes & p ? 14 : 0) - (s.brakes & (3 - p) ? 14 : 0);
    const worth = [0, 2, 17, 115];
    for (const row of rows) {
      let a = 0,
        b = 0;
      for (const i of row) {
        if (s.cells[i] === 3) {
          a = b = 1;
          break;
        }
        if (s.cells[i] === p) a++;
        else if (s.cells[i]) b++;
      }
      if (!a || !b) score += worth[a] - worth[b];
    }
    return score;
  }
  function suggest(board, s, depth = 2) {
    function search(state, d, lo, hi) {
      if (!d || state.win) return { v: value(state, state.turn) };
      let best = { v: -Infinity };
      const next = moves(state)
        .map((m) => {
          const child = play(board, state, m);
          return { m, child, v: value(child, state.turn) };
        })
        .sort((a, b) => b.v - a.v);
      for (const { m, child, v } of next) {
        const score = d === 1 || child.win ? v : -search(child, d - 1, -hi, -lo).v;
        if (score > best.v) best = { m, v: score };
        lo = Math.max(lo, score);
        if (lo >= hi || score > 900000) break;
      }
      return best;
    }
    return search(s, depth, -Infinity, Infinity).m;
  }
  function orbits(u) {
    const { canvas, metrics, say, score, button, hotkeys, guide, s } = u;
    const { rect, line, dot, text, bg, c, point } = canvas(
      'Orbit Four, a six by six board. Tap an empty socket to preview, tap again to confirm. Arrow keys move and Enter commits.',
      744,
      550,
    );
    const gold = '#ffd466',
      ice = '#77dfff',
      mint = '#90f9be',
      cream = '#fff1dd',
      ink = '#101528',
      pink = '#ff8eb0',
      hues = ['', gold, ice],
      levels = ['Scout', 'Pilot', 'Captain', 'Local duel'];
    let k,
      b,
      log,
      state,
      chosen = -1,
      stop = false,
      watch = -1,
      tip = false,
      cursor = 14;
    const xy = (i) => [69 + 74 * (i % 6), 94 + 74 * Math.floor(i / 6)],
      name = (i) => 'ABCDEF'[i % 6] + (1 + Math.floor(i / 6)),
      pilot = (p) => (p === 1 ? 'Sun' : 'Moon');
    function load() {
      k = s.page + 8 * s.level;
      b = boards[s.page];
      log = s.logs[k];
      state = replay(b, log);
      log.length = state.count;
      chosen = -1;
      tip = false;
      stop = false;
      watch = -1;
      cursor = 14;
      if (s.level !== 3 && !state.win && state.turn === 2) reply();
      refresh();
    }
    function reply() {
      const m = suggest(b, state, s.level + 1);
      log.push(m);
      state = play(b, state, m);
    }
    function piece(x, y, v) {
      dot(x, y + 3, 26, '#050b1a');
      dot(x, y, 25, hues[v]);
      if (v === 1) {
        dot(x, y, 15, '#ef8c45');
        dot(x, y, 10, gold);
        for (let j = 0; j < 8; j++)
          dot(x + 19 * Math.cos((j * Math.PI) / 4), y + 19 * Math.sin((j * Math.PI) / 4), 2, cream);
      } else {
        dot(x + 7, y - 5, 17, '#274564');
        dot(x + 8, y - 6, 3, cream);
      }
    }
    function draw(view, m) {
      bg(ink);
      text(b.name, 27, 26, 27, cream, 'left');
      text(levels[s.level], 712, 26, 23, ice, 'right');
      for (let i = 0; i < 36; i++) {
        const [x, y] = xy(i),
          j = b.track[i],
          v = view.cells[i];
        rect(x - 35, y - 35, 70, 70, j < 0 ? '#27273d' : ['#32305a', '#213f56', '#4a3050'][j]);
        if (j < 0) {
          for (const d of [-1, 1]) line(x - 13, y + d * 13, x + 13, y - d * 13, '#6d617e', 7);
        } else {
          dot(x, y, 27, '#10182c');
          if (v) piece(x, y, v);
          else dot(x, y, 5, '#485775');
        }
        if (i === view.last) {
          for (const d of [-1, 1]) line(x + d * 29, y - 16, x + d * 29, y + 16, mint, 4);
        }
        if (i === cursor && watch < 0 && !state.win) {
          for (const d of [-1, 1])
            for (const e of [-1, 1]) {
              line(x + d * 32, y + e * 32, x + d * 18, y + e * 32, cream, 3);
              line(x + d * 32, y + e * 32, x + d * 32, y + e * 18, cream, 3);
            }
        }
      }
      for (const row of view.lines) line(...xy(row[0]), ...xy(row[3]), cream, 7);
      for (let i = 0; i < 6; i++) {
        text(i + 1, 15, 94 + i * 74, 18, cream);
        text('ABCDEF'[i], 69 + i * 74, 524, 20, cream);
      }
      if (m >= 0) {
        const [x, y] = xy(m % 36),
          [a, d] = xy(view.last);
        if (m < 36) {
          for (let j = 1; j < 10; j++) dot(x + ((a - x) * j) / 10, y + ((d - y) * j) / 10, 3, cream);
          dot(x, y, 8, mint);
        }
      }
      rect(501, 59, 224, 440, '#1e2440');
      text(
        watch >= 0
          ? 'REPLAY'
          : view.win
            ? view.win === 3
              ? 'DRAW'
              : pilot(view.win) + ' wins'
            : pilot(state.turn) + ' turn',
        613,
        93,
        26,
        view.win ? hues[view.win] || cream : hues[state.turn],
      );
      text('RING DRIFT', 613, 144, 20, cream);
      b.speed.forEach((v, i) => {
        const col = m >= 0 && b.track[m % 36] === i ? mint : cream;
        rect(518, 163 + 43 * i, 190, 38, ['#32305a', '#213f56', '#4a3050'][i]);
        text(['Outer', 'Middle', 'Core'][i], 527, 182 + 43 * i, 21, col, 'left');
        text((v > 0 ? '↻' : '↺') + Math.abs(v), 694, 182 + 43 * i, 26, col, 'right');
      });
      text('BRAKES', 613, 324, 20, cream);
      for (const p of [1, 2]) {
        const x = 577 + 72 * (p - 1);
        dot(x, 363, 22, view.brakes & p ? hues[p] : '#3c435f');
        text(view.brakes & p ? 'Ⅱ' : '–', x, 363, 21, ink);
      }
      text(
        watch >= 0
          ? watch + ' / ' + log.length
          : m < 0
            ? state.win
              ? 'FINAL'
              : 'PICK A SLOT'
            : stop
              ? 'BRAKED'
              : tip
                ? 'TIP'
                : 'PREVIEW',
        613,
        427,
        21,
        mint,
      );
      text(
        m >= 0
          ? name(m % 36) + ' → ' + name(view.last)
          : view.last >= 0
            ? 'Last ' + name(view.last)
            : 'Four in line',
        613,
        469,
        24,
        cream,
      );
    }
    function refresh(action = 0, note = '') {
      const reviewing = watch >= 0,
        locked = reviewing || !!state.win,
        m = chosen < 0 ? -1 : chosen + (stop ? 36 : 0),
        view = reviewing ? replay(b, log.slice(0, watch)) : m >= 0 ? play(b, state, m) : state;
      if (state.win === 1 && s.level < 3) s.wins[s.page] = Math.max(s.wins[s.page], s.level + 1);
      const wins = s.wins.reduce((a, v) => a + v, 0);
      score(wins, action);
      metrics(
        ['Orbit', s.page + 1 + ' / 8'],
        ['Moves', view.count],
        ['Best', ['—', ...levels][s.wins[s.page]]],
        ['Stars', wins + ' / 24'],
      );
      place.disabled = locked || m < 0;
      cancel.disabled = locked || (m < 0 && !stop);
      brake.disabled = locked || !(state.brakes & state.turn);
      brake.textContent = stop ? 'Release brake' : 'Brake';
      hint.disabled = locked;
      undo.disabled = reviewing || !log.length;
      replayBtn.textContent = reviewing ? 'End replay' : 'Replay';
      replayBtn.disabled = !log.length;
      prev.disabled = !reviewing || watch === 0;
      after.disabled = !reviewing || watch === log.length;
      rival.textContent = 'Mode · ' + levels[s.level];
      const end =
        view.win === 3
          ? view.lines.length
            ? 'Both lines form together. Draw.'
            : 'Board full. Draw.'
          : pilot(view.win) + ' makes four!';
      say(
        note ||
          (reviewing
            ? watch
              ? 'Move ' +
                watch +
                ' · ' +
                name(log[watch - 1] % 36) +
                (log[watch - 1] >= 36 ? ' with brake.' : ' drifts to ' + name(view.last) + '.')
              : 'Opening position.'
            : state.win
              ? end + ' Replay the match or try another orbit.'
              : m >= 0
                ? (view.win
                    ? 'Preview · ' + end
                    : (tip ? 'Suggested · ' : 'Preview · ') +
                      name(chosen) +
                      ' lands on ' +
                      name(view.last) +
                      '.') + ' Tap again or press Place.'
                : stop
                  ? 'Brake armed. Choose a slot to hold the ring still.'
                  : pilot(state.turn) + ' to move. Tap an empty socket to preview its ring.'),
      );
      draw(view, m);
    }
    function choose(i) {
      if (watch >= 0 || state.win) return;
      cursor = i;
      if (state.cells[i]) {
        chosen = -1;
        refresh(0, 'Choose an open socket.');
        return;
      }
      if (i === chosen) {
        commit();
        return;
      }
      tip = false;
      chosen = i;
      refresh();
    }
    function commit() {
      if (state.win || watch >= 0 || chosen < 0) return;
      const m = chosen + (stop ? 36 : 0);
      state = play(b, state, m);
      log.push(m);
      chosen = -1;
      stop = false;
      tip = false;
      if (s.level !== 3 && !state.win) {
        reply();
        const response = log.at(-1);
        if (!state.win) {
          refresh(
            1,
            'Moon ' +
              (response >= 36
                ? 'braked at ' + name(state.last)
                : 'moved ' + name(response) + ' to ' + name(state.last)) +
              '. Your turn.',
          );
          return;
        }
      }
      refresh(1);
    }
    const place = button('Place', commit),
      cancel = button('Cancel', () => {
        chosen = -1;
        stop = false;
        tip = false;
        refresh();
      }),
      brake = button('Brake', () => {
        stop = !stop;
        tip = false;
        refresh();
      }),
      hint = button('Hint', () => {
        const m = suggest(b, state, 3);
        chosen = cursor = m % 36;
        stop = m >= 36;
        tip = true;
        refresh();
      }),
      undo = button('Undo', () => {
        log.pop();
        if (s.level !== 3 && log.length % 2) log.pop();
        load();
      }),
      rival = button('Mode', () => {
        s.level = (s.level + 1) % 4;
        load();
      }),
      replayBtn = button('Replay', () => {
        chosen = -1;
        stop = false;
        watch = watch >= 0 ? -1 : 0;
        refresh();
      }),
      prev = button('‹ Move', () => {
        watch--;
        refresh();
      }),
      after = button('Move ›', () => {
        watch++;
        refresh();
      });
    function page(d) {
      s.page = (8 + s.page + d) % 8;
      load();
    }
    button('Previous', () => page(-1));
    button('Rematch', () => {
      s.logs[k] = [];
      load();
    });
    button('Next orbit', () => page(1));
    function aim(dx, dy) {
      if (watch >= 0) {
        if (dx) (dx < 0 ? prev : after).click();
        return;
      }
      if (state.win) return;
      cursor = (((cursor % 6) + dx + 6) % 6) + 6 * ((Math.floor(cursor / 6) + dy + 6) % 6);
      tip = false;
      chosen = state.cells[cursor] ? -1 : cursor;
      refresh();
    }
    hotkeys({
      ArrowLeft: () => aim(-1, 0),
      ArrowRight: () => aim(1, 0),
      ArrowUp: () => aim(0, -1),
      ArrowDown: () => aim(0, 1),
      Enter: () => (chosen < 0 ? choose(cursor) : commit()),
      b: () => brake.click(),
      h: () => hint.click(),
      u: () => undo.click(),
      r: () => replayBtn.click(),
      Escape: () => {
        chosen = -1;
        stop = false;
        refresh();
      },
    });
    c.onpointerdown = (e) => {
      const [x, y] = point(e),
        col = Math.floor((x - 32) / 74),
        row = Math.floor((y - 57) / 74);
      if (col >= 0 && col < 6 && row >= 0 && row < 6) choose(row * 6 + col);
    };
    guide(
      'Make four in a straight line after the ring turns. Every stone on that ring moves, skipping crosses. ↻ is clockwise. Tap an empty socket to see the result, then tap the same spot to place. Use B for one brake per side. If both sides line up, it’s a draw. Arrows aim, Enter places, H suggests. Mode cycles through three rivals and local play. Your strongest win on each board earns 1–3 stars.',
    );
    load();
  }
  if (typeof module !== 'undefined')
    module.exports = { orbits, boards, start, moves, play, replay, suggest, value };
  else root.Cabinets.games.orbits = orbits;
})(globalThis);
