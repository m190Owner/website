(function (root) {
  'use strict';
  const seeds = [35, 1019, 2058, 3026, 4094, 5069, 6103, 7025, 8103, 9027];
  const places = [
    ['Copper Gate', 0, 0],
    ['Coal Hall', 0, 1],
    ['Root Cellar', 1, 1],
    ['Thorn Chapel', 1, 2],
    ['Snow Vault', 2, 2],
    ['Ice Garden', 2, 3],
    ['Glass Forge', 0, 3],
    ['Ash Harbor', 1, 4],
    ['Star Quarry', 2, 4],
    ['Crown Room', 0, 5],
  ];
  const names = ['Ember', 'Briar', 'Frost', 'Spring', 'Coffer', 'Anvil'];
  const relics = ['Ruby', 'Jade', 'Opal'];
  const cap = 14;
  function deal(page, seed = 1) {
    let n = page === 10 ? seed : seeds[page];
    const rnd = (k) => {
      n = (Math.imul(1664525, n) + 1013904223) >>> 0;
      return Math.floor((n * k) / 4294967296);
    };
    const [name, element, tier] = places[page === 10 ? rnd(10) : page];
    const rooms = [];
    for (let i = 0; i < 7; i++) {
      const heavy = i === 6,
        level = Math.floor((i + tier) / 3),
        a = rnd(3);
      const fight = (kind, boss = false) => ({
        kind,
        power: 3 + level + rnd(3) + (boss ? 2 : 0),
        loot: 2 + rnd(4) + (boss ? 5 : 0),
        boss,
      });
      const utility = (kind) => ({
        kind,
        power: kind === 3 ? 4 + rnd(3) : kind === 4 ? 5 + rnd(4) : 2,
        loot: 0,
      });
      const room = [
        fight(a, heavy),
        fight((a + 1 + rnd(2)) % 3),
        heavy ? utility(3) : utility([3, 4, 5, 3, 4, 5][(i + tier) % 6]),
      ];
      if (!heavy && i % 3 === 2) room[1] = utility(room[2].kind === 4 ? 3 : 4);
      for (let j = 2; j >= 1; j--) {
        const t = rnd(j + 1);
        [room[t], room[j]] = [room[j], room[t]];
      }
      rooms.push(room);
    }
    return { name, element, tier, rooms };
  }
  const initial = (p) => ({ room: 0, taken: -1, hp: cap, blade: p.element, guard: 0, gold: 0 });
  function moves(p, s) {
    if (s.room === 7 || !s.hp) return [];
    const cards = p.rooms[s.room],
      boss = cards.findIndex((c) => c.boss),
      out = [];
    cards.forEach(({ kind, power, loot }, i) => {
      if (i === s.taken || (s.taken !== -1 && boss !== -1 && s.taken !== boss && i !== boss)) return;
      const next = { ...s };
      let effect,
        block = 0;
      if (kind < 3) {
        const armor = kind === s.blade ? 4 : (s.blade + 1) % 3 === kind ? 2 : 0;
        block = Math.min(power, armor + s.guard);
        const loss = power - block;
        next.hp = Math.max(0, s.hp - loss);
        next.gold += loot;
        next.guard = 0;
        next.blade = kind;
        effect = (loss ? '-' + loss + ' HP' : 'Safe') + ' · +' + loot;
      } else if (kind === 3) {
        next.hp = Math.min(cap, s.hp + power);
        effect = '+' + (next.hp - s.hp) + ' HP';
      } else if (kind === 4) {
        next.gold += power;
        next.hp = Math.max(0, s.hp - 2);
        effect = '-2 HP · +' + power;
      } else {
        next.guard += power;
        next.blade = (s.blade + 1) % 3;
        effect = '+2 ward';
      }
      if (s.taken === -1) next.taken = i;
      else {
        next.room++;
        next.taken = -1;
      }
      out.push({ i, next, effect, kind, block });
    });
    return out;
  }
  function replay(p, log) {
    const states = [initial(p)];
    for (const digit of log) {
      const move = moves(p, states.at(-1)).find((m) => m.i === Number(digit));
      if (!move) break;
      states.push(move.next);
    }
    return states;
  }
  const value = (s) => (s.room === 7 && s.hp ? s.gold + s.hp : 0);
  function planner(p) {
    const cache = new Map();
    function plan(s) {
      if (!s.hp || s.room === 7) return { value: value(s) };
      const key = [s.hp, s.room, s.taken, s.guard, s.blade].join('.');
      if (cache.has(key)) {
        const [i, gain] = cache.get(key);
        return { i, value: gain === null ? 0 : s.gold + gain };
      }
      let best = { value: 0 };
      for (const { i, next } of moves(p, s)) {
        const worth = plan(next).value;
        if (worth > best.value) best = { i, value: worth };
      }
      cache.set(key, [best.i, best.value ? best.value - s.gold : null]);
      return best;
    }
    return plan;
  }
  function vault(u) {
    const { s, canvas, stage, el, button, metrics, score, say, guide, hotkeys } = u;
    const { c, point, text, rect, bg, dot, line } = canvas(
      'Gemblade Vaults. Choose two of three cards in each room. Select a card to preview it and tap again to take it.',
      660,
      490,
    );
    const status = el('div', stage);
    Object.assign(status.style, {
      color: '#ffebc9',
      padding: '8px',
      background: '#392843',
      textAlign: 'center',
      fontSize: '14px',
    });
    const ink = '#201831',
      cream = '#fff1d4',
      gold = '#ffd078',
      dim = '#aba2bb',
      colors = ['#ff896e', '#9de283', '#78dafa', '#cda1ff', gold, '#b3b8d8'];
    let p,
      a,
      states,
      plan,
      max,
      opts,
      sel = -1,
      map = false,
      ask = '',
      replaying = false;
    const page = () => s.page,
      wild = () => page() === 10,
      log = () => s.logs[page()],
      end = () => a.room === 7 || !a.hp;
    const take = button('Take card', commit, u.keys, 'primary'),
      undo = button('Undo', back),
      scout = button('Map', view),
      tip = button('Advice', advice),
      best = button('Best route', review),
      retry = button('Retry', () => reset(false)),
      prev = button('‹ Vault', () => pageBy(-1)),
      next = button('Vault ›', () => pageBy(1)),
      fresh = button('Shuffle', () => reset(true));
    function high() {
      return wild() ? 0 : value(replay(p, s.best[page()]).at(-1));
    }
    function load() {
      p = deal(page(), s.seed);
      plan = planner(p);
      max = plan(initial(p)).value;
      sync();
    }
    function sync(action = 0) {
      states = replay(p, log());
      a = states.at(-1);
      s.logs[page()] = log().slice(0, states.length - 1);
      if (!wild() && value(a) > high()) s.best[page()] = log();
      map = replaying = false;
      opts = moves(p, a);
      sel = -1;
      update('', action);
    }
    function pageBy(d) {
      if (s.logs[page() + d] !== undefined) {
        s.page += d;
        load();
      }
    }
    function view() {
      map = !map;
      replaying = false;
      sel = -1;
      update();
    }
    function review() {
      if (!high()) return;
      replaying = !replaying;
      map = false;
      sel = -1;
      update();
    }
    function reset(random) {
      const target = random ? 10 : page(),
        code = random ? 'random' : 'reset';
      const current = target === page() ? a : replay(deal(10, s.seed), s.logs[10]).at(-1);
      if (s.logs[target] && current.hp && current.room < 7 && ask !== code) {
        update(
          random
            ? 'Shuffle again to replace your unfinished practice vault.'
            : 'Retry again to restart this expedition. Your best path stays.',
          0,
          code,
        );
        return;
      }
      if (random) {
        let n = (s.seed + 1 + Math.floor(Math.random() * 100000)) % 1000000000;
        // Discard deals without a viable way out.
        for (let i = 0; i < 32; i++, n = (n + 1) % 1000000000) {
          const world = deal(10, n);
          if (planner(world)(initial(world)).value) {
            s.seed = n;
            s.page = 10;
            s.logs[10] = '';
            load();
            return;
          }
        }
        update('No safe deal found. Try another shuffle.');
        return;
      }
      s.logs[target] = '';
      load();
    }
    function back() {
      if (log()) {
        s.logs[page()] = log().slice(0, -1);
        sync();
      }
    }
    const choice = () => opts.find((m) => m.i === sel);
    function choose(i) {
      if (map || replaying || end()) return;
      if (i === sel) {
        commit();
        return;
      }
      if (!opts.some((m) => m.i === i)) {
        update(
          i === a.taken
            ? 'You already took that card.'
            : 'The crowned guardian must fall before you leave.',
        );
        return;
      }
      sel = i;
      update();
    }
    function commit() {
      if (!choice() || map || replaying) return;
      s.logs[page()] += sel;
      sync(1);
    }
    function advice() {
      if (end()) return;
      map = replaying = false;
      const path = plan(a);
      if (!path.value) {
        sel = -1;
        const n = states.length - 1 - states.findLastIndex((x) => plan(x).value);
        update(
          'No escape from here. Undo ' +
            n +
            ' choice' +
            (n === 1 ? '' : 's') +
            ' to reach a safe branch.',
        );
        return;
      }
      sel = path.i;
      update('Try ' + names[choice().kind] + '. This route can finish with ' + path.value + ' points.');
    }
    function update(msg = '', action = 0, confirm = '') {
      ask = confirm;
      const m = choice(),
        record = high(),
        won = value(a),
        busy = map || replaying;
      metrics(
        ['Vault', wild() ? 'Wild' : page() + 1 + '/10'],
        ['Room', Math.min(a.room + 1, 7) + '/7'],
        ['Health', a.hp + '/14'],
        ['Coins', a.gold],
      );
      take.disabled = busy || !m;
      take.textContent = m ? (m.next.hp ? 'Take ' + names[m.kind] : 'Fatal · take?') : 'Take card';
      undo.disabled = !log();
      scout.textContent = map ? 'Cards' : 'Map';
      best.disabled = !record;
      best.textContent = replaying ? 'Return' : 'Best route';
      tip.disabled = end();
      retry.disabled = !log();
      retry.textContent = ask === 'reset' ? 'Confirm retry' : 'Retry';
      prev.disabled = !page();
      next.disabled = wild();
      next.className = won ? 'primary' : '';
      fresh.textContent = ask === 'random' ? 'Confirm shuffle' : 'Shuffle';
      status.textContent = replaying
        ? 'Best route · ' + record + ' points'
        : map
          ? 'Rooms 1–7 · Monster strength / coins · Crown required'
          : m
            ? 'After card · ' +
              m.next.hp +
              ' HP · ' +
              m.next.gold +
              ' coins · ' +
              relics[m.next.blade] +
              ' · ' +
              m.next.guard +
              ' ward'
            : 'Best ' + (record || '—') + ' · Gold at ' + max + ' · Coins + final HP';
      say(
        msg ||
          (replaying
            ? 'Your best choices are listed in order. Return to keep playing your current hand.'
            : map
              ? 'A spring restores health. A coffer costs 2 HP. An anvil adds 2 ward and cycles Ruby → Jade → Opal → Ruby.'
              : won
                ? won === max
                  ? 'Gold! You found a highest-scoring escape.'
                  : 'Vault cleared! Undo to chase gold or enter another vault.'
                : !a.hp
                  ? 'Your lantern went out. Undo to try another path.'
                  : m
                    ? !m.next.hp
                      ? 'This will end your run. Choose another card or undo.'
                      : m.kind < 3
                        ? 'You keep the ' +
                          relics[m.kind] +
                          ' blade after this fight. Tap again to confirm.'
                        : m.kind === 5
                          ? 'Your ward lasts until the next fight. Tap again to forge.'
                          : 'Tap the selected card again or press X to take it.'
                    : a.room === 6
                      ? 'You must fight the crowned guardian. Choose carefully.'
                      : !a.room && !log()
                        ? 'Choose two cards per room. Matching blades block 4 damage. Tap a card to see the result.'
                        : 'The numbers below each card include your defenses. Every fight changes your blade.'),
      );
      score(s.best.filter((v, i) => v && value(replay(deal(i), v).at(-1)) > 0).length, action);
      draw();
    }
    function icon(x, y, k, king = false) {
      const col = colors[k];
      if (k < 3) {
        for (const sign of [-1, 1]) {
          line(x + sign * 21, y - 8, x + sign * 35, y - 31, col, 10);
          line(x + sign * 26, y + 15, x + sign * 43, y + 24, col, 9);
        }
        dot(x, y, 34, col);
        rect(x - 25, y - 8, 50, 14, ink);
        for (const d of [-1, 1]) {
          rect(x + d * 14 - 4, y - 5, 8, 8, cream);
          rect(x + d * 11 - 4, y + 15, 8, 11, cream);
        }
        if (k === 0) {
          dot(x, y - 29, 12, col);
          dot(x + 5, y - 40, 6, gold);
        }
        if (k === 1) {
          line(x, y - 21, x, y - 46, col, 5);
          dot(x + 8, y - 43, 9, col);
          dot(x - 9, y - 38, 8, col);
        }
        if (k === 2) for (const d of [-1, 0, 1]) line(x + 8 * d, y - 26, x + 17 * d, y - 44, col, 6);
        if (king) {
          rect(x - 29, y - 42, 58, 15, gold);
          for (const d of [-1, 0, 1]) rect(x + 23 * d - 6, y - 55, 12, 15, gold);
        }
      } else if (k === 3) {
        rect(x - 15, y - 39, 30, 30, cream);
        dot(x, y + 6, 34, cream);
        dot(x, y + 6, 27, col);
        rect(x - 18, y - 46, 36, 10, '#ca7652');
        rect(x - 5, y - 11, 10, 35, ink);
        rect(x - 17, y, 34, 11, ink);
      } else if (k === 4) {
        rect(x - 40, y - 24, 80, 56, gold);
        rect(x - 32, y - 16, 64, 40, '#a45648');
        rect(x - 40, y - 5, 80, 6, ink);
        rect(x - 9, y - 7, 18, 16, cream);
      } else {
        rect(x - 40, y - 12, 80, 18, col);
        rect(x - 17, y + 5, 34, 20, col);
        rect(x - 30, y + 25, 60, 8, col);
        line(x + 7, y - 35, x + 46, y - 20, gold, 8);
        rect(x - 17, y - 51, 32, 30, col);
      }
    }
    function draw() {
      bg(ink);
      const final = end(),
        history = replaying ? replay(p, s.best[page()]) : states;
      rect(0, 0, 660, 52, '#392846');
      text(p.name.toUpperCase(), 15, 26, 24, cream, 'left');
      text(
        map
          ? 'MAP'
          : replaying
            ? 'BEST PATH'
            : final
              ? a.hp
                ? 'ESCAPED'
                : 'FALLEN'
              : a.taken < 0
                ? 'PICK 2'
                : 'PICK 1',
        643,
        26,
        23,
        gold,
        'right',
      );
      if (map || replaying || final) {
        for (let j = 0; j < 7; j++) {
          const y = 62 + j * 54;
          rect(8, y, 644, 50, j === a.room ? '#644763' : '#322644');
          text(j + 1, 32, y + 25, 23, gold);
          if (map) {
            p.rooms[j].forEach(({ kind, power, loot, boss }, i) => {
              text(
                (boss ? '★' : '') + names[kind] + ' ' + power + (loot ? '/' + loot : ''),
                154 + i * 196,
                y + 25,
                21,
                colors[kind],
              );
            });
          } else {
            const path = replaying ? s.best[page()] : log();
            for (let i = 0; i < 2; i++) {
              const k = Number(path[j * 2 + i]),
                card = p.rooms[j][k];
              text(
                card ? k + 1 + ' ' + names[card.kind] : '—',
                149 + i * 171,
                y + 25,
                23,
                card ? colors[card.kind] : dim,
              );
            }
            const state = history[Math.min(history.length - 1, j * 2 + 2)];
            if (history.length > j * 2 + 1)
              text(state.hp + ' HP  ' + state.gold + 'c', 533, y + 25, 21, cream);
          }
        }
        text(
          map
            ? 'COFFER COSTS 2 HP    ·    ANVIL TURNS BLADE'
            : !history.at(-1).hp
              ? 'NO HEALTH LEFT'
              : value(history.at(-1)) + ' POINTS    /    ' + max + ' GOLD',
          330,
          464,
          22,
          gold,
        );
        return;
      }
      text(relics[a.blade].toUpperCase() + ' BLADE', 18, 82, 23, colors[a.blade], 'left');
      text('WARD ' + a.guard, 636, 82, 22, cream, 'right');
      for (let j = 0; j < 14; j++) rect(215 + j * 17, 70, 13, 23, j < a.hp ? '#ff8b97' : '#493858');
      p.rooms[a.room].forEach(({ kind, power, loot, boss }, i) => {
        const x = 114 + i * 216,
          col = colors[kind],
          m = opts.find((v) => v.i === i);
        rect(x - 102, 114, 204, 282, sel === i ? cream : m ? col : '#524567');
        rect(x - 97, 119, 194, 272, sel === i ? '#5a4164' : '#322743');
        if (!m) {
          text(a.taken === i ? 'TAKEN' : 'LOCKED', x, 248, 25, dim);
          return;
        }
        text(i + 1 + ' ' + names[kind].toUpperCase(), x, 148, 24, col);
        icon(x, 232, kind, boss);
        text(
          kind < 3
            ? 'Power ' + power
            : kind === 3
              ? 'Heal ' + power
              : kind === 4
                ? 'Loot ' + power
                : 'Turn blade',
          x,
          300,
          22,
          cream,
        );
        text(
          kind < 3
            ? 'Block ' + m.block
            : kind === 5
              ? relics[m.next.blade]
              : kind === 3
                ? 'Max 14 HP'
                : 'Trap',
          x,
          328,
          20,
          dim,
        );
        text(m.next.hp ? m.effect : 'FATAL', x, 365, 22, m.next.hp ? gold : '#ff929d');
      });
      const row = p.rooms[a.room + 1];
      text(row ? 'NEXT ROOM' : 'GUARDIAN', 330, 422, 18, dim);
      text(
        row ? row.map((v) => names[v.kind] + ' ' + v.power).join('  ·  ') : 'Defeat the crown to escape',
        330,
        460,
        22,
        cream,
      );
    }
    c.onpointerdown = (e) => {
      const [x, y] = point(e);
      if (x >= 6 && x < 654 && y >= 114 && y < 396) choose(Math.floor((x - 6) / 216));
    };
    hotkeys({
      1: () => choose(0),
      2: () => choose(1),
      3: () => choose(2),
      x: commit,
      z: back,
      r: () => reset(false),
      m: view,
      h: advice,
      b: () => pageBy(-1),
      n: () => pageBy(1),
      v: review,
    });
    guide(
      'Take two cards per room. Tap twice or pick 1–3 and confirm with X. Ruby blocks 4 Ember and 2 Briar. Jade blocks 4 Briar and 2 Frost. Opal blocks 4 Frost and 2 Ember. Each fight consumes ward and takes the enemy’s gem. Anvils turn your blade and add ward. Beat the crown with health left. M shows the map, H gives advice, V recalls your best route, Z undoes. B and N change vaults. Shuffle deals practice hands.',
    );
    load();
  }
  if (typeof module !== 'undefined')
    module.exports = { vault, deal, initial, moves, planner, value, replay };
  else root.Cabinets.games.vault = vault;
})(globalThis);
