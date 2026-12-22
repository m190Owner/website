(function (root) {
  'use strict';
  const inks = ['Cyan', 'Rose', 'Yellow'],
    palette = ['#fff5d9', '#5ed4ec', '#fe6e9b', '#8462c9', '#ffd65c', '#55bd8d', '#ed8248', '#28243f'];
  // The plates are cut from the final artwork. Each bit records a translucent ink.
  const posters = [
    [
      'Signal heart',
      ['00000000', '02200220', '22222222', '22222222', '02222220', '00222200', '00022000', '00000000'],
    ],
    [
      'Sailcloth',
      ['00000000', '00010000', '00110200', '01110220', '11110222', '00000000', '03333330', '00111100'],
    ],
    [
      'Citrus',
      ['00011000', '00055000', '00444400', '04464440', '04666440', '04464440', '00444400', '00000000'],
    ],
    [
      'Falling star',
      ['00000400', '00004440', '00044644', '00204440', '02320400', '12332000', '01220000', '10000000'],
    ],
    [
      'Koi flag',
      ['00000000', '00222001', '02362211', '23746231', '22366231', '02222111', '00000001', '00000000'],
    ],
    [
      'After rain',
      ['00044000', '00444400', '02266220', '23133132', '11033011', '10033001', '00103000', '00010000'],
    ],
    [
      'Cherry cola',
      ['00000110', '00001000', '01777710', '01333310', '01377310', '01366310', '01333310', '00777700'],
    ],
    [
      'Arc lamp',
      ['00111100', '01333310', '13744731', '13644631', '01366310', '00177100', '00222200', '00033000'],
    ],
    [
      'Orchard',
      ['00055000', '00511500', '05577750', '01567550', '05177510', '00566500', '00066000', '00277200'],
    ],
    [
      'Kingfisher',
      ['00011100', '00137110', '00133344', '01176600', '11576600', '15576000', '15027000', '10002000'],
    ],
    [
      'Foxglove',
      ['20000002', '62000026', '66722766', '06766760', '06366360', '00644600', '00077000', '00000000'],
    ],
    [
      'City lights',
      ['00010400', '00211600', '00371710', '01371530', '01773732', '01737772', '01773772', '07777770'],
    ],
  ];
  function layer(rows, i) {
    const cells = [];
    rows.forEach((row, y) =>
      [...row].forEach((v, x) => {
        if (+v & (1 << i)) cells.push([x, y]);
      }),
    );
    return cells;
  }
  function project(cells, [x, y, r]) {
    return cells.map(([u, v]) => {
      for (let n = 0; n < r; n++) [u, v] = [7 - v, u];
      return [x + u, y + v];
    });
  }
  function print(plates, poses, mask = 7) {
    const grid = Array(64).fill(0);
    let spill = 0;
    plates.forEach((cells, i) => {
      if (!(mask & (1 << i))) return;
      for (const [x, y] of project(cells, poses[i])) {
        if (x < 0 || y < 0 || x > 7 || y > 7) spill++;
        else grid[8 * y + x] |= 1 << i;
      }
    });
    return { grid, spill };
  }
  const actions = [
    [0, -1, 0],
    [1, 0, 0],
    [0, 1, 0],
    [-1, 0, 0],
    [0, 0, 1],
    [0, 0, 3],
  ];
  function shift(p, k) {
    const [x, y, r] = p,
      [dx, dy, dr] = actions[k];
    if (Math.abs(x + dx) > 7 || Math.abs(y + dy) > 7) return null;
    return [x + dx, y + dy, (r + dr) % 4];
  }
  function design(i) {
    const [name, rows] = posters[i],
      target = rows.join('').split('').map(Number);
    const plates = inks.map((_, j) => layer(rows, j));
    const initial = plates.map((cells, j) => {
      if (!cells.length) return [0, 0, 0];
      const count = i < 3 ? 1 : i < 8 ? 2 : 3;
      let x = ((i * 3 + j * 5 + 2) % (2 * count + 1)) - count,
        y = ((i * 2 + j + 1) % (2 * count + 1)) - count;
      const r = i < 2 ? 0 : 1 + ((i + j) % 3);
      if (x === 0 && y === 0 && !r) x = 1;
      return [x, y, r];
    });
    // Cut each screen in its starting pose. All adjustments are relative to this frame.
    return {
      name,
      plates: plates.map((cells, j) => project(cells, initial[j])),
      target,
      initial: plates.map(() => [0, 0, 0]),
    };
  }
  function differences(p, poses) {
    const { grid, spill } = print(p.plates, poses);
    const wrong = grid.reduce((n, v, j) => n + Number(v !== p.target[j]), 0);
    return { wrong, spill, won: !wrong && !spill };
  }
  function pathFor(p, pose, i) {
    const cells = p.plates[i];
    if (!cells.length) return '';
    // Try each orientation and align its upper-left bounding corner with the target.
    const bounds = (a) => [Math.min(...a.map((q) => q[0])), Math.min(...a.map((q) => q[1]))];
    const original = p.target.flatMap((v, j) => (v & (1 << i) ? [[j % 8, Math.floor(j / 8)]] : []));
    const [x, y] = bounds(original),
      wanted = new Set(original.map((pair) => pair.join()));
    let best = null;
    for (let r = 0; r < 4; r++) {
      const [u, v] = bounds(project(cells, [0, 0, r]));
      if (Math.abs(x - u) > 7 || Math.abs(y - v) > 7) continue;
      if (!project(cells, [x - u, y - v, r]).every((q) => wanted.has(q.join()))) continue;
      const dx = x - u - pose[0],
        dy = y - v - pose[1];
      const log =
        ['', '4', '44', '5'][(r - pose[2] + 4) % 4] +
        (dx < 0 ? '3' : '1').repeat(Math.abs(dx)) +
        (dy < 0 ? '0' : '2').repeat(Math.abs(dy));
      if (best === null || log.length < best.length) best = log;
    }
    return best;
  }
  const alphabet = 'abcdefghijklmnopqr';
  function solution(p, poses) {
    return poses
      .map((pose, i) => [...pathFor(p, pose, i)].map((v) => alphabet[i * 6 + +v]).join(''))
      .join('');
  }
  function replay(p, path) {
    const poses = p.initial.slice();
    let n = 0;
    for (const c of path) {
      if (differences(p, poses).won) break;
      const v = alphabet.indexOf(c),
        i = Math.floor(v / 6);
      if (v < 0 || !p.plates[i].length) break;
      const pose = shift(poses[i], v % 6);
      if (!pose) break;
      poses[i] = pose;
      n++;
    }
    return { poses, n };
  }
  function press(u) {
    const { s, canvas, metrics, score, guide, say, hotkeys, button } = u;
    const { c, rect, text, line, bg, point } = canvas(
      'Screen printer. Target on the left, your print on the right. Swipe the right print to shift a plate. In Studio tap to paint.',
      720,
      438,
    );
    const paper = palette[0],
      ink = '#18192e',
      mint = '#80efd1',
      gold = '#ffca6a';

    let p,
      poses,
      k,
      won,
      ask = false,
      solo = false,
      down = null,
      studio = s.mode === 1,
      custom = s.mode === 2,
      stack = [];
    const ids = inks.map((name, i) => button(name, () => select(i)));
    const arrows = ['↑', '→', '↓', '←', '↻', '↺'].map((name, i) => button(name, () => act(i)));
    const isolate = button('Isolate', toggle),
      undo = button('Undo', back),
      restart = button('Reset', reset),
      tip = button('Hint', hint),
      prev = button('‹ Print', () => page(-1)),
      next = button('Print ›', () => page(1)),
      edit = button('Studio', switchMode);
    const customPlay = button('Try puzzle', challenge),
      mirror = button('Mirror', () => {
        if (studio) {
          s.mirror = !s.mirror;
          update();
        }
      }),
      slot = button('Canvas', () => {
        if (studio) {
          s.slot = (s.slot + 1) % 3;
          load();
        }
      });
    const log = () => (custom ? s.practice[s.slot] : s.paths[s.page]);
    function store(path) {
      if (custom) s.practice[s.slot] = path;
      else s.paths[s.page] = path;
    }
    function artwork() {
      return [...s.canvases[s.slot]].map(Number);
    }
    function load() {
      p = design(s.page);
      if (custom) {
        const target = artwork(),
          rows = Array.from({ length: 8 }, (_, i) => target.slice(i * 8, i * 8 + 8).join(''));
        p = {
          name: 'Studio ' + (s.slot + 1),
          target,
          plates: inks.map((_, i) =>
            project(
              layer(rows, i),
              [
                [1, -1, 1],
                [-1, 2, 3],
                [2, 1, 2],
              ][i],
            ),
          ),
          initial: inks.map(() => [0, 0, 0]),
        };
      }
      if (custom && differences(p, p.initial).won && artwork().some(Boolean)) {
        const i = p.plates.findIndex((row) => row.length);
        p.plates[i] = project(p.plates[i], [1, 0, 0]);
      }
      s.mode = studio ? 1 : custom ? 2 : 0;
      const a = replay(p, log());
      poses = a.poses;
      store(log().slice(0, a.n));
      k = studio
        ? 0
        : Math.max(
            0,
            p.plates.findIndex((c) => c.length),
          );
      solo = false;
      stack = [];
      down = null;
      update();
    }
    function page(n) {
      if (studio || custom || !posters[s.page + n]) return;
      s.page += n;
      load();
    }
    function switchMode() {
      studio = !studio;
      custom = false;
      load();
    }
    function challenge() {
      if (!studio || !artwork().some(Boolean)) return;
      studio = false;
      custom = true;
      load();
    }
    function select(i) {
      if (!studio && !p.plates[i].length) return;
      k = i;
      update();
    }
    function toggle() {
      solo = !solo;
      update();
    }
    function act(i) {
      if (won || studio || log().length >= 180) return;
      const pose = shift(poses[k], i);
      if (!pose) {
        update('At the edge of the frame. Move the other way.');
        return;
      }
      poses[k] = pose;
      store(log() + alphabet[6 * k + i]);
      if (differences(p, poses).won) {
        solo = false;
        if (!custom) s.best[s.page] = Math.min(s.best[s.page] || 181, log().length);
      }
      update('', 1);
    }
    function back() {
      if (studio) {
        if (stack.length) {
          const [art, path] = stack.pop();
          s.canvases[s.slot] = art;
          s.practice[s.slot] = path;
          update();
        }
        return;
      }
      if (!log()) return;
      k = Math.floor(alphabet.indexOf(log().at(-1)) / 6);
      store(log().slice(0, -1));
      poses = replay(p, log()).poses;
      update();
    }
    function reset() {
      if (studio ? !artwork().some(Boolean) : !log()) return;
      if (!ask && (studio || !won)) {
        update(
          studio
            ? 'Clear again to erase this canvas. Undo restores it.'
            : 'Reset again to start this print over.',
          0,
          true,
        );
        return;
      }
      if (studio) {
        paint('0'.repeat(64));
        return;
      }
      store('');
      load();
    }
    function paint(str) {
      if (stack.length >= 100) stack.shift();
      stack.push([s.canvases[s.slot], s.practice[s.slot]]);
      s.canvases[s.slot] = str;
      s.practice[s.slot] = '';
      update('', 1);
    }
    function dab(q) {
      const art = artwork();
      art[q] ^= 1 << k;
      if (s.mirror) art[Math.floor(q / 8) * 8 + 7 - (q % 8)] ^= 1 << k;
      paint(art.join(''));
    }
    function hint() {
      if (studio || won) return;
      const path = solution(p, poses),
        v = alphabet.indexOf(path[0]);
      if (log().length + path.length > 180) {
        update('Undo a move or reset to finish within 180 moves.');
        return;
      }
      k = Math.floor(v / 6);
      solo = true;
      update(
        inks[k] +
          ' · ' +
          ['up', 'right', 'down', 'left', 'clockwise', 'counterclockwise'][v % 6] +
          '. ' +
          path.length +
          (path.length === 1 ? ' move' : ' moves') +
          ' left on the shortest route.',
      );
    }
    const par = () => solution(p, p.initial).length;
    function update(msg = '', action = 0, confirm = false) {
      ask = confirm;
      const { wrong, spill, won: ok } = differences(p, poses);
      won = !studio && ok;
      const n = log().length,
        active = artwork().some(Boolean);
      if (studio)
        metrics(
          ['Canvas', s.slot + 1 + '/3'],
          ['Ink', inks[k]],
          ['Painted', artwork().filter(Boolean).length],
          ['Mirror', s.mirror ? 'On' : 'Off'],
        );
      else
        metrics(
          ['Print', custom ? 'Own' : s.page + 1 + '/12'],
          ['Moves', n + ' / ' + par()],
          ['Wrong', wrong],
          ['Spill', spill],
        );
      ids.forEach((b, i) => {
        b.disabled = !studio && !p.plates[i].length;
        b.className = i === k ? 'primary' : '';
      });
      arrows.forEach((b) => {
        b.hidden = studio;
        b.disabled = won || n >= 180;
      });
      isolate.textContent = solo ? 'All inks' : 'Isolate';
      undo.disabled = studio ? !stack.length : !n;
      restart.textContent = studio ? 'Clear' : won ? 'Replay' : 'Reset';
      restart.disabled = studio ? !active : !n;
      prev.hidden = next.hidden = studio || custom;
      prev.disabled = !s.page;
      next.disabled = s.page === 11;
      next.className = won ? 'primary' : '';
      tip.hidden = won || studio;
      edit.textContent = studio ? 'Commissions' : 'Studio';
      slot.hidden = customPlay.hidden = mirror.hidden = !studio;
      slot.textContent = 'Canvas ' + (((s.slot + 1) % 3) + 1) + ' ›';
      customPlay.disabled = !active;
      mirror.className = s.mirror ? 'primary' : '';
      say(
        msg ||
          (studio
            ? 'Tap a square to add or lift ' +
              inks[k] +
              ' ink. Layer colours, then try your own design as a puzzle.'
            : won
              ? (n === par() ? 'Gold print! ' : 'Print matched! ') +
                (custom ? 'Back to Studio to edit.' : 'Replay or choose another commission.')
              : n >= 180
                ? 'Undo or reset to continue.'
                : !custom && !s.page && !n
                  ? 'Move the rose plate up one square to match the heart.'
                  : solo
                    ? 'Only ' + inks[k] + ' is visible. Scores include every layer.'
                    : 'Turn or slide ' +
                      inks[k] +
                      '. Isolate to compare one ink. Spill counts squares outside the paper.'),
      );
      score(s.best.filter(Boolean).length, action);
      draw();
    }
    function grid(a, x, y, d) {
      rect(x - 4, y - 4, 8 * d + 8, 8 * d + 8, '#856b69');
      for (let j = 0; j < 64; j++)
        rect(x + (j % 8) * d, y + Math.floor(j / 8) * d, d - 1, d - 1, palette[a[j]]);
    }
    function draw() {
      bg('#191931');
      const mask = solo ? 1 << k : 7;
      if (studio) {
        text('STUDIO ' + (s.slot + 1), 95, 50, 25, paper);
        text('PAINT', 95, 112, 21, mint);
        text(inks[k].toUpperCase(), 95, 145, 23, palette[1 << k]);
        grid(
          artwork().map((v) => v & mask),
          184,
          43,
          44,
        );
        text('PROOF', 626, 72, 22, paper);
        grid(artwork(), 562, 94, 16);
        for (let j = 0; j < 8; j++)
          rect(566 + 32 * (j % 4), 254 + 32 * Math.floor(j / 4), 30, 30, palette[j]);
        text(s.mirror ? 'MIRROR ON' : 'MIRROR OFF', 625, 354, 19, mint);
        if (s.mirror) line(360, 43, 360, 395, ink, 3);
      } else {
        const { grid: actual } = print(p.plates, poses, mask);
        text(p.name.toUpperCase(), 18, 24, 23, paper, 'left');
        const best = s.best[s.page];
        text(
          custom ? 'STUDIO' : best ? 'BEST ' + best + (best === par() ? ' ★' : '') : 'GOLD ' + par(),
          700,
          24,
          22,
          gold,
          'right',
        );
        grid(
          p.target.map((v) => v & mask),
          20,
          56,
          40,
        );
        grid(actual, 380, 56, 40);
        text('TARGET', 180, 406, 22, paper);
        text(
          won ? 'MATCHED' : inks[k].toUpperCase() + (solo ? ' ONLY' : ' PLATE'),
          540,
          406,
          22,
          won ? mint : palette[1 << k],
        );
      }
    }
    c.onpointerdown = (e) => {
      const [x, y] = point(e);
      down = null;
      if (studio) {
        const u = Math.floor((x - 184) / 44),
          v = Math.floor((y - 43) / 44);
        if (u >= 0 && u < 8 && v >= 0 && v < 8) dab(8 * v + u);
        return;
      }
      if (x >= 380 && x < 700 && y >= 56 && y < 376) {
        down = [x, y];
        if (c.setPointerCapture) c.setPointerCapture(e.pointerId);
      }
    };
    c.onpointercancel = () => (down = null);
    c.onpointerup = (e) => {
      if (!down || studio) return;
      const [x, y] = point(e),
        dx = x - down[0],
        dy = y - down[1];
      down = null;
      if (Math.max(Math.abs(dx), Math.abs(dy)) >= 20)
        act(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 1 : 3) : dy > 0 ? 2 : 0);
    };
    hotkeys({
      1: () => select(0),
      2: () => select(1),
      3: () => select(2),
      ArrowUp: () => act(0),
      ArrowRight: () => act(1),
      ArrowDown: () => act(2),
      ArrowLeft: () => act(3),
      q: () => act(5),
      e: () => act(4),
      i: toggle,
      z: back,
      r: reset,
      b: () => page(-1),
      n: () => page(1),
      h: hint,
      s: switchMode,
    });
    guide(
      'Match the right print to the left. Select cyan, rose or yellow with 1–3. Use arrows or swipe on the right to shift by one square. Q and E rotate. I isolates an ink on both prints, Z undoes, H suggests a move. Use B and N to switch posters. Studio has three saved canvases and optional mirror painting. Making a new mark restarts your custom puzzle. Custom prints are for practice.',
    );
    load();
  }
  if (typeof module !== 'undefined')
    module.exports = {
      press,
      design,
      solution,
      shift,
      project,
      differences,
      replay,
      alphabet,
      print,
      posters,
    };
  else root.Cabinets.games.press = press;
})(globalThis);
