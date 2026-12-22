(function (root) {
  'use strict';
  // Ore, energy cost and tile names. A belt ships the hold before the next move.
  const types = {
    '.': ['Shale', 1],
    o: ['Copper', 1],
    g: ['Gold', 2],
    d: ['Diamond', 3],
    '+': ['Power cell', 1],
    '=': ['Belt', 1],
    '#': ['Basalt', Infinity],
    '~': ['Coal seam', 0],
    X: ['Lift', 1],
  };
  const W = 7,
    dirs = [-1, W, 1],
    moves = ['Left', 'Down', 'Right'];
  function site([name, fuel, start, ...rows]) {
    return { name, fuel, start, rows, tiles: rows.join('') };
  }
  const init = (f) => ({
    at: f.start,
    power: f.fuel,
    hold: [0, 0, 0],
    bank: 0,
    closed: 0,
    end: '',
    steps: 0,
  });
  const count = (a) => a.reduce((a, b) => a + b, 0);
  function value(a) {
    const [c, g, d] = a;
    return c * 3 + g * 6 + d * 10 + (c * g * d ? 14 : 0) + (Math.max(...a) >= 3 ? 9 : 0);
  }
  const take = (r) =>
    !r.end
      ? 0
      : r.bank + (r.end === 'Lift' ? value(r.hold) + r.power * 2 + 15 : Math.floor(value(r.hold) / 2));
  function dig(f, r, dir) {
    if (r.end || dir < 0 || dir > 3 || !Number.isInteger(dir)) return null;
    if (dir === 3) return { ...r, end: 'Evacuated' };
    const j = r.at + dirs[dir],
      x = j % W;
    if (
      j < 0 ||
      j >= f.tiles.length ||
      Math.abs(x - (r.at % W)) > 1 ||
      (dir !== 1 && r.closed & (1 << x))
    )
      return null;
    const k = f.tiles[j],
      cost = types[k][1];
    if (cost > r.power) return null;
    const hold = r.hold.slice(),
      ore = 'ogd'.indexOf(k);
    let bank = r.bank;
    if (ore >= 0 && count(hold) < 4) hold[ore]++;
    if (k === '=') {
      bank += value(hold);
      hold.fill(0);
    }
    const power = Math.min(f.fuel, r.power - cost + (k === '+' ? 7 : 0));
    return {
      at: j,
      hold,
      bank,
      power,
      closed: dir === 1 ? 0 : r.closed | (1 << (r.at % W)),
      end: k === 'X' ? 'Lift' : '',
      steps: r.steps + 1,
    };
  }
  function replay(f, log) {
    let r = init(f);
    for (const d of log) {
      const n = dig(f, r, d);
      if (!n) break;
      r = n;
    }
    return r;
  }
  // Closed cells in higher rows are unreachable. Memoize the remaining payout
  // independently of the number of credits already shipped.
  function survey(f) {
    const memo = new Map();
    function solve(r) {
      if (r.end) return { profit: take(r) - r.bank, dir: null };
      const key =
        ((((r.at * 128 + r.closed) * 64 + r.power) * 5 + r.hold[0]) * 5 + r.hold[1]) * 5 + r.hold[2];
      if (memo.has(key)) return memo.get(key);
      let best = { profit: -1, dir: null };
      for (const d of [1, 0, 2, 3]) {
        const n = dig(f, r, d);
        if (!n) continue;
        const profit = n.bank - r.bank + solve(n).profit;
        if (profit > best.profit) best = { profit, dir: d };
      }
      memo.set(key, best);
      return best;
    }
    return solve;
  }
  const mines = [
    ['Soft rock', 12, 3, '###.###', '..og...', '..#d.o.', 'g..=o.g', '.d..#..', '###X###'],
    ['Copper cut', 11, 2, '##..###', 'ogo..g.', '..o#..d', '.=.+..=', 'g..ogo.', '...#d..', '##X##X#'],
    [
      'Switchback',
      13,
      3,
      '###..##',
      'gd#o.d.',
      'o.=.g..',
      '..##.#+',
      '.+og..=',
      'd..#.go',
      '..#d.#.',
      '#X###X#',
    ],
    [
      'Coal road',
      12,
      4,
      '###..##',
      'g.o.d.g',
      '~#..#~o',
      'o=~g~d=',
      'd~##o~.',
      '.+dg.+.',
      '~##..#~',
      '..oogo.',
      'X##X##X',
    ],
    [
      'Three kings',
      17,
      3,
      '##...##',
      'ooo.ggg',
      '~.d#d.~',
      '...=...',
      '#o~#~g#',
      '==..+.=',
      'd..g.od',
      '~#..#~.',
      '##X##X#',
    ],
    [
      'Split shift',
      15,
      1,
      '#.#####',
      'd.g~~.o',
      'o#o.g#d',
      '=.dg..+',
      'o#.~#.=',
      'g.~d~.g',
      '.+o#d.o',
      'd~=#=~g',
      '..gg...',
      '#X###X#',
    ],
    [
      'Ember vein',
      13,
      5,
      '####..#',
      'oo.d.g.',
      '..#~#og',
      '~~g.=~.',
      'd.#.#+d',
      '.=o~g.=',
      '+#..#o.',
      'gg.dd~g',
      '.#~##..',
      'X##X##X',
    ],
    [
      'Long haul',
      15,
      2,
      '##.####',
      'go~d~.d',
      '=.g#~o.',
      '+#.g#..',
      '..d~=~o',
      'go#.~#d',
      'o~og~+=',
      '...#..g',
      '=~dgo~o',
      'g..#..d',
      '#X###X#',
    ],
    [
      'Blue hour',
      19,
      3,
      '##...##',
      '~g~d~g~',
      'dd#.#dd',
      'o~~g~~o',
      '=.###.=',
      '~o.+.g~',
      '+~#d#~+',
      '..g=g..',
      'd~.~.~d',
      'o~.+.~o',
      '##X#X##',
    ],
    [
      'Fault line',
      14,
      0,
      '.######',
      '~ogd.#g',
      'd#.~o~+',
      '..#g#d=',
      '=og~..o',
      '+#.=#~o',
      'o..#.dg',
      'd#o+g#~',
      'g~g~o~d',
      '=.##..=',
      'o~gd~g.',
      '##X###X',
    ],
    [
      'The vault',
      16,
      4,
      '####.##',
      'o.d~.go',
      '+.~#d#=',
      'g#gg~~o',
      '=~o##.d',
      'do#~~g+',
      'o~=d#..',
      '.+o#.g=',
      'dg.~do.',
      '.#g#o#d',
      'g.~+=~o',
      '#X###X#',
    ],
    [
      'Last light',
      17,
      3,
      '###.###',
      '~.gd~o~',
      'od#~#gg',
      '+.~o.dg',
      '=d#.#.=',
      '~o.g~+d',
      'gd#~#dg',
      '.~o=d~.',
      '+##g##o',
      '..go~d=',
      'd~ogg~+',
      '=~d#~go',
      'X##X##X',
    ],
  ].map(site);
  function wild(seed) {
    let n = seed;
    function rand(max) {
      n = (n * 1664525 + 1013904223) >>> 0;
      return Math.floor((n / 4294967296) * max);
    }
    const tiles = '...#~~oggod=+';
    const rows = ['###.###'];
    for (let i = 0; i < 8; i++) {
      const row = Array.from({ length: 7 }, () => tiles[rand(tiles.length)]);
      row[3] = '.o~g+~o.'[i];
      rows.push(row.join(''));
    }
    return site(['Wild ' + seed, 16, 3, ...rows, '#X#X#X#']);
  }
  function stars(f, points) {
    return points === 0 ? 0 : points >= f.max ? 3 : points >= f.max * 0.75 ? 2 : 1;
  }
  function contract(f) {
    const solve = survey(f);
    return { ...f, solve, max: solve(init(f)).profit };
  }
  function trail(f, log) {
    let r = init(f);
    const path = [r.at];
    for (const d of log) {
      r = dig(f, r, d);
      if (!r) break;
      if (d !== 3) path.push(r.at);
    }
    return path;
  }
  function seam(u) {
    const { s, canvas, metrics, button, score, say, guide, hotkeys } = u;
    const { c, point, ctx, rect, dot, text, line } = canvas(
      'Faultline Freight. Tap next to the drill to move or tap another rock for its cost.',
      560,
      682,
    );
    const ink = '#141c30',
      gold = '#ffcf6b',
      milk = '#fff4d9',
      green = '#76eaaa',
      cyan = '#72d9fa',
      copper = '#f4936c';
    let f,
      k,
      r,
      log,
      steps,
      cell,
      y0,
      show = false,
      advice = -1;
    const records = mines.map((m, i) =>
      stars({ max: survey(m)(init(m)).profit }, take(replay(m, s.best[i]))),
    );
    const pitch = 70;
    const pos = (i) => [280 + ((i % W) - 3) * pitch, y0 + Math.floor(i / W) * cell];
    const direction = (i) => dirs.findIndex((d, j) => r.at + d === i && dig(f, r, j));
    function sprite(t, x, y, scale = (cell + 6) / 54) {
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(scale, scale);
      const mark = (v, c, size = 22) => text(v, 0, 2, size, c);
      if (t === 'o') {
        for (const [a, b] of [
          [-7, 5],
          [6, 7],
          [1, -7],
        ]) {
          dot(a, b, 7, copper);
          dot(a - 2, b - 2, 2, milk);
        }
      } else if (t === 'g') {
        rect(-14, 1, 28, 10, '#d78b40');
        rect(-10, -9, 20, 12, gold);
        rect(-6, -8, 11, 3, milk);
      } else if (t === 'd') {
        ctx.rotate(Math.PI / 4);
        rect(-11, -11, 22, 22, cyan);
        rect(-7, -7, 9, 9, milk);
      } else if (t === '#') {
        rect(-19, -16, 38, 32, '#343344');
        for (let dx = -14; dx <= 2; dx += 8) line(dx, 12, dx + 12, -12, '#52526a', 4);
      } else if (t === '=') {
        rect(-17, -10, 34, 20, '#99583d');
        for (let a = -10; a <= 10; a += 10) dot(a, 4, 4, ink);
        line(-17, -7, 17, -7, gold, 4);
      } else if (t === '+') {
        rect(-11, -14, 22, 29, green);
        rect(-5, -18, 10, 4, green);
        mark('+', ink);
      } else if (t === '~') mark('≈', milk, 30);
      else if (t === 'X') {
        rect(-17, -18, 34, 36, green);
        mark('↑', ink, 32);
      } else {
        dot(-6, 4, 3, '#997868');
        dot(5, -4, 2, '#997868');
      }
      ctx.restore();
    }
    function draw() {
      rect(0, 0, 560, 682, ink);
      rect(0, 0, 560, 46, '#324059');
      text(f.name.toUpperCase(), 16, 24, 23, milk, 'left');
      text('BEST ' + take(replay(f, s.best[k])) + ' / ' + f.max, 545, 24, 20, gold, 'right');
      for (let j = 0; j < f.rows.length; j++) {
        const y = pos(j * 7)[1];
        rect(0, y - cell * 0.5, 560, cell, ['#402d39', '#463440', '#513840'][Math.floor(j / 3) % 3]);
        for (let i = 0; i < 14; i++)
          rect((31 * i + 77 * j) % 560, y + ((i * 11 + j) % 28) - 14, 6 + i, 3, '#362a39');
      }
      const gone = new Set(steps);
      for (let i = 0; i < f.tiles.length; i++) {
        const [x, y] = pos(i),
          dir = direction(i),
          tile = f.tiles[i];
        const border = dir === -1 ? null : dir === advice ? gold : green;
        rect(x - pitch / 2 + 1, y - cell / 2 + 1, pitch - 2, cell - 2, border || ink);
        rect(
          x - pitch / 2 + 4,
          y - cell / 2 + 4,
          pitch - 8,
          cell - 8,
          gone.has(i) || tile === '#'
            ? ink
            : i < 7
              ? '#38556b'
              : tile === 'X'
                ? '#164944'
                : ['#695051', '#654751', '#563e4c'][Math.floor(i / 7) % 3],
        );
        if (!gone.has(i)) sprite(tile, x, y);
      }
      ctx.lineCap = 'round';
      for (let j = 1; j < steps.length; j++) line(...pos(steps[j - 1]), ...pos(steps[j]), '#875442', 5);
      if (show) {
        const best = trail(f, s.best[k]);
        for (let i = 1; i < best.length; i++) line(...pos(best[i - 1]), ...pos(best[i]), '#72d9fad9', 5);
      }
      const [x, y] = pos(r.at);
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(cell / 55, cell / 55);
      rect(-19, -14, 38, 22, gold);
      rect(-14, -10, 28, 10, ink);
      for (const i of [-9, 9]) dot(i, -5, 3, milk);
      rect(-13, 8, 26, 5, copper);
      rect(-8, 13, 16, 4, copper);
      rect(-3, 17, 6, 4, milk);
      ctx.restore();
      text('HOLD', 18, 539, 20, milk, 'left');
      const cargo = r.hold.flatMap((n, i) => Array(n).fill('ogd'[i]));
      for (let i = 0; i < 4; i++) {
        const a = 106 + i * 47;
        rect(a - 21, 519, 42, 42, '#34445d');
        if (cargo[i]) sprite(cargo[i], a, 540, 1.1);
      }
      text(value(r.hold) + ' cr', 279, 540, 21, gold, 'left');
      text('Sent ' + r.bank, 539, 540, 21, cyan, 'right');
      if (!r.end) {
        for (let d = 0; d < 3; d++) {
          const a = 12 + d * 181,
            n = dig(f, r, d);
          rect(a, 575, 173, 92, !n ? '#283148' : advice === d ? gold : green);
          text(['←', '↓', '→'][d] + ' ' + moves[d], a + 86, 604, 23, n ? ink : '#81829e');
          if (n) {
            const tile = f.tiles[n.at];
            const pay = n.bank - r.bank;
            text(
              tile === '='
                ? 'Ship ' + pay
                : tile === 'X'
                  ? 'Earn ' + take(n)
                  : types[tile][0] + ' ' + (n.power > r.power ? '+' : '') + (n.power - r.power),
              a + 86,
              639,
              18,
              ink,
            );
          } else text('Blocked', a + 86, 639, 18, '#9898b3');
        }
      } else {
        rect(12, 575, 536, 92, '#273f53');
        text(r.end + '   ' + take(r) + ' credits', 280, 603, 25, milk);
        text(stars(f, take(r)) + '/3 stars   ·   Tap to retry', 280, 640, 20, gold);
      }
    }
    function status(msg = '', act = 0) {
      if (r.end && take(r) > take(replay(f, s.best[k]))) {
        s.best[k] = log.slice();
        if (k < 12) records[k] = stars(f, take(r));
      }
      const total = count(records);
      metrics(
        ['Mine', k === 12 ? 'Wild' : k + 1 + '/12'],
        ['Power', r.power + '/' + f.fuel],
        ['Target', f.max + ' cr'],
        k === 12
          ? ['Wild stars', stars(f, take(replay(f, s.best[k]))) + '/3']
          : ['Stars', total + '/36'],
      );
      for (const [j, b] of buttons.entries()) b.disabled = !dig(f, r, j);
      undo.disabled = !log.length;
      plot.disabled = !s.best[k].length;
      plot.textContent = show ? 'Hide route' : 'Best route';
      tip.disabled = !!r.end;
      random.textContent = k === 12 ? 'New wild' : 'Wild mine';
      home.textContent = k === 12 ? 'Campaign' : 'Next mine';
      say(
        msg ||
          (r.end
            ? take(r) === f.max
              ? 'Perfect haul! You reached the highest possible payout.'
              : 'Try a different seam or undo your last move.'
            : buttons.slice(0, 3).every((b) => b.disabled)
              ? 'Trapped. Evacuate with half the loose ore value or undo.'
              : count(r.hold) === 4
                ? 'Hold full. Extra ore is lost until you reach a belt.'
                : k === 0 && !r.steps
                  ? 'Dig down. Collect copper, gold and a diamond for a 14 credit bonus.'
                  : 'Tap any distant tile to inspect it. The tunnel collapses behind you.'),
      );
      score(total, act);
      draw();
    }
    function load() {
      k = s.wild ? 12 : s.page;
      f = contract(s.wild ? wild(s.seed) : mines[k]);
      log = s.logs[k];
      r = replay(f, log);
      log.length = r.steps + Number(r.end === 'Evacuated');
      steps = trail(f, log);
      cell = Math.min(66, Math.floor(452 / f.rows.length));
      y0 = 278 - (cell * (f.rows.length - 1)) / 2;
      show = false;
      advice = -1;
      status();
    }
    function move(dir) {
      const n = dig(f, r, dir);
      if (!n) return;
      let msg = '';
      if (!n.end) {
        const tile = f.tiles[n.at];
        if (tile === '=') msg = 'Shipped ' + (n.bank - r.bank) + ' credits. Hold empty.';
        else if ('ogd'.includes(tile) && count(r.hold) === 4)
          msg = 'No room. Left the ' + types[tile][0].toLowerCase() + ' behind.';
        else if (tile === '+') msg = 'Recharged to ' + n.power + ' power.';
      }
      log.push(dir);
      if (dir !== 3) steps.push(n.at);
      r = n;
      advice = -1;
      status(msg, 1);
    }
    function visit(dir) {
      s.page = (s.page + dir + 12) % 12;
      s.wild = false;
      load();
    }
    function retry() {
      s.logs[k] = [];
      load();
    }
    function hint() {
      if (r.end) return;
      const best = f.solve(r);
      advice = best.dir;
      status(
        (moves[best.dir] || 'Evacuate') +
          ' keeps a ' +
          (r.bank + best.profit) +
          ' credit finish open.' +
          (r.bank + best.profit < f.max ? ' Undo for another chance at gold.' : ''),
      );
    }
    const buttons = ['← Left', '↓ Down', 'Right →', 'Evacuate'].map((name, i) =>
      button(name, () => move(i)),
    );
    const tip = button('Survey', hint),
      undo = button('Undo', () => {
        log.pop();
        load();
      }),
      plot = button('Best route', () => {
        show = !show;
        status(show ? 'Blue marks the best route you have finished here.' : '');
      });
    button('Retry', retry);
    button('Previous', () => visit(-1));
    const home = button('Next mine', () => visit(k === 12 ? 0 : 1)),
      random = button('Wild mine', () => {
        if (s.wild) {
          s.seed = (s.seed % 9999) + 1;
          s.logs[12] = [];
          s.best[12] = [];
        }
        s.wild = true;
        load();
      });
    c.onpointerdown = (e) => {
      const [x, y] = point(e);
      if (y >= 575 && y <= 667 && x >= 12 && x < 552) {
        if (r.end) retry();
        else move(Math.floor((x - 12) / 181));
        return;
      }
      const col = 3 + Math.round((x - 280) / pitch),
        row = Math.round((y - y0) / cell);
      if (col < 0 || col >= W || row < 0 || row >= f.rows.length) return;
      const i = row * W + col,
        d = direction(i);
      if (d !== -1) move(d);
      else if (steps.includes(i)) status(i === r.at ? 'Your drill is here.' : 'That tunnel collapsed.');
      else {
        const tile = f.tiles[i],
          [name, cost] = types[tile];
        status(
          name +
            ' · ' +
            (Number.isFinite(cost)
              ? cost +
                ' power. ' +
                ({
                  o: '3 credits',
                  g: '6 credits',
                  d: '10 credits',
                  '+': 'Recharge 7 power',
                  '=': 'Ship every item in the hold',
                  X: 'Cash out and keep spare power',
                }[tile] || '')
              : 'Solid rock.'),
        );
      }
    };
    hotkeys({
      ArrowLeft: () => move(0),
      ArrowDown: () => move(1),
      ArrowRight: () => move(2),
      a: () => move(0),
      s: () => move(1),
      d: () => move(2),
      h: hint,
      u: () => undo.click(),
      b: () => plot.click(),
      r: retry,
      n: () => home.click(),
      p: () => visit(-1),
      e: () => move(3),
    });
    guide(
      'Dig left, down or right with the arrows or green tiles. No climbing or backtracking. Carry four ores. Copper nuggets pay 3, gold bars 6 and diamonds 10. One of each adds 14, three alike add 9. A roller belt ships the hold. Coal is free and green batteries restore 7 after entry. Take the up-arrow lift for cargo plus 15 and twice the power left. Evacuate keeps shipped credits plus half the hold. H surveys, U undoes. Reach 75% for two stars or hit the exact target for three. Wild mines are separate. New wild replaces only the current wild run.',
    );
    load();
  }
  if (typeof module !== 'undefined')
    module.exports = {
      seam,
      mines,
      init,
      dig,
      contract,
      survey,
      replay,
      wild,
      take,
      stars,
      value,
      trail,
    };
  else root.Cabinets.games.seam = seam;
})(globalThis);
