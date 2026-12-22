(function (root) {
  'use strict';
  const pages = [
    [
      'Sunset post',
      ['LOGO', 'MENU', 'PHOTO', 'STORY', 'LIKE', 'SHARE', 'LINKS', 'ABOUT'],
      '#ffbc84',
      9,
      2.4,
    ],
    [
      'Weather wire',
      ['MAP', 'RADAR', 'WIND', 'TEMP', 'RAIN', 'ALERT', 'TIDES', 'MOON'],
      '#78cbfa',
      13,
      1.94,
    ],
    [
      'Sticker shop',
      ['SHOP', 'CART', 'PATCH', 'VINYL', 'PRICE', 'ORDER', 'HELP', 'LOGIN'],
      '#acf49b',
      16,
      1.6,
    ],
    [
      'Music blog',
      ['BAND', 'TOUR', 'COVER', 'LYRICS', 'PLAY', 'PAUSE', 'DATES', 'STORE'],
      '#fc8fc4',
      20,
      1.38,
    ],
    [
      'Orbit news',
      ['LIVE', 'TRACK', 'EARTH', 'FEED', 'CREW', 'DOCK', 'DATA', 'RADIO'],
      '#bda0ff',
      24,
      1.18,
    ],
  ];
  const home = (i) => [163 + (i % 2) * 294, 80 + Math.floor(i / 2) * 78];
  function start(level) {
    return {
      level,
      clock: 0,
      spawn: 0.7,
      queue: 0,
      hp: 3,
      points: 0,
      combo: 0,
      fixed: 0,
      ice: 2,
      frozen: 0,
      parts: [],
      held: null,
      won: false,
      lost: false,
    };
  }
  function take(a, id) {
    if (a.lost || a.won || a.held) return false;
    const p = a.parts.find((v) => v.id === id);
    if (!p || p.warn > 0) return false;
    if (p.bug) {
      a.parts.splice(a.parts.indexOf(p), 1);
      a.points += 150;
      a.ice = Math.min(3, a.ice + 1);
      return true;
    }
    a.held = p;
    return true;
  }
  function place(a, id) {
    const p = a.held;
    if (!p) return false;
    if (id !== p.id) {
      a.combo = 0;
      return false;
    }
    a.parts.splice(a.parts.indexOf(p), 1);
    a.held = null;
    a.combo++;
    a.fixed++;
    a.points += Math.round(100 + Math.min(5, a.combo) * 15 + Math.max(0, 500 - p.y) * 0.15);
    return true;
  }
  function chill(a) {
    if (a.ice && a.frozen <= 0 && !a.lost && !a.won) {
      a.ice--;
      a.frozen = 2.5;
      return true;
    }
    return false;
  }
  function tick(a, dt, rng = Math.random) {
    if (a.won || a.lost) return;

    if (a.frozen > 0) {
      a.frozen = Math.max(0, a.frozen - dt);
      return;
    }
    a.clock += dt;
    a.spawn -= dt;
    const [, , , count, interval] = pages[a.level];
    if (a.spawn <= 0 && a.queue < count) {
      const available = Array.from({ length: 8 }, (_, i) => i).filter((i) =>
        a.parts.every((p) => p.id !== i),
      );
      if (available.length) {
        const id = available[Math.floor(rng() * available.length)],
          [x, y] = home(id);
        a.parts.push({ x, y, id, v: 30, wobble: rng() * 6, warn: 0.55, bug: false });
        a.queue++;
        a.spawn = interval;
        if (a.level > 0 && a.queue % 4 === 0 && !a.parts.some((p) => p.bug))
          a.parts.push({ x: 310, y: 68, id: 8, warn: 0, bug: true, v: 76, wobble: 0 });
      }
    }
    for (const p of a.parts) {
      if (p.warn > 0) {
        p.warn -= dt;
        continue;
      }
      if (p === a.held) continue;
      p.v += dt * (26 + 6 * a.level);
      p.y += p.v * dt;
      p.x = home(p.id)[0] + Math.sin(a.clock * (1.7 + 0.4 * a.level) + p.wobble) * (22 + 10 * a.level);
      if (p.bug) p.x = 310 + Math.sin(a.clock * 2) * 89;
      if (p.y > 496 && !p.bug) {
        a.hp = Math.max(0, a.hp - 1);
        a.combo = 0;
      }
    }
    a.parts = a.parts.filter((p) => p.y <= 496);
    a.lost = !a.hp;
    a.won = !a.lost && a.queue === count && a.parts.every((p) => p.bug);
    if (a.won) a.points += a.hp * 250;
    if (a.lost) a.held = null;
  }
  function melt(u) {
    const { button, guide, say, metrics, score, canvas, hotkeys, loop, s } = u;
    const { c, bg, rect, text, line, dot, point } = canvas(
      'Repair the melting page by matching numbered blocks',
      620,
      536,
    );
    let level = Math.min(s.cleared, 4),
      a = start(level),
      running = false,
      paused = false,
      drag = null;
    guide(
      'Catch a falling block, then tap its numbered outline to put it back. You can also drag, or press the block number twice. A flashing block is about to fall. You can hold one block safely. Miss three and the page crashes. From page 2, catch the snowflake for an extra freeze. F freezes time for 2.5 seconds. P pauses.',
    );
    function sync() {
      const active = running && !paused;
      play.hidden = running;
      ice.disabled = !active || !a.ice || a.frozen > 0;
      pause.disabled = !running;
      prev.disabled = running || level === 0;
      next.disabled = running || level >= Math.min(4, s.cleared);
      metrics(
        ['Page', level + 1 + ' / 5'],
        ['Health', '♥'.repeat(a.hp) || '—'],
        ['Falls', a.queue + ' / ' + pages[level][3]],
        ['Score', a.points],
      );
      const label = 'Freeze × ' + a.ice;
      if (ice.textContent !== label) ice.textContent = label;
    }
    function select(n) {
      level = n;
      a = start(n);
      play.textContent = 'Start repair';
      say(pages[level][0] + ' · Best ' + s.best[level]);
      sync();
    }
    const play = button(
      'Start repair',
      () => {
        a = start(level);
        running = true;
        paused = false;
        drag = null;
        pause.textContent = 'Pause';
        say('Catch a loose block, then tap its matching outline.');
        sync();
      },
      u.keys,
      'primary',
    );
    const ice = button('Freeze', () => {
        if (running && !paused) {
          chill(a);
          sync();
        }
      }),
      pause = button('Pause', () => {
        if (!running) return;
        paused = !paused;
        drag = null;
        pause.textContent = paused ? 'Resume' : 'Pause';
        sync();
      });
    const prev = button('‹ Page', () => select(level - 1)),
      next = button('Next page ›', () => select(level + 1));
    function input(id) {
      if (!running || paused) return;
      if (a.held) {
        if (place(a, id)) say('Repaired! ' + a.combo + ' in a row.');
        else say('Match the number on the held block.');
      } else if (take(a, id))
        say(
          id === 8
            ? 'Cold patch collected.'
            : 'Return ' + pages[level][1][id] + ' to slot ' + (id + 1) + '.',
        );
      sync();
    }
    hotkeys({
      f: () => ice.click(),
      p: () => pause.click(),
      ...Object.fromEntries(Array.from({ length: 9 }, (_, i) => [i + 1, () => input(i)])),
    });
    function slot(x, y) {
      for (let i = 0; i < 8; i++) {
        const [a, b] = home(i);
        if (Math.abs(x - a) <= 144 && Math.abs(y - b) <= 39) return i;
      }
      return -1;
    }
    c.onpointerdown = (e) => {
      if (!running || paused) return;
      const [x, y] = point(e);
      if (a.held) {
        input(slot(x, y));
        return;
      }
      const p = a.parts
        .filter((p) => p.warn <= 0 && Math.abs(x - p.x) < (p.bug ? 47 : 125) && Math.abs(y - p.y) < 41)
        .sort((p, q) => Math.abs(p.y - y) - Math.abs(q.y - y))[0];
      if (!p) return;
      input(p.id);
      if (a.held) {
        drag = { x, y, from: [x, y] };
        c.setPointerCapture(e.pointerId);
      }
    };
    c.onpointermove = (e) => {
      if (drag) [drag.x, drag.y] = point(e);
    };
    c.onpointerup = (e) => {
      if (!drag) return;
      const [x, y] = point(e),
        [i, j] = drag.from;
      drag = null;
      if (Math.hypot(x - i, y - j) > 10 && slot(x, y) !== -1) input(slot(x, y));
    };
    c.onlostpointercapture = c.onpointercancel = () => (drag = null);
    function block(i, x, y, fall, warning) {
      const color = pages[level][2];
      const col = warning ? '#ffda60' : fall ? '#ff748c' : color;
      const w = fall ? 204 : 276;
      rect(x - w / 2 + 4, y - 23, w, 56, '#0c112e83');
      rect(x - w / 2, y - 28, w, 56, fall ? col : '#303554');
      rect(x - w / 2, y - 28, fall ? 43 : 49, 56, fall ? '#872c61' : col);
      text(i + 1, x - w / 2 + 22, y, 28, fall ? '#fff' : '#252346');
      text(pages[level][1][i], x + 22, y, 24, fall ? '#29172b' : warning ? '#ffda60' : '#f7efe4');
      if (!fall) {
        const ax = x + w / 2 - 45;
        if (i === 1) {
          for (const j of [-1, 0, 1]) rect(ax, y + j * 8, 23, 4, col);
        } else if (i === 2) {
          rect(ax - 6, y - 13, 32, 26, col);
          dot(ax + 15, y - 6, 4, '#303554');
          line(ax, y + 7, ax + 7, y - 2, '#303554', 4);
          line(ax + 7, y - 2, ax + 18, y + 8, '#303554', 4);
        } else if (i === 3 || i === 6) {
          for (const j of [-1, 0, 1]) rect(ax - 4, y + j * 7, j === 1 ? 16 : 28, 3, col);
        } else text(['✦', '', '', '', '♥', '↗', '', '?'][i], ax + 10, y, 24, col);
      }
      if (warning) text('!', x + w / 2 - 18, y, 30, '#ffda60');
      if (fall)
        for (let j = 0; j < 4; j++)
          rect(x - 86 + j * 48, y + 26, 9, 8 + 8 * Math.sin(j + a.clock * 9), col);
    }
    function draw() {
      bg('#14152c');
      const color = pages[level][2];
      rect(12, 6, 596, 30, color);
      text(pages[level][0].toUpperCase() + '  /  ' + (level + 1), 310, 22, 20, '#191a33');
      for (let i = 0; i < 8; i++) {
        const [x, y] = home(i),
          p = a.parts.find((p) => p.id === i);
        if (!p || p.warn > 0) {
          block(i, x + (p ? 4 * Math.sin(a.clock * 50) : 0), y, false, !!p);
          continue;
        }
        const col = p === a.held ? '#77fff5' : '#ef7396';
        rect(x - 138, y - 28, 276, 56, col);
        rect(x - 135, y - 25, 270, 50, '#191a30');
        text('↳ ' + (i + 1), x, y, 25, col);
      }
      for (let x = 0; x < 620; x += 12) {
        const y = 493 + 5 * Math.sin(x / 42 + a.clock * 3);
        rect(x, y, 12, 50, a.frozen ? '#408dbd' : '#af3760');
        rect(x, y, 12, 4, a.frozen ? '#84f4ff' : '#ff9268');
      }
      for (const p of a.parts)
        if (p.warn <= 0 && p !== a.held) {
          if (p.bug) {
            dot(p.x, p.y, 36, '#78edff');
            text('❄9', p.x, p.y, 26, '#1a2949');
          } else block(p.id, p.x, p.y, true, false);
        }
      if (a.held) block(a.held.id, drag ? drag.x : 310, drag ? drag.y : 439, true, false);
      if (a.frozen) rect(0, 0, (620 * a.frozen) / 2.5, 7, '#91fbff');
      text(a.frozen ? 'TIME FROZEN' : 'CHAIN × ' + a.combo, 310, 516, 19);
      if (!running || paused) {
        rect(67, 170, 486, 118, '#11132afa');
        text(
          paused ? 'Paused' : a.lost ? 'Page crashed' : a.won ? 'Page saved!' : pages[level][0],
          310,
          208,
          34,
          color,
        );
        text(
          a.won || a.lost
            ? a.fixed + ' repaired · ' + a.points + ' pts'
            : 'Catch a block • Return it by number',
          310,
          252,
          20,
        );
      }
    }
    select(level);
    loop((dt) => {
      if (running && !paused) {
        tick(a, dt);
        if (a.won || a.lost) {
          running = false;
          drag = null;
          play.textContent = 'Replay page';
          if (a.won) {
            s.cleared = Math.max(level + 1, s.cleared);
            s.best[level] = Math.max(s.best[level], a.points);
          }
          score(s.cleared, 1);
          say(
            a.won
              ? level === 4
                ? 'All five sites back online!'
                : 'Page restored. Next page unlocked.'
              : 'Three pieces lost. Freeze the page when it gets crowded.',
          );
        }
        sync();
      }
      draw();
    });
  }
  if (typeof module !== 'undefined')
    module.exports = { melt, pages, start, tick, chill, take, place, home };
  else root.Cabinets.games.melt = melt;
})(globalThis);
