(function (root) {
  'use strict';
  const DAY = 86400000;
  const milestones = [
    [0, 'First light', 'A brass clock arrives with no hands.'],
    [1, 'First tide', 'Overnight, tide marks have drawn a door in the stone.'],
    [7, 'Seven bells', 'The schoolchildren cast a bell from seven spoons.'],
    [30, 'Lantern fleet', 'Little boats carry lanterns to the horizon.'],
    [90, 'Root cellar', 'The first seeds have slept through a season.'],
    [180, 'Solstice fair', 'A stranger opens a stall selling yesterday’s rain.'],
    [-1, 'First anniversary', 'The clock gains a minute hand. Everyone stops to watch it move.'],
    [-2, 'Twin bridges', 'The far shore is close enough to visit on a bicycle.'],
    [-5, 'Paper atlas', 'A cartographer presses flowers between the pages.'],
    [-10, 'Decade radio', 'The oldest voices on the island take turns reading the news.'],
    [-20, 'Second generation', 'The children of the first settlers become keepers.'],
    [-25, 'Silver harbor', 'The sky fills with kites made from silver wrappers.'],
    [-40, 'Third generation', 'An old melody survives inside a new lullaby.'],
    [-50, 'Half a sky', 'Two generations meet on a bridge, each with a different name for it.'],
    [-60, 'Fourth generation', 'The keepers open a greenhouse inside the oldest hall.'],
    [-75, 'Tide archive', 'The shoreline has shifted. The first pier is now a garden path.'],
    [-80, 'Fifth generation', 'The first family names return as names of streets.'],
    [-100, 'A century', 'The clock gains an hour hand. A hundred years have passed.'],
  ];
  const names = ['Orchard', 'Cottage', 'Library', 'Pond'],
    colors = ['#85d897', '#e9886b', '#cfadff', '#69d2ed'],
    gold = '#ffe698',
    ink = '#182338';
  function when(birth, i) {
    const offset = milestones[i][0];
    if (offset >= 0) return birth + DAY * offset;
    const d = new Date(birth),
      month = d.getUTCMonth();
    d.setUTCFullYear(d.getUTCFullYear() - offset);
    if (d.getUTCMonth() !== month) d.setUTCDate(0);
    return d.getTime();
  }
  function advance(s, now) {
    if (!s.born || now <= s.last) return 0;
    const old = s.era;
    s.last = now;
    while (s.era + 1 < milestones.length && now >= when(s.born, s.era + 1)) s.era++;
    return s.era - old;
  }
  const hand = (s, i) => 1 + ((Math.floor(i / 4) * 3 + Math.floor(i % 4) + s.yearbook) % 4);
  function neighbors(i) {
    return [i - 1, i + 1, i - 6, i + 6].filter(
      (j) => j >= 0 && j < 36 && Math.abs((j % 6) - (i % 6)) <= 1,
    );
  }
  function value(grid) {
    // Homes need water, food and learning. Every pond protects a grove.
    let n = 0;
    for (let i = 0; i < 36; i++) {
      const adj = neighbors(i).map((j) => grid[j]);
      if (grid[i] === 2)
        n += (adj.includes(1) ? 2 : 0) + (adj.includes(3) ? 3 : 0) + (adj.includes(4) ? 2 : 0);
      if (grid[i] === 1 && adj.includes(4)) n += 2;
      if (grid[i] === 3 && [1, 2, 4].every((type) => adj.includes(type))) n += 2;
    }
    return n;
  }
  function put(s, i) {
    if (!s.born || !Number.isInteger(i) || i < 0 || i >= 36 || s.grid[i] || s.order.length >= 36)
      return false;
    s.grid[i] = hand(s, s.order.length);
    s.order.push(i);
    return true;
  }
  function seal(s) {
    if (s.order.length !== 36) return false;
    const score = value(s.grid);
    s.best = Math.max(s.best, score);
    if (score >= s.crown) {
      s.crown = score;
      s.city = s.grid.slice();
    }
    s.yearbook++;
    s.grid.fill(0);
    s.order = [];
    return true;
  }
  function century(u) {
    const { s, canvas, button, say, score, guide, metrics, hotkeys, loop, stage, el } = u;
    const { c, rect, dot, text, line, point, ctx } = canvas(
      'The island over a century. Choose empty squares in a six by six town plan to place the next building.',
      760,
      425,
    );
    const panel = el('div', stage, undefined, 'story-paper'),
      head = el('h2', panel),
      body = el('div', panel, undefined, 'story-choices');
    let bonuses = [],
      cursor = 14,
      page = s.era,
      show = false,
      lastCheck = 0;
    function start() {
      if (s.born) return;
      s.born = s.last = Date.now();
      refresh();
      say('The clock has started. Your first anniversary is ' + date(when(s.born, 6)) + '.');
    }
    const begin = button('Start the clock', start);
    const undo = button('Undo', () => {
      if (s.order.length) s.grid[s.order.pop()] = 0;
      refresh();
    });
    const file = button('Archive plan', () => {
      const pts = value(s.grid);
      if (seal(s)) {
        show = false;
        refresh();
        say('Plan archived · ' + pts + ' harmony. The strongest town stays on the island.');
      }
    });
    const prev = button('‹ Earlier', () => {
      page--;
      refresh();
    });
    const next = button('Later ›', () => {
      page++;
      refresh();
    });
    const current = button('Today', () => {
      page = s.era;
      refresh();
    });
    const city = button('View town', () => {
      show = !show;
      refresh();
    });
    const date = (ts) => new Date(ts).toISOString().slice(0, 10);
    function choose(i) {
      if (i < 0 || i > 35 || show) return;
      if (!s.born) start();
      cursor = i;
      const old = value(s.grid);
      if (put(s, i)) {
        const gained = value(s.grid) - old;
        refresh();
        say(
          s.order.length === 36
            ? 'Plan full. Archive to keep this layout.'
            : (gained ? '+' + gained + ' harmony. ' : '') +
                'Next · ' +
                names[hand(s, s.order.length) - 1] +
                '.',
        );
      } else say('That lot is already occupied. Undo the last building or pick another lot.');
    }
    function refresh() {
      const now = s.last,
        age = s.born ? Math.max(0, Math.floor((now - s.born) / DAY)) : 0;
      const base = value(s.grid);
      bonuses = s.grid.map((v, i) => {
        if (v) return 0;
        const plan = s.grid.slice();
        plan[i] = hand(s, s.order.length);
        return value(plan) - base;
      });
      metrics(
        ['Days', u.fmt(age)],
        ['Chapters', s.born ? s.era + 1 + ' / 18' : '0 / 18'],
        ['Harmony', value(s.grid)],
        ['Record', s.best],
      );
      begin.hidden = !!s.born;
      undo.disabled = show || !s.order.length;
      file.disabled = show || s.order.length !== 36;
      prev.disabled = !page;
      next.disabled = page >= s.era;
      current.disabled = page === s.era;
      city.disabled = !s.yearbook;
      city.textContent = show ? 'Plan' : 'View town';
      body.replaceChildren();
      if (!s.born) {
        head.textContent = 'An island in real time';
        el(
          'div',
          body,
          'Start a 100-year clock or place the first building. Your town is playable immediately. The next chapter opens after a day.',
        );
      } else {
        const [, name, line] = milestones[page];
        head.textContent = name + ' · ' + date(when(s.born, page));
        el('div', body, line);
        if (!s.gifts[page])
          for (let i = 1; i <= 2; i++)
            button(
              i === 1 ? 'Plant a memory tree' : 'Raise a signal flag',
              () => {
                s.gifts[page] = i;
                refresh();
                say('A new landmark remains on the island.');
              },
              body,
            );
        else
          el(
            'div',
            body,
            s.gifts[page] === 1 ? 'A tree marks this chapter.' : 'A flag marks this chapter.',
          );
        if (s.era < 17)
          el(
            'div',
            body,
            'Next · ' +
              milestones[s.era + 1][1] +
              ' · ' +
              new Date(when(s.born, s.era + 1)).toISOString().slice(0, 16).replace('T', ' ') +
              ' UTC',
          );
      }
      score(s.best);
    }
    c.onpointerdown = (e) => {
      const [x, y] = point(e);
      if (x >= 380 && x < 740 && y >= 35 && y < 395)
        choose(Math.floor((y - 35) / 60) * 6 + Math.floor((x - 380) / 60));
    };
    function move(d) {
      if (neighbors(cursor).includes(cursor + d)) cursor += d;
    }
    hotkeys({
      ArrowLeft: () => move(-1),
      ArrowRight: () => move(1),
      ArrowUp: () => move(-6),
      ArrowDown: () => move(6),
      ' ': () => choose(cursor),
      z: () => undo.click(),
    });
    function build(v, x, y, z) {
      const tint = colors[v - 1];
      if (v === 1) {
        rect(x - 3 * z, y - 4 * z, 6 * z, 22 * z, '#a1674d');
        dot(x, y - 7 * z, 14 * z, tint);
        dot(x - 4 * z, y - 13 * z, 7 * z, '#c2e892');
      } else if (v === 4) {
        for (let a = -10; a <= 10; a += 2) {
          const w = Math.sqrt(100 - a * a) * 1.7;
          rect(x - w * z, y + a * z, w * 2 * z, z * 3, tint);
        }
        line(x - z * 10, y, x + z * 3, y, '#e2f8ff', 2);
      } else if (v) {
        rect(x - 15 * z, y - 10 * z, 30 * z, 29 * z, tint);
        rect(x - 4 * z, y + 4 * z, 8 * z, 15 * z, ink);
        for (let i = 0; i < 5; i++)
          rect(
            x - (19 - 3 * i) * z,
            y - (9 + 3 * i) * z,
            (38 - 6 * i) * z,
            z * 4,
            v === 2 ? '#943e54' : gold,
          );
        if (v === 3) rect(x - 11 * z, y - 7 * z, 22 * z, z * 5, ink);
      }
    }
    function draw(t) {
      const age = s.era,
        sky = ctx.createLinearGradient(0, 0, 0, 240);
      sky.addColorStop(0, age >= 10 ? '#352c62' : '#406498');
      sky.addColorStop(1, '#faa67c');
      rect(0, 0, 760, 425, sky);
      dot(259, 84, 42, gold);
      for (let i = 0; i < age * 4; i++) dot((i * 151) % 360, (i * 23) % 151, 1.5, gold);
      rect(0, 177, 760, 248, '#1c4969');
      for (let i = 0; i < 68; i++)
        rect(((i * 137) % 365) + Math.sin(t + i) * 9, 181 + ((i * 17) % 190), 24, 3, '#396b87');
      for (let y = 0; y < 14; y++)
        rect(
          20 + Math.abs(y - 7) * 11,
          165 + y * 11,
          316 - Math.abs(y - 7) * 22,
          12,
          y > 11 ? '#98594f' : '#688975',
        );
      const town = s.yearbook ? s.city : s.grid;
      for (let i = 0; i < 36; i++) build(town[i], 69 + (i % 6) * 43, 175 + Math.floor(i / 6) * 22, 0.65);
      for (let i = 0; i < 18; i++) {
        const a = 45 + (i % 9) * 33,
          b = i < 9 ? 153 : 321;
        if (s.gifts[i] === 1) build(1, a, b, 0.7);
        if (s.gifts[i] === 2) {
          line(a, b, a, b - 24, ink, 3);
          rect(a, b - 24, 17, 10, gold);
        }
      }
      text('GENERATION ' + (1 + Math.floor(Math.max(0, -milestones[age][0]) / 20)), 179, 29, 21, gold);
      const h = hand(s, s.order.length);
      rect(360, 0, 400, 425, '#131a31');
      text(
        show
          ? 'ARCHIVED TOWN'
          : s.order.length === 36
            ? 'READY TO ARCHIVE'
            : 'NEXT  /  ' + names[h - 1].toUpperCase(),
        555,
        18,
        20,
        show ? gold : colors[h - 1],
      );
      for (let i = 0; i < 36; i++) {
        const x = 380 + (i % 6) * 60,
          y = 35 + Math.floor(i / 6) * 60;
        rect(x + 1, y + 1, 58, 58, !show && cursor === i ? gold : '#353f57');
        rect(x + 4, y + 4, 52, 52, '#263449');
        const v = (show ? s.city : s.grid)[i];
        build(v, x + 30, y + 30, 1);
        if (!v && !show) {
          const n = bonuses[i];
          if (n > 0) text('+' + n, x + 30, y + 32, 20, '#c8eeac');
        }
      }
      text(
        s.born
          ? age < 6
            ? 'DAY ' + Math.floor((s.last - s.born) / DAY)
            : 'YEAR ' + -milestones[age][0] + ' MILESTONE'
          : 'CLOCK AT REST',
        176,
        376,
        21,
        gold,
      );
      text(show ? 'HARMONY ' + s.crown : s.order.length + ' / 36 LOTS', 557, 410, 18, paper);
    }
    const paper = '#fef2da';
    guide(
      'Place the next building by tapping a lot or using arrows and Space. Cottages score 2 near orchards, 3 near libraries and 2 near ponds. A pond beside an orchard adds 2. A library beside all three other types adds 2. Only side neighbors count. Archive a full plan with 45 harmony for the badge. Real dates unlock chapters and permanent tree or flag choices. Use Arcade Pass backups to preserve this local clock across devices.',
    );
    function tick() {
      const before = Math.floor((s.last - s.born) / DAY);
      const moved = advance(s, Date.now());
      if (moved) {
        page = s.era;
        say('A new chapter opened. Earlier chapters remain available.');
        refresh();
      } else if (before !== Math.floor((s.last - s.born) / DAY)) refresh();
    }
    say(
      s.born
        ? 'Welcome back. View your chapters or draw a plan.'
        : 'Place an orchard to start your island.',
    );
    tick();
    refresh();
    loop((dt, t) => {
      if (t - lastCheck > 10000) {
        lastCheck = t;
        tick();
      }
      draw(t / 1000);
    });
  }
  if (typeof module !== 'undefined')
    module.exports = { century, advance, when, value, neighbors, put, seal, hand, milestones, DAY };
  else root.Cabinets.games.century = century;
})(globalThis);
