(() => {
  'use strict';
  const M = Cabinets;
  M.games.escape = ({ s, el, stage, keys, button, say, guide, score, metrics }) => {
    guide(
      'Explore a fictional website inside this game. Inspect its markup, follow hidden paths and read the notes. After escaping, try the other ending. No real account or password is involved.',
    );
    const win = el('div', stage, undefined, 'browser');
    let address = '/lost';
    function render() {
      win.replaceChildren();
      keys.replaceChildren();
      el('div', win, '●  ●  ●     archive.local' + address, 'chrome');
      const body = el('div', win, undefined, 'page');
      function next(n, label, url) {
        button(
          label,
          () => {
            s.step = n;
            address = url;
            render();
          },
          body,
        );
      }
      function line(str) {
        el('p', body, str);
      }
      function code(str) {
        el('pre', body, str);
      }
      const ends = (s.ends & 1) + (s.ends >> 1);
      metrics(['Page', Math.min(4, s.step + 1) + ' / 4'], ['Recovered', ends + ' / 2 endings']);
      if (s.step === 0) {
        el('h2', body, '404. You are lost.');
        line('Home moved somewhere else. Even the link has disappeared.');
        button('Reload page', () => say('Same address. Look behind the page.'), body);
        button(
          'Inspect page',
          () => {
            s.step = 1;
            render();
          },
          keys,
          'primary',
        );
      } else if (s.step === 1) {
        code('<main>404</main>\n<a href="/attic" hidden>back door</a>');
        const toggle = button(
          'Remove hidden attribute',
          () => {
            toggle.disabled = true;
            body.querySelector('pre').textContent = '<main>404</main>\n<a href="/attic">back door</a>';
            next(2, 'Open back door', '/attic');
          },
          body,
        );
      } else if (s.step === 2) {
        el('h2', body, 'Index of /attic');
        line('The caretaker left a note and a locked archive.');
        button(
          'readme.txt',
          () => say('Read the digits in file order. The last number goes first.'),
          body,
        );
        code('01 — page_4.gif\n02 — tree_0.bmp\n03 — moon_7.wav');
        const form = el('form', body),
          input = el('input', form);
        input.placeholder = 'Three-digit game code';
        input.setAttribute('aria-label', 'Game code');
        input.maxLength = 3;
        input.inputMode = 'numeric';
        el('button', form, 'Open archive');
        form.onsubmit = (e) => {
          e.preventDefault();
          if (input.value !== '740') {
            say('Locked. Move the last digit to the front.');
            return;
          }
          s.step = 3;
          address = '/attic/archive';
          render();
        };
      } else if (s.step === 3) {
        el('h2', body, 'The last backup');
        line('One copy remains. Restore the site for everyone or stay behind as the new caretaker?');
        for (const [i, label] of ['Restore home', 'Stay in the archive'].entries())
          button(
            label,
            () => {
              s.ends |= 1 << i;
              s.step = i + 4;
              address = i ? '/attic' : '/';
              render();
            },
            body,
          );
      } else {
        el('h2', body, s.step === 4 ? '200 OK · Home again' : '202 Accepted · Keeper of the web');
        line(
          s.step === 4
            ? 'Your repairs light up a thousand forgotten links. The exit opens.'
            : 'The archive gives you its only key. Somewhere, a visitor finds a new door.',
        );
        next(0, 'Play another route', '/lost');
      }
      say(
        [
          'Look for a way to inspect the page.',
          'Can you make the link visible?',
          'Find the game code in these files.',
          'Your choice changes the ending.',
          'The homepage is back.',
          'You stayed behind.',
        ][s.step],
      );
      score(ends, s.step ? 1 : 0);
    }
    address = ['/lost', '/lost', '/attic', '/attic/archive', '/', '/attic'][s.step];
    render();
  };
  M.games.mines = ({ s, stage, keys, el, button, score, metrics, guide, say, hotkeys }) => {
    guide(
      'Numbers count neighboring mines, including diagonals. Click a covered tile to reveal it. Use Flag mode or right-click to mark a mine. Hitting a mine leaves a crater and ends today’s streak. Pan with the arrows. Find gems and reach today’s safe-tile goal without a blast.',
    );
    const grid = el('div', stage, undefined, 'minegrid');
    let flag = false;
    const toggle = button('Flag mode', () => {
      flag = !flag;
      toggle.setAttribute('aria-pressed', flag);
    });
    const dirs = [
      ['←', 'ArrowLeft', -1, 0],
      ['↑', 'ArrowUp', 0, -1],
      ['↓', 'ArrowDown', 0, 1],
      ['→', 'ArrowRight', 1, 0],
    ];
    for (const [name, key, x, y] of dirs) {
      const move = () => {
        s.x += x * 5;
        s.y += y * 5;
        draw();
      };
      button(name, move);
      hotkeys({ [key]: move });
    }
    button('Origin', () => {
      s.x = s.y = 0;
      draw();
    });
    const cells = Array.from({ length: 81 }, (_, i) => {
      const b = button('', () => pick(i, flag), grid);
      b.oncontextmenu = (e) => {
        e.preventDefault();
        pick(i, true);
      };
      return b;
    });
    const pos = (i) => [s.x + (i % 9) - 4, s.y + Math.floor(i / 9) - 4];
    const target = () => 30 + (Arcade.day() % 5) * 10;
    function pick(i, mark) {
      const [x, y] = pos(i),
        k = [x, y];
      let earned = 0;
      if (s.daily !== Arcade.day()) {
        s.daily = Arcade.day();
        s.goal = 0;
      }
      if (mark) {
        if (!s.map[k]) s.map[k] = 2;
        else if (s.map[k] === 2) delete s.map[k];
      } else {
        const before = s.gems;
        earned = M.reveal(s, x, y);
        if (earned < 0) {
          if (s.goal < target()) s.goal = 0;
          say('Mine hit. The crater stays on your map.');
        } else if (earned)
          say((s.gems > before ? 'Gem discovered! ' : '') + 'Revealed ' + earned + ' safe tiles.');
        s.goal += Math.max(0, earned);
      }
      draw(Math.max(0, earned));
    }
    function draw(earned = 0) {
      const biome = ['Basalt', 'Moss', 'Ice', 'Ochre'][
        M.hash(Math.floor(s.x / 20), Math.floor(s.y / 20), 19) % 4
      ];
      metrics(
        ['Safe', s.safe],
        ['Gems', s.gems],
        ['Craters', s.blasts],
        ['Daily streak', Math.min(s.daily === Arcade.day() ? s.goal : 0, target()) + ' / ' + target()],
      );
      cells.forEach((b, i) => {
        const [x, y] = pos(i),
          v = s.map[[x, y]],
          n = M.nearby(s, x, y);
        b.textContent = v === 1 ? n || '' : v === 2 ? '⚑' : v === 3 ? '✹' : '';
        b.className = v === 1 ? 'open' : v === 2 ? 'flag' : v === 3 ? 'hole' : '';
        b.style.backgroundColor = !v
          ? ['#424b68', '#34675c', '#3b6280', '#825034'][
              M.hash(Math.floor(x / 20), Math.floor(y / 20), 19) % 4
            ]
          : '';
        b.style.color =
          v === 1 ? ['', '#9ec9ff', '#8ff6be', '#ff8671', '#f4a6fe', '#ffc86e'][Math.min(5, n)] : '';
        if (v === 1 && M.gem(s, x, y)) b.classList.add('gem');
        b.setAttribute(
          'aria-label',
          x +
            ', ' +
            y +
            ' ' +
            (v === 1 ? n + ' nearby' : v === 2 ? 'flagged' : v === 3 ? 'crater' : 'covered'),
        );
      });
      grid.dataset.label = biome + '   /   ' + s.x + ', ' + s.y;
      score(s.safe, earned);
    }
    say(
      s.first
        ? 'Your first tile is safe. Explore beyond the edges with the arrows.'
        : 'Map restored. Use the arrows to explore.',
    );
    draw();
  };
  M.games.dig = ({ s, el, stage, button, say, guide, metrics, score }) => {
    guide(
      'Excavate each era of the web. A first tap brushes away dirt and the second uncovers a tile. Numbers point to artifacts in the eight adjacent cells. Clear each trio to go deeper. Your museum stays in this browser.',
    );
    const eras = [
      'Social web · 2010',
      'Blogosphere · 2004',
      'Personal pages · 1998',
      'Early web · 1993',
    ];
    const items = [
      'Like counter',
      'Looping clip',
      'Filter pack',
      'Blogroll',
      'RSS reader',
      'Guestbook',
      'Visitor counter',
      'Animated mail',
      'Blink tag',
      'Text browser',
      'Link directory',
      'First bookmark',
    ];
    const grid = el('div', stage, undefined, 'diggrid'),
      museum = el('div', stage, undefined, 'museum');
    const tools = button('Brush mode', () => {
      s.brush = s.brush ? 0 : 1;
      draw();
    });
    const deeper = button('Next layer ↓', () => {
      s.layer++;
      s.tiles.fill(0);
      s.brush = 0;
      draw();
    });
    function finds() {
      return items.filter((_, i) => s.finds & (1 << i));
    }
    function relic(i) {
      return [3, 17, 38].map((n) => (n + 7 * s.layer) % 40).indexOf(i);
    }
    function tap(i) {
      if (s.finds === 4095) return;
      const cells = s.brush ? [i, i - 1, i + 1, i - 8, i + 8] : [i];
      for (const j of cells) {
        if (j < 0 || j >= 40 || Math.abs((j % 8) - (i % 8)) > 1 || s.tiles[j] === 2) continue;
        s.tiles[j] = s.brush ? 1 : s.tiles[j] + 1;
        if (s.tiles[j] === 2 && relic(j) >= 0) {
          const k = s.layer * 3 + relic(j);
          s.finds |= 1 << k;
        }
      }
      draw();
    }
    const cells = Array.from({ length: 40 }, (_, i) => button('', () => tap(i), grid));
    function draw() {
      const n = finds().length;
      metrics(['Era', eras[s.layer] || 'Archive'], ['Collection', n + ' / 12']);
      museum.textContent = finds().join('  ·  ') || 'Your museum is empty.';
      tools.textContent = s.brush ? 'Switch to dig' : 'Switch to wide brush';
      deeper.disabled = n < 3 * (s.layer + 1) || s.layer === 4;
      cells.forEach((b, i) => {
        let count = 0;
        for (let j = 0; j < 40; j++)
          if (
            j !== i &&
            Math.abs((j % 8) - (i % 8)) <= 1 &&
            Math.abs((j >> 3) - (i >> 3)) <= 1 &&
            relic(j) >= 0
          )
            count++;
        b.className = 'soil' + s.tiles[i];
        b.textContent = s.tiles[i] === 2 ? (relic(i) >= 0 ? '◆' : count) : s.tiles[i] === 1 ? '░' : '▓';
        b.setAttribute('aria-label', 'Tile ' + (i + 1) + ' ' + b.textContent);
      });
      if (n === 12) {
        say('All four eras recovered. Your collection is complete.');
        deeper.hidden = tools.hidden = true;
      } else if (!deeper.disabled) say('Layer cleared. Descend into the next era.');
      else if (s.brush) say('Wide brush clears loose dirt. Switch to dig to uncover a tile.');
      else say('Dig twice. Numbers show nearby artifacts.');
      score(n);
    }
    draw();
  };
  M.games.button = ({ s, stage, el, button, metrics, score, guide, say }) => {
    guide(
      'Press the button 250 times. Watch it change size, color and position every 50 presses. Your progress saves after each press.',
    );
    const pad = el('div', stage, undefined, 'redroom');
    const b = button(
      'PUSH',
      () => {
        if (s.presses >= 250) return;
        s.presses++;
        draw(1);
      },
      pad,
      'bigred',
    );
    function draw(actions = 0) {
      const n = s.presses,
        chapter = Math.min(5, Math.floor(n / 50));
      const labels = ['PUSH', 'AGAIN', 'DON’T', 'PING', '?', '✓'];
      metrics(['Presses', n], ['Chapter', chapter + 1 + ' / 6']);
      b.textContent = labels[chapter];
      b.disabled = n >= 250;
      b.style.setProperty('--turn', n * 4 + 'deg');
      b.style.translate =
        chapter === 1 || chapter === 4
          ? ((n * 83) % 110) - 55 + 'px ' + (((n * 31) % 85) - 42) + 'px'
          : '';
      b.style.scale =
        chapter === 2
          ? String(1 - 0.55 * ((n - 100) / 50))
          : chapter === 3
            ? String(0.8 + (n % 6) * 0.07)
            : '1';
      pad.style.background =
        'repeating-radial-gradient(circle at center, transparent 0 ' +
        (15 + (n % 29)) +
        'px, #ffffff15 ' +
        (16 + (n % 29)) +
        'px ' +
        (18 + (n % 29)) +
        'px)';
      say(
        [
          'The room is listening.',
          'It spotted an escape route. Catch it.',
          'The button is disappearing.',
          'A pulse answers every press.',
          'Almost through. The room is coming apart.',
          'The button was a door. Welcome to the other side.',
        ][chapter],
      );
      score(n, actions);
    }
    draw();
  };
  M.games.echo = ({ button, el, stage, metrics, score, guide, say, hotkeys }) => {
    guide(
      'Watch the colored keys. Repeat the pattern using the pads or number keys 1–4. One new note joins each round.',
    );
    let seq = [],
      index = 0,
      playing = false;
    const board = el('div', stage, undefined, 'pads');
    const pads = ['#ff827f', '#e7da80', '#70e6cd', '#81b1ff'].map((c, i) => {
      const b = button(i + 1, () => hit(i), board);
      b.style.setProperty('--pad', c);
      hotkeys({ [i + 1]: () => hit(i) });
      return b;
    });
    function flash(i) {
      pads[i].classList.add('lit');
      setTimeout(() => pads[i].classList.remove('lit'), 330);
    }
    const start = button('Start sequence', () => {
      seq = [];
      next();
    });
    function next() {
      start.disabled = true;
      playing = false;
      index = 0;
      seq.push(Math.floor(Math.random() * 4));
      say('Watch closely…');
      metrics(['Round', seq.length], ['Length', seq.length]);
      seq.forEach((v, i) => setTimeout(() => flash(v), 550 * i + 400));
      setTimeout(
        () => {
          playing = true;
          say('Your turn.');
        },
        550 * seq.length + 400,
      );
    }
    function hit(i) {
      if (!playing) return;
      flash(i);
      if (seq[index++] !== i) {
        playing = false;
        say('Pattern broken. Play again.');
        start.disabled = false;
        return;
      }
      if (index === seq.length) {
        score(seq.length, 1);
        playing = false;
        if (seq.length === 8) {
          say('Perfect echo!');
          start.disabled = false;
        } else setTimeout(next, 500);
      }
    }
    say('Start a sequence, then repeat the flashes.');
    metrics(['Rounds', 0]);
  };
})();
