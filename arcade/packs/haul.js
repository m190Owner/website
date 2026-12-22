(function (root) {
  'use strict';
  // Module name, cost and effect. Installed modules go straight to the top of the draw pile.
  const mods = [
    ['Burn', 0, '+1 range'],
    ['Plate', 0, 'Block 2'],
    ['Drill', 0, '+2 ore'],
    ['Weld', 0, 'Heal 1'],
    ['Ion', 3, '+2 range'],
    ['Prism', 3, 'Block 5'],
    ['Forge', 3, 'Heal 3'],
    ['Scoop', 2, '+4 ore'],
    ['Skiff', 4, '+1, block 3'],
    ['Echo', 3, 'Copy mate'],
    ['Rift', 4, '+2, skip 2'],
    ['Nova', 2, '+3, hurt 2'],
    ['Dome', 4, 'Block = ore'],
    ['Comet', 3, '+1, ore 2'],
    ['Patch', 3, 'Heal2 Move+1'],
    ['Flare', 3, 'Block3 Ore+2'],
  ];
  const routes = [
    ['Low orbit', '012020120311021', 9, 13],
    ['Marigold', '11223001302201302', 9, 43],
    ['Ship grave', '120302202204030101', 9, 107],
    ['Razor ice', '140211033130120032', 9, 319],
    ['Binary suns', '203302332033020430', 8, 231],
    ['No signal', '011030201411410323001', 9, 542],
    ['Goliath', '101400400511403210022', 9, 99],
    ['Glass belt', '221312212212231212112', 10, 741],
    ['Ghost star', '0140404410130223010410', 10, 977],
    ['Last port', '141303120441140131322003', 11, 303],
  ];
  function random(a, n) {
    a.seed = (Math.imul(a.seed, 1664525) + 1013904223) >>> 0;
    return Math.floor((a.seed / 4294967296) * n);
  }
  function refill(a) {
    while (a.hand.length < 4) {
      if (!a.deck.length) {
        a.deck = a.bin;
        a.bin = [];
        for (let i = a.deck.length - 1; i > 0; i--) {
          const j = random(a, i + 1);
          [a.deck[i], a.deck[j]] = [a.deck[j], a.deck[i]];
        }
      }
      a.hand.push(a.deck.shift());
    }
    a.shop = [];
    while (a.shop.length < 3) {
      const id = 4 + random(a, 12);
      if (!a.shop.includes(id)) a.shop.push(id);
    }
    return a;
  }
  function start(k, seed = 0) {
    const [name, path, limit, s] = routes[k];
    return refill({
      name,
      path,
      limit,
      seed: seed || s,
      deck: [0, 1, 2, 0, 1, 3, 0, 2],
      bin: [],
      hand: [],
      turn: 0,
      hp: 10,
      ore: 2,
      pos: 0,
    });
  }
  function forecast(a, mask) {
    const pair = a.hand.filter((v, i) => mask & (1 << i));
    let distance = 1,
      block = 0,
      heal = 0,
      ore = 0,
      skip = 0,
      heat = 0;
    for (let id of pair) {
      if (id === 9) id = pair.find((i) => i !== 9) ?? 0;
      switch (id) {
        case 0:
          distance++;
          break;
        case 1:
          block += 2;
          break;
        case 2:
          ore += 2;
          break;
        case 3:
          heal++;
          break;
        case 4:
          distance += 2;
          break;
        case 5:
          block += 5;
          break;
        case 6:
          heal += 3;
          break;
        case 7:
          ore += 4;
          break;
        case 8:
          distance++;
          block += 3;
          break;
        case 10:
          skip += 2;
          distance += 2;
          break;
        case 11:
          distance += 3;
          heat += 2;
          break;
        case 12:
          block += a.ore;
          break;
        case 13:
          distance++;
          ore += 2;
          break;
        case 14:
          heal += 2;
          distance++;
          break;
        case 15:
          block += 3;
          ore += 2;
          break;
      }
    }
    const pos = Math.min(a.path.length, a.pos + distance);
    let hazard = 0;
    for (let i = a.pos + skip; i < pos; i++) hazard += +a.path[i];
    const hit = heat + Math.max(0, hazard - block);
    return { pos, block, hazard, skip, hit, hp: Math.min(10, a.hp + heal) - hit, ore: a.ore + ore + 1 };
  }
  const pairs = [3, 5, 6, 9, 10, 12];
  const won = (a) => a.hp > 0 && a.pos === a.path.length;
  const over = (a) => a.hp <= 0 || won(a) || a.turn === a.limit;
  function play(a, cmd) {
    const mask = cmd % 16,
      buy = Math.floor(cmd / 16) - 1;
    if (over(a) || !pairs.includes(mask) || buy > 2) return a;
    const v = forecast(a, mask),
      b = {
        ...a,
        hp: v.hp,
        ore: v.ore,
        pos: v.pos,
        turn: a.turn + 1,
        deck: [...a.deck],
        bin: a.bin.concat(a.hand),
        hand: [],
      };
    if (buy >= 0) {
      const id = a.shop[buy];
      b.ore -= mods[id][1];
      if (b.ore < 0) return a;
      b.deck.unshift(id);
    }
    return refill(b);
  }
  function replay(k, log, seed = 0) {
    let a = start(k, seed);
    for (const cmd of log) {
      const b = play(a, cmd);
      if (b === a) break;
      a = b;
    }
    return a;
  }
  function result(a) {
    return won(a) ? a.hp + (a.limit - a.turn) * 3 : 0;
  }

  const goldGoals = [14, 11, 10, 11, 8, 8, 8, 13, 9, 10];
  const extras = [
    '',
    '',
    '',
    '',
    '',
    '',
    '',
    '',
    '',
    'Echo copies your other card. Two Echoes each act like a Burn.',
    'Rift flies two extra spaces and ignores the first two hazards.',
    'Nova adds three spaces. Its two damage bypasses shields.',
    'Dome blocks one damage per ore held before this turn.',
    '',
    '',
    '',
  ];
  function haul({ s, score, metrics, canvas, button, say, guide, hotkeys }) {
    const { c, bg, rect, line, dot, text, point } = canvas(
      'Ship deck. Choose two modules in the upper row and optionally buy one from the lower row.',
      700,
      500,
    );
    const ink = '#171933',
      blue = '#6bdbff',
      pink = '#ff7795',
      gold = '#ffce66',
      white = '#fff2e0',
      grey = '#9ea8c8',
      mint = '#9bf7a4',
      purple = '#b897ff';
    let k,
      a,
      log,
      pair,
      buy,
      details = false,
      preview,
      note;
    const mask = () => pair.reduce((m, i) => m | (1 << i), 0);
    const command = () => mask() + 16 * (buy + 1);
    const price = () => (buy < 0 ? 0 : mods[a.shop[buy]][1]);
    const resultGold = () => goldGoals[k];
    function card(i, id, x, y, w, shop, active) {
      const [name, cost, effect] = mods[id],
        col = shop ? gold : blue,
        can = !shop || cost <= preview.ore;
      rect(x - w / 2, y, w, 97, active ? col : '#454575');
      rect(x - w / 2 + 3, y + 3, w - 6, 91, active ? (shop ? '#543f34' : '#164464') : ink);
      text(
        shop ? i + 5 + '   ' + cost + ' ore' : i + 1 + (active ? '   ON' : '   OFF'),
        x,
        y + 20,
        20,
        active ? col : grey,
      );
      text(name, x, y + 48, 26, can ? white : grey);
      text(effect, x, y + 77, effect.length > 11 ? 19 : 22, can ? col : grey);
    }
    function paint() {
      bg('#12122c');
      const end = over(a);
      dot(654, 18, 71, '#322962');
      dot(647, 6, 61, '#443674');
      dot(620, 10, 13, '#322962');
      dot(672, 45, 9, '#322962');
      const count = a.path.length;
      for (let j = 0; j < count; j++) {
        const x = 14 + (j * 672) / count,
          w = 672 / count - 2,
          v = +a.path[j],
          past = j < a.pos,
          on = !end && !past && j < preview.pos,
          skip = on && j < a.pos + preview.skip;
        rect(x, 65, w, 36, past ? '#224458' : on ? (skip ? purple : blue) : '#35385b');
        text(past ? '·' : skip ? '×' : v, x + w / 2, 83, 22, on ? ink : v > 2 ? pink : white);
      }
      const x = 20 + (640 * a.pos) / count;
      line(x - 10, 32, x - 32, 32, gold, 9);
      line(x - 8, 27, x - 21, 27, pink, 5);
      rect(x - 12, 20, 26, 24, white);
      rect(x, 26, 23, 12, blue);
      rect(x - 10, 14, 9, 36, blue);
      rect(x - 4, 26, 12, 10, ink);
      if (!end) {
        text(
          'Draw ' + a.deck.length + '   Bin ' + a.bin.length + '   Gold ' + resultGold(),
          x < 320 ? 476 : 220,
          31,
          23,
          white,
        );
      } else text(won(a) ? 'Docked' : 'SOS', x < 320 ? 480 : 175, 33, 29, won(a) ? mint : pink);
      if (details) {
        text('DRAW PILE  /  NEXT FIRST', 350, 137, 23, blue);
        text('DISCARD  /  SHUFFLES BACK', 350, 310, 23, gold);
        for (const [j, pile] of [a.deck, a.bin].entries()) {
          if (!pile.length) text('Empty', 350, 190 + j * 172, 23, grey);
          pile.forEach((id, i) =>
            text(mods[id][0], 90 + (i % 4) * 173, 170 + Math.floor(i / 4) * 28 + j * 172, 22, white),
          );
        }
        return;
      }
      if (end) {
        text(
          won(a)
            ? result(a) >= resultGold()
              ? 'GOLD DELIVERY'
              : 'SAFE DELIVERY'
            : a.hp <= 0
              ? 'HULL BREACH'
              : 'OUT OF TIME',
          350,
          190,
          38,
          won(a) ? gold : pink,
        );
        text('Hull ' + Math.max(0, a.hp) + '   Spare turns ' + (a.limit - a.turn), 350, 253, 25, white);
        text(
          won(a) ? 'Score ' + result(a) + '   Best ' + s.best[k] : 'Undo a jump or retry the route.',
          350,
          307,
          25,
          blue,
        );
        text(s.best.filter(Boolean).length + ' of 10 deliveries', 350, 419, 24, mint);
        return;
      }
      text(
        'JUMP ' +
          (preview.pos - a.pos) +
          '   Threat ' +
          preview.hazard +
          '   Shield ' +
          preview.block +
          '   Hit ' +
          preview.hit,
        350,
        133,
        23,
        white,
      );
      a.hand.forEach((id, i) => card(i, id, 96 + 169 * i, 162, 158, false, pair.includes(i)));
      text('MARKET   /   ' + preview.ore + ' ore to spend', 350, 289, 23, gold);
      a.shop.forEach((id, i) => card(i, id, 125 + 225 * i, 315, 213, true, buy === i));
      rect(14, 431, 672, 54, '#293859');
      text(
        'After   Hull ' +
          Math.max(0, preview.hp) +
          '   Ore ' +
          (preview.ore - price()) +
          '   Left ' +
          (a.path.length - preview.pos),
        350,
        459,
        24,
        preview.hp <= 0 ? pink : mint,
      );
    }
    function update(action = 0) {
      const end = over(a);
      preview = forecast(a, mask());
      const val = result(a);
      s.best[k] = Math.max(s.best[k], val);
      if (buy !== -1 && price() > preview.ore) buy = -1;
      metrics(
        [k + 1 + '/10', a.name],
        ['Hull', Math.max(0, a.hp) + '/10'],
        ['Ore', a.ore],
        ['Turn', (end ? a.turn : a.turn + 1) + '/' + a.limit],
      );
      jump.disabled = end || details;
      jump.textContent = buy === -1 ? 'Jump' : 'Jump + ' + mods[a.shop[buy]][0];
      inspect.textContent = details ? 'Back to ship' : 'See deck';
      undo.disabled = retry.disabled = !log.length;
      say(
        details
          ? 'All four modules leave your hand after each jump. Installed modules are drawn first.'
          : end
            ? val
              ? 'Delivered! Score is hull + 3 per spare turn. Gold needs ' + resultGold() + '.'
              : 'Try a shield or a shorter jump. Undo to change the last turn.'
            : note ||
              (preview.hp <= 0
                ? 'Lethal jump. Change the active modules to survive.'
                : !log.length
                  ? 'Choose two blue modules. Tap a gold module to buy it for your next hand.'
                  : 'Tap a new module to replace the first selected one. Earn one ore per turn.'),
      );
      paint();
      score(s.best.filter(Boolean).length, action);
    }
    function load(action = 0) {
      k = s.page;
      log = s.logs[k];
      a = replay(k, log);
      pair = [0, 1];
      buy = -1;
      details = false;
      note = '';
      update(action);
    }
    function select(i) {
      if (over(a) || details) return;
      if (i < 4) {
        if (pair.includes(i)) pair = [i, pair.find((j) => j !== i)];
        else pair = [pair[1], i];
        note =
          extras[a.hand[i]] || 'The next card you select replaces ' + mods[a.hand[pair[0]]][0] + '.';
      } else {
        const id = a.shop[i - 4];
        if (mods[id][1] > preview.ore) {
          note = 'Need ' + mods[id][1] + ' ore. Try a Drill.';
          update();
          return;
        }
        buy = buy === i - 4 ? -1 : i - 4;
        note =
          buy === -1
            ? 'Saving the ore.'
            : extras[id] || mods[id][0] + ' will go straight to your next hand.';
      }
      update();
    }
    function go() {
      if (over(a) || details) return;
      log.push(command());
      load(1);
    }
    function back() {
      log.pop();
      load();
    }
    function page(d) {
      s.page = (s.page + 10 + d) % 10;
      load();
    }
    function deck() {
      details = !details;
      update();
    }
    const jump = button('Jump', go),
      inspect = button('See deck', deck),
      undo = button('Undo', back),
      retry = button('Retry', () => {
        s.logs[k] = [];
        load();
      });
    button('‹ Port', () => page(-1));
    button('Port ›', () => page(1));
    const map = {
      x: go,
      ' ': go,
      z: back,
      d: deck,
      ArrowLeft: () => page(-1),
      ArrowRight: () => page(1),
    };
    for (let i = 0; i < 7; i++) map[i + 1] = () => select(i);
    hotkeys(map);
    c.onpointerdown = (e) => {
      const [x, y] = point(e);
      if (y >= 157 && y < 266) select(Math.max(0, Math.min(3, Math.floor((x - 11) / 169))));
      if (y >= 309 && y < 418) select(4 + Math.max(0, Math.min(2, Math.floor((x - 12) / 225))));
    };
    guide(
      'Deliver before time runs out. Jump one space plus range. Crossed numbers deal damage after repairs and shields. Tap 1–4 to swap in a module. Tap an active card to replace it next. Spend ore on 5–7 to install one module, or tap again to cancel. X jumps, D shows the deck, Z undoes. Arrows change port.',
    );
    load();
  }
  if (typeof module !== 'undefined')
    module.exports = { haul, start, play, forecast, replay, won, over, result, routes, goldGoals };
  else root.Cabinets.games.haul = haul;
})(globalThis);
