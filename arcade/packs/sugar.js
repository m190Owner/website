(function (root) {
  'use strict';
  // Nine sockets on even rows, eight on odd ones. The rail reflects the center of the shot.
  const pitch = 50,
    height = (pitch * Math.sqrt(3)) / 2,
    roof = 62,
    gun = 557;
  const spots = Array.from({ length: 90 }, (_, i) => ({
    x: 50 + (i % 9) * pitch + (Math.floor(i / 9) % 2) * 25,
    y: roof + height * Math.floor(i / 9),
  }));
  const inPlay = (i) => i >= 0 && i < 90 && spots[i].x <= 450;
  const neighbors = spots.map(({ x, y }, i) =>
    spots.flatMap((p, j) => (inPlay(i) && inPlay(j) && Math.hypot(x - p.x, y - p.y) < 51 ? [j] : [])),
  );
  const palette = ['', '#ff6884', '#6cdcf9', '#ffcb59', '#ac89ff', '#8aefa4'];
  function flood(board, start, match) {
    const seen = new Set(start);
    for (const i of seen)
      for (const j of neighbors[i]) if (board[j] && (!match || board[i] === board[j])) seen.add(j);
    return Array.from(seen);
  }
  function floating(board) {
    const fixed = new Set(
      flood(
        board,
        board.slice(0, 9).flatMap((v, i) => (v ? [i] : [])),
        false,
      ),
    );
    return board.flatMap((v, i) => (v && !fixed.has(i) ? [i] : []));
  }
  // Find the first contact on each straight section analytically. Snap to a
  // neighboring socket on the exposed face, or to an open ceiling socket.
  function trace(board, angle) {
    let dx = Math.sin((angle * Math.PI) / 180),
      dy = -Math.cos((angle * Math.PI) / 180),
      x = 250,
      y = gun;
    const path = [[x, y]];
    for (let bounce = 0; bounce < 6; bounce++) {
      const wall = dx ? (dx > 0 ? 450 - x : 50 - x) / dx : Infinity;
      let distance = (roof - y) / dy,
        hit = -1;
      for (let i = 0; i < board.length; i++)
        if (board[i]) {
          const a = spots[i].x - x,
            b = spots[i].y - y,
            t = a * dx + b * dy,
            cross = a * dy - b * dx;
          if (t < 0 || Math.abs(cross) > 46) continue;
          const enter = t - Math.sqrt(46 * 46 - cross * cross);
          if (enter < distance) {
            distance = Math.max(0, enter);
            hit = i;
          }
        }
      const bank = wall < distance,
        d = bank ? wall : distance;
      x += d * dx;
      y += d * dy;
      path.push([x, y]);
      if (bank) {
        dx = -dx;
        continue;
      }
      let at = -1,
        near = 51;
      for (const i of hit < 0 ? [0, 1, 2, 3, 4, 5, 6, 7, 8] : neighbors[hit]) {
        if (board[i]) continue;
        const d = Math.hypot(x - spots[i].x, y - spots[i].y);
        if (d < near) {
          near = d;
          at = i;
        }
      }
      return { at, path };
    }
    return { at: -1, path };
  }
  function drop(board, at, color) {
    if (!inPlay(at) || board[at]) return null;
    const next = board.slice();
    next[at] = color;
    let burst = flood(next, [at], true),
      fall = [];
    if (burst.length >= 3) {
      for (const j of burst) next[j] = 0;
      fall = floating(next);
      for (const j of fall) next[j] = 0;
    } else burst = [];
    return { board: next, burst, fall };
  }
  function level([name, layout, queue, par]) {
    const board = Array(90).fill(0);
    layout.split('/').forEach((row, r) => Array.from(row, (d, i) => (board[r * 9 + i] = Number(d))));
    return { name, board, queue: Array.from(queue, Number), par };
  }
  const start = (stage) => ({ board: stage.board, queue: stage.queue, status: '', shots: 0, fallen: 0 });
  function fire(r, code) {
    if (r.status || !Number.isInteger(code) || code < 0 || code > 241) return null;
    const swap = code >= 121,
      angle = (code % 121) - 60;
    if (swap && r.queue.length < 2) return null;
    const { at, path } = trace(r.board, angle);
    const queue = r.queue.slice(),
      [color] = queue.splice(+swap, 1);
    const result = drop(r.board, at, color);
    if (!result)
      return { ...r, shots: r.shots + 1, status: 'Full', path, color, at, fall: [], burst: [], queue };
    const { board, burst, fall } = result;
    const status = !board.some(Boolean) ? 'Clear' : !queue.length ? 'Empty' : '';
    return {
      board,
      burst,
      fall,
      path,
      color,
      at,
      queue,
      status,
      shots: r.shots + 1,
      fallen: r.fallen + fall.length,
    };
  }
  function replay(stage, log) {
    let r = start(stage);
    for (const code of log) r = fire(r, code) || r;
    return r;
  }
  function stars(stage, r) {
    return r.status !== 'Clear' ? 0 : r.shots <= stage.par ? 3 : r.shots <= stage.par + 2 ? 2 : 1;
  }
  const trays = [
    ['Sherbet', '000111000/00011000/000020000/00033000', '1223', 1],
    ['Twin drops', '011000220/01000020/022000110/03300330', '32122132', 2],
    ['Side pockets', '330111022/30011002/100020001/21000012/220000022', '123212321131', 3],
    ['The awning', '110220330/10020030/110220330/04044040/002223300/00111100', '413243121343', 3],
    ['Lemon pie', '011333110/02200220/002202200/00333000', '32121323312', 4],
    ['Bonbon bay', '110033044/11033044/150020054/01122110/001441100/00222200', '35412534151233', 4],
    [
      'Candy rain',
      '220110330/20011003/520040035/50044005/330030011/10033002/110000022',
      '2514321432514312',
      4,
    ],
    ['Punch bowl', '122444331/13000021/013000210/01233210/001111100', '212434213132', 5],
    ['Raspberry', '112233441/12233441/011222110/00444400/000330000', '342134221134', 8],
    [
      'Nougat',
      '555111555/44222244/013443310/01500510/022000220/00300300/003303300',
      '1234513241532415',
      10,
    ],
    [
      'Rock candy',
      '112334455/12255441/015331250/05244250/003113300/00322300/004404400/00055000',
      '13423514253152413',
      10,
    ],
    [
      'Peppermint',
      '123412341/11223344/011223340/00123440/000112200/00044000',
      '143232141342334111223314',
      16,
    ],
  ].map(level);
  function choices(r) {
    const sockets = new Map();
    for (let a = -60; a <= 60; a++) {
      const t = trace(r.board, a);
      if (t.at < 0) continue;
      const key = t.at;
      // Prefer a line with some room for error when several angles reach one spot.
      if (!sockets.has(key)) sockets.set(key, []);
      sockets.get(key).push(a + 60);
    }
    const out = [];
    for (const angles of sockets.values()) {
      let best = 0,
        code = 0;
      for (let i = 0; i < angles.length;) {
        let j = i + 1;
        while (j < angles.length && angles[j] === angles[j - 1] + 1) j++;
        if (j - i > best) {
          best = j - i;
          code = angles[(i + j - 1) >> 1];
        }
        i = j;
      }
      out.push(code);
      if (r.queue.length > 1 && r.queue[0] !== r.queue[1]) out.push(code + 121);
    }
    return out;
  }
  const removed = (n) => n.burst.length + n.fall.length;
  function advice(r) {
    if (r.status) return;
    let best = -Infinity,
      choice = null;
    for (const code of choices(r)) {
      const n = fire(r, code);
      let value = removed(n);
      if (n.status === 'Clear') value += 100;
      else if (!n.status) {
        let second = 0;
        for (const shot of choices(n)) {
          const after = fire(n, shot);
          second = Math.max(second, removed(after) + (after.status === 'Clear' ? 60 : 0));
        }
        value += second * 0.85;
      }
      if (value > best) {
        best = value;
        choice = code;
      }
    }
    return choice;
  }
  function sugar(u) {
    const { canvas, metrics, score, guide, button, hotkeys, say, s, loop } = u;
    const { ctx, c, point, rect, text, line, dot } = canvas(
      'Sweet shop. Slide to aim and press Shoot to launch. Shapes and colors identify flavors.',
      500,
      672,
    );
    const ink = '#191833',
      cream = '#fff4dc',
      aqua = '#8ae9ed',
      muted = '#675680';
    let stage,
      r,
      log,
      angle = 0,
      swap = false,
      preview,
      clock = 0,
      flight = null,
      watch = null,
      drag = null;
    function candy(x, y, color, size = 22) {
      if (!color) return;
      dot(x, y + 2, size + 1, ink);
      dot(x, y, size, palette[color]);
      dot(x - size * 0.38, y - size * 0.52, size * 0.19, '#ffffffb3');
      const t = size * 0.38;
      ctx.lineCap = 'round';
      if (color === 1) dot(x, y, t, ink);
      if (color === 2) rect(x - t, y - t, t * 2, t * 2, ink);
      if (color === 3)
        for (const sign of [-1, 1]) line(x - t, y + t * sign, x + t, y - t * sign, ink, t * 0.56);
      if (color === 4) {
        line(x - t, y + t, x, y - t, ink, t * 0.56);
        line(x, y - t, x + t, y + t, ink, t * 0.56);
        line(x + t, y + t, x - t, y + t, ink, t * 0.56);
      }
      if (color === 5)
        for (const j of [-1, 1]) line(x + j * t * 0.6, y - t, x + j * t * 0.6, y + t, ink, t * 0.55);
    }
    function path(points, dist) {
      for (let i = 1; i < points.length; i++) {
        const [x, y] = points[i - 1],
          [u, v] = points[i],
          d = Math.hypot(u - x, v - y);
        if (dist < d) return [x + ((u - x) * dist) / d, y + ((v - y) * dist) / d];
        dist -= d;
      }
      return points.at(-1);
    }
    const length = (points) =>
      points.slice(1).reduce((v, [x, y], i) => v + Math.hypot(x - points[i][0], y - points[i][1]), 0);
    function draw() {
      rect(0, 0, 500, 672, ink);
      for (let i = 0; i < 18; i++) rect(25 + i * 25, 38, 25, 548, i % 2 ? '#322749' : '#372b50');
      for (let i = 0; i < 10; i++) {
        rect(25 + 45 * i, 32, 45, 8, i % 2 ? '#ff7b95' : cream);
        for (let j = 0; j < 5; j++) dot(50 + 100 * j, 70 + i * 52, 2, muted);
      }
      for (let x of [16, 484]) {
        rect(x - 5, 38, 10, 551, muted);
        rect(x - 2, 38, 4, 551, aqua);
      }
      text(stage.name.toUpperCase(), 16, 17, 20, cream, 'left');
      text(
        (watch ? 'REPLAY  ' : 'PAR ' + stage.par + '  ') +
          (s.best[s.page].length ? '★'.repeat(grades[s.page]) : ''),
        483,
        17,
        18,
        '#ffcf66',
        'right',
      );
      const post = flight && clock > flight.travel;
      const board = post ? flight.n.board : r.board;
      for (const [i, color] of board.entries()) {
        if (!color) continue;
        const { x, y } = spots[i];
        if (preview && !flight && preview.fall.includes(i)) dot(x, y, 25, aqua);
        candy(x, y, color);
      }
      rect(0, 592, 500, 80, ink);
      if (flight) {
        if (!post) candy(...path(flight.n.path, clock * 1100), flight.n.color);
        else {
          const t = (clock - flight.travel) / 0.38;
          for (const i of flight.n.burst) {
            const { x, y } = spots[i];
            for (let j = 0; j < 6; j++)
              dot(
                x + 41 * t * Math.sin(j * 1.047),
                y + 41 * t * Math.cos(j * 1.047),
                Math.max(0, (1 - t) * 7),
                palette[flight.n.color],
              );
          }
          for (const i of flight.n.fall) {
            const { x, y } = spots[i],
              yy = y + t * t * 400;
            if (yy < 576) candy(x, yy, r.board[i], 22 * (1 - t * 0.6));
          }
        }
      } else if (preview) {
        for (let i = 28; i < length(preview.path); i += 16)
          dot(...path(preview.path, i), 3, palette[preview.color]);
        if (preview.at >= 0) {
          const { x, y } = spots[preview.at];
          ctx.save();
          ctx.globalAlpha = 0.64;
          candy(x, y, preview.color);
          ctx.restore();
          dot(x, y, 4, cream);
        }
        dot(250, gun, 30, muted);
        candy(250, gun, preview.color);
        text((angle > 0 ? '+' : '') + angle + '°', 49, 556, 23, cream, 'left');
        text(
          preview.at < 0 ? 'FULL' : '↓ ' + preview.fall.length,
          452,
          556,
          21,
          preview.at < 0 ? palette[1] : aqua,
          'right',
        );
      } else if (r.status) {
        text(
          r.status === 'Clear' ? 'TRAY CLEAR' : r.status === 'Full' ? 'NO ROOM' : 'OUT OF SWEETS',
          250,
          558,
          27,
          cream,
        );
      }
      const queue = post ? flight.n.queue : r.queue;
      text('NEXT', 17, 614, 17, aqua, 'left');
      const next = queue.slice(1);
      if (!post && swap && next.length) next[0] = queue[0];
      next.slice(0, 7).forEach((v, i) => candy(27 + 42 * i, 646, v, 17));
      if (next.length > 7) text('+' + (next.length - 7), 322, 646, 17, cream);
      rect(352, 599, 138, 64, preview && preview.at >= 0 && !flight ? palette[preview.color] : muted);
      text(watch ? 'STOP' : r.status ? 'RETRY' : 'SHOOT', 421, 632, 25, ink);
    }
    const grades = trays.map((t, i) => stars(t, replay(t, s.best[i])));
    const total = () => grades.reduce((a, b) => a + b, 0);
    const code = () => angle + 60 + 121 * Number(swap);
    function refresh(msg = '', act = 0) {
      preview = fire(r, code());
      metrics(
        ['Tray', s.page + 1 + '/12'],
        ['Shots', r.shots + '/' + stage.par],
        ['Left', r.queue.length],
        ['Stars', total() + '/36'],
      );
      for (const b of [left, right, launch, tip]) b.disabled = !!(r.status || flight || watch);
      flip.disabled = !!(r.status || flight || watch || r.queue.length < 2);
      flip.textContent = swap ? 'Swap back' : 'Swap';
      undo.disabled = (!log.length && !flight) || !!watch;
      record.disabled = !grades[s.page];
      record.textContent = watch ? 'Stop replay' : 'Best replay';
      say(
        msg ||
          (watch
            ? 'Playing your best line. Stop to return to your own shots.'
            : r.status === 'Clear'
              ? 'Cleared in ' +
                r.shots +
                ' shots with ' +
                r.fallen +
                ' dropped. ' +
                stars(stage, r) +
                '/3 stars!'
              : r.status
                ? 'Undo a shot or retry this tray.'
                : preview.at < 0
                  ? 'No room here. Try another angle.'
                  : preview.burst.length
                    ? 'Pop ' +
                      preview.burst.length +
                      ' and drop ' +
                      preview.fall.length +
                      ' from the ceiling.'
                    : s.page === 0
                      ? 'Aim just to one side of the yellow center to reach red.'
                      : 'Join three of one flavor. A shot here sets up a later match.'),
      );
      if (!watch) score(total(), act);
      draw();
    }
    function load() {
      stage = trays[s.page];
      log = s.logs[s.page];
      angle = 0;
      swap = false;
      flight = watch = null;
      r = replay(stage, log);
      refresh();
    }
    function aim(a, exchange = swap, msg = '') {
      if (flight || watch || r.status) return;
      angle = Math.max(-60, Math.min(60, Math.round(a)));
      swap = exchange && r.queue.length > 1;
      refresh(msg);
    }
    function shoot() {
      if (flight || !preview || preview.at < 0) return;
      clock = 0;
      flight = { n: preview, travel: length(preview.path) / 1100, code: code() };
      refresh('In flight…');
    }
    function play() {
      if (watch) {
        load();
        return;
      }
      if (!grades[s.page]) return;
      flight = null;
      swap = false;
      watch = s.best[s.page];
      r = start(stage);
      refresh();
    }
    function auto() {
      if (!watch || r.status) return;
      const c = watch[r.shots];
      if (c === undefined) {
        load();
        return;
      }
      angle = (c % 121) - 60;
      swap = c >= 121;
      refresh();
      shoot();
    }
    function retry() {
      s.logs[s.page] = [];
      load();
    }
    function visit(d) {
      s.page = (s.page + d + trays.length) % trays.length;
      load();
    }
    function hint() {
      if (!flight && !r.status && !watch) {
        const c = advice(r);
        if (c == null) {
          say('No opening left. Undo a shot.');
          return;
        }
        aim(
          (c % 121) - 60,
          c >= 121,
          'Looking two shots ahead. ' + (c >= 121 ? 'Swap set. ' : '') + 'Try this angle or adjust it.',
        );
      }
    }
    const left = button('−1°', () => aim(angle - 1)),
      right = button('+1°', () => aim(angle + 1)),
      flip = button('Swap', () => aim(angle, !swap)),
      launch = button('Shoot', shoot),
      tip = button('Scout', hint),
      undo = button('Undo', () => {
        if (!flight) log.pop();
        load();
      }),
      record = button('Best replay', play);
    button('Retry', retry);
    button('Previous', () => visit(-1));
    button('Next', () => visit(1));
    function pointAt(x, y) {
      if (y < gun) aim((Math.atan2(x - 250, gun - y) * 180) / Math.PI);
    }
    c.onpointerdown = (e) => {
      const [x, y] = point(e);
      if (y >= 592) {
        if (x >= 352) {
          if (watch) load();
          else if (r.status) retry();
          else shoot();
        } else flip.click();
        return;
      }
      drag = e.pointerId;
      c.setPointerCapture?.(drag);
      pointAt(x, y);
    };
    c.onpointermove = (e) => {
      if (drag === e.pointerId) pointAt(...point(e));
    };
    c.onpointerup =
      c.onpointercancel =
      c.onlostpointercapture =
        () => {
          drag = null;
        };
    hotkeys({
      a: () => aim(angle - 6),
      d: () => aim(angle + 6),
      ArrowLeft: () => left.click(),
      ArrowRight: () => right.click(),
      x: () => flip.click(),
      f: () => launch.click(),
      ' ': () => launch.click(),
      h: hint,
      u: () => undo.click(),
      b: play,
      r: retry,
      n: () => visit(1),
      p: () => visit(-1),
    });
    guide(
      'Aim by dragging or use A/D and the arrows. F shoots. Touch the queue or press X to swap the first two sweets. Matching three or more pops the whole group. Anything cut off from the striped ceiling drops too. Bank off the rails for tricky corners. H scouts two shots ahead. U cancels a shot or undoes it. Clear at par for three stars or within two extra shots for two. B replays your best line. P/N change trays.',
    );
    load();
    loop((dt) => {
      if (!flight) {
        if (watch && !r.status) auto();
        return;
      }
      clock += dt;
      if (clock < flight.travel + 0.38) {
        draw();
        return;
      }
      r = flight.n;
      if (!watch) {
        log.push(flight.code);
        const old = s.best[s.page];
        if (r.status === 'Clear' && (!grades[s.page] || old.length > log.length)) {
          s.best[s.page] = log.slice();
          grades[s.page] = stars(stage, r);
        }
      }
      flight = null;
      swap = false;
      refresh(watch && r.status ? 'Best replay finished. Stop replay to return.' : '', 1);
    });
  }
  if (typeof module !== 'undefined')
    module.exports = {
      sugar,
      trays,
      trace,
      spots,
      neighbors,
      drop,
      fire,
      replay,
      stars,
      start,
      advice,
      floating,
    };
  else root.Cabinets.games.sugar = sugar;
})(globalThis);
