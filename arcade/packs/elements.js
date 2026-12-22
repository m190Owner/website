// An in-place particle lattice. A per-tick stamp keeps a rising particle from moving twice.
(function (root) {
  'use strict';
  const materials = [
    'Eraser',
    'Stone',
    'Sand',
    'Water',
    'Lava',
    'Oil',
    'Wood',
    'Fire',
    'Steam',
    'Glass',
    'Wire',
    'Spark',
  ];
  const colors = [
    '#14162b',
    '#7a809a',
    '#ffcc78',
    '#438aff',
    '#ff623f',
    '#895993',
    '#aa6245',
    '#ffcd40',
    '#aee3ff',
    '#9dfcec',
    '#c28c65',
    '#ffff97',
  ];
  const recipes = [
    ['Steam', 'Drop water onto lava.'],
    ['Glass', 'Fuse sand with lava.'],
    ['Campfire', 'Touch wood with a flame.'],
    ['Oil flare', 'Float oil on water, then light the oil.'],
    ['Rain', 'Trap rising steam under a cold stone roof.'],
    ['Circuit', 'Run a spark through a copper wire.'],
    ['Ignition', 'Touch an oil pocket with a spark.'],
    ['Kiln', 'Heat sand with a flame next to stone.'],
  ];
  function field(w, h, load = [], rng = Math.random) {
    const cells = Uint8Array.from(load.length ? load : new Uint8Array(w * h)),
      moved = new Uint8Array(cells.length),
      life = new Uint8Array(cells.length);
    let discoveries = 0,
      frame = 0;
    function set(i, t) {
      cells[i] = t;
      moved[i] = 1;
      life[i] = t === 7 ? 18 + Math.floor(rng() * 25) : t === 11 ? 3 : t === 8 ? 45 : 0;
    }
    function paint(x, y, t, r = 0) {
      for (let j = Math.max(1, y - r); j <= Math.min(h - 2, y + r); j++)
        for (let i = Math.max(1, x - r); i <= Math.min(w - 2, x + r); i++) {
          const k = j * w + i;
          if ((i - x) ** 2 + (j - y) ** 2 > r * r) continue;
          if (!t || !cells[k] || t === 1 || (t === 11 && cells[k] === 10)) set(k, t);
        }
    }
    function swap(i, j) {
      const v = cells[j],
        l = life[j];
      cells[j] = cells[i];
      life[j] = life[i];
      cells[i] = v;
      life[i] = l;
      moved[i] = moved[j] = 1;
    }
    function step() {
      moved.fill(0);
      frame++;
      const right = frame % 2 === 0;
      for (let y = h - 2; y > 0; y--)
        for (let n = 1; n < w - 1; n++) {
          const x = right ? n : w - 1 - n,
            i = x + y * w,
            t = cells[i];
          if (!t || moved[i] || t === 1 || t === 9 || t === 6 || t === 10) continue;
          const sign = rng() < 0.5 ? 1 : -1;
          const adj = [i - w, i + sign, i - sign, i + w];
          if (t === 11) {
            if (life[i] > 1) {
              life[i]--;
              continue;
            }
            if (life[i] === 1 || !life[i]) {
              for (const j of adj) {
                if (cells[j] === 10 && !life[j]) {
                  set(j, 11);
                  discoveries |= 32;
                }
                if (cells[j] === 5) {
                  set(j, 7);
                  discoveries |= 64;
                }
              }
              set(i, 10);
              life[i] = 1;
            }
            continue;
          }
          if (t === 4 || t === 7) {
            for (const j of adj) {
              const a = cells[j];
              if (a === 3) {
                set(j, 8);
                if (t === 4) discoveries |= 1;
                set(i, t === 4 ? 1 : 0);
                break;
              }
              if (a === 2 && t === 4) {
                set(j, 9);
                discoveries |= 2;
                set(i, 1);
                break;
              }
              if (a === 2 && t === 7 && [j - w, j - 1, j + 1, j + w].some((k) => cells[k] === 1)) {
                set(j, 9);
                discoveries |= 128;
              }
              if (a === 5 || a === 6) {
                if (a === 6) discoveries |= 4;
                if (a === 5 && [j + w, j + w * 2, j + w * 3, j + w * 4].some((k) => cells[k] === 3))
                  discoveries |= 8;
                set(j, 7);
              }
            }
            if (cells[i] !== t) continue;
            if (t === 7 && (!life[i] || !--life[i])) {
              set(i, 0);
              continue;
            }
            if (t === 4 && frame % 3) continue;
          }
          if (t === 8) {
            if (life[i]) life[i]--;
            if (!life[i] && (cells[i - w] === 1 || y === 1)) {
              if (cells[i - w] === 1) discoveries |= 16;
              set(i, 3);
              continue;
            }
          }
          const up = t === 7 || t === 8,
            dy = up ? -w : w;
          const can = (j) => {
            const a = cells[j];
            return (
              j >= w &&
              j < cells.length - w &&
              j % w > 0 &&
              j % w < w - 1 &&
              (!a || (!up && a === 8) || (t === 2 && (a === 3 || a === 5)) || (t === 3 && a === 5))
            );
          };
          const target = [i + dy, i + dy + sign, i + dy - sign].find(can);
          if (target !== undefined) swap(i, target);
          else if (t !== 2) {
            const max = t === 3 ? 4 : t === 5 ? 2 : 1;
            for (const dx of [sign, -sign]) {
              let j = i;
              for (let k = 0; k < max && can(j + dx); k++) j += dx;
              if (j !== i) {
                swap(i, j);
                break;
              }
            }
          }
        }
      // Cooled copper is conductive again after the pulse has passed.
      if (frame % 18 === 0) for (let i = 0; i < cells.length; i++) if (cells[i] === 10) life[i] = 0;
      return discoveries;
    }
    return { cells, paint, step, set };
  }
  const pop = (n) => n.toString(2).split('1').length - 1;
  function sand(u) {
    const { s, canvas, button, el, stage, guide, metrics, say, loop, score, keys } = u;
    const w = 160,
      h = 88,
      { c, ctx, point } = canvas('Particle sandbox. Choose a material and draw.', w, h);
    c.style.cssText = 'width:min(100%,820px);max-height:none;image-rendering:pixelated';
    guide(
      'Drag to paint. Shift or right-click erases. Use a fine brush for circuits. Water sinks below oil, heat rises and lava changes nearby materials. Select a discovery to see its recipe. Your canvas saves every three seconds.',
    );
    const lab = field(w, h, s.world),
      { cells, paint } = lab;
    const pixels = ctx.createImageData(w, h);
    const rgb = colors.map((col) => [1, 3, 5].map((i) => parseInt(col.slice(i, i + 2), 16)));
    let selection = 3,
      radius = 3,
      paused = false,
      drag = null,
      elapsed = 0,
      saveTime = 0,
      dirty = true,
      tip = 0;
    const choose = [0, 1, 2, 3, 4, 5, 6, 7, 10, 11].map((t) => {
      const b = button(materials[t], () => {
        selection = t;
        choose.forEach((v) => v.setAttribute('aria-pressed', v === b));
      });
      b.style.borderBottom = '4px solid ' + (t ? colors[t] : '#8389a6');
      return b;
    });
    choose[3].click();
    const size = button('Brush · 3', () => {
      radius = radius === 3 ? 6 : radius === 6 ? 1 : 3;
      size.textContent = 'Brush · ' + radius;
    });
    const pause = button('Pause', () => {
      paused = !paused;
      pause.textContent = paused ? 'Run' : 'Pause';
    });
    button('Step', () => {
      paused = true;
      pause.textContent = 'Run';
      advance();
    });
    const group = el('div', stage, undefined, 'recipe-list');
    const complete = recipes.map(([name, hint], i) =>
      button(
        name,
        () => {
          tip = i;
          say(name + ' · ' + hint);
        },
        group,
      ),
    );
    function status() {
      const n = pop(s.discoveries);
      complete.forEach((b, i) => {
        const done = s.discoveries & (1 << i);
        b.textContent = (done ? '✓ ' : '') + recipes[i][0];
        b.classList.toggle('found', !!done);
      });
      metrics(
        ['Discovered', n + ' / 8'],
        ['Particles', cells.reduce((sum, v) => sum + !!v, 0).toLocaleString()],
      );
    }
    function save() {
      s.world = Array.from(cells);
      score(pop(s.discoveries));
      dirty = false;
    }
    function preset() {
      cells.fill(0);
      for (let x = 1; x < 159; x++) {
        const y = 65 + Math.floor(Math.sin(x * 0.11) * 5);
        paint(x, y, 1, 1);
        if (x < 58) paint(x, 50, 2, 4);
        if (x > 99) paint(x, 45, 3, 5);
      }
      for (let y = 34; y < 70; y++) {
        paint(62, y, 1, 1);
        paint(96, y, 1, 1);
      }
      for (let x = 65; x < 94; x++) paint(x, 57, 4, 3);
      for (let x = 38; x < 119; x++) paint(x, 17, 1, 1);
      status();
      save();
    }
    function clearScene(template) {
      if (!confirm('Replace the current canvas? Discoveries will stay.')) return;
      if (template) preset();
      else {
        cells.fill(0);
        save();
        status();
      }
    }
    button('Volcano', () => clearScene(true));
    button('Clear', () => clearScene(false));
    if (!s.world.length) preset();
    function stroke(e) {
      const [a, b] = point(e),
        x = Math.round(a),
        y = Math.round(b),
        [x0, y0] = drag || [x, y];
      const len = Math.min(320, Math.max(1, Math.abs(x - x0), Math.abs(y - y0)));
      for (let i = 1; i <= len; i++)
        paint(
          Math.round(x0 + ((x - x0) * i) / len),
          Math.round(y0 + ((y - y0) * i) / len),
          e.shiftKey || e.buttons === 2 ? 0 : selection,
          radius,
        );
      dirty = true;
      drag = [x, y];
    }
    c.oncontextmenu = (e) => e.preventDefault();
    c.onpointerdown = (e) => {
      c.setPointerCapture(e.pointerId);
      stroke(e);
    };
    c.onpointermove = (e) => {
      if (drag) stroke(e);
    };
    c.onlostpointercapture =
      c.onpointerup =
      c.onpointercancel =
        () => {
          if (drag) save();
          drag = null;
        };
    function advance() {
      const prev = s.discoveries;
      s.discoveries |= lab.step();
      dirty = true;
      if (prev !== s.discoveries) {
        const name = recipes.find((r, i) => (s.discoveries ^ prev) & (1 << i))[0];
        tip = recipes.findIndex((r, i) => !(s.discoveries & (1 << i)));
        say(
          tip < 0
            ? 'All eight discoveries complete. Keep experimenting.'
            : name + ' discovered! Next · ' + recipes[tip][1],
        );
        save();
        status();
      }
    }
    status();
    say('Try pouring water into the glowing lava well.');
    loop((dt) => {
      elapsed += dt;
      saveTime += dt;
      if (elapsed < 1 / 30) return;
      elapsed %= 1 / 30;
      if (!paused) advance();
      if (saveTime > 3) {
        saveTime = 0;
        if (dirty) save();
        status();
      }
      for (let i = 0; i < cells.length; i++) {
        const t = cells[i],
          v = rgb[t],
          d = t === 0 ? 0 : t === 4 || t === 7 ? Math.random() * 65 - 32 : ((i * 317) % 19) - 9;
        const k = i * 4;
        pixels.data[k] = v[0] + d;
        pixels.data[k + 1] = v[1] + d;
        pixels.data[k + 2] = v[2] + d;
        pixels.data[k + 3] = 255;
      }
      ctx.putImageData(pixels, 0, 0);
    });
    window.addEventListener('pagehide', () => {
      if (dirty) save();
    });
  }
  const api = { field, recipes, sand };
  if (typeof module !== 'undefined') module.exports = api;
  else root.Cabinets.games.sand = sand;
})(globalThis);
