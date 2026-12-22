(function (root) {
  'use strict';
  // Each map gives the side counts in reading order, the stations and a reference circuit.
  // The reference is used for coaching and animation. The referee checks the actual line.
  const maps = [
    ['Old Pier', 4, '3231.1.00', [1, 4], [0, 1, 2, 3, 7, 6, 5, 4]],
    ['The Wharf', 4, '1.322.32.', [7, 4], [2, 3, 7, 11, 10, 9, 13, 12, 8, 4, 5, 6]],
    ['Beech Park', 4, '.1.2132..', [3, 7, 9], [0, 1, 2, 3, 7, 6, 10, 11, 15, 14, 13, 9, 8, 4]],
    ['East Market', 4, '.2.31...1', [1, 11, 8], [1, 2, 3, 7, 11, 10, 9, 8, 4, 5]],
    [
      'Star Hill',
      5,
      '312.2.1211.2..12',
      [1, 13, 16],
      [0, 1, 2, 3, 8, 13, 14, 19, 24, 23, 22, 21, 16, 11, 6, 5],
    ],
    [
      'Lantern Sq',
      5,
      '..123..122010..2',
      [1, 14, 22, 6],
      [1, 2, 3, 4, 9, 14, 19, 24, 23, 22, 17, 16, 11, 10, 5, 6],
    ],
    [
      'Twin Bays',
      5,
      '222.3.1.....1333',
      [1, 18, 16],
      [1, 2, 3, 8, 13, 14, 19, 24, 23, 18, 17, 22, 21, 16, 11, 10, 5, 6],
    ],
    [
      'Mile End',
      5,
      '.32...22..2.3.10',
      [0, 13, 17, 10],
      [0, 1, 6, 7, 2, 3, 4, 9, 8, 13, 12, 17, 22, 21, 20, 15, 16, 11, 10, 5],
    ],
    [
      'Opera House',
      5,
      '11323...1..3.3..',
      [3, 13, 20, 5],
      [2, 3, 8, 9, 14, 13, 18, 19, 24, 23, 22, 17, 16, 21, 20, 15, 10, 5, 6, 11, 12, 7],
    ],
    [
      'City Gates',
      5,
      '1..21....1223...',
      [4, 14, 20, 15],
      [1, 2, 3, 4, 9, 14, 13, 18, 17, 22, 21, 20, 15, 16, 11, 6],
    ],
    [
      'Night Ferry',
      5,
      '22.2......3.12..',
      [8, 17, 19, 5],
      [1, 2, 3, 8, 9, 14, 13, 12, 17, 18, 19, 24, 23, 22, 21, 16, 11, 10, 5, 6],
    ],
    [
      'Last Train',
      5,
      '.......21322...3',
      [0, 14, 13, 17, 20],
      [0, 1, 2, 3, 4, 9, 14, 19, 24, 23, 18, 13, 8, 7, 6, 11, 12, 17, 16, 21, 20, 15, 10, 5],
    ],
  ].map(([name, n, clues, stations, path]) => {
    const edges = [],
      nodes = Array.from({ length: n * n }, () => []);
    function add(a, b) {
      nodes[a].push(edges.length);
      nodes[b].push(edges.length);
      edges.push([a, b]);
    }
    for (let i = 0; i < n * n; i++) {
      if (i % n < n - 1) add(i, i + 1);
      if (i + n < n * n) add(i, i + n);
    }
    const find = (a, b) => nodes[a].find((e) => edges[e].includes(b));
    const cells = Array.from(clues, (ch, i) => {
      const a = i + Math.floor(i / (n - 1));
      return {
        a,
        need: ch === '.' ? null : Number(ch),
        sides: [find(a, a + 1), find(a, a + n), find(a + 1, a + 1 + n), find(a + n, a + n + 1)],
      };
    });
    const route = path.map((a, i) => find(a, path[(i + 1) % path.length]));
    return { name, n, stations, path, route, cells, edges, nodes, find };
  });
  function inspect(map, marks) {
    const { cells, nodes, edges, stations } = map;
    const used = (es) => es.filter((i) => marks[i] === 1),
      open = (es) => es.filter((i) => !marks[i]);
    const incident = nodes.map(used),
      faults = new Set(),
      filled = new Set(),
      bad = new Set();
    let error = '',
      lesson;
    function advise(e, value, msg) {
      if (e !== undefined && !lesson) lesson = { e, value, msg };
    }
    for (const { need, sides, a } of cells) {
      if (need === null) continue;
      const have = used(sides).length,
        empty = open(sides),
        left = need - have;
      if (left < 0 || left > empty.length) {
        bad.add(a);
        error = 'Check the red block. It needs exactly ' + need + ' tracks.';
      } else if (!left) {
        filled.add(a);
        advise(empty[0], 2, 'This block has enough tracks. Cross out its remaining sides.');
      } else if (left === empty.length)
        advise(empty[0], 1, 'Every remaining side is needed to reach ' + need + '.');
    }
    let served = 0;
    incident.forEach((tracks, i) => {
      const station = stations.includes(i),
        empty = open(nodes[i]),
        d = tracks.length;
      if (station && d === 2) served++;
      if (d > 2 || ((station || d > 0) && d + empty.length < 2)) {
        faults.add(i);
        error =
          d > 2
            ? 'A junction has three or more tracks. No branching allowed.'
            : 'This stop needs two exits. Erase a cross or reroute.';
      } else if (d === 2)
        advise(empty[0], 2, 'Two tracks already meet here. A third would make a branch.');
      else if ((station || d) && d + empty.length === 2)
        advise(
          empty[0],
          1,
          station
            ? 'A station needs two tracks. Only two exits remain.'
            : 'Continue the line. This is the only exit left.',
        );
      else if (!d && empty.length === 1) advise(empty[0], 2, 'A track here would end in a dead end.');
    });
    // A finished component cannot be extended or joined to another one.
    const visited = new Set();
    let closed = false,
      parts = 0;
    for (let i = 0; i < nodes.length; i++) {
      if (!incident[i].length || visited.has(i)) continue;
      parts++;
      let ring = true,
        stack = [i];
      while (stack.length) {
        const v = stack.pop();
        if (visited.has(v)) continue;
        visited.add(v);
        if (incident[v].length !== 2) ring = false;
        for (const e of incident[v]) stack.push(...edges[e]);
      }
      if (ring) closed = true;
    }
    const won =
      closed &&
      parts === 1 &&
      served === stations.length &&
      !error &&
      filled.size === cells.filter((c) => c.need !== null).length;
    if (closed && !won && !error) error = 'The line closed too early. Open it to connect the rest.';
    return { won, filled, served, error, bad, faults, lesson };
  }
  function coach(map, marks, report) {
    const e = map.edges.findIndex((_, i) => marks[i] && map.route.includes(i) !== (marks[i] === 1));
    if (e !== -1) return { e, value: 0, msg: 'This mark prevents a complete circuit. Try erasing it.' };
    return (
      report.lesson || {
        e: map.route.find((i) => !marks[i]),
        value: 1,
        msg: 'This track belongs to the only route that serves the whole district.',
      }
    );
  }
  function loopline(u) {
    const { s, guide, say, metrics, canvas, loop, button, score, hotkeys } = u;
    const { c, point, rect, text, dot, line, ctx } = canvas(
      'Loopline street plan. Use the arrow keys to move and WASD to lay track.',
      540,
      560,
    );
    const ink = '#132137',
      paper = '#fff6de',
      rail = '#ffb45c',
      mint = '#77f2cb',
      rose = '#ff7193',
      slate = '#70849b';
    let map,
      marks,
      report,
      cursor = 0,
      pen = 1,
      highlight = -1,
      hover = -1,
      time = 0,
      show = false;
    const pos = (i) => [
      54 + ((i % map.n) * 432) / (map.n - 1),
      82 + (Math.floor(i / map.n) * 432) / (map.n - 1),
    ];
    function paint() {
      rect(0, 0, 540, 560, ink);
      rect(0, 0, 540, 40, '#24374b');
      text(
        String(s.page + 1).padStart(2, '0') + '  ' + map.name.toUpperCase(),
        17,
        21,
        22,
        paper,
        'left',
      );
      text(
        report.won ? 'IN SERVICE' : pen === 1 ? 'TRACK' : '× BLOCK',
        522,
        21,
        22,
        report.won ? mint : rail,
        'right',
      );
      if (s.best[s.page]) text('★'.repeat(s.best[s.page]), 297, 20, 22, rail);
      ctx.lineCap = 'round';
      const size = 432 / (map.n - 1);
      for (const { a, need } of map.cells) {
        const [x, y] = pos(a);
        rect(
          x + 10,
          y + 10,
          size - 20,
          size - 20,
          report.bad.has(a) ? '#602b45' : report.filled.has(a) ? '#1c4346' : '#1b2b42',
        );
        if (need !== null)
          text(
            need,
            x + size / 2,
            y + size / 2 + 2,
            43,
            report.bad.has(a) ? rose : report.filled.has(a) ? mint : paper,
          );
        else for (let j = -1; j <= 1; j++) dot(x + size / 2 + 10 * j, y + size / 2, 3, '#3c5067');
      }
      map.edges.forEach(([a, b], i) => {
        const [x, y] = pos(a),
          [xx, yy] = pos(b),
          mx = (x + xx) / 2,
          my = (y + yy) / 2;
        if (i === highlight || (i === hover && !report.won))
          line(x, y, xx, yy, i === highlight ? '#52d2ef' : '#8ba1b8', 22);
        if (marks[i] === 1) {
          line(x, y, xx, yy, rail, 13);
          line(x, y, xx, yy, '#743f33', 3);
        } else {
          line(x, y, xx, yy, '#435a73', 4);
          if (marks[i] === 2) {
            line(mx - 9, my - 9, mx + 9, my + 9, paper, 5);
            line(mx + 9, my - 9, mx - 9, my + 9, paper, 5);
          }
        }
      });
      map.nodes.forEach((es, i) => {
        const [x, y] = pos(i),
          station = map.stations.includes(i),
          d = es.filter((j) => marks[j] === 1).length;
        if (show && cursor === i && !report.won) {
          dot(x, y, 26, '#5ad9ff');
          dot(x, y, 21, ink);
        }
        dot(
          x,
          y,
          station ? 17 : 8,
          report.faults.has(i) ? rose : station ? (d === 2 ? mint : paper) : d ? rail : slate,
        );
        if (station) {
          dot(x, y, 11, ink);
          if (d === 2) dot(x, y, 6, mint);
        }
      });
      if (report.won) {
        const i = Math.floor(time) % map.path.length,
          f = time % 1,
          [x, y] = pos(map.path[i]),
          [xx, yy] = pos(map.path[(i + 1) % map.path.length]);
        ctx.save();
        ctx.translate(x + (xx - x) * f, y + (yy - y) * f);
        ctx.rotate(Math.atan2(yy - y, xx - x));
        rect(-24, -15, 48, 30, ink);
        rect(-22, -13, 44, 26, mint);
        for (let j = -18; j < 16; j += 12) rect(j, -9, 9, 18, ink);
        rect(18, -8, 4, 16, paper);
        ctx.restore();
      }
    }
    function refresh(msg = '', actions = 0) {
      report = inspect(map, marks);
      if (report.won) {
        highlight = -1;
        const award = Math.max(1, 3 - s.hints[s.page]);
        s.best[s.page] = Math.max(s.best[s.page], award);
        msg =
          'Line open! ' +
          award +
          '/3 stars. ' +
          (s.best.every(Boolean) ? 'Every district has service.' : 'Try another district.');
      }
      const sum = s.best.reduce((a, b) => a + b, 0);
      metrics(
        ['District', s.page + 1 + '/12'],
        ['Stops', report.served + '/' + map.stations.length],
        ['Hints', s.hints[s.page]],
        ['Stars', sum + '/36'],
      );
      say(
        msg ||
          report.error ||
          (s.page === 0
            ? 'Tap between dots to lay track. Connect both white rings in one loop.'
            : 'Join every ring in one loop. Numbers count tracks around each block.'),
      );
      undo.disabled = !s.logs[s.page].length;
      hint.disabled = report.won;
      toggle.textContent = pen === 1 ? 'Use ×' : 'Use track';
      score(sum, actions);
      paint();
    }
    function load() {
      map = maps[s.page];
      cursor = 0;
      show = false;
      hover = highlight = -1;
      time = 0;
      pen = 1;
      marks = map.edges.map(() => 0);
      for (const code of s.logs[s.page]) marks[Math.floor(code / 3)] = code % 3;
      refresh();
    }
    function change(e, value, msg = '') {
      if (report.won || e === undefined) return;
      const log = s.logs[s.page];
      if (log.length >= 300) {
        // Fold older moves into a snapshot, retaining at least 200 recent undo steps.
        const old = [];
        for (const code of log.splice(0, 100)) old[Math.floor(code / 3)] = code;
        log.unshift(...old.filter((code) => code % 3));
      }
      highlight = msg ? e : -1;
      marks[e] = value;
      log.push(e * 3 + value);
      refresh(msg, 1);
    }
    function mark(e, tool = pen) {
      change(e, marks[e] === tool ? 0 : tool);
    }
    function back() {
      const log = s.logs[s.page];
      if (!log.length) return;
      const i = Math.floor(log.pop() / 3);
      marks[i] = (log.findLast((k) => Math.floor(k / 3) === i) ?? 0) % 3;
      highlight = -1;
      time = 0;
      refresh();
    }
    function help() {
      if (report.won) return;
      const h = coach(map, marks, report);
      s.hints[s.page] = Math.min(300, s.hints[s.page] + 1);
      change(h.e, h.value, h.msg);
    }
    function visit(d) {
      s.page = (s.page + d + maps.length) % maps.length;
      load();
    }
    function replay() {
      s.logs[s.page] = [];
      s.hints[s.page] = 0;
      load();
    }
    function switchPen() {
      pen = 3 - pen;
      refresh();
    }
    function walk(delta, draw) {
      const next = cursor + delta,
        e = map.find(cursor, next);
      if (e === undefined || report.won) return;
      show = true;
      cursor = next;
      hover = -1;
      if (draw) mark(e);
      else paint();
    }
    const toggle = button('Use ×', switchPen),
      undo = button('Undo', back),
      hint = button('Hint', help);
    button('Retry', replay);
    button('Previous', () => visit(-1));
    button('Next', () => visit(1));
    const bindings = {
      x: switchPen,
      u: back,
      h: help,
      r: replay,
      n: () => visit(1),
      p: () => visit(-1),
    };
    for (const [key, name, dir] of [
      ['a', 'Left', -1],
      ['d', 'Right', 1],
      ['w', 'Up', -2],
      ['s', 'Down', 2],
    ]) {
      const delta = () => (Math.abs(dir) === 2 ? (dir * map.n) / 2 : dir);
      bindings[key] = () => walk(delta(), true);
      bindings['Arrow' + name] = () => walk(delta(), false);
    }
    hotkeys(bindings);
    function hit(event) {
      const [px, py] = point(event);
      let best = -1,
        dist = (432 / (map.n - 1)) * 0.43;
      map.edges.forEach(([a, b], i) => {
        const [x, y] = pos(a),
          [xx, yy] = pos(b),
          d = Math.hypot(px - (x + xx) / 2, py - (y + yy) / 2);
        if (d < dist) {
          best = i;
          dist = d;
        }
      });
      return best;
    }
    c.onpointerdown = (ev) => {
      const i = hit(ev);
      if (i < 0 || report.won) return;
      show = false;
      hover = -1;
      cursor = map.edges[i][0];
      mark(i, ev.button === 2 ? 2 : pen);
    };
    c.oncontextmenu = (ev) => ev.preventDefault();
    c.onpointermove = (ev) => {
      if (ev.pointerType === 'touch' || report.won) return;
      const i = hit(ev);
      if (i !== hover) {
        hover = i;
        paint();
      }
    };
    c.onpointerleave = () => {
      hover = -1;
      paint();
    };
    guide(
      'Make one loop with no branches. Each ring needs two tracks. Each number counts its four surrounding sides. Dots inside a block mean any count. Tap a side twice to erase it. Use × or right-click to rule it out. Arrows move from the top left, WASD draws, X changes tool, U undoes and H gives a hint. Each hint costs one of three stars down to one. Retry for a fresh attempt. N and P switch maps and keep your work.',
    );
    load();
    loop((dt) => {
      if (report.won) {
        time += dt * 2.4;
        paint();
      }
    });
  }
  if (typeof module !== 'undefined') module.exports = { loopline, maps, inspect, coach };
  else root.Cabinets.games.loopline = loopline;
})(globalThis);
