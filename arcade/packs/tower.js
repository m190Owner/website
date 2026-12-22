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
    style: code >> 21,
    bays: Array.from({ length: 7 }, (_, i) => (code >> (i * 3)) & 7),
  });
  function tower(u) {
    const { s, canvas, button, guide, metrics, say, score, hotkeys, loop } = u;
    const { c, rect, line, dot, text, point, bg } = canvas(
      'Crane and seven building bays. Select a bay by number or tap to place the next room.',
      770,
      450,
    );
    let j = job(s.built),
      bays = place(j, s.order),
      world = null,
      visit = 0,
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
      if (visit || posting || s.order.length === 7) return;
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
      if (visit || posting || !s.order.length) return;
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
      const code = pack(bays, s.style);
      if (share) {
        if (!coast.available()) return;
        posting = true;
        const ok = await coast.request({ value: code });
        posting = false;
        if (!ok) {
          update();
          return;
        }
        s.mine = world.height;
      }
      s.local = [code, ...s.local].slice(0, 4);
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
      for (const b of [undo, clear, hint, paint, keep, submit]) b.hidden = !!visit;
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
      if (!visit) focus = Math.max(0, Math.min(6, Math.floor((x - 56) / 94)));
    };
    c.onpointerdown = (e) => {
      const [x, y] = point(e);
      if (y > 100 && y < 325 && x >= 56 && x < 714) drop(Math.floor((x - 56) / 94));
    };
    hotkeys({
      ...Object.fromEntries(j.load.map((_, i) => [i + 1, () => drop(i)])),
      z: () => undo.click(),
      ArrowLeft: () => {
        focus = Math.max(0, focus - 1);
      },
      ArrowRight: () => {
        focus = Math.min(6, focus + 1);
      },
      ' ': () => drop(focus),
    });
    guide(
      'Tap a bay or press 1–7. Each room adds its weight times the number below its bay. Left subtracts, right adds. Counter the starting wind. Later floors have reserved bays. Z undoes a drop. The engineer can suggest a move. Keep your floor privately to continue solo or publish it permanently for everyone. The lift visits public floors. Public builds have a two-minute rest.',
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
    module.exports = { tower, job, solve, balanced, moment, place, read, pack };
  else root.Cabinets.games.tower = tower;
})(globalThis);
