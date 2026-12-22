(function (root) {
  'use strict';
  const puzzles = [
    [
      'GUEST ANGLE DRESS GRAND EAGLE TREES',
      [
        'Someone you invite to dinner',
        'Space between two rays',
        'One-piece outfit',
        'A thousand dollars, informally',
        'A raptor on the US seal',
        'Where birds build nests',
      ],
    ],
    [
      'TITLE SWIFT EVERY TASTE TRIBE ENTRY',
      [
        'Name on a book cover',
        'Quick as a dart',
        'Each and all',
        'A sense on the tongue',
        'A close-knit community',
        'A way in',
      ],
    ],
    [
      'TORCH ROVER WINGS THROW RAVEN HERBS',
      [
        'Handheld flame',
        'Vehicle roaming Mars',
        'A butterfly has two pairs',
        'Send a ball through the air',
        'Large black bird in a Poe poem',
        'Basil and thyme, for two',
      ],
    ],
    [
      'PAGES SHADE STEER POSTS GLARE SPEAR',
      [
        'What a bookmark sits between',
        'Shelter from sunlight',
        'Guide a vehicle',
        'Fence supports',
        'Harsh light or a fierce stare',
        'Long weapon with a pointed tip',
      ],
    ],
    [
      'FOCUS ARENA HOTEL FLASH CHEST STALL',
      [
        'Adjust a lens for sharpness',
        'Venue with seats around a stage',
        'Place with a lobby and guests',
        'Brief burst of light',
        'Treasure box or part of the body',
        'Booth at a market',
      ],
    ],
    [
      'DEPTH SEATS STORE DESKS PIANO HASTE',
      [
        'Distance below the surface',
        'Places in a theater',
        'Keep for later',
        'Where students sit and write',
        'Instrument with 88 keys',
        'Too much of this makes waste',
      ],
    ],
    [
      'LOGIC ACORN NOTES LEARN GHOST CONES',
      [
        'The rules of sound reasoning',
        'An oak in miniature',
        'Musical symbols or short reminders',
        'Gain knowledge',
        'Spirit in a haunted house',
        'Ice cream holders',
      ],
    ],
    [
      'MAPLE SCOUT CIDER MUSIC PROUD ENTER',
      [
        'Tree tapped for syrup',
        'Search ahead for a route',
        'A drink pressed from apples',
        'Art in rhythm and melody',
        'Feeling after a job well done',
        'Key also called Return',
      ],
    ],
    [
      'CAVES EQUAL MUTED CREAM VAULT SOLID',
      [
        'Underground chambers',
        'Of the same value',
        'Silenced, like a microphone',
        'Rich top layer of milk',
        'Bank strongroom or gymnastics event',
        'State of matter of ice',
      ],
    ],
    [
      'CROSS OPERA DUNES CROWD OCEAN STARS',
      [
        'Go from one bank to the other',
        'A drama sung on stage',
        'Hills shaped by wind on a beach',
        'Many people gathered together',
        'The Pacific is one',
        'Lights in a night sky',
      ],
    ],
    [
      'ATTIC GRADE LINES ANGEL TRAIN CHESS',
      [
        'Space beneath the roof',
        'A mark on a report card',
        'Words an actor memorizes',
        'Winged messenger',
        'Vehicles coupled on rails',
        'Board game with a bishop and a rook',
      ],
    ],
    [
      'SUGAR GRAIN SEEDS SIGNS GLAZE RINGS',
      [
        'Crystals in a candy bowl',
        'A tiny piece of sand',
        'A gardener sows these',
        'Roadside directions',
        'Glossy coating on pottery',
        'Saturn is known for these',
      ],
    ],
  ];
  const groups = Array.from({ length: 6 }, (_, i) =>
    Array.from({ length: 5 }, (_, j) => (i < 3 ? 10 * i + j : 2 * (i - 3) + 5 * j)),
  );
  const cells = [...new Set(groups.flat())].sort((a, b) => a - b);
  function swap(str, a, b) {
    const v = [...str];
    [v[a], v[b]] = [v[b], v[a]];
    return v.join('');
  }
  const boards = puzzles.map(([words, clues], i) => {
    const target = Array(25).fill('.');
    words = words.split(' ');
    words.forEach((word, j) =>
      groups[j].forEach((k, p) => {
        target[k] = word[p];
      }),
    );
    const solution = target.join(''),
      par = i === 0 ? 2 : Math.min(10, i + 3);
    let start = solution;
    // Disjoint pairs ensure the lower bound of two corrected tiles per swap is reachable.
    const remaining = cells.slice();
    for (let n = 0; n < par; n++) {
      const pick = (t) => remaining.splice(t, 1)[0];
      const a = pick((i * 11 + n * 7) % remaining.length);
      const options = remaining.filter((k) => target[k] !== target[a]);
      const b = pick(remaining.indexOf(options[(n + i * 3) % options.length]));
      start = swap(start, a, b);
    }
    return { solution, words, clues, start, par };
  });
  function replay(board, history) {
    let word = board.start;
    for (let i = 0; i < history.length; i += 2) {
      const a = history.charCodeAt(i) - 65,
        b = history.charCodeAt(i + 1) - 65;
      if (!cells.includes(a) || !cells.includes(b)) return null;
      word = swap(word, a, b);
    }
    return word;
  }
  function clue(board, state, k) {
    const j = cells.find(
      (i) =>
        state[i] !== board.solution[i] &&
        board.solution[i] === state[k] &&
        state[i] === board.solution[k],
    );
    if (j !== undefined) return j;
    return cells.find((i) => state[i] !== board.solution[i] && state[i] === board.solution[k]);
  }
  function tone(board, state, k, i) {
    if (board.solution[k] === state[k]) return 'fixed';
    const line = groups[i];
    const wrong = line.filter((j) => state[j] !== board.solution[j]);
    const available = wrong.filter((j) => board.solution[j] === state[k]).length;
    const order = wrong.filter((j) => state[j] === state[k]).indexOf(k);
    return order >= 0 && order < available ? 'near' : 'off';
  }
  function loom(u) {
    const { canvas, metrics, guide, s, score, button, say, loop, hotkeys, el, stage, keys } = u;
    const { rect, dot, line, text, c, point } = canvas(
      'Word Loom. Tap two unlocked letters to swap them. Highlight a clue to see its row or column.',
      508,
      424,
    );
    const ink = '#17233c',
      white = '#fff6da',
      mint = '#94e9bd',
      gold = '#ffd575',
      accent = '#afa0fe';
    let board,
      state,
      held = -1,
      active = 0,
      focus = 0,
      usingKeys = false,
      fx = null;
    const prompt = el('div', stage);
    prompt.style.cssText =
      'display:flex;align-items:center;gap:12px;justify-content:center;padding:6px 12px;font-size:14px';
    const instruction = el('div', prompt);
    instruction.setAttribute('role', 'status');
    const panel = el('div', stage);
    panel.style.cssText =
      'display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,260px),1fr));padding:10px;gap:6px';
    const labels = ['1 →', '2 →', '3 →', 'A ↓', 'B ↓', 'C ↓'];
    const buttons = groups.map((_, i) => {
      const b = button(
        '',
        () => {
          active = i;
          show();
        },
        panel,
      );
      b.style.cssText = 'text-align:left;padding:10px 12px;line-height:1.35';
      return b;
    });
    const undo = button('Undo', back),
      reset = button('Remix', () => load(s.page, true)),
      hint = button('Hint', help, prompt);
    const prev = button('‹ Quilt', () => load(s.page - 1)),
      next = button('Next quilt ›', () => load(s.page + 1), keys, 'primary');
    const hard = button('Hide colors', () => {
      s.plain = !s.plain;
      show();
    });
    function total() {
      return s.records.filter(Boolean).length;
    }
    function log() {
      return s.logs[s.page];
    }
    function correct(i) {
      return state[i] === board.solution[i];
    }
    function complete(i) {
      return groups[i].every(correct);
    }
    function load(i, reset = false) {
      if (i < 0 || i >= boards.length || i > total()) return;
      s.page = i;
      board = boards[i];
      held = -1;
      fx = null;
      if (reset) {
        s.logs[i] = '';
        s.help &= ~(1 << i);
      }
      state = replay(board, log());
      if (!state) {
        s.logs[i] = '';
        state = board.start;
      }
      active = Math.max(
        0,
        groups.findIndex((_, j) => !complete(j)),
      );
      focus = groups[active].find((j) => !correct(j)) ?? 0;
      show();
    }
    function back() {
      if (!log()) return;
      s.logs[s.page] = log().slice(0, -2);
      held = -1;
      fx = null;
      state = replay(board, log());
      show();
    }
    function pick(k) {
      if (!cells.includes(k) || state === board.solution) return;
      focus = k;
      const inLine = groups.map((g, i) => (g.includes(k) ? i : -1)).filter((i) => i >= 0);
      if (held === -1 && !inLine.includes(active)) active = inLine[0];
      if (correct(k)) {
        active = inLine[(inLine.indexOf(active) + 1) % inLine.length];
        show('Stitched letters are fixed. Select two loose tiles to swap.');
        return;
      }
      if (held === k) {
        held = -1;
        show();
        return;
      }
      if (held === -1) {
        held = k;
        show('Choose another loose letter to trade with ' + state[k] + '.');
        return;
      }
      if (state[held] === state[k]) {
        held = k;
        show('Identical letters. Choose a different tile.');
        return;
      }
      if (log().length >= 400) {
        show('Undo or remix this quilt to make another move.');
        return;
      }
      s.logs[s.page] += String.fromCharCode(65 + held, 65 + k);
      fx = { from: held, to: k, t: 0 };
      state = swap(state, held, k);
      held = -1;
      if (complete(active))
        active = Math.max(
          0,
          groups.findIndex((_, j) => !complete(j)),
        );
      if (state === board.solution) {
        const n = log().length / 2;
        s.records[s.page] = Math.min(n, s.records[s.page] || 200);
        if (n === board.par && !(s.help & (1 << s.page))) s.gold |= 1 << s.page;
      }
      show();
    }
    function help() {
      if (state === board.solution) return;
      s.help |= 1 << s.page;
      const k = groups[active].find((j) => !correct(j)) ?? cells.find((j) => !correct(j));
      const other = clue(board, state, k);
      held = k;
      focus = other;
      usingKeys = true;
      fx = null;
      show('Trade ' + state[k] + ' with ' + state[other] + ' in the orange frame. Tap it or press X.');
    }
    function show(message) {
      const won = state === board.solution;
      const count = groups.filter((_, i) => complete(i)).length;
      metrics(
        ['Quilt', s.page + 1 + ' / 12'],
        ['Words', count + ' / 6'],
        ['Swaps', log().length / 2 + ' · par ' + board.par],
        ['Best', s.records[s.page] || '—'],
      );
      buttons.forEach((b, i) => {
        b.textContent =
          labels[i] + '  ' + (complete(i) ? '✓ ' + board.words[i] + ' · ' : '') + board.clues[i];
        b.setAttribute('aria-pressed', i === active);
        if (complete(i) && i !== active) b.style.color = mint;
        else b.style.color = '';
      });
      undo.disabled = !log();
      reset.disabled = !log() && !(s.help & (1 << s.page));
      hint.disabled = won;
      prev.disabled = !s.page;
      next.disabled = s.page === 11 || s.page === total();
      hard.textContent = s.plain ? 'Show colors' : 'Hide colors';
      instruction.textContent = message || labels[active] + '  ' + board.clues[active];
      say(
        won
          ? (s.gold & (1 << s.page) ? '★ Seamless! ' : 'All words stitched! ') +
              (total() === 12
                ? 'Every quilt is finished. ' + (s.gold.toString(2).split('1').length - 1) + ' stars.'
                : 'Continue or remix to try for par.')
          : !s.page && !log()
            ? 'Swap the first two letters of the top row. Then look for a word meaning the space between two rays.'
            : 'Trade two loose letters. ' +
              (complete(active) ? 'This word is complete.' : 'Aim to fix two at once.'),
      );
      score(total());
    }
    function travel(d) {
      let k = focus;
      do {
        if ((d === 1 && k % 5 === 4) || (d === -1 && k % 5 === 0)) return;
        k += d;
      } while (k >= 0 && k < 25 && !cells.includes(k));
      if (cells.includes(k)) {
        focus = k;
        usingKeys = true;
      }
    }
    const map = {
      ArrowLeft: () => travel(-1),
      ArrowRight: () => travel(1),
      ArrowUp: () => travel(-5),
      ArrowDown: () => travel(5),
      x: () => pick(focus),
      z: back,
      h: help,
    };
    hotkeys(map);
    guide(
      'Solve three across and three down clues. Choose a clue to highlight its word. Swap loose tiles anywhere on the quilt. Mint tiles with stitches are fixed. Gold underlines mark a letter that belongs elsewhere in the highlighted word. Try to fix two letters per move for a star without hints. Hide colors for a harder solve. Use arrows and X to pick tiles, H for hint and Z to undo. Remix restarts this quilt. Each quilt saves separately.',
    );
    const xy = (k) => [100 + (k % 5) * 78, 55 + Math.floor(k / 5) * 76];
    c.onclick = (e) => {
      const [x, y] = point(e),
        j = Math.round((x - 100) / 78),
        i = Math.round((y - 55) / 76);
      usingKeys = false;
      if (i >= 0 && i < 5 && j >= 0 && j < 5) pick(i * 5 + j);
    };
    function draw(dt) {
      if (fx && (fx.t += dt * 5) >= 1) fx = null;
      rect(0, 0, 508, 424, ink);
      for (let y = 0; y < 424; y += 8) line(0, y, 508, y, '#ffffff09');
      for (let x = 0; x < 508; x += 8) line(x, 0, x, 424, '#ffffff09');
      groups.forEach((g, i) => {
        const [x, y] = xy(g[0]),
          [ex, ey] = xy(g[4]);
        const col = i === active ? accent : complete(i) ? mint : '#5a627f';
        line(x, y, ex, ey, col, 76);
        text(labels[i].slice(0, 1), i < 3 ? 32 : x, i < 3 ? y : 407, 23, i === active ? gold : white);
      });
      for (const k of cells) {
        const [x, y] = xy(k),
          fixed = correct(k),
          near = groups[active].includes(k) && tone(board, state, k, active) === 'near';
        const col =
          k === held ? gold : fixed && !s.plain ? mint : groups[active].includes(k) ? '#e3ddff' : white;
        if (usingKeys && k === focus) rect(x - 38, y - 37, 76, 74, '#ff895d');
        rect(x - 35, y - 33, 70, 69, '#0f1629');
        rect(x - 33, y - 31, 66, 63, col);
        if (fixed) {
          for (let j = 0; j < 5; j++)
            line(x - 25 + j * 11, y + 23, x - 18 + j * 11, y + 23, '#286552', 3);
        } else if (near && !s.plain) rect(x - 25, y + 21, 50, 6, '#d98608');
        if (fx && (k === fx.from || k === fx.to)) {
          const [a, b] = xy(k === fx.from ? fx.to : fx.from);
          text(
            state[k],
            a + (x - a) * fx.t,
            b + (y - b) * fx.t - 12 * Math.sin(Math.PI * fx.t),
            34,
            ink,
          );
        } else text(state[k], x, y - 2, 35, ink);
      }
      if (state === board.solution)
        for (const [x, y] of [
          [178, 131],
          [334, 131],
          [178, 283],
          [334, 283],
        ])
          text('✦', x, y, 32, gold);
    }
    load(s.page);
    loop(draw);
  }
  if (typeof module !== 'undefined')
    module.exports = { loom, boards, groups, cells, replay, clue, swap, tone };
  else root.Cabinets.games.loom = loom;
})(globalThis);
