(function (root) {
  'use strict';
  // A flight plan gives the enemy lane, danger lanes, damage and hull plating.
  // H tracks your lane before the move. Red shots pass through the mirror.
  const rivals = [
    [
      'Sparrow',
      9,
      '2H2 112 2H2 332',
      'Fire straight ahead. When the volley follows you, try the mirror.',
    ],
    ['Kestrel', 13, '112 2H3 323! 2A2 133!', 'Red rounds pierce the mirror. Step clear of them.'],
    [
      'Iron Moth',
      15,
      '2H2+ 3122+ 3H3! 2232+ 112 1A3',
      'Plating stops normal fire. A lance or reflection goes through.',
    ],
    [
      'Nightjar',
      18,
      '1H3! 3132 2A3+ 2233! 1H2 3122!',
      'Watch both forecasts. Sometimes a quick hit is worth taking.',
    ],
    [
      'Red Baroness',
      20,
      '322! 2H3!+ 1123 1A3+ 3H3 2133! 2H2',
      'Use an empty lane to vent. Six steam can power three cannon shots.',
    ],
    [
      'Wasp Queen',
      21,
      '1H3+ 2133 3H2! 1A4 2232+ 3123 2H3!+',
      'She sweeps the deck, then fires through your guard. Keep a reserve.',
    ],
    [
      'Cloud Eater',
      24,
      '3H4! 2A3+ 1123! 3233 2H4!+ 1H3 3133! 2A3',
      'The center is safe during split volleys. Reflect the wide attacks.',
    ],
    [
      'The Last Engine',
      28,
      '2H3!+ 3123! 1H3 2234!+ 1133! 2A4+ 3H4! 2133 1123! 3A3+',
      'The engine punishes hesitation. Read the red lanes two turns ahead.',
    ],
  ].map(([name, hp, pattern, tip]) => ({
    name,
    hp,
    tip,
    turns: pattern.split(' ').map((code) => {
      const digits = code.replace(/[+!]/g, '');
      return {
        at: +digits[0],
        aim: digits.slice(1, -1),
        damage: +digits.at(-1),
        red: code.includes('!'),
        armor: code.includes('+'),
      };
    }),
  }));
  const moves = ['Left', 'Right', 'Cannon', 'Mirror', 'Lance', 'Vent'];
  const rigs = ['Courier', 'Gunner', 'Engineer'];
  function start(i, rig = 0) {
    return {
      lane: 2,
      hp: rig === 1 ? 6 : rig === 2 ? 7 : 8,
      steam: rig === 1 ? 5 : rig === 2 ? 2 : 3,
      boss: rivals[i].hp,
      turn: 0,
      rig,
      cool: false,
    };
  }
  function forecast(i, a, offset = 0) {
    const cycle = rivals[i].turns,
      t = cycle[(a.turn + offset) % cycle.length];
    return {
      ...t,
      lanes: t.aim === 'H' ? [a.lane] : t.aim === 'A' ? [1, 2, 3] : [...t.aim].map(Number),
    };
  }
  function step(i, a, m) {
    if (!Number.isInteger(m) || m < 0 || m >= moves.length || !a.hp || !a.boss || a.turn >= 30)
      return null;
    const t = forecast(i, a),
      b = { ...a, turn: a.turn + 1, cool: m === 3 };
    if (m < 2) {
      b.lane += m === 0 ? -1 : 1;
      if (b.lane < 1 || b.lane > 3) return null;
      b.steam++;
    } else if (m === 3) {
      if (a.cool || !a.steam || t.red || !t.lanes.includes(a.lane)) return null;
      b.steam--;
    } else if (m === 5) {
      b.steam += 3;
      if (a.rig === 2 && !t.lanes.includes(a.lane)) b.hp = Math.min(7, a.hp + 1);
    } else {
      const cost = m === 2 ? 2 : 5;
      if (a.steam < cost || a.lane !== t.at || (m === 2 && t.armor)) return null;
      b.steam -= cost;
      b.boss -= m === 2 ? 3 : 7;
    }
    b.steam = Math.min(6, b.steam);
    // A finishing shot lands before the enemy can return fire.
    if (b.boss > 0 && t.lanes.includes(b.lane)) {
      if (m === 3 && !t.red) b.boss -= t.damage + 1;
      else b.hp = Math.max(0, b.hp - t.damage);
    }
    b.boss = Math.max(0, b.boss);
    return b;
  }
  function replay(i, rig, log) {
    let a = start(i, rig);
    for (const c of log) {
      a = step(i, a, +c);
      if (!a) return null;
    }
    return a;
  }
  function brass(u) {
    const { canvas, s, metrics, say, button, hotkeys, guide, loop, score, keys } = u;
    const { c, rect, line, dot, text, point } = canvas(
      'Brasswing. Three sky lanes. Tap an adjacent lane to dodge, or tap your lane to fire the cannon.',
      672,
      444,
    );
    const white = '#fff4d6',
      pink = '#ff6279',
      amber = '#ffd066',
      mint = '#87f8df',
      dark = '#1e1b38',
      blue = '#77cffa';
    const x = (n) => n * 224 - 112;
    let a,
      fx,
      clock = 0;
    const labels = ['← Left +1', 'Right +1 →', 'Cannon −2', 'Mirror −1', 'Lance −5', 'Vent +3'];
    const controls = labels.map((label, i) =>
      button(label, () => move(i), keys, i === 2 || i === 4 ? 'primary' : ''),
    );
    const undo = button('Undo', back),
      reset = button('Retry', () => load(s.level)),
      previous = button('‹ Rival', () => load(s.level - 1)),
      next = button('Next rival ›', () => load(s.level + 1), keys, 'primary');
    const rig = button('', () => {
      if (!a.turn) {
        s.rig = (s.rig + 1) % 3;
        load(s.level);
      }
    });
    function cleared() {
      return s.records.filter(Boolean).length;
    }
    function load(i, restore = false) {
      if (i < 0 || i >= rivals.length || i > cleared()) return;
      s.level = i;
      if (!restore) s.moves = '';
      fx = null;
      a = replay(i, s.rig, s.moves);
      if (!a) {
        s.moves = '';
        a = start(i, s.rig);
      }
      show(
        [
          rivals[i].tip,
          'Gunner starts with 5 steam and 6 hull. Open with a lance when aligned.',
          'Engineer repairs one hull each time you vent in a safe lane.',
        ][s.rig],
      );
    }
    function perfect() {
      let b = start(s.level, s.rig);
      for (const m of s.moves) {
        const after = step(s.level, b, +m);
        if (after.hp < b.hp) return false;
        b = after;
      }
      return true;
    }
    function back() {
      if (!s.moves.length) return;
      s.moves = s.moves.slice(0, -1);
      a = replay(s.level, s.rig, s.moves);
      fx = null;
      show('Rewound one turn. ' + rivals[s.level].tip);
    }
    function over() {
      return !a.hp || !a.boss || a.turn === 30;
    }
    function move(m) {
      const b = step(s.level, a, m);
      if (!b) {
        if (!over())
          say(
            [
              'Left edge.',
              'Right edge.',
              'Cannon requires two steam, alignment and an unplated target.',
              'Mirror needs one steam, a yellow hit and a turn to cool.',
              'Lance needs five steam and a target in your lane.',
            ][m],
          );
        return;
      }
      fx = { a, m, t: 0 };
      const hit = a.hp - b.hp,
        damage = a.boss - b.boss;
      a = b;
      s.moves += m;
      if (!a.boss) {
        s.records[s.level] = Math.min(s.records[s.level] || 30, a.turn);
        if (perfect()) s.medals |= 1 << s.level;
      }
      show(
        [
          'Banked left.',
          'Banked right.',
          'Cannon fired.',
          damage ? 'Reflected!' : 'Mirror spent.',
          'Lance fired.',
          'Steam restored.',
        ][m] +
          (damage ? ' Dealt ' + damage + '.' : '') +
          (hit > 0 ? ' Took ' + hit + ' damage.' : hit < 0 ? ' Repaired one hull.' : ''),
      );
    }
    function show(msg) {
      const t = forecast(s.level, a);
      controls.forEach((b, m) => {
        b.disabled = !step(s.level, a, m);
        b.hidden = over();
      });
      undo.disabled = !a.turn;
      reset.disabled = !a.turn;
      previous.disabled = s.level === 0;
      next.disabled = s.level === 7 || s.level === cleared();
      rig.textContent = 'Ship · ' + rigs[s.rig];
      rig.disabled = !!a.turn;
      metrics(
        ['Rival', s.level + 1 + ' / 8'],
        ['Hull', a.hp + ' / ' + start(s.level, s.rig).hp],
        ['Steam', a.steam + ' / 6'],
        ['Best', s.records[s.level] ? s.records[s.level] + ' turns' : '—'],
      );
      if (!a.boss)
        msg =
          (perfect() ? '★ Unscathed! ' : 'Victory! ') +
          (cleared() === 8
            ? 'Fleet defeated. ' + (s.medals.toString(2).split('1').length - 1) + ' of 8 stars.'
            : 'Move on or retry for a faster win.');
      if (!a.hp || (a.boss && a.turn === 30))
        msg = (!a.hp ? 'Hull breached.' : 'Out of daylight.') + ' Undo or retry. ' + rivals[s.level].tip;
      say(
        msg +
          (over()
            ? ''
            : ' ' +
              (t.lanes.includes(a.lane)
                ? t.red
                  ? 'Piercing shot! Get clear.'
                  : a.cool
                    ? 'Mirror cooling.'
                    : a.steam
                      ? 'Incoming! Mirror ready.'
                      : 'Incoming! No steam.'
                : 'Your lane is safe.') +
              ' Target ' +
              t.at +
              (t.armor ? ' plated.' : '.') +
              ' Your lane ' +
              a.lane +
              '.'),
      );
      score(cleared());
    }
    hotkeys({
      ArrowLeft: () => move(0),
      ArrowRight: () => move(1),
      c: () => move(2),
      m: () => move(3),
      l: () => move(4),
      v: () => move(5),
      z: back,
      r: () => load(s.level),
    });
    c.onclick = (e) => {
      const [px, py] = point(e);
      if (py < 50 || py > 330) return;
      const n = 1 + Math.floor(px / 224);
      if (n === a.lane) move(2);
      else if (Math.abs(n - a.lane) === 1) move(n < a.lane ? 0 : 1);
    };
    guide(
      'Choose one move each turn. Yellow lanes take normal fire and red lanes take piercing fire. Step sideways to dodge and gain 1 steam. Vent in place for 3. Line up with the enemy to fire a cannon for 3 damage or a lance for 7. A blue diamond marks plating. Only a lance or reflection beats plating. Mirror returns a yellow hit plus 1, then cools for a turn. A knockout cancels enemy fire. TRACK follows your position at the start of that turn. Win within 30 turns. Earn a star for taking no damage. Choose a ship before the first move. Use arrows to move, C for cannon, M for mirror, L for lance, V to vent and Z to undo.',
    );
    function airship(cx, y, enemy) {
      const col = enemy
        ? ['#f89d66', '#ab98e6', '#f5df8c', '#fb8aac', '#ff7878', '#ffca49', '#9ddace', '#ceb1e9'][
            s.level
          ]
        : [mint, blue, '#ffc264'][s.rig];
      const dir = enemy ? 1 : -1;
      const width = enemy ? 49 + s.level * 3 : 48;
      for (const k of [-1, 1]) {
        const wing = cx + k * width;
        rect(wing - 10, y - 14, 20, 32, dark);
        rect(wing - 6, y - 11, 12, 24, col);
        rect(wing - 6, y + dir * 16 - 3, 12, 6, white);
        const d = 12 * Math.cos(clock * 28);
        line(wing - d, y - 18 * dir, wing + d, y - 18 * dir, white, 4);
        if (enemy && s.level > 3) rect(wing - 6, y - 30, 12, 16, dark);
      }
      rect(cx - width, y - 11, 2 * width, 22, dark);
      rect(cx - width + 5, y - 7, 2 * width - 10, 11, col);
      rect(cx - 24, y - 30, 48, 60, dark);
      rect(cx - 31, y - 20, 62, 40, dark);
      rect(cx - 20, y - 26, 40, 52, col);
      rect(cx - 27, y - 16, 54, 32, col);
      rect(cx - 17, y - 12, 34, 24, dark);
      if (enemy) {
        for (let k of [-1, 1]) {
          rect(cx + k * 10 - 4, y - 5, 8, 10, pink);
          line(cx + k * 11, y - 20, cx + k * 23, y - 32, amber, 5);
        }
        rect(cx - 5, y + 23, 10, 16, dark);
      } else {
        rect(cx - 13, y - 8, 26, 15, blue);
        rect(cx - 11, y - 8, 9, 7, white);
        rect(cx - 7, y + 25, 14, 12, amber);
        rect(cx - 4, y + 37, 8, 5 + Math.sin(clock * 15) * 4, pink);
      }
    }
    function radar(y, t, n) {
      const col = t.red ? pink : amber;
      rect(0, y, 672, 52, n ? '#242744' : '#303351');
      text(n ? 'THEN' : 'NEXT', 16, y + 26, 25, white, 'left');
      text('Ship ' + t.at + (t.armor ? ' ◆' : ''), 115, y + 26, 25, t.armor ? blue : white, 'left');
      text((t.red ? 'PIERCE ' : 'VOLLEY ') + t.damage, 275, y + 26, 25, col, 'left');
      text(
        t.aim === 'H' ? 'TRACK' : t.aim === 'A' ? 'ALL' : 'Lane ' + t.lanes.join('+'),
        653,
        y + 26,
        25,
        col,
        'right',
      );
    }
    function draw(dt) {
      clock += dt;
      if (fx && (fx.t += dt * 3.6) >= 1) fx = null;
      const t = forecast(s.level, a);
      const old = fx ? forecast(s.level, fx.a) : t;
      const p = fx ? fx.t : 1;
      for (let i = 0; i < 19; i++)
        rect(0, i * 18, 672, 18, 'hsl(' + (216 + s.level * 12) + ',42%,' + (28 + i * 1.8) + '%)');
      for (let i = 0; i < 20; i++) {
        const xx = ((i * 173) % 710) - 20,
          yy = ((i * 71 + clock * (16 + (i % 3) * 10)) % 450) - 70;
        for (let j = 0; j < 4; j++) rect(xx + j * 8, yy - j * 7, 85 - j * 21, 17, '#fffde821');
      }
      for (let n = 1; n <= 3; n++) {
        const base = x(n) - 112;
        if (t.lanes.includes(n) && !over()) {
          const col = t.red ? pink : amber;
          rect(base + 5, 48, 214, 284, col + '33');
          for (let k = 0; k < 6; k++)
            for (const d of [-1, 1]) line(x(n) + 15 * d, 144 + k * 12, x(n), 153 + k * 12, col, 4);
          rect(base + 5, 304, 214, 28, col);
          text((t.red ? 'PIERCE ' : 'HIT ') + t.damage, x(n), 319, 24, dark);
        } else {
          rect(base + 5, 304, 214, 28, dark);
          text('LANE ' + n, x(n), 319, 24, mint);
        }
        if (n < 3) for (let j = 0; j < 11; j++) rect(base + 222, 49 + j * 24, 4, 13, '#fff9e581');
      }
      const player = x(fx?.a.lane || a.lane) * (1 - p) + x(a.lane) * p,
        boss = x(old.at) * (1 - p) + x(t.at) * p;
      if (a.boss) airship(boss, 98 + 3 * Math.sin(clock * 3), true);
      if (a.hp) airship(player, 252 + 3 * Math.cos(clock * 3), false);
      if (t.armor && !over()) {
        rect(boss - 59, 137, 118, 22, dark);
        text('◆ PLATED', boss, 149, 18, blue);
      }
      if (fx) {
        const m = fx.m;
        if (m === 3) line(player - 65, 203, player + 65, 203, mint, 7);
        if (m === 2 || m === 4 || (m === 3 && a.boss < fx.a.boss))
          line(player, 210, boss, 130, m === 4 ? white : mint, m === 4 ? 11 : 5);
        if (a.hp < fx.a.hp) line(x(old.at), 130, player, 221, pink, 7);
        if (m === 5) for (let k = -2; k < 3; k++) dot(player + 22 * k, 230 - 42 * p, 8 * (1 - p), white);
      }
      rect(0, 0, 672, 46, dark);
      text((s.medals & (1 << s.level) ? '★ ' : '') + rivals[s.level].name, 14, 23, 21, white, 'left');
      text('Hull ' + a.boss + ' / ' + rivals[s.level].hp, 368, 23, 20, amber);
      text('Turn ' + (over() ? a.turn : a.turn + 1) + '/30', 655, 23, 19, white, 'right');
      if (over()) {
        rect(0, 335, 672, 109, dark);
        text(
          !a.boss ? 'Clear skies!' : !a.hp ? 'Hull breached' : 'Nightfall',
          336,
          371,
          29,
          !a.boss ? mint : pink,
        );
        text('Flight log  ·  ' + a.turn + ' turns', 336, 411, 20, white);
      } else {
        radar(336, forecast(s.level, a, 1), 0);
        radar(390, forecast(s.level, a, 2), 1);
      }
    }
    load(s.level, true);
    loop(draw);
  }
  if (typeof module !== 'undefined')
    module.exports = { brass, start, step, forecast, replay, rivals, rigs };
  else root.Cabinets.games.brass = brass;
})(globalThis);
