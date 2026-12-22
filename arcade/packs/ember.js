(function (root) {
  'use strict';
  // A short wind forecast per valley. Drops land across the wind.
  const valleys = [
    ['Pine gate', '22222', 2, '......../..C..C../......../.F...C../......../..C..C../........'],
    ['Twin blazes', '22232', 2, '.......C/.F....../...~~.C./..~~..../.....C../.F....../.......C'],
    ['West ridge', '76566', 2, '..C...../.C....F./....~.../..C....F/....~.../.C....F./..C.....'],
    ['Spark lake', '322112', 1, '~....C../..F...../...~~..C/..C~~.../.F....C./..~...C./....~~..'],
    ['Gust front', '223432', 2, '....C.../.F.....C/..~...~./F....C../..~...~./.F.....C/....C...'],
    ['Meadow', '100762', 2, '...C..C./.C....../..C...../.~....~./....F.../.F....F./..~..~..'],
    ['Backdraft', '207664', 2, '......../.F...C../..~~..F./...C..../.F..~~../..C...F./...C....'],
    ['Cinder bar', '322210', 3, '.F...F../...~..../..C~.C../F..~..../..C~.C../.....~../.C....F.'],
    ['Four winds', '3210765', 1, 'F......F/..C..C../....~.../.~.CC.~./...~..../..C..C../F......F'],
    ['Red dawn', '2223432', 3, '...C..../F....~.C/..~.F.../F.....C./...~.F../F..C..~./.....C..'],
    ['Dry canyon', '5676543', 3, '..C..F../....~..F/...C...F/.~...~../.C..C..F/..~...F./...C....'],
    ['Long watch', '7122325', 3, 'C...C..C/..~...../..C..C../.F..~.F./..~..~../F...F..F/........'],
  ];
  const compass = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
  function step(i, d) {
    const x = (i % 8) + [0, 1, 1, 1, 0, -1, -1, -1][d & 7],
      y = (i >> 3) + [-1, -1, 0, 1, 1, 1, 0, -1][d & 7];
    return x < 0 || x >= 8 || y < 0 || y >= 7 ? -1 : y * 8 + x;
  }
  function start(k) {
    const [name, wind, tank, raw] = valleys[k];
    return { name, wind, tank, map: raw.replaceAll('/', ''), turn: 0, lost: 0 };
  }
  function wind(a) {
    return +a.wind[a.turn];
  }
  function area(a, m) {
    const i = m % 56;
    return m < 56
      ? [i]
      : m < 112
        ? [step(i, wind(a) - 2), i, step(i, wind(a) + 2)].filter((j) => j >= 0)
        : [];
  }
  function done(a) {
    return a.lost > 0 || !a.map.includes('F') || a.turn === a.wind.length;
  }
  function valid(a, m) {
    if (done(a)) return false;
    if (m === 112) return true;
    if (m < 56) return a.map[m] === '.';
    return a.tank > 0 && area(a, m).some((i) => 'FC.'.includes(a.map[i]));
  }
  function spread(a, m = 112) {
    const cells = a.map.split(''),
      wet = area(a, m);
    if (m < 56) cells[m] = '#';
    else for (const i of wet) if (cells[i] === 'F') cells[i] = 'x';
    const danger = new Set();
    for (let i = 0; i < 56; i++)
      if (cells[i] === 'F') {
        for (const d of [-1, 0, 1]) {
          const j = step(i, wind(a) + d);
          if (j >= 0 && !wet.includes(j) && (cells[j] === '.' || cells[j] === 'C')) danger.add(j);
        }
        cells[i] = 'x';
      }
    return { cells, danger, wet };
  }
  function play(a, m) {
    const { cells, danger } = spread(a, m);
    let lost = 0;
    for (const j of danger) {
      if (cells[j] === 'C') lost++;
      cells[j] = 'F';
    }
    return {
      ...a,
      turn: a.turn + 1,
      tank: a.tank - (m >= 56 && m < 112 ? 1 : 0),
      map: cells.join(''),
      lost,
    };
  }
  function replay(k, log) {
    let a = start(k);
    for (const m of log) {
      if (!valid(a, m)) break;
      a = play(a, m);
    }
    return a;
  }
  function trees(a) {
    return a.map.split('.').length - 1;
  }
  function grade(a) {
    return !a.lost && done(a) ? trees(a) + 1 : 0;
  }

  const par = [50, 43, 32, 37, 37, 30, 25, 32, 37, 29, 34, 22];
  const arrows = '↑↗→↘↓↙←↖';
  function ember({ s, canvas, metrics, score, button, guide, hotkeys, say }) {
    const { c, point, rect, dot, line, text, bg } = canvas(
      'Eight by seven forest. Tap a fire for a water drop or select a pine for a firebreak. Outlined cells show the spread after your choice.',
      632,
      546,
    );
    const aqua = '#69e1fc',
      dark = '#132534',
      pink = '#ff7a70',
      orange = '#ffae4b',
      gold = '#ffdf78',
      white = '#fff9de',
      green = '#94efaa',
      sage = '#81aaa1';
    let k, log, a, mode, cell;
    const index = () => (mode === 2 ? 112 : mode * 56 + cell);
    function outline(x, y, r, col, w) {
      for (const d of [-1, 1]) {
        line(x - r, y + r * d, x + r, y + r * d, col, w);
        line(x + r * d, y - r, x + r * d, y + r, col, w);
      }
    }
    function tree(x, y) {
      rect(x - 3, y, 6, 18, '#674735');
      for (let i = 0; i < 3; i++) {
        const w = 17 - 3 * i;
        for (let j = 0; j < 5; j++)
          rect(
            x - w + 3 * j,
            y + 7 - i * 9 - j * 3,
            2 * (w - 3 * j),
            4,
            ['#488b65', '#66b475', '#8ad77a'][i],
          );
      }
    }
    function paint() {
      bg('#102737');
      const over = done(a),
        m = index(),
        ok = valid(a, m),
        next = over ? null : spread(a, ok ? m : 112);
      text(
        over ? (a.lost ? 'CABIN LOST' : 'CONTAINED') : 'WIND  ' + compass[wind(a)],
        18,
        30,
        24,
        over && a.lost ? pink : white,
        'left',
      );
      for (let i = 0; i < a.wind.length; i++) {
        const x = 218 + 60 * i;
        rect(x - 25, 7, 50, 44, i === a.turn && !over ? gold : '#263f55');
        text(arrows[a.wind[i]], x, 30, 31, i < a.turn ? sage : i === a.turn && !over ? dark : white);
      }
      for (let i = 0; i < 56; i++) {
        const x = 46 + (i % 8) * 67,
          y = 92 + (i >> 3) * 64,
          v = a.map[i],
          wet = ok && mode === 1 && next.wet.includes(i);
        rect(
          x - 32,
          y - 30,
          64,
          60,
          v === '~'
            ? '#28728d'
            : v === 'x' || v === 'F'
              ? '#553536'
              : (i + (i >> 3)) % 2
                ? '#204438'
                : '#235041',
        );
        if (v === '.') tree(x, y);
        if (v === '~')
          for (const j of [-1, 1]) {
            for (let l = 0; l < 4; l++)
              line(
                x - 22 + l * 11,
                y + 7 * j + (l % 2) * 5,
                x - 11 + l * 11,
                y + 7 * j + 5 - (l % 2) * 5,
                aqua,
                3,
              );
          }
        if (v === 'C') {
          rect(x - 18, y - 6, 36, 24, white);
          rect(x - 5, y, 10, 18, '#5a3935');
          for (let l = 0; l < 7; l++) rect(x - 22 + 3 * l, y - 6 - 3 * l, 44 - l * 6, 4, '#f18248');
          rect(x - 14, y, 6, 7, gold);
        }
        if (v === '#')
          for (let j = -1; j <= 1; j++)
            line(x + j * 11 - 7, y + 14, x + j * 11 + 7, y - 14, '#d5c599', 6);
        if (v === 'x')
          for (let j = 0; j < 5; j++) rect(x - 18 + j * 8, y + Math.sin(i + j) * 11, 5, 4, '#ad8271');
        if (v === 'F') {
          dot(x, y + 5, 19, '#f0553f');
          for (const dx of [-11, 2, 12])
            line(x + dx, y + 3, x + dx + 4, y - (dx === 2 ? 22 : 13), orange, 9);
          dot(x, y + 8, 11, gold);
          dot(x, y + 12, 5, white);
        }
        if (wet) {
          rect(x - 31, y - 29, 62, 58, '#028eff66');
          outline(x, y, 27, aqua, 4);
          line(x - 16, y + 17, x + 16, y + 17, aqua, 4);
        }
        if (ok && mode === 0 && cell === i) {
          line(x - 17, y + 17, x + 17, y - 17, gold, 6);
          line(x - 17, y - 17, x + 17, y + 17, gold, 6);
        }
        if (next?.danger.has(i)) {
          outline(x, y, 27, pink, 4);
          dot(x + 19, y - 17, 10, pink);
          text('!', x + 19, y - 17, 19, dark);
        }
        if (!over && mode !== 2 && cell === i) outline(x, y, 30, white, 3);
      }
      for (let i = 0; i < 7; i++) text(i + 1, 589, 92 + i * 64, 22, sage);
      for (let i = 0; i < 8; i++) text('ABCDEFGH'[i], 46 + 67 * i, 519, 22, sage);
    }
    function update(action = 0) {
      const over = done(a),
        points = grade(a),
        m = index(),
        ok = valid(a, m);
      s.best[k] = Math.max(s.best[k], points);
      const wins = s.best.filter(Boolean).length;
      metrics([k + 1 + '/12', a.name], ['Drops', a.tank], ['Trees', trees(a)], ['Gold', par[k]]);
      const location = 'ABCDEFGH'[cell % 8] + (1 + (cell >> 3));
      commit.textContent = over
        ? 'Finished'
        : mode === 2
          ? 'Wait one turn'
          : (mode ? 'Drop ' : 'Cut ') + location;
      commit.disabled = !ok;
      water.disabled = over || !a.tank;
      cut.disabled = wait.disabled = over;
      undo.disabled = retry.disabled = !log.length;
      if (over)
        say(
          a.lost
            ? 'A cabin burned. Undo to try another approach.'
            : (trees(a) >= par[k] ? 'Gold! ' : 'Safe! ') +
                trees(a) +
                ' trees left. Best here ' +
                (s.best[k] - 1) +
                '. ' +
                wins +
                '/12 valleys saved.',
        );
      else if (!ok)
        say(
          mode
            ? 'Choose a drop over fire, trees or a cabin.'
            : 'Only a green tree can become a firebreak. Tap one or switch tools.',
        );
      else {
        const { danger } = spread(a, m);
        const risk = [...danger].filter((i) => a.map[i] === 'C').length;
        say(
          risk
            ? 'Danger! ' +
                risk +
                ' cabin' +
                (risk > 1 ? 's' : '') +
                ' will burn on this turn. Red outlines show the spread.'
            : (mode === 1
                ? 'Blue covers the drop zone. '
                : mode === 0
                  ? 'A cut blocks fire permanently. '
                  : 'No tools this turn. ') +
                (danger.size
                  ? danger.size === 1
                    ? 'One new fire outlined in red.'
                    : 'Red outlines mark ' + danger.size + ' new fires.'
                  : 'No new fires. Confirm to contain the blaze.'),
        );
      }
      paint();
      score(wins, action);
    }
    function load() {
      k = s.page;
      log = s.logs[k];
      a = replay(k, log);
      mode = a.tank ? 1 : 0;
      const danger = done(a) ? [] : [...spread(a).danger];
      cell = mode
        ? Math.max(0, a.map.indexOf('F'))
        : Math.max(0, danger.find((i) => a.map[i] === '.') ?? a.map.indexOf('.'));
      update();
    }
    function aim(i) {
      if (done(a)) return;
      cell = i;
      if (mode === 2) mode = a.tank ? 1 : 0;
      update();
    }
    function tool(v) {
      if (done(a) || (v === 1 && !a.tank)) return;
      mode = v;
      update();
    }
    function act() {
      if (!valid(a, index())) return;
      log.push(index());
      load();
      score(s.best.filter(Boolean).length, 1);
    }
    function page(d) {
      s.page = (k + 12 + d) % 12;
      load();
    }
    function back() {
      log.pop();
      load();
    }
    const commit = button('Confirm', act),
      water = button('Water', () => tool(1)),
      cut = button('Firebreak', () => tool(0)),
      wait = button('Wait', () => tool(2)),
      undo = button('Undo', back),
      retry = button('Retry', () => {
        s.logs[k] = [];
        load();
      });
    button('‹ Valley', () => page(-1));
    button('Valley ›', () => page(1));
    const keys = {
      w: () => tool(1),
      f: () => tool(0),
      t: () => tool(2),
      x: act,
      ' ': act,
      z: back,
      '[': () => page(-1),
      ']': () => page(1),
    };
    ['ArrowUp', 'ArrowRight', 'ArrowDown', 'ArrowLeft'].forEach(
      (v, d) =>
        (keys[v] = () => {
          const j = step(cell, d * 2);
          if (j >= 0) aim(j);
        }),
    );
    hotkeys(keys);
    c.onpointerdown = (e) => {
      const [x, y] = point(e),
        i = Math.floor((x - 12) / 67),
        j = Math.floor((y - 60) / 64);
      if (i >= 0 && i < 8 && j >= 0 && j < 7) aim(i + 8 * j);
    };
    guide(
      'Save all cabins until the forecast ends. Flames burn out each turn and spread to three downwind cells. Water (W) puts out fires and shields up to three squares across the wind for one turn. Firebreak (F) removes a tree for good. T waits. Aim by tap or arrows, confirm with X. Z undoes. Save trees for gold.',
    );
    load();
  }
  if (typeof module !== 'undefined')
    module.exports = {
      ember,
      valleys,
      start,
      play,
      valid,
      area,
      spread,
      replay,
      trees,
      grade,
      par,
      done,
    };
  else root.Cabinets.games.ember = ember;
})(globalThis);
