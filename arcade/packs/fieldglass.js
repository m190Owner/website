(function (root) {
  'use strict';
  const names = ['fox', 'hare', 'owl', 'deer', 'bear', 'duck'];
  const scenes = [
    ['Daybreak', 0, 1, 0],
    ['Moonrise', 2, 3, 1],
    ['Birch trail', 3, 4, 2],
    ['Low tide', 5, 1, 2],
    ['Wild berries', 4, 0, 3],
    ['Reeds', 2, 5, 3],
    ['Night watch', 2, 0, 4],
    ['Rain pool', 3, 5, 4],
    ['Snow line', 4, 1, 4],
    ['Hush', 1, 2, 4],
    ['Buck creek', 3, 0, 4],
    ['Last light', 4, 5, 4],
  ];
  const widths = [420, 320, 240],
    period = 360;
  function scene(i) {
    const [name, a, b, n] = scenes[i];
    let seed = 2357 + i * 711 + [0, 2, 0, 0, 1, 0, 2, 0, 0, 0, 0, 0][i];
    const rand = (k) => {
      seed = (seed * 16807) % 2147483647;
      return seed % k;
    };
    const cast = [
      a,
      b,
      ...names
        .map((_, k) => k)
        .filter((k) => k !== a && k !== b)
        .slice(0, n),
    ];
    const paths = cast.map((v, h) => {
      const phase = rand(period),
        j = rand(period),
        dir = h % 2 ? -1 : 1,
        freq = h > 1 ? 2 : 1;
      return Array.from({ length: period }, (_, t) => {
        let p = ((t * freq * dir + phase) * Math.PI) / 180;
        return {
          v,
          x: Math.round(400 + 315 * Math.cos(p)),
          y: Math.round(235 + 99 * Math.sin(((j + t * 2) * Math.PI) / 180) + 9 * Math.sin(10 * p)),
          face: Math.sin(p) * dir < 0 ? 1 : -1,
        };
      });
    });
    return { name, cast, paths };
  }
  const sites = scenes.map((_, i) => scene(i));
  function box(x, y, z) {
    let w = widths[z],
      h = Math.round(w * 0.34) * 2;
    return {
      x: Math.max(w / 2, Math.min(800 - w / 2, x)),
      y: Math.max(h / 2, Math.min(470 - h / 2, y)),
      z,
      w,
      h,
    };
  }
  function assess(f, t, b) {
    const actors = f.paths.map((p) => p[t]),
      [a, c] = actors;
    const inside = (v) => Math.abs(b.x - v.x) <= b.w / 2 - 34 && Math.abs(b.y - v.y) <= b.h / 2 - 34;
    const shared = inside(a) && inside(c);
    const clear = Math.hypot(a.x - c.x, a.y - c.y) >= 74;
    const extra = actors
      .slice(2)
      .some((v) => Math.abs(b.x - v.x) < b.w / 2 + 31 && Math.abs(b.y - v.y) < b.h / 2 + 31);
    const stars = shared && clear && !extra ? b.z + 1 : 0;
    return {
      actors,
      stars,
      reason: !shared
        ? 'Fit both animals inside the frame.'
        : !clear
          ? 'Wait for them to separate.'
          : extra
            ? 'Keep other animals outside the frame.'
            : 'Ready for ' + stars + ' stars!',
    };
  }
  function rate(f, row) {
    if (row.length !== 4 || row[0] >= 360 || row[2] > 470 || row[3] > 2) return 0;
    return assess(f, row[0], box(...row.slice(1))).stars;
  }
  function exposure(f, t, b, first) {
    const actors = f.paths.map((p) => p[t]);
    const idx = first === undefined ? 0 : 1;
    const right = idx !== Number(f === sites[4]);
    const v = actors[idx],
      side = right ? 'right' : 'left',
      name = names[v.v];
    const extra = actors.some(
      (u, i) => i !== idx && Math.abs(u.x - b.x) < b.w / 2 + 34 && Math.abs(u.y - b.y) < b.h / 2 + 34,
    );
    const inside =
      Math.abs(v.x - b.x) <= b.w / 2 - 34 &&
      Math.abs(v.y - b.y) <= b.h / 2 - 34 &&
      (v.x - b.x) * (right ? 1 : -1) >= 37;
    const elapsed = (t - first + period) % period;
    const gap = idx === 0 || (elapsed >= 12 && elapsed <= 150);
    const ready = inside && !extra && gap;
    return {
      actors,
      ready,
      stars: ready && idx ? b.z + 1 : 0,
      reason: !inside
        ? 'Frame the ' + name + ' on the ' + side + '.'
        : extra
          ? 'Only the ' + name + ' can be in view.'
          : !gap
            ? 'Second shot must be 12–150 frames later.'
            : 'Snap the ' + name + ' now.',
    };
  }
  function doubleRate(f, row) {
    if (row.length !== 5 || row[0] >= 360 || row[4] >= 360 || row[2] > 470 || row[3] > 2) return 0;
    const b = box(...row.slice(1));
    return exposure(f, row[4], b).ready ? exposure(f, row[0], b, row[4]).stars : 0;
  }
  function fieldglass(u) {
    const { s, canvas, button, guide, score, metrics, say, hotkeys, loop } = u;
    const { c, ctx, rect, line, text, dot, point } = canvas('Fieldglass', 800, 528);
    const white = '#fff5ce',
      gold = '#ffd666',
      mint = '#8dffe2',
      ink = '#172235';
    let f,
      t,
      b,
      play = false,
      album = false,
      clock = 0,
      tip = '',
      drag = false;
    if (s.double === undefined) {
      s.double = false;
      s.pairs = sites.map(() => []);
      s.prints = sites.map(() => []);
    }
    let first;
    const best = () => (s.double ? s.prints : s.best)[s.page];
    const logs = () => (s.double ? s.pairs : s.logs);
    const locked = () => s.double && first !== undefined;
    const inspect = () => (s.double ? exposure(f, t, b, first) : assess(f, t, b));
    const rating = () => (s.double ? doubleRate(f, best()) : rate(f, best()));
    function saveFrame() {
      logs()[s.page] = locked() ? [t, b.x, b.y, b.z, first] : [t, b.x, b.y, b.z];
    }
    function animal({ v, x, y, face }) {
      const fur = ['#f68246', '#dedacf', '#9976bd', '#c78857', '#794238', '#389b82'][v];
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(face, 1);
      dot(0, 22, 14, '#131b3338');
      if (v === 0) {
        line(-12, 12, -27, 1, fur, 10);
        line(-27, 1, -30, -5, white, 9);
      }
      if (v === 1) {
        dot(-16, 13, 7, white);
        for (const dx of [-5, 7]) {
          line(dx, -11, dx + 3, -28, fur, 8);
          line(dx, -11, dx + 3, -28, '#e8a89b', 3);
        }
      }
      if (v === 3)
        for (const d of [-1, 1]) {
          line(7 + d * 5, -10, 7 + d * 15, -24, white, 4);
          line(7 + d * 11, -19, 7 + d * 10, -30, white, 4);
        }
      if (v === 0 || v === 2) for (const d of [-1, 1]) line(6 + d * 9, -9, 6 + d * 14, -20, fur, 7);
      if (v === 4) for (const d of [-1, 1]) dot(6 + d * 11, -17, 8, fur);
      if (v !== 2 && v !== 5) for (const dx of [-11, 8]) rect(dx, 14, 6, 12, ink);
      dot(-3, 8, v === 4 ? 21 : 16, fur);
      dot(6, -4, v === 4 ? 18 : 15, fur);
      if (v === 5) {
        dot(-6, 11, 14, white);
        line(-18, 9, -9, 14, '#b67944', 9);
        rect(16, -4, 15, 7, gold);
      } else {
        dot(8, 4, 8, white);
        dot(9, 2, 4, v === 2 ? gold : ink);
      }
      for (const d of [-1, 1]) {
        if (v === 2) dot(8 + d * 7, -6, 7, white);
        dot(8 + d * 7, -6, v === 2 ? 4 : 3, ink);
      }
      ctx.restore();
    }
    function landscape(a) {
      const night = [1, 6, 9].includes(s.page),
        snow = s.page === 8;
      rect(0, 0, 800, 470, night ? '#303562' : snow ? '#add2e2' : '#f6bc8a');
      dot(580, 74, 50, night ? white : '#ffea96');
      for (let i = 0; i < 16; i++)
        dot(i * 57, 170 + 40 * Math.sin(i), 86, night ? '#414476' : '#968a8b');
      for (let i = 0; i < 31; i++) {
        let x = (i * 137) % 800,
          y = 155 + ((i * 59) % 102);
        rect(x - 4, y - 90, 8, 104, '#523f45');
        for (let j = 0; j < 6; j++)
          rect(
            x - 7 - 5 * j,
            y - 148 + j * 22,
            14 + j * 10,
            25,
            night ? '#223453' : i % 2 ? '#325356' : '#426864',
          );
      }
      rect(0, 186, 800, 284, snow ? '#bcdce7' : night ? '#265161' : '#5c8a72');
      for (let i = 0; i < 110; i++)
        rect((i * 211) % 800, 188 + ((i * 97) % 280), 6 + (i % 24), 3, '#ffffff24');
      for (const v of a.actors.slice().sort((a, b) => a.y - b.y)) animal(v);
    }
    function draw() {
      const a = inspect();
      if (album) {
        rect(0, 0, 800, 528, ink);
        ctx.save();
        ctx.translate(400, 220.2);
        ctx.scale(580 / b.w, 580 / b.w);
        ctx.translate(-b.x, -b.y);
        landscape(a);
        if (locked()) animal(f.paths[0][first]);
        ctx.restore();
        for (const x of [0, 690]) rect(x, 0, 110, 528, ink);
        rect(0, 0, 800, 23, ink);
        rect(0, 417, 800, 111, ink);
        for (const x of [102, 690]) rect(x, 15, 8, 410, white);
        for (const y of [15, 417]) rect(102, y, 596, 8, white);
        text(
          f.name + '   /   ' + a.stars + ' stars   /   ' + (locked() ? first + ' + ' : 'frame ') + t,
          400,
          470,
          27,
          gold,
        );
        return;
      }
      landscape(a);
      if (locked()) {
        ctx.globalAlpha = 0.5;
        animal(f.paths[0][first]);
        ctx.globalAlpha = 1;
      }
      const x = b.x - b.w / 2,
        y = b.y - b.h / 2,
        w = b.w,
        h = b.h,
        shade = '#0a122978',
        col = a.stars || a.ready ? mint : white;
      if (s.double) {
        const right = locked() !== (f === sites[4]);
        rect(right ? b.x : x, y, w / 2, h, '#fff56c23');
        line(b.x, y, b.x, y + h, gold, 3);
        if (locked()) text('LOCKED  +' + ((t - first + period) % period), 18, 24, 22, white, 'left');
      }
      rect(0, 0, 800, y, shade);
      rect(0, y + h, 800, 470 - y - h, shade);
      rect(0, y, x, h, shade);
      rect(x + w, y, 800 - x - w, h, shade);
      for (const d of [0, 1]) {
        rect(x, y + d * h - 2, w, 4, col);
        rect(x + d * w - 2, y, 4, h, col);
      }
      for (const v of a.actors.slice(0, 2)) text(names[v.v], v.x, v.y - 45, 19, white);
      rect(0, 470, 800, 58, ink);
      rect(0, 470, (800 * (t + 1)) / 360, 7, gold);
      text(s.page + 1 + '/12   ' + f.name, 18, 502, 24, white, 'left');
      text(
        (play ? 'LIVE ' : 'HOLD ') +
          t +
          '   ' +
          (b.z + 1) +
          '×   ' +
          (a.stars || a.ready ? 'READY' : 'AIM'),
        779,
        502,
        22,
        col,
        'right',
      );
    }
    function update(n = 0) {
      const a = inspect();
      if (!album) saveFrame();
      for (let btn of [go, snap, zoom, prev, next]) btn.disabled = album;
      zoom.disabled = album || locked();
      unlock.hidden = !s.double;
      unlock.disabled = album || !locked();
      mode.textContent = s.double ? 'Single shot' : 'Double exposure';
      snap.textContent = s.double ? (locked() ? 'Finish pair' : 'Lock shot') : 'Snap';
      go.textContent = play ? 'Freeze' : 'Play';
      photo.disabled = !best().length;
      photo.textContent = album ? 'Return' : 'Album';
      const goal = f.cast
        .slice(0, 2)
        .map((x) => names[x])
        .join(' + ');
      metrics(['Find', goal], ['Zoom', b.z + 1 + '×'], ['Frame', t], ['Best', rating() + '/3']);
      const msg = album ? f.name + ' · ' + goal + '. Return to the field.' : tip || a.reason;
      say(msg);
      c.setAttribute(
        'aria-label',
        goal +
          '. ' +
          msg +
          ' Frame ' +
          t +
          ', aim ' +
          b.x +
          ', ' +
          b.y +
          '. ' +
          a.actors.map((v) => names[v.v] + ' at ' + v.x + ', ' + v.y).join('. '),
      );
      score(
        s.best.reduce((n, row, i) => n + rate(sites[i], row) + doubleRate(sites[i], s.prints[i]), 0),
        n,
      );
      draw();
    }
    function load(row) {
      [t = 0] = row;
      first = row[4];
      b = box(row[1] ?? 400, row[2] ?? 235, row[3] ?? 0);
      play = drag = false;
      clock = 0;
      tip = '';
      update();
    }
    function open(d) {
      s.page = (s.page + d + 12) % 12;
      f = sites[s.page];
      album = false;
      load(logs()[s.page]);
    }
    function aim(x, y, z = b.z) {
      if (album || locked()) return;
      b = box(x, y, z);
      tip = '';
      update();
    }
    function step(d) {
      play = false;
      t = (t + d + period) % period;
      tip = '';
      update();
    }
    const go = button('Play', () => {
      play = !play;
      tip = '';
      update();
    });
    const snap = button('Snap', () => {
      play = false;
      const a = inspect();
      if (s.double && !locked() && a.ready) {
        first = t;
        tip = 'Tripod locked. Advance 12–150 frames. Keep only the ' + names[f.cast[1]] + ' in view.';
        return update(1);
      }
      if (!a.stars) {
        tip = a.reason;
        return update(1);
      }
      if (a.stars >= rating()) {
        saveFrame();
        (s.double ? s.prints : s.best)[s.page] = logs()[s.page].slice();
        if (s.double) logs()[s.page] = [t, b.x, b.y, b.z];
        album = true;
      } else tip = 'Kept your higher zoom photo.';
      update(1);
    });
    const zoom = button('Zoom', () => aim(b.x, b.y, (b.z + 1) % 3));
    const prev = button('Frame −', () => step(-1)),
      next = button('Frame +', () => step(1));
    const photo = button('Album', () => {
      album = !album;
      load(album ? best() : logs()[s.page]);
    });
    const unlock = button('Unlock', () => {
      first = undefined;
      tip = '';
      play = false;
      update();
    });
    const mode = button('Single shot', () => {
      s.double = !s.double;
      open(0);
    });
    button('Previous', () => open(-1));
    button('Next site', () => open(1));
    hotkeys({
      d: () => mode.click(),
      u: () => unlock.click(),
      p: () => go.click(),
      Enter: () => snap.click(),
      z: () => zoom.click(),
      a: () => photo.click(),
      j: () => open(-1),
      n: () => open(1),
      ',': () => prev.click(),
      '.': () => next.click(),
      ArrowLeft: () => aim(b.x - 10, b.y),
      h: () => aim(b.x - 1, b.y),
      l: () => aim(b.x + 1, b.y),
      k: () => aim(b.x, b.y - 1),
      m: () => aim(b.x, b.y + 1),
      ArrowRight: () => aim(b.x + 10, b.y),
      ArrowUp: () => aim(b.x, b.y - 10),
      ArrowDown: () => aim(b.x, b.y + 10),
    });
    function target(e) {
      if (album) return;
      const [x, y] = point(e);
      if (drag === 'seek') step(Math.max(0, Math.min(359, Math.floor((x * 360) / 800))) - t);
      else aim(Math.round(x), Math.round(y));
    }
    c.style.touchAction = 'none';
    c.onpointerdown = (e) => {
      if (album) return;
      drag = point(e)[1] >= 470 ? 'seek' : 'aim';
      c.setPointerCapture?.(e.pointerId);
      target(e);
    };
    c.onpointermove = (e) => {
      if (drag) target(e);
    };
    c.onpointerup =
      c.onpointercancel =
      c.onlostpointercapture =
        () => {
          drag = false;
        };
    loop((dt) => {
      if (!play) return;
      clock += dt * 24;
      if (clock < 1) return;
      t = (t + Math.floor(clock)) % 360;
      clock %= 1;
      draw();
      metrics(
        [
          'Find',
          f.cast
            .slice(0, 2)
            .map((x) => names[x])
            .join(' + '),
        ],
        ['Zoom', b.z + 1 + '×'],
        ['Frame', t],
        ['Best', rating() + '/3'],
      );
      say(inspect().reason);
    });
    guide(
      'Double exposure combines two moments. Frame the first animal alone on the highlighted side. Enter locks the tripod. Wait 12–150 frames for just the second animal on the opposite side, then press Enter. U unlocks. D switches to single shots of both animals together. Drag or use arrows to aim. H/L and K/M nudge. P plays or freezes. Scrub below or step with comma and period. Z cycles zoom for 1–3 stars. A shows the best print for this mode. Ties replace it. J/N change sites.',
    );
    for (let i = 0; i < sites.length; i++) {
      const row = s.logs[i];
      if (row.length !== 4 || row[0] >= 360 || row[2] > 470 || row[3] > 2) s.logs[i] = [];
      if (!rate(sites[i], s.best[i])) s.best[i] = [];
      const pair = s.pairs[i];
      if (
        pair.length < 4 ||
        pair[0] >= 360 ||
        pair[2] > 470 ||
        pair[3] > 2 ||
        (pair.length === 5 &&
          (pair[4] >= 360 || !exposure(sites[i], pair[4], box(...pair.slice(1))).ready))
      )
        s.pairs[i] = [];
      if (!doubleRate(sites[i], s.prints[i])) s.prints[i] = [];
    }
    open(0);
  }
  if (typeof module !== 'undefined')
    module.exports = { fieldglass, sites, box, rate, assess, exposure, doubleRate };
  else root.Cabinets.games.fieldglass = fieldglass;
})(globalThis);
