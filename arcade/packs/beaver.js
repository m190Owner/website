(function (root) {
  'use strict';
  // Water travels downhill in five lanes. The symbols split, merge or steer the stream.
  // A dam holds two units. Excess water spills sideways into a neighbouring channel.
  const quotas = [
    [0, 4, 0, 0, 0],
    [0, 2, 0, 4, 0],
    [0, 0, 0, 4, 2],
    [2, 0, 3, 0, 7],
    [3, 0, 6, 0, 1],
    [4, 2, 2, 0, 3],
    [0, 4, 5, 3, 2],
    [3, 7, 0, 4, 2],
    [2, 7, 5, 0, 4],
    [6, 3, 0, 4, 5],
  ];
  const sites = [
    ['First thaw', '00000/00000/00000', [0, 0, 6, 0, 0], 1],
    ['Side channel', '00200/00000/00000', [0, 6, 0, 4, 0], 2],
    ['Willow fork', '00300/00000/01020', [0, 2, 8, 2, 0], 3],
    ['The nursery', '03030/00000/00210/00000', [2, 6, 2, 6, 2], 3],
    ['Round rock', '01020/00300/02010/00000', [0, 5, 6, 5, 0], 3],
    ['Marsh road', '00000/02010/00300/01020', [4, 4, 3, 4, 4], 4],
    ['Double delta', '03030/00120/00300/00000', [2, 7, 4, 7, 2], 4],
    ['Reed colony', '00210/00000/01320/03030/00000', [5, 4, 6, 4, 5], 4],
    ['Great spill', '00000/03030/01020/02010/00000', [3, 8, 4, 8, 3], 4],
    ['Spring flood', '00300/00000/02110/03030/00000', [4, 5, 10, 5, 4], 5],
  ];
  function valley(i) {
    const [name, rows, source, budget] = sites[i];
    return {
      name,
      goal: quotas[i],
      gates: rows.replaceAll('/', '').split('').map(Number),
      source,
      budget,
    };
  }
  function flow(p, dams) {
    const rows = [p.source],
      held = [],
      loss = [];
    for (let y = 0; y < p.gates.length / 5; y++) {
      const next = [0, 0, 0, 0, 0];
      let escaped = 0;
      for (let x = 0; x < 5; x++) {
        const i = x + y * 5,
          water = rows[y][x],
          dam = dams[i];
        let n = water;
        if (dam) {
          held[i] = Math.min(n, 2);
          n -= held[i];
        }
        const send = (x, n) => {
          if (x < 0 || x >= 5) escaped += n;
          else next[x] += n;
        };
        switch (dam || p.gates[i]) {
          case 0:
            send(x, n);
            break;
          case 1:
            send(x - 1, n);
            break;
          case 2:
            send(x + 1, n);
            break;
          case 3:
            send(x - 1, Math.ceil(n / 2));
            send(x + 1, Math.floor(n / 2));
            break;
        }
      }
      rows.push(next);
      loss.push(escaped);
    }
    return { rows, held, loss, out: rows.at(-1) };
  }

  const count = (board) => board.filter(Boolean).length;
  function report(p, board) {
    const water = flow(p, board),
      retained = water.held.reduce((a, b) => a + b, 0);
    const correct = water.out.filter((v, i) => v === p.goal[i]).length;
    const wasted = water.loss.reduce((a, b) => a + b, 0);
    return {
      ...water,
      retained,
      correct,
      wasted,
      won: correct === 5 && retained === p.budget * 2 && !wasted,
    };
  }
  const chars = Array.from({ length: 75 }, (_, i) => String.fromCharCode(48 + i)).join('');
  function change(p, board, i, d) {
    if (i < 0 || i >= board.length || !Number.isInteger(i) || ![0, 1, 2].includes(d) || d === board[i])
      return null;
    if (d && !board[i] && count(board) === p.budget) return null;
    const next = board.slice();
    next[i] = d;
    return next;
  }
  function replay(p, log) {
    let board = Array(p.gates.length).fill(0),
      n = 0;
    for (const ch of log) {
      const v = chars.indexOf(ch);
      const b = change(p, board, Math.floor(v / 3), v % 3);
      if (!b) break;
      board = b;
      n++;
    }
    return { board, n };
  }
  function solve(p, board) {
    // Search one downhill row at a time. Once the water leaves a row there is no way
    // to recover a spill, a dry dam or a pond with too little water left upstream.
    const plan = board.slice();
    function row(y, input, used) {
      if (y === p.gates.length / 5) return used === p.budget && input.every((v, i) => v === p.goal[i]);
      const index = y * 5;
      function cell(x, spent) {
        if (x === 5) {
          const sub = { source: input, gates: p.gates.slice(index, index + 5) };
          const f = flow(sub, plan.slice(index, index + 5));
          if (f.loss[0]) return false;
          return row(y + 1, f.out, spent);
        }
        const j = index + x;
        for (const d of board[j] ? [board[j]] : [0, 1, 2]) {
          if (d && (spent === p.budget || input[x] < 2)) continue;
          plan[j] = d;
          if (cell(x + 1, spent + Number(!!d))) return true;
        }
        return false;
      }
      return cell(0, used);
    }
    return row(0, p.source, 0) ? plan : null;
  }
  function beaver(u) {
    const { s, canvas, button, keys, hotkeys, metrics, say, score, guide, loop, el, stage } = u;
    const { c, point, text, rect, line, dot, bg } = canvas(
      'River channels. Tap a bend to place a dam. Pond totals and quotas are shown below each outlet.',
      628,
      560,
    );
    const ink = '#102839',
      cream = '#ffefc8',
      mint = '#9ff6b1',
      blue = '#64dcff',
      gold = '#ffd073',
      pink = '#ff9a8d';
    const note = el('div', stage);
    Object.assign(note.style, {
      textAlign: 'center',
      fontSize: '14px',
      background: '#203947',
      color: cream,
      padding: '8px 6px',
    });
    let p,
      board,
      r,
      cursor,
      tool = 1,
      elapsed = 0,
      running = false,
      ask = false,
      inspecting = false;
    const log = () => s.logs[s.page],
      rows = () => board.length / 5,
      done = () => !!s.finished[s.page];
    const tools = ['Remove', 'Dam ↙', 'Dam ↘'].map((name, d) => button(name, () => select(d)));
    const pour = button('Release', release, keys, 'primary'),
      skip = button('Finish flow', finish),
      undo = button('Undo', back),
      reset = button('Clear', clear),
      tip = button('Hint', hint),
      inspect = button('Inspect', toggle),
      prev = button('‹ Valley', () => page(-1)),
      next = button('Valley ›', () => page(1));
    function load() {
      p = valley(s.page);
      const state = replay(p, log());
      board = state.board;
      s.logs[s.page] = log().slice(0, state.n);
      cursor = 2;
      tool = 1;
      elapsed = 0;
      running = inspecting = false;
      if (!report(p, board).won) s.finished[s.page] = 0;
      update();
    }
    function page(n) {
      if (!running && sites[s.page + n]) {
        s.page += n;
        load();
      }
    }
    function select(d) {
      if (running || done()) return;
      tool = d;
      inspecting = false;
      update();
    }
    function toggle() {
      if (running) return;
      inspecting = !inspecting;
      update();
    }
    const label = (i) => 'ABCDE'[i % 5] + (1 + Math.floor(i / 5));
    function square(i) {
      if (running || i < 0 || i >= board.length) return;
      cursor = i;
      if (inspecting || done()) {
        update();
        return;
      }
      if (log().length >= 120) {
        update('Undo or clear to build again.');
        return;
      }
      const d = board[i] === tool ? 0 : tool,
        b = change(p, board, i, d);
      if (!b) {
        update(
          tool
            ? 'No spare dams. Tap an existing dam to change its direction or remove it.'
            : 'No dam here.',
        );
        return;
      }
      board = b;
      s.logs[s.page] += chars[i * 3 + d];
      update('', 1);
    }
    function move(dx, dy) {
      if (running) return;
      cursor =
        Math.max(0, Math.min(4, (cursor % 5) + dx)) +
        5 * Math.max(0, Math.min(rows() - 1, Math.floor(cursor / 5) + dy));
      update();
    }
    function release() {
      if (running) return;
      running = true;
      elapsed = 0;
      update();
    }
    function finish() {
      if (!running) return;
      running = false;
      elapsed = 0;
      if (r.won) {
        s.finished[s.page] = 1;
        s.best[s.page] = Math.min(s.best[s.page] || 121, log().length);
      }
      update(
        r.won
          ? ''
          : r.wasted
            ? 'Water escaped at the bank. Turn the outer channels inward.'
            : r.retained < p.budget * 2
              ? 'Each dam must hold two units. Check the brown gates.'
              : 'Check the red outlets. The left number is the arrival, the right is the goal.',
        1,
      );
    }
    function clear() {
      if (!log() || running) return;
      if (!done() && !ask) {
        update('Clear again to remove all dams. Your best record stays.', 0, true);
        return;
      }
      s.logs[s.page] = '';
      s.finished[s.page] = 0;
      load();
    }
    function back() {
      if (!log() || running) return;
      const j = Math.floor(chars.indexOf(log().at(-1)) / 3);
      s.logs[s.page] = log().slice(0, -1);
      s.finished[s.page] = 0;
      load();
      cursor = j;
      update();
    }
    function hint() {
      if (done() || running) return;
      const answer = solve(p, board);
      if (!answer) {
        const plan = solve(
          p,
          board.map(() => 0),
        );
        cursor = board.findIndex((d, i) => d && plan[i] !== d);
        tool = 0;
        inspecting = false;
        update('These dams cannot all stay. Try removing ' + label(cursor) + ' first.');
        return;
      }
      const j = answer.findIndex((v, i) => v !== board[i]);
      if (j < 0) {
        update('Every outlet matches. Release the water.');
        return;
      }
      cursor = j;
      tool = answer[j];
      inspecting = false;
      update(
        'Try a ' +
          (tool === 1 ? 'left' : 'right') +
          ' dam at ' +
          label(j) +
          '. Tap the outlined cell or press X.',
      );
    }
    function update(msg = '', actions = 0, confirm = false) {
      ask = confirm;
      r = report(p, board);
      const best = s.best[s.page],
        used = count(board);
      metrics(
        ['Valley', s.page + 1 + '/10'],
        ['Dams', used + '/' + p.budget],
        ['Stored', r.retained + '/' + p.budget * 2],
        ['Outlets', r.correct + '/5'],
      );
      tools.forEach((b, i) => {
        b.disabled = running || done();
        b.className = !inspecting && i === tool ? 'primary' : '';
      });
      skip.hidden = !running;
      pour.hidden = running;
      pour.textContent = done() ? 'Replay flow' : 'Release';
      undo.disabled = reset.disabled = running || !log();
      reset.textContent = ask ? 'Confirm clear' : done() ? 'Rebuild' : 'Clear';
      tip.disabled = running || done();
      inspect.disabled = running;
      inspect.textContent = inspecting ? 'Build' : 'Inspect';
      prev.disabled = running || !s.page;
      next.disabled = running || s.page === 9;
      next.className = done() ? 'primary' : '';
      const v = r.rows[Math.floor(cursor / 5)][cursor % 5],
        held = r.held[cursor] || 0;
      note.textContent = running
        ? 'Releasing upstream water…'
        : inspecting
          ? label(cursor) +
            ' · ' +
            v +
            ' in · ' +
            held +
            ' held · ' +
            (v - held) +
            ' out · ' +
            ['Straight', 'Left', 'Right', 'Split, extra left'][board[cursor] || p.gates[cursor]]
          : 'Bank loss ' +
            r.wasted +
            '  ·  ' +
            log().length +
            (log().length === 1 ? ' edit  ·  ' : ' edits  ·  ') +
            (best ? 'Best ' + best : 'Gold in ' + p.budget);
      say(
        msg ||
          (running
            ? 'Watch the blue current travel downstream.'
            : done()
              ? (log().length === p.budget ? 'Gold! ' : 'Valley saved! ') +
                'Every pond is full and every lodge is dry.'
              : inspecting
                ? 'Select any channel to see how much water it carries. Press Build to return.'
                : r.won
                  ? 'Ready! Release the water to save this valley.'
                  : !s.page && !used
                    ? 'Tap C1 to build a left dam. It keeps two units and sends four to pond B.'
                    : 'Match each bottom pair. A dam stores two, then diverts the rest. A fork splits water with the extra unit going left.'),
      );
      score(s.best.filter(Boolean).length, actions);
      draw();
    }
    const X = (x) => 90 + 112 * x,
      Y = (y) => 91 + y * (354 / rows());
    function draw() {
      bg('#122b38');
      rect(0, 0, 628, 46, '#1c3440');
      text(p.name.toUpperCase(), 14, 22, 22, cream, 'left');
      text(
        done()
          ? 'VALLEY SAVED'
          : running
            ? 'FLOWING'
            : inspecting
              ? 'INSPECT'
              : label(cursor) + ' · ' + ['REMOVE', 'LEFT DAM', 'RIGHT DAM'][tool],
        613,
        22,
        20,
        gold,
        'right',
      );
      const wave = running ? elapsed * 1.9 : rows() + 1;
      for (let x = 0; x < 5; x++) {
        text('ABCDE'[x], X(x), 60, 19, cream);
      }
      for (let y = 0; y < rows(); y++) {
        text(y + 1, 17, Y(y), 20, cream);
        for (let x = 0; x < 5; x++) {
          const j = y * 5 + x,
            v = r.rows[y][x],
            q = board[j] || p.gates[j],
            n = v - (r.held[j] || 0);
          const dirs =
            q === 0
              ? [[0, n]]
              : q === 1
                ? [[-1, n]]
                : q === 2
                  ? [[1, n]]
                  : [
                      [-1, Math.ceil(n / 2)],
                      [1, Math.floor(n / 2)],
                    ];
          for (const [d, volume] of dirs) {
            const x1 = X(x),
              y1 = Y(y) + 7,
              x2 = Math.max(5, Math.min(623, X(x + d))),
              y2 = Y(y + 1);
            line(x1, y1, x2, y2, '#386070', 7);
            const frac = Math.max(0, Math.min(1, wave - y));
            if (volume && frac > 0) {
              const u = x1 + (x2 - x1) * frac,
                w = y1 + (y2 - y1) * frac,
                col = x + d < 0 || x + d > 4 ? pink : blue;
              line(x1, y1, u, w, col, Math.min(16, 4 + volume));
              dot(u, w, 5, cream);
            }
          }
        }
      }
      for (let y = 0; y < rows(); y++)
        for (let x = 0; x < 5; x++) {
          const j = 5 * y + x,
            u = X(x),
            v = Y(y),
            dam = board[j],
            flow = r.rows[y][x],
            q = dam || p.gates[j];
          if (cursor === j && !running) rect(u - 46, v - 23, 92, 46, cream);
          rect(u - 42, v - 20, 84, 40, dam ? '#8a492c' : '#284556');
          if (dam) {
            rect(u - 41, v - 18, 82, 5, '#d19557');
            rect(u - 41, v + 14, 82, 4, '#bd784a');
            for (let m = 0; m < 2; m++) dot(u - 25 + 14 * m, v + 14, 5, r.held[j] > m ? blue : pink);
          }
          text(wave >= y ? flow : '·', u - 19, v - 1, 24, flow ? cream : '#79919e');
          const col = dam ? gold : mint;
          for (const d of q === 3 ? [-1, 1] : [q === 1 ? -1 : q === 2 ? 1 : 0]) {
            const ox = u + 18,
              px = ox + 13 * d;
            line(ox, v - 11, px, v + 9, col, 3);
            line(px, v + 9, px - 7 - d * 4, v + 3 + d * 4, col, 3);
            line(px, v + 9, px + 7 - d * 4, v + 3 - d * 4, col, 3);
          }
        }
      for (let x = 0; x < 5; x++) {
        const u = X(x),
          goal = p.goal[x],
          out = r.out[x],
          ok = goal === out,
          lit = wave >= rows(),
          col = lit ? (ok ? mint : pink) : cream;
        rect(u - 50, 444, 100, 90, '#233e50');
        rect(u - 50, 444, 100, 4, col);
        if (!goal) {
          rect(u - 18, 465, 36, 21, '#ce8958');
          rect(u - 5, 472, 10, 14, ink);
          for (let j = 0; j < 9; j++) rect(u - 3 * j, 451 + 2 * j, 6 * j + 2, 3, gold);
        } else {
          for (let j = 0; j < 3; j++) line(u - 30, 461 + j * 9, u + 30, 461 + j * 9, blue, 4);
        }
        text((lit ? out : '–') + ' / ' + goal, u, 512, 23, col);
      }
      text('ARRIVAL / GOAL', 314, 547, 17, cream);
    }
    c.onpointerdown = (e) => {
      const [x, y] = point(e),
        u = Math.round((x - 90) / 112),
        v = Math.round((y - 91) / (354 / rows()));
      if (u >= 0 && u < 5 && v >= 0 && v < rows() && Math.abs(y - Y(v)) < 33) square(v * 5 + u);
    };
    hotkeys({
      1: () => select(1),
      2: () => select(2),
      0: () => select(0),
      ArrowLeft: () => move(-1, 0),
      ArrowRight: () => move(1, 0),
      ArrowUp: () => move(0, -1),
      ArrowDown: () => move(0, 1),
      x: () => square(cursor),
      f: () => (running ? finish() : release()),
      z: back,
      i: toggle,
      h: hint,
      r: clear,
      b: () => page(-1),
      n: () => page(1),
    });
    guide(
      'Water runs down the arrows. Forks send any odd unit left. Choose a dam with 1 or 2 and tap a channel or use arrows and X. A dam replaces that arrow, stores exactly two units and sends the rest one lane sideways. Tap it again or use 0 to remove. Match each pond, leave lodges dry and lose no water over the banks. F releases or skips, Z undoes, I inspects, H suggests a placement. B and N change valleys.',
    );
    load();
    loop((dt) => {
      if (!running) return;
      elapsed += dt;
      if (elapsed * 1.9 >= rows() + 0.4) finish();
      else draw();
    });
  }
  if (typeof module !== 'undefined')
    module.exports = { beaver, valley, flow, solve, change, replay, report, chars, sites };
  else root.Cabinets.games.beaver = beaver;
})(globalThis);
