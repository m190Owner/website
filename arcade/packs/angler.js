(function (root) {
  'use strict';
  // Fights advance in beats. Each fish has a repeating pattern of surges and turns.
  const waters = [
    ['Pier', 'Sprat', '01010200', '1111', 16, 16],
    ['Rushes', 'Perch', '02031010', '00111000', 19, 20],
    ['Cove', 'Mackerel', '0213200', '012210', 22, 22],
    ['Reef', 'Snapper', '0330021', '210012', 24, 26],
    ['Moor', 'Pike', '032103120', '0120120', 27, 28],
    ['Bar', 'Bonito', '1133031200', '00221122', 28, 30],
    ['Fjord', 'Cod', '312023311', '20121001', 30, 34],
    ['Channel', 'Tarpon', '0333012210', '02021012', 34, 36],
    ['Trench', 'Grouper', '1230133230', '12201020', 37, 46],
    ['Headland', 'Marlin', '23301331002', '00210212', 42, 52],
  ];
  const gear = ['Give line', 'Hold', 'Reel', 'Haul'],
    rods = ['Left', 'Middle', 'Right'];
  function start(k) {
    return { k, beat: 0, tension: 5, distance: waters[k][4], stamina: 8, status: '' };
  }
  function forecast(k, j) {
    const [, , surge, dir] = waters[k];
    return { pull: +surge[j % surge.length], lane: +dir[j % dir.length] };
  }
  function step(t, m) {
    if (t.status || !Number.isInteger(m) || m < 0 || m > 11) return null;
    const { k, beat } = t,
      g = m % 4,
      rod = Math.floor(m / 4),
      { pull, lane } = forecast(k, beat);
    if (g === 3 && t.stamina < 3) return null;
    const bend = Math.abs(rod - lane);
    const stamina = Math.min(8, t.stamina + [2, 1, 0, -3][g]);
    const tension = t.tension + pull + [-5, -3, -1, 1][g] + bend;
    const distance = t.distance + Math.floor(pull / 2) + [1, 0, -2, -5][g] + bend;
    let status = '';
    if (tension <= 0) status = 'Slack line';
    else if (tension >= 11) status = 'Line snapped';
    else if (distance <= 0) status = 'Landed';
    else if (beat + 1 >= waters[k][5]) status = 'Escaped';
    return { k, beat: beat + 1, tension, distance, stamina, status };
  }
  function replay(k, log) {
    let t = start(k);
    for (const m of log) t = step(t, m) || t;
    return t;
  }
  function route(t) {
    let todo = [{ t, log: [] }];
    while (todo.length) {
      const pool = new Map();
      for (const o of todo) {
        const lane = forecast(o.t.k, o.t.beat).lane;
        for (let g = 3; g >= 0; g--) {
          const m = lane * 4 + g,
            v = step(o.t, m);
          if (!v) continue;
          if (v.status === 'Landed') return [...o.log, m];
          if (v.status) continue;
          const key = v.tension * 10 + v.stamina;
          if (!pool.has(key) || pool.get(key).t.distance > v.distance)
            pool.set(key, { t: v, log: [...o.log, m] });
        }
      }
      todo = [...pool.values()];
    }
  }
  function angler(u) {
    const { s, canvas, metrics, score, button, guide, hotkeys, loop, say } = u;
    const { ctx, point, c, text, line, dot, rect } = canvas(
      'Fishing pool. Choose a rod lane and a reel action. The tension gauge must stay between one and ten.',
      720,
      520,
    );
    const ink = '#0d2035',
      snow = '#f4f3d5',
      mint = '#71f9c4',
      gold = '#ffcf65',
      rose = '#ff849b';
    let t, rod, effort, live, elapsed, phase, tip;
    const i = () => s.page + (s.timed ? 10 : 0),
      log = () => s.logs[i()],
      pool = () => waters[s.page];
    const rate = () => 1.8 - 0.08 * s.page;
    function fish(x, y, col, flip, size) {
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(flip * size, size);
      const tail = Math.sin(phase * 6) * 5;
      for (let h = -17; h <= 17; h++) line(-54 + Math.abs(h) * 0.35, h + tail, -31, h * 0.25, col, 2);
      for (let h = -18; h <= 18; h++) {
        const w = Math.sqrt(1 - (h / 19) ** 2) * 42;
        rect(-w, h, 2 * w, 2, h >= 10 ? snow : col);
      }
      for (let j = 0; j < 3; j++) line(-18 + j * 11, -15, -22 + j * 11, 3, '#1a31444f', 5);
      dot(25, -4, 7, snow);
      dot(27, -4, 4, ink);
      line(30, 6, 39, 4, ink, 2);
      if (s.page === 9) line(30, -1, 84, -5, col, 4);
      ctx.restore();
    }
    function draw() {
      const [name, type, , , startDist, max] = pool();
      const gradient = ctx.createLinearGradient(0, 45, 0, 305);
      gradient.addColorStop(0, ['#52b3b4', '#577ab5', '#489783'][s.page % 3]);
      gradient.addColorStop(1, '#14395b');
      rect(0, 0, 720, 520, ink);
      rect(0, 50, 720, 228, gradient);
      for (let j = 0; j < 44; j++) {
        const a = (j * 79) % 720,
          b = 56 + ((j * 23 + 224 - ((phase * 11) % 224)) % 224);
        dot(a, b, 2 + (j % 4), '#fff5cb41');
      }
      text(name + ' / ' + type, 15, 25, 24, snow, 'left');
      text(
        t.status || (live ? 'Running' : s.timed ? 'Timed' : 'Step play'),
        705,
        25,
        23,
        t.status ? gold : mint,
        'right',
      );
      for (let j = 0; j < 4; j++) {
        const { pull, lane } = forecast(s.page, t.beat + j),
          x = 10 + 176 * j;
        rect(x, 59, 168, 39, j ? '#15374f' : gold);
        text(['L', 'M', 'R'][lane] + '  Pull ' + pull, x + 84, 78, 22, j ? snow : ink);
      }
      const current = forecast(s.page, t.beat),
        x = 134 + current.lane * 226 + 9 * Math.sin(phase * 2),
        y = 220 - 95 * Math.min(1, Math.max(0, t.distance / startDist)) + 5 * Math.cos(phase);
      const a = 134 + 226 * rod;
      for (let j = 0; j < 3; j++) {
        const x = 134 + 226 * j;
        line(x, 108, x, 237, '#fff6d830', 2);
        rect(x - 101, 233, 202, 40, j === rod ? gold : '#0b213c');
        text(rods[j], x, 253, 23, j === rod ? ink : snow);
      }
      if (!t.status || t.status === 'Landed') {
        const midX = (x + a - 65) / 2,
          midY = (y + 222) / 2 + Math.max(0, 8 - t.tension) * 4;
        line(x, y, midX, midY, snow, 2);
        line(midX, midY, a - 65, 222, snow, 2);
      }
      line(a - 83, 273, a - 65, 222, ink, 10);
      line(a - 83, 273, a - 65, 222, '#d5884b', 6);
      fish(
        x,
        y,
        [gold, '#99ffcf', rose, '#a2d7ff'][s.page % 4],
        x > 370 ? -1 : 1,
        0.92 + s.page * 0.042,
      );
      const peek = step(t, 4 * rod + effort);
      text('Tension', 14, 305, 21, snow, 'left');
      for (let j = 0; j < 12; j++) {
        const p = 139 + j * 48;
        rect(p, 286, 44, 39, j === 0 || j === 11 ? rose : j === t.tension ? gold : '#30516b');
        text(j, p + 22, 306, 22, j === t.tension || j === 0 || j === 11 ? ink : snow);
        if (peek && Math.max(0, Math.min(11, peek.tension)) === j) rect(p, 327, 44, 5, mint);
      }
      gear.forEach((v, j) => {
        const action = step(t, rod * 4 + j),
          p = j * 178 + 6;
        const col = effort === j ? gold : '#2e4762';
        rect(p, 348, 172, 87, col);
        text(j + 1 + ' ' + v, p + 86, 373, 22, j === effort ? ink : snow);
        const warn = action?.status && action.status !== 'Landed';
        text(
          action
            ? warn
              ? action.tension <= 0
                ? 'Slack'
                : action.tension > 10
                  ? 'Snap'
                  : 'Lost'
              : Math.max(0, action.distance) + 'm  T' + action.tension
            : t.status
              ? '—'
              : 'Rest',
          p + 86,
          409,
          22,
          j === effort ? ink : warn ? rose : mint,
        );
      });
      rect(6, 448, 708, 6, '#174259');
      rect(6, 448, 708 * (1 - elapsed / rate()), 6, live ? gold : mint);
      text(
        t.status
          ? t.status === 'Landed'
            ? 'Landed in ' + t.beat + ' beats'
            : t.status
          : live
            ? 'CHANGE THE NEXT MOVE'
            : s.timed
              ? 'PRESS START TO FISH'
              : 'CHOOSE, THEN COMMIT',
        360,
        488,
        24,
        snow,
      );
    }
    function update(msg, action = 0) {
      const landed = t.status === 'Landed',
        k = i();
      if (landed) s.best[k] = Math.min(s.best[k] || Infinity, t.beat);
      metrics(
        ['Water', s.page + 1 + '/10'],
        ['Line', Math.max(0, t.distance) + 'm'],
        ['Grip', t.stamina + '/8'],
        ['Beat', t.beat + '/' + pool()[5]],
      );
      mode.textContent = s.timed ? 'Switch to steps' : 'Switch to timed';
      go.textContent = s.timed ? (live ? 'Pause' : 'Start') : 'Commit';
      go.disabled = !!t.status || (!s.timed && !step(t, rod * 4 + effort));
      help.disabled = live || !!t.status;
      const b = s.best[k];
      say(
        msg ||
          (landed
            ? 'Released the ' + pool()[1] + '. Best catch here took ' + b + ' beats.'
            : t.status
              ? t.status + '. Undo a beat or try again.'
              : (b ? 'Best ' + b + ' beats. ' : '') +
                (forecast(s.page, t.beat).lane === rod
                  ? 'Rod lined up. '
                  : 'Move your rod to the fish. ') +
                (s.timed
                  ? 'Choose your next move before the bar empties.'
                  : 'Cards show line left and tension after the move.')),
      );
      score(waters.filter((_, j) => s.best[j] || s.best[j + 10]).length, action);
      draw();
    }
    function load() {
      live = false;
      elapsed = 0;
      phase = 0;
      tip = [];
      t = replay(s.page, log());
      rod = 1;
      effort = 2;
      update();
    }
    function act() {
      if (t.status) return;
      let m = rod * 4 + effort,
        v = step(t, m);
      if (!v) {
        if (!live) return update('Haul needs three grip. Coast by giving line or holding.');
        effort = 1;
        m = rod * 4 + effort;
        v = step(t, m);
      }
      if (!v) return;
      t = v;
      log().push(m);
      tip = tip[0] === m ? tip.slice(1) : [];
      if (t.status) {
        live = false;
        elapsed = 0;
      }
      if (t.stamina < 3 && effort === 3) effort = 2;
      update('', 1);
    }
    function play() {
      if (!s.timed) return act();
      if (t.status) return;
      live = !live;
      update();
    }
    function coach() {
      if (live || t.status) return;
      if (!tip.length) tip = route(t) || [];
      if (!tip.length) return say('No safe landing found from here. Try undoing a beat.');
      const v = tip[0];
      say(
        'Try ' +
          rods[v >> 2] +
          ' and ' +
          gear[v % 4] +
          '. That leaves a route of ' +
          tip.length +
          ' beats including this move.',
      );
    }
    function choose(r, m) {
      if (t.status) return;
      rod = r;
      effort = m;
      update(!step(t, rod * 4 + effort) ? 'Haul needs three grip. Timed play falls back to Hold.' : '');
    }
    const page = (d) => () => {
      s.page = (s.page + d + 10) % 10;
      load();
    };
    const back = () => {
        log().pop();
        load();
      },
      reset = () => {
        s.logs[i()] = [];
        load();
      },
      switchMode = () => {
        s.timed = !s.timed;
        load();
      };
    const go = button('Commit', play),
      help = button('Guide', coach),
      mode = button('', switchMode);
    button('Undo', back);
    button('Recast', reset);
    button('Previous', page(-1));
    button('Next fish', page(1));
    hotkeys({
      a: () => choose(0, effort),
      s: () => choose(1, effort),
      d: () => choose(2, effort),
      1: () => choose(rod, 0),
      2: () => choose(rod, 1),
      3: () => choose(rod, 2),
      4: () => choose(rod, 3),
      x: play,
      h: coach,
      z: back,
      m: switchMode,
      n: page(1),
      p: page(-1),
    });
    c.onpointerdown = (e) => {
      const [x, y] = point(e);
      if (y >= 100 && y < 280) choose(Math.min(2, Math.floor(x / 240)), effort);
      else if (y >= 344 && y <= 441) choose(rod, Math.min(3, Math.floor(x / 179)));
      else if (y >= 452) play();
    };
    document.addEventListener('visibilitychange', () => {
      if (document.hidden && live) play();
    });
    loop((dt) => {
      phase += dt;
      if (live) {
        elapsed += dt;
        if (elapsed >= rate()) {
          elapsed -= rate();
          act();
        }
      }
      draw();
    });
    guide(
      'Bring the line to zero metres with tension between 1 and 10. The gold forecast is next. Tap a lane or use A/S/D to follow the fish. Each lane of error adds one tension and one metre. Choose 1–4 then X. Haul spends three grip. Give line restores two, Hold restores one. M toggles timed play. X starts or pauses it. H hints, Z rewinds, N/P change fish.',
    );
    load();
  }
  if (typeof module !== 'undefined')
    module.exports = { angler, waters, step, forecast, start, replay, route };
  else root.Cabinets.games.angler = angler;
})(globalThis);
