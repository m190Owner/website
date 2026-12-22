(function (root) {
  'use strict';
  const names = ['Garden', 'Loft', 'Diner', 'Lab', 'Cinema', 'Gym', 'Library', 'Pool'],
    weights = [1, 2, 3, 4, 2, 3, 4, 5],
    walls = ['#e0937e', '#72c9c3', '#dfb75f', '#b494f8', '#7cc2ed', '#efa4c9', '#b7dd84', '#ded2c3'],
    glow = ['#addb83', '#ffd5a1', '#ff9371', '#7cebdf', '#be95fe', '#ffe674', '#d7876a', '#74cfff'],
    ink = '#171735',
    cream = '#fff3d6';
  const moment = (rooms) => rooms.reduce((m, v, i) => m + (i - 3) * (v < 0 ? 0 : weights[v]), 0);
  function job(n) {
    let seed = (n + 1) * 1793;
    function pick(len) {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      return Math.floor((seed * len) / 4294967296);
    }
    const pool = names.map((_, i) => i),
      plan = [];
    while (plan.length < 7) plan.push(...pool.splice(pick(pool.length), 1));
    const load = plan.slice();
    for (let j = 6; j > 0; j--) {
      const i = pick(j + 1);
      [load[j], load[i]] = [load[i], load[j]];
    }
    const locks = Array(7).fill(0);
    if (n >= 2) locks[plan.indexOf(load[6])] = load[6] + 1;
    if (n >= 5) locks[plan.indexOf(load[4])] = load[4] + 1;
    return { load, locks, wind: -moment(plan), limit: n < 2 ? 3 : n < 5 ? 1 : 0 };
  }
  function place(j, order) {
    const bays = Array(7).fill(-1);
    for (const i of order) {
      const room = j.load[bays.filter((x) => x !== -1).length];
      if (
        !Number.isInteger(i) ||
        i < 0 ||
        i > 6 ||
        bays[i] !== -1 ||
        (j.locks[i] && j.locks[i] !== room + 1)
      )
        return null;
      bays[i] = room;
    }
    return bays;
  }
  function balanced(j, bays) {
    return !!bays && !bays.includes(-1) && Math.abs(moment(bays) + j.wind) <= j.limit;
  }
  function solve(j, order = []) {
    const bays = place(j, order);
    if (!bays) return null;
    if (order.length === 7) return balanced(j, bays) ? order : null;
    for (let i = 0; i < 7; i++)
      if (bays[i] === -1) {
        const path = solve(j, order.concat(i));
        if (path) return path;
      }
    return null;
  }
  const pack = (bays, style) => bays.reduce((code, v, i) => code | (v << (3 * i)), style << 21);
  const read = (code) => ({
    style: (code >>> 21) & 7,
    bays: Array.from({ length: 7 }, (_, i) => (code >> (i * 3)) & 7),
  });
  const options = [
    ['Sunrise', 'Mint', 'Neon', 'Moonlight'],
    ['Bench', 'Desk', 'Couch', 'Hammock'],
    ['Plant', 'Beacon', 'Crystal', 'Sculpture'],
    ['Keeper', 'Cat', 'Robot', 'Ghost'],
  ];
  const settings = (decor) => options.map((labels, i) => labels[(decor >> (2 * i)) & 3]);
  const cycle = (decor, i) => (decor & ~(3 << (2 * i))) | ((((decor >> (2 * i)) + 1) % 4) << (2 * i));
  const localPlan = (code, decor) => code + decor * 0x1000000;
  const footprint = [
    [-1, -1],
    [0, -1],
    [1, -1],
    [-1, 0],
    [1, 0],
    [-1, 1],
    [1, 1],
  ];
  // Sort the visible faces of a cutaway before painting, with a free orbit around the lift.
  function scene(ctx, rect, text, dot, levels, heading, t, yaw) {
    const a = Math.cos(yaw),
      b = Math.sin(yaw),
      zoom = 112,
      queue = [];
    const project = (x, y, z) => [
      385 + zoom * (x * a - z * b),
      275 + zoom * ((x * b + z * a) * 0.37 - y * 0.9),
    ];
    function poly(points, color) {
      ctx.beginPath();
      points.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
      ctx.closePath();
      ctx.fillStyle = color;
      ctx.fill();
    }
    function block(x, y, z, w, h, d, color) {
      const top = [
        [-1, -1],
        [1, -1],
        [1, 1],
        [-1, 1],
      ].map(([dx, dz]) => project(x + (dx * w) / 2, y + h, z + (dz * d) / 2));
      const base = top.map(([px, py]) => [px, py + h * zoom * 0.9]);
      for (const [i, front] of [-a, b, a, -b].entries()) {
        if (front <= 0) continue;
        const j = (i + 1) % 4;
        const side = [top[i], top[j], base[j], base[i]];
        poly(side, color);
        poly(side, i % 2 ? '#130f365c' : '#130f3680');
      }
      poly(top, color);
    }
    function put(x, y, z, w, h, d, col) {
      queue.push([x, y, z, w, h, d, col]);
    }
    function flush() {
      queue.sort((l, r) => (l[0] - r[0]) * b + (l[2] - r[2]) * a + (l[1] - r[1]) * 0.38);
      for (const args of queue) block(...args);
      queue.length = 0;
    }
    function guest(x, z, n) {
      const tone = ['#fbad72', '#f6dc9a', '#99eff5', '#eee3ff'][n];
      const y = n === 3 ? 0.24 + Math.sin(t * 3) * 0.06 : 0.06;
      put(x, y, z, 0.17, 0.22, 0.14, tone);
      put(x, y + 0.2, z, 0.21, 0.17, 0.19, n === 0 ? cream : tone);
      if (n === 1) for (const d of [-1, 1]) put(x + d * 0.07, y + 0.36, z, 0.055, 0.07, 0.06, tone);
      if (n === 2) {
        put(x, y + 0.37, z, 0.024, 0.08, 0.03, ink);
        put(x, y + 0.45, z, 0.05, 0.04, 0.05, '#fc6789');
      }
      if (n === 0) put(x, y + 0.36, z, 0.24, 0.055, 0.22, '#d14c65');
      for (const d of [-1, 1]) put(x + d * 0.049, y + 0.28, z + 0.096, 0.033, 0.046, 0.02, ink);
    }
    function furnish(x, z, type, d) {
      const light = ['#ffdd9c', '#8ff6bf', '#fa88c8', '#8faffb'][d & 3],
        tone = glow[type],
        theme = (d >> 2) & 3,
        extra = (d >> 4) & 3;
      block(x, 0, z, 0.97, 0.044, 0.97, tone);
      put(x, 0.04, z - 0.39, 0.86, 0.42, 0.08, walls[type]);
      put(x, 0.46, z - 0.39, 0.88, 0.04, 0.1, light);
      put(x - 0.23, 0.18, z - 0.34, 0.25, 0.18, 0.02, ink);
      put(x - 0.23, 0.2, z - 0.32, 0.21, 0.14, 0.02, light);
      if (type === 0)
        for (const h of [-0.28, 0.26]) {
          put(x + h, 0.05, z, 0.07, 0.24, 0.08, '#945841');
          put(x + h, 0.27, z, 0.23, 0.23, 0.23, '#44975e');
        }
      if (type === 1) {
        put(x - 0.16, 0.05, z, 0.43, 0.13, 0.56, ink);
        put(x - 0.16, 0.18, z - 0.14, 0.34, 0.06, 0.13, cream);
      }
      if (type === 2) {
        put(x, 0.05, z, 0.05, 0.25, 0.05, ink);
        put(x, 0.3, z, 0.48, 0.054, 0.25, cream);
        put(x, 0.36, z, 0.09, 0.08, 0.09, '#af4548');
      }
      if (type === 3) {
        for (let i = 0; i < 3; i++)
          put(x - 0.26 + i * 0.2, 0.05, z, 0.12, 0.18 + i * 0.08, 0.13, i === 1 ? ink : cream);
      }
      if (type === 4) {
        put(x, 0.21, z - 0.28, 0.71, 0.36, 0.05, ink);
        put(x, 0.24, z - 0.241, 0.62, 0.29, 0.03, cream);
      }
      if (type === 5) {
        put(x, 0.21, z, 0.5, 0.045, 0.04, ink);
        for (const h of [-0.24, 0.24]) put(x + h, 0.14, z, 0.08, 0.18, 0.13, ink);
      }
      if (type === 6) {
        for (let i = 0; i < 7; i++)
          put(x - 0.31 + i * 0.1, 0.05, z - 0.1, 0.08, 0.21 + 0.13 * (i % 2), 0.12, glow[i]);
      }
      if (type === 7) {
        put(x, 0.05, z - 0.08, 0.76, 0.035, 0.42, '#4ab9fe');
        for (let i = 0; i < 3; i++) put(x - 0.17 + i * 0.15, 0.09, z - 0.06, 0.072, 0.01, 0.02, cream);
      }
      const seat = x - 0.2,
        front = z + 0.31;
      for (const h of [-0.18, 0.18])
        put(seat + h, 0.04, front, 0.045, theme === 3 ? 0.21 : 0.12, 0.12, ink);
      put(seat, theme === 1 ? 0.22 : 0.15, front, 0.46, 0.06, 0.16, theme === 2 ? '#fb9e94' : cream);
      if (theme === 2) put(seat, 0.18, front - 0.06, 0.46, 0.12, 0.05, '#dd747a');
      if (theme === 1) put(seat, 0.28, front, 0.19, 0.13, 0.04, ink);
      if (theme === 3) put(seat, 0.1, front, 0.27, 0.06, 0.14, cream);
      const q = x + 0.33;
      put(q, 0.04, z - 0.16, 0.08, 0.21, 0.08, ink);
      put(q, 0.25, z - 0.16, 0.16, 0.13, 0.16, ['#4c9466', light, '#92daef', '#f5a799'][extra]);
      if (extra === 0) put(q, 0.37, z - 0.16, 0.09, 0.07, 0.09, '#96da84');
      if (extra === 2) put(q, 0.38, z - 0.16, 0.08, 0.06, 0.08, cream);
      if (extra === 3) put(q - 0.04, 0.38, z - 0.16, 0.19, 0.05, 0.08, ink);
      flush();
    }
    for (let l = levels.length - 1; l >= 1; l--) {
      const { style, bays } = levels[l],
        y = -l * 0.68;
      block(0, y, 0, 3.22, 0.58, 3.22, walls[style]);
      block(0, y + 0.58, 0, 3.28, 0.08, 3.28, ink);
      for (let i = 0; i < 3; i++) {
        const side = a > 0 ? 1 : -1;
        block(i - 1, y + 0.115, 1.62 * side, 0.74, 0.32, 0.024, glow[bays[i]]);
        block(1.62 * (b > 0 ? 1 : -1), y + 0.115, i - 1, 0.024, 0.32, 0.74, glow[bays[i + 3]]);
      }
    }
    const { style, bays, decor } = levels[0];
    block(0, -0.09, 0, 3.24, 0.16, 3.24, walls[style]);
    const order = footprint.map(([x, z], i) => ({ x, z, i }));
    order.push({ x: 0, z: 0, i: 7 }, { x: 0, z: 1, i: 8 });
    order.sort((l, r) => (l.x - r.x) * b + (l.z - r.z) * a);
    for (const { x, z, i } of order) {
      if (i === 7) {
        block(0, 0.04, 0, 0.77, 0.66, 0.72, ink);
        block(0, 0.7, 0, 0.68, 0.045, 0.63, cream);
        continue;
      }
      if (i === 8) {
        block(0, 0.04, 1, 0.94, 0.04, 0.94, walls[style]);
        guest(0.26 * Math.sin(t), 1, decor >> 6);
        flush();
        continue;
      }
      if (bays[i] === -1) block(x, 0.05, z, 0.92, 0.03, 0.92, '#39365f');
      else furnish(x, z, bays[i], decor);
    }
    rect(0, 0, 770, 50, ink);
    text(heading, 385, 25, 23, cream);
    rect(0, 402, 770, 48, ink);
    text(settings(decor).join('  /  '), 385, 426, 21, cream);
  }
  function tower(u) {
    const { s, canvas, button, guide, metrics, say, score, hotkeys, loop } = u;
    s.decor ??= 0;
    const { c, ctx, rect, line, dot, text, point, bg } = canvas(
      'Crane and seven building bays. Select a bay by number or tap to place the next room.',
      770,
      450,
    );
    let j = job(s.built),
      bays = place(j, s.order),
      world = null,
      visit = 0,
      cutaway = false,
      yaw = 0.58,
      drag = null,
      privateView = -1,
      seconds = 0,
      busy = false,
      focus = 3,
      crane = 385,
      fall = 0,
      falling = -1,
      posting = false;
    if (!bays) {
      s.order = [];
      bays = place(j, []);
    }
    const ready = () => balanced(j, bays);
    const signed = (m) => (m > 0 ? '+' + m : String(m));
    const loadName = (v) => names[v] + ' · ' + weights[v];
    function prompt() {
      if (visit)
        return say(
          'Floor ' + visit + ' of ' + world.height + '. Ride the lift or return to your crane.',
        );
      if (ready())
        return say('Stable! Pick a facade, then keep this floor or add it to the public tower.');
      if (s.order.length === 7)
        return say(
          'Too heavy on the ' +
            (moment(bays) + j.wind > 0 ? 'right' : 'left') +
            '. Undo or ask the engineer.',
        );
      const v = j.load[s.order.length];
      say(
        'Place ' +
          names[v] +
          ' (weight ' +
          weights[v] +
          '). Aim for ' +
          (j.limit ? 'a total from −' + j.limit + ' to +' + j.limit : 'exactly zero') +
          '.',
      );
    }
    function save() {
      score(s.built, 1);
      update();
      prompt();
    }
    function drop(i) {
      if (cutaway || visit || posting || s.order.length === 7) return;
      const order = s.order.concat(i),
        next = place(j, order);
      if (!next)
        return say(
          bays[i] !== -1
            ? 'That bay is full.'
            : 'Bay ' + (i + 1) + ' is reserved for the ' + names[j.locks[i] - 1] + '.',
        );
      focus = i;
      falling = i;
      fall = 1;
      bays = next;
      s.order = order;
      save();
    }
    const undo = button('Undo', () => {
      if (cutaway || visit || posting || !s.order.length) return;
      focus = s.order.pop();
      bays = place(j, s.order);
      fall = 0;
      save();
    });
    const clear = button('Clear bays', () => {
      s.order = [];
      bays = place(j, []);
      fall = 0;
      save();
    });
    const hint = button('Engineer', () => {
      let from = s.order.slice(),
        path = solve(j, from);
      while (!path && from.length) {
        from.pop();
        path = solve(j, from);
      }
      if (from.length !== s.order.length)
        return say(
          'Undo the last ' +
            (s.order.length - from.length) +
            (s.order.length - from.length === 1 ? ' placement' : ' placements') +
            ' to reach a solution.',
        );
      if (path) {
        focus = path[from.length];
        say('Try bay ' + (focus + 1) + ' for the ' + names[j.load[from.length]] + '.');
      }
    });
    const paint = button('Facade ›', () => {
      s.style = (s.style + 1) % 8;
      score(s.built);
      update();
    });
    async function complete(share) {
      if (posting || visit || !ready()) return;
      const code = pack(bays, s.style),
        decor = s.decor;
      if (share) {
        if (!coast.available()) return;
        posting = true;
        const ok = await coast.request({ value: code, decor });
        posting = false;
        if (!ok) {
          update();
          return;
        }
        s.mine = world.height;
      }
      s.local = [localPlan(code, decor), ...s.local].slice(0, 4);
      cutaway = false;
      privateView = -1;
      s.order = [];
      s.built++;
      j = job(s.built);
      bays = place(j, []);
      fall = 0;
      save();
      say(
        (share ? 'Public floor ' + s.mine + ' added! ' : 'Floor kept on your skyline. ') +
          (s.built === 8 ? 'Master builder earned! ' : '') +
          'Next up · ' +
          loadName(j.load[0]),
      );
    }
    const preview = button('3D design', () => {
      cutaway = !cutaway;
      privateView = -1;
      update();
      if (cutaway)
        say(
          'Drag to rotate. Choose lighting, furniture, decoration and a resident. Return to the crane to place more rooms.',
        );
      else prompt();
    });
    const styles = options.map((_, i) =>
      button('', () => {
        if (visit || posting || privateView >= 0) return;
        s.decor = cycle(s.decor, i);
        score(s.built);
        update();
      }),
    );
    const rotate = button('Rotate', () => {
      yaw += Math.PI / 4;
    });
    const past = button('My skyline', () => {
      privateView = privateView + 1 >= s.local.length ? -1 : privateView + 1;
      cutaway = true;
      update();
      say(
        privateView < 0
          ? 'Your current design.'
          : 'Saved floor ' + (s.built - privateView) + '. Select the next floor to keep exploring.',
      );
    });
    const keep = button('Keep privately', () => complete(false));
    const submit = button('Build publicly', () => complete(true));
    function floorAt(i) {
      return world?.floors[i - world.first];
    }
    async function go(i) {
      if (posting || busy) return;
      if (i && floorAt(i) === undefined) {
        if (!(await coast.request(null, i))) return;
        if (floorAt(i) === undefined) return say('That floor is unavailable.');
      }
      visit = i;
      cutaway = !!visit;
      privateView = -1;
      fall = 0;
      update();
      prompt();
    }
    const tour = button('Ride lift', () => go(visit ? 0 : world?.height));
    const down = button('↓ Floor', () => go(visit - 1)),
      up = button('↑ Floor', () => go(visit + 1)),
      lobby = button('Lobby', () => go(1)),
      roof = button('Roof', () => go(world.height)),
      mine = button('My floor', () => go(s.mine));
    const coast = root.Cabinets.coast(u, (a) => {
      world = a.world;
      busy = a.busy;
      seconds = a.seconds;
      if (visit && floorAt(visit) === undefined) visit = world?.height || 0;
      update();
    });
    function update() {
      metrics(
        ['Your floors', s.built],
        ['World', world ? world.height : '—'],
        [visit ? 'Viewing' : 'Wind', visit ? '#' + visit : signed(j.wind)],
        [visit ? 'Your last' : 'Balance', visit ? s.mine || '—' : signed(moment(bays) + j.wind)],
      );
      for (const b of [undo, clear, hint]) b.hidden = !!visit || cutaway;
      for (const b of [paint, keep, submit]) b.hidden = !!visit || privateView >= 0;
      preview.textContent = cutaway
        ? visit
          ? 'Facade view'
          : 'Crane'
        : visit
          ? '3D tour'
          : '3D design';
      preview.disabled = posting;
      past.hidden = !!visit || !s.local.length;
      past.disabled = posting;
      past.textContent =
        privateView < 0
          ? 'My skyline'
          : privateView + 1 >= s.local.length
            ? 'Current design'
            : 'Older floor';
      rotate.hidden = !cutaway;
      styles.forEach((b, i) => {
        b.hidden = !cutaway || !!visit || privateView >= 0;
        b.disabled = posting;
        b.textContent = ['Light', 'Seat', 'Decor', 'Guest'][i] + ' · ' + settings(s.decor)[i];
      });
      undo.disabled = clear.disabled = posting || !s.order.length;
      hint.disabled = posting || ready();
      paint.disabled = posting;
      paint.textContent = 'Facade ' + (s.style + 1) + ' ›';
      keep.disabled = posting || !ready();
      submit.disabled = posting || !ready() || !coast.available();
      submit.textContent = seconds ? 'Public in ' + seconds + 's' : 'Build publicly';
      tour.textContent = visit ? 'Crane' : 'Ride lift';
      tour.disabled = !world?.height || busy || posting;
      for (const b of [down, up, lobby, roof, mine]) b.hidden = !visit;
      down.disabled = lobby.disabled = busy || visit <= 1;
      up.disabled = roof.disabled = busy || visit >= world?.height;
      mine.disabled = busy || !s.mine || s.mine > world?.height;
    }
    const center = (i) => 103 + i * 94;
    c.onpointermove = (e) => {
      const [x] = point(e);
      if (cutaway) {
        if (drag !== null) {
          yaw += (x - drag) * 0.012;
          drag = x;
        }
        return;
      }
      if (!visit) focus = Math.max(0, Math.min(6, Math.floor((x - 56) / 94)));
    };
    c.onpointerdown = (e) => {
      const [x, y] = point(e);
      if (cutaway) {
        drag = x;
        c.setPointerCapture(e.pointerId);
        return;
      }
      if (y > 100 && y < 325 && x >= 56 && x < 714) drop(Math.floor((x - 56) / 94));
    };
    c.onpointerup = c.onpointercancel = c.onlostpointercapture = () => (drag = null);
    hotkeys({
      ...Object.fromEntries(j.load.map((_, i) => [i + 1, () => drop(i)])),
      z: () => undo.click(),
      ArrowLeft: () => {
        if (cutaway) {
          yaw -= 0.3;
          return;
        }
        focus = Math.max(0, focus - 1);
      },
      ArrowRight: () => {
        if (cutaway) {
          yaw += 0.3;
          return;
        }
        focus = Math.min(6, focus + 1);
      },
      ' ': () => drop(focus),
    });
    guide(
      'Tap a bay or press 1–7. Each room adds its weight times the number below its bay. Left subtracts, right adds. Counter the starting wind. Later floors have reserved bays. Z undoes a drop. The engineer can suggest a move. Keep your floor privately to continue solo or publish it permanently for everyone. Open 3D design to customize the lighting, furniture, decorations and resident. Drag or use the arrows to rotate. My skyline remembers your latest four floors. The lift visits public floors. Public builds have a two-minute rest.',
    );
    function room(v, x, y, t) {
      const tint = glow[v];
      rect(x - 42, y, 84, 70, ink);
      rect(x - 38, y + 4, 76, 58, tint);
      rect(x - 38, y + 4, 76, 17, '#2a244635');
      rect(x - 38, y + 59, 76, 5, '#302443');
      const box = (dx, dy, w, h, col = ink) => rect(x + dx, y + dy, w, h, col);
      if (v === 0)
        for (const a of [-23, 16]) {
          box(a, 30, 5, 31);
          dot(x + a, y + 30, 14, '#1a795c');
          dot(x + a + 6, y + 21, 9, '#4da569');
        }
      if (v === 1) {
        box(-30, 37, 49, 20);
        box(-25, 30, 18, 8, cream);
        box(26, 24, 4, 36);
        box(20, 20, 16, 10, cream);
      }
      if (v === 2) {
        box(-35, 40, 70, 6);
        for (let a = -26; a <= 24; a += 23) {
          box(a, 10, 3, 18);
          box(a - 7, 20, 17, 8, cream);
          box(a - 5, 50, 13, 10);
        }
      }
      if (v === 3) {
        box(-32, 39, 64, 21);
        for (let a of [-19, 7]) {
          box(a, 22, 6, 19, cream);
          box(a - 5, 30, 17, 10, cream);
          dot(x + a + 2, y + 15 + 4 * Math.sin(t * 2), 3, cream);
        }
      }
      if (v === 4) {
        box(-27, 10, 54, 34);
        box(-21, 14, 42, 24, cream);
        for (let i = -3; i < 4; i++) box(i * 10 - 4, 49, 8, 13);
      }
      if (v === 5) {
        box(-29, 29, 58, 5);
        for (let a of [-28, 19]) box(a, 17, 10, 31);
      }
      if (v === 6)
        for (let a of [10, 33]) {
          box(-35, a + 17, 70, 4);
          for (let i = -4; i < 4; i++)
            box(i * 8, a + ((i * i) % 7), 6, 17 - ((i * i) % 7), i % 3 ? ink : cream);
        }
      if (v === 7) {
        for (let i = -7; i < 8; i++) box(i * 5, 45 + 3 * Math.sin(i + t * 3), 6, 10, cream);
        for (let a of [-26, -9]) box(a, 10, 3, 41);
        for (let i = 0; i < 4; i++) box(-26, 16 + i * 8, 18, 2);
      }
      box(-38, 4, 5, 55, '#ffffff4a');
    }
    function storey(plan, style, y, t, active = false) {
      rect(49, y - 8, 672, 91, walls[style]);
      rect(720, y - 8, 23, 91, '#332e52');
      rect(45, y + 76, 701, 11, ink);
      for (let i = 0; i < 7; i++) {
        const x = center(i),
          v = plan[i];
        if (v < 0) {
          rect(x - 42, y, 84, 70, focus === i ? '#424568' : '#242642');
          text(i + 1, x, y + 23, 27, focus === i ? '#ffd276' : cream);
          if (j.locks[i]) text(names[j.locks[i] - 1], x, y + 51, 17, '#fcb8a0');
        } else {
          const shift = active && falling === i ? fall * 95 : 0;
          room(v, x, y - shift, t);
          if (active) {
            rect(x + 17, y + 3 - shift, 22, 23, ink);
            text(weights[v], x + 28, y + 15 - shift, 18);
          }
        }
      }
    }
    function draw(dt, t) {
      bg('#312e62');
      dot(638, 112, 58, '#ffbd91');
      for (let i = 0; i < 34; i++) {
        const x = i * 24,
          y = 210 + Math.sin(i * 17) * 62;
        rect(x, y, 23, 310, '#181938');
        for (let h = 0; h < 14; h++)
          rect(x + 6, y + 6 + h * 12, 7, 4, (h + i) % 4 ? '#52446c' : '#f6af83');
      }
      if (cutaway) {
        const levels = [];
        if (visit) {
          for (let i = visit; i > Math.max(0, visit - 4); i--) {
            const code = floorAt(i);
            if (code === undefined) break;
            levels.push({ ...read(code), decor: world.decor?.[i - world.first] ?? 0 });
          }
        } else {
          if (privateView < 0) levels.push({ bays, style: s.style, decor: s.decor });
          for (const code of s.local.slice(Math.max(0, privateView)))
            levels.push({ ...read(code), decor: code >>> 24 });
        }
        scene(
          ctx,
          rect,
          text,
          dot,
          levels,
          visit
            ? 'PUBLIC FLOOR  ' + visit + ' / ' + world.height
            : privateView >= 0
              ? 'MY SKYLINE  /  FLOOR ' + (s.built - privateView)
              : 'DESIGN STUDIO  /  FLOOR ' + (s.built + 1),
          t,
          yaw,
        );
        return;
      }
      if (visit) {
        for (let i = -2; i <= 2; i++) {
          const code = floorAt(visit + i),
            y = 197 - 94 * i;
          if (code === undefined) continue;
          const p = read(code);
          storey(p.bays, p.style, y, t);
          if (i !== 0) rect(42, y - 7, 705, 94, '#0d0d2faa');
        }
        rect(0, 0, 770, 46, ink);
        text('PUBLIC LIFT   /   ' + visit + ' OF ' + world.height, 385, 24, 25, cream);
        rect(0, 410, 770, 40, ink);
        text(
          visit === s.mine ? 'YOUR LATEST BUILD' : 'THE INFINITE TOWER',
          385,
          430,
          21,
          walls[read(floorAt(visit)).style],
        );
        return;
      }
      for (let i = 0; i < 2; i++) {
        const p = read(s.local[i] ?? [0x40a8ff, 0xd334dc][i]);
        storey(p.bays, p.style, 338 + i * 95, t);
      }
      rect(0, 326, 770, 124, '#0a122755');
      rect(0, 0, 770, 56, '#19172f');
      const v = j.load[s.order.length],
        torque = moment(bays) + j.wind;
      text(
        v == null ? (ready() ? 'STABLE' : 'TILTED') : 'NEXT  ' + loadName(v),
        25,
        29,
        22,
        v == null ? cream : glow[v],
        'left',
      );
      text(
        'WIND ' +
          signed(j.wind) +
          '   TOTAL ' +
          signed(torque) +
          '   GOAL ' +
          (j.limit ? '±' : '') +
          j.limit,
        744,
        29,
        20,
        Math.abs(torque) <= j.limit ? '#99ffbb' : cream,
        'right',
      );
      rect(10, 75, 748, 9, '#ffb845');
      for (let i = 0; i < 32; i++) line(i * 24, 75, i * 24 + 8, 84, ink, 5);
      crane += (center(focus) - crane) * Math.min(1, dt * 13);
      rect(crane - 31, 68, 62, 25, ink);
      rect(crane - 25, 72, 50, 16, '#f9bf51');
      for (const a of [-22, 22]) line(crane + a, 89, crane + a, 118, ink, 3);
      if (v !== undefined) room(v, crane, 115, t);
      fall = Math.max(0, fall - dt * 5);
      storey(bays, s.style, 211, t, true);
      for (let i = 0; i < 7; i++) {
        const x = center(i);
        rect(x - 42, 292, 84, 33, ink);
        text('×' + signed(i - 3), x, 309, 22, i === 3 ? cream : i < 3 ? '#7bdcfa' : '#ffb397');
      }
      rect(53, 363, 668, 51, '#101029ec');
      text('QUEUE', 111, 388, 21, cream);
      if (v === undefined)
        text(ready() ? 'CHOOSE A FACADE AND BUILD' : 'ADJUST THE WEIGHT', 421, 389, 21);
      j.load.slice(s.order.length).forEach((r, i) => {
        rect(170 + 77 * i, 374, 68, 30, glow[r]);
        text(names[r].slice(0, 2) + ' ' + weights[r], 204 + 77 * i, 390, 20, ink);
      });
    }
    score(s.built);
    prompt();
    coast.start();
    loop((dt, t) => {
      coast.tick();
      draw(dt, t / 1000);
    });
  }
  if (typeof module !== 'undefined')
    module.exports = {
      tower,
      job,
      solve,
      balanced,
      moment,
      place,
      read,
      pack,
      localPlan,
      cycle,
      settings,
      scene,
    };
  else root.Cabinets.games.tower = tower;
})(globalThis);
