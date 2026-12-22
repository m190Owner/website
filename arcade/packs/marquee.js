(function (root) {
  'use strict';
  // Each bit of a signal is one row of the eight-step light show.
  const inputs = [0b11110000, 0b11001100, 0b10101010],
    gates = ['NOT', 'AND', 'OR', 'XOR', 'NAND'];
  function combine(op, a, b) {
    return [255 ^ a, a & b, a | b, a ^ b, 255 ^ (a & b)][op];
  }
  function unpack(m) {
    return [Math.floor(m / 64), Math.floor(m / 8) % 8, m % 8];
  }
  function pack(g, a, b) {
    return g * 64 + a * 8 + (g ? b : 0);
  }
  function build(log) {
    const signals = inputs.slice();
    for (const m of log) {
      const [g, a, b] = unpack(m);
      if (a >= signals.length || b >= signals.length || g >= 5) break;
      signals.push(combine(g, signals[a], signals[b]));
    }
    return signals;
  }
  function options(signals, allowed) {
    const seen = new Set(signals),
      out = [];
    for (const op of allowed)
      for (let a = 0; a < signals.length; a++)
        for (let b = op ? a : 0; b < (op ? signals.length : 1); b++) {
          const v = combine(op, signals[a], signals[b]);
          if (!seen.has(v)) {
            seen.add(v);
            out.push([v, pack(op, a, b)]);
          }
        }
    return out;
  }
  const shows = [
    ['Flip', 15, [0], 1],
    ['Meet', 160, [1, 2], 1],
    ['Flood', 238, [1, 2], 1],
    ['Odd pair', 60, [1, 2, 3], 1],
    ['Afterglow', 63, [0, 1, 2], 2],
    ['Chorus', 150, [1, 2, 3], 2],
    ['Eclipse', 248, [1, 2], 2],
    ['Halftone', 112, [0, 1, 2], 3],
    ['Footlights', 224, [3, 4], 3],
    ['Switchback', 68, [4], 3],
    ['Majority', 232, [1, 2], 4],
    ['Reflections', 102, [4], 4],
    ['Night train', 165, [0, 1, 2], 4],
    ['Ticker', 134, [0, 1, 2, 3], 4],
    ['Flashbulbs', 225, [0, 1, 2], 5],
    ['Moonrise', 135, [4], 5],
    ['Curtain', 151, [3, 4], 5],
    ['Fireworks', 109, [0, 1, 2, 3], 5],
  ];
  // Breadth-first search. Reusing a signal is free, so the available set determines all future outputs.
  function solve(k, log = []) {
    const [, target, allowed] = shows[k],
      signals = build(log);
    let todo = [{ signals, path: [] }];
    if (signals.at(-1) === target) return [];
    const budget = log.length ? 6 : shows[k][3];
    for (let d = log.length; d < budget; d++) {
      const next = [],
        seen = new Set();
      for (const { signals, path } of todo)
        for (const [v, m] of options(signals, allowed)) {
          if (v === target) return [...path, m];
          if (d === budget - 1) continue;
          const key = signals
            .slice(3)
            .concat(v)
            .sort((a, b) => a - b)
            .join();
          if (seen.has(key)) continue;
          seen.add(key);
          next.push({ signals: signals.concat(v), path: [...path, m] });
        }
      todo = next;
    }
  }
  function marquee(u) {
    const { s, canvas, metrics, score, say, hotkeys, loop, button, guide } = u;
    const { c, point, rect, dot, line, text } = canvas(
      'Light board. Pick one or two input rows, choose a gate and wire it to get a new row.',
      730,
      538,
    );
    const ink = '#141631',
      white = '#fff6da',
      pink = '#ff87b4',
      gold = '#ffd66c',
      mint = '#88ffd4',
      blue = '#95c7ff';
    const log = () => s.logs[s.page],
      stage = () => shows[s.page],
      letter = (j) => String.fromCharCode(65 + j);
    const formula = (g, a, b) => (g ? letter(a) + ' ' + gates[g] + ' ' + letter(b) : 'NOT ' + letter(a));
    const help = [
      'Flip every light.',
      'Both lights must be on.',
      'At least one light must be on.',
      'Exactly one light must be on.',
      'Off only when both lights are on.',
    ];
    let all,
      op,
      a,
      b,
      slot,
      beat = 0,
      preview,
      won;
    function draw() {
      const [name, target, allowed] = stage();
      rect(0, 0, 730, 538, ink);
      function strip(y, v, col) {
        for (let j = 0; j < 8; j++) {
          const on = v & (128 >> j),
            x = 279 + j * 47;
          if (on) dot(x, y, 18, col + '33');
          dot(x, y, 13, on ? col : '#565674');
          dot(x - 3, y - 3, 6, on ? white : '#414265');
          if (s.playing && j === Math.floor(beat)) rect(x - 14, y + 16, 28, 3, gold);
        }
      }
      text(name, 17, 25, 25, gold, 'left');
      strip(25, target, gold);
      text('Goal', 675, 25, 21, gold);
      for (let j = 0; j < 9; j++) {
        const y = 73 + 39 * j;
        const first = j === a,
          second = op !== 0 && j === b;
        rect(8, y - 18, 714, 36, first || second ? '#394570' : j % 2 ? '#20213f' : '#252642');
        if (j >= all.length) continue;
        const color = first ? mint : second ? pink : white;
        text(letter(j), 31, y, 24, color);
        text(j < 3 ? 'Source' : formula(...unpack(log()[j - 3])), 63, y, 21, color, 'left');
        strip(y, all[j], color);
        if (first || second) text(first && second ? '1+2' : first ? '1' : '2', 675, y, 22, color);
      }
      const matches = Array.from({ length: 8 }, (_, j) => !((target ^ preview) & (1 << j))).filter(
        Boolean,
      ).length;
      rect(8, 416, 714, 48, '#373459');
      text(won ? 'Show ready' : formula(op, a, b), 21, 440, 24, won ? mint : white, 'left');
      strip(440, won ? target : preview, won ? mint : blue);
      text(won ? '8/8' : matches + '/8', 675, 440, 22, won || matches === 8 ? mint : white);
      allowed.forEach((g, i) => {
        const w = 710 / allowed.length,
          x = 10 + w * i;
        rect(x, 475, w - 5, 52, g === op ? gold : '#45466b');
        text(gates[g], x + w / 2, 502, 24, g === op ? ink : white);
      });
    }
    function refresh(msg, action = 0) {
      const [, target, , par] = stage();
      all = build(log());
      preview = combine(op, all[a], all[b]);
      won = all.at(-1) === target;
      if (won) s.best[s.page] = Math.min(s.best[s.page] || Infinity, log().length);
      metrics(
        ['Show', s.page + 1 + '/18'],
        ['Gates', log().length + '/6'],
        ['Par', par],
        ['Record', s.best[s.page] || '—'],
      );
      wire.disabled = won || all.length >= 9;
      cycle.textContent = s.playing ? 'Stop chase' : 'Light chase';
      choose.textContent = 'Pick input ' + (slot + 1);
      say(
        won
          ? log().length === par
            ? 'Perfect show! Every light matches in the minimum gates.'
            : 'All eight lights match! Try a shorter circuit.'
          : msg ||
              (log().length === 6
                ? 'Board full. Undo a gate to try another route.'
                : gates[op] +
                  ' · ' +
                  help[op] +
                  ' Select input ' +
                  (slot + 1) +
                  ' from rows A–' +
                  letter(all.length - 1) +
                  '. Wire to keep the preview.'),
      );
      score(s.best.filter(Boolean).length, action);
      draw();
    }
    function load() {
      a = 0;
      b = 1;
      slot = 0;
      op = stage()[2][0];
      refresh(!s.page ? 'NOT flips a row. Wire the blue preview to match the gold lights.' : '');
    }
    function pick(j) {
      if (j >= all.length || won) return;
      if (slot === 0) a = j;
      else b = j;
      slot = op ? 1 - slot : 0;
      refresh();
    }
    function gate(g) {
      if (!stage()[2].includes(g) || won) return;
      op = g;
      slot = 0;
      refresh();
    }
    function add() {
      if (won || log().length >= 6) return;
      if (all.includes(preview))
        return refresh(
          'That pattern already exists in row ' + letter(all.indexOf(preview)) + '. Reuse it for free.',
        );
      log().push(pack(op, a, b));
      a = all.length;
      b = 0;
      slot = op ? 1 : 0;
      refresh('', 1);
    }
    function hint() {
      if (won) return;
      const path = solve(s.page, log());
      if (!path?.length)
        return refresh('This layout cannot finish in six gates. Undo one and ask again.');
      const [g, x, y] = unpack(path[0]);
      op = g;
      a = x;
      b = y;
      slot = 0;
      refresh(
        'Preview set to ' +
          formula(g, x, y) +
          '. ' +
          help[g] +
          ' Wire it to continue in ' +
          path.length +
          ' gate' +
          (path.length === 1 ? '' : 's') +
          '.',
      );
    }
    const page = (d) => () => {
      s.page = (s.page + 18 + d) % 18;
      load();
    };
    const undo = () => {
        log().pop();
        load();
      },
      clear = () => {
        s.logs[s.page] = [];
        load();
      },
      other = () => {
        if (op) slot = 1 - slot;
        refresh();
      };
    const wire = button('Wire', add),
      choose = button('', other),
      cycle = button('', () => {
        s.playing = !s.playing;
        refresh();
      });
    button('Hint', hint);
    button('Undo', undo);
    button('Clear', clear);
    button('Previous', page(-1));
    button('Next show', page(1));
    hotkeys({
      ...Object.fromEntries(
        Array.from({ length: 9 }, (_, j) => [letter(j).toLowerCase(), () => pick(j)]),
      ),
      ...Object.fromEntries([0, 1, 2, 3].map((j) => [j + 1, () => gate(stage()[2][j])])),
      x: add,
      z: undo,
      y: hint,
      n: page(1),
      p: page(-1),
      v: other,
    });
    c.onpointerdown = (e) => {
      const [x, y] = point(e);
      if (y >= 54 && y < 405) pick(Math.floor((y - 54) / 39));
      else if (y >= 470) gate(stage()[2][Math.floor(((x - 10) * stage()[2].length) / 710)]);
      else if (y >= 416 && y < 463) add();
    };
    loop((dt) => {
      if (!s.playing) return;
      const old = Math.floor(beat);
      beat = (beat + dt * 3) % 8;
      if (Math.floor(beat) !== old) draw();
    });
    guide(
      'Match all eight gold bulbs. Choose a gate with 1–4 in the order shown. Tap rows or press A–I to choose inputs, V switches input. X wires the preview as a reusable row. NOT uses only one row. Z undoes, Y sets a hint and N/P switch shows.',
    );
    load();
  }
  if (typeof module !== 'undefined')
    module.exports = { marquee, build, pack, unpack, shows, solve, combine, inputs };
  else root.Cabinets.games.marquee = marquee;
})(globalThis);
