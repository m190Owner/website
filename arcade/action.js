(() => {
  'use strict';
  const M = Cabinets;
  const palette = ['#ff917f', '#83d4ff', '#f6dc6e'];
  const clamp = (n, a, b) => Math.max(a, Math.min(b, n));
  function round(u, start) {
    let alive = false;
    const go = u.button(
      'Start round',
      () => {
        alive = true;
        go.hidden = true;
        start();
      },
      u.keys,
      'primary',
    );
    function finish(msg) {
      u.say(msg);
      alive = false;
      go.hidden = false;
      go.textContent = 'Play again';
    }
    return { active: () => alive, finish };
  }
  M.games.packet = (u) => {
    const { metrics, canvas, guide, say, score, button, loop, hotkeys } = u;
    guide(
      'Each packet has a destination letter. Select A, B or C before the packet reaches the switch. You have three lives to route 30 packets. The line gets faster as you go.',
    );
    const { bg, line, rect, text, dot, c, point } = canvas('Incoming colored packets and three routes');
    let choice = 1,
      queue = [],
      hits = 0,
      lives = 3,
      delay = 0;
    const run = round(u, () => {
      queue = [];
      hits = delay = 0;
      lives = 3;
      say('Switch before the fork!');
    });
    const ports = ['A', 'B', 'C'].map((name, i) => {
      const choose = () => {
        choice = i;
        ports.forEach((b, j) => b.setAttribute('aria-pressed', i === j));
      };
      hotkeys({ [name.toLowerCase()]: choose, [i + 1]: choose });
      return button(name, choose);
    });
    ports[1].click();
    c.onclick = (e) => ports[clamp(Math.floor(point(e)[1] / 127), 0, 2)].click();
    say('Choose a destination with A, B or C.');
    loop((dt) => {
      bg();
      const speed = 132 + Math.min(240, hits * 8);
      if (run.active()) {
        delay -= dt;
        if (delay <= 0) {
          queue.push({ x: 0, to: Math.floor(Math.random() * 3) });
          delay = 260 / speed;
        }
        for (const packet of queue) {
          packet.x += speed * dt;
          if (packet.x >= 427 && packet.route === undefined) {
            packet.route = choice;
            if (choice === packet.to) {
              hits++;
              score(hits, 1);
              say('Delivered to ' + ports[choice].textContent + '.');
            } else {
              lives--;
              say('Wrong route. ' + lives + ' lives left.');
            }
            if (!lives || hits === 30) {
              run.finish(lives ? 'All 30 packets delivered!' : 'Network overloaded.');
              break;
            }
          }
        }
        queue = queue.filter((p) => p.x < 770);
      }
      line(0, 190, 427, 190, '#596685', 9);
      for (let i = 0; i < 3; i++) {
        const y = 68 + i * 122,
          col = choice === i ? palette[i] : '#495371';
        line(427, 190, 629, y, col, 8);
        line(629, y, 730, y, col, 8);
        rect(704, y - 37, 74, 74, palette[i]);
        text(ports[i].textContent, 741, y, 36, '#111627');
      }
      dot(427, 190, 28, palette[choice]);
      text('⇢', 427, 190, 32, '#142237');
      for (const p of run.active()
        ? queue
        : [
            { x: 232, to: 0 },
            { x: 85, to: 1 },
          ]) {
        const y = 190 + ((p.route ?? 1) - 1) * 122 * clamp((p.x - 427) / 202, 0, 1);
        rect(p.x - 25, y - 25, 50, 50, palette[p.to]);
        text(ports[p.to].textContent, p.x, y, 29, '#111629');
      }
      metrics(['Delivered', hits + ' / 30'], ['Lives', lives], ['Speed', Math.floor(speed)]);
    });
  };
  M.games.battery = (u) => {
    const { canvas, metrics, guide, say, score, button, loop, hotkeys } = u;
    guide(
      'A rescue call needs 60 seconds of power. Disable background apps by tapping their switches or pressing 1–4. Apps wake up on their own. Keep them asleep until the call goes through.',
    );
    const { bg, rect, text, c, point } = canvas('Phone charge and live app power use');
    const apps = ['Music', 'Maps', 'Video', 'Sync'],
      loads = [1, 1.3, 1.5, 0.8];
    let energy = 100,
      t = 0,
      wake = 3,
      on = [true, true, true, true],
      last = 0;
    const run = round(u, () => {
      on.fill(true);
      energy = 100;
      t = last = 0;
      wake = 3;
      say('Calling for help. Turn off the other apps!');
    });
    c.onclick = (e) => {
      const [x, y] = point(e);
      if (y >= 264 && y <= 340 && x >= 46 && x < 770) toggles[Math.floor((x - 46) / 181)].click();
    };
    const toggles = apps.map((name, i) => {
      const toggle = () => {
        if (run.active()) on[i] = !on[i];
      };
      hotkeys({ [i + 1]: toggle });
      return button(name, toggle);
    });
    loop((dt) => {
      const watts = 1.27 + on.reduce((sum, v, i) => sum + (v ? loads[i] : 0), 0);
      if (run.active()) {
        t += dt;
        energy = Math.max(0, energy - dt * watts);
        wake -= dt;
        if (wake < 0) {
          const options = on.map((v, i) => (v ? -1 : i)).filter((i) => i >= 0);
          const i = options[Math.floor(Math.random() * options.length)];
          if (i != null) {
            on[i] = true;
            say(apps[i] + ' woke up.');
          }
          wake = Math.max(1, 3.6 - t * 0.043);
        }
        if (Math.floor(t) > last) {
          last = Math.floor(t);
          score(last, 1);
        }
        if (!energy || t >= 60)
          run.finish(
            t >= 60 ? 'Call connected. Rescue is on its way.' : 'Out of power. Try closing apps faster.',
          );
      }
      bg('#132239');
      rect(170, 77, 450, 140, '#e3edff');
      rect(620, 117, 20, 60, '#e3edff');
      rect(177, 84, 436, 126, '#12212e');
      rect(186, 93, (418 * energy) / 100, 108, energy < 22 ? '#ff8f73' : '#cbff7c');
      for (let i = 0; i < 4; i++) {
        const x = 46 + i * 181;
        rect(x, 270, 164, 61, on[i] ? '#843959' : '#205248');
        text(apps[i] + ' ' + (on[i] ? 'ON' : 'OFF'), x + 82, 300, 21);
        if (toggles[i].getAttribute('aria-pressed') !== String(on[i])) {
          toggles[i].setAttribute('aria-pressed', on[i]);
          toggles[i].textContent = i + 1 + ' ' + apps[i] + (on[i] ? ' · on' : ' · off');
        }
        if (toggles[i].disabled === run.active()) toggles[i].disabled = !run.active();
      }
      metrics(
        ['Battery', (energy / 100).toFixed(3) + '%'],
        ['Call', Math.floor(t) + ' / 60 s'],
        ['Drain', watts.toFixed(2)],
      );
    });
    say('One percent left. Keep the call alive.');
  };
  M.games.rain = (u) => {
    const { canvas, guide, score, metrics, say, loop, button, hotkeys } = u;
    guide(
      'Catch the next highlighted bit to spell MICROFUN in eight-bit character codes. Select a falling digit or press 0 or 1 to grab the lowest matching bit. Wrong picks and missed rows cost a life.',
    );
    const { bg, text, rect, c, point } = canvas('Falling binary pairs');
    const word = 'MICROFUN';
    let pos = 0,
      lives = 5,
      rows = [],
      next = 0;
    const bits = () =>
      word
        .charCodeAt(Math.floor(pos / 8))
        .toString(2)
        .padStart(8, '0');
    const run = round(u, () => {
      rows = [];
      next = pos = 0;
      lives = 5;
      say('Catch the highlighted bit.');
    });
    function pick(i, row = rows[0]) {
      if (!run.active() || !row) return;
      if (String(i) === bits()[pos % 8]) {
        pos++;
        score(Math.floor(pos / 8), 1);
        rows.splice(rows.indexOf(row), 1);
        say(pos % 8 ? 'Bit captured.' : 'Decoded ' + word[pos / 8 - 1] + '!');
      } else {
        lives--;
        say('Wrong bit. Try the other digit.');
      }
      if (!lives || pos === 64) run.finish(lives ? 'MICROFUN decoded!' : 'Signal lost.');
    }
    for (let i = 0; i < 2; i++) {
      button('Catch ' + i, () => pick(i));
      hotkeys({ [i]: () => pick(i) });
    }
    c.onclick = (e) => {
      const [x, y] = point(e);
      for (const r of rows)
        for (let i = 0; i < 2; i++)
          if (Math.hypot(r.x[i] - x, r.y - y) < 47) {
            pick(i, r);
            return;
          }
    };
    loop((dt) => {
      bg('#0a201e');
      if (run.active()) {
        next -= dt;
        if (next <= 0) {
          const x = [100 + Math.random() * 230, 470 + Math.random() * 220];
          rows.push({ x: Math.random() < 0.5 ? x : x.reverse(), y: 90 });
          next = 1.35 - pos * 0.01;
        }
        rows.forEach((r) => (r.y += dt * (72 + pos * 1.7)));
        if (rows[0]?.y > 365) {
          rows.shift();
          if (--lives === 0) run.finish('Signal lost.');
        }
      }
      for (const r of rows)
        r.x.forEach((x, i) => {
          rect(x - 33, r.y - 32, 66, 64, i ? '#2f6765' : '#2e535a');
          text(i, x, r.y, 37);
        });
      rect(0, 0, 800, 72, '#142a32');
      if (pos < 64)
        bits()
          .split('')
          .forEach((d, i) => {
            const x = 186 + i * 59;
            if (i === pos % 8) rect(x - 22, 10, 44, 49, '#87ff99');
            text(d, x, 35, 33, i === pos % 8 ? '#153033' : i < pos % 8 ? '#87ff99' : '#acb6d3');
          });
      else text(word, 400, 36, 34);
      metrics(
        ['Decoded', word.slice(0, Math.floor(pos / 8)) || '—'],
        ['Bits', pos + ' / 64'],
        ['Lives', lives],
      );
    });
    say('Watch the highlighted digit across the top.');
  };
  M.games.dungeon = (u) => {
    const { guide, canvas, metrics, button, loop, score, say } = u;
    guide(
      'Hold the strike button, the board, or Space. Release in the gold zone to deal damage. Miss and the monster hits back. Clear ten floors. Every third floor restores a heart.',
    );
    const { bg, rect, text, c } = canvas('Hero and monster with strike power bar');
    let t = 0,
      hold = false,
      floor = 0,
      hearts = 5,
      hp = 1,
      over = false;
    const b = button('Hold to strike', null, u.keys, 'primary');
    b.style.touchAction = 'none';
    b.style.userSelect = 'none';
    function power() {
      return 1 - Math.abs(1 - ((t * (0.77 + floor * 0.07)) % 2));
    }
    const low = () => 0.2 + ((floor * 13 + hp * 5) % 48) / 100;
    const high = () => low() + 0.27 - floor * 0.014;
    function down() {
      if (over) {
        floor = 0;
        hearts = 5;
        hp = 1;
        over = false;
        b.textContent = 'Hold to strike';
      }
      hold = true;
      t = 0;
    }
    function up() {
      if (!hold) return;
      hold = false;
      const p = power();
      if (p >= low() && p <= high()) {
        hp--;
        say('A clean strike!');
        if (!hp) {
          floor++;
          score(floor, 1);
          hp = 1 + Math.floor(floor / 3);
          if (floor % 3 === 0) hearts = Math.min(5, hearts + 1);
          say('Floor cleared!');
        }
      } else {
        hearts--;
        say('The monster struck back.');
      }
      if (!hearts || floor === 10) {
        say(hearts ? 'All ten floors cleared!' : 'Defeated on floor ' + (floor + 1) + '.');
        b.textContent = 'Hold to retry';
        over = true;
      }
    }
    for (const node of [b, c]) {
      node.onpointerdown = (e) => {
        if (!e.isPrimary) return;
        node.setPointerCapture(e.pointerId);
        down();
      };
      node.onpointerup = up;
      node.onpointercancel = () => (hold = false);
    }
    document.addEventListener('keydown', (e) => {
      if (e.code === 'Space' && (e.target === b || e.target === document.body)) {
        e.preventDefault();
        if (!e.repeat) down();
      }
    });
    document.addEventListener('keyup', (e) => {
      if (e.code === 'Space') up();
    });
    window.addEventListener('blur', () => (hold = false));
    loop((dt) => {
      if (hold) t += dt;
      bg('#2c1b35');
      for (let i = 0; i < 55; i++)
        rect((i % 11) * 80 - (Math.floor(i / 11) % 2) * 40, Math.floor(i / 11) * 50, 75, 46, '#352442');
      rect(0, 236, 800, 25, '#705366');
      function sprite(x, y, rows, col) {
        rows.forEach((row, j) =>
          row.split('').forEach((v, i) => {
            if (v !== ' ') rect(x + i * 14, y + j * 14, 14, 14, v === 'x' ? col : '#21192c');
          }),
        );
      }
      sprite(
        95,
        110,
        [
          '  xxx  ',
          ' xxxxx ',
          ' x..xx ',
          '  xxx  ',
          'xxxxxxx',
          ' xxx x ',
          ' xxx   ',
          ' x x   ',
          'xx xx  ',
        ],
        '#9fd5ff',
      );
      sprite(
        543,
        96,
        [
          'x       x',
          'xx     xx',
          'xxxxxxxxx',
          'xx.xxx.xx',
          'xxx...xxx',
          'xxxxxxxxx',
          ' xxxxxxx ',
          '  xxxxx  ',
          ' xx   xx ',
          'xxx   xxx',
        ],
        palette[floor % 3],
      );
      text('♥'.repeat(hearts), 148, 59, 30, '#ff8195');
      text(over ? 'END' : 'HP ' + hp, 610, 54, 24);
      rect(58, 293, 684, 44, '#171021');
      rect(58 + 684 * low(), 293, 684 * (high() - low()), 44, '#ffcc69');
      rect(54 + 684 * power(), 280, 8, 70, 'white');
      metrics(
        ['Floor', Math.min(10, floor + 1) + ' / 10'],
        ['Hearts', hearts],
        ['Power', Math.round(power() * 100) + '%'],
      );
    });
    say('Hold to charge. Release in the gold zone.');
  };
  M.games.pulse = (u) => {
    const { guide, canvas, loop, button, metrics, say, score, hotkeys } = u;
    guide(
      'Tap the dial or press Space as the needle crosses the mint arc. Land twelve hits before three misses. Each hit narrows the arc.',
    );
    const { bg, ctx, line, text, c } = canvas('Timing dial');
    let hits = 0,
      misses = 0,
      a = 0,
      target = 4;
    say('Start the round, then stop on mint.');
    const run = round(u, () => {
      hits = misses = a = 0;
      target = 4;
      say('Watch for the mint arc.');
    });
    const width = () => 0.6 - hits * 0.035;
    function hit() {
      if (!run.active()) return;
      if (Math.cos(a - target) >= Math.cos(width())) {
        hits++;
        score(hits, 1);
        say('On time!');
      } else {
        misses++;
        say('Miss.');
      }
      target = a + 1 + Math.random() * 4;
      if (hits === 12 || misses === 3) run.finish(hits === 12 ? 'Perfect timing.' : 'Out of chances.');
    }
    c.onclick = hit;
    button('Stop pulse', hit);
    hotkeys({ ' ': hit });
    loop((dt) => {
      if (run.active()) a += dt * (1.9 + hits * 0.14);
      bg();
      for (const [start, end, color] of [
        [0, Math.PI * 2, '#444464'],
        [target - width(), target + width(), '#77efe2'],
      ]) {
        ctx.beginPath();
        ctx.arc(400, 190, 140, start, end);
        ctx.strokeStyle = color;
        ctx.lineWidth = 28;
        ctx.stroke();
      }
      line(400, 190, 400 + 160 * Math.cos(a), 190 + 160 * Math.sin(a), 'white', 6);
      text(hits, 140, 190, 58);
      metrics(['Hits', hits + ' / 12'], ['Misses', misses + ' / 3']);
    });
  };
})();
