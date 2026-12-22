(function (root) {
  'use strict';
  const labels = ['Water', 'Grass', 'Pine', 'Pond', 'Cabin', 'Flowers', 'Beacon'];
  const colors = ['#277c9a', '#77c67b', '#5fbb73', '#49acd5', '#93cd75', '#99d67a', '#ffcf82'];
  function initial() {
    const a = Array(121).fill(0);
    for (const i of [38, 48, 49, 50, 58, 59, 61, 62, 70, 71, 72, 82]) a[i] = 1;
    a[60] = 6;
    a[48] = 2;
    a[72] = 3;
    return a;
  }
  function neighbors(i) {
    return [-11, -1, 1, 11]
      .map((d) => i + d)
      .filter((j) => j >= 0 && j < 121 && Math.abs((j % 11) - (i % 11)) <= 1);
  }
  function legal(a, i, k) {
    if (i < 0 || i >= 121 || k < 1 || k > 5 || a[i] === k || a[i] === 6) return false;
    return !!a[i] || (k === 1 && neighbors(i).some((j) => a[j]));
  }
  function census(a) {
    let cabins = 0,
      gardens = 0,
      groves = 0;
    for (const [i, t] of a.entries()) {
      const n = neighbors(i).map((j) => a[j]);
      if (t === 4 && n.includes(2) && n.includes(3)) cabins++;
      if (t === 5 && n.includes(3)) gardens++;
      if (t === 2 && n.filter((v) => v === 2).length >= 2) groves++;
    }
    return { cabins, gardens, groves, points: cabins * 5 + gardens * 2 + groves * 3 };
  }
  function island(u) {
    const { s, guide, score, metrics, button, say, canvas, keys, el, stage, hotkeys } = u;
    const { c, rect, dot, text, bg, point } = canvas(
      'Island survey. Select a tile and preview one public edit or play a private planning challenge.',
      616,
      514,
    );
    let chosen = 49,
      kind = 4,
      world = null,
      grid = initial(),
      practice = false,
      undo = [],
      status = 'Connecting…',
      pending = false;
    const coord = (i) => String.fromCharCode(65 + (i % 11)) + (1 + Math.floor(i / 11));
    const panel = el('div', stage, undefined, 'recipe-list');
    const paints = labels.slice(1, 6).map((v, i) =>
      button(
        v,
        () => {
          kind = i + 1;
          update();
        },
        panel,
      ),
    );
    const place = button(
      'Place',
      async () => {
        if (!legal(grid, chosen, kind) || pending) return;
        if (practice) {
          if (undo.length === 6) return;
          undo.push(grid.slice());
          grid[chosen] = kind;
          const result = census(grid);
          if (undo.length === 6) {
            s.best = Math.max(s.best, result.points);
            say(
              result.points >= 16
                ? 'Survey passed! Try to beat ' + s.best + ' points.'
                : 'You scored ' + result.points + '. Undo or start another survey.',
            );
            score(s.best);
          }
        } else {
          const tile = chosen,
            value = kind,
            previous = grid[tile];
          pending = true;
          update();
          const ok = await connection.request({ tile, previous, value });
          pending = false;
          if (ok) {
            s.changes++;
            score(s.best);
            say(
              labels[value] +
                ' placed at ' +
                coord(tile) +
                '. Everyone can see it. Try a private survey while you wait.',
            );
          }
        }
        update();
      },
      keys,
      'primary',
    );
    const toggle = button('Private survey', () => {
      practice = !practice;
      if (practice) {
        grid = initial();
        undo = [];
        chosen = 49;
        kind = 4;
        say('Six changes. Aim for 16 points. Try placing a pond and pine beside a cabin.');
      } else {
        grid = world?.tiles || initial();
        say('Back on the shared island. Choose a tile to preview a change.');
      }
      update();
    });
    const back = button('Undo', () => {
      grid = undo.pop();
      update();
    });
    const retry = button('New survey', () => {
      grid = initial();
      undo = [];
      update();
      say('New private survey. Aim for 16 points.');
    });
    button('Scoring', () =>
      say(
        'Cabin beside both pond and pine +5. Flowers beside pond +2. Pine with two pine neighbors +3. Only shared edges count.',
      ),
    );
    const connection = root.Cabinets.coast(u, ({ world: w, seconds, busy, failed }) => {
      world = w;
      if (!practice && world) grid = world.tiles;
      status = busy
        ? 'Syncing…'
        : failed
          ? 'Offline'
          : !world
            ? 'Connecting…'
            : seconds
              ? 'Reset in ' + Math.ceil(seconds / 60) + 'm'
              : 'One change ready';
      update();
    });
    guide(
      'One island shared by all visitors. Make one change per browser per UTC day. Select any tile, then a material. A gold border marks a valid choice and the button previews its point change. Pink means that tile cannot accept the material. Extend the coast with grass. The beacon stays fixed. Use arrows and 1–5 or tap. Private survey gives you six edits on a separate map. Score 16 there to earn the badge. A shared change never uses a survey move.',
    );
    function update() {
      const possible = legal(grid, chosen, kind);
      const p = census(grid),
        copy = grid.slice();
      if (possible) copy[chosen] = kind;
      const plus = census(copy).points - p.points;
      metrics(
        [
          practice ? 'Survey' : 'Community',
          practice
            ? 6 - undo.length + ' left'
            : world
              ? world.moves + (world.moves === 1 ? ' edit' : ' edits')
              : '—',
        ],
        ['Habitat', p.points],
        ['Survey best', s.best],
        ['Your edits', s.changes],
      );
      paints.forEach((b, i) => b.setAttribute('aria-pressed', i + 1 === kind));
      place.textContent =
        (practice ? 'Place ' : 'Publish ') +
        labels[kind] +
        ' · ' +
        coord(chosen) +
        (plus ? ' (' + (plus > 0 ? '+' : '') + plus + ')' : '');
      place.disabled = pending || !possible || (practice ? undo.length >= 6 : !connection.available());
      toggle.disabled = pending;
      toggle.textContent = practice ? 'Shared island' : 'Private survey';
      back.hidden = retry.hidden = !practice;
      back.disabled = !undo.length;
      draw(0);
    }
    function draw(t) {
      bg('#17536d');
      rect(0, 0, 616, 42, '#12364b');
      text(practice ? 'PRIVATE SURVEY' : status.toUpperCase(), 18, 21, 18, '#fff', 'left');
      text(coord(chosen) + ' · ' + labels[grid[chosen]], 594, 21, 19, '#ffebbb', 'right');
      for (let i = 0; i < 121; i++) {
        const x = 88 + (i % 11) * 40,
          y = 51 + Math.floor(i / 11) * 40,
          k = grid[i];
        rect(x, y, 39, 39, colors[k]);
        if (!k) {
          if (neighbors(i).some((j) => grid[j])) rect(x, y, 39, 39, '#46b6be');
          rect(x + 12 + 4 * Math.sin(i + t * 0.002), y + 17, 14, 3, '#bafaff6e');
        } else {
          if (neighbors(i).some((j) => !grid[j])) rect(x, y + 34, 39, 5, '#f4cc87');
          if (k === 2) {
            rect(x + 17, y + 20, 6, 14, '#784c39');
            for (let j = 0; j < 4; j++)
              rect(x + 5 + 3 * j, y + 21 - 5 * j, 30 - 6 * j, 7, j === 3 ? '#30785f' : '#205647');
          }
          if (k === 3) {
            rect(x, y, 39, 39, '#86d678');
            dot(x + 19, y + 19, 16, '#3379c2');
            rect(x + 10, y + 15, 18, 4, '#83e3ef');
          }
          if (k === 4) {
            rect(x + 8, y + 14, 24, 19, '#fff1b2');
            rect(x + 16, y + 23, 8, 10, '#9a6350');
            for (let j = 0; j < 6; j++) rect(x + 4 + j * 2, y + 14 - j * 2, 32 - j * 4, 4, '#b24c49');
          }
          if (k === 5)
            for (let j = 0; j < 5; j++)
              dot(x + 8 + ((j * 7) % 25), y + 7 + ((j * 11) % 25), 5, j % 2 ? '#ff749f' : '#fff2ab');
          if (k === 6) {
            rect(x + 12, y + 10, 16, 24, '#fff');
            rect(x + 12, y + 20, 16, 7, '#c84252');
            rect(x + 7, y + 6, 26, 9, '#713346');
            dot(x + 20, y + 11, 5, '#ffeb86');
          }
        }
        if (i === chosen) {
          for (let j = 0; j < 4; j++) {
            const col = legal(grid, i, kind) ? '#fff7a3' : '#ff9da5';
            rect(x + j * 10, y, 7, 4, col);
            rect(x + j * 10, y + 35, 7, 4, col);
            rect(x, y + j * 10, 4, 7, col);
            rect(x + 35, y + j * 10, 4, 7, col);
          }
        }
      }
      for (let i = 0; i < 11; i++) {
        text(String.fromCharCode(65 + i), 108 + i * 40, 502, 16, '#bbebff');
        text(i + 1, 67, 71 + i * 40, 16, '#bbebff');
      }
    }
    c.onpointerdown = (e) => {
      const [x, y] = point(e);
      if (x >= 88 && x < 528 && y >= 51 && y < 491) {
        chosen = Math.floor((x - 88) / 40) + 11 * Math.floor((y - 51) / 40);
        update();
      }
    };
    const map = {};
    for (const [key, d] of Object.entries({ Left: -1, Right: 1, Up: -11, Down: 11 }))
      map['Arrow' + key] = () => {
        if (neighbors(chosen).includes(chosen + d)) {
          chosen += d;
          update();
        }
      };
    for (let i = 1; i < 6; i++)
      map[i] = () => {
        kind = i;
        update();
      };
    hotkeys(map);
    score(s.best);
    say('Pick a tile and material. Only Publish changes the shared island.');
    connection.start();
    u.loop((dt, t) => {
      connection.tick();
      draw(t);
    });
  }
  if (typeof module !== 'undefined') module.exports = { island, legal, initial, census, neighbors };
  else root.Cabinets.games.island = island;
})(globalThis);
