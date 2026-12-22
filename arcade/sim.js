(() => {
  'use strict';
  const M = Cabinets;
  function simulation(u) {
    const { s, id, keys, button, say, score } = u;
    const controls = [];
    function buy(label, cost, action, currency = 'cash', allowed = () => true) {
      const b = button('', () => {
        M.settle(id, s);
        const price = cost();
        if (price == null || price > s[currency] || !allowed()) return;
        s[currency] -= price;
        action();
        update();
      });
      controls.push(() => {
        const n = cost();
        b.textContent =
          label() + ' · ' + (n == null ? 'MAX' : (currency === 'cash' ? '$' : '') + u.fmt(n));
        b.disabled = n == null || s[currency] < n || !allowed();
      });
    }
    let draw;
    function update() {
      M.settle(id, s);
      draw();
      controls.forEach((fn) => fn());
    }
    return {
      buy,
      update,
      start(fn) {
        draw = fn;
        update();
        setInterval(() => {
          if (!document.hidden) update();
        }, 1000);
        document.addEventListener('visibilitychange', () => {
          if (!document.hidden) update();
        });
      },
    };
  }
  M.games.server = (u) => {
    const { s, guide, canvas, button, fmt, say, metrics, score } = u,
      { buy, start, update } = simulation(u);
    const { bg, rect, text, line } = canvas('Server room and cooling load', 800, 330);
    guide(
      'Sign clients to earn cash each second. Each site needs a CPU, RAM, disk and network slot. A hot room throttles revenue to 32%. Fans raise the heat limit. Open five international regions. The simulation runs up to 24 hours away.',
    );
    const regions = ['Wellington', 'Sydney', 'Tokyo', 'Berlin', 'Montréal'];
    const host = button(
      'Host a site',
      () => {
        if (s.sites < M.hosting(s).capacity) {
          s.sites++;
          update();
        }
      },
      u.keys,
      'primary',
    );
    for (const [key, name] of Object.entries({
      cpu: 'CPU',
      ram: 'RAM',
      disk: 'SSD',
      net: 'Network',
      cooling: 'Cooling',
    })) {
      buy(
        () => name + ' ' + s[key],
        () => (s[key] === 25 ? null : Math.floor(12 * s[key] ** 1.75)),
        () => s[key]++,
      );
    }
    buy(
      () => (regions[s.regions] ? 'Open ' + regions[s.regions] : 'Worldwide'),
      () => (s.regions >= 5 ? null : 250 * s.regions ** 4),
      () => s.regions++,
    );
    start(() => {
      const h = M.hosting(s),
        hot = h.heat > h.limit;
      host.disabled = s.sites >= h.capacity;
      metrics(
        ['Funds', '$' + fmt(s.cash)],
        ['Net / sec', (h.profit < 0 ? '−$' : '$') + Math.abs(h.profit).toFixed(2)],
        ['Sites', s.sites + ' / ' + h.capacity],
        ['Heat', h.heat + ' / ' + h.limit],
      );
      bg('#111e32');
      for (let i = 0; i < 26; i++) line(0, 247 + i * 5, 800, 247 + i * 5, '#20334a', 1);
      for (let i = 0; i < 16; i++) line(400 + (i - 8) * 48, 246, 400 + (i - 8) * 76, 330, '#3c4a62', 1);
      for (let i = 0; i < 5; i++) {
        const x = 37 + 148 * i;
        const open = i < s.regions;
        rect(x, 45, 132, 212, open ? '#334d6c' : '#192638');
        rect(x + 6, 52, 120, 195, open ? '#0b1426' : '#152134');
        if (i === 0 && s.cpu === 1) {
          rect(x + 15, 140, 102, 74, '#7da8ba');
          rect(x + 21, 146, 90, 62, '#131928');
          rect(x + 6, 214, 120, 9, '#c7f1f3');
          text('>_', x + 66, 176, 28, '#94fcb1');
        } else if (open) {
          for (let r = 0; r < Math.min(10, 2 + s.cpu + Math.floor(s.sites / 4)); r++) {
            const y = 56 + r * 19;
            rect(x + 10, y, 112, 16, '#394861');
            rect(x + 14, y + 4, 64, 8, '#191e34');
            for (let k = 0; k < 3; k++)
              rect(
                x + 90 + k * 10,
                y + 5,
                5,
                5,
                hot ? '#ff735d' : Math.random() > 0.25 ? '#77ffae' : '#278780',
              );
          }
        } else text('+', x + 66, 145, 38, '#506681');
        text(regions[i], x + 66, 285, 18, open ? '#bce9ff' : '#8091af');
      }
      say(
        (hot
          ? 'Overheating! Add cooling. '
          : host.disabled
            ? 'All slots full. Upgrade the lowest components. '
            : '') +
          'Power costs $' +
          h.power.toFixed(2) +
          '/s. ' +
          s.regions +
          ' of 5 regions online.',
      );
      score(s.sites ? s.regions : 0);
    });
  };
  M.games.planet = (u) => {
    const { s, guide, canvas, button, metrics, score, say, hotkeys } = u,
      { start, update } = simulation(u);
    guide(
      'Paint the map by dragging. Start with land, then add water, trees and animals. Keep some dry land for villages. The smallest supply limits population. After 25 people, the coast expands every 90 seconds. Watch for fires, storms and new arrivals. Your world ages for up to 24 hours between visits.',
    );
    const { c, bg, rect, text, point } = canvas('A paintable world of 24 by 16 tiles', 768, 512);
    const shades = ['#172946', '#d1b66b', '#2584c8', '#428858', '#82be62'];
    const names = ['Space', 'Land', 'Water', 'Forest', 'Animals'];
    let brush = 1,
      drag = false;
    const tools = names.map((n, i) =>
      button(n, () => {
        brush = i;
        tools.forEach((b, j) => b.setAttribute('aria-pressed', j === i));
      }),
    );
    tools[1].click();
    function paint(e) {
      const [x, y] = point(e),
        i = Math.floor(y / 32) * 24 + Math.floor(x / 32);
      if (x < 0 || y < 0 || x >= 768 || y >= 512 || s.tiles[i] === brush) return;
      if (!s.tiles[i] && brush > 1) {
        say('Paint land here first.');
        return;
      }
      s.tiles[i] = brush;
      score(s.people, 1);
      update();
    }
    c.onpointerdown = (e) => {
      c.setPointerCapture(e.pointerId);
      drag = true;
      paint(e);
    };
    c.onpointermove = (e) => {
      if (drag) paint(e);
    };
    c.onlostpointercapture = c.onpointercancel = c.onpointerup = () => (drag = false);
    button('Seed island', () => {
      for (let i = 0; i < s.tiles.length; i++) {
        const d = Math.hypot((i % 24) - 11, Math.floor(i / 24) - 7);
        if (d < 5 && !s.tiles[i]) s.tiles[i] = [1, 1, 3, 2, 4, 3, 1][i % 7];
      }
      update();
    });
    if (!s.age && !s.tiles.some(Boolean)) s.tiles[179] = 1;
    start(() => {
      const e = M.ecology(s);
      metrics(
        ['Population', Math.floor(s.people)],
        ['Capacity', e.capacity],
        ['Age', s.age + 's'],
        ['Era', ['Wild', 'Stone', 'Bronze', 'Steam', 'Electric', 'Space'][s.tech]],
      );
      bg('#11182c');
      let houses = Math.ceil(s.people / 25);
      s.tiles.forEach((v, i) => {
        if (!v) return;
        const x = (i % 24) * 32,
          y = Math.floor(i / 24) * 32;
        rect(x, y, 32, 32, shades[v]);
        rect(x + 2, y + ((i * 7) % 26), 6, 3, '#ffffff35');
        if (v === 2) rect(x + 9, y + 14, 14, 3, '#85d9ff');
        if (v === 3) {
          rect(x + 14, y + 15, 5, 12, '#713a37');
          rect(x + 6, y + 9, 21, 11, '#194539');
          rect(x + 11, y + 3, 11, 9, '#95e679');
        }
        if (v === 4) {
          rect(x + 6, y + 17, 17, 9, '#35433c');
          rect(x + 5, y + 12, 19, 11, '#fff7db');
          rect(x + 20, y + 10, 8, 9, '#43353f');
        }
        if (v === 1 && houses-- > 0) {
          rect(x + 6, y + 8, 20, 19, '#fff0b6');
          rect(
            x + 4,
            y + 4,
            24,
            7,
            ['#bd563c', '#ba5340', '#bc842a', '#544155', '#4756aa', '#7d32be'][s.tech],
          );
          rect(x + 14, y + 19, 5, 8, '#4b3855');
          if (s.tech >= 3) rect(x + 19, y, 5, 7, '#614657');
        }
      });
      say(
        'Water ' +
          e.water +
          '  ·  Trees ' +
          e.plants +
          '  ·  Herds ' +
          e.animals +
          '  ·  ' +
          [
            'Build a balanced habitat.',
            'A storm scattered the village.',
            'A fire cleared a forest tile.',
            'Settlers arrived.',
          ][s.event],
      );
      score(s.people);
    });
  };
  M.games.download = (u) => {
    const { s, guide, canvas, button, metrics, score, say, fmt } = u,
      { start, buy, update } = simulation(u);
    guide(
      'The file starts at 56 Kbps. Earn credits for connected seconds. Upgrade the line, add mirrors for speed and buy manager level 2 to repair automatically. Corrupt blocks cost 2% of the file. Close the tab to simulate up to 24 hours away. This transfer is fictional.',
    );
    const { bg, rect, text, line } = canvas('Data transfer from server to disk', 800, 310);
    const fix = button(
      'Reconnect',
      () => {
        s.fault = 0;
        s.next = 45 + Math.floor(Math.random() * 65);
        s.last = Date.now();
        update();
      },
      u.keys,
      'primary',
    );
    buy(
      () => M.lines[s.line + 1]?.[0] || 'Quantum',
      () => M.lines[s.line + 1]?.[2],
      () => s.line++,
      'credits',
    );
    for (const [id, label, cost] of [
      ['manager', 'Manager', 32],
      ['mirror', 'Mirror', 75],
    ])
      buy(
        () => label + ' ' + s[id],
        () => (s[id] === 4 ? null : cost * 4 ** s[id]),
        () => {
          s[id]++;
          if (s.manager >= 2) s.fault = 0;
        },
        'credits',
      );
    start(() => {
      const done = s.mb >= 1e6,
        accent = s.fault ? '#ff997c' : '#92cfff';
      metrics(
        ['Line', M.lines[s.line][0]],
        ['MB / sec', s.fault || done ? 0 : M.speed(s).toFixed(3)],
        ['Credits', fmt(s.credits)],
        ['Transfer', (s.mb / 10000).toFixed(done ? 0 : 5) + '%'],
      );
      bg('#111c3c');
      rect(45, 40, 710, 220, '#a5c4f3');
      rect(48, 43, 704, 214, '#243661');
      rect(48, 43, 704, 39, '#365f9a');
      text(
        done ? 'UNPACKED   /   time-capsule.txt' : 'RECEIVING   /   unknown.zip',
        70,
        63,
        20,
        'white',
        'left',
      );
      text(
        done ? 'Hello from 1996. You waited for us.' : s.mb.toFixed(3) + '  /  1,000,000 MB',
        400,
        125,
        27,
      );
      rect(84, 163, 630, 30, '#122142');
      rect(84, 163, (630 * s.mb) / 1e6, 30, accent);
      for (let x = 84; x < 715; x += 18) rect(x, 163, 2, 30, '#243661');
      text(
        done
          ? '✦  A TERABYTE OF MEMORIES  ✦'
          : s.fault
            ? 'TRANSFER PAUSED'
            : '↓  ' + (1 + s.line ** 2) + ' credits / second',
        400,
        226,
        19,
        accent,
      );
      fix.hidden = !s.fault;
      fix.textContent = s.fault === 2 ? 'Repair file' : 'Reconnect';
      say(
        done
          ? 'Inside is a tiny note and 999.999 GB of empty space.'
          : s.fault === 1
            ? 'Connection lost. Reconnect to resume.'
            : s.fault === 2
              ? 'Corrupt block. Repair to resume.'
              : s.manager >= 2
                ? 'Automatic recovery active.'
                : 'Downloading… Manager level 2 enables automatic recovery.',
      );
      score(s.mb);
    });
  };
  M.games.ranch = (u) => {
    const { s, guide, canvas, button, metrics, score, say, fmt } = u,
      { start, buy } = simulation(u);
    guide(
      'Each pet earns coins every second. Feed one to evolve it and double its RAM use. Grow your memory pool to house more pets. Raise nine evolution stages in total. Pets keep earning for up to 24 hours while you are away.',
    );
    const { bg, rect, text } = canvas('Your pasture of pixel pets', 800, 345);
    buy(
      () => '+16 MB RAM',
      () => (s.ram === 256 ? null : s.ram * 3),
      () => (s.ram += 16),
      'coins',
    );
    buy(
      () => 'Hatch',
      () => (s.pets.length === 6 ? null : 24 * s.pets.length),
      () => s.pets.push(0),
      'coins',
      () => M.usage(s) + 4 <= s.ram,
    );
    const names = ['Nibble', 'Bit', 'Pip', 'Dot', 'Fizz', 'Chip'];
    for (let i = 0; i < 6; i++)
      buy(
        () => 'Feed ' + names[i],
        () => (s.pets[i] === undefined || s.pets[i] === 3 ? null : 20 * 4 ** s.pets[i]),
        () => s.pets[i]++,
        'coins',
        () => M.usage(s) + 2 ** (s.pets[i] + 2) <= s.ram,
      );
    start(() => {
      const levels = s.pets.reduce((a, b) => a + b, 0);
      metrics(
        ['Coins', fmt(s.coins)],
        ['RAM', M.usage(s) + ' / ' + s.ram + ' MB'],
        ['Income', s.pets.length + levels * 2 + '/s'],
        ['Stages', levels + ' / 9'],
      );
      bg('#543c75');
      rect(0, 202, 800, 143, '#326458');
      for (let i = 0; i < 120; i++) rect((i * 77) % 800, 205 + ((i * 57) % 140), 5, 4, '#87d779');
      for (let i = 0; i < 800; i += 47) rect(i, 159, 10, 65, '#ffcd9d');
      rect(0, 175, 800, 9, '#ffe6b3');
      s.pets.forEach((t, i) => {
        const x = ((i + 0.5) * 800) / s.pets.length,
          y = 259 - (i % 2) * 25,
          a = 5 + t * 2,
          col = ['#ffd5ed', '#a5ffcf', '#ffdb8f', '#cfb3ff'][t];
        rect(x - 5 * a, y - 7 * a, a * 10, 6 * a, col);
        rect(x - 5 * a, y - 9 * a, 2 * a, 2 * a, col);
        rect(x + 3 * a, y - 9 * a, 2 * a, 2 * a, col);
        for (const dir of [-1, 1]) {
          rect(x + dir * 3 * a - a / 2, y - 5 * a, a, a, '#322745');
          rect(x + dir * 3 * a - a, y - a, 2 * a, a, '#251e3b');
        }
        if (t >= 2) rect(x - 2 * a, y - 9 * a, 4 * a, a, '#ffce49');
        if (t === 3) text('★', x, y - 11 * a, 24, '#fff09a');
        text(names[i], x, y + 22, 18);
        text(2 ** (t + 2) + ' MB', x, y + 45, 16, '#befbc9');
      });
      for (let i = 0; i < 6; i++) u.keys.children[i + 2].hidden = i >= s.pets.length;
      say(
        levels >= 9
          ? 'Your herd earned the Byte breeder badge.'
          : 'Grow the herd. Feeding doubles a pet’s memory footprint.',
      );
      score(levels);
    });
  };
})();
