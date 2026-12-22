(function (root) {
  'use strict';
  // Layers are read back to front, starting on the floor. Any model with matching ray counts works.
  const plans = [
    ['First light', '000010000'],
    ['Cornerstone', '110100000'],
    ['Stairway', '000111000', '000011000', '000001000'],
    ['Signal', '010111010', '000010000', '000010000'],
    ['Twin gates', '000101000', '000101000', '000111000'],
    ['Fork', '000010000', '000111000', '000101000'],
    ['Arc lamp', '010010000', '010000000', '011001000'],
    ['Drawbridge', '101000101', '101000101', '111101111'],
    ['Cascade', '100110111', '000100110', '000000100'],
    ['Moon chair', '101000101', '111111111', '111000000'],
    ['Spiral', '110100100', '010000000', '011001011'],
    ['Observatory', '010101010', '111101111', '010111010'],
  ];
  const mask = (rows) => [...rows.join('')].reduce((a, b, i) => a | (+b << i), 0);
  const originals = plans.map(([, ...rows]) => mask(rows));
  function rays(blocks) {
    const out = Array(27).fill(0);
    for (let y = 0; y < 3; y++)
      for (let z = 0; z < 3; z++)
        for (let x = 0; x < 3; x++) {
          if (blocks & (1 << (y * 9 + z * 3 + x))) {
            out[z * 3 + x]++;
            out[9 + (2 - y) * 3 + x]++;
            out[18 + (2 - y) * 3 + z]++;
          }
        }
    return out;
  }
  const projections = originals.map(rays);
  const solved = (index, blocks) => rays(blocks).every((n, i) => n === projections[index][i]);
  const count = (n) => n.toString(2).split('1').length - 1;
  function history(A, p) {
    const events = [];
    for (const g of A.games) {
      const r = A.record(p, g.id);
      if (r.played) events.push({ g, at: r.first, label: 'First play' });
      if (r.won) events.push({ g, at: r.medal, label: 'Badge' });
    }
    return events.sort((a, b) => (b.at ?? -1) - (a.at ?? -1));
  }
  function rooms(A, p, s) {
    const all = A.games.filter((g) => A.unlocked(p, g.id)),
      won = all.filter((g) => A.record(p, g.id).won);
    const entries = (type, items) => items.map((g) => ({ type, g, name: g.name, color: g.color }));
    const work = (i) => ({
      type: 'work',
      i,
      name: plans[i][0],
      color: ['#7df5d2', '#ffd780', '#fa9bb6', '#a7beff'][i % 4],
    });
    const result = [
      {
        name: 'Atrium',
        items: [work(s.work), ...entries('relic', ['dunes', 'chess', 'server'].map(A.get))],
      },
    ];
    function add(prefix, items) {
      for (let i = 0; i < items.length; i += 4)
        result.push({ name: prefix + ' ' + (i / 4 + 1), items: items.slice(i, i + 4) });
    }
    add(
      'Studio',
      plans.map((_, i) => work(i)),
    );
    if (won.length) add('Vault', entries('cup', won));
    if (won.length >= 3)
      result.push({
        name: 'Starlight',
        items: entries(
          'star',
          won
            .slice()
            .sort((a, b) => A.record(p, b.id).ms - A.record(p, a.id).ms)
            .slice(0, 4),
        ),
      });
    add('Collection', entries('game', all));
    return result;
  }
  const stops = [
    [-2, -2],
    [2, -2],
    [-2, 2],
    [2, 2],
  ];
  function museum(u) {
    const { s, canvas, score, button, say, guide, loop, hotkeys, metrics, fmt, el, stage } = u;
    const { c, ctx, point, rect, dot, text } = canvas(
      'A 3D museum. Walk to an exhibit or tap a plinth. Restore a sculpture by matching three sets of counts.',
      880,
      520,
    );
    const A = root.Arcade,
      M = root.Cabinets,
      ink = '#13152e',
      cream = '#fff2d3',
      mint = '#87ebdc',
      gold = '#ffcd75',
      pink = '#ff889c';
    const ledger = el('div', stage, undefined, 'museum-ledger');
    const guides = el('div', stage, undefined, 'museum-clues');
    let p,
      halls,
      events,
      hall = 0,
      index = 0,
      mode = 'floor',
      layer = 0,
      page = 0,
      board = 0,
      angle = 0;
    let avatar = [0, 0],
      goal = [0, 0],
      clock = 0,
      painting,
      server,
      tip = -1;
    function reload() {
      p = A.read();
      halls = rooms(A, p, s);
      events = history(A, p);
      try {
        const v = JSON.parse(localStorage.getItem(A.file('server')));
        server = M.valid('server', v) ? v : null;
      } catch {
        server = null;
      }
    }
    reload();
    const current = () => halls[hall],
      item = () => current().items[index],
      boards = () => A.record(p, 'chess').boards || [];
    const controls = [];
    function control(label, fn, modes = 'floor') {
      const b = button(label, fn);
      controls.push({ b, modes });
      return b;
    }
    const prev = control('‹ Room', () => travel(-1), 'floor log');
    const next = control('Room ›', () => travel(1), 'floor log');
    const cycle = control('Next display', () => select((index + 1) % current().items.length));
    const inspect = control('Restore', open);
    control('Workshop', () => work(s.work));
    control('Timeline', () => {
      mode = 'log';
      page = 0;
      events = history(A, A.read());
      update();
    });
    const vault = control('Vault', () => jump(halls.findIndex((h) => h.name.startsWith('Vault'))));
    const stars = control('Starlight', () => jump(halls.findIndex((h) => h.name === 'Starlight')));
    const spin = control(
      'Rotate',
      () => {
        angle = (angle + 1) % 4;
        update();
      },
      'floor detail',
    );
    control('Return', leave, 'work log detail');
    const lower = control('− Layer', () => setLayer(layer - 1), 'work');
    const upper = control('+ Layer', () => setLayer(layer + 1), 'work');
    const hint = control('Hint', help, 'work');
    const clear = control(
      'Clear',
      () => {
        s.drafts[s.work] = 0;
        tip = -1;
        update();
      },
      'work',
    );
    const later = control('Next piece ›', () => work((s.work + 1) % 12), 'work');
    const other = control(
      'Next board',
      () => {
        board = (board + 1) % Math.max(1, boards().length);
        update();
      },
      'detail',
    );
    const launch = control(
      'Play game',
      () => {
        const g = item().g;
        if (g && g.id !== 'museum' && A.unlocked(A.read(), g.id)) location.href = g.url;
      },
      'detail',
    );
    function moveTo(i) {
      const [x, z] = stops[i];
      goal = [x * 0.56, z * 0.56];
    }
    function select(i) {
      if (!current().items[i]) return;
      index = i;
      moveTo(i);
      update();
    }
    function jump(n) {
      if (n < 0) return;
      hall = n;
      index = 0;
      angle = 0;
      avatar = goal = [0, 0];
      mode = 'floor';
      update();
    }
    function travel(d) {
      if (mode === 'log') {
        page = Math.max(0, Math.min(Math.ceil(events.length / 8) - 1, page + d));
        update();
        return;
      }
      jump((hall + d + halls.length) % halls.length);
    }
    function open() {
      const v = item();
      if (v.type === 'work') {
        work(v.i);
        return;
      }
      mode = 'detail';
      board = 0;
      angle = 0;
      painting = null;
      if (v.type !== 'relic' && root.cover) {
        painting = document.createElement('canvas');
        root.cover(painting, v.g.id, v.g.color);
      }
      update();
    }
    function work(i) {
      if (s.work !== i) {
        s.work = i;
      }
      mode = 'work';
      layer = 0;
      tip = -1;
      angle = 0;
      update();
    }
    function leave() {
      const old = current().name;
      reload();
      hall = Math.max(
        0,
        halls.findIndex((h) => h.name === old),
      );
      index = Math.min(index, current().items.length - 1);
      mode = 'floor';
      angle = 0;
      painting = null;
      update();
    }
    function setLayer(i) {
      layer = Math.max(0, Math.min(2, i));
      tip = -1;
      update();
    }
    function toggle(i) {
      if (i < 0 || i >= 9 || mode !== 'work') return;
      tip = -1;
      s.drafts[s.work] ^= 1 << (layer * 9 + i);
      if (solved(s.work, s.drafts[s.work])) s.pieces[s.work] = s.drafts[s.work];
      update();
    }
    function help() {
      const diff = originals[s.work] ^ s.drafts[s.work];
      if (!diff || solved(s.work, s.drafts[s.work])) return;
      const extra = s.drafts[s.work] & diff;
      tip = 31 - Math.clz32(extra || diff);
      layer = Math.floor(tip / 9);
      update();
    }
    function update() {
      const n = s.pieces.filter(Boolean).length;
      score(n);
      c.hidden = mode === 'log';
      ledger.hidden = mode !== 'log';
      guides.hidden = mode !== 'work';
      for (const { b, modes } of controls) b.hidden = !modes.split(' ').includes(mode);
      if (mode === 'work') {
        guideViews();
        const ok = solved(s.work, s.drafts[s.work]);
        lower.disabled = !layer;
        upper.disabled = layer === 2;
        hint.disabled = ok;
        clear.disabled = !s.drafts[s.work];
        later.disabled = !ok;
        metrics(
          ['Piece', s.work + 1 + ' / 12'],
          ['Layer', layer + 1 + ' / 3'],
          ['Cubes', count(s.drafts[s.work])],
          ['Restored', n + ' / 12'],
        );
        say(
          ok
            ? 'Restored! This sculpture is on display in Studio ' + (1 + Math.floor(s.work / 4)) + '.'
            : tip >= 0
              ? (s.drafts[s.work] & (1 << tip) ? 'Remove' : 'Place') +
                ' a cube at the gold square on layer ' +
                (layer + 1) +
                ' to follow one solution.'
              : 'Tap the large grid to add or remove cubes. Match all three views. Each clue shows current / required.',
        );
        return;
      }
      metrics(
        ['Gallery', mode === 'log' ? 'Timeline' : current().name],
        ['Played', A.played(p)],
        ['Badges', A.badges(p)],
        ['Restored', n + ' / 12'],
      );
      prev.textContent = mode === 'log' ? '‹ Newer' : '‹ Room';
      next.textContent = mode === 'log' ? 'Older ›' : 'Room ›';
      prev.disabled = mode === 'log' && !page;
      next.disabled = mode === 'log' && (page + 1) * 8 >= events.length;
      if (mode === 'log') {
        timeline();
        say('First plays and earned badges. Older records with no date are marked undated.');
        return;
      }
      const v = item(),
        g = v.g;
      if (mode === 'detail') {
        other.hidden = g.id !== 'chess' || boards().length < 2;
        launch.hidden = g.id === 'museum';
        say(
          g.id === 'chess' && !boards().length
            ? 'Finish a winning game in Pocket Gambit to preserve its board here.'
            : g.id === 'dunes' && !A.record(p, 'dunes').best
              ? 'Dig a byte in Byte Dunes to fill this case.'
              : g.info,
        );
        return;
      }
      vault.disabled = A.badges(p) < 1;
      stars.disabled = A.badges(p) < 3;
      vault.textContent = vault.disabled ? 'Vault · 1 badge' : 'Vault';
      stars.textContent = stars.disabled ? 'Starlight · 3 badges' : 'Starlight';
      cycle.disabled = current().items.length < 2;
      inspect.textContent = g ? 'Inspect' : 'Restore';
      say(
        (g
          ? g.name + ' · ' + (A.record(p, g.id).won ? '★ ' + g.badge : recordLabel(g, A.record(p, g.id)))
          : v.name + ' · ' + (s.pieces[v.i] ? 'Restored' : 'Awaiting restoration')) +
          '. ' +
          (hall === 0
            ? 'Tap a plinth or walk with the arrows.'
            : 'Room ' + (hall + 1) + ' of ' + halls.length + '.'),
      );
    }
    function walk(dx, dz) {
      if (mode !== 'floor') return;
      for (let i = 0; i < angle; i++) [dx, dz] = [dz, -dx];
      const destination = [goal[0] + dx, goal[1] + dz].map((a) => Math.min(3, Math.max(-3, a)));
      if (current().items.some((_, i) => stops[i].every((v, j) => Math.abs(v - destination[j]) < 1)))
        return;
      goal = destination;
      let closest = 9;
      current().items.forEach((v, i) => {
        const d = Math.hypot(stops[i][0] - goal[0], stops[i][1] - goal[1]);
        if (d < closest) {
          index = i;
          closest = d;
        }
      });
      update();
    }
    const keys = {
      ArrowLeft: () => walk(-0.65, 0.65),
      ArrowRight: () => walk(0.65, -0.65),
      ArrowUp: () => (mode === 'work' ? setLayer(layer + 1) : walk(-0.65, -0.65)),
      ArrowDown: () => (mode === 'work' ? setLayer(layer - 1) : walk(0.65, 0.65)),
      Escape: () => {
        if (mode !== 'floor') leave();
      },
      ' ': () => {
        if (mode === 'floor') open();
      },
      r: () => {
        if (mode === 'floor' || mode === 'detail') spin.click();
      },
    };
    for (let i = 0; i < 9; i++)
      keys[i + 1] = () => (mode === 'work' ? toggle(i) : mode === 'floor' && select(i));
    hotkeys(keys);
    c.onpointerdown = (e) => {
      const [x, y] = point(e);
      if (mode === 'work') {
        const i = Math.floor((x - 34) / 96),
          j = Math.floor((y - 117) / 96);
        if (i >= 0 && j >= 0 && i < 3 && j < 3) toggle(j * 3 + i);
      } else if (mode === 'floor') {
        let near = 100;
        let selected = -1;
        current().items.forEach((v, i) => {
          const [a, b] = project(stops[i][0], 0.9, stops[i][1]),
            d = Math.hypot(a - x, b - y);
          if (d < near) {
            near = d;
            selected = i;
          }
        });
        if (selected === index) open();
        else if (selected !== -1) select(selected);
      }
    };
    // Orthographic projection with quarter-turn camera, painter's order and three lit faces.
    let ox = 440,
      oy = 284,
      k = 51;
    function view(x, z) {
      for (let i = 0; i < angle; i++) [x, z] = [-z, x];
      return [x, z];
    }
    function project(x, y, z) {
      [x, z] = view(x, z);
      return [ox + (x - z) * k, oy + (x + z) * k * 0.48 - y * k * 1.18];
    }
    function depth(x, z) {
      const [a, b] = view(x, z);
      return a + b;
    }
    function poly(points, col) {
      ctx.beginPath();
      points.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
      ctx.closePath();
      ctx.fillStyle = col;
      ctx.fill();
    }
    function box(x, y, z, w, h, d, col) {
      const corners = [
        [-1, -1],
        [1, -1],
        [1, 1],
        [-1, 1],
      ].map(([a, b]) => project(x + (a * w) / 2, y + h, z + (b * d) / 2));
      const top = corners.slice((4 - angle) % 4).concat(corners.slice(0, (4 - angle) % 4));
      const base = top.map(([a, b]) => [a, b + h * k * 1.18]);
      for (const i of [1, 2]) {
        const side = [top[i], top[i + 1], base[i + 1], base[i]];
        poly(side, col);
        poly(side, i === 1 ? '#11133470' : '#1113343b');
      }
      poly(top, col);
    }
    function model(bits, scale, y, x, z, col) {
      const blocks = [];
      for (let i = 0; i < 27; i++)
        if (bits & (1 << i)) blocks.push([(i % 3) - 1, Math.floor(i / 9), (Math.floor(i / 3) % 3) - 1]);
      blocks.sort((a, b) => depth(a[0], a[2]) - depth(b[0], b[2]) || a[1] - b[1]);
      for (const [a, b, d] of blocks)
        box(x + a * scale, y + b * scale, z + d * scale, scale * 0.96, scale * 0.96, scale * 0.96, col);
    }
    function cabinet(v, x, z, focus, large = false) {
      const g = v.g,
        r = g ? A.record(p, g.id) : null,
        col = v.color;
      box(x, 0, z, 1.62, 0.12, 1.62, focus ? gold : '#484469');
      box(x, 0.12, z, 1.41, 0.49, 1.41, '#6b638a');
      box(x, 0.6, z, 1.6, 0.12, 1.6, focus ? cream : '#c0b6dd');
      if (v.type === 'work') {
        const bits = s.pieces[v.i];
        model(bits || originals[v.i], 0.31, 0.72, x, z, bits ? col : '#8279a0');
      } else if (v.type === 'relic' && g.id === 'chess') {
        const grid = [];
        for (let i = 0; i < 64; i++)
          grid.push([x + ((i % 8) - 3.5) * 0.157, z + ((i >> 3) - 3.5) * 0.157, i]);
        grid.sort((a, b) => depth(a[0], a[1]) - depth(b[0], b[1]));
        for (const [a, b, i] of grid) {
          box(a, 0.72, b, 0.157, 0.035, 0.157, (i + (i >> 3)) % 2 ? '#595171' : cream);
          const piece = boards()[board]?.[i];
          if (piece && piece !== '.') {
            const white = piece === piece.toUpperCase(),
              h = 'pnbrqk'.indexOf(piece.toLowerCase()) * 0.023 + 0.077;
            box(a, 0.755, b, 0.088, h, 0.088, white ? '#fff8ce' : '#382d53');
            if (large) {
              const [px, py] = project(a, 0.76 + h, b);
              text(piece.toUpperCase(), px, py, 13, white ? ink : cream);
            }
          }
        }
      } else if (v.type === 'relic' && g.id === 'server') {
        if (server)
          for (let i = 0; i < server.regions; i++) {
            const a = x + ((i % 3) - 1) * 0.39,
              b = z + (Math.floor(i / 3) - 0.5) * 0.52,
              h = 0.19 + server.cpu * 0.028 + server.ram * 0.013;
            box(a, 0.72, b, 0.31, h, 0.41, '#4287a2');
            box(a, 0.72 + h, b, 0.28, 0.04, 0.38, mint);
          }
      } else if (v.type === 'relic' && g.id === 'dunes') {
        if (r.best) box(x, 0.91 + Math.sin(clock * 0.003) * 0.05, z, 0.29, 0.29, 0.29, gold);
        box(x, 0.72, z, 0.94, 0.92, 0.94, '#80f4ff36');
      } else if (v.type === 'cup' || v.type === 'star') {
        box(x, 0.72, z, 0.66, 0.12, 0.66, gold);
        box(x, 0.84, z, 0.21, 0.37, 0.21, gold);
        box(x, 1.21, z, 0.55, 0.16, 0.55, gold);
        box(x, 1.37, z, 0.76, 0.26, 0.76, v.type === 'star' ? col : gold);
        box(x, 0.72, z, 1.05, 1.12, 1.05, '#d9fbff30');
      } else {
        const progress = A.percent(p, g) / 100;
        box(x, 0.72, z, 0.86, 0.15 + progress * 0.85, 0.86, r.played ? col : '#797399');
        box(x, 0.87 + progress * 0.85, z, 0.63, 0.05, 0.63, r.won ? gold : cream);
      }
    }
    function floor() {
      if (current().name === 'Starlight') {
        for (let i = 0; i < 90; i++) {
          const a = clock * 0.00006 + i * 2.4;
          dot(
            440 + (90 + i * 4) * Math.cos(a),
            255 + (60 + i * 2.5) * Math.sin(a),
            1 + (i % 3),
            i % 3 ? gold : mint,
          );
        }
      }
      ox = 440;
      oy = 286;
      k = 50;
      for (let i = 0; i < 8; i++) {
        const t = i - 3.5;
        for (const [a, b] of [
          [t, -4.04],
          [-4.04, t],
        ]) {
          let x = a,
            z = b;
          for (let j = 0; j < angle; j++) [x, z] = [z, -x];
          const w = Math.abs(x) > 4 ? 0.15 : 1;
          box(x, 0, z, w, 1.42, w === 1 ? 0.15 : 1, '#534571');
          box(x, 1.42, z, w, 0.07, w === 1 ? 0.15 : 1, current().name === 'Starlight' ? gold : mint);
        }
      }
      for (let i = 0; i < 8; i++)
        for (let j = 0; j < 8; j++)
          box(i - 3.5, 0, j - 3.5, 0.99, 0.02, 0.99, (i + j) % 2 ? '#363453' : '#403d62');
      const objects = current().items.map((v, i) => ({ v, i, x: stops[i][0], z: stops[i][1] }));
      objects.push({ x: avatar[0], z: avatar[1] });
      objects.sort((a, b) => depth(a.x, a.z) - depth(b.x, b.z));
      for (const { x, z, v, i } of objects) {
        if (v) cabinet(v, x, z, i === index);
        else {
          box(x, 0, z, 0.32, 0.45, 0.32, mint);
          box(x, 0.45, z, 0.39, 0.35, 0.39, cream);
          box(x, 0.78, z, 0.48, 0.09, 0.48, pink);
        }
      }
      current().items.forEach((v, i) => {
        const [a, b] = project(stops[i][0], 0, stops[i][1]),
          t = v.name.length > 19 ? v.name.slice(0, 18) + '…' : v.name;
        const w = t.length * 10.8 + 24;
        const labelY = b < 200 ? 49 : b + 48;
        rect(a - w / 2, labelY - 15, w, 29, index === i ? gold : ink);
        text(t, a, labelY, 17, index === i ? ink : cream);
      });
      text(current().name.toUpperCase(), 23, 26, 22, mint, 'left');
      text('ROOM ' + (hall + 1) + ' / ' + halls.length, 858, 26, 19, cream, 'right');
    }
    function recordLabel(g, r) {
      return (
        'Best ' +
        fmt(r.best) +
        ' ' +
        (r.best === 1 && ['bytes', 'moves', 'sites'].includes(g.unit) ? g.unit.slice(0, -1) : g.unit)
      );
    }
    function detail() {
      const v = item(),
        g = v.g,
        r = A.record(p, g.id);
      ox = 240;

      k = v.type === 'relic' && g.id === 'chess' ? 132 : 98;
      oy = 365;
      cabinet(v, 0, 0, true, true);
      text(g.name, 440, 48, g.name.length > 27 ? 30 : 36, cream);
      rect(486, 105, 366, 360, '#24243f');
      const label = (t, y, col = cream) => text(t, 669, y, Math.min(23, 530 / t.length), col);
      label('№ ' + g.num + '  /  ' + g.type, 137, v.color);
      label(r.played ? recordLabel(g, r) : 'No play recorded', 188);
      label(r.won ? '★ ' + g.badge : '☆ ' + g.badge, 228, r.won ? gold : cream);
      label(Math.floor(r.ms / 60000) + ' min played', 268);
      if (v.type !== 'relic' && painting) ctx.drawImage(painting, 537, 300, 264, 132);
      else if (g.id === 'chess') {
        label(
          boards().length ? 'Win ' + (board + 1) + ' of ' + boards().length : 'No archived boards',
          347,
          mint,
        );
        label('Rotate to examine the pieces', 393);
      } else if (g.id === 'dunes') {
        label(
          r.grain ? 'First grain  ·  dune 1' : r.best ? 'First grain  ·  replica' : 'Empty glass case',
          347,
          gold,
        );
        label(
          r.grain
            ? 'Column ' + (r.grain[0] + 1) + '  /  height ' + r.grain[1]
            : r.best
              ? 'Location unrecorded'
              : 'Waiting for a scoop',
          393,
        );
      } else if (g.id === 'server') {
        label(
          server ? server.regions + ' regions  /  ' + server.sites + ' sites' : 'No server save',
          347,
          mint,
        );
        if (server) label('CPU ' + server.cpu + '  RAM ' + server.ram + '  SSD ' + server.disk, 393);
      }
    }
    function timeline() {
      ledger.replaceChildren();
      el(
        'h2',
        ledger,
        'Arcade history · ' + (page + 1) + ' / ' + Math.max(1, Math.ceil(events.length / 8)),
      );
      if (!events.length) el('p', ledger, 'Play your first game to begin the collection.');
      for (const { g, at, label } of events.slice(page * 8, page * 8 + 8)) {
        const row = el('div', ledger);
        el('span', row, at === undefined ? 'Undated' : new Date(at).toLocaleDateString());
        el('strong', row, label).style.color = label === 'Badge' ? gold : mint;
        el('span', row, g.name).style.color = g.color;
      }
    }
    function guideViews() {
      const counts = rays(s.drafts[s.work]),
        target = projections[s.work];
      guides.replaceChildren();
      for (const [j, name] of ['Above', 'Front', 'Side'].entries()) {
        const grid = el('div', guides);
        el('strong', grid, name);
        for (let i = j * 9; i < (j + 1) * 9; i++) {
          const cell = el('span', grid, counts[i] + '/' + target[i]);
          cell.style.background =
            counts[i] === target[i] ? '#19504f' : counts[i] > target[i] ? '#853b5c' : '#514d74';
        }
      }
    }
    function workshop() {
      text(s.work + 1 + '  /  ' + plans[s.work][0], 35, 36, 25, gold, 'left');
      text(['FLOOR', 'MIDDLE', 'TOP'][layer] + '   •   BACK', 177, 89, 19, mint);
      for (let j = 0; j < 9; j++) {
        const i = layer * 9 + j,
          x = 34 + (j % 3) * 96,
          y = 117 + Math.floor(j / 3) * 96;
        rect(x, y, 91, 91, tip === i ? gold : '#514d74');
        rect(x + 4, y + 4, 83, 83, s.drafts[s.work] & (1 << i) ? mint : '#292840');
        text(String(j + 1), x + 44, y + 46, 26, s.drafts[s.work] & (1 << i) ? ink : '#a4a1c2');
      }
      text('FRONT', 177, 433, 18, cream);
      angle = 0;
      ox = 579;
      oy = 340;
      k = 64;
      box(0, 0, 0, 3.16, 0.1, 3.16, '#6b6785');
      model(s.drafts[s.work], 1, 0.1, 0, 0, mint);
      text('LIVE MODEL', 580, 31, 22, mint);
      text('Current / required', 440, 486, 26, cream);
    }
    guide(
      'Select a display by tapping it or walking with arrows. Tap again or press Space to inspect. R rotates the room. The vault opens at one badge and Starlight at three. In the workshop use 1–9 or tap to toggle cubes. Up and down change layers. Above counts cubes in each vertical stack. Front counts back to front, side counts left to right with the back at the left. Green matches, pink means too many. Floating cubes are allowed. Escape returns to the gallery.',
    );
    update();
    loop((dt, t) => {
      if (mode === 'log') return;
      clock = t;
      avatar = avatar.map((a, i) => a + (goal[i] - a) * Math.min(1, dt * 10));
      rect(0, 0, 880, 520, ink);
      for (let j = 0; j < 95; j++)
        dot((j * 153) % 880, (j * j * 43) % 520, j % 4 === 0 ? 2 : 1, '#ceccff4c');
      if (mode === 'work') workshop();
      else if (mode === 'detail') detail();
      else floor();
    });
  }
  if (typeof module !== 'undefined')
    module.exports = { museum, plans, originals, projections, rays, solved, history, rooms };
  else root.Cabinets.games.museum = museum;
})(globalThis);
