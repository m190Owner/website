(function (root) {
  'use strict';
  // Heights increase upward. One unit is a tile. A full hop lasts one second
  // at equal height. Landing on a spring doubles vertical impulse.
  const rows = [
    ['Driveway', '0..0..0..0', '...*..*...'],
    ['Porches', '0.1.2.11.2..1', '..*....*.*...'],
    ['Spring day', '0..s..4..4.3.2', '...*..*..*....'],
    ['Pier', '0..1..i..11.1..1', '...*..*.....*...'],
    ['Market', '0.1.0b.1..2..s...4', '..*....*.....*...*'],
    ['Canopy', '0..s.1.4..s.2..4.5', '...*...*..*....*..'],
    ['Rooftops', '0..1.0i...0.11..2..1', '...*..*...*.....*...'],
    ['Mix tape', '0..s..4.b.1..s.2.4..4', '...*....*....*...*...'],
    ['Slipway', '0.0.i..00.i..0.0.0..0', '..*.*.....*......*...'],
    ['Freight', '0..s..1.3.4..b.1.0s...4', '...*....*....*....*...*'],
    ['Fire escape', '0..1..s..34..i..1.0s.1..4', '...*..*...*..*.....*....*'],
    ['Cloud nine', '0..s..4..b.01..i..s..2.4.2.3', '...*..*..*.....*..*....*....'],
  ];
  const start = () => ({ x: 0, v: 0, stars: 0, step: 0, fail: false });
  function stage([name, str, flags]) {
    const tiles = Array.from(str, (c, x) => ({
      x,
      h: c === '.' ? -1 : 'sib'.includes(c) ? 0 : +c,
      type: c,
      star: flags[x] === '*',
    }));
    return { name, tiles, end: str.length - 1, goal: tiles.filter((p) => p.star).length };
  }
  function hop(f, r, key) {
    if (r.fail || r.x === f.end || r.step >= 24 || !Number.isInteger(key) || key < 0 || key > 4)
      return null;
    const pad = f.tiles[r.x],
      impulse = pad.type === 's' ? 10 : 5;
    const carry = pad.type === 'b' ? 0 : r.v * (pad.type === 'i' ? 0.78 : 0.36);
    const v = Math.max(0.8, Math.min(4.6, carry + 2 + (key - 2) * 0.85));
    let target = null,
      duration = 0;
    for (const tile of f.tiles) {
      if (tile.h < 0 || tile.x <= r.x) continue;
      const disc = impulse ** 2 - 20 * (tile.h - pad.h);
      if (disc < 0) continue;
      const t = (impulse + Math.sqrt(disc)) / 10;
      if (Math.abs(r.x + v * t - tile.x) <= 0.55 && (!target || t < duration)) {
        target = tile;
        duration = t;
      }
    }
    return {
      x: target?.x ?? r.x,
      v,
      step: r.step + 1,
      stars: r.stars + Number(!!target?.star),
      fail: !target,
      impulse,
      duration: target ? duration : (impulse + Math.sqrt(impulse ** 2 + 20 * (pad.h + 2))) / 10,
    };
  }
  function replay(f, log) {
    let a = start();
    for (const k of log) {
      const b = hop(f, a, k);
      if (!b) break;
      a = b;
    }
    return a;
  }
  const parks = rows.map(stage);
  function medals(f, a) {
    if (a.fail || a.x !== f.end) return 0;
    return 1 + Number(a.stars >= Math.ceil(f.goal * 0.6)) + Number(a.stars === f.goal);
  }
  function pogo(u) {
    const { s, canvas, button, guide, score, say, loop, hotkeys, metrics } = u;
    const { c, rect, line, ctx, point, dot, text } = canvas('Pogo stick skyline', 840, 468);
    const ink = '#181638',
      pink = '#ff779b',
      gold = '#ffdb72',
      blue = '#77e0ff',
      mint = '#76efbc',
      white = '#fff4de';
    let f,
      a,
      flight = null,
      aim = 2,
      live = false,
      clock = 0,
      film = -1;
    const log = () => s.logs[s.page],
      best = () => s.best[s.page];
    const over = () => a.fail || a.x === f.end || a.step >= 24;
    const height = (x) => f.tiles[x].h;
    function arc(r, b, t) {
      const time = t * b.duration;
      return [r.x + b.v * time, height(r.x) + b.impulse * time - 5 * time * time];
    }
    const material = (t) => (t === 'b' ? 'Brake' : t === 'i' ? 'Ice' : t === 's' ? 'Spring' : 'Stone');
    function draw() {
      let x = a.x,
        h = height(a.x),
        lean = 0;
      if (flight) {
        const { from, to, t } = flight;
        [x, h] = arc(from, to, t);
        lean = 0.18 * Math.sin(t * Math.PI);
        if (!to.fail) x += (to.x - from.x - to.v * to.duration) * t ** 5;
      } else if (a.fail) h = -2;
      const origin = Math.max(0, Math.min(f.end - 8, x - 1.4)),
        sx = (i) => 86 + 77 * (i - origin),
        sy = (y) => 328 - y * 31;
      const g = ctx.createLinearGradient(0, 0, 0, 361);
      g.addColorStop(0, '#392a73');
      g.addColorStop(0.7, '#df718c');
      g.addColorStop(1, '#ffc16d');
      rect(0, 0, 840, 468, ink);
      rect(0, 0, 840, 361, g);
      dot(695, 103, 47, '#ffdb90');
      for (let j = 0; j < 45; j++)
        dot((j * 97 + 840 - origin * 3) % 840, 16 + ((j * 53) % 140), (j % 2) + 1, '#ffead78c');
      for (let j = 0; j < 22; j++) {
        const x = j * 48 - ((origin * 15) % 48),
          y = 195 + (((j + Math.floor((origin * 15) / 48)) * 73) % 114);
        rect(x, y, 47, 361 - y, '#523568');
        for (let k = 0; k < 8; k++)
          rect(
            x + (k % 3) * 13 + 5,
            y + 7 + Math.floor(k / 3) * 20,
            7,
            12,
            k % 3 ? '#ab6482' : '#ffcc8a',
          );
      }
      for (const p of f.tiles) {
        const px = sx(p.x),
          y = sy(p.h);
        if (p.h < 0 || px < -50 || px > 890) continue;
        const col = p.type === 's' ? mint : p.type === 'i' ? blue : p.type === 'b' ? pink : white;
        rect(px - 35, y, 70, 362 - y, '#25244b');
        rect(px - 35, y, 70, 10, col);
        text(
          p.type === 's' ? '↑↑' : p.type === 'i' ? 'ICE' : p.type === 'b' ? '■' : p.x,
          px,
          y + 23,
          18,
          col,
        );
        if (p.star && p.x > (flight ? flight.from.x : a.x)) {
          dot(px, y - 38, 19, ink);
          text('★', px, y - 37, 28, gold);
        }
        if (p.x === f.end) {
          rect(px + 20, y - 81, 5, 81, white);
          rect(px - 19, y - 81, 40, 25, mint);
        }
      }
      if (!flight && !over() && film < 0) {
        const b = hop(f, a, aim);
        for (let j = 1; j <= 18; j++) {
          const [u, v] = arc(a, b, j / 18);
          dot(sx(u), sy(v), j === 18 ? 7 : 3, s.practice ? (b.fail ? pink : mint) : white);
        }
      }
      if (!a.fail || flight) {
        ctx.save();
        ctx.translate(sx(x), sy(h));
        ctx.rotate(lean);
        rect(-4, -55, 8, 56, ink);
        rect(-7, -22, 14, 11, mint);
        rect(-14, -8, 28, 5, gold);
        line(-15, -16, -29, -31, ink, 9);
        line(-29, -31, -16, -43, ink, 9);
        line(-16, -43, -12, -63, pink, 18);
        line(-18, -49, 1, -42, white, 7);
        dot(-11, -70, 17, ink);
        dot(-11, -70, 14, gold);
        rect(-16, -76, 21, 10, ink);
        rect(-9, -74, 11, 5, blue);
        ctx.restore();
      }
      rect(0, 0, 840, 42, '#171532de');
      text(f.name, 14, 22, 24, white, 'left');
      text(
        film >= 0
          ? 'Replay'
          : a.fail
            ? 'Missed!'
            : over()
              ? '★'.repeat(medals(f, a))
              : live
                ? 'Live'
                : 'Plan',
        420,
        22,
        23,
        gold,
      );
      text(a.x + ' / ' + f.end, 818, 22, 23, mint, 'right');
      rect(0, 362, 840, 106, ink);
      for (let k = 0; k < 5; k++) {
        const x = 12 + 164 * k;
        rect(x, 385, 155, 67, k === aim ? gold : '#423868');
        text(
          k + 1 + ' ' + ['Soft', 'Light', 'Even', 'Push', 'Max'][k],
          x + 77,
          419,
          23,
          k === aim ? ink : white,
        );
      }
      if (live && !flight) rect(0, 364, (840 * clock) / 1.15, 9, gold);
    }
    function show(actions = 0) {
      const past = film >= 0,
        done = over(),
        prev = replay(f, best());
      if (
        !past &&
        !a.fail &&
        a.x === f.end &&
        (!best().length || prev.stars < a.stars || (prev.stars === a.stars && prev.step > a.step))
      )
        s.best[s.page] = log().slice();
      if (done) live = false;
      powers.forEach((b, i) => {
        b.disabled = past || done;
        b.textContent = i + 1 + (i === aim ? ' ✓' : '');
      });
      jump.disabled = past || done;
      play.disabled = past || done;
      play.textContent = live ? 'Pause' : 'Live run';
      ghost.textContent = s.practice ? 'Guide on' : 'Guide off';
      undo.disabled = reset.disabled = past || !log().length;
      watch.disabled = !best().length;
      watch.textContent = past ? 'Return' : 'Best run';
      metrics(
        ['Course', s.page + 1 + '/12'],
        ['Speed', a.v.toFixed(1)],
        ['Stars', a.stars + '/' + f.goal],
        ['Bounces', a.step],
      );
      const next = hop(f, a, aim);
      const msg = past
        ? 'Best run · ' + film + ' of ' + best().length + '. Return to play.'
        : a.fail
          ? 'Missed the landing. Undo and try another power.'
          : done
            ? 'Finish! ' + medals(f, a) + '/3 medals. N for next.'
            : live
              ? 'Set the next power before the bar fills. P pauses.'
              : material(f.tiles[a.x].type) +
                ' · Power ' +
                (aim + 1) +
                '. ' +
                (!s.practice
                  ? 'Follow the dotted arc.'
                  : next.fail
                    ? 'No landing. Change power.'
                    : 'Landing on ' +
                      material(f.tiles[next.x].type).toLowerCase() +
                      ' at ' +
                      next.x +
                      (f.tiles[next.x].star ? ' with a star.' : '.'));
      say(msg);
      c.setAttribute(
        'aria-label',
        msg +
          (a.x === f.end
            ? ' Course complete.'
            : ' Platforms ahead ' +
              f.tiles
                .slice(a.x + 1)
                .filter((p) => p.h >= 0)
                .map((p) => p.x + ' ' + material(p.type) + ' height ' + p.h + (p.star ? ' star' : ''))
                .join(', ')),
      );
      score(
        s.best.reduce((sum, v, i) => sum + medals(parks[i], replay(parks[i], v)), 0),
        actions,
      );
      draw();
    }
    function set(k) {
      if (film >= 0 || over()) return;
      aim = k;
      show();
    }
    function bounce() {
      if (over()) return;
      const from = a,
        key = film >= 0 ? best()[film++] : aim;
      a = hop(f, a, key);
      if (film < 0) log().push(key);
      clock = 0;
      flight = { from, to: a, t: 0 };
      show(film < 0 ? 1 : 0);
    }
    const powers = Array.from({ length: 5 }, (_, i) => button(String(i + 1), () => set(i)));
    const jump = button('Bounce', bounce);
    const play = button('Live run', () => {
      live = !live;
      clock = 0;
      show();
    });
    const ghost = button('Guide', () => {
      s.practice = !s.practice;
      show();
    });
    const undo = button('Undo', () => {
      const k = log().pop();
      open(0);
      set(k);
    });
    const reset = button('Retry', () => {
      log().length = 0;
      open(0);
    });
    const watch = button('Best run', () => {
      if (film >= 0) return open(0);
      a = start();
      live = false;
      flight = null;
      film = clock = 0;
      show();
    });
    button('Previous', () => open(-1));
    button('Next course', () => open(1));
    function open(d) {
      s.page = (s.page + d + 12) % 12;
      f = parks[s.page];
      a = replay(f, log());
      log().length = a.step;
      clock = 0;
      live = false;
      film = -1;
      flight = null;
      aim = s.page === 0 && !log().length ? 3 : 2;
      show();
    }
    hotkeys({
      1: () => set(0),
      2: () => set(1),
      3: () => set(2),
      4: () => set(3),
      5: () => set(4),
      ArrowLeft: () => set(Math.max(0, aim - 1)),
      ArrowRight: () => set(Math.min(4, aim + 1)),
      Enter: () => jump.click(),
      ' ': () => jump.click(),
      p: () => play.click(),
      g: () => ghost.click(),
      r: () => reset.click(),
      u: () => undo.click(),
      v: () => watch.click(),
      n: () => open(1),
      j: () => open(-1),
    });
    c.onpointerdown = (e) => {
      const [x, y] = point(e);
      if (y > 363) set(Math.max(0, Math.min(4, Math.floor((x - 12) / 164))));
      else jump.click();
    };
    loop((dt) => {
      if (flight) {
        flight.t += dt / (flight.to.duration * 0.46);
        if (flight.t >= 1) flight = null;
        draw();
      } else if (live || (film >= 0 && film < best().length)) {
        clock += dt;
        if (clock >= (live ? 1.15 : 0.36)) bounce();
        else draw();
      }
    });
    document.addEventListener('visibilitychange', () => {
      if (document.hidden && live) {
        live = false;
        clock = 0;
        show();
      }
    });
    guide(
      'Choose power 1–5 and tap the skyline or press Enter to bounce. Momentum carries over. Ice keeps more speed, pink brakes clear it and green springs double the upward push. Land on stars before the flag. Finish for one medal, collect 60% for two or every star for three. P starts a live run or pauses it. G toggles the landing guide. U undoes, R retries, V replays and J/N change courses.',
    );
    s.best.forEach((row, i) => {
      const b = replay(parks[i], row);
      if (!medals(parks[i], b) || b.step !== row.length) s.best[i] = [];
    });
    open(0);
  }
  if (typeof module !== 'undefined') module.exports = { pogo, parks, start, hop, replay, medals };
  else root.Cabinets.games.pogo = pogo;
})(globalThis);
